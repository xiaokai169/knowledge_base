import type { Note, NoteStatus, NoteType } from '@shared/note'

export interface FilterState {
  status: NoteStatus | 'all'
  type: NoteType | 'all'
  tag: string | null
  group: string | null
}

export function scoreNote(note: Note, query: string): number {
  const q = query.trim().toLowerCase()
  if (!q) return 0
  let score = 0
  if (note.title.toLowerCase().includes(q)) score += 100
  if (note.value.toLowerCase().includes(q)) score += 60
  if (note.tags.some((t) => t.toLowerCase().includes(q))) score += 40
  if (note.source.toLowerCase().includes(q)) score += 20
  if (note.group.toLowerCase().includes(q)) score += 20
  if (note.body.toLowerCase().includes(q)) score += 10
  if (note.relations.some((r) => r.toLowerCase().includes(q))) score += 15
  return score
}

export function filterNotes(notes: Note[], query: string, filter: FilterState): Note[] {
  let list = notes
  if (filter.status !== 'all') list = list.filter((n) => n.status === filter.status)
  if (filter.type !== 'all') list = list.filter((n) => n.type === filter.type)
  if (filter.tag) list = list.filter((n) => n.tags.includes(filter.tag as string))
  if (filter.group) list = list.filter((n) => n.group === filter.group)

  const q = query.trim()
  if (q) {
    return list
      .map((n) => ({ n, s: scoreNote(n, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || b.n.updatedAt.localeCompare(a.n.updatedAt))
      .map((x) => x.n)
  }

  return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function tagFrequency(notes: Note[]): { tag: string; count: number }[] {
  const map = new Map<string, number>()
  for (const note of notes) {
    for (const tag of note.tags) {
      map.set(tag, (map.get(tag) ?? 0) + 1)
    }
  }
  return [...map.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

export function groupFrequency(notes: Note[]): { group: string; count: number }[] {
  const map = new Map<string, number>()
  let ungrouped = 0
  for (const note of notes) {
    if (note.group) map.set(note.group, (map.get(note.group) ?? 0) + 1)
    else ungrouped += 1
  }
  const list = [...map.entries()]
    .map(([group, count]) => ({ group, count }))
    .sort((a, b) => a.group.localeCompare(b.group))
  if (ungrouped > 0) list.push({ group: '', count: ungrouped })
  return list
}

export function countByStatus(notes: Note[], status: NoteStatus): number {
  return notes.filter((n) => n.status === status).length
}

export function IsFiltering(filter: FilterState, query: string): boolean {
  return Boolean(
    query.trim() ||
      filter.status !== 'all' ||
      filter.type !== 'all' ||
      filter.tag ||
      filter.group
  )
}

export function backlinksFor(note: Note, all: Note[]): Note[] {
  return all.filter(
    (n) =>
      n.id !== note.id &&
      (n.relations.includes(note.title) || n.body.includes(`[[${note.title}]]`))
  )
}
