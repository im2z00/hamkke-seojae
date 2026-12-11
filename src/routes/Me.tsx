import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { SpoilerToggle } from '../components/SpoilerToggle'
import { bookById } from '../data/books'
import { hash, noteById } from '../lib/repository'
import { Heart, NOTE_COLOR } from '../components/Notes'
import { go, href, reduced } from '../lib/router'
import { useStore } from '../lib/store'
import type { NoteType, Transcription, Visibility } from '../lib/types'

/** 카드 한 장: 내 필사 또는 좋아요한 쪽지 */
type Item = Transcription & { author?: string; noteType?: NoteType; noteId?: string }
import '../styles/me.css'

const COLORS = ['var(--note-yellow)', 'var(--note-rose)', 'var(--note-sage)', 'var(--note-lilac)']
/** 처음 방문했을 때 보여주는 예시 카드 — 직접 쓴 문장 (실제 책 인용 아님) */
const SAMPLES: Transcription[] = [
  { id: 's1', bookId: 'gaho', page: 124, text: '끝이라고 생각한 자리에서, 이야기는 다시 시작되었다.', visibility: 'public', createdAt: 6, sample: true },
  { id: 's2', bookId: 'siddhartha', page: 48, text: '오늘은 한 장만 읽어도 괜찮다고, 나에게 말해 두었다.', visibility: 'private', createdAt: 5, sample: true },
  { id: 's3', bookId: 'mosun', page: 212, text: '천천히 읽는 것도 읽는 것이다.', visibility: 'public', createdAt: 4, sample: true },
  { id: 's4', bookId: 'seoneul', page: 88, text: '모르는 사람의 쪽지 덕분에 같은 문장에서 오래 머물렀다.', visibility: 'public', createdAt: 3, sample: true },
  { id: 's5', bookId: 'seneca', page: 31, text: '밑줄은 결국 나에 대한 기록이었다.', visibility: 'private', createdAt: 2, sample: true },
  { id: 's6', bookId: 'gaho', page: 290, text: '창밖이 어두워질 무렵, 마지막 문단을 옮겨 적었다.', visibility: 'public', createdAt: 1, sample: true },
]

type Layout = 'latest' | 'random'

