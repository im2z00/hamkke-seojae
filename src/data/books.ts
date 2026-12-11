import type { Book, Reader } from '../lib/types'

/** 교보문고 주간 종합 베스트셀러 2026.11.27–12.03 (파이낸셜뉴스 보도 기준)
 *  쪽수는 목업 값. 책등 두께(36–72px)와 진도 계산에만 쓰인다. */
export const BOOKS: Book[] = [
  { id: 'gaho', rank: 1, title: '가호', author: '무라카미 하루키', publisher: '문학동네', pages: 412, spineStyle: 'classic', tone: 'burgundy', genre: '소설', height: 372 },
  { id: 'trend2027', rank: 2, title: '트렌드 코리아 2027', author: '김난도 외', publisher: '미래의창', pages: 448, spineStyle: 'label', tone: 'ivory', genre: '경제경영', height: 344 },
  { id: 'seneca', rank: 3, title: '세네카, 오늘을 빼앗기고 있는 당신에게', author: '세네카', publisher: '논픽션', pages: 264, spineStyle: 'bold', tone: 'olive', genre: '철학', height: 318 },
  { id: 'seoneul', rank: 4, title: '서늘한 대화', author: '정재승', publisher: '어크로스', pages: 320, spineStyle: 'classic', tone: 'navy', genre: '과학', height: 356 },
  { id: 'siddhartha', rank: 5, title: '싯다르타', author: '헤르만 헤세', publisher: '민음사', pages: 232, spineStyle: 'bold', tone: 'leather', genre: '소설', height: 304 },
  { id: 'hanguksa', rank: 6, title: '한국사 이상현상 연구원', author: '최인서', publisher: '다이브', pages: 296, spineStyle: 'label', tone: 'ink', genre: '역사', height: 336 },
  { id: 'mosun', rank: 7, title: '모순', author: '양귀자', publisher: '쓰다', pages: 304, spineStyle: 'classic', tone: 'ivory', genre: '소설', height: 328 },
  { id: 'hyanggi23', rank: 8, title: '향기로운 꽃은 늠름하게 핀다 23', author: '미카미 사카', publisher: '대원씨아이', pages: 192, spineStyle: 'bold', tone: 'navy', genre: '만화', height: 300 },
  { id: 'gongbu', rank: 9, title: '공부의 종말', author: '로랑 알렉상드르 외', publisher: '부키', pages: 352, spineStyle: 'label', tone: 'olive', genre: '인문', height: 362 },
  { id: 'gajja', rank: 10, title: '가짜 돈 진짜 부', author: '박종훈', publisher: '글로퍼스', pages: 336, spineStyle: 'classic', tone: 'leather', genre: '경제경영', height: 340 },
  { id: 'schopen', rank: 11, rankLabel: '11월 3주', title: '쇼펜하우어 인생수업', author: '쇼펜하우어', publisher: '하이스트', pages: 280, spineStyle: 'bold', tone: 'ink', genre: '철학', height: 324 },
  { id: 'ppalgang', rank: 12, rankLabel: '11월 3주', title: '빨강의 자서전', author: '앤 카슨', publisher: '한겨레출판', pages: 256, spineStyle: 'classic', tone: 'burgundy', genre: '시', height: 380 },
]

/* 표지 이미지 (사용자 제공 · 출처는 src/data/이미지_출처.csv — 알라딘·예스24 상품 이미지) */
const ASPECT: Record<string, { front: number; spine: number }> = {
  gaho: { front: .6925, spine: .1278 }, trend2027: { front: .6757, spine: .0933 }, seneca: { front: .6369, spine: .0756 },
  seoneul: { front: .6667, spine: .0944 }, siddhartha: { front: .5938, spine: .0544 }, hanguksa: { front: .6443, spine: .1267 },
  mosun: { front: .6635, spine: .0856 }, hyanggi23: { front: .6812, spine: .0689 }, gongbu: { front: .6906, spine: .0933 },
  gajja: { front: .6906, spine: .1144 }, schopen: { front: .6812, spine: .0767 }, ppalgang: { front: .657, spine: .0622 },
}
for (const b of BOOKS) {
  const a = ASPECT[b.id]
  if (a) Object.assign(b, { aspect: a, cover: `covers/${b.id}/front.jpg`, back: `covers/${b.id}/back.jpg`, spineImg: `covers/${b.id}/spine.jpg` })
}

