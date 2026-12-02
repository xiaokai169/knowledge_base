import { contextBridge, ipcRenderer } from 'electron'
import type { NewNoteInput, Note } from '../shared/note'
import type { UpdaterCheckResult, UpdaterStatus } from '../shared/updater'

const api = {
  notes: {
    list: (): Promise<Note[]> => ipcRenderer.invoke('notes:list'),
    get: (id: string): Promise<Note | null> => ipcRenderer.invoke('notes:get', id),
    create: (input?: NewNoteInput): Promise<Note> => ipcRenderer.invoke('notes:create', input ?? {}),
    update: (id: string, patch: Partial<Note>): Promise<Note | null> =>
      ipcRenderer.invoke('notes:update', id, patch),
    delete: (id: string): Promise<void> => ipcRenderer.invoke('notes:delete', id),
    reveal: (): Promise<string> => ipcRenderer.invoke('notes:reveal')
  },
  window: {
    minimize: (): void => ipcRenderer.send('window:minimize'),
    toggleMaximize: (): void => ipcRenderer.send('window:toggle-maximize'),
    close: (): void => ipcRenderer.send('window:close'),
    isMaximized: (): Promise<boolean> => ipcRenderer.invoke('window:is-maximized'),
    onMaximized: (cb: (value: boolean) => void): (() => void) => {
      const handler = (_e: unknown, value: boolean): void => cb(value)
      ipcRenderer.on('window:maximized', handler)
      return () => ipcRenderer.removeListener('window:maximized', handler)
    }
  },
  updater: {
    check: (): Promise<UpdaterCheckResult> => ipcRenderer.invoke('updater:check'),
    download: (): Promise<UpdaterCheckResult> => ipcRenderer.invoke('updater:download'),
    install: (): void => ipcRenderer.send('updater:install'),
    onStatus: (cb: (status: UpdaterStatus) => void): (() => void) => {
      const handler = (_e: unknown, status: UpdaterStatus): void => cb(status)
      ipcRenderer.on('updater:status', handler)
      return () => ipcRenderer.removeListener('updater:status', handler)
    }
  }
}

contextBridge.exposeInMainWorld('api', api)

export type Api = typeof api