export default function Me() {
  const user = useStore(s => s.user)
  const mine = useStore(s => s.transcriptions)
  const progress = useStore(s => s.progress)
  const notes = useStore(s => s.myNotes)
  const liked = useStore(s => s.liked)
  const edits = useStore(s => s.cardEdits)
  const samples = useMemo(() => SAMPLES.map(s => ({ ...s, ...edits[s.id] })), [edits])
  const [editing, setEditing] = useState<string | null>(null)
  const dragged = useRef(false)
  const [view, setView] = useState<'cards' | 'likes'>('cards')
  const [bookF, setBookF] = useState('all')
  const [visF, setVisF] = useState<'all' | 'public' | 'private'>('all')
  const [layout, setLayout] = useState<Layout>('latest')
  const [seed, setSeed] = useState(1)
  const [front, setFront] = useState<Record<string, number>>({})
  const z = useRef(100)
  const field = useRef<HTMLDivElement>(null)
  const [fw, setFw] = useState(1000)

  const likedItems: Item[] = useMemo(() => Object.entries(liked).flatMap(([id, at]) => {
    const n = noteById(id); if (!n) return []
    return [{ id: 'like-' + id, noteId: id, bookId: n.bookId, page: n.page, text: n.text, visibility: 'public' as const, createdAt: typeof at === 'number' ? at : 0, author: n.author, noteType: n.type }]
  }), [liked])
  const all: Item[] = view === 'likes' ? likedItems : [...mine, ...samples] // 예시 카드도 내 카드로 함께 센다
  const cards = all.filter(t => (bookF === 'all' || t.bookId === bookF) && (view === 'likes' || visF === 'all' || t.visibility === visF))
  const pages = Object.values(progress).reduce((a, b) => a + b, 0)

  useEffect(() => {
    const on = () => setFw(field.current?.clientWidth ?? 1000); on()
    addEventListener('resize', on); return () => removeEventListener('resize', on)
  }, [])

  // 카드 자리: 최신순은 30~60% 겹치는 계단, 랜덤은 흩뿌리기
  const pos = useMemo(() => {
    const narrow = fw < 700
    const map: Record<string, { x: number; y: number; r: number; w: number }> = {}
    const sorted = [...cards].sort((a, b) => b.createdAt - a.createdAt)
    sorted.forEach((t, i) => {
      const w = narrow ? Math.min(300, fw - 40) : 280 + Math.round(hash(t.id + 'w') * 80)
      const r = (hash(t.id + 'r' + (layout === 'random' ? seed : 0)) - .5) * 12
      if (layout === 'latest') {
        const cols = narrow ? 1 : Math.max(2, Math.floor((fw - 80) / (w * .58)))
        const col = i % cols, row = Math.floor(i / cols)
        map[t.id] = { x: narrow ? 10 + (i % 2) * 24 : 40 + col * w * .58 + (row % 2) * w * .22, y: 30 + row * (narrow ? 150 : 170) + col * 22, r, w }
      } else {
        map[t.id] = { x: 20 + hash(t.id + seed + 'x') * Math.max(20, fw - w - 40), y: 20 + hash(t.id + seed + 'y') * (narrow ? 520 : 420), r, w }
      }
    })
    // 화면 밖으로 나가지 않게: 기울기·둥둥 여유(32px)를 빼고 좌우를 가둔다
    for (const id in map) { const m = map[id]; m.x = Math.max(16, Math.min(m.x, fw - m.w - 32)) }
    return map
  }, [cards.map(c => c.id).join(), layout, seed, fw])
  // 카드 아래쪽이 잘리지 않게: 가장 아래 카드 + 카드 최대 높이 + 떠다니는 여유
  const height = Math.max(420, ...Object.values(pos).map(p => p.y + 330))

  // 둥둥: 진폭 6~14px, 주기 6~11초 + 커서 반경 200px 안이면 최대 18px 비켜남
  const floats = useRef<Record<string, HTMLDivElement | null>>({})
  useEffect(() => {
    if (reduced()) return
    let raf = 0, mx = -9999, my = -9999
    const off: Record<string, { x: number; y: number }> = {}
    const mv = (e: PointerEvent) => { mx = e.clientX; my = e.clientY }
    addEventListener('pointermove', mv)
    const loop = (ts: number) => {
      const t = ts / 1000
      for (const id in floats.current) {
        const el = floats.current[id]; if (!el) continue
        const A = 6 + hash(id + 'a') * 8, P = 6 + hash(id + 'p') * 5, ph = hash(id) * 6.28
        let fx = Math.sin((t / P) * 6.28 + ph) * A * .6 + Math.sin((t / (P * 1.7)) * 6.28) * A * .4
        let fy = Math.cos((t / P) * 6.28 + ph * 1.3) * A * .7
        const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2
        const dx = cx - mx, dy = cy - my, d = Math.hypot(dx, dy)
        const o = off[id] ??= { x: 0, y: 0 }
        const push = d < 200 && d > 0 ? (1 - d / 200) * 18 : 0
        o.x += ((push * dx) / (d || 1) - o.x) * .08; o.y += ((push * dy) / (d || 1) - o.y) * .08
        el.style.transform = `translate3d(${fx + o.x}px, ${fy + o.y}px, 0)`
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', mv) }
  }, [])

  const bring = (id: string) => setFront(f => ({ ...f, [id]: ++z.current }))

  return (
    <div className="me">
      <header className="me-head">
        <div className="me-id">
          <p className="hello hello-sm">My Library</p>
          <p className="mono" style={{ marginTop: 18 }}>내 서재 — 인상 깊었던 나만의 문장들</p>
          <h1 className="me-name">{user?.name || '이름 없는 독자'}</h1>
          <div className="me-genres">{(user?.genres.length ? user.genres : ['취향 미정']).map(g => <span key={g} className="g-chip">{g}</span>)}</div>
        </div>
        <dl className="me-stats">
          <div><dt className="mono">이번 달 읽은 쪽수</dt><dd className="big">{pages.toLocaleString('ko-KR')}</dd></div>
          <div><dt className="mono">필사 카드</dt><dd>{mine.length + SAMPLES.length}</dd></div>
          <div><dt className="mono">붙인 쪽지</dt><dd>{notes.length}</dd></div>
          <div><dt className="mono">좋아요한 쪽지</dt><dd>{likedItems.length}</dd></div>
          <div><dt className="mono">스포일러</dt><dd className="me-mode">
            <SpoilerToggle bare />
          </dd></div>
        </dl>
      </header>

      <div className="me-tabs" role="tablist" aria-label="보기">
        <button role="tab" aria-selected={view === 'cards'} onClick={() => { setView('cards'); setBookF('all') }}>필사 카드 <span>{mine.length + SAMPLES.length}</span></button>
        <button role="tab" aria-selected={view === 'likes'} onClick={() => { setView('likes'); setBookF('all') }}><Heart on={view === 'likes'} size={16} /> 좋아요한 쪽지 <span>{likedItems.length}</span></button>
      </div>
      <div className="me-filters">
        <BookPicker all={all} value={bookF} onChange={setBookF} />
        {view === 'cards' && <div className="seg" role="group" aria-label="공개 범위">
          {([['all', '전체'], ['public', '공개'], ['private', '나만 보기']] as const).map(([k, l]) => <button key={k} aria-pressed={visF === k} onClick={() => setVisF(k)}>{l}</button>)}
        </div>}
        <div className="seg" role="group" aria-label="배치">
          <button aria-pressed={layout === 'latest'} onClick={() => setLayout('latest')}>최신순</button>
          <button aria-pressed={layout === 'random'} onClick={() => { setLayout('random'); setSeed(s => s + 1) }}>랜덤 흩뿌리기</button>
        </div>
      </div>

      <div className="field" ref={field} style={{ height }}>
        {cards.length === 0 && <p className="empty">{view === 'likes' ? '아직 좋아요한 쪽지가 없어요. 책을 펼쳐 쪽지를 떼어 보고 하트를 눌러 보세요.' : '이 조건에 맞는 카드가 없어요.'}</p>}
        {cards.map((t, i) => {
          const p = pos[t.id]; if (!p) return null
          const b = bookById(t.bookId)
          return (
            <motion.div key={t.id} className="tc-pos" style={{ width: p.w, zIndex: front[t.id] ?? i + 1 }}
              initial={{ opacity: 0, x: p.x, y: p.y + 30, rotate: p.r }} animate={{ opacity: 1, x: p.x, y: p.y, rotate: p.r }}
              transition={{ type: 'spring', stiffness: 140, damping: 18, delay: i * .04 }}>
              <div className="tc-float" ref={el => (floats.current[t.id] = el)}>
                <motion.article className={`tcard paper ${t.noteType ? 'hand liked' : i % 2 ? 'serif' : 'hand'}`} style={{ backgroundColor: t.noteType ? NOTE_COLOR[t.noteType] : COLORS[i % COLORS.length] }}
                  drag dragConstraints={{ left: -p.x + 4, right: fw - p.w - p.x - 4, top: -p.y + 4, bottom: height - p.y - 280 }} dragElastic={0.08} dragTransition={{ power: .25, timeConstant: 260, bounceStiffness: 140, bounceDamping: 18 }}
                  onPointerDown={() => { bring(t.id); dragged.current = false }} onDragStart={() => { dragged.current = true }}
                  animate={{ scale: front[t.id] === z.current ? 1.03 : 1 }}
                  onClick={() => { if (!dragged.current && !t.noteId) setEditing(t.id) }}
                  onKeyDown={e => e.key === 'Enter' && !t.noteId && setEditing(t.id)} tabIndex={0}
                  aria-label={t.noteId ? `${b?.title} p.${t.page} 좋아요한 쪽지` : `${b?.title} p.${t.page} 필사 카드. 눌러서 고치기`}>
                  <p className="tc-label mono">{t.author ? `${t.author}의 ${t.noteType} 쪽지 · ` : 'on… '}『{b?.title}』 p.{t.page}</p>
                  <p className="tc-text">{t.text}</p>
                  <div className="tc-foot mono">
                    {t.noteId
                      ? <button className="tc-unlike" onPointerDown={e => e.stopPropagation()} onClick={() => useStore.getState().toggleLike(t.noteId!)} aria-label="좋아요 취소"><Heart on size={14} /> 좋아요</button>
                      : <span>{t.visibility === 'public' ? '공개' : '나만 보기'}</span>}
                    <span>{t.sample || !t.createdAt ? '' : new Date(t.createdAt).toLocaleDateString('ko-KR')}</span></div>
                  {hash(t.id + 'd') > .45 && <svg className="doodle" viewBox="0 0 120 40" aria-hidden><path d="M4 28 C 22 8, 40 36, 58 18 S 96 10, 116 26" fill="none" stroke="#8E6F35" strokeWidth="1.6" strokeLinecap="round" /><path d="M104 18 l12 8 -13 5" fill="none" stroke="#8E6F35" strokeWidth="1.6" strokeLinecap="round" /></svg>}
                </motion.article>
              </div>
            </motion.div>
          )
        })}
      </div>

      <AnimatePresence>
        {editing && (() => { const t = all.find(c => c.id === editing); return t ? <CardEditor key={t.id} t={t} color={COLORS[Math.max(0, cards.findIndex(c => c.id === t.id)) % COLORS.length]} onClose={() => setEditing(null)} /> : null })()}
      </AnimatePresence>
    </div>
  )
}

/** 필사 카드 고치기: 문장과 공개 범위(공개 · 나만 보기) */
function CardEditor({ t, color, onClose }: { t: Item; color: string; onClose: () => void }) {
  const [text, setText] = useState(t.text)
  const [vis, setVis] = useState<Visibility>(t.visibility)
  const b = bookById(t.bookId)
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    addEventListener('keydown', on, true); return () => removeEventListener('keydown', on, true)
  }, [onClose])
  const changed = text.trim() !== t.text || vis !== t.visibility
  const save = () => {
    if (!text.trim()) return toast('문장을 한 줄 이상 적어 주세요')
    useStore.getState().editCard(t.id, { text: text.trim(), visibility: vis })
    toast(vis === 'public' ? '카드를 고쳤어요 · 공개' : '카드를 고쳤어요 · 나만 보기'); onClose()
  }
  return (
    <motion.div className="nm-scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-lenis-prevent>
      <motion.div className="nm-card ce-card" role="dialog" aria-modal="true" aria-label="필사 카드 고치기"
        style={{ background: color, rotate: -1 }} onClick={e => e.stopPropagation()}
        initial={{ y: 30, scale: .96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }}>
        <i className="tape" aria-hidden />
        <p className="nm-label mono">on… 『{b?.title}』 p.{t.page} · 필사 카드 고치기</p>
        <textarea className="ce-text" value={text} maxLength={150} autoFocus rows={3} onChange={e => setText(e.target.value)} aria-label="필사 문장" />
        <p className="ce-count mono">{text.length} / 150</p>
        <div className="ce-row">
          <span className="mono">공개 범위</span>
          <div className="seg ce-seg" role="group" aria-label="공개 범위">
            <button aria-pressed={vis === 'public'} onClick={() => setVis('public')}>공개</button>
            <button aria-pressed={vis === 'private'} onClick={() => setVis('private')}>나만 보기</button>
          </div>
        </div>
        <p className="ce-hint">{vis === 'public' ? '같은 책을 읽는 독자들에게 보여요' : '나만 볼 수 있어요'}</p>
        <div className="nm-actions ce-actions">
          <button className="btn" onClick={() => { useStore.getState().setLast(t.bookId, t.page - (t.page % 2)); onClose(); go(href.book(t.bookId, t.page)) }}>이 페이지 펼치기</button>
          <span style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>취소</button>
          <button className="btn btn-gold" onClick={save} disabled={!changed}>저장</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

/** 책이 많아져도 쓸 수 있는 책 고르기: 최근 필사한 책 3권은 바로 누르고, 나머지는 검색 창에서 (카드 수 · 최근순) */
function BookPicker({ all, value, onChange }: { all: Item[]; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const wrap = useRef<HTMLDivElement>(null)
  const stats = useMemo(() => {
    const m = new Map<string, { n: number; last: number }>()
    all.forEach(t => { const s = m.get(t.bookId) ?? { n: 0, last: 0 }; s.n++; s.last = Math.max(s.last, t.createdAt); m.set(t.bookId, s) })
    return [...m.entries()].map(([id, s]) => ({ b: bookById(id)!, ...s })).filter(x => x.b).sort((a, b) => b.last - a.last)
  }, [all])
  useEffect(() => {
    if (!open) return
    const on = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('pointerdown', on); addEventListener('keydown', key)
    return () => { removeEventListener('pointerdown', on); removeEventListener('keydown', key) }
  }, [open])
  const recent = stats.slice(0, 3)
  const found = stats.filter(x => !q || (x.b.title + x.b.author).includes(q.trim()))
  const cur = value === 'all' ? null : bookById(value)
  const short = (t: string) => (t.length > 10 ? t.slice(0, 10) + '…' : t)
  return (
    <div className="bp" ref={wrap}>
      <div className="seg" role="group" aria-label="최근 필사한 책">
        <button aria-pressed={value === 'all'} onClick={() => onChange('all')}>모든 책 {all.length}</button>
        {recent.map(x => <button key={x.b.id} aria-pressed={value === x.b.id} onClick={() => onChange(x.b.id)}>{short(x.b.title)} <span className="bp-cn">{x.n}</span></button>)}
        {cur && !recent.some(x => x.b.id === cur.id) && <button aria-pressed onClick={() => onChange('all')}>{short(cur.title)} ×</button>}
      </div>
      {stats.length > 3 && <button className="bp-more" onClick={() => setOpen(o => !o)} aria-expanded={open}>책 {stats.length}권 모두 보기 ▾</button>}
      {open && (
        <div className="bp-pop" data-lenis-prevent role="dialog" aria-label="책 고르기">
          <input autoFocus placeholder="책 제목이나 저자로 찾기" value={q} onChange={e => setQ(e.target.value)} />
          <ul>
            {found.map(x => (
              <li key={x.b.id}><button className={value === x.b.id ? 'on' : ''} onClick={() => { onChange(x.b.id); setOpen(false); setQ('') }}>
                <span className="bp-t">{x.b.title}</span><span className="bp-a">{x.b.author}</span><span className="bp-n">{x.n}장</span>
              </button></li>
            ))}
            {!found.length && <li className="bp-empty">찾는 책이 없어요</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
