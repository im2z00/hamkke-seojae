import { useEffect, useState } from 'react'
import { create } from 'zustand'

/** 해시 라우터. 아티팩트 뷰어가 #이름 형식만 넘겨주므로 경로를 하이픈으로 펴서 쓴다.
 *  /login → #login · /onboarding → #onboarding · /library → #library · /me → #me
 *  /book/[id]?page=n → #book-[id]-p[n] · /book/[id]/transcribe?page=n → #transcribe-[id]-p[n] */
export type Route =
  | { name: 'login' } | { name: 'onboarding' } | { name: 'library' } | { name: 'me' }
  | { name: 'book'; id: string; page?: number } | { name: 'transcribe'; id: string; page: number }

export function parse(h: string, hasUser: boolean): Route {
  const s = h.replace(/^#/, '')
  let m
  if ((m = s.match(/^book-([a-z0-9]+)(?:-p(\d+))?$/))) return { name: 'book', id: m[1], page: m[2] ? +m[2] : undefined }
  if ((m = s.match(/^transcribe-([a-z0-9]+)-p(\d+)$/))) return { name: 'transcribe', id: m[1], page: +m[2] }
  if (s === 'login' || s === 'onboarding' || s === 'library' || s === 'me') return { name: s }
  return hasUser ? { name: 'library' } : { name: 'onboarding' } // 첫 방문: 온보딩 → 방명록 → 서재
}

export const href = {
  login: '#login', onboarding: '#onboarding', library: '#library', me: '#me',
  book: (id: string, page?: number) => `#book-${id}${page != null ? `-p${page}` : ''}`,
  transcribe: (id: string, page: number) => `#transcribe-${id}-p${page}`,
}

/** 화면 이동. 주소창 해시는 될 때만 바꾸고(뷰어에 따라 막힘), 앱 안 이벤트로 항상 이동시킨다. */
let current = typeof location !== 'undefined' ? location.hash : ''
export function go(h: string) {
  current = h
  try { if (location.hash !== h) history.pushState(null, '', h) } catch { try { location.hash = h } catch { /* 주소 변경 불가: 앱 상태로만 이동 */ } }
  dispatchEvent(new CustomEvent('seojae:route', { detail: h }))
}

export function useHash() {
  const [h, setH] = useState(() => current)
  useEffect(() => {
    const onHash = () => { current = location.hash; setH(current) }
    const onRoute = (e: Event) => setH((e as CustomEvent<string>).detail)
    addEventListener('hashchange', onHash); addEventListener('popstate', onHash); addEventListener('seojae:route', onRoute)
    return () => { removeEventListener('hashchange', onHash); removeEventListener('popstate', onHash); removeEventListener('seojae:route', onRoute) }
  }, [])
  return h
}

/** <a href="#..."> 클릭도 같은 경로로 보낸다 */
if (typeof document !== 'undefined') document.addEventListener('click', e => {
  const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault(); go(a.getAttribute('href')!)
})

/** 화면을 가로지르는 연출 상태 (책 꺼내기 · 덮기) */
interface UI {
  opening: { bookId: string; rect: DOMRect } | null
  closing: boolean
  palette: boolean
  setUI: (p: Partial<Omit<UI, 'setUI'>>) => void
}
export const useUI = create<UI>(set => ({ opening: null, closing: false, palette: false, setUI: p => set(p) }))

export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
