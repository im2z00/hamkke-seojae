import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { hash } from '../lib/repository'
import { href } from '../lib/router'
import { useStore } from '../lib/store'
import type { Note, NoteType, Visibility } from '../lib/types'
import '../styles/notes.css'

export const SPRING_NOTE = { type: 'spring', stiffness: 260, damping: 24, mass: .9 } as const
export const NOTE_COLOR: Record<NoteType, string> = { 감상: 'var(--note-yellow)', 질문: 'var(--note-lilac)', 밑줄: 'var(--note-sage)' }
/** 페이지 위 자리 (겹치지 않게 미리 정한 8칸 + 해시 흔들림) */
const SLOTS = [[8, 10], [52, 8], [28, 34], [60, 38], [6, 58], [44, 62], [18, 80], [58, 78]]
export function notePos(n: Note, i: number) {
  if (n.x != null && n.y != null) return { x: n.x, y: n.y }
  const [x, y] = SLOTS[i % SLOTS.length], j = hash(n.id)
  return { x: x + (j - .5) * 8, y: Math.min(80, y + (hash(n.id + 'y') - .5) * 6) }
}
export const noteRot = (id: string) => (hash(id + 'r') - .5) * 10 // ±5°

interface StickerProps { n: Note; i: number; locked: boolean; onPeel: () => void; onLocked: () => void; ghost?: boolean; interactive?: boolean }

export function Sticker({ n, i, locked, onPeel, onLocked, ghost, interactive = true }: StickerProps) {
  const { x, y } = notePos(n, i)
  const liked = useStore(s => !!s.liked[n.id])
  const label = locked ? (n.endingSpoiler ? '결말 포함 · 마지막 쪽에서 열려요' : `p.${n.page} · 진도 이후`) : ''
  if (ghost) return <span className="note-ghost" style={{ left: `${x}%`, top: `${y}%`, transform: `rotate(${noteRot(n.id)}deg)` }} aria-hidden>떼어낸 자리</span>
  return (
    <motion.button
      layoutId={interactive ? `note-${n.id}` : undefined}
      className={`note${locked ? ' locked' : ''}${n.mine ? ' mine' : ''}`}
      style={{ left: `${x}%`, top: `${y}%`, rotate: noteRot(n.id), background: NOTE_COLOR[n.type], '--nc': NOTE_COLOR[n.type] } as any}
      transition={SPRING_NOTE}
      drag={interactive && !locked} dragSnapToOrigin dragElastic={.6} dragMomentum={false}
      onDrag={(_, info) => { if (Math.hypot(info.offset.x, info.offset.y) > 70) onPeel() }}
      whileHover={interactive ? { scale: 1.04 } : undefined}
      whileDrag={{ scale: 1.08, zIndex: 30 }}
      onClick={() => (locked ? onLocked() : onPeel())}
      aria-label={locked ? `가려진 쪽지, ${label}` : `${n.author}의 ${n.type} 쪽지: ${n.text}. 떼어서 보기`}
      data-poi tabIndex={interactive ? 0 : -1}
    >
      <i className="tape" aria-hidden />
      <span className="note-body">
        <span className="note-text">{n.text}</span>
        <span className="note-meta"><span className="note-icons">{n.type === '질문' && !n.mine && <span className="note-rep" title="답글"><Bubble size={11} /> {replyCount(n)}</span>}<span className={`note-heart${liked ? ' on' : ''}`}><Heart on={liked} size={11} /> {n.likes + (liked ? 1 : 0)}</span></span></span>
      </span>
      {locked && <span className="veil"><svg width="16" height="18" viewBox="0 0 16 18" aria-hidden><rect x="2" y="8" width="12" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M5 8V5.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg><span>{label}</span></span>}
      <i className="curl" aria-hidden />
    </motion.button>
  )
}

