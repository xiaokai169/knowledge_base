import { useEffect, useMemo } from 'react'
import { Loader2 } from 'lucide-react'
import TitleBar from './components/TitleBar'
import Sidebar from './components/Sidebar'
import NoteList from './components/NoteList'
import NotePanel from './components/NotePanel'
import UpdateBanner from './components/UpdateBanner'
import NewNoteDialog from './components/NewNoteDialog'
import SettingsDialog from './components/SettingsDialog'
import { useNotesStore } from './store/useNotes'
import { filterNotes } from './lib/filter'
import { useTheme } from './hooks/useTheme'
import { useUpdater } from './hooks/useUpdater'

export default function App(): JSX.Element {
  const { dark, toggle } = useTheme()
  const updater = useUpdater()

  const notes = useNotesStore((s) => s.notes)
  const loaded = useNotesStore((s) => s.loaded)
  const load = useNotesStore((s) => s.load)
  const query = useNotesStore((s) => s.query)
  const filter = useNotesStore((s) => s.filter)
  const selectedId = useNotesStore((s) => s.selectedId)
  const select = useNotesStore((s) => s.select)
  const openNewNote = useNotesStore((s) => s.openNewNote)

  const visible = useMemo(() => filterNotes(notes, query, filter), [notes, query, filter])

  useEffect(() => {
    load()
  }, [load])

  // 筛选/搜索结果变化时,让选中项始终落在可见结果内
  useEffect(() => {
    if (!loaded) return
    if (visible.length === 0) {
      if (selectedId !== null) select(null)
      return
    }
    if (!selectedId || !visible.some((n) => n.id === selectedId)) {
      select(visible[0].id)
    }
  }, [visible, selectedId, loaded, select])

  // 全局快捷键
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const meta = e.ctrlKey || e.metaKey
      if (!meta) return
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault()
        openNewNote()
      } else if (e.key.toLowerCase() === 'k') {
        e.preventDefault()
        const el = document.getElementById('global-search') as HTMLInputElement | null
        el?.focus()
        el?.select()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openNewNote])

  if (!loaded) {
    return (
      <div className="flex h-full flex-col">
        <TitleBar dark={dark} />
        <div className="flex flex-1 items-center justify-center text-ink-400">
          <Loader2 size={18} className="animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <TitleBar dark={dark} />
      <UpdateBanner
        status={updater.status}
        onDownload={updater.download}
        onInstall={updater.install}
        onDismiss={updater.dismiss}
        onRetry={updater.check}
      />
      <div className="flex min-h-0 flex-1">
        <Sidebar
          notes={notes}
          dark={dark}
          onToggleTheme={toggle}
          onCheckUpdate={updater.check}
        />
        <NoteList notes={visible} total={notes.length} />
        <NotePanel />
      </div>
      <NewNoteDialog />
      <SettingsDialog />
    </div>
  )
}
