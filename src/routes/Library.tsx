import Logo from '../components/Logo'
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useScroll, useSpring } from 'framer-motion'
import { toast } from 'sonner'
import { BOOKS, READERS, coverW, genreColor, spineD } from '../data/books'
import { noteCount } from '../lib/repository'
import { go, href, useUI } from '../lib/router'
import { useStore } from '../lib/store'
import type { Book } from '../lib/types'
import { Book3D, Painting } from '../components/Book3D'
import { lenis } from '../App'
import { CONTENTS } from '../data/contents'
import '../styles/library.css'

/** 서재 — stripe.press의 구조를 따른다:
 *  ① 신간 히어로(제목 띠 + 그림 액자 속 3D 책) ② 전체 서가(책등이 돌아 표지가 되는 선반)
 *  ③ 어두운 띠(함께 읽기:) ④ 바닥글(큰 세리프 문단 + 소식 받기)  + 하단 고정 줄 [▸] 책 · 책 펼치기 [+] · 자세히 [+] */

type Sort = 'rank' | 'notes' | 'reading'
const FEATURED = BOOKS.slice(0, 5)
/** 서가 위 쪽지 깃발: 눈에 잘 띄는 진한 포스트잇 색 */
export const POSTIT = ['#F4C84A', '#F2876B', '#6FC3A0', '#9C86DA', '#6AA6E8']

function useVW() {
  const [s, setS] = useState({ w: innerWidth, h: innerHeight })
  useEffect(() => { const on = () => setS({ w: innerWidth, h: innerHeight }); addEventListener('resize', on); return () => removeEventListener('resize', on) }, [])
  return s
}
const scrollToY = (y: number) => lenis ? lenis.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: 'smooth' })

export default function Library() {
  const progress = useStore(s => s.progress)
  const mode = useStore(s => s.user?.spoilerMode ?? 'reveal-later')
  const demo = useStore(s => s.demoReaders)
  const myNotes = useStore(s => s.myNotes)
  const [current, setCurrent] = useState<Book>(BOOKS[0])
  const [details, setDetails] = useState(false)

  const info = useMemo(() => Object.fromEntries(BOOKS.map(b => [b.id, {
    notes: noteCount(b.id, progress[b.id] ?? 0, mode),
    readers: demo ? READERS.filter(r => r.bookId === b.id).length : 0,
  }])), [progress, mode, demo, myNotes])

  const open = (b: Book, el?: Element | null) => {
    useStore.getState().setLast(b.id)
    if (!el || innerWidth < 768 || matchMedia('(prefers-reduced-motion: reduce)').matches) return go(href.book(b.id))
    useUI.getState().setUI({ opening: { bookId: b.id, rect: el.getBoundingClientRect() } })
  }

  return (
    <div className="lib">
      <Intro />
      <Featured onCurrent={setCurrent} onOpen={open} info={info} onDetails={b => { setCurrent(b); setDetails(true) }} />
      <Catalogue onCurrent={setCurrent} onOpen={open} info={info} onDetails={b => { setCurrent(b); setDetails(true) }} />
      <Together />
      <Sentence />
      <Footer />


      <AnimatePresence>{details && <Details book={current} info={info[current.id]} onClose={() => setDetails(false)} onOpen={() => { setDetails(false); open(current) }} />}</AnimatePresence>
    </div>
  )
}

