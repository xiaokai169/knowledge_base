import { useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import {
  ArrowLeft,
  BookMarked,
  Check,
  Code,
  Eye,
  Folder,
  Inbox,
  Loader2,
  PenLine,
  Pencil,
  Plus,
  Repeat2,
  Search,
  SearchX,
  Sparkles,
  Trash2,
  Wand2,
  ArrowRight
} from 'lucide-react'
import type { Note, NoteStatus } from '@shared/note'
import {
  NOTE_STATUSES,
  NOTE_TYPES,
  STATUS_LABELS,
  TYPE_LABELS,
  toDateString
} from '@shared/note'
import { useNotesStore } from '../store/useNotes'
import { cn, statusMeta } from '../lib/utils'
import { renderReadingHTML } from '../lib/markdown'
import AutoTextarea from './AutoTextarea'
import TagEditor from './TagEditor'
import RichEditor from './RichEditor'
import RelationsSection from './RelationsSection'
import ReuseLogSection from './ReuseLogSection'

export default function NotePanel(): JSX.Element {
  const note = useNotesStore((s) => s.notes.find((n) => n.id === s.selectedId) ?? null)
  const notes = useNotesStore((s) => s.notes)

  if (!note) return <EmptyPanel hasNotes={notes.length > 0} />
  return <NoteView key={note.id} note={note} notes={notes} />
}

function NoteView({ note, notes }: { note: Note; notes: Note[] }): JSX.Element {
  const update = useNotesStore((s) => s.update)
  const remove = useNotesStore((s) => s.remove)
  const select = useNotesStore((s) => s.select)
  const create = useNotesStore((s) => s.create)
  const mode = useNotesStore((s) => s.mode)
  const setMode = useNotesStore((s) => s.setMode)
  const sourceMode = useNotesStore((s) => s.sourceMode)
  const toggleSource = useNotesStore((s) => s.toggleSource)
  const groups = useNotesStore((s) => s.groups)

  const set = (patch: Partial<Note>): void => update(note.id, patch)
  const readingHtml = useMemo(() => renderReadingHTML(note.body), [note.body])

  // 正文专注编辑:点开占满右侧,保存后回到配置
  const [contentEditing, setContentEditing] = useState(false)
  const [draftBody, setDraftBody] = useState('')
  const [savingContent, setSavingContent] = useState(false)
  const [generatingTitle, setGeneratingTitle] = useState(false)

  const openContent = (): void => {
    setDraftBody(note.body)
    setContentEditing(true)
  }
  const cancelContent = (): void => setContentEditing(false)

  const isAutoTitle = (title: string): boolean =>
    !title.trim() || title === '无标题笔记' || /^\d{4}-\d{2}-\d{2}$/.test(title)

  // 保存正文:标题还是默认值时,按正文用 AI 生成;正文为空则直接用日期,不调 AI
  const saveContent = async (): Promise<void> => {
    setSavingContent(true)
    let nextTitle = note.title
    const auto = isAutoTitle(note.title)
    if (draftBody.trim()) {
      if (auto) {
        const res = await window.api.ai.generateTitle(draftBody)
        nextTitle =
          res.ok && res.title
            ? res.title
            : draftBody.split('\n')[0].trim().slice(0, 24) || toDateString()
      }
    } else if (auto) {
      nextTitle = toDateString()
    }
    set({ body: draftBody, title: nextTitle })
    setSavingContent(false)
    setContentEditing(false)
  }

  const generateTitle = async (): Promise<void> => {
    const content = contentEditing ? draftBody : note.body
    if (!content.trim()) {
      set({ title: toDateString() })
      return
    }
    setGeneratingTitle(true)
    const res = await window.api.ai.generateTitle(content)
    setGeneratingTitle(false)
    if (res.ok && res.title) set({ title: res.title })
  }

  const handleDelete = (): void => {
    if (window.confirm(`删除「${note.title}」？\n文件会被移到回收站。`)) {
      remove(note.id)
    }
  }

  const handleProseClick = (e: MouseEvent<HTMLDivElement>): void => {
    const link = (e.target as HTMLElement).closest('a[data-wiki]') as HTMLAnchorElement | null
    if (!link) return
    e.preventDefault()
    const title = link.dataset.wiki
    if (!title) return
    const found = notes.find((n) => n.title === title)
    if (found) select(found.id)
    else create({ title, status: 'inbox', value: '', body: '' })
  }

  if (contentEditing) {
    return (
      <section className="flex min-w-0 flex-1 flex-col bg-white dark:bg-[#1a1a16]">
        <div className="no-drag flex h-12 shrink-0 items-center justify-between gap-3 border-b border-ink-200/70 px-5 dark:border-white/5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              onClick={cancelContent}
              className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[12px] text-ink-500 transition hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-white/10"
            >
              <ArrowLeft size={14} /> 返回
            </button>
            <span className="truncate text-[12px] text-ink-400">· {note.title}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={generateTitle}
              disabled={generatingTitle}
              title="根据内容生成标题"
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-ink-500 transition hover:bg-ink-100 disabled:opacity-50 dark:text-ink-400 dark:hover:bg-white/10"
            >
              {generatingTitle ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Wand2 size={12} />
              )}
              生成标题
            </button>
            <button
              onClick={toggleSource}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-ink-500 transition hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-white/10"
            >
              {sourceMode ? (
                <>
                  <PenLine size={11} /> 所见即所得
                </>
              ) : (
                <>
                  <Code size={11} /> 源码
                </>
              )}
            </button>
            <button
              onClick={saveContent}
              disabled={savingContent}
              className="flex items-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-1.5 text-[12px] font-medium text-white shadow-sm transition hover:bg-accent-700 disabled:opacity-70"
            >
              {savingContent ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Check size={13} />
              )}
              保存并返回
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="focus-editor mx-auto flex min-h-full w-full max-w-[860px] flex-col px-8 py-6">
            {sourceMode ? (
              <textarea
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                placeholder={'## 核心内容\n\n用 Markdown 写正文…'}
                className="source-editor min-h-[calc(100vh-200px)] w-full flex-1 resize-none rounded-lg border border-ink-200 bg-ink-50/50 p-4 text-ink-700 transition focus:border-accent-400 focus:ring-2 focus:ring-accent-500/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-ink-200"
              />
            ) : (
              <RichEditor markdown={draftBody} onChange={setDraftBody} />
            )}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-white dark:bg-[#1a1a16]">
      <div className="no-drag flex h-12 shrink-0 items-center justify-between border-b border-ink-200/70 px-5 dark:border-white/5">
        <div className="flex items-center gap-2 text-[11.5px]">
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium',
              statusMeta[note.status].chip
            )}
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', statusMeta[note.status].dot)} />
            {STATUS_LABELS[note.status]}
          </span>
          <span className="text-ink-300 dark:text-ink-600">/</span>
          <span className="text-ink-400">{TYPE_LABELS[note.type]}</span>
          <span className="text-ink-300 dark:text-ink-600">/</span>
          <span className="tabular-nums text-ink-400">{note.date}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-md border border-ink-200/80 p-0.5 text-[11.5px] dark:border-white/10">
            <button
              onClick={() => setMode('edit')}
              className={cn(
                'flex items-center gap-1 rounded px-2 py-1 transition',
                mode === 'edit'
                  ? 'bg-ink-800 text-white shadow-sm dark:bg-white dark:text-ink-900'
                  : 'text-ink-500 hover:text-ink-800 dark:text-ink-400 dark:hover:text-ink-100'
              )}
            >
              <Pencil size={11} /> 编辑
            </button>
            <button
              onClick={() => setMode('preview')}
              className={cn(
                'flex items-center gap-1 rounded px-2 py-1 transition',
                mode === 'preview'
                  ? 'bg-ink-800 text-white shadow-sm dark:bg-white dark:text-ink-900'
                  : 'text-ink-500 hover:text-ink-800 dark:text-ink-400 dark:hover:text-ink-100'
              )}
            >
              <Eye size={11} /> 预览
            </button>
          </div>
          <button
            onClick={handleDelete}
            title="删除笔记"
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <article className="mx-auto w-full max-w-[780px] px-10 pb-24 pt-8">
          <div className="flex items-start gap-2">
            <input
              value={note.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="标题：一句话说清这条笔记讲什么"
              className="min-w-0 flex-1 bg-transparent text-[26px] font-bold leading-tight tracking-tight text-ink-900 outline-none placeholder:text-ink-300/80 dark:text-white dark:placeholder:text-ink-600"
            />
            <button
              onClick={generateTitle}
              disabled={generatingTitle}
              title="根据正文用 AI 生成标题（正文为空则用日期）"
              className="mt-1 flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] text-ink-400 transition hover:bg-ink-100 hover:text-accent-600 disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-accent-300"
            >
              {generatingTitle ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Wand2 size={14} />
              )}
              <span className="hidden sm:inline">生成标题</span>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex items-center gap-0.5 rounded-md bg-ink-100/70 p-0.5 dark:bg-white/5">
              {NOTE_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => set({ type })}
                  className={cn(
                    'rounded px-2 py-1 text-[11.5px] transition',
                    note.type === type
                      ? 'bg-white text-ink-800 shadow-sm dark:bg-white/15 dark:text-white'
                      : 'text-ink-500 hover:text-ink-700 dark:text-ink-400 dark:hover:text-ink-200'
                  )}
                >
                  {TYPE_LABELS[type]}
                </button>
              ))}
            </div>

            <select
              value={note.status}
              onChange={(e) => set({ status: e.target.value as NoteStatus })}
              className="rounded-md border border-ink-200 bg-white px-2 py-1 text-[11.5px] text-ink-600 dark:border-white/10 dark:bg-white/5 dark:text-ink-200"
            >
              {NOTE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1.5 text-[11.5px] text-ink-400">
              记录于
              <input
                type="date"
                value={note.date}
                onChange={(e) => set({ date: e.target.value })}
                className="rounded-md border border-ink-200 bg-white px-1.5 py-1 text-[11.5px] text-ink-600 dark:border-white/10 dark:bg-white/5 dark:text-ink-200"
              />
            </label>
          </div>

          <div className="mt-2.5">
            <TagEditor tags={note.tags} onChange={(tags) => set({ tags })} />
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px]">
            <span className="flex shrink-0 items-center gap-1 text-ink-400">
              <Folder size={11} /> 分组
            </span>
            <input
              list="note-group-options"
              value={note.group}
              onChange={(e) => set({ group: e.target.value })}
              placeholder="未分组"
              className="h-6 w-[150px] rounded-md border border-ink-200/70 bg-white px-1.5 text-[11.5px] text-ink-600 transition focus:border-accent-400 dark:border-white/10 dark:bg-white/5 dark:text-ink-200"
            />
            <datalist id="note-group-options">
              {groups.map((group) => (
                <option key={group} value={group} />
              ))}
            </datalist>
          </div>

          <div className="mt-2.5 flex items-center gap-2 text-[11.5px]">
            <span className="shrink-0 text-ink-400">来源</span>
            <input
              value={note.source}
              onChange={(e) => set({ source: e.target.value })}
              placeholder="链接、书籍或出处；自己的思考可留空"
              className="w-full max-w-[520px] border-b border-transparent bg-transparent pb-0.5 text-ink-600 transition focus:border-ink-300 dark:text-ink-300 dark:focus:border-white/20"
            />
          </div>

          <div className="mt-7 rounded-xl border border-accent-200/70 bg-gradient-to-br from-accent-50/80 to-white p-4 dark:border-accent-500/20 dark:from-accent-500/[0.08] dark:to-transparent">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <Sparkles size={13} className="text-accent-500" />
              <span className="text-[11.5px] font-semibold text-accent-700 dark:text-accent-300">
                一句话价值
              </span>
              <span className="text-[10.5px] text-accent-500/70 dark:text-accent-400/60">
                检索时会优先命中这里
              </span>
            </div>
            <AutoTextarea
              value={note.value}
              onChange={(e) => set({ value: e.target.value })}
              placeholder="这条笔记能帮我回答什么问题、用在哪？"
              className="text-[14.5px] leading-relaxed text-ink-700 placeholder:text-accent-400/60 dark:text-ink-100"
            />
          </div>

          <div className="mt-8">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                正文
              </span>
              {mode === 'edit' && (
                <button
                  onClick={openContent}
                  className="flex items-center gap-1 rounded-md bg-ink-100 px-2 py-1 text-[11.5px] text-ink-600 transition hover:bg-ink-200 dark:bg-white/5 dark:text-ink-300 dark:hover:bg-white/10"
                >
                  <PenLine size={11} /> {note.body.trim() ? '编辑内容' : '填写内容'}
                </button>
              )}
            </div>

            {mode === 'preview' ? (
              note.body.trim() ? (
                <div
                  className="note-prose"
                  onClick={handleProseClick}
                  dangerouslySetInnerHTML={{ __html: readingHtml }}
                />
              ) : (
                <p className="text-[13px] text-ink-300 dark:text-ink-600">这条笔记还没有正文。</p>
              )
            ) : note.body.trim() ? (
              <div
                role="button"
                tabIndex={0}
                onClick={openContent}
                className="group block w-full cursor-pointer rounded-xl border border-ink-200/70 bg-ink-50/30 p-4 text-left transition hover:border-accent-300 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-accent-500/40"
              >
                <div className="relative max-h-[300px] overflow-hidden">
                  <div className="note-prose" dangerouslySetInnerHTML={{ __html: readingHtml }} />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent dark:from-[#1a1a16]" />
                </div>
                <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-accent-600 group-hover:underline dark:text-accent-300">
                  <PenLine size={11} /> 点击打开大编辑区继续写
                </span>
              </div>
            ) : (
              <button
                onClick={openContent}
                className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink-300 py-12 text-ink-400 transition hover:border-accent-400 hover:text-accent-600 dark:border-white/15 dark:text-ink-500 dark:hover:border-accent-500/50 dark:hover:text-accent-300"
              >
                <PenLine size={20} />
                <span className="text-[12.5px]">点击填写正文内容</span>
                <span className="text-[11px] opacity-70">会打开一个更大的编辑区域</span>
              </button>
            )}
          </div>

          <RelationsSection
            note={note}
            notes={notes}
            onUpdate={set}
            onSelect={select}
            onCreate={(title) => create({ title, status: 'inbox', value: '', body: '' })}
            readOnly={mode === 'preview'}
          />

          <ReuseLogSection note={note} onUpdate={set} readOnly={mode === 'preview'} />
        </article>
      </div>
    </section>
  )
}

