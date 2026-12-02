import { app, ipcMain, shell } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import {
  Note,
  NewNoteInput,
  parseNote,
  serializeNote,
  slugify,
  toDateString,
  EMPTY_SOURCE
} from '../shared/note'

export function notesDir(): string {
  return path.join(app.getPath('userData'), 'notes')
}

function ensureDir(): void {
  const dir = notesDir()
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

function notePath(id: string): string {
  return path.join(notesDir(), `${id}.md`)
}

function makeId(title: string): string {
  const slug = slugify(title || 'note')
  const suffix = randomBytes(2).toString('hex')
  let id = `${slug}-${suffix}`
  let i = 1
  while (fs.existsSync(notePath(id))) {
    id = `${slug}-${suffix}-${i++}`
  }
  return id
}

function readStat(file: string): { birthtime: string; mtime: string } | undefined {
  try {
    const st = fs.statSync(file)
    return { birthtime: st.birthtime.toISOString(), mtime: st.mtime.toISOString() }
  } catch {
    return undefined
  }
}

export function listNotes(): Note[] {
  ensureDir()
  const files = fs
    .readdirSync(notesDir())
    .filter((f) => f.toLowerCase().endsWith('.md'))

  const notes: Note[] = []
  for (const file of files) {
    const full = path.join(notesDir(), file)
    try {
      const raw = fs.readFileSync(full, 'utf-8')
      const id = path.basename(file, path.extname(file))
      const note = parseNote(raw, id, readStat(full))
      notes.push(note)
    } catch (err) {
      console.error('读取笔记失败:', full, err)
    }
  }
  notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return notes
}

export function getNote(id: string): Note | null {
  try {
    const full = notePath(id)
    if (!fs.existsSync(full)) return null
    const raw = fs.readFileSync(full, 'utf-8')
    return parseNote(raw, id, readStat(full))
  } catch {
    return null
  }
}

export function createNote(input: NewNoteInput = {}): Note {
  ensureDir()
  const now = new Date()
  const title = input.title?.trim() || '无标题笔记'
  const note: Note = {
    id: makeId(title),
    title,
    type: input.type ?? 'concept',
    tags: input.tags ?? [],
    source: input.source ?? EMPTY_SOURCE,
    date: toDateString(now),
    status: input.status ?? 'inbox',
    value: input.value ?? '',
    body: input.body ?? '',
    relations: [],
    reuseLog: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  }
  writeNote(note)
  return note
}

export function writeNote(note: Note): Note {
  ensureDir()
  fs.writeFileSync(notePath(note.id), serializeNote(note), 'utf-8')
  return note
}

export function updateNote(id: string, patch: Partial<Note>): Note | null {
  const existing = getNote(id)
  if (!existing) return null
  const merged: Note = {
    ...existing,
    ...patch,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString()
  }
  writeNote(merged)
  return merged
}

export async function deleteNote(id: string): Promise<void> {
  const full = notePath(id)
  if (!fs.existsSync(full)) return
  try {
    await shell.trashItem(full)
  } catch {
    fs.unlinkSync(full)
  }
}

export function registerNotesIpc(): void {
  ipcMain.handle('notes:list', () => listNotes())
  ipcMain.handle('notes:get', (_e, id: string) => getNote(id))
  ipcMain.handle('notes:create', (_e, input: NewNoteInput) => createNote(input))
  ipcMain.handle('notes:update', (_e, id: string, patch: Partial<Note>) => updateNote(id, patch))
  ipcMain.handle('notes:delete', (_e, id: string) => deleteNote(id))
  ipcMain.handle('notes:reveal', () => {
    ensureDir()
    return shell.openPath(notesDir())
  })
}
