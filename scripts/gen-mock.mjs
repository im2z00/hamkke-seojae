// 목업 쪽지 생성기 → src/data/notes.json  (node scripts/gen-mock.mjs)
// 책 내용은 언급하지 않는 일반 감상만. 결말 쪽지는 자리만 표시.
import { writeFileSync } from 'node:fs'
let s = 20261204
const r = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
const pick = a => a[Math.floor(r() * a.length)]
const BOOKS = { gaho: [412, 60], mosun: [304, 48], siddhartha: [232, 40], seoneul: [320, 30], seneca: [264, 24],
  ppalgang: [256, 18], schopen: [280, 12], gongbu: [352, 10], hyanggi23: [192, 8], gajja: [336, 6], trend2027: [448, 5], hanguksa: [296, 5] }
const AUTHORS = ['솜솜', '밤하늘', '연필', '책벌레', '오후세시', '낱장', '고요', '책갈피', '먼지', '새벽두시', '모서리', '초록잉크', '귤껍질', '빗소리', '느린독자', '파란펜', '종이비행기', '한밤', '서랍', '여름잠']
const TEXT = {
  감상: ['여기서 한참 멈췄어요', '이 문장 세 번 읽음', '오늘 내 얘기 같다', '이 장은 천천히 읽기', '숨 멈춤', '창밖 보다가 다시 읽었어요', '밑줄 긋다 펜이 멈춤', '조용히 좋다', '이 페이지에 오래 있었어요', '읽다가 차가 식었다', '출근길에 여기까지', '이 대목에서 울컥', '책장 접어둠', '두고두고 꺼내 볼 페이지', '친구한테 사진 찍어 보냄', '여기부터 속도가 붙어요', '잠들기 전에 딱 여기까지', '이런 문장 쓰고 싶다'],
  질문: ['여기 복선 같은데?', '왜 떠났지?', '이 단어 무슨 뜻일까요', '다들 여기서 어떻게 읽으셨어요?', '이 장면 다시 나오나요?', '앞 장이랑 이어지는 거죠?', '여기서 화자가 바뀐 건가요?', '이 인물 처음 나왔을 때 기억나세요?'],
  밑줄: ['두 번 읽음', '노트에 옮겨 적음', '이 줄 필사함', '마음에 박힌 줄', '형광펜 대신 쪽지', '다이어리에 적어둠', '이 문장 외우고 싶다', '책 덮고도 생각남'],
}
const notes = []
for (const [id, [pages, n]] of Object.entries(BOOKS)) {
  const hot = Array.from({ length: Math.max(3, Math.round(n / 5)) }, (_, i) => {
    const p = Math.round(((i + 0.6) / Math.max(3, Math.round(n / 5))) * pages * 0.92)
    return p - (p % 2)
  })
  if (id === 'gaho') hot.splice(0, 3, 124, 212, 290)
  for (let i = 0; i < n; i++) {
    const page = i < 2 ? 2 + Math.floor(r() * 14) : pick(hot) + (r() < 0.5 ? 1 : 0) // 앞의 두 장은 첫머리에
    const ending = i >= 2 && (r() < 0.08 || (i === n - 1 && n > 10))
    const type = ending ? '감상' : pick(['감상', '감상', '감상', '질문', '밑줄'])
    notes.push({
      id: `${id}-${i}`, bookId: id, page: ending ? pages - 4 : page, type,
      text: ending ? '(결말 관련 감상)' : pick(TEXT[type]),
      author: pick(AUTHORS), visibility: 'public', endingSpoiler: ending, likes: Math.floor(r() * 40),
    })
  }
}
writeFileSync(new URL('../src/data/notes.json', import.meta.url), JSON.stringify(notes, null, 1))
console.log(notes.length, 'notes')
