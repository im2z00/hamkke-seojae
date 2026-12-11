import { useEffect, useLayoutEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Toaster } from 'sonner'
import { go, href, parse, useHash, useUI, reduced } from './lib/router'
import { useStore } from './lib/store'
import Login from './routes/Login'
import Onboarding from './routes/Onboarding'
import Library from './routes/Library'
import BookView from './routes/Book'
import Me from './routes/Me'
import IndexTabs from './components/IndexTabs'
import CommandPalette from './components/CommandPalette'
import Presence from './components/Presence'
import OpeningBook from './components/OpeningBook'
import Masthead from './components/Masthead'

gsap.registerPlugin(ScrollTrigger)
export let lenis: Lenis | null = null

export default function App() {
  const h = useHash()
  const user = useStore(s => s.user)
  const route = parse(h, !!user)
  const setUI = useUI(s => s.setUI)
  const key = route.name === 'book' || route.name === 'transcribe' ? 'book' + route.id : route.name

  // Lenis 부드러운 스크롤 + ScrollTrigger 동기화
  useEffect(() => {
    if (reduced()) return
    lenis = new Lenis({ lerp: 0.09 })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => lenis?.raf(t * 1000)
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); lenis?.destroy(); lenis = null }
  }, [])

  // 화면마다 스크롤 위치를 기억했다가, 서재로 돌아오면 그 자리 그대로 (다른 화면은 맨 위부터)
  const scrollPos = useRef<Record<string, number>>({})
  const keyRef = useRef(key)
  useEffect(() => {
    const on = () => { scrollPos.current[keyRef.current] = scrollY }
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  // 로고 = 처음 화면: 서재 기억 위치를 지우고, 이미 서재면 맨 위로 부드럽게
  useEffect(() => {
    const on = () => {
      scrollPos.current.library = 0
      if (keyRef.current === 'library') lenis ? lenis.scrollTo(0, { duration: 1.2 }) : scrollTo({ top: 0, behavior: 'smooth' })
    }
    addEventListener('seojae:home', on); return () => removeEventListener('seojae:home', on)
  }, [])
  useLayoutEffect(() => {
    keyRef.current = key
    const y = key === 'library' ? scrollPos.current.library ?? 0 : 0
    const go = () => { lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); scrollTo(0, y) }
    go()
    // 서가의 고정 구역 높이가 잡힌 뒤 한 번 더 맞춘다
    const t1 = setTimeout(() => { ScrollTrigger.refresh(); go() }, 60)
    const t2 = setTimeout(go, 400)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [key])

  // ⌘K / '/' 명령 팔레트
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      const typing = t.closest('input,textarea,[contenteditable=true]')
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setUI({ palette: true }) }
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [setUI])

  const chrome = route.name !== 'login' && route.name !== 'onboarding'

  return (
    <>
      {/* 퇴장 애니메이션 대기 없이 바로 바꾼다: 같은 공간에서 다음 장면이 스며들듯 (쪽지 layoutId가 퇴장을 붙잡지 않게) */}
      <motion.main
          key={key}
          className={`route${route.name === 'onboarding' ? '' : ' has-mast'}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0, transition: { duration: .56, ease: [.2, .8, .2, 1] } }}
        >
          {route.name === 'login' && <Login />}
          {route.name === 'onboarding' && <Onboarding />}
          {route.name === 'library' && <Library />}
          {route.name === 'book' && <BookView id={route.id} page={route.page} />}
          {route.name === 'transcribe' && <BookView id={route.id} page={route.page} memo />}
          {route.name === 'me' && <Me />}
        </motion.main>
      <Masthead route={route} />
      {chrome && <IndexTabs route={route} />}
      {route.name !== 'onboarding' && <Presence route={route} />}
      <OpeningBook />
      <CommandPalette />
      <Toaster position="top-center" toastOptions={{ duration: 3200 }} />
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />
    </>
  )
}
