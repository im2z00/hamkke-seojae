import { useLayoutEffect, useRef, useState } from 'react'
import { animate, motion } from 'framer-motion'
import { GENRES } from '../data/books'
import { go, href, reduced } from '../lib/router'
import { useStore } from '../lib/store'
import { InkText, Nib } from '../components/InkText'
import '../styles/login.css'

// 홈(서재)과 같은 색: 보라·빨강·숲초록·남색·겨자·테라코타·세이지·먹·종이
const SPINE_TONES = ['#8C7AA8', '#CF6F63', '#557A66', '#56739A', '#CFA563', '#C4958E', '#9DAA8F', '#4A4846', '#E6E0D4']
const today = () => { const d = new Date(); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${'일월화수목금토'[d.getDay()]}요일` }

/** 방명록에 이름을 적는 로그인 (6-1) */
export default function Login() {
  const user = useStore(s => s.user)
  const [name, setName] = useState(user?.name ?? '')
  const [picked, setPicked] = useState<string[]>(user?.genres ?? [])
  const [nib, setNib] = useState({ x: 0, y: 0 })
  const caret = useRef<HTMLSpanElement>(null)
  const line = useRef<HTMLLabelElement>(null)
  const right = useRef<HTMLElement>(null)
  const book = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const c = caret.current?.getBoundingClientRect(), l = line.current?.getBoundingClientRect()
    if (c && l) setNib({ x: c.left - l.left, y: c.top - l.top })
  }, [name])

  // 1~3개. 4번째를 누르면 가장 먼저 고른 것이 제자리로.
  const toggle = (g: string) => { setWarn(''); setPicked(p => p.includes(g) ? p.filter(x => x !== g) : p.length >= 3 ? [...p.slice(1), g] : [...p, g]) }
  const ready = name.trim().length > 0 && picked.length > 0

  const [warn, setWarn] = useState('')
  const busy = useRef(false)
  const enter = async () => {
    if (!name.trim()) { setWarn('먼저 이름을 적어 주세요'); return }
    if (!picked.length) { setWarn('오른쪽에서 취향을 하나 이상 골라 주세요'); return }
    if (busy.current) return
    busy.current = true; setWarn('')
    if (!reduced()) {
      try {
        if (book.current) await animate(book.current, { y: -12, opacity: 0 }, { duration: .35 })
      } catch { /* 애니메이션이 실패해도 문은 연다 */ }
    }
    // 이름은 애니메이션이 끝난 뒤 저장 (먼저 저장하면 주소가 비어 있을 때 서재로 먼저 넘어가 버림)
    useStore.getState().setUser(name.trim(), picked)
    go(href.library)
  }

  return (
    <div className="login page-wrap">
      <header className="page-head login-head">
        <div>
          <p className="hello hello-sm">Guest Book</p>
          <p className="page-sub">함께 읽는 서재에 처음 오셨나요? 이름과 취향을 남기면 서가가 당신에게 맞춰 놓여요.</p>
        </div>
        <p className="mono page-meta">{today()}</p>
      </header>
      <motion.div ref={book} className="gb" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: .7, ease: [.2, .8, .2, 1] }}>
        <section className="gb-col gb-name">
          <p className="gb-step"><b>01</b> 이름</p>
          <h1 className="gb-h">오늘 서재에 들른<br />당신의 이름을 남겨 주세요</h1>
          <label className="g-line" ref={line}>
            <span className="sr">이름</span>
            <InkText text={name} ref={caret} className="g-ink" />
            {!name && <span className="g-ph">이름</span>}
            <input value={name} maxLength={12} autoFocus onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.nativeEvent.isComposing && enter()} aria-label="이름" />
            <Nib style={{ transform: `translate(${nib.x - 2}px, ${nib.y - 34}px) rotate(-35deg) scale(.8)` }} />
          </label>
          <div className="g-social">
            <span className="gb-cap">다른 방법으로 들어오기 · 준비 중</span>
            <div><button className="stamp" disabled>카카오</button><button className="stamp" disabled>Google</button><button className="stamp" disabled>Apple</button></div>
          </div>
        </section>
        <section className="gb-col gb-genre" ref={right}>
          <div className="gb-row">
            <p className="gb-step"><b>02</b> 취향</p>
            <p className="gb-count"><b>{picked.length}</b> / 3</p>
          </div>
          <h2 className="gb-h">손이 자주 가는 책의 결을<br />1~3개 골라 주세요</h2>
          <div className="g-shelf" role="group" aria-label="취향 장르 (1~3개)">
            {GENRES.map((g, i) => {
              const on = picked.includes(g)
              const tone = SPINE_TONES[i % SPINE_TONES.length]
              const light = tone === SPINE_TONES[SPINE_TONES.length - 1]
              return (
                <motion.button key={g} className={`g-spine${on ? ' on' : ''}${light ? ' light' : ''}`} data-order={on ? picked.indexOf(g) + 1 : undefined} aria-pressed={on} onClick={() => toggle(g)}
                  animate={{ y: on ? -18 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                  style={{ background: tone, ['--sh' as any]: `${70 + ((i * 37) % 5) * 7}%` }}>
                  <span>{g.includes('·') && g.length > 6 ? <>{g.slice(0, g.lastIndexOf('·'))}<br />{g.slice(g.lastIndexOf('·') + 1)}</> : g}</span>
                </motion.button>
              )
            })}
          </div>
          <p className="gb-cap g-note">취향은 서가의 첫 배치에만 쓰여요. 언제든 ‘책 찾기’에서 바꿀 수 있어요.</p>
        </section>
        <footer className="gb-foot">
          <p className="login-warn" role="status" aria-live="polite">{warn || (ready ? '준비됐어요. 서재로 들어가 볼까요?' : !name.trim() ? '이름을 적고, 취향 장르를 1~3개 골라 주세요' : '취향 장르를 1~3개 골라 주세요')}</p>
          <button className={`btn btn-gold btn-lg login-go${ready ? '' : ' wait'}`} onClick={enter}>서재 문 열기 <span aria-hidden>→</span></button>
        </footer>
      </motion.div>
    </div>
  )
}
