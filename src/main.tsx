import React from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import './styles/global.css'
import App from './App'
import './styles/system.css' // 마지막: 공통 간격·컨트롤 규칙

/* 손글씨: 나눔손글씨 나무정원 (OFL-1.1, 네이버). 완성형 2,350자 + 영문으로 줄인 파일을 사이트에 함께 싣는다.
   없는 글자는 나눔펜 → 고운바탕으로 떨어진다. */
try {
  const f = new FontFace('Nanum Namu Jeongwon', 'url(fonts/namujeong-won.woff2) format("woff2")', { display: 'swap' })
  document.fonts.add(f); f.load().catch(() => { /* 파일을 못 받으면 대체 글꼴 */ })
} catch { /* FontFace 미지원 */ }

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {/* prefers-reduced-motion이면 framer 모션은 전부 페이드로 */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </React.StrictMode>,
)
