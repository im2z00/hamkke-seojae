import { motion, type MotionValue } from 'framer-motion'
import { TONES, coverW, spineD } from '../data/books'
import type { Book } from '../lib/types'
import { Cover, SpineFace } from './Spine'

/** 직육면체 책: 앞표지 · 책등 · 종이 단면 · 위아래. rotateY 0이면 앞표지, 90이면 책등이 정면. */
export function Book3D({ book, h, rotateY, rotateX, className = '', spineH, flags = 0 }: {
  book: Book; h: number; rotateY: MotionValue<number> | number; rotateX?: MotionValue<number> | number; className?: string; spineH?: number; flags?: number
}) {
  void spineH
  const W = coverW(book, h), D = spineD(book, h)
  const t = TONES[book.tone]
  const nF = Math.max(1, Math.min(flags, Math.floor((W - 8) / 16))), nS = Math.max(1, Math.min(flags, 3, Math.floor((D - 4) / 9)))
  return (
    <motion.div className={`b3d ${className}`} style={{ width: W, height: h, rotateY, rotateX: rotateX ?? 0, '--cw': W + 'px' } as any}>
      {/* 페이지 사이에 끼운 쪽지들: 책 한가운데(종이 사이)에 꽂혀 있어서 어느 쪽으로 돌아도 표지·책등보다 뒤에 깔린다.
          앞에서 보이는 면(표지와 나란한 면)과 옆에서 보이는 면(책등과 나란한 면) 두 장으로 그린다. */}
      {flags > 0 && <>
        <div className="b3d-flags" aria-hidden>
          {Array.from({ length: nF }, (_, i) => <i key={i} style={{ left: `${8 + (i + .5) * (84 / nF)}%`, height: 31 + ((i * 7 + book.rank) % 4) * 5, background: FLAG[(i + book.rank) % 5], transform: `translateX(-50%) rotate(${((i * 5 + book.rank) % 7) - 3}deg)` }} />)}
        </div>
        <div className="b3d-flags side" style={{ width: D, left: (W - D) / 2, right: 'auto', transform: 'rotateY(-90deg)' }} aria-hidden>
          {Array.from({ length: nS }, (_, i) => <i key={i} style={{ left: `${(i + .5) * (100 / nS)}%`, height: 31 + ((i * 7 + book.rank) % 4) * 5, background: FLAG[(i + book.rank) % 5], transform: `translateX(-50%) rotate(${((i * 5 + book.rank) % 7) - 3}deg)` }} />)}
        </div>
      </>}
      <div className="b3d-f" style={{ transform: `translateZ(${D / 2}px)` }}><Cover book={book} /></div>
      <div className="b3d-f b3d-back" style={{ transform: `rotateY(180deg) translateZ(${D / 2}px)`, background: t.bg }}>{book.back && <img src={book.back} alt="" draggable={false} />}</div>
      <div className="b3d-f b3d-spine" style={{ width: D, left: (W - D) / 2, transform: `rotateY(-90deg) translateZ(${W / 2}px)` }}>
        <SpineFace book={book} h={h} />
      </div>
      <div className="b3d-f b3d-edge" style={{ width: D, left: (W - D) / 2, transform: `rotateY(90deg) translateZ(${W / 2 - 3}px)`, height: h - 6, top: 3 }} />
      <div className="b3d-f b3d-top" style={{ height: D, top: (h - D) / 2, transform: `rotateX(90deg) translateZ(${h / 2 - 3}px)`, width: W - 4 }} />
      <div className="b3d-f b3d-top" style={{ height: D, top: (h - D) / 2, transform: `rotateX(-90deg) translateZ(${h / 2 - 3}px)`, width: W - 4 }} />
    </motion.div>
  )
}

const FLAG = ['#F4C84A', '#F2876B', '#6FC3A0', '#9C86DA', '#6AA6E8']

/** 책마다 다른 '그림 같은' 배경: 색 덩어리를 난류로 번지게 해서 유화처럼 (실제 그림 미사용) */
const PALETTES: Record<string, string[]> = {
  burgundy: ['#E9DCCB', '#C7A58A', '#8E5A48', '#5E3A33', '#7F8C7E', '#2F2420'],
  olive: ['#E5E1CC', '#B9BC95', '#7D8B62', '#4E5838', '#A3A58A', '#262A1D'],
  navy: ['#DCE0E2', '#A7B6C4', '#5F7894', '#2E3B52', '#8C9A8F', '#161C27'],
  leather: ['#EEE2CB', '#D8B27A', '#A8794C', '#6B4C33', '#9A8D6B', '#2C2118'],
  ink: ['#DAD7CE', '#A6A196', '#6E6A60', '#3E3B35', '#8B8473', '#161412'],
  ivory: ['#F3EEE2', '#E2D3B2', '#C3B08A', '#9E9A86', '#B9C2B4', '#5D584C'],
}
export function Painting({ book, seed }: { book: Book; seed: number }) {
  const p = PALETTES[book.tone]
  const id = `paint-${book.id}`
  // 결정적 난수: 같은 책은 늘 같은 그림
  let a = seed * 2654435761 >>> 0
  const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const blobs = Array.from({ length: 18 }, () => {
    const y = rnd()
    const col = y < .28 ? p[0] : y < .45 ? p[1] : y < .72 ? p[2 + Math.floor(rnd() * 3)] : (rnd() < .5 ? p[3] : p[5])
    return { cx: rnd() * 1200, cy: y * 700, rx: 140 + rnd() * 320, ry: 40 + rnd() * 110, col, o: .6 + rnd() * .4 }
  })
  return (
    <svg className="painting" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        {/* 덩어리를 흐리고 → 큰 난류로 밀고 → 가로 붓결로 한 번 더 민다 */}
        <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="b" />
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.014" numOctaves="4" seed={seed} result="t" />
          <feDisplacementMap in="b" in2="t" scale="180" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="0.03 0.25" numOctaves="3" seed={seed + 5} result="t2" />
          <feDisplacementMap in="d" in2="t2" scale="30" xChannelSelector="R" yChannelSelector="B" />
        </filter>
        <filter id={id + 'b'}><feTurbulence type="fractalNoise" baseFrequency=".02 .5" numOctaves="2" seed={seed + 2} /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .18 0" /></filter>
        <linearGradient id={id + 'g'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p[0]} /><stop offset=".5" stopColor={p[1]} /><stop offset="1" stopColor={p[5]} /></linearGradient>
      </defs>
      <g filter={`url(#${id})`}>
        <rect x="-100" y="-100" width="1400" height="900" fill={`url(#${id}g)`} />
        {blobs.map((b, i) => <ellipse key={i} cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry} fill={b.col} opacity={b.o} />)}
      </g>
      <rect width="1200" height="700" filter={`url(#${id}b)`} style={{ mixBlendMode: 'multiply' }} />
    </svg>
  )
}
