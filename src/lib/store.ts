import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Note, SpoilerMode, Transcription, User, Visibility } from './types'

/** localStorage가 막힌 환경(샌드박스 등)에서도 죽지 않게 감싼 저장소 */
const safeStorage = createJSONStorage(() => {
  try {
    const t = '__seojae'; localStorage.setItem(t, t); localStorage.removeItem(t); return localStorage
  } catch {
    const m = new Map<string, string>()
    return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k) }
  }
})

export type NoteFilter = 'all' | 'mine' | 'hide'

interface State {
  user: User | null
  progress: Record<string, number>
  myNotes: Note[]
  liked: Record<string, number | true>  // 좋아요한 시각
  replies: Record<string, { text: string; author: string; at: number }[]>  // 질문 쪽지에 단 내 댓글
  transcriptions: Transcription[]
  cardEdits: Record<string, { text?: string; visibility?: Visibility }>  // 예시 카드 수정분
  lastBook: string
  lastPage: Record<string, number>
  demoReaders: boolean
  sound: boolean
  noteFilter: NoteFilter
  theme: 'light' | 'dark'
  setUser: (name: string, genres: string[]) => void
  setSpoilerMode: (m: SpoilerMode) => void
  logout: () => void
  setProgress: (bookId: string, page: number) => void
  addNote: (n: Omit<Note, 'id' | 'author' | 'likes' | 'mine'>) => void
  toggleLike: (id: string) => void
  addReply: (noteId: string, text: string) => void
  addTranscription: (t: { bookId: string; page: number; text: string; visibility: Visibility }) => void
  editCard: (id: string, patch: { text?: string; visibility?: Visibility }) => void
  setLast: (bookId: string, page?: number) => void
  set: (p: Partial<Pick<State, 'demoReaders' | 'sound' | 'noteFilter' | 'theme'>>) => void
}

export const useStore = create<State>()(persist((set, get) => ({
  user: null,
  progress: { gaho: 150, siddhartha: 60, mosun: 40, seoneul: 90, seneca: 120 },
  myNotes: [],
  liked: {},
  replies: {},
  transcriptions: [],
  cardEdits: {},
  lastBook: 'gaho',
  lastPage: {},
  demoReaders: true,
  sound: false,
  noteFilter: 'all',
  theme: 'light',
  setUser: (name, genres) => set({ user: { id: get().user?.id ?? 'u-' + Date.now().toString(36), name, genres, spoilerMode: get().user?.spoilerMode ?? 'reveal-later' } }),
  logout: () => set({ user: null }),
  setSpoilerMode: m => { const u = get().user; set({ user: u ? { ...u, spoilerMode: m } : { id: 'guest', name: '손님', genres: [], spoilerMode: m } }) },
  setProgress: (bookId, page) => set(s => ({ progress: { ...s.progress, [bookId]: page } })),
  addNote: n => set(s => ({ myNotes: [...s.myNotes, { ...n, id: 'my-' + Date.now().toString(36), author: s.user?.name || '나', likes: 0, mine: true }] })),
  addReply: (noteId, text) => set(s => ({ replies: { ...s.replies, [noteId]: [...(s.replies[noteId] ?? []), { text, author: s.user?.name || '나', at: Date.now() }] } })),
  toggleLike: id => set(s => { const l = { ...s.liked }; if (l[id]) delete l[id]; else l[id] = Date.now(); return { liked: l } }),
  addTranscription: t => set(s => ({ transcriptions: [{ ...t, id: 't-' + Date.now().toString(36), createdAt: Date.now() }, ...s.transcriptions] })),
  editCard: (id, patch) => set(s => s.transcriptions.some(t => t.id === id)
    ? { transcriptions: s.transcriptions.map(t => t.id === id ? { ...t, ...patch } : t) }
    : { cardEdits: { ...s.cardEdits, [id]: { ...s.cardEdits[id], ...patch } } }),
  setLast: (bookId, page) => set(s => ({ lastBook: bookId, lastPage: page != null ? { ...s.lastPage, [bookId]: page } : s.lastPage })),
  set: p => set(p),
}), { name: 'hamkke-seojae-v1', storage: safeStorage, version: 4, migrate: (s: any) => ({ ...s, theme: 'light', myNotes: (s?.myNotes ?? []).filter((n: any) => n.type !== '감정 스티커') }) }))

export const spoilerModeOf = (u: User | null): SpoilerMode => u?.spoilerMode ?? 'reveal-later'
