import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { animate, motion } from 'framer-motion'
import { toast } from 'sonner'
import { go, href, reduced } from '../lib/router'
import { useStore } from '../lib/store'
import type { Book, Visibility } from '../lib/types'
import { InkText, Nib, scratch } from '../components/InkText'
import '../styles/transcribe.css'

const LIMIT = 150 // 원문 인용 최대 150자 (저작권 배려)

/** 펼친 책 위로 올라오는 필사 메모지 (따로 화면을 바꾸지 않는다) */
export default function MemoSheet({ book, page, offsetX, onClose }: { book: Book; page: number; offsetX: number; onClose: () => void }) {
  const sound = useStore(s => s.sound)
  const [text, setText] = useState('')
  const [vis, setVis] = useState<Visibility>('public')
  const [nib, setNib] = useState({ x: 40, y: 60 })
  const [busy, setBusy] = useState(false)
  const memo = useRef<HTMLDivElement>(null)
  const caret = useRef<HTMLSpanElement>(null)
  const ta = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    addEventListener('keydown', on, true); return () => removeEventListener('keydown', on, true)
  }, [onClose])
  useEffect(() => { const t = setTimeout(() => ta.current?.focus({ preventScroll: true }), 380); return () => clearTimeout(t) }, [])

  // 펜촉이 캐럿을 따라다닌다
  useLayoutEffect(() => {
    const c = caret.current, m = memo.current
    if (!c || !m) return
    const a = c.getBoundingClientRect(), b = m.getBoundingClientRect()
    setNib({ x: a.left - b.left, y: a.top - b.top })
  }, [text])

  const len = [...text].length

  const save = async () => {
    if (!text.trim() || busy) return
    setBusy(true)
    const el = memo.current!
    const target = document.querySelector(innerWidth >= 1024 ? '[data-tab=me]' : '[data-tab=me-m]')?.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    if (!reduced() && target) {
      const dx = target.left + target.width / 2 - (r.left + r.width / 2), dy = target.top + target.height / 2 - (r.top + r.height / 2)
      await animate(el, { scaleY: .52, scaleX: .62, rotate: -3 }, { duration: .28, ease: [.65, 0, .35, 1] })     // 카드로 접힘
      await animate(el, { x: [0, dx * .35, dx], y: [0, dy - 220, dy], scale: [1, .7, .08], rotate: [-3, 8, 18], opacity: [1, 1, .2] }, { duration: .7, ease: [.2, .8, .2, 1] }) // '내 서재'로 날아감
    }
    useStore.getState().addTranscription({ bookId: book.id, page, text: text.trim(), visibility: vis })
    toast('필사 카드로 남겼어요', { action: { label: '내 서재 보기', onClick: () => go(href.me) } })
    setText('')
    if (!reduced()) { animate(el, { x: 0, y: 40, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, opacity: 0 }, { duration: 0 }); await animate(el, { y: 0, opacity: 1 }, { duration: .42, ease: [.2, .8, .2, 1] }) }
    setBusy(false); ta.current?.focus()
  }

  return (
    <motion.div className="memo-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <div className="memo-pos" style={{ left: `calc(50% + ${offsetX}px)` }} onClick={e => e.stopPropagation()}>
        <motion.div ref={memo} className="memo paper" role="dialog" aria-label={`p.${page} 필사`} onClick={() => ta.current?.focus()}
          initial={{ y: 60, opacity: 0, rotate: 2 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: 60, opacity: 0 }} transition={{ duration: .42, ease: [.2, .8, .2, 1] }}>
          <span className="memo-label mono">on… 『{book.title}』 p.{page}</span>
          <div className="memo-write">
            {!text && <span className="memo-ph">마음에 남은 문장을 옮겨 적어 보세요</span>}
            <InkText text={text} ref={caret} className="memo-ink" />
          </div>
          <Nib style={{ transform: `translate(${nib.x - 4}px, ${nib.y - 38}px) rotate(-35deg)` }} />
          <textarea ref={ta} className="memo-ta" value={text} aria-label="필사 입력 (최대 150자)" spellCheck={false}
            onChange={e => { const v = [...e.target.value].slice(0, LIMIT).join(''); if (sound && v.length > text.length) scratch(); setText(v) }}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save() }} />
          <span className={`memo-count mono${len >= LIMIT ? ' full' : ''}`}>{LIMIT - len}자 남음</span>
        </motion.div>
        <div className="memo-bar">
          <div className="seg" role="group" aria-label="공개 범위">
            <button aria-pressed={vis === 'public'} onClick={() => setVis('public')}>공개</button>
            <button aria-pressed={vis === 'private'} onClick={() => setVis('private')}>나만 보기</button>
          </div>
          <label className="tr-sound mono">사각사각
            <button className="switch" role="switch" aria-checked={sound} aria-label="필사 소리" onClick={() => useStore.getState().set({ sound: !sound })} />
          </label>
          <span className="memo-acts">
            <button className="btn" onClick={onClose}>닫기 · Esc</button>
            <button className="btn btn-gold" onClick={save} disabled={!text.trim() || busy}>필사 카드로 남기기</button>
          </span>
        </div>
      </div>
    </motion.div>
  )
}
