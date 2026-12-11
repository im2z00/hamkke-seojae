import { forwardRef } from 'react'
import '../styles/ink.css'

/** 잉크 필사 효과 (6-6): 글자마다 마스크가 왼→오로 걷히고(120ms, ease-ink) blur 1.5→0, opacity .4→1.
 *  갓 쓴 글자는 #ink-bleed(feTurbulence .9 + feDisplacementMap 1.5)로 600ms 번졌다가 마른다. */
export const InkText = forwardRef<HTMLSpanElement, { text: string; className?: string }>(({ text, className = '' }, caretRef) => (
  <span className={`ink ${className}`}>
    {[...text].map((ch, i) =>
      ch === '\n' ? <br key={i} /> :
      ch === ' ' ? ' ' :
      <span key={i} className="ink-ch"><span className="ink-wet">{ch}</span></span>)}
    <span ref={caretRef} className="ink-caret" aria-hidden />
  </span>
))

/** 펜촉 (-35° 고정) */
export const Nib = ({ style }: { style?: React.CSSProperties }) => (
  <svg className="nib" style={style} width="26" height="44" viewBox="0 0 26 44" aria-hidden>
    <path d="M13 43 L4 22 Q4 10 13 2 Q22 10 22 22 Z" fill="#C9A45C" stroke="#8E6F35" strokeWidth="1" />
    <path d="M13 43 L13 20" stroke="#2A211A" strokeWidth="1" />
    <circle cx="13" cy="19" r="2.2" fill="#2A211A" />
    <path d="M7 12 Q13 7 19 12" fill="none" stroke="#E3C887" strokeWidth="1" opacity=".7" />
  </svg>
)

/** 사각사각 (기본 꺼짐, 볼륨 0.15) */
let ctx: AudioContext | null = null
export function scratch() {
  try {
    ctx ??= new AudioContext()
    const len = Math.floor(ctx.sampleRate * .045), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain()
    bp.type = 'bandpass'; bp.frequency.value = 2600 + Math.random() * 1400; bp.Q.value = 1.2
    g.gain.value = .15
    src.buffer = buf; src.connect(bp).connect(g).connect(ctx.destination); src.start()
  } catch { /* 오디오 막힘: 조용히 무시 */ }
}
