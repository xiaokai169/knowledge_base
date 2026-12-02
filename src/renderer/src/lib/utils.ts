import { clsx, type ClassValue } from 'clsx'
import type { NoteStatus, NoteType } from '@shared/note'
import { STATUS_LABELS, TYPE_LABELS } from '@shared/note'

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs)
}

export const statusMeta: Record<
  NoteStatus,
  { label: string; dot: string; chip: string; ring: string }
> = {
  inbox: {
    label: STATUS_LABELS.inbox,
    dot: 'bg-amber-400',
    chip: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20',
    ring: 'ring-amber-400'
  },
  usable: {
    label: STATUS_LABELS.usable,
    dot: 'bg-emerald-500',
    chip: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20',
    ring: 'ring-emerald-500'
  },
  reused: {
    label: STATUS_LABELS.reused,
    dot: 'bg-sky-500',
    chip: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20',
    ring: 'ring-sky-500'
  }
}

export const typeMeta: Record<NoteType, { label: string; icon: string }> = {
  concept: { label: TYPE_LABELS.concept, icon: '💡' },
  method: { label: TYPE_LABELS.method, icon: '🧩' },
  case: { label: TYPE_LABELS.case, icon: '📎' },
  resource: { label: TYPE_LABELS.resource, icon: '🔖' }
}

export function relativeDate(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const day = 24 * 60 * 60 * 1000
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / (60 * 1000))} 分钟前`
  if (diff < day && now.getDate() === d.getDate()) return '今天'
  if (diff < 2 * day) return '昨天'
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

export function truncate(text: string, max: number): string {
  if (!text) return ''
  return text.length > max ? text.slice(0, max) + '…' : text
}