/* ① 신간 히어로 ─────────────────────────────── */
function Featured({ onCurrent, onOpen, info, onDetails }: { onCurrent: (b: Book) => void; onOpen: (b: Book, el?: Element | null) => void; info: Record<string, { notes: number; readers: number }>; onDetails: (b: Book) => void }) {
  const ref = useRef<HTMLElement>(null)
  const [idx, setIdx] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', v => {
    const i = Math.min(FEATURED.length - 1, Math.floor(v * FEATURED.length * .999))
    if (i !== idx) { setIdx(i); onCurrent(FEATURED[i]) }
  })
  useEffect(() => { onCurrent(FEATURED[0]) }, [])
  const book = FEATURED[idx]
  const vw = useVW()
  const H = Math.round(Math.min(vw.h * .5, vw.w * .55, 470))

  // 커서 쪽으로 책이 살짝 고개를 든다
  const rx = useSpring(useMotionValue(4), { stiffness: 120, damping: 18 }), ry = useSpring(useMotionValue(0), { stiffness: 120, damping: 18 })
  const onMove = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    ry.set(((e.clientX - r.left) / r.width - .5) * 40); rx.set(4 - ((e.clientY - r.top) / r.height - .5) * 12)
  }
  const jump = (i: number) => { const el = ref.current; if (!el) return; scrollToY(el.offsetTop + (el.offsetHeight - innerHeight) * ((i + .5) / FEATURED.length)) }

  return (
    <section className="feat" ref={ref} data-label="이번 주 새로 펼친 책" style={{ height: `${FEATURED.length * 70 + 100}vh` }}>
      <div className="feat-pin">
        <Marquee books={FEATURED} active={idx} onPick={jump} tag={b => b.genre} />
        <motion.div className="feat-panel" onPointerMove={onMove} onPointerLeave={() => { rx.set(4); ry.set(0) }}
          animate={{ backgroundColor: genreColor(book.genre).bg }} transition={{ duration: .8, ease: [.2, .8, .2, 1] }}>
          {/* 장르 색 위에 유화 질감만 살짝 (흑백 → 곱하기) */}
          <AnimatePresence initial={false}>
            <motion.div key={book.id} className="feat-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .6 }}>
              <Painting book={book} seed={book.rank * 7 + 3} />
            </motion.div>
          </AnimatePresence>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={book.genre + book.id} className="feat-genre" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: .5, ease: [.2, .8, .2, 1] }} aria-hidden>
              {genreColor(book.genre).en}<small>{book.genre}</small>
            </motion.span>
          </AnimatePresence>
          <div className="feat-stage">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.button key={book.id} className="feat-book" data-book-el={book.id} data-poi onClick={e => onOpen(book, e.currentTarget)} aria-label={`${book.title}, ${book.author}. 펼치기`}
                initial={{ opacity: 0, rotateY: 70, y: 30 }} animate={{ opacity: 1, rotateY: 0, y: 0 }} exit={{ opacity: 0, rotateY: -70, y: -20 }} transition={{ duration: .7, ease: [.2, .8, .2, 1] }}>
                <Book3D book={book} h={H} rotateY={ry} rotateX={rx} />
              </motion.button>
            </AnimatePresence>
            <i className="feat-shadow" aria-hidden />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={book.id} className="feat-no" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: .5, ease: [.2, .8, .2, 1] }} aria-hidden>{String(idx + 1).padStart(2, '0')}</motion.span>
          </AnimatePresence>
          <BookActs book={book} className="on-feat" onOpen={() => onOpen(book, document.querySelector(`[data-book-el="${book.id}"]`))} onDetails={() => onDetails(book)} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={book.id} className="feat-cap" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: .45, ease: [.2, .8, .2, 1] }}>
              <span className="fc-by">{book.author}<small>{book.publisher}</small></span>
              <span className="fc-info">주간 종합 {book.rank}위 · 쪽지 {info[book.id].notes}</span>
            </motion.p>
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  )
}

/** 제목 띠: 고른 책은 바로 선 글씨, 나머지는 흐린 이탤릭. 고른 제목이 가운데로 미끄러진다. */
function Marquee({ books, active, onPick, tag }: { books: Book[]; active: number; onPick: (i: number) => void; tag: (b: Book) => string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  useEffect(() => {
    const w = wrap.current; if (!w) return
    const el = w.children[active] as HTMLElement | undefined; if (!el) return
    animate(x, w.parentElement!.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2), { type: 'spring', stiffness: 120, damping: 22 })
  }, [active, books])
  return (
    <div className="mq" aria-label="책 제목">
      <motion.div className="mq-row" ref={wrap} style={{ x }}>
        {books.map((b, i) => (
          <button key={b.id} className={`mq-t${i === active ? ' on' : ''}`} onClick={() => onPick(i)} aria-current={i === active}>
            {b.title}<sup>({tag(b)})</sup>
          </button>
        ))}
      </motion.div>
    </div>
  )
}

