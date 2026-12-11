import { useEffect, useRef } from 'react'
import { animate } from 'framer-motion'
import { bookById, spineD } from '../data/books'
import { go, href, useUI } from '../lib/router'
import { Cover, SpineFace } from './Spine'
import '../styles/opening.css'

/** 책 펼침 화면과 같은 크기 계산 (공유 요소 전환의 도착점) */
export function spreadSize() {
  const vw = innerWidth, vh = innerHeight
  const single = vw < 640 // 양면은 태블릿·좁은 창에서도 유지, 휴대폰에서만 한 쪽
  const w = single ? Math.min(560, vw * .92, (vh - 430) / 1.5) : Math.min(1200, vw * .94 - (vw < 1024 ? 24 : 80), ((vh - (vw < 1024 ? 430 : 310)) / 1.5) * 2)
  const pageW = single ? w : w / 2
  return { w, pageW, pageH: pageW * 1.5, single }
}

/** 서가에서 책을 뽑아 → 가운데로 → 돌아 앞표지 → 표지가 열림 → 책 화면 */
export default function OpeningBook() {
  const opening = useUI(s => s.opening)
  const box = useRef<HTMLDivElement>(null)
  const lid = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!opening || !box.current || !lid.current) return
    const { rect, bookId } = opening
    const { pageW: W, pageH: H } = spreadSize()
    const cx = innerWidth / 2, cy = innerHeight / 2 + 6
    const from = { x: rect.left + rect.width / 2 - cx, y: rect.top + rect.height / 2 - cy, scale: rect.height / H, rotateY: 90 }
    const el = box.current
    let dead = false
    ;(async () => {
      await animate(el, { x: [from.x, from.x * .5, 0], y: [from.y, from.y - 60, 0], scale: [from.scale, from.scale * 1.2, 1], rotateY: [90, 70, 0] }, { duration: .7, ease: [.2, .8, .2, 1] })
      if (dead) return
      animate(el, { x: W / 2 }, { duration: 1.0, ease: [.2, .8, .2, 1] })
      await animate(lid.current!, { rotateY: -165 }, { duration: 1.0, ease: [.2, .8, .2, 1] })
      if (dead) return
      go(href.book(bookId))
      await animate(el, { opacity: 0 }, { duration: .45, delay: .15 })
      useUI.getState().setUI({ opening: null })
    })()
    return () => { dead = true }
  }, [opening])

  if (!opening) return null
  const b = bookById(opening.bookId)!
  const { pageW: W, pageH: H } = spreadSize()
  const D = spineD(b, H)
  return (
    <div className="ob-scrim" aria-hidden>
      <div className="ob-box" ref={box} style={{ transform: 'rotateY(90deg) scale(.4)', width: W, height: H, left: `calc(50% - ${W / 2}px)`, top: `calc(50% + 6px - ${H / 2}px)` }}>
        <div className="ob-pages paper" style={{ transform: `translateZ(${D / 2 - 2}px)` }} />
        <div className="ob-block" style={{ width: D, left: -D / 2, transform: 'rotateY(-90deg)' }}><SpineFace book={b} h={H} /></div>
        <div className="ob-lidwrap" style={{ transform: `translateZ(${D / 2}px)` }}>
          <div className="ob-lid" ref={lid}>
            <Cover book={b} className="ob-front" />
            <div className="ob-inside paper" />
          </div>
        </div>
      </div>
    </div>
  )
}
