import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useStore } from '../lib/store'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { BOOKS } from '../data/books'
import { go, href } from '../lib/router'
import { lenis } from '../App'
import { SpineFace } from '../components/Spine'
import { Nib } from '../components/InkText'
import '../styles/onboarding.css'

/** 온보딩 (6-2): 장면 6개 · 700vh · 자동 재생 20초. 글은 장면마다 6어절 이하. */
const COPY = [
  ['혼자 읽던 책을,', 'alone, at first'],
  ['같은 페이지에서', 'on the same page'],
  ['마음에 남은 문장을 새기고,', 'ink what stays'],
  ['읽은 만큼만 열린다', 'only as far as you’ve read'],
  ['낯선 독자들과', 'strangers, nearby'],
  ['함께 읽는 서재', 'a library, together'],
]
const NOTES = [
  { t: '여기서 멈춤', x: 8, y: 12, c: 'var(--note-yellow)', side: 0 }, { t: '두 번 읽음', x: 58, y: 8, c: 'var(--note-sage)', side: 0 },
  { t: '왜 떠났지?', x: 30, y: 58, c: 'var(--note-lilac)', side: 0 }, { t: '숨 멈춤', x: 10, y: 14, c: 'var(--note-rose)', side: 1 },
  { t: '오늘 내 얘기', x: 54, y: 30, c: 'var(--note-yellow)', side: 1 }, { t: '이 줄 필사함', x: 14, y: 56, c: 'var(--note-sage)', side: 1 },
  { t: '천천히 읽기', x: 56, y: 70, c: 'var(--note-lilac)', side: 1 },
]
const CURSORS = [
  { n: '솜솜', c: '#E3C887', b: '‘가호’ 읽어보신 분?', path: [[12, 70], [26, 34], [38, 40]] },
  { n: '밤하늘', c: '#CBD3BF', b: '에세이 추천해주실 분 🙏', path: [[88, 20], [70, 26], [74, 52]] },
  { n: '연필', c: '#E3CBBE', b: 'p.290에서 숨이 멎었어요', path: [[80, 86], [62, 72], [58, 64]] },
  { n: '책벌레', c: '#D6CEDD', b: 'p.80까지 왔어요', path: [[4, 20], [18, 22], [22, 30]] },
  { n: '오후세시', c: '#E9D9A6', b: '오늘은 필사만 하다 가요', path: [[50, 96], [46, 80], [40, 76]] },
]