export const bookById = (id: string) => BOOKS.find(b => b.id === id)
/** 높이 h일 때 앞표지 너비 · 책 두께(실제 표지 비율이 있으면 그 비율로) */
export const coverW = (b: Book, h: number) => Math.round(h * (b.aspect?.front ?? .66))
export const spineD = (b: Book, h: number) => b.aspect ? Math.max(14, Math.round(h * b.aspect.spine)) : Math.max(18, Math.round(spineWidth(b.pages) * h / 360))

/** 쪽수 → 책등 두께 36~72px */
export const spineWidth = (pages: number) => Math.round(36 + Math.min(1, Math.max(0, (pages - 190) / 260)) * 36)

/** 장르별 배경색 — 이번 주 서가 액자와 전체 서가 바탕에 쓰인다 (잡지 지면처럼 깊고 차분한 색) */
export const GENRE_COLOR: Record<string, { bg: string; en: string }> = {
  소설: { bg: '#6E2E2A', en: 'Fiction' },
  경제경영: { bg: '#A9782A', en: 'Business' },
  철학: { bg: '#525B3A', en: 'Philosophy' },
  과학: { bg: '#2B4766', en: 'Science' },
  인문: { bg: '#355C58', en: 'Humanities' },
  역사: { bg: '#8A4527', en: 'History' },
  만화: { bg: '#B8615C', en: 'Comics' },
  시: { bg: '#583C6B', en: 'Poetry' },
  에세이: { bg: '#6F7E5C', en: 'Essay' },
}
export const genreColor = (g: string) => GENRE_COLOR[g] ?? { bg: '#3A3936', en: 'Book' }

export const GENRES = ['소설', '에세이', '시', '인문', '철학', '자기계발', '경제경영', '역사', '과학', '만화', 'SF·판타지·미스터리']

/** 가상 독자 시뮬레이터 (실제 사용자 아님 — 화면에 '데모' 표시) */
export const READERS: Reader[] = [
  { name: '솜솜', color: '#E3C887', bookId: 'gaho' },
  { name: '밤하늘', color: '#CBD3BF', bookId: 'siddhartha' },
  { name: '연필', color: '#E3CBBE', bookId: 'mosun' },
  { name: '책벌레', color: '#D6CEDD', bookId: 'seoneul' },
  { name: '오후세시', color: '#E9D9A6', bookId: 'seneca' },
  { name: '낱장', color: '#A99F8C', bookId: 'trend2027' },
]

/** 말풍선 문구 풀 (bookId: 진도 비교용) */
export const BUBBLES: { text: string; bookId?: string }[] = [
  { text: '‘가호’ 읽어보신 분?' },
  { text: '에세이 추천해주실 분 🙏' },
  { text: 'p.290에서 숨 멈춤', bookId: 'gaho' },
  { text: '싯다르타 3장까지 왔어요' },
  { text: '오늘은 필사만 하다 가요' },
  { text: 'p.80까지 왔어요', bookId: 'siddhartha' },
  { text: '‘모순’ 두 번째 읽는 중' },
  { text: '인문 책 하나만 골라주세요' },
  { text: '마지막에 그렇게 될 줄은…', bookId: 'mosun' },
  { text: 'p.124 쪽지 공감 눌렀어요', bookId: 'gaho' },
]

export const TONES: Record<string, { bg: string; fg: string; rule: string }> = {
  ink: { bg: 'var(--sp-ink)', fg: '#E3C887', rule: 'rgba(227,200,135,.5)' },
  burgundy: { bg: 'var(--sp-burgundy)', fg: '#EFE6D2', rule: 'rgba(239,230,210,.35)' },
  olive: { bg: 'var(--sp-olive)', fg: '#E9D9A6', rule: 'rgba(233,217,166,.4)' },
  navy: { bg: 'var(--sp-navy)', fg: '#EDE6D6', rule: 'rgba(201,164,92,.55)' },
  leather: { bg: 'var(--sp-leather)', fg: '#F2D58A', rule: 'rgba(242,213,138,.45)' },
  ivory: { bg: 'var(--sp-ivory)', fg: '#2A211A', rule: 'rgba(42,33,26,.35)' },
}
