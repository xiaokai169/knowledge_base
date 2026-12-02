import { useState } from 'react'
import { Hash, X } from 'lucide-react'

interface Props {
  tags: string[]
  onChange: (tags: string[]) => void
}

export default function TagEditor({ tags, onChange }: Props): JSX.Element {
  const [input, setInput] = useState('')

  const commit = (): void => {
    const parts = input
      .split(/[\s,，]+/)
      .map((s) => s.replace(/^#+/, '').trim())
      .filter(Boolean)
    if (!parts.length) {
      setInput('')
      return
    }
    const next = [...tags]
    for (const p of parts) if (!next.includes(p)) next.push(p)
    onChange(next)
    setInput('')
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-md bg-ink-100 px-1.5 py-0.5 text-[11.5px] text-ink-600 dark:bg-white/10 dark:text-ink-200"
        >
          <Hash size={9} className="opacity-50" />
          {tag}
          <button
            type="button"
            onClick={() => onChange(tags.filter((t) => t !== tag))}
            className="text-ink-400 transition hover:text-red-500"
          >
            <X size={10} />
          </button>
        </span>
      ))}
      <div className="inline-flex items-center gap-0.5 rounded-md border border-dashed border-ink-300 px-1.5 py-0.5 text-[11.5px] transition focus-within:border-accent-400 dark:border-white/15">
        <Hash size={9} className="text-ink-400" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              commit()
            } else if (e.key === 'Backspace' && !input && tags.length) {
              onChange(tags.slice(0, -1))
            }
          }}
          onBlur={() => input && commit()}
          placeholder="添加标签"
          className="w-[68px] bg-transparent text-ink-700 dark:text-ink-200"
        />
      </div>
    </div>
  )
}
