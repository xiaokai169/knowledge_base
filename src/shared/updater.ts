// 自动更新状态,主进程 / preload / 渲染进程共用

export type UpdaterStatus =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'not-available'; version: string; checkedAt: string }
  | { state: 'available'; version: string; releaseNotes: string }
  | {
      state: 'downloading'
      percent: number
      bytesPerSecond: number
      transferred: number
      total: number
    }
  | { state: 'downloaded'; version: string }
  | { state: 'error'; message: string }

export interface UpdaterCheckResult {
  ok: boolean
  message?: string
}
