/** 함께 읽는 서재 로고: 펼친 책 두 쪽이 가운데에서 만나고, 그 사이로 빨간 책갈피 끈이 내려온다 — "같은 페이지" */
export default function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M16 9.2C13.2 7 9.2 6.4 4.5 7.2v15.6c4.7-.8 8.7-.2 11.5 2" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M16 9.2c2.8-2.2 6.8-2.8 11.5-2v15.6c-4.7-.8-8.7-.2-11.5 2" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M16 9.2v15.6" stroke="currentColor" strokeWidth="1.2" />
      <path d="M17.6 8.3v11.4l1.9-1.6 1.9 1.6V7.5" fill="var(--accent, #C42F24)" />
    </svg>
  )
}
