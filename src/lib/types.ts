/** reveal-later: 읽은 만큼만 열림(보지 않기) · show: 모두 보기 · never: 예전 '영원히 숨기기' */
export type SpoilerMode = 'reveal-later' | 'never' | 'show'
export type Visibility = 'public' | 'private'
export type NoteType = '감상' | '질문' | '밑줄'
export type SpineStyle = 'classic' | 'bold' | 'label'

export interface User { id: string; name: string; genres: string[]; spoilerMode: SpoilerMode }

export interface Book {
  id: string; rank: number; rankLabel?: string; title: string; author: string; publisher: string;
  pages: number; spineStyle: SpineStyle; tone: string; genre: string; height: number
  /** 사용 권한이 있는 표지 이미지 주소 (예: 출판사 제공 이미지, 도서 검색 API 썸네일). 없으면 타이포그래피 표지 */
  cover?: string
  /** 뒤표지 · 책등 이미지와 실제 비율(너비/높이) */
  back?: string
  spineImg?: string
  aspect?: { front: number; spine: number }
}

export interface Progress { bookId: string; page: number }

export interface Note {
  id: string; bookId: string; page: number; type: NoteType; text: string; author: string;
  visibility: Visibility; endingSpoiler: boolean; likes: number; mine?: boolean; x?: number; y?: number
}

export interface Transcription {
  id: string; bookId: string; page: number; text: string; visibility: Visibility; createdAt: number; sample?: boolean
}

export interface Reader { name: string; color: string; bookId: string }
