import { forwardRef } from 'react'
import { TONES, spineD } from '../data/books'
import type { Book } from '../lib/types'
import '../styles/spine.css'

/** 책등: 실제 표지 대신 타이포그래피로 새로 디자인 (레퍼런스 3 — 3가지 스타일 안에서만 변주) */
export function SpineFace({ book, h }: { book: Book; h: number }) {
  const w = spineD(book, h)
  if (book.spineImg) return (
    <span className="face face-img" style={{ width: w, height: h }}>
      <img src={book.spineImg} alt="" draggable={false} />
    </span>
  )
  const t = TONES[book.tone]
  const len = [...book.title].length
  const avail = h - (book.spineStyle === 'label' ? 150 : 120)
  const fs = Math.max(11, Math.min(book.spineStyle === 'bold' ? w * .62 : w * .46, (avail / len) * (book.spineStyle === 'bold' ? 1.05 : .98)))
  return (
    <span className={`face st-${book.spineStyle}`} style={{ '--bg': t.bg, '--fg': t.fg, '--rule': t.rule, width: w, height: h } as React.CSSProperties}>
      {book.spineStyle === 'classic' && <>
        <span className="sf-rank">{book.rankLabel ? '✶' : book.rank}</span>
        <i className="sf-rule" />
        <span className="sf-title" style={{ fontSize: fs }}>{book.title}</span>
        <i className="sf-rule" />
        <span className="sf-author">{book.author}</span>
        <span className="sf-pub">{book.publisher}</span>
      </>}
      {book.spineStyle === 'bold' && <>
        <span className="sf-band"><span className="sf-rank">{book.rankLabel ? '✶' : book.rank}</span></span>
        <span className="sf-title" style={{ fontSize: fs }}>{book.title}</span>
        <span className="sf-pub">{book.publisher}</span>
      </>}
      {book.spineStyle === 'label' && <>
        <span className="sf-no">No.{book.rank}</span>
        <i className="sf-bars" />
        <span className="sf-label"><span className="sf-title" style={{ fontSize: Math.min(fs, w * .4) }}>{book.title}</span></span>
        <span className="sf-author">{book.author}</span>
        <i className="sf-bars" />
        <span className="sf-pub">{book.publisher}</span>
      </>}
    </span>
  )
}

/** 앞표지 (꺼내서 돌렸을 때 보이는 면) */
export const Cover = forwardRef<HTMLDivElement, { book: Book; className?: string; style?: React.CSSProperties }>(({ book, className = '', style }, ref) => {
  const t = TONES[book.tone]
  if (book.cover) return (
    <div ref={ref} className={`cover cover-img ${className}`} style={style}>
      <img src={book.cover} alt={`${book.title} 표지`} loading="lazy" draggable={false} />
    </div>
  )
  return (
    <div ref={ref} className={`cover cv-${book.spineStyle} ${className}`} style={{ '--bg': t.bg, '--fg': t.fg, '--rule': t.rule, ...style } as React.CSSProperties}>
      <span className="cv-top">{book.rankLabel ? `${book.rankLabel} 화제의 책` : `주간 종합 ${book.rank}위`}</span>
      <span className="cv-art" aria-hidden>{book.spineStyle === 'bold' && <b>{book.rankLabel ? '✶' : book.rank}</b>}</span>
      <span className="cv-title">{book.title}</span>
      <i className="cv-rule" />
      <span className="cv-author">{book.author}</span>
      <span className="cv-pub">{book.publisher}</span>
    </div>
  )
})
