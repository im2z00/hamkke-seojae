import { Command } from 'cmdk'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { BOOKS } from '../data/books'
import { go, href, useUI } from '../lib/router'
import { useStore } from '../lib/store'
import '../styles/palette.css'

/** ⌘K · / — 책 검색, 이동, 스포일러 설정 (shadcn Command = cmdk) */
export default function CommandPalette() {
  const open = useUI(s => s.palette)
  const setUI = useUI(s => s.setUI)
  const mode = useStore(s => s.user?.spoilerMode ?? 'reveal-later')
  const demo = useStore(s => s.demoReaders)
  const st = useStore.getState
  const close = () => setUI({ palette: false })
  const run = (fn: () => void) => () => { close(); fn() }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="pal-scrim" onMouseDown={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div onMouseDown={e => e.stopPropagation()} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }} transition={{ duration: .24, ease: [.2, .8, .2, 1] }}>
            <Command className="pal" label="명령 팔레트" onKeyDown={e => e.key === 'Escape' && close()}>
              <Command.Input autoFocus placeholder="책 제목이나 저자로 찾기" />
              <Command.List data-lenis-prevent>
                <Command.Empty>찾는 책이 서가에 없어요.</Command.Empty>
                <Command.Group heading="책 펼치기">
                  {BOOKS.map(b => (
                    <Command.Item key={b.id} value={`${b.title} ${b.author} ${b.publisher}`} onSelect={run(() => { st().setLast(b.id); go(href.book(b.id)) })}>
                      <span className="pal-rank">{b.rankLabel ?? b.rank}</span>
                      <span>{b.title}</span><span className="pal-meta">{b.author}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
                <Command.Group heading="이동">
                  <Command.Item onSelect={run(() => go(href.library))}>서재로</Command.Item>
                  <Command.Item onSelect={run(() => go(href.me))}>내 필사 카드</Command.Item>
                  <Command.Item onSelect={run(() => go(href.onboarding))}>온보딩 다시 보기</Command.Item>
                  <Command.Item onSelect={run(() => go(href.login))}>방명록(이름·취향 바꾸기)</Command.Item>
                </Command.Group>
                <Command.Group heading="설정">
                  <Command.Item onSelect={run(() => { const m = mode === 'show' ? 'reveal-later' : 'show'; st().setSpoilerMode(m); toast(m === 'show' ? '스포일러를 모두 보여 줘요' : '읽은 만큼만 쪽지가 열려요') })}>
                    스포일러: {mode === 'show' ? '보기 → 보지 않기로' : '보지 않기 → 보기로'}
                  </Command.Item>
                  <Command.Item onSelect={run(() => st().set({ demoReaders: !demo }))}>가상 독자 {demo ? '끄기' : '켜기'}</Command.Item>
                </Command.Group>
              </Command.List>
              <div className="pal-foot mono">↵ 선택 · esc 닫기</div>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
