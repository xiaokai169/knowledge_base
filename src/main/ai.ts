import { app, ipcMain } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import type {
  AIConfig,
  AIOrganizeInput,
  AIOrganizedNote,
  AIPublicConfig,
  AIResult,
  AITitleResult
} from '../shared/ai'
import type { NoteType } from '../shared/note'

const SYSTEM_PROMPT = `你是一个个人知识库整理助手。用户会给你一段随手记的原始内容，请把它整理成结构化笔记。

只输出一个 JSON 对象，不要输出任何解释、前言或 Markdown 代码块。JSON 结构如下：
{
  "title": "一句话标题，简洁明确",
  "type": "concept | method | case | resource 之一",
  "tags": ["2-4 个短标签，不带 #"],
  "group": "可选的分组名；不确定就填空字符串",
  "source": "原始出处或链接；没有就填空字符串",
  "value": "一句话价值：这条笔记能帮我回答什么问题、用在哪里（检索时会优先命中它，务必具体）",
  "body": "整理后的正文，Markdown 格式。用自己的话复述，提炼要点，不要照抄原话",
  "relations": ["可能相关的已有笔记标题，只能从用户给出的已有标题里选择，没有就空数组"]
}

type 取值含义：concept=概念/观点，method=方法/流程，case=案例/经历，resource=资源/链接。
语言与原文保持一致（通常是中文）。`

function settingsFile(): string {
  return path.join(app.getPath('userData'), 'settings.json')
}

function readConfig(): AIConfig {
  try {
    const parsed = JSON.parse(fs.readFileSync(settingsFile(), 'utf-8'))
    return {
      baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : '',
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: typeof parsed.model === 'string' ? parsed.model : ''
    }
  } catch {
    return { baseUrl: '', apiKey: '', model: '' }
  }
}

function writeConfig(config: AIConfig): void {
  fs.writeFileSync(settingsFile(), JSON.stringify(config, null, 2), 'utf-8')
}

function publicConfig(config: AIConfig = readConfig()): AIPublicConfig {
  return {
    configured: Boolean(config.baseUrl.trim() && config.apiKey.trim() && config.model.trim()),
    hasKey: Boolean(config.apiKey.trim()),
    baseUrl: config.baseUrl,
    model: config.model
  }
}

function normalizeType(raw: unknown): NoteType {
  const v = String(raw ?? '').toLowerCase()
  if (v.includes('method') || v.includes('方法') || v.includes('流程')) return 'method'
  if (v.includes('case') || v.includes('案例') || v.includes('经历')) return 'case'
  if (v.includes('resource') || v.includes('资源') || v.includes('链接')) return 'resource'
  return 'concept'
}

function toStringArray(value: unknown): string[] {
  let list: unknown[] = []
  if (Array.isArray(value)) list = value
  else if (typeof value === 'string') list = value.split(/[,，\s]+/)
  return [
    ...new Set(
      list
        .map((x) => String(x).trim().replace(/^#/, ''))
        .filter(Boolean)
    )
  ]
}

function parseJSON(text: string): Record<string, unknown> | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1] : text
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start === -1 || end === -1) return null
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>
  } catch {
    return null
  }
}

