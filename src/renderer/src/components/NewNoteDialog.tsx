import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  FilePlus2,
  Loader2,
  Settings2,
  Sparkles,
  Wand2,
  X
} from 'lucide-react'
import type { AIOrganizedNote } from '@shared/ai'
import { NOTE_TYPES, TYPE_LABELS } from '@shared/note'
import { useNotesStore } from '../store/useNotes'
import Modal from './Modal'
import TagEditor from './TagEditor'
import AutoTextarea from './AutoTextarea'
import { cn } from '../lib/utils'

type Step = 'input' | 'organizing' | 'preview'

export default function NewNoteDialog(): JSX.Element | null {
  const open = useNotesStore((s) => s.newNoteOpen)
  const close = useNotesStore((s) => s.closeNewNote)
  const create = useNotesStore((s) => s.create)
  const groups = useNotesStore((s) => s.groups)
  const aiConfig = useNotesStore((s) => s.aiConfig)
  const openSettings = useNotesStore((s) => s.openSettings)

  const [step, setStep] = useState<Step>('input')
  const [raw, setRaw] = useState('')
  const [draft, setDraft] = useState<AIOrganizedNote | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!open) return
    setStep('input')
    setRaw('')
    setDraft(null)
    setError(null)
    setBusy(false)
    const timer = setTimeout(() => textareaRef.current?.focus(), 80)
    return () => clearTimeout(timer)
  }, [open])

  if (!open) return null

  const runAI = async (): Promise<void> => {
    if (!raw.trim()) {
      setError('先写一点内容吧')
      return
    }
    if (!aiConfig?.configured) {
      setError('还没有配置 AI,点右上角设置填写接口地址、密钥和模型')
      return
    }
    setError(null)
    setStep('organizing')
    const existingTitles = useNotesStore.getState().notes.map((n) => n.title)
    const res = await window.api.ai.organize({ content: raw, existingTitles })
    if (res.ok && res.data) {
      setDraft(res.data)
      setStep('preview')
    } else {
      setError(res.message ?? 'AI 整理失败,请重试')
      setStep('input')
    }
  }

  const blankCreate = async (): Promise<void> => {
    setBusy(true)
    const firstLine = raw.trim().split('\n')[0] ?? ''
    const note = await create({
      title: firstLine.slice(0, 40) || undefined,
      body: raw.trim()
    })
    setBusy(false)
    if (note) close()
  }

  const confirmCreate = async (): Promise<void> => {
    if (!draft) return
    setBusy(true)
    const note = await create({
      title: draft.title,
      type: draft.type,
      tags: draft.tags,
      group: draft.group,
      source: draft.source,
      value: draft.value,
      body: draft.body,
      relations: draft.relations
    })
    setBusy(false)
    if (note) close()
  }

  const patchDraft = (patch: Partial<AIOrganizedNote>): void =>
    setDraft((d) => (d ? { ...d, ...patch } : d))

  return (
    <Modal open={open} onClose={close} className="max-w-[700px]">
      <div className="flex items-center justify-between border-b border-ink-200/70 px-5 py-3.5 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          {step === 'preview' && (
            <button
              onClick={() => setStep('input')}
              className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-white/10 dark:hover:text-white"
              title="返回"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div>
            <h2 className="text-[15px] font-semibold text-ink-900 dark:text-white">
              {step === 'preview' ? '确认这条笔记' : '新建笔记'}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-ink-400">
              {step === 'preview'
                ? 'AI 已按固定格式整理,可直接修改后再保存'
                : '随手写,AI 会整理成标题/类型/标签/价值句/正文/关联'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={openSettings}
            title="AI 设置"
            className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <Settings2 size={15} />
          </button>
          <button
            onClick={close}
            className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        {step === 'input' && (
          <div>
            <textarea
              ref={textareaRef}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault()
                  runAI()
                }
              }}
              placeholder={
                '把想记的东西直接写/粘在这里。\n\n不用管格式——AI 会整理出标题、类型、标签、一句话价值、正文和相关笔记。也可以点「空白创建」自己写。'
              }
              className="min-h-[260px] w-full resize-none rounded-xl border border-ink-200 bg-ink-50/50 p-4 text-[13.5px] leading-relaxed text-ink-700 transition focus:border-accent-400 focus:bg-white focus:ring-2 focus:ring-accent-500/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-ink-100 dark:focus:bg-white/[0.06]"
            />
            {error && (
              <div className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-600 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}
            {!aiConfig?.configured && (
              <button
                onClick={openSettings}
                className="mt-2 flex w-full items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-left text-[11.5px] text-amber-700 transition hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-300"
              >
                <Wand2 size={13} />
                还没配置 AI 接口,点这里填写(支持 DeepSeek / Kimi / 智谱 / OpenAI / Ollama)
              </button>
            )}
          </div>
        )}

        {step === 'organizing' && (
          <div className="flex flex-col items-center justify-center py-24 text-ink-400">
            <Loader2 size={24} className="animate-spin text-accent-500" />
            <p className="mt-3 text-[13px] text-ink-500">AI 正在整理…</p>
            <p className="mt-1 text-[11px]">通常几秒钟,请稍候</p>
          </div>
        )}

        {step === 'preview' && draft && (
          <div className="space-y-4">
            <input
              value={draft.title}
              onChange={(e) => patchDraft({ title: e.target.value })}
              placeholder="标题"
              className="w-full bg-transparent text-[20px] font-bold leading-snug text-ink-900 outline-none placeholder:text-ink-300 dark:text-white"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-0.5 rounded-md bg-ink-100/70 p-0.5 dark:bg-white/5">
                {NOTE_TYPES.map((type) => (
                  <button
                    key={type}
                    onClick={() => patchDraft({ type })}
                    className={cn(
                      'rounded px-2 py-1 text-[11.5px] transition',
                      draft.type === type
                        ? 'bg-white text-ink-800 shadow-sm dark:bg-white/15 dark:text-white'
                        : 'text-ink-500 hover:text-ink-700 dark:text-ink-400'
                    )}
                  >
                    {TYPE_LABELS[type]}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-[11.5px] text-ink-400">
                分组
                <input
                  list="ai-group-options"
                  value={draft.group}
                  onChange={(e) => patchDraft({ group: e.target.value })}
                  placeholder="可选"
                  className="h-7 w-[120px] rounded-md border border-ink-200 bg-white px-2 text-[11.5px] text-ink-600 dark:border-white/10 dark:bg-white/5 dark:text-ink-200"
                />
                <datalist id="ai-group-options">
                  {groups.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </div>
            </div>

            <TagEditor tags={draft.tags} onChange={(tags) => patchDraft({ tags })} />

            <div className="rounded-xl border border-accent-200/70 bg-accent-50/60 p-3 dark:border-accent-500/20 dark:bg-accent-500/[0.06]">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-accent-600 dark:text-accent-300">
                <Sparkles size={12} /> 一句话价值
              </div>
              <AutoTextarea
                value={draft.value}
                onChange={(e) => patchDraft({ value: e.target.value })}
                placeholder="这条能帮我回答什么问题、用在哪?"
                className="text-[13.5px] leading-relaxed text-ink-700 dark:text-ink-100"
              />
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                正文
              </div>
              <textarea
                value={draft.body}
                onChange={(e) => patchDraft({ body: e.target.value })}
                className="source-editor min-h-[160px] w-full resize-y rounded-lg border border-ink-200 bg-ink-50/60 p-3 text-ink-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-ink-200"
              />
            </div>

            <div className="flex items-center gap-2 text-[11.5px]">
              <span className="shrink-0 text-ink-400">来源</span>
              <input
                value={draft.source}
                onChange={(e) => patchDraft({ source: e.target.value })}
                placeholder="链接、书名或出处;可留空"
                className="w-full border-b border-transparent bg-transparent pb-0.5 text-ink-600 focus:border-ink-300 dark:text-ink-300"
              />
            </div>

            {draft.relations.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-ink-400">关联</span>
                {draft.relations.map((r) => (
                  <span
                    key={r}
                    className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"
                  >
                    {r}
                    <button
                      onClick={() =>
                        patchDraft({ relations: draft.relations.filter((x) => x !== r) })
                      }
                      className="opacity-50 hover:opacity-100"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-ink-200/70 px-5 py-3 dark:border-white/10">
        <div className="text-[11px] text-ink-400">
          {step === 'input' ? 'Ctrl + Enter 快速整理' : '保存后仍可继续编辑'}
        </div>
        <div className="flex items-center gap-2">
          {step !== 'preview' ? (
            <>
              <button
                onClick={blankCreate}
                disabled={busy || step === 'organizing'}
                className="rounded-lg px-3 py-1.5 text-[12px] text-ink-500 transition hover:bg-ink-100 disabled:opacity-40 dark:text-ink-400 dark:hover:bg-white/5"
              >
                空白创建
              </button>
              <button
                onClick={runAI}
                disabled={busy || step === 'organizing'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-1.5 text-[12px] font-medium text-white shadow-sm transition hover:bg-accent-700 disabled:opacity-50"
              >
                {step === 'organizing' ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Sparkles size={13} />
                )}
                用 AI 整理
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setStep('input')}
                className="rounded-lg px-3 py-1.5 text-[12px] text-ink-500 transition hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-white/5"
              >
                返回修改
              </button>
              <button
                onClick={confirmCreate}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-1.5 text-[12px] font-medium text-white shadow-sm transition hover:bg-accent-700 disabled:opacity-50"
              >
                {busy ? <Loader2 size={13} className="animate-spin" /> : <FilePlus2 size={13} />}
                创建笔记
              </button>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
