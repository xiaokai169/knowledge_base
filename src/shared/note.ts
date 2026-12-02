// 笔记数据模型 + 严格按“个人知识库模板”的解析/序列化
// 该文件同时被主进程和渲染进程引用,保持纯 TS、无平台依赖。

export type NoteType = 'concept' | 'method' | 'case' | 'resource'
export type NoteStatus = 'inbox' | 'usable' | 'reused'

export const NOTE_TYPES: NoteType[] = ['concept', 'method', 'case', 'resource']
export const NOTE_STATUSES: NoteStatus[] = ['inbox', 'usable', 'reused']

export const TYPE_LABELS: Record<NoteType, string> = {
  concept: '概念',
  method: '方法',
  case: '案例',
  resource: '资源'
}

export const STATUS_LABELS: Record<NoteStatus, string> = {
  inbox: '待整理',
  usable: '可用',
  reused: '已复用'
}

export interface ReuseEntry {
  /** YYYY-MM-DD */
  date: string
  text: string
}

export interface NewNoteInput {
  title?: string
  type?: NoteType
  status?: NoteStatus
  tags?: string[]
  group?: string
  source?: string
  value?: string
  body?: string
  relations?: string[]
}

export interface Note {
  id: string
  title: string
  type: NoteType
  tags: string[]
  /** 所属分组(父级),空字符串表示未分组 */
  group: string
  source: string
  /** 记录日期 YYYY-MM-DD */
  date: string
  status: NoteStatus
  /** 一句话价值 */
  value: string
  /** 正文 Markdown */
  body: string
  /** 关联笔记标题 */
  relations: string[]
  reuseLog: ReuseEntry[]
  createdAt: string
  updatedAt: string
}

export const EMPTY_SOURCE = '原创'

export function pad2(n: number): string {
  return n < 10 ? '0' + n : String(n)
}

