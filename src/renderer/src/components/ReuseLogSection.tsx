import { useState } from 'react'
import { CalendarDays, Plus, Repeat2, Trash2 } from 'lucide-react'
import type { Note } from '@shared/note'
import { toDateString } from '@shared/note'

interface Props {
  note: Note
  onUpdate: (patch: Partial<Note>) => void
  readOnly?: boolean
}

export default function ReuseLogSection({ note, onUpdate, readOnly = false }: Props): JSX.Element {
  const [date, setDate] = useState(toDateString())
  const [text, setText] = useState('')

  const add = (): void => {
    const content = text.trim()
    if (!content) return
    onUpdate({
      reuseLog: [...note.reuseLog, { date: date || toDateString(), text: content }],
      status: 'reused'
    })
    setText('')
  }

  const removeAt = (index: number): void => {
    onUpdate({ reuseLog: note.reuseLog.filter((_, i) => i !== index) })
  }

  return (
    <section className="mt-8 border-t border-ink-200/70 pt-6 dark:border-white/5">
      <div className="flex items-center gap-2">
        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
          <Repeat2 size={12} /> 复用记录
        </h3>
        <span className="rounded bg-ink-100 px-1 text-[10px] text-ink-500 dark:bg-white/5 dark:text-ink-400">
          {note.reuseLog.length}
        </span>
      </div>
      <p className="mt-1 text-[11px] text-ink-400">
        用过了就记一笔，笔记会越用越准。
      </p>

      {note.reuseLog.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {note.reuseLog.map((entry, i) => (
            <li
              key={`${entry.date}-${i}`}
              className="group flex items-start gap-2.5 rounded-lg bg-ink-50 px-3 py-2 text-[12px] dark:bg-white/[0.03]"
            >
              <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[10px] tabular-nums text-ink-500 ring-1 ring-ink-200/70 dark:bg-white/10 dark:text-ink-300 dark:ring-white/10">
                <CalendarDays size={9} />
                {entry.date || '未记日期'}
              </span>
              <span className="min-w-0 flex-1 leading-relaxed text-ink-600 dark:text-ink-300">
                {entry.text}
              </span>
              {!readOnly && (
                <button
                  onClick={() => removeAt(i)}
                  className="mt-0.5 text-ink-300 opacity-0 transition hover:text-red-500 group-hover:opacity-100"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div
        className={
          readOnly
            ? 'hidden'
            : 'mt-3 flex flex-col gap-2 sm:flex-row sm:items-center'
        }
      >
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-8 shrink-0 rounded-md border border-ink-200 bg-white px-2 text-[11.5px] text-ink-600 dark:border-white/10 dark:bg-white/5 dark:text-ink-200"
        />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
          placeholder="用于什么任务 / 产出了什么…"
          className="h-8 flex-1 rounded-md border border-dashed border-ink-300 bg-transparent px-2.5 text-[12px] text-ink-700 transition focus:border-accent-400 dark:border-white/15 dark:text-ink-200"
        />
        <button
          onClick={add}
          disabled={!text.trim()}
          className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-md bg-accent-600 px-2.5 text-[11.5px] font-medium text-white transition hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={12} /> 记录
        </button>
      </div>
    </section>
  )
}
