import { useMemo, useRef, useState } from 'react'
import {
  ChevronRight,
  FileText,
  Folder,
  FolderPlus,
  Plus,
  SearchX,
  Sparkles,
  X
} from 'lucide-react'
import type { Note } from '@shared/note'
import { STATUS_LABELS, TYPE_LABELS } from '@shared/note'
import { useNotesStore } from '../store/useNotes'
import { cn, relativeDate, statusMeta, typeMeta } from '../lib/utils'

interface Props {
  notes: Note[]
  total: number
}

interface Section {
  key: string
  group: string
  notes: Note[]
}

function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_>#~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export default function NoteList({ notes, total }: Props): JSX.Element {
  const selectedId = useNotesStore((s) => s.selectedId)
  const select = useNotesStore((s) => s.select)
  const openNewNote = useNotesStore((s) => s.openNewNote)
  const query = useNotesStore((s) => s.query)
  const filter = useNotesStore((s) => s.filter)
  const resetFilter = useNotesStore((s) => s.resetFilter)
  const setQuery = useNotesStore((s) => s.setQuery)
  const groups = useNotesStore((s) => s.groups)
  const addGroup = useNotesStore((s) => s.addGroup)

  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(new Set())
  const [addingGroup, setAddingGroup] = useState(false)
  const [newGroup, setNewGroup] = useState('')
  const groupInputRef = useRef<HTMLInputElement>(null)

  const isAllView =
    !query.trim() &&
    filter.status === 'all' &&
    filter.type === 'all' &&
    !filter.tag &&
    !filter.group

  const hasFilter =
    query.trim() || filter.status !== 'all' || filter.type !== 'all' || filter.tag || filter.group

  const title = (() => {
    if (query.trim()) return `搜索「${query.trim()}」`
    if (filter.group) return `分组 · ${filter.group}`
    if (filter.tag) return `#${filter.tag}`
    if (filter.status !== 'all') return STATUS_LABELS[filter.status]
    if (filter.type !== 'all') return TYPE_LABELS[filter.type]
    return '全部笔记'
  })()

  const sections = useMemo<Section[] | null>(() => {
    if (!isAllView) return null
    const map = new Map<string, Note[]>()
    for (const note of notes) {
      const key = note.group || ''
      const list = map.get(key) ?? []
      list.push(note)
      map.set(key, list)
    }
    for (const group of groups) {
      if (group && !map.has(group)) map.set(group, [])
    }
    const named = [...map.keys()]
      .filter((k) => k)
      .sort((a, b) => a.localeCompare(b))
    const result: Section[] = named.map((group) => ({
      key: group,
      group,
      notes: map.get(group) ?? []
    }))
    const ungrouped = map.get('')
    if (ungrouped && ungrouped.length) {
      result.push({ key: '', group: '', notes: ungrouped })
    }
    return result
  }, [notes, groups, isAllView])

  const toggleSection = (key: string): void => {
    setCollapsedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const startAddGroup = (): void => {
    setAddingGroup(true)
    setTimeout(() => groupInputRef.current?.focus(), 40)
  }

  const commitGroup = async (): Promise<void> => {
    const name = newGroup.trim()
    if (name) await addGroup(name)
    setNewGroup('')
    setAddingGroup(false)
  }

  return (
    <div className="flex w-[324px] shrink-0 flex-col border-r border-ink-200/70 bg-ink-50/60 dark:border-white/5 dark:bg-[#191915]">
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3.5">
        <div className="min-w-0">
          <h2 className="truncate text-[13px] font-semibold text-ink-700 dark:text-ink-100">
            {title}
          </h2>
          <p className="mt-0.5 text-[11px] text-ink-400">
            {notes.length} 条{hasFilter && total !== notes.length ? ` · 共 ${total}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {isAllView && (
            <button
              onClick={startAddGroup}
              title="新建分组"
              className="flex h-7 items-center gap-1 rounded-md px-1.5 text-[11px] text-ink-400 transition hover:bg-white hover:text-accent-600 dark:hover:bg-white/10"
            >
              <FolderPlus size={13} />
              分组
            </button>
          )}
          {hasFilter && (
            <button
              onClick={() => {
                resetFilter()
                setQuery('')
              }}
              className="shrink-0 text-[11px] text-accent-600 hover:underline dark:text-accent-300"
            >
              清除
            </button>
          )}
        </div>
      </div>

      {isAllView && addingGroup && (
        <div className="flex items-center gap-1 px-3 pb-2">
          <input
            ref={groupInputRef}
            value={newGroup}
            onChange={(e) => setNewGroup(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitGroup()
              if (e.key === 'Escape') {
                setAddingGroup(false)
                setNewGroup('')
              }
            }}
            onBlur={commitGroup}
            placeholder="输入分组名，回车创建父级"
            className="h-8 flex-1 rounded-md border border-accent-300 bg-white px-2.5 text-[12px] text-ink-700 dark:border-accent-500/40 dark:bg-white/5 dark:text-ink-100"
          />
          <button
            onClick={() => {
              setAddingGroup(false)
              setNewGroup('')
            }}
            className="rounded-md p-1.5 text-ink-400 hover:bg-white dark:hover:bg-white/10"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {notes.length === 0 ? (
          total === 0 ? (
            <div className="flex flex-col items-center px-6 py-20 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-ink-100 text-ink-400 dark:bg-white/5">
                <FileText size={20} />
              </div>
              <p className="text-[13px] font-medium text-ink-600 dark:text-ink-300">还没有笔记</p>
              <p className="mt-1 text-[11.5px] text-ink-400">随手写一段，AI 帮你整理成固定格式。</p>
              <button
                onClick={openNewNote}
                className="mt-4 inline-flex items-center gap-1 rounded-lg bg-accent-600 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-accent-700"
              >
                <Plus size={13} /> 新建笔记
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center px-6 py-20 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-ink-100 text-ink-400 dark:bg-white/5">
                <SearchX size={20} />
              </div>
              <p className="text-[13px] font-medium text-ink-600 dark:text-ink-300">没有匹配的笔记</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-400">
                试着搜「一句话价值」里的词，<br />
                而不是标题。
              </p>
            </div>
          )
        ) : sections ? (
          <div className="space-y-1.5">
            {sections.map((section) => {
              const isCollapsed = collapsedKeys.has(section.key)
              return (
                <div key={section.key || '__ungrouped'}>
                  <button
                    onClick={() => toggleSection(section.key)}
                    className="group flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium text-ink-500 transition hover:bg-white/70 dark:text-ink-400 dark:hover:bg-white/5"
                  >
                    <ChevronRight
                      size={12}
                      className={cn('text-ink-400 transition-transform', !isCollapsed && 'rotate-90')}
                    />
                    <Folder size={12} className="text-ink-400" />
                    <span className="flex-1 truncate text-left">
                      {section.group || '未分组'}
                    </span>
                    <span className="tabular-nums text-ink-400">{section.notes.length}</span>
                  </button>
                  {!isCollapsed && (
                    <div className="space-y-0.5 pb-1">
                      {section.notes.map((note) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          active={note.id === selectedId}
                          onClick={() => select(note.id)}
                        />
                      ))}
                      {section.notes.length === 0 && (
                        <p className="px-3 py-1 text-[11px] text-ink-300 dark:text-ink-600">
                          这个分组还没有笔记
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="space-y-0.5">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                active={note.id === selectedId}
                onClick={() => select(note.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

interface CardProps {
  note: Note
  active: boolean
  onClick: () => void
}

function NoteCard({ note, active, onClick }: CardProps): JSX.Element {
  const summary = note.value || stripMarkdown(note.body)

  return (
    <button
      onClick={onClick}
      className={cn(
        'group relative w-full rounded-lg px-3 py-2.5 text-left transition',
        active
          ? 'bg-white shadow-sm ring-1 ring-ink-200/80 dark:bg-white/[0.08] dark:ring-white/10'
          : 'hover:bg-white/70 dark:hover:bg-white/[0.04]'
      )}
    >
      {active && (
        <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-accent-500" />
      )}
      <div className="flex items-start gap-2">
        <span
          className={cn('mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full', statusMeta[note.status].dot)}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-[13.5px] font-medium text-ink-800 dark:text-ink-100">
              {note.title}
            </h3>
            <span className="mt-[1px] shrink-0 text-[10px] text-ink-400">
              {relativeDate(note.updatedAt)}
            </span>
          </div>

          {summary ? (
            <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-ink-500 dark:text-ink-400">
              {summary}
            </p>
          ) : (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-300 dark:text-ink-500">
              <Sparkles size={10} /> 还没写一句话价值
            </p>
          )}

          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] text-ink-500 dark:bg-white/5 dark:text-ink-400">
              {typeMeta[note.type].label}
            </span>
            {note.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="text-[10px] text-ink-400">
                #{tag}
              </span>
            ))}
            {note.tags.length > 3 && (
              <span className="text-[10px] text-ink-400">+{note.tags.length - 3}</span>
            )}
          </div>
        </div>
      </div>
    </button>
  )
}
