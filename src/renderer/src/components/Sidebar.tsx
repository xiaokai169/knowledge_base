import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Plus,
  Search,
  Layers,
  Inbox,
  CheckCircle2,
  Repeat2,
  Lightbulb,
  Puzzle,
  FileText,
  Bookmark,
  Tag as TagIcon,
  FolderOpen,
  Folder,
  Sun,
  Moon,
  X,
  Hash,
  CloudDownload,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react'
import type { Note, NoteStatus, NoteType } from '@shared/note'
import { NOTE_STATUSES, NOTE_TYPES, STATUS_LABELS, TYPE_LABELS } from '@shared/note'
import { useNotesStore } from '../store/useNotes'
import { countByStatus, tagFrequency } from '../lib/filter'
import { cn } from '../lib/utils'

interface Props {
  notes: Note[]
  dark: boolean
  onToggleTheme: () => void
  onCheckUpdate: () => void
}

const statusIcon: Record<NoteStatus, typeof Layers> = {
  inbox: Inbox,
  usable: CheckCircle2,
  reused: Repeat2
}

const typeIcon: Record<NoteType, typeof Layers> = {
  concept: Lightbulb,
  method: Puzzle,
  case: FileText,
  resource: Bookmark
}

const iconBtn =
  'flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-white/70 hover:text-ink-800 dark:text-ink-400 dark:hover:bg-white/10 dark:hover:text-ink-100'

