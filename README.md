# 함께 읽는 서재 — 웹사이트

책을 사랑하는 사람들이 독서 취미를 나누는 온라인 서재. `01_웹사이트_생성_프롬프트.md`의 6개 화면을 모두 구현했다.

## 실행

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # dist/ (일반 정적 빌드)
npm run build:single   # dist/index.html 한 파일 (아티팩트·메일 첨부용)
node scripts/gen-mock.mjs   # 목업 쪽지 JSON 다시 만들기
```

## 화면과 주소

| 화면 | 주소 | 비고 |
|---|---|---|
| 로그인 (방명록) | `#login` | 이름 잉크 효과, 장르 책등 1~3개 (FIFO) |
| 온보딩 | `#onboarding` | 700vh, 장면 6개, 자동 재생 28초, 건너뛰기 |
| 서재 | `#library` | 책등 서가 → 원근 스택 → 큰 문구 |
| 책 펼침 | `#book-{id}-p{쪽}` | 쪽지 떼기, 스포일러 가림, 진도 |
| 필사 | `#transcribe-{id}-p{쪽}` | 잉크 필사, 카드로 날아감 |
| 마이페이지 | `#me` | 떠다니는 필사 카드 |

아티팩트 뷰어는 `#이름` 형식의 해시만 넘기기 때문에 `/book/[id]?page=` 경로를 하이픈으로 펴서 썼다. Next.js로 옮길 때는 `src/lib/router.ts`의 `href`만 바꾸면 된다.

## 조작
- 오른쪽 가장자리에 커서를 대면 책갈피 탭이 나온다. 모바일에서는 하단 리본으로 바뀐다.
- `⌘K` 또는 `/`: 명령 팔레트(책 검색, 이동, 스포일러 설정, 가상 독자 끄기)
- `C` 또는 `Enter`: 내 커서 위에 한마디
- 책 화면: `←/→` 넘기기, 모서리 드래그, `N` 또는 페이지 길게 누르기/더블클릭으로 쪽지 쓰기, `Esc` 책 덮기, 모바일은 아래로 스와이프

## 폴더 구조
```
index.html                 폰트 · 잉크 번짐 SVG 필터(#ink-bleed)
scripts/gen-mock.mjs       목업 쪽지 생성기
src/
  App.tsx                  해시 라우터, Lenis, 공통 레이어
  styles/tokens.css        디자인 토큰 (4장)
  styles/*.css             화면별 스타일
  data/books.ts            교보문고 주간 종합 12권, 가상 독자 6명, 말풍선 풀
  data/notes.json          목업 쪽지 126개 (가호·싯다르타·모순·서늘한 대화·세네카 14~26개씩)
  lib/types.ts             User · Book · Progress · Note · Transcription
  lib/store.ts             Zustand + localStorage (막혀 있으면 메모리로 대체)
  lib/repository.ts        NoteRepository · 스포일러 판정 · 채팅 검열
  lib/router.ts            해시 라우트 · UI 상태
  components/              IndexTabs, CommandPalette, Presence(커서 시뮬레이터), OpeningBook(책 꺼내기),
                           Spine(책등·표지), Notes(쪽지·모달·작성), InkText(잉크·펜촉·사각사각)
  routes/                  Login, Onboarding, Library, Book, Transcribe, Me
```

## 프롬프트와 달라진 점

### 스택
| 프롬프트 권장 | 이번 구현 | 이유 |
|---|---|---|
| Next.js 14 App Router | Vite + React 18 + TS, 해시 라우터 | 한 파일로 빌드해서 링크 하나로 바로 볼 수 있게 하려고. 컴포넌트·상태·데이터 계층은 그대로 Next.js로 옮길 수 있다. |
| Tailwind | CSS 변수 + 화면별 CSS | 토큰을 CSS 변수 하나로 관리. Tailwind를 붙이려면 tokens.css 값을 theme에 연결하면 된다. |
| shadcn/ui | cmdk(= shadcn Command의 본체), sonner, 직접 만든 Toggle·Switch·Sheet·Dialog | 번들을 250KB 아래로 유지 (현재 gzip 약 197KB). |
| StPageFlip | CSS 3D 장(leaf) 넘김 + 모서리 드래그 | 종이 질감과 그림자를 직접 입히기 위해. |
| Aceternity / Magic UI | 같은 효과를 직접 구현 | Following Pointer → Presence, 3D Card → 책등 기울기, Lamp → 독서등(골드), Blur Fade·Animated List → 진입 페이드·sonner |

