import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BUBBLES, READERS } from '../data/books'
import { chatIsSpoiler } from '../lib/repository'
import { reduced, type Route } from '../lib/router'
import { useStore } from '../lib/store'
import '../styles/presence.css'

/** 함께 있는 감각 (6-4): 가상 독자 시뮬레이터. 실시간 백엔드(Liveblocks/PartyKit)가 붙으면
 *  READERS 대신 presence 스트림을 같은 Sim 구조에 꽂으면 된다. */

type P = { x: number; y: number }
interface Sim {
  raw: P; disp: P; pts: P[]; seg: number; t: number; speed: number; pauseUntil: number; next: number; spine?: Element | null
}
interface Bubble { id: number; who: number; text: string; spoiler: boolean; open: boolean; until: number; mine?: boolean }

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const cr = (p0: P, p1: P, p2: P, p3: P, t: number): P => {
  const t2 = t * t, t3 = t2 * t
  const f = (a: number, b: number, c: number, d: number) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
  return { x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) }
}
const maxCursors = () => innerWidth >= 1024 ? 5 : innerWidth >= 768 ? 3 : 2

function poi(): P {
  const W = innerWidth, H = innerHeight
  if (Math.random() < .7) {
    const els = [...document.querySelectorAll('[data-poi]')].map(e => e.getBoundingClientRect()).filter(r => r.bottom > 40 && r.top < H - 40 && r.right > 0 && r.left < W)
    if (els.length) { const r = els[Math.floor(Math.random() * els.length)]; return { x: r.left + r.width * rnd(.3, .7), y: Math.max(40, r.top + r.height * rnd(.15, .6)) } }
  }
  return { x: rnd(.08, .88) * W, y: rnd(.12, .85) * H }
}

