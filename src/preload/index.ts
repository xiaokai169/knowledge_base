import { contextBridge, ipcRenderer } from 'electron'
import type { NewNoteInput, Note } from '../shared/note'
import type { UpdaterCheckResult, UpdaterStatus } from '../shared/updater'
import type {
  AIConfig,
  AIOrganizeInput,
  AIPublicConfig,
  AIResult,
  AITitleResult
} from '../shared/ai'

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
  },
  groups: {
    list: (): Promise<string[]> => ipcRenderer.invoke('groups:list'),
    create: (name: string): Promise<string[]> => ipcRenderer.invoke('groups:create', name),
    delete: (name: string): Promise<string[]> => ipcRenderer.invoke('groups:delete', name)
  },
  ai: {
    getConfig: (): Promise<AIPublicConfig> => ipcRenderer.invoke('ai:get-config'),
    saveConfig: (config: Partial<AIConfig>): Promise<AIPublicConfig> =>
      ipcRenderer.invoke('ai:save-config', config),
    test: (): Promise<AIResult> => ipcRenderer.invoke('ai:test'),
    organize: (input: AIOrganizeInput): Promise<AIResult> =>
      ipcRenderer.invoke('ai:organize', input),
    generateTitle: (content: string): Promise<AITitleResult> =>
      ipcRenderer.invoke('ai:title', content)
  }
}

contextBridge.exposeInMainWorld('api', api)

export type Api = typeof api
