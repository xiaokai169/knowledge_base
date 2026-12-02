import { create } from 'zustand'
import type { NewNoteInput, Note } from '@shared/note'
import type { AIConfig, AIPublicConfig } from '@shared/ai'
import type { FilterState } from '../lib/filter'

type EditorMode = 'edit' | 'preview'

interface NotesStore {
  notes: Note[]
  groups: string[]
  aiConfig: AIPublicConfig | null
  loaded: boolean
  selectedId: string | null
  query: string
  filter: FilterState
  mode: EditorMode
  sourceMode: boolean
  newNoteOpen: boolean
  settingsOpen: boolean
  sidebarCollapsed: boolean

  load: () => Promise<void>
  select: (id: string | null) => void
  create: (input?: NewNoteInput) => Promise<Note | null>
  update: (id: string, patch: Partial<Note>) => void
  remove: (id: string) => Promise<void>
  setQuery: (query: string) => void
  setFilter: (patch: Partial<FilterState>) => void
  setMode: (mode: EditorMode) => void
  toggleSource: () => void
  resetFilter: () => void
  addGroup: (name: string) => Promise<void>
  removeGroup: (name: string) => Promise<void>
  saveAIConfig: (config: Partial<AIConfig>) => Promise<AIPublicConfig>
  openNewNote: () => void
  closeNewNote: () => void
  openSettings: () => void
  closeSettings: () => void
  toggleSidebar: () => void
}

const saveTimers = new Map<string, ReturnType<typeof setTimeout>>()
const pendingPatches = new Map<string, Partial<Note>>()

function scheduleSave(id: string): void {
  const existing = saveTimers.get(id)
  if (existing) clearTimeout(existing)
  saveTimers.set(
    id,
    setTimeout(() => {
      const patch = pendingPatches.get(id)
      pendingPatches.delete(id)
      saveTimers.delete(id)
      if (!patch) return
      window.api.notes.update(id, patch).catch((err) => console.error('保存失败', err))
    }, 350)
  )
}

export const initialFilter: FilterState = { status: 'all', type: 'all', tag: null, group: null }

export const useNotesStore = create<NotesStore>((set, get) => ({
  notes: [],
  groups: [],
  aiConfig: null,
  loaded: false,
  selectedId: null,
  query: '',
  filter: { ...initialFilter },
  mode: 'edit',
  sourceMode: false,
  newNoteOpen: false,
  settingsOpen: false,
  sidebarCollapsed: false,

  load: async () => {
    const [notes, groups, aiConfig] = await Promise.all([
      window.api.notes.list(),
      window.api.groups.list(),
      window.api.ai.getConfig()
    ])
    set((state) => ({
      notes,
      groups,
      aiConfig,
      loaded: true,
      selectedId: state.selectedId ?? notes[0]?.id ?? null
    }))
  },

  select: (id) => set({ selectedId: id, mode: 'edit', sourceMode: false }),

  create: async (input) => {
    try {
      const note = await window.api.notes.create(input)
      const groups = await window.api.groups.list()
      set((state) => ({
        notes: [note, ...state.notes],
        groups,
        selectedId: note.id,
        mode: 'edit',
        sourceMode: false,
        query: '',
        filter: { ...initialFilter }
      }))
      return note
    } catch (err) {
      console.error('创建笔记失败', err)
      return null
    }
  },

  update: (id, patch) => {
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...patch } : n))
    }))
    pendingPatches.set(id, { ...(pendingPatches.get(id) ?? {}), ...patch })
    scheduleSave(id)
  },

  remove: async (id) => {
    const timer = saveTimers.get(id)
    if (timer) clearTimeout(timer)
    saveTimers.delete(id)
    pendingPatches.delete(id)
    try {
      await window.api.notes.delete(id)
    } catch (err) {
      console.error('删除笔记失败', err)
    }
    set((state) => {
      const notes = state.notes.filter((n) => n.id !== id)
      const selectedId = state.selectedId === id ? (notes[0]?.id ?? null) : state.selectedId
      return { notes, selectedId }
    })
  },

  setQuery: (query) => set({ query }),
  setFilter: (patch) => set((state) => ({ filter: { ...state.filter, ...patch } })),
  setMode: (mode) => set({ mode }),
  toggleSource: () => set((state) => ({ sourceMode: !state.sourceMode })),
  resetFilter: () => set({ filter: { ...initialFilter } }),

  addGroup: async (name) => {
    const groups = await window.api.groups.create(name)
    set({ groups })
  },

  removeGroup: async (name) => {
    const groups = await window.api.groups.delete(name)
    const notes = await window.api.notes.list()
    set((state) => ({
      groups,
      notes,
      filter:
        state.filter.group === name ? { ...state.filter, group: null } : state.filter
    }))
  },

  saveAIConfig: async (config) => {
    const aiConfig = await window.api.ai.saveConfig(config)
    set({ aiConfig })
    return aiConfig
  },

  openNewNote: () => set({ newNoteOpen: true }),
  closeNewNote: () => set({ newNoteOpen: false }),
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }))
}))

export function useSelectedNote(): Note | null {
  return useNotesStore((state) => state.notes.find((n) => n.id === state.selectedId) ?? null)
}
