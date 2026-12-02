import { useEffect } from 'react'
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  Download,
  Loader2,
  RotateCw,
  X
} from 'lucide-react'
import type { UpdaterStatus } from '@shared/updater'
import { cn } from '../lib/utils'

interface Props {
  status: UpdaterStatus
  onDownload: () => void
  onInstall: () => void
  onDismiss: () => void
  onRetry: () => void
}

const base =
  'no-drag relative flex h-9 shrink-0 items-center gap-2 border-b px-4 text-[12px] animate-in'

const actionBtn =
  'rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-medium ring-1 ring-black/5 transition hover:bg-white dark:bg-white/10 dark:ring-white/10 dark:hover:bg-white/20'

function formatSpeed(bytes: number): string {
  if (!bytes) return ''
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB/s`
  return `${Math.max(1, Math.round(bytes / 1024))} KB/s`
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  return `${Math.round(bytes / 1024)} KB`
}

function firstLine(text: string): string {
  const line = text.split('\n').map((l) => l.trim()).find(Boolean) ?? ''
  return line.length > 60 ? line.slice(0, 60) + '…' : line
}

export default function UpdateBanner({
  status,
  onDownload,
  onInstall,
  onDismiss,
  onRetry
}: Props): JSX.Element | null {
  useEffect(() => {
    if (status.state === 'not-available') {
      const timer = setTimeout(onDismiss, 4000)
      return () => clearTimeout(timer)
    }
    return
  }, [status, onDismiss])

  if (status.state === 'idle') return null

  if (status.state === 'checking') {
    return (
      <div className={cn(base, 'border-ink-200/70 bg-ink-100/60 text-ink-500 dark:border-white/5 dark:bg-white/5 dark:text-ink-300')}>
        <Loader2 size={13} className="animate-spin" />
        正在检查更新…
      </div>
    )
  }

  if (status.state === 'not-available') {
    return (
      <div className={cn(base, 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300')}>
        <CheckCircle2 size={13} />
        已是最新版本（v{status.version}）
        <button onClick={onDismiss} className="ml-auto opacity-60 hover:opacity-100">
          <X size={13} />
        </button>
      </div>
    )
  }

  if (status.state === 'available') {
    return (
      <div className={cn(base, 'border-accent-200 bg-accent-50 text-accent-700 dark:border-accent-500/20 dark:bg-accent-500/10 dark:text-accent-200')}>
        <Download size={13} />
        <span>
          发现新版本 <b>v{status.version}</b>
        </span>
        {status.releaseNotes && (
          <span className="hidden truncate text-accent-500/70 sm:inline dark:text-accent-300/60">
            {firstLine(status.releaseNotes)}
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button onClick={onDownload} className={actionBtn}>
            下载更新
          </button>
          <button onClick={onDismiss} className="opacity-60 hover:opacity-100">
            <X size={13} />
          </button>
        </div>
      </div>
    )
  }

  if (status.state === 'downloading') {
    return (
      <div className={cn(base, 'border-accent-200 bg-accent-50 text-accent-700 dark:border-accent-500/20 dark:bg-accent-500/10 dark:text-accent-200')}>
        <ArrowDownToLine size={13} />
        <span>正在下载… {Math.round(status.percent)}%</span>
        {status.bytesPerSecond > 0 && (
          <span className="text-accent-500/70 dark:text-accent-300/60">
            {formatSpeed(status.bytesPerSecond)}
          </span>
        )}
        <span className="ml-auto text-[11px] text-accent-500/70 dark:text-accent-300/60">
          {formatBytes(status.transferred)} / {formatBytes(status.total)}
        </span>
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-accent-200/60 dark:bg-accent-500/20">
          <div
            className="h-full bg-accent-500 transition-all"
            style={{ width: `${Math.min(100, status.percent)}%` }}
          />
        </div>
      </div>
    )
  }

  if (status.state === 'downloaded') {
    return (
      <div className={cn(base, 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300')}>
        <CheckCircle2 size={13} />
        <span>
          新版本 <b>v{status.version}</b> 已下载，重启后生效
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={onInstall} className={actionBtn}>
            重启并安装
          </button>
          <button onClick={onDismiss} className="opacity-60 hover:opacity-100">
            <X size={13} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={cn(base, 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300')}>
      <AlertTriangle size={13} />
      <span className="truncate">更新失败：{status.message}</span>
      <div className="ml-auto flex items-center gap-2">
        <button onClick={onRetry} className={cn(actionBtn, 'flex items-center gap-1')}>
          <RotateCw size={11} /> 重试
        </button>
        <button onClick={onDismiss} className="opacity-60 hover:opacity-100">
          <X size={13} />
        </button>
      </div>
    </div>
  )
}