export default function Presence({ route }: { route: Route }) {
  const demo = useStore(s => s.demoReaders)
  const [n, setN] = useState(maxCursors)
  const [bubbles, setBubbles] = useState<Bubble[]>([])
  const [chat, setChat] = useState<{ x: number; y: number } | null>(null)
  const [panel, setPanel] = useState(false)
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; c: string }[]>([])
  const cur = useRef<(HTMLDivElement | null)[]>([])
  const bub = useRef<Record<number, HTMLDivElement | null>>({})
  const bpos = useRef<Record<number, P>>({})
  const mouse = useRef<P>({ x: innerWidth / 2, y: innerHeight / 2 })
  const sims = useRef<Sim[]>([])
  const poolIdx = useRef(Math.floor(Math.random() * BUBBLES.length))
  const bid = useRef(1)
  const mobile = n <= 2

  useEffect(() => { const on = () => setN(maxCursors()); addEventListener('resize', on); return () => removeEventListener('resize', on) }, [])

  // 시뮬레이션 루프: requestAnimationFrame 하나로 모든 커서를 갱신
  useEffect(() => {
    const now = performance.now()
    sims.current = !demo ? [] : READERS.slice(0, n).map((_, i) => {
      const p = poi()
      return { raw: p, disp: { ...p }, pts: [p, p, poi(), poi(), poi(), poi()], seg: 1, t: 0, speed: rnd(120, 260), pauseUntil: now + i * 400, next: now + rnd(1500, 7000) + i * 1600 }
    })
    let raf = 0, last = now
    const still = reduced()
    const loop = (ts: number) => {
      const dt = Math.min(.05, (ts - last) / 1000); last = ts
      sims.current.forEach((s, i) => {
        if (!still) {
          if (ts < s.pauseUntil) {
            s.raw = { x: s.pts[s.seg].x + rnd(-3, 3), y: s.pts[s.seg].y + rnd(-3, 3) } // 멈춘 동안 미세한 떨림
          } else {
            s.spine?.classList.remove('ghost-pull'); s.spine = null
            const [a, b, c, d] = [s.pts[s.seg - 1], s.pts[s.seg], s.pts[s.seg + 1], s.pts[s.seg + 2] ?? s.pts[s.seg + 1]]
            const len = Math.hypot(c.x - b.x, c.y - b.y) || 1
            s.t += (s.speed * dt) / len
            if (s.t >= 1) {
              s.t = 0; s.seg++
              s.pauseUntil = ts + rnd(800, 2400)
              const at = s.pts[s.seg]
              const el = document.elementFromPoint(at.x, at.y)?.closest('[data-spine]')
              if (el && Math.random() < .5) { el.classList.add('ghost-pull'); s.spine = el } // 책등 위에서 멈추면 살짝 뽑힘
              if (Math.random() < .22) { const id = bid.current++; setRipples(r => [...r, { id, x: at.x, y: at.y, c: READERS[i].color }]); setTimeout(() => setRipples(r => r.filter(q => q.id !== id)), 700) }
              if (s.seg >= s.pts.length - 2) { s.pts = [s.pts[s.seg - 1], at, ...Array.from({ length: Math.round(rnd(4, 6)) }, poi)]; s.seg = 1; s.speed = rnd(120, 260) }
            } else s.raw = cr(a, b, c, d, s.t)
          }
          s.disp.x += (s.raw.x - s.disp.x) * .12
          s.disp.y += (s.raw.y - s.disp.y) * .12
        }
        const el = cur.current[i]
        if (el) el.style.transform = `translate3d(${s.disp.x}px, ${s.disp.y}px, 0)`
        // 말풍선 띄우기: 7~14초 간격
        if (ts > s.next) {
          s.next = ts + rnd(7000, 14000)
          const b = BUBBLES[poolIdx.current++ % BUBBLES.length]
          const prog = useStore.getState().progress[b.bookId ?? READERS[i].bookId] ?? 0
          const id = bid.current++
          bpos.current[id] = { x: s.disp.x, y: s.disp.y + 8 }
          setBubbles(list => [...list.filter(q => q.who !== i), { id, who: i, text: b.text, spoiler: chatIsSpoiler(b.text, prog), open: false, until: ts + 4000 }])
        }
      })
      // 말풍선은 커서를 lerp 0.18로 늦게 따라온다
      for (const id in bub.current) {
        const el = bub.current[id]; if (!el) continue
        const who = Number(el.dataset.who)
        const target = who < 0 ? mouse.current : sims.current[who]?.disp
        if (!target) continue
        const p = bpos.current[id] ??= { ...target }
        p.x += (target.x - p.x) * .18; p.y += (target.y - p.y) * .18
        el.style.setProperty('--bx', p.x + 'px'); el.style.setProperty('--by', p.y + 'px')
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const sweep = setInterval(() => { const t = performance.now(); setBubbles(l => l.some(b => b.until < t) ? l.filter(b => b.until >= t) : l) }, 400)
    return () => { cancelAnimationFrame(raf); clearInterval(sweep); sims.current.forEach(s => s.spine?.classList.remove('ghost-pull')) }
  }, [demo, n])

  // 내 커서 위치 + Enter/C 로 채팅
  useEffect(() => {
    const mv = (e: PointerEvent) => { mouse.current = { x: e.clientX, y: e.clientY } }
    const kd = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input,textarea,button,a,[role=dialog],[cmdk-root]') || e.metaKey || e.ctrlKey) return
      if (e.key === 'Enter' || e.key === 'c' || e.key === 'C') {
        e.preventDefault()
        setChat({ x: Math.min(mouse.current.x, innerWidth - 280), y: Math.max(70, mouse.current.y) })
      }
    }
    addEventListener('pointermove', mv); addEventListener('keydown', kd)
    return () => { removeEventListener('pointermove', mv); removeEventListener('keydown', kd) }
  }, [])

  const send = (text: string) => {
    setChat(null)
    if (!text.trim()) return
    const id = bid.current++
    bpos.current[id] = { ...mouse.current }
    setBubbles(l => [...l.filter(b => !b.mine), { id, who: -1, text: text.slice(0, 80), spoiler: false, open: true, until: performance.now() + 5000, mine: true }])
  }
  const mode = useStore(s => s.user?.spoilerMode ?? 'reveal-later')
  const reveal = (id: number) => mode !== 'never' && setBubbles(l => l.map(b => b.id === id ? { ...b, open: true, until: b.until + 2500 } : b))
  const me = useStore(s => s.user?.name || '나')
  const hideOnBook = route.name === 'transcribe'

  return (
    <div className="presence" aria-hidden={false}>
      {demo && !hideOnBook && READERS.slice(0, n).map((r, i) => (
        <div key={r.name} className="cur" ref={el => (cur.current[i] = el)} style={{ '--c': r.color } as React.CSSProperties} aria-hidden>
          <svg width="16" height="18" viewBox="0 0 16 18"><path d="M1 1l13 7-6 1.6L5 16z" fill={r.color} stroke="#16120E" strokeWidth="1.2" strokeLinejoin="round" /></svg>
          <span className="cur-tag">{r.name}</span>
        </div>
      ))}
      {ripples.map(r => <span key={r.id} className="ripple" style={{ left: r.x, top: r.y, borderColor: r.c }} />)}

      <div className={mobile ? 'bubbles-top' : ''} aria-live="polite">
        <AnimatePresence>
          {bubbles.filter(b => b.mine || (demo && !hideOnBook)).map(b => {
            const veiled = b.spoiler && !b.open && mode !== 'show'
            const color = b.who < 0 ? 'var(--gold-light)' : READERS[b.who].color
            return (
              <motion.div
                key={b.id} data-who={b.who}
                ref={el => { if (el) bub.current[b.id] = el; else delete bub.current[b.id] }}
                className={`bubble${veiled ? ' veiled' : ''}${b.mine ? ' mine' : ''}${mobile ? ' as-toast' : ''}`}
                style={{ '--c': color } as any}
                initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: .26 } }} exit={{ opacity: 0, transition: { duration: .2 } }}
              >
                <div className="bubble-in"><span className="bubble-who">{b.who < 0 ? me : READERS[b.who].name}</span>
                {veiled
                  ? <button className="bubble-veil" onClick={() => reveal(b.id)}><span className="blurred" aria-hidden>{b.text}</span><span>스포일러로 가려졌어요{mode === 'never' ? '' : ' · 눌러서 보기'}</span></button>
                  : <span>{b.text}</span>}</div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {chat && (
        <form className="my-chat" style={{ left: chat.x, top: chat.y - 64 }} onSubmit={e => { e.preventDefault(); send(new FormData(e.currentTarget).get('m') as string) }}>
          <input name="m" autoFocus maxLength={80} placeholder="한마디 남기기 · Enter" aria-label="채팅" onKeyDown={e => e.key === 'Escape' && setChat(null)} onBlur={e => send(e.currentTarget.value)} />
        </form>
      )}

      {/* 왼쪽 가장자리 서랍: 평소엔 작은 손잡이만, 누르면 밀려 나온다 */}
      <motion.div className={`demo-drawer${route.name === 'book' ? ' on-book' : ''}`} initial={false}
        animate={{ x: panel ? 0 : 'calc(-100% + 26px)' }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
        <div className="demo-label">
          <span className="mono"><i className="dot" style={{ opacity: demo ? 1 : .3 }} />데모: 가상 독자 6명</span>
          <button className="switch" role="switch" aria-checked={demo} aria-label="가상 독자 보기" onClick={() => useStore.getState().set({ demoReaders: !demo })} />
          <span className="mono hint">C 또는 Enter · 한마디</span>
        </div>
        <button className="demo-handle" onClick={() => setPanel(p => !p)} aria-expanded={panel} aria-label={panel ? '데모 설정 접기' : '데모 설정 펼치기'}>
          <i className="dot" style={{ opacity: demo ? 1 : .3 }} />
          <span>{panel ? '‹' : '데모'}</span>
        </button>
      </motion.div>
    </div>
  )
}