export default function Onboarding() {
  const hasUser = useStore(s => !!s.user)
  const root = useRef<HTMLDivElement>(null)
  const [auto, setAuto] = useState(false)

  useEffect(() => {
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root)
      gsap.set(q('.pos-5, .ob-cta'), { xPercent: -50 })
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: .6 } })
      gsap.set(q('.oc-0'), { autoAlpha: 1 })
      const copy = (i: number) => {
        if (i > 0) tl.fromTo(q(`.oc-${i}`), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .25, ease: 'power2.out' }, i + .02)
        // 책 위 문구는 위로, 책 아래 문구(2·3)는 아래로 사라진다
        if (i < 5) tl.to(q(`.oc-${i}`), { autoAlpha: 0, y: i === 2 || i === 3 ? 30 : -30, duration: .2 }, i + .8)
      }
      COPY.forEach((_, i) => copy(i))
      // 1. 독서등 → 닫힌 책(표지: 함께 읽는 서재) → 표지가 열리며 사라지고 → 속지가 부채꼴로
      tl.fromTo(q('.ob-lamp'), { opacity: .5 }, { opacity: 1, duration: .3, ease: 'power1.in' }, 0)
        .fromTo(q('.ob-book'), { y: 0, rotate: -2 }, { y: 0, rotate: 0, duration: .3, ease: 'power2.out' }, .08)
        .fromTo(q('.ob-page'), { autoAlpha: 0 }, { autoAlpha: 1, duration: .05 }, .36)
        // 표지는 처음 화면에서만: 열리기 시작해 옆으로 서는 순간(-90°) 사라져서, 펼친 뒤에는 속지만 보인다
        .to(q('.ob-cover'), { rotateY: -90, duration: .2, ease: 'power2.in' }, .35)
        .to(q('.ob-cover'), { autoAlpha: 0, duration: .01 }, .55)
        .to(q('.ob-fan'), { rotateY: (i: number) => -150 - i * 7, duration: .3, stagger: .05, ease: 'power2.inOut' }, .55)
        .to(q('.ob-fan'), { autoAlpha: 0, duration: .05 }, .98)
      // 2. 쪽지 7장이 날아와 붙는다 (90ms 간격, ±6°, 1.06→1 바운스)
      tl.fromTo(q('.ob-note'), {
        x: (i: number) => (i % 2 ? 1 : -1) * (500 + i * 60), y: (i: number) => -300 + i * 90, rotate: (i: number) => (i % 2 ? 40 : -40), scale: 1.06, autoAlpha: 0,
      }, { x: 0, y: 0, rotate: (i: number) => (i % 2 ? 6 : -6) * (.5 + (i % 3) / 3), scale: 1, autoAlpha: 1, duration: .32, stagger: .09, ease: 'back.out(2.2)' }, 1.05)
      // 3. 만년필이 한 줄을 쓴다 → 잉크가 번졌다 마른다
      tl.fromTo(q('.ob-ink'), { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0% -20% 0)', duration: .55, ease: 'none' }, 2.1)
        .fromTo(q('.ob-pen'), { xPercent: 0, autoAlpha: 0 }, { autoAlpha: 1, duration: .05 }, 2.05)
        .fromTo(q('.ob-pen'), { left: '0%' }, { left: '100%', duration: .55, ease: 'none' }, 2.1)
        .to(q('.ob-pen'), { autoAlpha: 0, duration: .08 }, 2.68)
        .fromTo(q('.ob-ink'), { color: '#1C1713', filter: 'blur(.6px)' }, { color: '#2A211A', filter: 'blur(0px)', duration: .3 }, 2.6)
      // 4. 오른쪽 쪽지 3장이 가려지고 → 진도가 p.120 → 212 → 260 → 끝까지 가며 한 장씩 모두 열린다
      const prog = { p: 120 }
      const setP = () => { const el = root.current?.querySelector('.ob-pnum'); if (el) el.textContent = prog.p >= 412 ? '완독' : `p.${Math.round(prog.p)}` }
      tl.to(q('.ob-note.lockable .on-body'), { filter: 'blur(10px)', duration: .2 }, 3.05)
        .to(q('.ob-note.lockable .ob-lock'), { autoAlpha: 1, duration: .2 }, 3.05)
        .fromTo(q('.ob-slider'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .15 }, 3.1)
        .to(q('.ob-thumb'), { left: '100%', duration: .6, ease: 'none' }, 3.25)
        .to(q('.ob-fill'), { width: '100%', duration: .6, ease: 'none' }, 3.25)
        .to(prog, { p: 412, duration: .6, ease: 'none', onUpdate: setP }, 3.25)
      ;['.o1', '.o2', '.o3'].forEach((c, k) => {
        const at = 3.25 + [.2, .3, .58][k]
        tl.to(q(`.ob-note${c} .on-body`), { filter: 'blur(0px)', duration: .1 }, at)
          .to(q(`.ob-note${c} .ob-lock`), { autoAlpha: 0, duration: .1 }, at)
          .fromTo(q(`.ob-note${c}`), { scale: 1 }, { scale: 1.08, duration: .05, yoyo: true, repeat: 1 }, at)
      })
      tl.to(q('.ob-slider'), { autoAlpha: 0, duration: .1 }, 3.95)
      // 5. 이름표 커서 5개 + 말풍선, 스포일러 하나는 가려진다
      CURSORS.forEach((c, i) => {
        const sel = q(`.ob-cur-${i}`)
        tl.fromTo(sel, { left: c.path[0][0] + '%', top: c.path[0][1] + '%', autoAlpha: 0 }, { autoAlpha: 1, duration: .08 }, 4.02 + i * .04)
          .to(sel, { keyframes: c.path.slice(1).map(([x, y]) => ({ left: x + '%', top: y + '%' })), duration: .6, ease: 'sine.inOut' }, 4.05 + i * .04)
          .fromTo(q(`.ob-cur-${i} .ob-bub`), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: .1 }, 4.3 + i * .07)
      })

      // 6. 모든 것이 책장 쪽으로 빨려 들어가고 → 책등이 차례로 꽂힌다
      tl.to(q('.ob-book, .ob-cur'), { scale: .12, y: '38vh', autoAlpha: 0, duration: .35, ease: 'power3.in', stagger: .02 }, 5.0)
        .to(q('.ob-lamp'), { opacity: .5, duration: .3 }, 5.0)
        .fromTo(q('.ob-shelf'), { autoAlpha: 0 }, { autoAlpha: 1, duration: .05 }, 5.28)
        .fromTo(q('.ob-spine'), { yPercent: 120 }, { yPercent: 0, duration: .25, stagger: .03, ease: 'back.out(1.4)' }, 5.3)
        .fromTo(q('.ob-cta'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .15 }, 5.75)
        .to({}, { duration: .1 }, 5.9)
    }, root)
    return () => ctx.revert()
  }, [])

  // 자동 재생: 전체 약 20초
  useEffect(() => {
    if (!auto) return
    const start = scrollY, end = (root.current?.offsetHeight ?? 0) - innerHeight, t0 = performance.now()
    let raf = 0
    const stop = () => setAuto(false)
    const loop = (t: number) => {
      const k = Math.min(1, (t - t0) / 20000), y = start + (end - start) * k
      lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y)
      if (k < 1) raf = requestAnimationFrame(loop); else stop()
    }
    raf = requestAnimationFrame(loop)
    addEventListener('wheel', stop, { once: true }); addEventListener('touchstart', stop, { once: true })
    return () => { cancelAnimationFrame(raf); removeEventListener('wheel', stop); removeEventListener('touchstart', stop) }
  }, [auto])
  useEffect(() => () => ScrollTrigger.refresh(), [])

  return (
    <div className="ob" ref={root}>
      <div className="ob-pin">
        <div className="ob-lamp" aria-hidden />
        <div className="ob-book" aria-hidden>
          <div className="ob-page left paper">
            <div className="ob-lines">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ width: `${68 + ((i * 37) % 30)}%` }} />)}</div>
            <div className="ob-write"><span className="ob-ink">끝이라 생각한 자리에서</span><span className="ob-pen"><Nib style={{ position: 'static', transform: 'rotate(-35deg)' }} /></span></div>
          </div>
          <div className="ob-page right paper">
            <div className="ob-lines">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ width: `${72 + ((i * 53) % 26)}%` }} />)}</div>
          </div>
          {[0, 1, 2].map(i => <div key={i} className="ob-fan paper" style={{ zIndex: 3 - i }} />)}
          <div className="ob-cover"><div className="ob-cv-front"><span>함께 읽는 서재</span><i /></div><div className="ob-cv-in paper" /></div>
          {NOTES.map((n, i) => (
            <span key={i} className={`ob-note${n.side && i >= 4 ? ' lockable' : ''}${i === 5 ? ' o1' : i === 4 ? ' o2' : i === 6 ? ' o3' : ''}`} style={{ left: `${n.side * 50 + n.x / 2}%`, top: `${n.y}%`, background: n.c }}>
              <span className="on-body">{n.t}</span>
              <span className="ob-lock">{i === 5 ? 'p.212' : i === 4 ? 'p.260' : '결말 포함'} · 가려짐</span>
            </span>
          ))}
          <div className="ob-slider"><span className="mono">내 진도</span><div className="ob-track"><i className="ob-fill" /><i className="ob-thumb" /></div><span className="ob-pnum mono">p.120</span></div>
        </div>

        {CURSORS.map((c, i) => (
          <div key={c.n} className={`ob-cur ob-cur-${i}`} style={{ '--c': c.c } as React.CSSProperties} aria-hidden>
            <svg width="16" height="18" viewBox="0 0 16 18"><path d="M1 1l13 7-6 1.6L5 16z" fill={c.c} stroke="#16120E" strokeWidth="1.2" /></svg>
            <span className="cur-tag">{c.n}</span>
            <span className="ob-bub"><span className="real">{c.b}</span></span>
          </div>
        ))}

        <div className="ob-shelf" aria-hidden>
          {BOOKS.map(b => <div key={b.id} className="ob-spine"><SpineFace book={b} h={Math.round(b.height * .62)} /></div>)}
          <i className="ob-plank" />
        </div>

        <div className="ob-copy" aria-live="polite">
          {COPY.map(([ko, en], i) => (
            <p key={i} className={`oc oc-${i} pos-${i}`}><span className="oc-ko">{ko}</span><span className="oc-en">{en}</span></p>
          ))}
        </div>
        <button className="btn btn-gold ob-cta" onClick={() => go(useStore.getState().user ? href.library : href.login)}>{hasUser ? '서재로 들어가기' : '방명록 남기고 들어가기'}</button>
        <p className="ob-hint mono">스크롤해서 넘기기</p>
      </div>
      <div className="ob-controls">
        <button className="btn" onClick={() => setAuto(a => !a)} aria-pressed={auto}>{auto ? '자동 재생 멈춤' : '자동 재생 · 20초'}</button>
        <button className="btn" onClick={() => go(useStore.getState().user ? href.library : href.login)}>건너뛰기</button>
      </div>
    </div>
  )
}