export default function Sidebar({
  notes,
  dark,
  onToggleTheme,
  onCheckUpdate
}: Props): JSX.Element {
  const openNewNote = useNotesStore((s) => s.openNewNote)
  const query = useNotesStore((s) => s.query)
  const setQuery = useNotesStore((s) => s.setQuery)
  const filter = useNotesStore((s) => s.filter)
  const setFilter = useNotesStore((s) => s.setFilter)
  const resetFilter = useNotesStore((s) => s.resetFilter)
  const groups = useNotesStore((s) => s.groups)
  const addGroup = useNotesStore((s) => s.addGroup)
  const removeGroup = useNotesStore((s) => s.removeGroup)
  const openSettings = useNotesStore((s) => s.openSettings)
  const collapsed = useNotesStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useNotesStore((s) => s.toggleSidebar)

  const [showAllTags, setShowAllTags] = useState(false)
  const [addingGroup, setAddingGroup] = useState(false)
  const [newGroup, setNewGroup] = useState('')
  const groupInputRef = useRef<HTMLInputElement>(null)

  const tags = useMemo(() => tagFrequency(notes), [notes])
  const groupCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const n of notes) if (n.group) map.set(n.group, (map.get(n.group) ?? 0) + 1)
    return map
  }, [notes])

  useEffect(() => {
    if (addingGroup) groupInputRef.current?.focus()
  }, [addingGroup])

  const allActive =
    filter.status === 'all' && filter.type === 'all' && !filter.tag && !filter.group

  const toggleStatus = (status: NoteStatus): void =>
    setFilter({ status: filter.status === status ? 'all' : status })
  const toggleType = (type: NoteType): void =>
    setFilter({ type: filter.type === type ? 'all' : type })
  const toggleTag = (tag: string): void => setFilter({ tag: filter.tag === tag ? null : tag })
  const toggleGroup = (group: string): void =>
    setFilter({ group: filter.group === group ? null : group })
  const focusSearch = (): void => document.getElementById('global-search')?.focus()

  const commitGroup = async (): Promise<void> => {
    const name = newGroup.trim()
    if (name) await addGroup(name)
    setNewGroup('')
    setAddingGroup(false)
  }

  if (collapsed) {
    return (
      <aside className="flex w-[54px] shrink-0 flex-col items-center gap-1 border-r border-ink-200/70 bg-ink-100/50 py-2.5 dark:border-white/5 dark:bg-[#1b1b17]">
        <button onClick={toggleSidebar} title="展开侧栏" className={iconBtn}>
          <PanelLeftOpen size={17} />
        </button>
        <button
          onClick={openNewNote}
          title="新建笔记"
          className="mt-1 flex h-9 w-9 items-center justify-center rounded-lg bg-accent-600 text-white shadow-sm transition hover:bg-accent-700 active:scale-95"
        >
          <Plus size={17} strokeWidth={2.5} />
        </button>
        <button
          onClick={() => {
            toggleSidebar()
            setTimeout(focusSearch, 130)
          }}
          title="搜索"
          className={iconBtn}
        >
          <Search size={16} />
        </button>
        <div className="my-1.5 h-px w-6 bg-ink-200 dark:bg-white/10" />
        {NOTE_STATUSES.map((status) => {
          const Icon = statusIcon[status]
          return (
            <button
              key={status}
              onClick={() => toggleStatus(status)}
              title={STATUS_LABELS[status]}
              className={cn(
                iconBtn,
                filter.status === status &&
                  'bg-white text-accent-600 shadow-sm ring-1 ring-ink-200/70 dark:bg-white/10 dark:text-accent-300'
              )}
            >
              <Icon size={16} />
            </button>
          )
        })}
        {NOTE_TYPES.map((type) => {
          const Icon = typeIcon[type]
          return (
            <button
              key={type}
              onClick={() => toggleType(type)}
              title={TYPE_LABELS[type]}
              className={cn(
                iconBtn,
                filter.type === type &&
                  'bg-white text-accent-600 shadow-sm ring-1 ring-ink-200/70 dark:bg-white/10 dark:text-accent-300'
              )}
            >
              <Icon size={16} />
            </button>
          )
        })}
        <div className="mt-auto flex flex-col items-center gap-1 pt-2">
          <button onClick={openSettings} title="AI 设置" className={iconBtn}>
            <Settings2 size={16} />
          </button>
          <button onClick={onToggleTheme} title="切换主题" className={iconBtn}>
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </aside>
    )
  }

  return (
    <aside className="flex w-[236px] shrink-0 flex-col border-r border-ink-200/70 bg-ink-100/50 dark:border-white/5 dark:bg-[#1b1b17]">
      <div className="flex items-center justify-between px-3 pb-1 pt-2.5">
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-ink-400">
          工作区
        </span>
        <button
          onClick={toggleSidebar}
          title="收起侧栏"
          className="rounded-md p-1 text-ink-400 transition hover:bg-white/70 hover:text-ink-600 dark:hover:bg-white/10"
        >
          <PanelLeftClose size={15} />
        </button>
      </div>

      <div className="px-3 pb-2">
        <button
          onClick={openNewNote}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent-600 py-2 text-[13px] font-medium text-white shadow-sm transition hover:bg-accent-700 active:scale-[0.99]"
        >
          <Plus size={15} strokeWidth={2.5} />
          新建笔记
          <span className="ml-1 rounded border border-white/25 px-1 py-px text-[9.5px] font-normal text-white/80">
            Ctrl N
          </span>
        </button>
      </div>

      <div className="px-3 pb-2">
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400"
          />
          <input
            id="global-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索标题、价值句、标签…"
            className="h-[34px] w-full rounded-lg border border-ink-200/80 bg-white/80 py-1.5 pl-8 pr-7 text-[12.5px] text-ink-700 transition placeholder:text-ink-400 focus:border-accent-400 focus:bg-white focus:ring-2 focus:ring-accent-500/15 dark:border-white/10 dark:bg-white/5 dark:text-ink-100 dark:focus:border-accent-500 dark:focus:bg-white/10"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 dark:hover:text-ink-200"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-2">
        <SectionLabel>概览</SectionLabel>
        <NavRow
          icon={Layers}
          label="全部笔记"
          count={notes.length}
          active={allActive}
          onClick={resetFilter}
        />
        {NOTE_STATUSES.map((status) => {
          const Icon = statusIcon[status]
          return (
            <NavRow
              key={status}
              icon={Icon}
              label={STATUS_LABELS[status]}
              count={countByStatus(notes, status)}
              active={filter.status === status}
              onClick={() => toggleStatus(status)}
            />
          )
        })}

        <SectionLabel
          action={
            <button
              onClick={() => setAddingGroup(true)}
              title="新建分组"
              className="text-ink-400 transition hover:text-accent-600"
            >
              <Plus size={12} />
            </button>
          }
        >
          分组
        </SectionLabel>
        {addingGroup && (
          <div className="px-1.5 pb-1">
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
              placeholder="分组名，回车创建"
              className="h-7 w-full rounded-md border border-accent-300 bg-white px-2 text-[11.5px] text-ink-700 dark:border-accent-500/40 dark:bg-white/5 dark:text-ink-100"
            />
          </div>
        )}
        {groups.length === 0 && !addingGroup && (
          <p className="px-2.5 pb-1 text-[11px] text-ink-400">还没有分组，点 + 新建</p>
        )}
        {groups.map((group) => (
          <GroupRow
            key={group}
            label={group}
            count={groupCounts.get(group) ?? 0}
            active={filter.group === group}
            onClick={() => toggleGroup(group)}
            onDelete={() => {
              if (window.confirm(`删除分组「${group}」？组内笔记会变为未分组，笔记本身不会删除。`)) {
                removeGroup(group)
              }
            }}
          />
        ))}

        <SectionLabel>类型</SectionLabel>
        {NOTE_TYPES.map((type) => {
          const Icon = typeIcon[type]
          return (
            <NavRow
              key={type}
              icon={Icon}
              label={TYPE_LABELS[type]}
              count={notes.filter((n) => n.type === type).length}
              active={filter.type === type}
              onClick={() => toggleType(type)}
            />
          )
        })}

        <SectionLabel>
          <span className="flex items-center gap-1">
            <TagIcon size={11} /> 标签
          </span>
        </SectionLabel>
        {tags.length === 0 && <p className="px-2.5 py-1 text-[11.5px] text-ink-400">还没有标签</p>}
        <div className="flex flex-wrap gap-1 px-1.5 pb-1">
          {(showAllTags ? tags : tags.slice(0, 14)).map(({ tag, count }) => (
            <button
              key={tag}
              onClick={() => toggleTag(tag)}
              className={cn(
                'flex items-center gap-0.5 rounded-md px-1.5 py-1 text-[11px] transition',
                filter.tag === tag
                  ? 'bg-accent-600 text-white'
                  : 'bg-white/70 text-ink-600 hover:bg-white dark:bg-white/5 dark:text-ink-300 dark:hover:bg-white/10'
              )}
            >
              <Hash size={9} className="opacity-60" />
              {tag}
              <span
                className={cn('ml-0.5', filter.tag === tag ? 'text-white/70' : 'text-ink-400')}
              >
                {count}
              </span>
            </button>
          ))}
          {tags.length > 14 && (
            <button
              onClick={() => setShowAllTags((v) => !v)}
              className="rounded-md px-1.5 py-1 text-[11px] text-ink-400 hover:text-accent-600"
            >
              {showAllTags ? '收起' : `+${tags.length - 14}`}
            </button>
          )}
        </div>
      </div>

      <footer className="space-y-0.5 border-t border-ink-200/70 p-2 dark:border-white/5">
        <FooterButton icon={Settings2} label="AI 设置" onClick={openSettings} />
        <FooterButton
          icon={FolderOpen}
          label="打开数据文件夹"
          onClick={() => window.api.notes.reveal()}
        />
        <FooterButton icon={CloudDownload} label="检查更新" onClick={onCheckUpdate} />
        <FooterButton
          icon={dark ? Sun : Moon}
          label={dark ? '切换到浅色' : '切换到深色'}
          onClick={onToggleTheme}
        />
      </footer>
    </aside>
  )
}