/** 질문 쪽지의 답글: 예시 답글(가상 독자) + 내가 단 답글 */
const REPLY_POOL = [
  ['책벌레', '저도 여기서 한참 멈췄어요. 뒤에 가면 조금 풀려요.'],
  ['밤하늘', '앞 장의 편지 장면이랑 이어서 읽으면 보여요!'],
  ['연필', '저는 반대로 읽었어요. 화자가 일부러 숨기는 느낌?'],
  ['오후세시', '좋은 질문이에요. 저도 궁금했는데 답은 아직 못 찾았어요.'],
  ['솜솜', '두 번째 읽을 때 비로소 이해됐어요. 천천히 가 보세요 :)'],
  ['낱장', '번역본마다 표현이 달라서 헷갈리는 부분이래요.'],
  ['고요', '작가 인터뷰에서 이 부분 얘기한 적 있어요. 의도된 빈칸이래요.'],
]
/** 답글 수 (예시 + 내가 단 답글) */
export const replyCount = (n: Note) => 1 + ([...n.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 3) + (useStore.getState().replies[n.id]?.length ?? 0)
const ago = (h: number) => (h < 1 ? '방금' : h < 24 ? `${h}시간 전` : `${Math.floor(h / 24)}일 전`)
function Replies({ n }: { n: Note }) {
  const mine = useStore(s => s.replies[n.id]) ?? []
  const add = useStore(s => s.addReply)
  const [text, setText] = useState('')
  const seed = [...n.id].reduce((a, c) => a + c.charCodeAt(0), 0)
  const samples = Array.from({ length: 1 + (seed % 3) }, (_, i) => { const [who, t] = REPLY_POOL[(seed + i * 3) % REPLY_POOL.length]; return { who, t, h: ((seed >> i) % 40) + i * 6 } })
  return (
    <div className="nm-replies" data-lenis-prevent onKeyDown={e => e.stopPropagation()}>
      <p className="nm-rk">답글 {samples.length + mine.length}</p>
      <ul>
        {samples.map((r, i) => <li key={'s' + i}><b>{r.who}</b><span>{r.t}</span><time>{ago(r.h)}</time></li>)}
        {mine.map((r, i) => <li key={'m' + i} className="me"><b>{r.author}</b><span>{r.text}</span><time>방금</time></li>)}
      </ul>
      <form onSubmit={e => { e.preventDefault(); if (text.trim()) { add(n.id, text.trim()); setText('') } }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="이 질문에 답글 남기기" maxLength={120} aria-label="답글" />
        <button className="btn" type="submit" disabled={!text.trim()}>남기기</button>
      </form>
    </div>
  )
}

export function NoteModal({ n, bookTitle, onClose }: { n: Note; bookTitle: string; onClose: () => void }) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    addEventListener('keydown', on, true); return () => removeEventListener('keydown', on, true)
  }, [onClose])
  const liked = useStore(s => !!s.liked[n.id])
  const toggle = useStore(s => s.toggleLike)
  return (
    <motion.div className="nm-scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div layoutId={`note-${n.id}`} transition={SPRING_NOTE} className="nm-card" role="dialog" aria-modal="true" aria-label="쪽지"
        style={{ background: NOTE_COLOR[n.type], rotate: -1.5 }} onClick={e => e.stopPropagation()}>
        <i className="tape" aria-hidden />
        <p className="nm-label mono">on… 『{bookTitle}』 p.{n.page} · {n.type}{n.endingSpoiler ? ' · 결말 포함' : ''}</p>
        <p className="nm-text">{n.text}</p>
        <div className="nm-foot">
          <span className="nm-author">— {n.author}{n.visibility === 'private' ? ' (나만 보기)' : ''}</span>
          <button className={`nm-like${liked ? ' on' : ''}`} onClick={() => toggle(n.id)} aria-pressed={liked} aria-label={liked ? '좋아요 취소' : '좋아요'}>
            <motion.span key={liked ? 'on' : 'off'} initial={liked ? { scale: .4 } : false} animate={{ scale: [null, 1.35, 1] }} transition={{ duration: .45, ease: [.2, .8, .2, 1] }} style={{ display: 'inline-grid' }}>
              <Heart on={liked} size={20} />
            </motion.span>
            <span>{n.likes + (liked ? 1 : 0)}</span>
          </button>
        </div>
        {n.type === '질문' && !n.mine && <Replies n={n} />}
        <div className="nm-actions">
          <a className="btn" href={href.transcribe(n.bookId, n.page)} onClick={e => { e.preventDefault(); e.stopPropagation(); onClose(); setTimeout(() => dispatchEvent(new CustomEvent('seojae:memo', { detail: n.page })), 380) }}>이 페이지 필사하기</a>
          <button className="btn" onClick={onClose} autoFocus>다시 붙이기 · Esc</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export function Composer({ page, at, onSave, onClose }: { page: number; at: { x: number; y: number; left: number; top: number }; onSave: (n: { type: NoteType; text: string; visibility: Visibility; endingSpoiler: boolean }) => void; onClose: () => void }) {
  const [type, setType] = useState<NoteType>('감상')
  const [text, setText] = useState('')
  const [vis, setVis] = useState<Visibility>('public')
  const [ending, setEnding] = useState(false)
  return (
    <motion.form className="composer" role="dialog" aria-label={`p.${page}에 쪽지 남기기`}
      style={{ left: Math.min(at.left, innerWidth - 340), top: Math.min(at.top, innerHeight - 430) }}
      initial={{ opacity: 0, y: 14, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: -1 }} exit={{ opacity: 0, y: 10 }} transition={SPRING_NOTE}
      onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') onClose() }}
      onSubmit={e => { e.preventDefault(); if (text.trim()) onSave({ type, text: text.trim(), visibility: vis, endingSpoiler: ending }) }}>
      <p className="mono">p.{page}에 붙이기</p>
      <div className="seg seg-sm" role="group" aria-label="종류">
        {(['감상', '질문', '밑줄'] as NoteType[]).map(t => <button type="button" key={t} aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}
      </div>
      <input className="composer-in" autoFocus maxLength={40} value={text} onChange={e => setText(e.target.value)} placeholder="한 줄 남기기 (40자)" style={{ background: NOTE_COLOR[type] }} />
      <div className="composer-row">
        <div className="seg seg-sm" role="group" aria-label="공개 범위">
          <button type="button" aria-pressed={vis === 'public'} onClick={() => setVis('public')}>공개</button>
          <button type="button" aria-pressed={vis === 'private'} onClick={() => setVis('private')}>나만 보기</button>
        </div>
        <label className="chk"><input type="checkbox" checked={ending} onChange={e => setEnding(e.target.checked)} /> 결말 포함</label>
      </div>
      <div className="composer-row">
        <span className="mono">{[...text].length}/40</span>
        <span style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn" onClick={onClose}>취소</button>
          <button className="btn btn-gold" disabled={!text.trim()}>붙이기</button>
        </span>
      </div>
    </motion.form>
  )
}

/** 하트: 비어 있다가 누르면 빨갛게 채워진다 */
/** 말풍선(답글) 아이콘 — 하트와 같은 외곽선 스타일 */
export function Bubble({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-9l-5 4v-4H4A1.5 1.5 0 0 1 2.5 16V7A1.5 1.5 0 0 1 4 5.5z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  )
}

export function Heart({ on, size = 18 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 20.5s-7.5-4.6-9.6-9.3C.9 7.8 3.2 4 6.9 4c2.1 0 3.6 1.1 5.1 2.9C13.5 5.1 15 4 17.1 4c3.7 0 6 3.8 4.5 7.2-2.1 4.7-9.6 9.3-9.6 9.3z"
        fill={on ? 'var(--accent)' : 'none'} stroke={on ? 'var(--accent)' : 'currentColor'} strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  )
}
