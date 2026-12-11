import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { toast } from 'sonner'
import { bookById } from '../data/books'
import { CONTENTS, kyoboUrl } from '../data/contents'
import { hash, isLocked, noteRepo, visibleNotes } from '../lib/repository'
import { go, href, reduced } from '../lib/router'
import { useStore, type NoteFilter } from '../lib/store'
import type { Book, Note } from '../lib/types'
import { Composer, NOTE_COLOR, NoteModal, Sticker } from '../components/Notes'
import { spreadSize } from '../components/OpeningBook'
import MemoSheet from './Transcribe'
import '../styles/book.css'

const EASE_PAPER = [.2, .8, .2, 1] as const
/** 목차가 첫 쪽에 다 안 들어가면 몇 줄에서 끊는지 (책·쪽 크기별로 기억) */
const TOC_SPLIT: Record<string, number> = {}
const MAX_NOTES_ON_PAGE = 8 // 한 페이지 8장 넘으면 "+n" 클러스터 (화면 전체 120장 상한)

export default function BookView({ id, page, memo }: { id: string; page?: number; memo?: boolean }) {
  const book = bookById(id)
  useEffect(() => { if (!book) go(href.library) }, [book])
  return book ? <BookInner book={book} initialPage={page} openMemo={memo} /> : null
}

function useSize() {
  const [s, setS] = useState(spreadSize)
  useEffect(() => { const on = () => setS(spreadSize()); addEventListener('resize', on); return () => removeEventListener('resize', on) }, [])
  return s
}

