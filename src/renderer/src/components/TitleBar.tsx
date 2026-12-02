import { useEffect, useState } from 'react'
import { Minus, Square, Copy, X, BookMarked } from 'lucide-react'
import { cn } from '../lib/utils'

interface Props {
  dark: boolean
}

export default function TitleBar({ dark }: Props): JSX.Element {
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    window.api.window.isMaximized().then(setMaximized)
    const off = window.api.window.onMaximized(setMaximized)
    return off
  }, [])

  return (
    <header className="drag relative z-20 flex h-10 shrink-0 items-center justify-between border-b border-ink-200/70 bg-ink-50/80 backdrop-blur dark:border-white/5 dark:bg-[#171714]/80">
      <div className="flex items-center gap-2.5 pl-4">
        <div className="flex h-5 w-5 items-center justify-center rounded-[6px] bg-gradient-to-br from-accent-500 to-accent-700 text-white shadow-sm">
          <BookMarked size={12} strokeWidth={2.4} />
        </div>
        <span className="text-[12.5px] font-semibold tracking-wide text-ink-700 dark:text-ink-200">
          知识库
        </span>
        <span className="hidden text-[11px] text-ink-400 sm:inline">收集 · 检索 · 复用</span>
      </div>

      <div className="no-drag flex h-full items-stretch">
        <button
          onClick={() => window.api.window.minimize()}
          className="flex w-11 items-center justify-center text-ink-500 transition hover:bg-ink-200/60 dark:text-ink-400 dark:hover:bg-white/10"
          title="最小化"
        >
          <Minus size={14} />
        </button>
        <button
          onClick={() => window.api.window.toggleMaximize()}
          className="flex w-11 items-center justify-center text-ink-500 transition hover:bg-ink-200/60 dark:text-ink-400 dark:hover:bg-white/10"
          title={maximized ? '还原' : '最大化'}
        >
          {maximized ? <Copy size={12} /> : <Square size={12} />}
        </button>
        <button
          onClick={() => window.api.window.close()}
          className={cn(
            'flex w-11 items-center justify-center text-ink-500 transition',
            'hover:bg-red-500 hover:text-white dark:text-ink-400'
          )}
          title="关闭"
        >
          <X size={15} />
        </button>
      </div>
    </header>
  )
}