function EmptyPanel({ hasNotes }: { hasNotes: boolean }): JSX.Element {
  const openNewNote = useNotesStore((s) => s.openNewNote)
  const resetFilter = useNotesStore((s) => s.resetFilter)
  const setQuery = useNotesStore((s) => s.setQuery)

  if (hasNotes) {
    return (
      <section className="flex flex-1 items-center justify-center bg-white dark:bg-[#1a1a16]">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-ink-100 text-ink-400 dark:bg-white/5">
            <SearchX size={22} />
          </div>
          <p className="text-[13.5px] font-medium text-ink-600 dark:text-ink-300">
            当前筛选下没有笔记
          </p>
          <button
            onClick={() => {
              resetFilter()
              setQuery('')
            }}
            className="mt-3 text-[12px] text-accent-600 hover:underline dark:text-accent-300"
          >
            清除筛选条件
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="flex flex-1 items-center justify-center overflow-y-auto bg-white px-8 py-12 dark:bg-[#1a1a16]">
      <div className="w-full max-w-[600px] text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500 to-accent-700 text-white shadow-lg shadow-accent-500/20">
          <BookMarked size={26} />
        </div>
        <h2 className="text-[20px] font-bold tracking-tight text-ink-900 dark:text-white">
          让「存进去」和「找出来」的路足够短
        </h2>
        <p className="mx-auto mt-2 max-w-[420px] text-[12.5px] leading-relaxed text-ink-500 dark:text-ink-400">
          收集 → 检索 → 复用。别追求全整理，先记下来，整理交给搜索。
        </p>

        <div className="mt-8 grid gap-3 text-left sm:grid-cols-3">
          <StepCard
            icon={<Inbox size={16} />}
            step="01"
            title="收集"
            desc="随手记，先丢进收件箱。不分类、不归档。"
          />
          <StepCard
            icon={<Search size={16} />}
            step="02"
            title="检索"
            desc="搜「一句话价值」、标签和关联，而不是靠目录。"
          />
          <StepCard
            icon={<Repeat2 size={16} />}
            step="03"
            title="复用"
            desc="用过了补一条复用记录，笔记越用越准。"
          />
        </div>

        <button
          onClick={openNewNote}
          className="mt-8 inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-5 py-2.5 text-[13px] font-medium text-white shadow-sm transition hover:bg-accent-700 active:scale-[0.99]"
        >
          <Plus size={15} /> 记下第一条
        </button>
        <p className="mt-4 text-[11px] text-ink-400">
          按 Ctrl N 新建 · Ctrl K 搜索 · 笔记会以 Markdown 存进本地文件夹
        </p>
      </div>
    </section>
  )
}

function StepCard({
  icon,
  step,
  title,
  desc
}: {
  icon: ReactNode
  step: string
  title: string
  desc: string
}): JSX.Element {
  return (
    <div className="rounded-xl border border-ink-200/70 bg-ink-50/60 p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex items-center justify-between text-accent-600 dark:text-accent-300">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-100 dark:bg-accent-500/15">
          {icon}
        </div>
        <span className="text-[10px] font-semibold tracking-wider text-ink-300 dark:text-ink-600">
          {step}
        </span>
      </div>
      <h3 className="mt-2.5 text-[12.5px] font-semibold text-ink-800 dark:text-ink-100">{title}</h3>
      <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500 dark:text-ink-400">{desc}</p>
    </div>
  )
}
