import { useEffect, useState, type ReactNode } from 'react'
import { Loader2, Save, PlugZap, X, KeyRound } from 'lucide-react'
import { useNotesStore } from '../store/useNotes'
import Modal from './Modal'
import { cn } from '../lib/utils'

export default function SettingsDialog(): JSX.Element | null {
  const open = useNotesStore((s) => s.settingsOpen)
  const close = useNotesStore((s) => s.closeSettings)
  const aiConfig = useNotesStore((s) => s.aiConfig)
  const saveAIConfig = useNotesStore((s) => s.saveAIConfig)

  const [baseUrl, setBaseUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    if (open) {
      setBaseUrl(aiConfig?.baseUrl ?? '')
      setModel(aiConfig?.model ?? '')
      setApiKey('')
      setMessage(null)
    }
  }, [open, aiConfig])

  if (!open) return null

  const persist = async (): Promise<void> => {
    await saveAIConfig({
      baseUrl: baseUrl.trim(),
      model: model.trim(),
      apiKey: apiKey.trim() || undefined
    })
  }

  const handleSave = async (): Promise<void> => {
    setSaving(true)
    setMessage(null)
    try {
      await persist()
      setApiKey('')
      setMessage({ ok: true, text: '已保存到本机' })
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message })
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async (): Promise<void> => {
    setTesting(true)
    setMessage(null)
    try {
      await persist()
      setApiKey('')
      const res = await window.api.ai.test()
      setMessage({
        ok: res.ok,
        text: res.ok ? `连接成功 · ${res.message ?? '可用'}` : res.message ?? '连接失败'
      })
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Modal open={open} onClose={close} className="max-w-[560px]">
      <div className="flex items-center justify-between border-b border-ink-200/70 px-5 py-3.5 dark:border-white/10">
        <div>
          <h2 className="text-[15px] font-semibold text-ink-900 dark:text-white">AI 设置</h2>
          <p className="mt-0.5 text-[11.5px] text-ink-400">
            用你自己的 OpenAI 兼容接口,密钥仅保存在本机
          </p>
        </div>
        <button
          onClick={close}
          className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <Field label="接口地址 Base URL" hint="到 /v1 为止,例如 https://api.deepseek.com/v1">
          <input
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://api.deepseek.com/v1"
            className="input"
            spellCheck={false}
          />
        </Field>

        <Field label="API Key" hint={aiConfig?.hasKey ? '已保存,留空则不修改' : '请填写你的密钥'}>
          <div className="relative">
            <KeyRound
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
            />
            <input
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              type="password"
              placeholder={aiConfig?.hasKey ? '••••••••（已保存）' : 'sk-...'}
              className="input pl-9"
              spellCheck={false}
            />
          </div>
        </Field>

        <Field label="模型" hint="例如 deepseek-chat / gpt-4o-mini / qwen-plus">
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="deepseek-chat"
            className="input"
            spellCheck={false}
          />
        </Field>

        <div className="rounded-lg bg-ink-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-500 dark:bg-white/5 dark:text-ink-400">
          常用兼容地址：DeepSeek <code className="code-chip">https://api.deepseek.com/v1</code>、
          OpenAI <code className="code-chip">https://api.openai.com/v1</code>、
          通义 <code className="code-chip">https://dashscope.aliyuncs.com/compatible-mode/v1</code>、
          本地 Ollama <code className="code-chip">http://localhost:11434/v1</code>。
        </div>

        {message && (
          <div
            className={cn(
              'rounded-lg px-3 py-2 text-[12px]',
              message.ok
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'
            )}
          >
            {message.text}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-ink-200/70 px-5 py-3 dark:border-white/10">
        <button
          onClick={handleTest}
          disabled={testing || saving}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-1.5 text-[12px] text-ink-600 transition hover:bg-ink-50 disabled:opacity-50 dark:border-white/10 dark:text-ink-300 dark:hover:bg-white/5"
        >
          {testing ? <Loader2 size={13} className="animate-spin" /> : <PlugZap size={13} />}
          测试连接
        </button>
        <button
          onClick={handleSave}
          disabled={saving || testing}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-1.5 text-[12px] font-medium text-white shadow-sm transition hover:bg-accent-700 disabled:opacity-50"
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          保存
        </button>
      </div>
    </Modal>
  )
}

function Field({
  label,
  hint,
  children
}: {
  label: string
  hint?: string
  children: ReactNode
}): JSX.Element {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-ink-700 dark:text-ink-200">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink-400">{hint}</span>}
    </label>
  )
}