function BookInner({ book, initialPage, openMemo }: { book: Book; initialPage?: number; openMemo?: boolean }) {
  const size = useSize()
  const mobile = innerWidth < 768
  const progress = useStore(s => s.progress[book.id] ?? 0)
  const mode = useStore(s => s.user?.spoilerMode ?? 'reveal-later')
  const filter = useStore(s => s.noteFilter)
  const myNotes = useStore(s => s.myNotes)
  const notes = useMemo(() => noteRepo.listByBook(book.id), [book.id, myNotes])

  const [cur, setCur] = useState(() => {
    // 쪽수를 지정하지 않고 펼치면 첫 장(목차 · 책 속으로)부터
    return initialPage != null ? clamp(initialPage, 0, book.pages) : 0
  })
  const L = size.single ? cur : cur - (cur % 2)
  const R = L + 1

  useEffect(() => {
    useStore.getState().setLast(book.id, L)
    try { if (location.hash.startsWith('#book-')) history.replaceState(null, '', href.book(book.id, L)) } catch { /* noop */ }
  }, [L, book.id])

  const shown = useMemo(() => {
    if (filter === 'hide') return []
    const base = filter === 'mine' ? notes.filter(n => n.mine) : notes
    return visibleNotes(base, progress, book, mode)
  }, [notes, filter, progress, mode, book])
  const onPage = (p: number) => shown.filter(n => n.page === p)

  /* ── 진도: 지나는 순간 blur가 풀리고, 놓을 때 알림 ── */
  const dragFrom = useRef<number | null>(null)
  const setProgress = (p: number) => { if (dragFrom.current == null) dragFrom.current = progress; useStore.getState().setProgress(book.id, clamp(p, 0, book.pages)) }
  const commitProgress = () => {
    const from = dragFrom.current; dragFrom.current = null
    if (from == null) return
    const to = useStore.getState().progress[book.id] ?? 0
    const opened = notes.filter(n => isLocked(n, from, book) && !isLocked(n, to, book))
    if (!opened.length) return
    const pages = [...new Set(opened.map(n => n.page))].sort((a, b) => a - b)
    toast(pages.length === 1 ? `p.${pages[0]}의 쪽지 ${opened.length}개가 열렸어요` : `p.${pages[0]} 외 쪽지 ${opened.length}개가 열렸어요`, { action: { label: '보러 가기', onClick: () => setCur(pages[0]) } })
  }

  /* ── 페이지 넘기기 (드래그 · ←/→) ── */
  const [flip, setFlip] = useState<0 | 1 | -1>(0)
  const ang = useMotionValue(0)
  const shade = useTransform(ang, v => Math.sin((Math.abs(v) / 180) * Math.PI) * .35)
  const step = size.single ? 1 : 2
  const canNext = L + step <= book.pages, canPrev = L - step >= 0
  const turn = async (dir: 1 | -1) => {
    if (flip || (dir === 1 ? !canNext : !canPrev)) return
    if (size.single || reduced()) { setCur(c => c + dir * step); return }
    setFlip(dir)
    await animate(ang, dir === 1 ? -180 : 180, { duration: .9, ease: EASE_PAPER })
    setCur(c => (c - (c % 2)) + dir * 2); setFlip(0); ang.set(0)
  }
  const cornerDrag = (dir: 1 | -1) => (e: React.PointerEvent) => {
    if (flip || (dir === 1 ? !canNext : !canPrev)) return
    e.preventDefault(); e.stopPropagation()
    const x0 = e.clientX, W = size.pageW
    let moved = 0
    setFlip(dir)
    const mv = (ev: PointerEvent) => (moved = Math.max(moved, Math.abs(ev.clientX - x0)), ang.set(clamp(((ev.clientX - x0) / (W * 1.6)) * 180, dir === 1 ? -180 : 0, dir === 1 ? 0 : 180)))
    const up = async () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up)
      if (moved < 6 || Math.abs(ang.get()) > 70) {
        await animate(ang, dir * -180, { duration: moved < 6 ? .9 : .5, ease: EASE_PAPER })
        setCur(c => (c - (c % 2)) + dir * 2)
      } else await animate(ang, 0, { type: 'spring', stiffness: 260, damping: 24 })
      setFlip(0); ang.set(0)
    }
    addEventListener('pointermove', mv); addEventListener('pointerup', up)
  }

  /* ── 쪽지: 떼기 · 쓰기 ── */
  const [peeled, setPeeled] = useState<Note | null>(null)
  const [composer, setComposer] = useState<{ page: number; x: number; y: number; left: number; top: number } | null>(null)
  const [sheet, setSheet] = useState(false)
  const [memo, setMemo] = useState(!!openMemo)
  useEffect(() => { if (openMemo) setMemo(true) }, [openMemo])
  const [memoAt, setMemoAt] = useState<number | null>(openMemo && initialPage ? initialPage : null)
  const memoPage = memoAt ?? Math.max(1, Math.min(book.pages, size.single ? L : R))
  useEffect(() => { const on = (e: Event) => { setMemoAt((e as CustomEvent<number>).detail); setMemo(true) }; addEventListener('seojae:memo', on); return () => removeEventListener('seojae:memo', on) }, [])
  const lockedMsg = (n: Note) => toast(n.endingSpoiler ? '결말이 담긴 쪽지예요. 마지막 쪽까지 읽으면 열려요.' : `진도를 p.${n.page}까지 올리면 열려요`)
  const openComposer = (page: number, clientX?: number, clientY?: number, pageEl?: HTMLElement) => {
    if (page < 1 || page > book.pages) return
    const r = pageEl?.getBoundingClientRect()
    const cx = clientX ?? innerWidth / 2, cy = clientY ?? innerHeight / 2 - 120
    setComposer({ page, x: r ? clamp(((cx - r.left) / r.width) * 100 - 8, 2, 70) : 40, y: r ? clamp(((cy - r.top) / r.height) * 100 - 6, 4, 80) : 30, left: cx + 12, top: cy - 20 })
  }

  /* ── 책 덮기 ── */
  const stage = useRef<HTMLDivElement>(null)
  // 머리줄↔책, 책↔하단 진도 막대 간격을 같게: 하단 조작 줄(진도 막대 위쪽부터)의 높이만큼 아래를 비운다
  const dockRef = useRef<HTMLDivElement>(null)
  const [dockH, setDockH] = useState(120)
  useLayoutEffect(() => {
    const el = dockRef.current; if (!el) return
    const m = () => setDockH(Math.round(innerHeight - el.getBoundingClientRect().top))
    m(); const ro = new ResizeObserver(m); ro.observe(el); if (el.parentElement) ro.observe(el.parentElement); addEventListener('resize', m); const t = setTimeout(m, 600)
    return () => { ro.disconnect(); removeEventListener('resize', m); clearTimeout(t) }
  }, [])
  const leftHalf = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const closeBook = async () => {
    if (closing.current) return; closing.current = true
    if (!reduced() && stage.current) {
      if (leftHalf.current && !size.single) await animate(leftHalf.current, { rotateY: 178 }, { duration: .7, ease: EASE_PAPER })
      await animate(stage.current, { y: 40, opacity: 0, scale: .94 }, { duration: .4, ease: EASE_PAPER })
    }
    go(href.library)
  }

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (memo || (e.target as HTMLElement).closest('input,textarea,[role=dialog],[cmdk-root]')) return
      if (e.key === 'Escape') { if (peeled) setPeeled(null); else if (composer) setComposer(null); else closeBook() }
      if (peeled || composer) return
      if (e.key === 'ArrowRight') turn(1)
      if (e.key === 'ArrowLeft') turn(-1)
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openComposer(size.single ? L : R > book.pages ? L : R) }
      if (e.key === 't' || e.key === 'T') { e.preventDefault(); setMemo(true) }
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  })

  // 모바일: 아래로 스와이프하면 책을 덮는다
  const swipe = useRef<{ x: number; y: number } | null>(null)

  const splitKey = `${book.id}:${Math.round(size.pageW)}x${Math.round(size.pageH)}`
  const [tocSplit, setTocSplitState] = useState<number | undefined>(TOC_SPLIT[splitKey])
  useEffect(() => { setTocSplitState(TOC_SPLIT[splitKey]) }, [splitKey])
  const setTocSplit = (n: number) => { TOC_SPLIT[splitKey] = n; setTocSplitState(n) }
  // 페이지 클릭: 왼쪽 쪽 → 이전 장, 오른쪽 쪽 → 다음 장 (한 쪽 보기에서는 왼쪽/오른쪽 절반).
  // 더블클릭·길게 누르기는 쪽지 쓰기라서, 한 번 클릭은 잠깐 기다렸다가 넘긴다.
  const downAt = useRef(0), clickT = useRef<number>()
  const pageClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement
    if (flip || t.closest('.note,.corner,button,a,input,textarea,.composer') || !t.closest('.page')) return
    if (Date.now() - downAt.current > 450) return
    if (window.getSelection()?.toString()) return
    const pg = t.closest('.page') as HTMLElement
    const dir: 1 | -1 = size.single ? (e.clientX < pg.getBoundingClientRect().left + pg.offsetWidth / 2 ? -1 : 1) : pg.classList.contains('side-l') ? -1 : 1
    if (dir === -1 ? !canPrev : !canNext) return
    clearTimeout(clickT.current)
    clickT.current = window.setTimeout(() => turn(dir), 240)
  }
  const pageProps = { tocSplit, setTocSplit, book, progress, mode, peeled, onPeel: setPeeled, onLocked: lockedMsg, mobile, onCompose: openComposer, onJump: (p: number) => setCur(clamp(p, 0, book.pages)) }
  const ns = clamp(size.pageW / 560, .62, 1)
  // 진도 막대 위 쪽지 표시: 보기 필터와 상관없이 이 책의 쪽지가 있는 쪽은 전부 (영원히 숨기기 모드의 가려진 쪽지만 제외)
  const ticks = useMemo(() => {
    const m = new Map<number, { n: number; locked: boolean; type: Note['type'] }>()
    visibleNotes(notes, progress, book, mode).forEach(n => { const t = m.get(n.page) ?? { n: 0, locked: true, type: n.type }; t.n++; t.locked = t.locked && isLocked(n, progress, book); m.set(n.page, t) })
    return [...m.entries()]
  }, [notes, progress, mode, book])

  // 넘긴 만큼 진도도 함께: 더 뒤로 가면 진도가 따라오고, 그 사이 쪽지가 열린다
  useEffect(() => {
    const reach = Math.min(book.pages, size.single ? L : R)
    if (L > 0 && reach > (useStore.getState().progress[book.id] ?? 0)) { setProgress(reach); commitProgress() }
  }, [L])

  return (
    <div className="bk" style={{ ['--dock-h' as any]: `${dockH}px` }} onPointerDown={e => { if (e.pointerType === 'touch') swipe.current = { x: e.clientX, y: e.clientY } }}
      onPointerUp={e => { const s = swipe.current; swipe.current = null; if (s && e.clientY - s.y > 120 && Math.abs(e.clientX - s.x) < 60) closeBook() }}>
      <header className="bk-head">
        <button className="bk-back" onClick={closeBook}><span aria-hidden>←</span> 책 덮기 <kbd>Esc</kbd></button>
        <div className="bk-title"><b>{book.title}</b><span>{book.author} · {book.publisher}</span></div>
        <div className="bk-actions">
          <button className="btn" onClick={() => openComposer(size.single ? L : Math.min(R, book.pages))}>쪽지 남기기 <kbd>N</kbd></button>
          <button className="btn btn-gold" onClick={() => setMemo(true)}>필사하기 <kbd>T</kbd></button>
        </div>
      </header>

      <div className="bk-stage" ref={stage} style={{ '--ns': ns } as React.CSSProperties}>
        <div className={`spread${size.single ? ' single' : ''}`} style={{ width: size.w, height: size.pageH }} onPointerDown={() => (downAt.current = Date.now())} onClick={pageClick} onDoubleClick={() => clearTimeout(clickT.current)}>
          {size.single ? (
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={L} className="half solo" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: .42, ease: EASE_PAPER }}>
                <Page num={L} side="r" notes={onPage(L)} {...pageProps} />
              </motion.div>
            </AnimatePresence>
          ) : <>
            <div className="half left" ref={leftHalf}>
              <Page num={flip === -1 ? L - 2 : L} side="l" notes={onPage(flip === -1 ? L - 2 : L)} {...pageProps} />
              {canPrev && !flip && <button className="corner cl" aria-label="이전 장" onPointerDown={cornerDrag(-1)} onClick={e => e.detail === 0 && turn(-1)} />}
            </div>
            <div className="half right">
              <Page num={flip === 1 ? R + 2 : R} side="r" notes={onPage(flip === 1 ? R + 2 : R)} {...pageProps} />
              {canNext && !flip && <button className="corner cr" aria-label="다음 장" onPointerDown={cornerDrag(1)} onClick={e => e.detail === 0 && turn(1)} />}
            </div>
            <i className="gutter" aria-hidden />
            {flip !== 0 && (
              <motion.div className={`leaf ${flip === 1 ? 'on-right' : 'on-left'}`} style={{ rotateY: ang }}>
                <div className="leaf-face front">
                  <Page num={flip === 1 ? R : L} side={flip === 1 ? 'r' : 'l'} notes={onPage(flip === 1 ? R : L)} {...pageProps} still />
                  <motion.i className="leaf-shade" style={{ opacity: shade }} />
                </div>
                <div className="leaf-face back">
                  <Page num={flip === 1 ? R + 1 : L - 1} side={flip === 1 ? 'l' : 'r'} notes={onPage(flip === 1 ? R + 1 : L - 1)} {...pageProps} still />
                  <motion.i className="leaf-shade" style={{ opacity: shade }} />
                </div>
              </motion.div>
            )}
          </>}
        </div>
      </div>

      {/* 아래 조작 줄 한 곳에 모음: 진도 막대 / 보기 필터 · 넘기기 · 내 진도 (겹치지 않게 흐름 배치) */}
      <div className="dock" aria-label="책 조작">
        <div className="dock-track" ref={dockRef}>
          <div className="prog-map" aria-hidden>
            {ticks.map(([p, t]) => <button key={p} className={`tick${t.locked ? ' lk' : ''}`} style={{ left: `${(p / book.pages) * 100}%`, background: NOTE_COLOR[t.type] }} title={`p.${p}`} aria-label={`쪽지가 있는 p.${p}로 이동`} onClick={() => setCur(p)} />)}
            <i className="here" style={{ left: `${(L / book.pages) * 100}%` }} />
          </div>
          {/* 빨간 선 = 빨간 점(지금 펼친 쪽)까지. 막대를 끌면 그 쪽으로 넘어간다 */}
          <div className="prog-track"><i style={{ width: `${(L / book.pages) * 100}%` }} /><em style={{ left: `${(progress / book.pages) * 100}%` }} title={`가장 멀리 읽은 곳 p.${progress}`} /></div>
          <input type="range" className="prog-range" min={0} max={book.pages} value={L} aria-label="펼칠 쪽"
            onChange={e => setCur(+e.target.value)} />
        </div>
        <div className="dock-row">
          <div className="seg dock-filter" role="group" aria-label="쪽지 보기">
            {([['all', '모두'], ['mine', '내 쪽지만'], ['hide', '숨기기']] as [NoteFilter, string][]).map(([k, l]) =>
              <button key={k} aria-pressed={filter === k} onClick={() => useStore.getState().set({ noteFilter: k })}>{l}</button>)}
          </div>
          <div className="dock-turn">
            <button className="btn" onClick={() => turn(-1)} disabled={!canPrev} aria-label="이전 장">←</button>
            <span>{L === 0 ? '목차' : size.single ? `p.${L}` : `p.${L}–${R}`} <small>/ {book.pages}</small></span>
            <button className="btn" onClick={() => turn(1)} disabled={!canNext} aria-label="다음 장">→</button>
          </div>
          <div className="dock-prog">
            <span className="dock-read">읽은 곳 <b>p.{progress}</b></span>
            <label className="dock-jump">쪽 이동 <input type="number" min={0} max={book.pages} placeholder={String(L)} onKeyDown={e => { if (e.key === 'Enter') { setCur(clamp(+(e.target as HTMLInputElement).value || 0, 0, book.pages)); (e.target as HTMLInputElement).value = '' } }} /></label>
            {mobile && <button className="btn btn-gold" onClick={() => setSheet(true)}>쪽지 {onPage(L).length}</button>}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {memo && <MemoSheet key="memo" book={book} page={memoPage} offsetX={size.single ? 0 : size.w / 4} onClose={() => { setMemo(false); setMemoAt(null) }} />}
        {peeled && <NoteModal key="m" n={peeled} bookTitle={book.title} onClose={() => setPeeled(null)} />}
        {composer && <Composer key="c" page={composer.page} at={composer} onClose={() => setComposer(null)}
          onSave={v => { useStore.getState().addNote({ ...v, bookId: book.id, page: composer.page, x: composer.x, y: composer.y }); setComposer(null); toast(v.visibility === 'public' ? `p.${composer.page}에 쪽지를 붙였어요` : '나만 보는 쪽지를 붙였어요') }} />}
        {sheet && (
          <motion.div key="s" className="sheet-scrim" onClick={() => setSheet(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="sheet" data-lenis-prevent role="dialog" aria-label="이 페이지 쪽지" onClick={e => e.stopPropagation()} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
              <i className="sheet-grip" />
              <p className="mono">p.{L} · 쪽지 {onPage(L).length}</p>
              <div className="sheet-list" style={{ '--ns': 1 } as React.CSSProperties}>
                {onPage(L).length === 0 && <p className="empty">아직 이 페이지엔 쪽지가 없어요. 페이지를 길게 눌러 첫 쪽지를 붙여 보세요.</p>}
                {onPage(L).map((n, i) => <div className="sheet-slot" key={n.id}><Sticker n={n} i={i} locked={isLocked(n, progress, book)} onPeel={() => { setSheet(false); setPeeled(n) }} onLocked={() => lockedMsg(n)} /></div>)}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

interface PageProps {
  num: number; side: 'l' | 'r'; book: Book; notes: Note[]; progress: number; mode: string; peeled: Note | null
  onPeel: (n: Note) => void; onLocked: (n: Note) => void; onCompose: (p: number, x?: number, y?: number, el?: HTMLElement) => void; mobile: boolean; still?: boolean; onJump: (p: number) => void
  tocSplit?: number; setTocSplit: (n: number) => void
}

/** 한 쪽. 본문은 더미 선으로만 (저작권). 밑줄 쪽지는 줄에 형광 띠로 표시. */
function Page({ num, side, book, notes, progress, peeled, onPeel, onLocked, onCompose, mobile, still, onJump, tocSplit, setTocSplit }: PageProps) {
  // 목차: 첫 쪽(0)에 들어가는 줄까지만 보이고, 넘치는 줄은 다음 쪽(1)으로 이어진다 — 스크롤 없음
  const tocRef = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    if (num !== 0 || still) return
    const ol = tocRef.current; if (!ol) return
    const measure = () => {
      const items = [...ol.children] as HTMLElement[]
      const limit = ol.clientHeight + 1
      let fit = items.findIndex(li => li.offsetTop - ol.offsetTop + li.offsetHeight > limit)
      if (fit === -1) fit = items.length
      // 부 제목이 쪽 맨 끝에 혼자 남지 않게 다음 쪽으로 넘긴다
      while (fit > 1 && fit < items.length && items[fit - 1].classList.contains('toc-h')) fit--
      if (fit !== tocSplit) setTocSplit(fit)
    }
    measure()
    const ro = new ResizeObserver(measure); ro.observe(ol)
    return () => ro.disconnect()
  })
  const press = useRef<{ t: number; x: number; y: number } | null>(null)
  const lines = useMemo(() => Array.from({ length: 19 }, (_, i) => {
    const h = hash(book.id + num + ':' + i)
    const para = h < .12 && i > 0
    return { w: i === 18 || para ? 30 + h * 40 : 84 + h * 16, indent: para || i === 0, gap: para }
  }), [book.id, num])
  const marks = new Set(notes.filter(n => n.type === '밑줄' && !isLocked(n, progress, book)).map(n => Math.floor(hash(n.id + 'l') * 17) + 1))

  if (num < 0) return <div className={`page paper side-${side} endpaper`} />
  const info = CONTENTS[book.id]
  const tocLines = info?.toc ?? ['목차 정보가 없어요']
  const rest = tocSplit != null ? tocLines.slice(tocSplit) : []
  const tocItem = (line: string, i: number, hidden = false) => {
    const head = line.startsWith('#'), [t, p] = line.replace(/^#/, '').split('|')
    const n = p ? Number(p) : null
    return (
      <li key={i} className={head ? 'toc-h' : ''} style={hidden ? { visibility: 'hidden' } : undefined} aria-hidden={hidden || undefined}>
        {n != null && !still && !hidden
          ? <button onClick={() => onJump(n)}><span>{t}</span><i /><b>{n}</b></button>
          : <span className="toc-row"><span>{t}</span>{n != null && <><i /><b>{n}</b></>}</span>}
      </li>
    )
  }
  // 첫 장 왼쪽: 제목 + 목차 (쪽수가 있으면 눌러서 그 쪽으로)
  if (num === 0) return (
    <div className={`page paper side-${side} toc-page`}>
      <span className="toc-by">{book.author} · {book.publisher}</span>
      <span className="toc-title">{book.title}</span>
      <span className="toc-k">목차</span>
      <ol className="toc-list" ref={tocRef}>
        {tocLines.map((line, i) => tocItem(line, i, tocSplit != null && i >= tocSplit))}
      </ol>
      {info && <a className="toc-src" href={kyoboUrl(info.kyobo)} target="_blank" rel="noreferrer">{rest.length ? '목차는 다음 쪽에 이어져요 →' : '교보문고 목차 ↗'}</a>}
    </div>
  )
  // 첫 장 오른쪽: 책 속으로 (한 문장만, 전체는 교보문고에서)
  if (num === 1 && info) return (
    <div className={`page paper side-${side} inside-page${rest.length ? ' has-toc' : ''}${rest.length > 8 ? ' toc-long' : ''}`}>
      {rest.length > 0 && <>
        <span className="toc-k toc-cont">목차 <small>이어서</small></span>
        <ol className="toc-list">{rest.map((line, i) => tocItem(line, i + tocSplit!))}</ol>
        <a className="toc-src" href={kyoboUrl(info.kyobo)} target="_blank" rel="noreferrer">교보문고 목차 ↗</a>
      </>}
      <span className="toc-k">책 속으로</span>
      {info.quote
        ? <blockquote className="inside-q">{info.quote.text}{info.quote.page && <cite>p.{info.quote.page}</cite>}</blockquote>
        : <p className="inside-none">이 책은 교보문고에 ‘책 속으로’ 발췌가 아직 없어요.</p>}
      <a className="toc-src" href={kyoboUrl(info.kyobo)} target="_blank" rel="noreferrer">책 속으로 더 읽기 — 교보문고 ↗</a>
      <span className="inside-hint">→ 다음 장부터 다른 독자들의 쪽지가 붙어 있어요</span>
      <span className="folio">1</span>
      {!mobile && notes.slice(0, MAX_NOTES_ON_PAGE).map((n, i) => (
        <Sticker key={n.id} n={n} i={i} locked={isLocked(n, progress, book)} ghost={peeled?.id === n.id}
          interactive={!still} onPeel={() => onPeel(n)} onLocked={() => onLocked(n)} />
      ))}
    </div>
  )

  if (num > book.pages) return <div className={`page paper side-${side} endpaper`}><span className="ht-pub">— 끝 —</span></div>

  const visible = notes.slice(0, MAX_NOTES_ON_PAGE)
  return (
    <div className={`page paper side-${side}`}
      onPointerDown={e => { if (still || (e.target as HTMLElement).closest('.note,.corner')) return; press.current = { t: window.setTimeout(() => onCompose(num, e.clientX, e.clientY, e.currentTarget as HTMLElement), 550), x: e.clientX, y: e.clientY } }}
      onPointerMove={e => { const p = press.current; if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) { clearTimeout(p.t); press.current = null } }}
      onPointerUp={() => { if (press.current) clearTimeout(press.current.t); press.current = null }}
      onDoubleClick={e => !still && !(e.target as HTMLElement).closest('.note') && onCompose(num, e.clientX, e.clientY, e.currentTarget)}>
      <span className="run-head">{side === 'l' ? book.title : book.author}</span>
      {num % 24 === 1 && <span className="chapter">제 {Math.ceil(num / 24)} 장</span>}
      <div className="lines" aria-hidden>
        {lines.map((l, i) => <i key={i} className={marks.has(i) ? 'hl' : ''} style={{ width: `${l.w}%`, marginLeft: l.indent ? '6%' : 0, marginTop: l.gap ? '1.1em' : undefined }} />)}
      </div>
      <span className="folio">{num}</span>
      {!mobile && visible.map((n, i) => (
        <Sticker key={n.id} n={n} i={i} locked={isLocked(n, progress, book)} ghost={peeled?.id === n.id}
          interactive={!still} onPeel={() => onPeel(n)} onLocked={() => onLocked(n)} />
      ))}
      {!mobile && notes.length > MAX_NOTES_ON_PAGE && <span className="cluster">+{notes.length - MAX_NOTES_ON_PAGE}</span>}
      {mobile && notes.length > 0 && <span className="cluster">쪽지 {notes.length}</span>}
    </div>
  )
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)) }