async function callChat(
  config: AIConfig,
  messages: { role: string; content: string }[],
  signal: AbortSignal,
  jsonMode: boolean
): Promise<string> {
  const base = config.baseUrl.trim().replace(/\/+$/, '')
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`
    },
    body: JSON.stringify({
      model: config.model.trim(),
      temperature: 0.3,
      messages,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {})
    }),
    signal
  })

  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`HTTP ${res.status} ${detail.slice(0, 180)}`)
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  const content = data.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) throw new Error('AI 返回内容为空')
  return content
}

export function getAIConfig(): AIPublicConfig {
  return publicConfig()
}

export function saveAIConfig(input: Partial<AIConfig>): AIPublicConfig {
  const current = readConfig()
  const next: AIConfig = {
    baseUrl: input.baseUrl !== undefined ? input.baseUrl : current.baseUrl,
    apiKey: input.apiKey && input.apiKey.trim() ? input.apiKey : current.apiKey,
    model: input.model !== undefined ? input.model : current.model
  }
  writeConfig(next)
  return publicConfig(next)
}

export async function testAIConfig(): Promise<AIResult> {
  const config = readConfig()
  if (!publicConfig(config).configured) {
    return { ok: false, message: '请先填写接口地址、API Key 和模型名。' }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30000)
  try {
    const reply = await callChat(
      config,
      [{ role: 'user', content: '只回复两个字：可用' }],
      controller.signal,
      false
    )
    return { ok: true, message: reply.trim().slice(0, 40) }
  } catch (err) {
    const message =
      (err as Error).name === 'AbortError' ? '请求超时（30 秒）' : (err as Error).message
    return { ok: false, message }
  } finally {
    clearTimeout(timer)
  }
}

export async function organizeWithAI(input: AIOrganizeInput): Promise<AIResult> {
  const config = readConfig()
  if (!publicConfig(config).configured) {
    return { ok: false, message: '还没有配置 AI：请先在设置里填写接口地址、API Key 和模型。' }
  }
  if (!input.content.trim()) {
    return { ok: false, message: '请先写一点内容，再让 AI 整理。' }
  }

  const titles =
    input.existingTitles
      .slice(0, 80)
      .map((t) => `- ${t}`)
      .join('\n') || '（暂无）'

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `已有笔记标题（仅可用于 relations，禁止编造）：\n${titles}\n\n原始内容：\n${input.content}`
    }
  ]

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 60000)
  try {
    let text: string
    try {
      text = await callChat(config, messages, controller.signal, true)
    } catch {
      // 部分兼容服务不支持 response_format: json_object，降级重试一次
      text = await callChat(config, messages, controller.signal, false)
    }

    const json = parseJSON(text)
    if (!json) {
      return { ok: false, message: 'AI 返回的内容无法解析为 JSON，请重试或换个模型。' }
    }

    const data: AIOrganizedNote = {
      title: String(json.title ?? '').trim() || '无标题',
      type: normalizeType(json.type),
      tags: toStringArray(json.tags),
      group: String(json.group ?? '').trim(),
      source: String(json.source ?? '').trim(),
      value: String(json.value ?? '').trim(),
      body: String(json.body ?? '').trim(),
      relations: toStringArray(json.relations)
    }
    return { ok: true, data }
  } catch (err) {
    const message =
      (err as Error).name === 'AbortError' ? '请求超时（60 秒）' : (err as Error).message
    return { ok: false, message }
  } finally {
    clearTimeout(timer)
  }
}

export async function generateTitleWithAI(content: string): Promise<AITitleResult> {
  const config = readConfig()
  if (!publicConfig(config).configured) {
    return { ok: false, message: '还没有配置 AI：请先在设置里填写接口地址、API Key 和模型。' }
  }
  const text = content.trim().slice(0, 4000)
  if (!text) return { ok: false, message: '内容为空' }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30000)
  try {
    const reply = await callChat(
      config,
      [
        {
          role: 'system',
          content:
            '你是标题助手。根据用户给的内容，生成一个简洁、具体的中文标题，不超过 20 个字，不要使用引号、书名号、序号或结尾句号，只输出标题本身。'
        },
        { role: 'user', content: text }
      ],
      controller.signal,
      false
    )
    const title = reply
      .trim()
      .replace(/^["'“”「」『』《》\s]+|["'“”「」『』《》\s]+$/g, '')
      .split('\n')[0]
      .slice(0, 40)
    return title ? { ok: true, title } : { ok: false, message: 'AI 未返回标题' }
  } catch (err) {
    const message =
      (err as Error).name === 'AbortError' ? '请求超时（30 秒）' : (err as Error).message
    return { ok: false, message }
  } finally {
    clearTimeout(timer)
  }
}

export function registerAIIpc(): void {
  ipcMain.handle('ai:get-config', () => getAIConfig())
  ipcMain.handle('ai:save-config', (_e, config: Partial<AIConfig>) => saveAIConfig(config))
  ipcMain.handle('ai:test', () => testAIConfig())
  ipcMain.handle('ai:organize', (_e, input: AIOrganizeInput) => organizeWithAI(input))
  ipcMain.handle('ai:title', (_e, content: string) => generateTitleWithAI(content))
}