export function toDateString(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** 生成可用于文件名的 slug(可含中文,去掉非法字符) */
export function slugify(input: string): string {
  const cleaned = input
    .trim()
    .replace(/[\\/:*?"<>|\n\r\t]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
  return cleaned.slice(0, 32) || 'note'
}

function normalizeType(v: string): NoteType {
  if (v.includes('概念')) return 'concept'
  if (v.includes('方法')) return 'method'
  if (v.includes('案例')) return 'case'
  if (v.includes('资源')) return 'resource'
  // 兼容英文
  const lower = v.toLowerCase()
  if (lower === 'method') return 'method'
  if (lower === 'case') return 'case'
  if (lower === 'resource') return 'resource'
  return 'concept'
}

function normalizeStatus(v: string): NoteStatus {
  if (v.includes('已复用')) return 'reused'
  if (v.includes('可用')) return 'usable'
  if (v.includes('待整理')) return 'inbox'
  const lower = v.toLowerCase()
  if (lower === 'usable') return 'usable'
  if (lower === 'reused') return 'reused'
  return 'inbox'
}

function parseTags(v: string): string[] {
  const hashed = [...v.matchAll(/#([^\s#]+)/g)].map((m) => m[1].trim())
  const list = hashed.length
    ? hashed
    : v
        .split(/[\s,，]+/)
        .map((t) => t.replace(/^#/, '').trim())
  return [...new Set(list)].filter((t) => t && t !== '无' && t !== '无标签')
}

const SECTION_HEADINGS = ['一句话价值', '正文', '关联', '复用记录'] as const
type SectionName = (typeof SECTION_HEADINGS)[number]

/** 提取四个固定二级标题下的内容。正文中的二级标题不会干扰,只认固定的四个名字。 */
function extractSections(lines: string[]): Record<SectionName, string> {
  const starts: { name: SectionName; index: number }[] = []
  lines.forEach((line, index) => {
    const m = line.match(/^##\s+(.+?)\s*$/)
    if (m && (SECTION_HEADINGS as readonly string[]).includes(m[1])) {
      const name = m[1] as SectionName
      if (!starts.some((s) => s.name === name)) {
        starts.push({ name, index })
      }
    }
  })

  const out: Record<SectionName, string> = {
    一句话价值: '',
    正文: '',
    关联: '',
    复用记录: ''
  }
  starts.forEach((s, i) => {
    const next = starts[i + 1]
    const end = next ? next.index : lines.length
    out[s.name] = lines.slice(s.index + 1, end).join('\n').trim()
  })
  return out
}

function parseRelations(section: string): string[] {
  const found = [...section.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1].trim())
  if (found.length) return [...new Set(found.filter(Boolean))]
  // 允许无 [[ ]] 的纯列表
  return [
    ...new Set(
      section
        .split('\n')
        .map((l) => l.replace(/^[-*]\s*/, '').trim())
        .filter(Boolean)
    )
  ]
}

function parseReuseLog(section: string): ReuseEntry[] {
  return section
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const content = line.replace(/^[-*]\s*/, '').trim()
      const m = content.match(/^(\d{4}-\d{2}-\d{2})\s*[：:]\s*(.*)$/)
      if (m) return { date: m[1], text: m[2].trim() }
      return { date: '', text: content }
    })
    .filter((e) => e.text)
}

export function parseNote(
  raw: string,
  id: string,
  stat?: { birthtime?: string; mtime?: string }
): Note {
  const normalized = raw.replace(/\r\n/g, '\n')
  const lines = normalized.split('\n')

  const titleLine = lines.find((l) => /^#\s+/.test(l))
  const title = titleLine ? titleLine.replace(/^#\s+/, '').trim() : '无标题'

  let type: NoteType = 'concept'
  let status: NoteStatus = 'inbox'
  let tags: string[] = []
  let group = ''
  let source = ''
  let date = ''

  for (const line of lines) {
    const m = line.match(/^[-*]\s*(类型|标签|分组|来源|记录日期|状态)\s*[：:]\s*(.*)$/)
    if (!m) continue
    const [, key, value] = m
    if (key === '类型') type = normalizeType(value)
    else if (key === '状态') status = normalizeStatus(value)
    else if (key === '标签') tags = parseTags(value)
    else if (key === '分组') group = value.trim()
    else if (key === '来源') source = value.trim()
    else if (key === '记录日期') date = value.trim()
  }

  const sections = extractSections(lines)
  const fallbackDate = stat?.birthtime || stat?.mtime || toDateString()
  if (!date) date = fallbackDate.slice(0, 10)

  return {
    id,
    title: title || '无标题',
    type,
    tags,
    group,
    source: source === EMPTY_SOURCE ? '' : source,
    date,
    status,
    value: sections['一句话价值'],
    body: sections['正文'],
    relations: parseRelations(sections['关联']),
    reuseLog: parseReuseLog(sections['复用记录']),
    createdAt: stat?.birthtime || stat?.mtime || new Date().toISOString(),
    updatedAt: stat?.mtime || new Date().toISOString()
  }
}

export function serializeNote(note: Note): string {
  const tagLine = note.tags.map((t) => `#${t}`).join(' ')
  const relationLines = note.relations.map((r) => `- [[${r}]]`).join('\n')
  const reuseLines = note.reuseLog
    .map((e) => `- ${e.date ? `${e.date}：` : ''}${e.text}`)
    .join('\n')

  const sections: string[] = []
  sections.push(`# ${note.title || '无标题'}`)
  sections.push('')
  sections.push(`- 类型：${TYPE_LABELS[note.type]}`)
  sections.push(`- 标签：${tagLine}`)
  sections.push(`- 分组：${note.group || ''}`)
  sections.push(`- 来源：${note.source || EMPTY_SOURCE}`)
  sections.push(`- 记录日期：${note.date}`)
  sections.push(`- 状态：${STATUS_LABELS[note.status]}`)
  sections.push('')
  sections.push('## 一句话价值')
  sections.push('')
  sections.push(note.value || '')
  sections.push('')
  sections.push('## 正文')
  sections.push('')
  sections.push(note.body || '')
  sections.push('')
  sections.push('## 关联')
  sections.push('')
  sections.push(relationLines)
  sections.push('')
  sections.push('## 复用记录')
  sections.push('')
  sections.push(reuseLines)
  sections.push('')

  return sections.join('\n')
}

/** 提取正文中的 [[wiki 链接]] */
export function extractWikiLinks(text: string): string[] {
  return [...new Set([...text.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1].trim()))].filter(
    Boolean
  )
}

/** 笔记是否包含某关键词(大小写不敏感) */
export function noteMatchesQuery(note: Note, q: string): boolean {
  const query = q.trim().toLowerCase()
  if (!query) return true
  const haystack = [note.title, note.value, note.body, note.source, ...note.tags]
    .join('\n')
    .toLowerCase()
  return haystack.includes(query)
}