/* ② 전체 서가 ─────────────────────────────── */
function Catalogue({ onCurrent, onOpen, info, onDetails }: { onCurrent: (b: Book) => void; onOpen: (b: Book, el?: Element | null) => void; info: Record<string, { notes: number; readers: number }>; onDetails: (b: Book) => void }) {
  const ref = useRef<HTMLElement>(null)
  const [sort, setSort] = useState<Sort>('rank')
  const [idx, setIdx] = useState(0)
  const vw = useVW()
  const list = useMemo(() => [...BOOKS].sort((a, b) =>
    sort === 'notes' ? info[b.id].notes - info[a.id].notes : sort === 'reading' ? info[b.id].readers - info[a.id].readers || a.rank - b.rank : a.rank - b.rank), [sort, info])
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', v => {
    const i = Math.min(list.length - 1, Math.max(0, Math.floor(v * list.length * .999)))
    if (i !== idx) { setIdx(i); onCurrent(list[i]) }
  })
  useEffect(() => { if (scrollYProgress.get() > 0) onCurrent(list[idx]) }, [list])

  // 세 간격(정렬 버튼↔쪽지 끝, 책 바닥↔버튼, 버튼↔화면/하단 탭)을 모두 G로 맞춘다
  const sortRef = useRef<HTMLDivElement>(null)
  const [sortB, setSortB] = useState(120)
  useLayoutEffect(() => {
    const el = sortRef.current; if (!el) return
    const m = () => setSortB(el.offsetTop + el.offsetHeight)
    m(); const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect()
  }, [])
  const G = 26, ACT = 40, FLAG = 45, ROW_PAD = 70, OVER = 5, LIFT = 17 // LIFT: 쪽지가 줄어든 만큼 책만 위로 // OVER: 3D 원근으로 앞표지가 바닥선보다 5px 아래로 나옴
  const mob = vw.w < 1024 ? 58 : 0
  const pinH = vw.h - 72
  const rowB = pinH - mob - G - ACT - G - OVER - LIFT
  const H = Math.round(Math.max(200, Math.min(rowB - sortB - G - FLAG, 600, vw.w * .9)))
  const gap = 30 // 책 사이 여백 (뭉쳐 보이지 않게 넉넉히)
  const W = coverW(list[idx] ?? list[0], H)
  const D = (b: Book) => spineD(b, H)
  const widths = list.map((b, i) => (i === idx ? W : D(b)))
  const before = widths.slice(0, idx).reduce((a, w) => a + w + gap, 0)
  const rowX = vw.w / 2 - (before + 36 + W / 2) // 36 = 고른 책 좌우 여백
  const jump = (i: number) => { const el = ref.current; if (!el) return; scrollToY(el.offsetTop + (el.offsetHeight - innerHeight) * ((i + .5) / list.length)) }

  return (
    <section className="cat" ref={ref} data-label="전체 서가" style={{ height: `${list.length * 38 + 100}vh` }}>
      <div className="cat-pin" style={{ ['--acts-b' as any]: `${mob + Math.round((2 * G + LIFT) / 2)}px` }}>
        <motion.i className="cat-wash" aria-hidden animate={{ backgroundColor: genreColor((list[idx] ?? list[0]).genre).bg }} transition={{ duration: .8 }} />
        <Marquee books={list} active={idx} onPick={jump} tag={b => (b.rankLabel ? b.rankLabel : `${b.rank}위`)} />
        <div className="cat-sort" ref={sortRef} role="group" aria-label="서가 정렬">
          {([['rank', '순위'], ['notes', '쪽지 많은 순'], ['reading', '지금 읽는 중']] as const).map(([k, l]) =>
            <button key={k} aria-pressed={sort === k} onClick={() => { setSort(k); jump(0) }}>{l}</button>)}
          <span className="cat-count">{String(idx + 1).padStart(2, '0')} / {list.length}</span>
        </div>
        <div className="shelf3d" style={{ height: H + 90, marginBottom: mob + G + ACT + G - ROW_PAD + OVER + LIFT }}>
          <motion.div className="shelf3d-row" animate={{ x: rowX }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} style={{ gap }}>
            {list.map((b, i) => {
              const on = i === idx
                            const tabs = Math.min(8, Math.max(1, Math.round(info[b.id].notes / 8))) // 폭에 맞는 개수는 Book3D가 조절
              return (
                <motion.button key={b.id} className={`ci${on ? ' on' : ''}`} data-spine data-poi data-book-el={on ? b.id : undefined}
                  animate={{ width: widths[i] }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} style={{ height: H }}
                  onClick={e => on ? onOpen(b, e.currentTarget) : jump(i)} aria-label={on ? `${b.title} 펼치기` : `${b.title} 고르기`}>
                  <span className="ci-book"><Book3D book={b} h={H} rotateY={on ? 0 : 90} flags={tabs} /></span>
                  <i className="ci-floor" aria-hidden />
                </motion.button>
              )
            })}
          </motion.div>
        </div>
        {list[idx] && <BookActs book={list[idx]} reading={info[list[idx].id].readers} className="on-cat" onOpen={() => onOpen(list[idx], document.querySelector(`[data-book-el="${list[idx].id}"]`))} onDetails={() => onDetails(list[idx])} />}
      </div>
    </section>
  )
}

