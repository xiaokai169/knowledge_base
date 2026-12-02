import { app, ipcMain, type BrowserWindow } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { autoUpdater, type UpdateInfo } from 'electron-updater'
import type { UpdaterStatus } from '../shared/updater'

/** 把最近一次更新检查结果落盘,便于排查"更新是否真的连上了" */
function writeStatus(status: UpdaterStatus): void {
  try {
    const file = path.join(app.getPath('userData'), 'update-status.json')
    fs.writeFileSync(
      file,
      JSON.stringify({ ...status, at: new Date().toISOString() }, null, 2),
      'utf-8'
    )
  } catch {
    // 诊断文件写入失败不影响主流程
  }
}

function notesToString(info: UpdateInfo): string {
  const notes = info.releaseNotes
  if (typeof notes === 'string') return notes
  if (Array.isArray(notes)) return notes.map((n) => n.note ?? '').join('\n')
  return ''
}

export function registerUpdater(getWindow: () => BrowserWindow | null): void {
  const send = (status: UpdaterStatus): void => {
    writeStatus(status)
    getWindow()?.webContents.send('updater:status', status)
  }

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('checking-for-update', () => send({ state: 'checking' }))
  autoUpdater.on('update-available', (info: UpdateInfo) =>
    send({
      state: 'available',
      version: info.version,
      releaseNotes: notesToString(info)
    })
  )
  autoUpdater.on('update-not-available', (info: UpdateInfo) =>
    send({
      state: 'not-available',
      version: info.version,
      checkedAt: new Date().toISOString()
    })
  )
  autoUpdater.on('download-progress', (p) =>
    send({
      state: 'downloading',
      percent: p.percent,
      bytesPerSecond: p.bytesPerSecond,
      transferred: p.transferred,
      total: p.total
    })
  )
  autoUpdater.on('update-downloaded', (info: UpdateInfo) =>
    send({ state: 'downloaded', version: info.version })
  )
  autoUpdater.on('error', (err: Error) =>
    send({ state: 'error', message: err?.message ?? String(err) })
  )

  ipcMain.handle('updater:check', async () => {
    if (!app.isPackaged) {
      return { ok: false, message: '开发模式下不检查更新，请在安装版中使用' }
    }
    try {
      await autoUpdater.checkForUpdates()
      return { ok: true }
    } catch (err) {
      return { ok: false, message: (err as Error).message }
    }
  })

  ipcMain.handle('updater:download', async () => {
    try {
      await autoUpdater.downloadUpdate()
      return { ok: true }
    } catch (err) {
      return { ok: false, message: (err as Error).message }
    }
  })

  ipcMain.on('updater:install', () => {
    setImmediate(() => autoUpdater.quitAndInstall())
  })

  // 安装版启动后自动检查一次
  if (app.isPackaged) {
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch((err) => {
        console.error('[updater] 自动检查更新失败', err)
      })
    }, 2500)
  }
}