function SectionLabel({
  children,
  action
}: {
  children: ReactNode
  action?: ReactNode
}): JSX.Element {
  return (
    <div className="flex items-center justify-between px-2.5 pb-1 pt-3">
      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-ink-400">
        {children}
      </span>
      {action}
    </div>
  )
}

interface NavRowProps {
  icon: typeof Layers
  label: string
  count?: number
  active: boolean
  onClick: () => void
}

function NavRow({ icon: Icon, label, count, active, onClick }: NavRowProps): JSX.Element {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[12.5px] transition',
        active
          ? 'bg-white text-accent-700 shadow-sm ring-1 ring-ink-200/70 dark:bg-white/10 dark:text-accent-200 dark:ring-white/10'
          : 'text-ink-600 hover:bg-white/60 dark:text-ink-300 dark:hover:bg-white/5'
      )}
    >
      <Icon size={14} className={active ? 'text-accent-500' : 'text-ink-400'} />
      <span className="flex-1 truncate text-left">{label}</span>
      {typeof count === 'number' && (
        <span className={cn('text-[10.5px] tabular-nums', active ? 'text-accent-500' : 'text-ink-400')}>
          {count}
        </span>
      )}
    </button>
  )
}

function GroupRow({
  label,
  count,
  active,
  onClick,
  onDelete
}: {
  label: string
  count: number
  active: boolean
  onClick: () => void
  onDelete: () => void
}): JSX.Element {
  return (
    <div
      className={cn(
        'group flex w-full items-center rounded-md pr-1.5 transition',
        active
          ? 'bg-white text-accent-700 shadow-sm ring-1 ring-ink-200/70 dark:bg-white/10 dark:text-accent-200 dark:ring-white/10'
          : 'text-ink-600 hover:bg-white/60 dark:text-ink-300 dark:hover:bg-white/5'
      )}
    >
      <button onClick={onClick} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-2.5">
        <Folder size={14} className={active ? 'text-accent-500' : 'text-ink-400'} />
        <span className="flex-1 truncate text-left text-[12.5px]">{label}</span>
        <span className={cn('text-[10.5px] tabular-nums', active ? 'text-accent-500' : 'text-ink-400')}>
          {count}
        </span>
      </button>
      <button
        onClick={onDelete}
        title="删除分组"
        className="rounded p-1 text-ink-300 opacity-0 transition hover:text-red-500 group-hover:opacity-100"
      >
        <X size={11} />
      </button>
    </div>
  )
}

function FooterButton({
  icon: Icon,
  label,
  onClick
}: {
  icon: typeof Layers
  label: string
  onClick: () => void
}): JSX.Element {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[12px] text-ink-500 transition hover:bg-white/60 hover:text-ink-700 dark:text-ink-400 dark:hover:bg-white/5 dark:hover:text-ink-200"
    >
      <Icon size={14} />
      {label}
    </button>
  )
}
