/** 데이터 접근 계층 (repository 패턴)
 *  지금은 목업 JSON + localStorage(zustand). 나중에 SupabaseNoteRepo로 갈아끼우면 화면 코드는 그대로다. */
import seed from '../data/notes.json'
import { BOOKS } from '../data/books'
import type { Book, Note, SpoilerMode } from './types'
import { useStore } from './store'

export interface NoteRepository {
  listByBook(bookId: string): Note[]
}

const SEED = seed as Note[]

export const localNoteRepo: NoteRepository = {
  listByBook(bookId) {
    const mine = useStore.getState().myNotes.filter(n => n.bookId === bookId)
    return [...SEED.filter(n => n.bookId === bookId), ...mine]
  },
}

export const noteRepo: NoteRepository = localNoteRepo

export const noteById = (id: string): Note | undefined => SEED.find(n => n.id === id) ?? useStore.getState().myNotes.find(n => n.id === id)

/* ── 스포일러 로직 (6-5) ───────────────────────── */
export function isLocked(n: Note, progress: number, book: Book) {
  if (n.mine) return false
  if (useStore.getState().user?.spoilerMode === 'show') return false // 스포일러 보기: 모두 연다
  if (n.endingSpoiler) return progress < book.pages
  return n.page > progress
}

/** '영원히 숨기기'면 가려진 쪽지는 아예 목록에서 뺀다 (책등 쪽지 수에도 미포함) */
export function visibleNotes(notes: Note[], progress: number, book: Book, mode: SpoilerMode) {
  return mode === 'never' ? notes.filter(n => !isLocked(n, progress, book)) : notes
}

/** 서가에 보이는 쪽지 수: 숫자 자체는 스포일러가 아니므로 가려진 쪽지도 센다 (내용은 책 안에서만 가려짐) */
export function noteCount(bookId: string, _progress?: number, _mode?: SpoilerMode) {
  return noteRepo.listByBook(bookId).length
}

/* ── 채팅 스포일러 검열 (6-4) ─────────────────── */
const KEYWORDS = ['결말', '범인', '죽', '반전', '마지막에', '엔딩', '스포']
export function chatIsSpoiler(text: string, progress: number) {
  const m = text.match(/p\.?\s?(\d+)/i)
  if (m && Number(m[1]) > progress) return true
  return KEYWORDS.some(k => text.includes(k))
}

export const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296 }
