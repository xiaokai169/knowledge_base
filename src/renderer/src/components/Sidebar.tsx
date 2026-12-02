import { useMemo, type ReactNode } from 'react'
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
  Sun,
  Moon,
  X,
  Hash,
  CloudDownload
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

export default function Sidebar({
  notes,
  dark,
  onToggleTheme,
  onCheckUpdate
}: Props): JSX.Element {
  const create = useNotesStore((s) => s.create)
  const query = useNotesStore((s) => s.query)
  const setQuery = useNotesStore((s) => s.setQuery)
  const filter = useNotesStore((s) => s.filter)
  const setFilter = useNotesStore((s) => s.setFilter)
  const resetFilter = useNotesStore((s) => s.resetFilter)

  const tags = useMemo(() => tagFrequency(notes), [notes])
  const allActive = filter.status === 'all' && filter.type === 'all' && !filter.tag

  const toggleStatus = (status: NoteStatus): void => {
    setFilter({ status: filter.status === status ? 'all' : status })
  }
  const toggleType = (type: NoteType): void => {
    setFilter({ type: filter.type === type ? 'all' : type })
  }
  const toggleTag = (tag: string): void => {
    setFilter({ tag: filter.tag === tag ? null : tag })
  }

  return (
    <aside className="flex w-[238px] shrink-0 flex-col border-r border-ink-200/70 bg-ink-100/50 dark:border-white/5 dark:bg-[#1b1b17]">
      <div className="p-3 pb-2">
        <button
          onClick={() => create()}
          className="group flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent-600 py-2 text-[13px] font-medium text-white shadow-sm transition hover:bg-accent-700 active:scale-[0.99]"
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
            className="h-8.5 w-full rounded-lg border border-ink-200/80 bg-white/80 py-1.5 pl-8 pr-7 text-[12.5px] text-ink-700 transition placeholder:text-ink-400 focus:border-accent-400 focus:bg-white focus:ring-2 focus:ring-accent-500/15 dark:border-white/10 dark:bg-white/5 dark:text-ink-100 dark:focus:border-accent-500 dark:focus:bg-white/10"
            style={{ height: 34 }}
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
            <TagIcon size={11} />
            标签
          </span>
        </SectionLabel>
        {tags.length === 0 && (
          <p className="px-2.5 py-1 text-[11.5px] text-ink-400">还没有标签</p>
        )}
        <div className="flex flex-wrap gap-1 px-1.5 pb-1">
          {tags.slice(0, 24).map(({ tag, count }) => (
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
              <span className={cn('ml-0.5', filter.tag === tag ? 'text-white/70' : 'text-ink-400')}>
                {count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <footer className="space-y-0.5 border-t border-ink-200/70 p-2 dark:border-white/5">
        <FooterButton icon={FolderOpen} label="打开数据文件夹" onClick={() => window.api.notes.reveal()} />
        <FooterButton
          icon={dark ? Sun : Moon}
          label={dark ? '切换到浅色' : '切换到深色'}
          onClick={onToggleTheme}
        />
        <FooterButton icon={CloudDownload} label="检查更新" onClick={onCheckUpdate} />
      </footer>
    </aside>
  )
}

function SectionLabel({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="px-2.5 pb-1 pt-3 text-[10.5px] font-semibold uppercase tracking-wider text-ink-400">
      {children}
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
      <span className="flex-1 text-left">{label}</span>
      {typeof count === 'number' && (
        <span
          className={cn(
            'text-[10.5px] tabular-nums',
            active ? 'text-accent-500' : 'text-ink-400'
          )}
        >
          {count}
        </span>
      )}
    </button>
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
