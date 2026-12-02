import { useEffect, type ReactNode } from 'react'
import { cn } from '../lib/utils'

interface Props {
  open: boolean
  onClose: () => void
  children: ReactNode
  className?: string
}

export default function Modal({ open, onClose, children, className }: Props): JSX.Element | null {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 p-4 backdrop-blur-[3px] sm:p-8"
      onMouseDown={onClose}
    >
      <div
        className={cn(
          'animate-in flex max-h-[88vh] w-full flex-col overflow-hidden rounded-2xl border border-ink-200/80 bg-white shadow-2xl dark:border-white/10 dark:bg-[#211f1b]',
          className
        )}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