/** 고른 책마다 뜨는 '책 펼치기 / 자세히' */
function BookActs({ book, className, onOpen, onDetails, reading = 0 }: { book: Book; className: string; onOpen: () => void; onDetails: () => void; reading?: number }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={book.id} className={`book-acts ${className}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .3, ease: [.2, .8, .2, 1] }}>
        {reading > 0 && <span className="ba-reading">{reading}명 읽는 중</span>}
        <button onClick={onDetails} aria-label={`${book.title} 자세히`}>자세히 <span aria-hidden>+</span></button>
        <button className="ba-primary" onClick={onOpen} aria-label={`${book.title} 펼치기`}>책 펼치기 <span aria-hidden>↗</span></button>
      </motion.div>
    </AnimatePresence>
  )
}

/* ③ 컬러 블록 (라이카 문화살롱처럼 색 면 + 그림 면이 번갈아) ─────────────── */
/** 블록이 화면에 들어오면 .in → 쪽지 붙는 움직임 시작 */
const blkIn = (el: HTMLDivElement | null) => {
  if (!el || (el as any)._io) return
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect() } }, { threshold: .35 })
  io.observe(el); (el as any)._io = io
}
/** 마우스를 올릴 때마다 쪽지 붙는 움직임을 처음부터 다시 */
const replay = (el: HTMLElement) => { if (!el.querySelector('.art-notes')) return; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in') }

function Together() {
  const last = useStore(s => s.lastBook)
  const cards = [
    { k: 'Sticky Notes', ko: '쪽지', t: '페이지에 붙은\n낯선 독자의 한 줄', q: '“끌어서 떼면 크게 펼쳐져요”', to: href.book(last), art: 'notes', tone: 'var(--block-plum)' },
    { k: 'Transcription', ko: '필사', t: '마음에 남은 문장을\n잉크로 옮겨 적기', q: '“한 글자씩 번졌다 마르는 잉크”', to: href.transcribe(last, 124), art: 'ink', tone: 'var(--block-red)' },
    { k: 'Spoiler Veil', ko: '스포일러 가림', t: '읽은 만큼만\n열리는 이야기', q: '“그 쪽을 지나는 순간 열려요”', to: href.book(last), art: 'veil', tone: 'var(--block-forest)' },
  ]
  return (
    <section className="night" data-label="함께 읽는 방법" data-night>
      <div className="night-head">
        <p className="hello">Hello,<br />Reader</p>
        <div>
          <h2 className="title-ko night-h">함께 읽기</h2>
          <p className="night-p">만나지 않아도 안전하게, 말하지 않아도 함께. 혼자 읽던 책의 같은 페이지에 낯선 독자들이 남긴 흔적이 있고, 지금 같은 서재에 머무는 사람들의 이름표가 조용히 지나갑니다.</p>
        </div>
      </div>
      <div className="blocks">
        {cards.map((c, i) => (
          <div key={c.k} className={`blk${i % 2 ? ' flip' : ''}`} ref={blkIn} onMouseEnter={e => replay(e.currentTarget)}>
            <div className="blk-text" style={{ background: c.tone }}>
              <p className="blk-k">{c.ko}<span>{c.k}</span></p>
              <h3 className="blk-t">{c.t.split('\n').map((l, j) => <span key={j}>{l}</span>)}</h3>
              <p className="blk-q">{c.q}</p>
            </div>
            <div className={`blk-art art-${c.art}`} aria-hidden>
              {c.art === 'notes' && <div className="na-page paper"><i /><i /><i /><i /><i /><b style={{ background: 'var(--note-yellow)' }}>여기서 멈춤</b><b style={{ background: 'var(--note-sage)' }}>두 번 읽음</b><b style={{ background: 'var(--note-lilac)' }}>왜 떠났지?</b></div>}
              {c.art === 'ink' && <div className="na-memo paper"><span>끝이라고 생각한 자리에서,</span><span>이야기는 다시 시작되었다.</span></div>}
              {c.art === 'veil' && <div className="na-page paper"><i /><i /><i /><i /><i /><b className="vl" style={{ background: 'var(--note-rose)' }}>결말 관련 감상<em><span>p.388</span><span>진도 이후</span></em></b><span className="na-bar"><i /></span></div>}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/* 표지 (잡지 첫 장) ─────────────── */
function Intro() {
  const d = new Date()
  const toFeat = () => { const el = document.querySelector<HTMLElement>('.feat'); if (el) scrollToY(el.offsetTop - 40) }
  return (
    <section className="intro" data-label="표지">
      <Leaves />
      <div className="intro-grid">
        <p className="hello">Same<br />Page.</p>
        <div className="intro-right">
          <p className="intro-tag ital">We read alone, together — quietly.</p>
          <h1 className="title-ko">같은 페이지에서,<br />함께 읽는 서재</h1>
          <p className="intro-lede">말하지 않아도 함께, 만나지 않아도 안전하게. 책장 사이에 남겨진 쪽지가 오늘의 동행이 됩니다.</p>
          <div className="intro-acts">
            <button className="btn" onClick={toFeat}>— 이번 주 서가 보기</button>
            <a className="btn btn-gold" href={href.book('gaho')}>오늘의 책 펼치기</a>
          </div>
        </div>
      </div>
      <ScrollHint />
      <div className="intro-meta">
        <span className="mono">No.{d.getMonth() + 1} · Winter Issue {d.getFullYear()}</span>
        <span className="mono">교보문고 주간 종합 2026.11.27 – 12.03</span>
      </div>
    </section>
  )
}

/** 스크롤 안내: 처음엔 보이고, 스크롤을 시작하면 사라진다 */
function ScrollHint() {
  // 로고로 돌아오면 맨 위까지 올라간 뒤부터 다시 "스크롤하면 사라짐"이 작동
  const fromHome = () => { const w = window as any; const v = !!w.__seojaeHome; w.__seojaeHome = false; return v }
  const armed = useRef(true)
  const [gone, setGone] = useState(() => { if (fromHome()) { armed.current = false; return false } return scrollY > 30 })
  useEffect(() => {
    const home = () => { fromHome(); armed.current = false; setGone(false) }
    addEventListener('seojae:home', home); return () => removeEventListener('seojae:home', home)
  }, [])
  useEffect(() => {
    if (gone) return
    const on = () => { if (scrollY < 5) armed.current = true; else if (armed.current && scrollY > 30) setGone(true) }
    const poll = setInterval(() => { if (!armed.current && scrollY < 5) armed.current = true }, 150)
    addEventListener('scroll', on, { passive: true }); return () => { clearInterval(poll); removeEventListener('scroll', on) }
  }, [gone])
  return (
    <AnimatePresence>
      {!gone && (
        <motion.button className="scroll-hint" onClick={() => { const el = document.querySelector<HTMLElement>('.feat'); if (el) scrollToY(el.offsetTop - 40) }}
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: .8, duration: .6 } }} exit={{ opacity: 0, y: 10, transition: { duration: .3 } }}>
          <span className="hint-pill">
            <span className="hint-txt"><b>스크롤해 보세요</b><small>아래로 내리면 이번 주 책이 한 권씩 넘어가요</small></span>
          </span>
          <span className="hint-chev" aria-hidden><i /><i /><i /></span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}

/** 창으로 드는 빛과 나뭇잎 그림자 (흐린 SVG) */
function Leaves() {
  const leaves = Array.from({ length: 22 }, (_, i) => ({ x: 40 + (i % 6) * 46 + (i * 37 % 30), y: 30 + Math.floor(i / 6) * 70 + (i * 53 % 40), r: -50 + (i * 47 % 100), s: .7 + (i * 13 % 10) / 20 }))
  return (
    <svg className="leaves" viewBox="0 0 400 360" aria-hidden>
      <defs><filter id="leafblur"><feGaussianBlur stdDeviation="5" /></filter></defs>
      <g filter="url(#leafblur)" fill="#3b3226">
        <path d="M-20 20 C 120 90, 220 160, 380 340" stroke="#3b3226" strokeWidth="5" fill="none" />
        <path d="M60 60 C 130 40, 200 30, 300 0" stroke="#3b3226" strokeWidth="3" fill="none" />
        {leaves.map((l, i) => <ellipse key={i} cx={l.x} cy={l.y} rx={26 * l.s} ry={9 * l.s} transform={`rotate(${l.r} ${l.x} ${l.y})`} />)}
      </g>
    </svg>
  )
}

/* 글 속에 그림이 박힌 문장 (DePulse) ─────────────── */
function Sentence() {
  return (
    <section className="sent" data-label="서재의 문장">
      <p className="hello hello-sm">Moments</p>
      <p className="sent-p">
        같은 페이지에서,<br />
        낯선 독자와<br />
        조용히 마주치는 곳.
      </p>
      <p className="sent-en ital">Between pages and strangers, we find moments that stay.</p>
      <a className="btn" href="#me">— 내 서재 보기</a>
    </section>
  )
}

/** 오른쪽 세로 점 목차 */
function SectionDots() {
  const [els, setEls] = useState<HTMLElement[]>([])
  const [act, setAct] = useState(0)
  useEffect(() => {
    const list = [...document.querySelectorAll<HTMLElement>('.lib [data-label]')]; setEls(list)
    const on = () => { let a = 0; list.forEach((el, i) => { if (el.getBoundingClientRect().top < innerHeight * .5) a = i }); setAct(a) }
    on(); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on)
  }, [])
  return (
    <nav className="dots" aria-label="이 페이지 구역">
      <span className="dots-now" aria-hidden>{els[act]?.dataset.label}</span>
      {els.map((el, i) => <button key={i} className={i === act ? 'on' : ''} onClick={() => scrollToY(el.offsetTop - (i ? 40 : 0))} aria-label={el.dataset.label} aria-current={i === act}><span>{el.dataset.label}</span></button>)}
    </nav>
  )
}

/* ④ 바닥글 ─────────────────────────────── */
function Footer() {
  const [email, setEmail] = useState('')
  return (
    <footer className="foot" data-label="서재에 대하여">
      <div className="foot-grid">
      <p className="hello">About</p>
      <div>
      <p className="mono foot-k">서재에 대하여</p>
      <div className="foot-big">
        <p>함께 읽는 서재는 책을 사랑하는 사람들이<br />서로를 만나지 않고도 같은 책 속에서 마주치는 곳입니다.</p>
        <p>서가에는 이번 주 사람들이 가장 많이 고른 책이 꽂혀 있고,<br />페이지마다 먼저 읽은 이들의 쪽지가 남아 있습니다.</p>
        <p>당신이 아직 닿지 않은 페이지의 이야기는 기다려 줍니다.</p>
      </div>
      <p className="mono foot-k">소식 받기</p>
      <p className="foot-s">새로 꽂힌 책과 함께 읽기 모임 소식을 받아 보세요</p>
      <form className="foot-form" onSubmit={e => { e.preventDefault(); if (/.+@.+\..+/.test(email)) { toast('고마워요. 데모라 실제로 보내지는 않아요.'); setEmail('') } else toast('이메일 주소를 확인해 주세요') }}>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="reader@example.com" aria-label="이메일" />
        <button className="btn">+ 보내기 +</button>
      </form>
      <p className="foot-fine">데모 화면이라 주소는 어디에도 저장되지 않아요.</p>
      </div>
      </div>
      <SiteFooter />
    </footer>
  )
}

/** 일반 홈페이지식 바닥글: 로고 · 약관 링크 줄 · 운영 정보 · 바로가기 선택 상자 */
function SiteFooter() {
  const [policy, setPolicy] = useState(false)
  const soon = () => toast('데모 버전이라 아직 준비 중이에요')
  const links: [string, () => void, boolean?][] = [
    ['서비스 소개', () => go(href.onboarding)], ['이용약관', soon], ['개인정보처리방침', soon, true], ['청소년보호정책', soon],
    ['쪽지·필사 운영정책', () => setPolicy(true)], ['제휴 문의', soon], ['공지사항', soon],
  ]
  const goSection = (sel: string) => { const el = document.querySelector<HTMLElement>(sel); if (el) scrollToY(el.offsetTop - 40) }
  return (
    <div className="sf">
      <div className="sf-left">
        <a className="sf-brand" href={href.library}><Logo size={28} /><span>함께 읽는 서재</span></a>
        <nav className="sf-links" aria-label="약관 및 정책">
          {links.map(([l, fn, strong]) => <button key={l} onClick={fn} className={strong ? 'strong' : ''}>{l}</button>)}
        </nav>
        <p className="sf-info">함께 읽는 서재 <i /> 서비스 운영: 함께 읽는 서재 팀 <i /> 문의: 상단 책 찾기 &gt; 문의하기</p>
        <p className="sf-info">운영 시간: 평일 10:00 – 18:00 (주말·공휴일 휴무) <i /> 정식 서비스 전 데모 버전</p>
        <p className="sf-copy">© {new Date().getFullYear()} HAMKKE SEOJAE</p>
      </div>
      <div className="sf-right">
        <div className="sf-selects">
          <label className="sf-select"><span className="sr">바로가기</span>
            <select defaultValue="" onChange={e => { const v = e.target.value; e.target.value = ''; if (v.startsWith('#')) go(v); else if (v) goSection(v) }}>
              <option value="" disabled>바로가기</option>
              <option value=".feat">이번 주 서가</option><option value=".cat">전체 서가</option><option value=".night">함께 읽는 방법</option><option value="#me">내 서재</option><option value="#onboarding">처음 오셨나요</option>
            </select>
          </label>
          <label className="sf-select"><span className="sr">SNS 바로가기</span>
            <select defaultValue="" onChange={e => { e.target.value = ''; soon() }}>
              <option value="" disabled>SNS 바로가기</option>
              <option>인스타그램</option><option>유튜브</option><option>스레드</option>
            </select>
          </label>
        </div>
        <p className="sf-note"><b>안심 독서 원칙</b> 내 진도보다 뒤 페이지의 쪽지와 결말 이야기는 자동으로 가려지고, 책 본문 인용은 150자까지만 남길 수 있어요.</p>
        <p className="sf-note small">도서 목록은 교보문고 주간 종합 베스트셀러를, 목차와 책 속으로는 교보문고 상품 정보를 참고했습니다.</p>
      </div>
      <AnimatePresence>
        {policy && (
          <motion.div className="dt-scrim" onClick={() => setPolicy(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="policy" role="dialog" aria-label="쪽지·필사 운영정책" onClick={e => e.stopPropagation()} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>
              <h3>쪽지·필사 운영정책</h3>
              <ol>
                <li>내 진도보다 뒤 페이지의 쪽지는 흐리게 가려지고, 그 쪽을 지나면 열립니다. ‘영원히 숨기기’를 고르면 아예 보이지 않아요.</li>
                <li>결말을 담은 쪽지는 쓸 때 ‘결말 포함’을 표시해 주세요. 마지막 쪽까지 읽은 사람에게만 보입니다.</li>
                <li>필사로 옮기는 책 본문은 한 번에 150자까지예요.</li>
                <li>채팅과 쪽지에서 연락처를 묻거나 사적인 만남을 권하는 글은 숨겨질 수 있어요.</li>
                <li>불편한 쪽지는 신고할 수 있고, 신고가 쌓이면 자동으로 가려집니다. (정식 버전 예정)</li>
              </ol>
              <button className="btn" onClick={() => setPolicy(false)} autoFocus>닫기</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* 자세히 ─────────────────────────────── */
function Details({ book, info, onClose, onOpen }: { book: Book; info: { notes: number; readers: number }; onClose: () => void; onOpen: () => void }) {
  const prog = useStore(s => s.progress[book.id] ?? 0)
  useEffect(() => { const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', on); return () => removeEventListener('keydown', on) }, [onClose])
  const g = genreColor(book.genre)
  // 정면으로 멈추되, 들어오는 동안 옆면이 보이게 돌아온다
  const dry = useMotionValue(-60)
  useEffect(() => { dry.set(-60); const c = animate(dry, 0, { type: 'spring', stiffness: 70, damping: 12, delay: .15 }); return () => c.stop() }, [book.id])
  const quote = CONTENTS[book.id]?.quote?.text
  const pct = Math.round((prog / book.pages) * 100)
  return (
    <motion.div className="dt-scrim" data-lenis-prevent onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.aside className="dt" data-lenis-prevent role="dialog" aria-label={`${book.title} 자세히`} onClick={e => e.stopPropagation()}
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 220, damping: 28 }}>
        {/* 장르 색 판 + 앞표지 (이번 주 서가와 같은 분위기) */}
        <div className="dt-hero" style={{ background: g.bg }}>
          <div className="dt-bg" aria-hidden><Painting book={book} seed={book.rank * 7 + 3} /></div>
          <span className="dt-no" aria-hidden>{book.rankLabel ? '★' : String(book.rank).padStart(2, '0')}</span>
          <span className="dt-genre" aria-hidden>{g.en}<small>{book.genre}</small></span>
          <button className="dt-close" onClick={onClose} autoFocus aria-label="닫기">닫기 <span aria-hidden>×</span></button>
          <motion.div className="dt-book" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: .15, type: 'spring', stiffness: 160, damping: 18 }}>
            <Book3D book={book} h={190} rotateY={dry} rotateX={3} />
          </motion.div>
        </div>
        <div className="dt-body">
          <p className="dt-by"><span>{book.author}</span><i aria-hidden /> <span>{book.publisher}</span></p>
          <h2 className="dt-title">{book.title}</h2>
          <p className="dt-rank">{book.rankLabel ? `${book.rankLabel} 화제의 책` : `교보문고 주간 종합 ${book.rank}위`}</p>
          {quote && <blockquote className="dt-quote">{quote}</blockquote>}
          <div className="dt-stats">
            <div className="dt-stat" style={{ background: 'var(--note-yellow)', rotate: '-2deg' }}><b>{info.notes}</b><span>쪽지</span></div>
            <div className="dt-stat" style={{ background: 'var(--note-sage)', rotate: '1.5deg' }}><b>{info.readers}</b><span>지금 읽는 사람</span></div>
            <div className="dt-stat" style={{ background: 'var(--note-lilac)', rotate: '-1deg' }}><b>{book.pages}</b><span>쪽</span></div>
          </div>
          <div className="dt-prog">
            <p><span>내 진도</span><b>{prog ? `p.${prog} / ${book.pages}` : '아직 펼치지 않았어요'}</b></p>
            <i><em style={{ width: `${pct}%` }} /></i>
          </div>
          <div className="dt-acts">
            <button className="btn btn-gold" onClick={onOpen}>책 펼치기 ↗</button>
            <a className="btn" href={href.transcribe(book.id, Math.max(2, prog - (prog % 2)))}>필사하기</a>
          </div>
        </div>
      </motion.aside>
    </motion.div>
  )
}
