import { useStore } from '../lib/store'
import { toast } from 'sonner'

/** 스포일러 보지 않기(읽은 만큼만 열림) / 보기(모자이크 없이 전부) 토글 */
export function SpoilerToggle({ bare = false }: { bare?: boolean }) {
  const mode = useStore(s => s.user?.spoilerMode ?? 'reveal-later')
  const show = mode === 'show'
  const set = (v: boolean) => {
    if (v === show) return
    useStore.getState().setSpoilerMode(v ? 'show' : 'reveal-later')
    toast(v ? '스포일러를 모두 보여 줘요' : '읽은 만큼만 쪽지가 열려요')
  }
  return (
    <div className="seg spoil-toggle" role="group" aria-label="스포일러">
      {!bare && <span className="seg-lab">스포일러</span>}
      <button aria-pressed={!show} onClick={() => set(false)}>보지 않기</button>
      <button aria-pressed={show} onClick={() => set(true)}>보기</button>
    </div>
  )
}
