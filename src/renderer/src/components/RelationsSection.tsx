import { useState } from 'react'
import { ArrowUpRight, Link2, Plus, X } from 'lucide-react'
import type { Note } from '@shared/note'
import { backlinksFor } from '../lib/filter'

interface Props {
  note: Note
  notes: Note[]
  onUpdate: (patch: Partial<Note>) => void
  onSelect: (id: string) => void
  onCreate: (title: string) => void
  readOnly?: boolean
}

export default function RelationsSection({
  note,
  notes,
  onUpdate,
  onSelect,
  onCreate,
  readOnly = false
}: Props): JSX.Element {
  const [input, setInput] = useState('')
  const backlinks = backlinksFor(note, notes)

  const addRelation = (): void => {
    const title = input.trim()
    if (!title) return
    if (!note.relations.includes(title)) {
      onUpdate({ relations: [...note.relations, title] })
    }
    setInput('')
  }

  const removeRelation = (title: string): void => {
    onUpdate({ relations: note.relations.filter((r) => r !== title) })
  }

  return (
    <section className="mt-10 border-t border-ink-200/70 pt-6 dark:border-white/5">
      <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
        <Link2 size={12} /> 关联
      </h3>

      <div className="mt-3 grid gap-5 sm:grid-cols-2">
        <div>
          <div className="mb-2 text-[11px] text-ink-400">我指向</div>
          <div className="flex flex-wrap gap-1.5">
            {note.relations.map((title) => {
              const target = notes.find((n) => n.title === title)
              return target ? (
                <span
                  key={title}
                  className="group inline-flex items-center gap-0.5 rounded-md border border-ink-200 bg-white px-2 py-0.5 text-[11.5px] text-ink-600 transition hover:border-accent-300 hover:text-accent-700 dark:border-white/10 dark:bg-white/5 dark:text-ink-200 dark:hover:border-accent-500/40"
                >
                  <button onClick={() => onSelect(target.id)} className="flex items-center gap-0.5">
                    {title}
                    <ArrowUpRight size={10} className="opacity-50" />
                  </button>
                  {!readOnly && (
                    <button
                      onClick={() => removeRelation(title)}
                      className="ml-0.5 text-ink-300 opacity-0 transition hover:text-red-500 group-hover:opacity-100"
                    >
                      <X size={10} />
                    </button>
                  )}
                </span>
              ) : (
                <span
                  key={title}
                  className="group inline-flex items-center gap-1 rounded-md border border-dashed border-ink-300 px-2 py-0.5 text-[11.5px] text-ink-500 dark:border-white/15 dark:text-ink-400"
                >
                  {title}
                  {!readOnly && (
                    <>
                      <button
                        onClick={() => onCreate(title)}
                        className="flex items-center gap-0.5 text-accent-600 hover:underline dark:text-accent-300"
                      >
                        <Plus size={9} /> 新建
                      </button>
                      <button
                        onClick={() => removeRelation(title)}
                        className="text-ink-300 hover:text-red-500"
                      >
                        <X size={10} />
                      </button>
                    </>
                  )}
                </span>
              )
            })}
            {note.relations.length === 0 && (
              <span className="text-[11.5px] text-ink-300 dark:text-ink-500">还没有关联笔记</span>
            )}
          </div>

          {!readOnly && (
            <div className="mt-2 flex items-center gap-1.5">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addRelation()
                  }
                }}
                placeholder="输入要关联的笔记标题，回车添加"
                className="h-7 w-full rounded-md border border-dashed border-ink-300 bg-transparent px-2 text-[11.5px] text-ink-600 transition focus:border-accent-400 dark:border-white/15 dark:text-ink-200"
              />
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] text-ink-400">
            指向我
            <span className="rounded bg-ink-100 px-1 text-[10px] dark:bg-white/5">
              {backlinks.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {backlinks.map((n) => (
              <button
                key={n.id}
                onClick={() => onSelect(n.id)}
                className="inline-flex items-center gap-0.5 rounded-md bg-sky-50 px-2 py-0.5 text-[11.5px] text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/20"
              >
                {n.title}
                <ArrowUpRight size={10} className="opacity-60" />
              </button>
            ))}
            {backlinks.length === 0 && (
              <span className="text-[11.5px] text-ink-300 dark:text-ink-500">
                还没有笔记链接到这里
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