### 수치 조정 (±20% 안)
| 항목 | 프롬프트 | 조정 | 이유 |
|---|---|---|---|
| 책 펼침 너비 | min(1200px, 94vw) | 화면 높이에 맞춰 더 줄어듦 (vh−250 기준) | 2:3 페이지가 14인치 노트북에서 진도 바와 겹쳐서 |
| 쪽지 손글씨 | 26~32px | 쪽지 안 23px × 페이지 비율(--ns) | 140×120 쪽지에 세 줄이 들어가도록. 떼어낸 카드는 32~46px |
| 인덱스 탭 노출 | 8px | 8px + 서류철 귀 12px | 탭이 있다는 걸 알아볼 수 있게 (레퍼런스 1) |
| 서가 줄 수 | 1024~1439에서 2줄 | 768~1439 모두 2줄, 768 미만은 가로 스크롤 | 태블릿 폭에서 12권이 한 줄에 안 들어가서 |
| 화면 전환 | 공유 요소 전환 | 책 꺼내기는 3D 공유 요소, 그 밖의 화면은 들어올 때만 페이드 | 쪽지 layoutId가 화면 퇴장 애니메이션을 멈춰 세우는 문제를 피하려고 |

## stripe.press 디자인 (v2)
메인 레퍼런스의 구조와 감각을 그대로 따랐다. Stripe의 이름·로고·그림·문구는 쓰지 않았다.
- 회백색 종이(#E8E7E0) + 검은 잉크, 필름 그레인. 오른쪽 위 해 버튼으로 어두운 테마(이전 '밤의 책방' 색)
- 머리: 모노 이름 — 한 줄 괘선(스크롤 위치 막대) — `[ 지금 구역 ]` 라벨
- ① 신간 히어로: 큰 세리프 제목 띠(고른 책은 바로 선 글씨, 나머지는 흐린 이탤릭) + 둥근 액자 속 생성 유화 배경 + 커서 쪽으로 기우는 3D 책. 스크롤하면 다음 책
- ② 전체 서가: 책등이 늘어선 3D 선반. 스크롤하면 고른 책이 돌아서 앞표지를 보여줌. 바닥 그림자
- ③ 어두운 띠 `함께 읽기:` + 기능 카드 3장 ④ 큰 세리프 문단 바닥글 + 소식 받기
- 하단 고정 줄: `[▸] 책 제목 · 책 펼치기 [+] ⁞ 자세히 [+]` → 오른쪽 서랍
- 글꼴: Instrument Serif / Hahmlet 300(헤드라인), DM Mono(대괄호 라벨), Instrument Sans, 고운바탕, 나눔펜

## 2026 트렌드 반영
- **손에 잡히는 3D**: 책을 뽑아 돌리고 펼치는 큐보이드, 넘어가는 장, 들리는 쪽지 모서리
- **과감한 실험적 타이포**: 화면 밖으로 넘치는 국·영 혼합 문구, 장면마다 비대칭으로 자리를 바꾸는 온보딩 카피
- **안티 그리드 · 사람의 손길**: 손글씨 잉크, 손으로 그린 주석, 흩뿌린 카드
- **기능을 위한 마이크로 인터랙션**: 진도 슬라이더로 쪽지 blur가 풀리고, 쪽지 지도(진도 바 위 눈금)로 바로 이동
- **우리만의 효과**: 쪽지 떼기 → 카드, 필사 종이가 접혀 '내 카드' 탭으로 날아가는 연출

## 다음 단계
1. **실시간**: `Presence.tsx`의 `sims`를 Liveblocks/PartyKit presence 스트림으로 바꾼다. 말풍선 검열(`chatIsSpoiler`)은 서버에서도 한 번 더 돌린다.
2. **저장·인증**: `NoteRepository`를 Supabase 구현으로 갈아끼운다(쪽지·필사·진도 테이블, RLS로 `private` 보호). 카카오/구글/애플 OAuth 연결.
3. **신뢰 장치**: 쪽지 신고·숨김, 사용자 차단(차단한 사람의 커서·쪽지 비표시), 신고 누적 시 자동 블러, 결말 표시를 빼먹은 쪽지를 독자가 신고하는 기능.
4. **에셋**: 프롬프트 8장의 Higgsfield/Newtake 프롬프트로 배경 루프 영상·종이 질감을 만든 뒤 `.lib`/`.ob-pin` 배경과 `.paper` 질감에 넣는다(WebM/MP4 2MB 이하, poster 먼저).

## 실제 표지 이미지 넣기
`src/data/books.ts`의 각 책에 `cover: '이미지 주소'`를 넣으면 3D 책 앞표지가 그 이미지로 바뀐다(책등은 타이포그래피 유지).
사용 권한이 있는 이미지만 넣을 것 — 출판사 보도자료용 이미지, 또는 카카오·네이버 도서 검색 API가 돌려주는 썸네일(각 API 약관의 표시 조건 준수).
API로 받아 쓰려면 서버(또는 빌드 스크립트)에서 ISBN으로 조회해 `cover`를 채우면 된다.

## 글꼴 라이선스
- 손글씨: 나눔손글씨 나무정원 (NAVER, SIL Open Font License 1.1). `public/fonts/namujeong-won.woff2`는 npm `@kfonts/nanum-handwritting-namujeong-won`의 원본을 KS X 1001 완성형 2,350자 + 영문·문장부호로 줄인 파일(약 560KB).
- 그 밖의 글꼴은 Google Fonts(OFL)에서 불러온다.
