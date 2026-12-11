import Logo from './Logo'
import { useEffect, useRef, useState } from 'react'
import { go, href, useUI, type Route } from '../lib/router'
import { useStore } from '../lib/store'
import '../styles/masthead.css'

/** 잡지 머리: 왼쪽 제호 + 호수 · 가운데 목차 · 오른쪽 찾기/로그아웃 알약/해. 아래 가는 선 위로 붉은 점이 읽은 만큼 움직인다. */
/** 로고 누르면: 서재 맨 위로 + 스크롤 안내 다시 */
function goHome(onLibrary: boolean) {
  ;(window as any).__seojaeHome = true
  dispatchEvent(new CustomEvent('seojae:home'))
  if (!onLibrary) go(href.library)
}

export default function Masthead({ route }: { route: Route }) {
  const user = useStore(s => s.user)
  const lastBook = useStore(s => s.lastBook)
  const lastPage = useStore(s => s.lastPage[s.lastBook])
  const prog = useStore(s => s.progress[s.lastBook] ?? 2)
  const [p, setP] = useState(0)
  const ref = useRef<HTMLElement>(null)

  // 다크 모드 없음: 늘 밝은 베이지 지면
  useEffect(() => { document.documentElement.dataset.theme = 'light' }, [])
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      setP(max > 0 ? Math.min(1, scrollY / max) : 0)
      const dark = [...document.querySelectorAll<HTMLElement>('[data-night]')].some(el => { const r = el.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36 })
      ref.current?.classList.toggle('on-night', dark)
    }
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [route.name])

  const page = lastPage ?? Math.max(2, prog - (prog % 2))
  const nav = [
    { k: 'library', l: '서재', to: href.library },
    { k: 'book', l: '펼친 책', to: href.book(lastBook, page) },
    { k: 'me', l: '내 서재', to: href.me },
  ]
  const d = new Date()

  return (
    <header className="mast" ref={ref}>
      <div className="mast-row">
        <a className="mast-brand" href={user ? href.library : href.onboarding} title="처음 화면으로"
          onClick={e => { if (!user) return; e.preventDefault(); goHome(route.name === 'library') }}>
          <Logo />
          <span className="mast-name">함께 읽는 서재</span>
          <span className="mast-vol ital">Vol.{d.getMonth() + 1} — {d.getFullYear()}</span>
        </a>
        {user && route.name !== 'onboarding' && (
          <nav className="mast-nav" aria-label="목차">
            {nav.map(n => <a key={n.k} href={n.to} data-tab={n.k} aria-current={route.name === n.k || (n.k === 'book' && route.name === 'transcribe') ? 'page' : undefined}>{n.l}</a>)}
          </nav>
        )}
        <div className="mast-right">
          <button className="mast-link mast-find" onClick={() => useUI.getState().setUI({ palette: true })}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><circle cx="7" cy="7" r="5" /><path d="M11 11l3.5 3.5" strokeLinecap="round" /></svg>책 찾기</button>
          {user && <button className="mast-pill" onClick={() => { useStore.getState().logout(); go(href.login) }} aria-label="로그아웃하고 방명록으로">{user.name} · 로그아웃</button>}
        </div>
      </div>
      <div className="mast-rule" aria-hidden><i style={{ width: `${p * 100}%` }} /></div>
    </header>
  )
}
