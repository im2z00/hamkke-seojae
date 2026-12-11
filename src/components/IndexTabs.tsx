import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { href, type Route } from '../lib/router'
import { useStore } from '../lib/store'
import '../styles/tabs.css'

/** 오른쪽 가장자리 서류철 탭 (레퍼런스 1). 평소 8px, 커서가 64px 안에 오면 72px까지. 모바일은 하단 리본. */
const SPRING = { type: 'spring', stiffness: 260, damping: 24, mass: .9 } as const

export default function IndexTabs({ route }: { route: Route }) {
  const lastBook = useStore(s => s.lastBook)
  const lastPage = useStore(s => s.lastPage[s.lastBook])
  const prog = useStore(s => s.progress[s.lastBook] ?? 1)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const on = (e: PointerEvent) => { if (e.pointerType === 'mouse') setOpen(innerWidth - e.clientX < 64 || (e.target as HTMLElement).closest?.('.tabs') != null) }
    addEventListener('pointermove', on)
    return () => removeEventListener('pointermove', on)
  }, [])

  const page = lastPage ?? Math.max(2, prog - (prog % 2))
  const tabs = [
    { key: 'library', label: '서재', en: 'LIBRARY', to: href.library, tone: '#8B8571' },
    { key: 'book', label: '펼친 책', en: 'OPEN BOOK', to: href.book(lastBook, page), tone: '#D9CFBA' },
    { key: 'me', label: '내 서재', en: 'MY LIBRARY', to: href.me, tone: '#9A7A55' },
  ]

  return (
    <>
      <nav className="tabs" aria-label="책갈피 인덱스" onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>
        {tabs.map((t, i) => (
          <motion.a
            key={t.key} href={t.to} data-tab={t.key}
            className="tab" aria-current={route.name === t.key ? 'page' : undefined}
            style={{ background: t.tone, top: `calc(50% - 300px + ${i * 150}px)`, zIndex: 10 - i }}
            initial={false}
            animate={{ x: open ? 0 : 64 + (route.name === t.key ? -6 : 0) }}
            transition={{ ...SPRING, delay: open ? i * .03 : 0 }}
          >
            <span className="tab-ko">{t.label}</span>
            <span className="tab-en">{t.en}</span>
          </motion.a>
        ))}
      </nav>
      <nav className="ribbon" aria-label="책갈피">
        {tabs.map(t => (
          <a key={t.key} href={t.to} data-tab={t.key === 'me' ? 'me-m' : undefined} className="rib" style={{ background: t.tone }} aria-current={route.name === t.key ? 'page' : undefined}>
            {t.label}
          </a>
        ))}
      </nav>
    </>
  )
}
