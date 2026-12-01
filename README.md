# 국민안전교육진흥회 웹사이트 (sef.kr 리뉴얼)

기존 PHP/jQuery 기반 sef.kr 홈페이지를 **Astro 정적 사이트 + 모던 CSS**로 다시 만들어 GitHub Pages에 배포하는 저장소입니다.

## 기술 스택

| 영역 | 기존 sef.kr | 리뉴얼 |
|---|---|---|
| 렌더링 | PHP 서버 | Astro 5 정적 빌드(SSG), JS 최소 |
| 스타일 | reset/layout/doc/board/responsive.css 등 여러 파일 | 디자인 토큰 기반 단일 CSS (CSS Nesting, `:has()`, `clamp()`, `@starting-style`) |
| 슬라이더 | jQuery + slick + Swiper | 의존성 없는 바닐라 JS + CSS scroll-snap/marquee |
| 애니메이션 | AOS, wow.js, animate.css | IntersectionObserver + CSS transition, `prefers-reduced-motion` 대응 |
| 팝업 | 쿠키 기반 레이어 | `<dialog>` + localStorage "오늘 하루 열지 않기" |
| 페이지 전환 | 없음 | Cross-document View Transitions, hover prefetch |
| 폰트 | 외부 CSS 여러 개 | Pretendard Variable 동적 서브셋 자체 호스팅 |

## 원본 기능 → 리뉴얼 매핑

- 메인 비주얼 2장 슬라이드(이전/다음, 1/2 카운터, 재생/정지) → 진행바, 스와이프, 탭 비활성 시 자동 정지
- 주요사업 7개 아이콘 탭(hover 반전) → 동일 + 모바일 2열
- 팝업존 + 바로가기 4종 → scroll-snap 팝업존 + 카드
- 공인기관 4종, 롤링 배너 → 신뢰 배지 + 무한 마키(일시정지 버튼)
- 레이어 팝업 "오늘 하루 창 열지 않기" → `<dialog>`
- GNB 드롭다운 / 모바일 메뉴 → 메가 드롭다운 / 슬라이드 드로어
- `sub03_01.php?category=` 교육신청 → `apply/?category=` (동일 쿼리 호환, 폼 검증 + 메일 접수)
- 옛 주소(`sub/subXX_XX.php`) → 404 페이지에서 새 주소로 자동 이동
- **추가 기능**: Ctrl/⌘+K 사이트 검색, 안전법령 게시판 필터/검색, FAQ 아코디언, 주소 복사, 맨 위로 버튼, SEO(JSON-LD, OG)

## 콘텐츠 수정

대부분의 내용은 `src/data/site.ts` 한 파일에서 관리합니다.

- 기관 정보, 메뉴, 주요사업, 교육 분류
- 레이어 팝업 / 팝업존 (`popups`)
- 안전법령 및 소식 게시글 (`news`)
- 자주찾는질문 (`faqs`)
- 갤러리 (`gallery`, 사진은 `public/images/gallery/`에 추가)

원본 사이트에서 확보하지 못한 회장인사말, 연혁, 조직도, MOU 내역은 각 페이지 파일(`src/pages/about/*.astro`, `src/pages/community/certifications.astro`)의 주석 위치에 실제 내용을 넣어 주세요.

## 개발

```bash
npm install
npm run dev      # http://localhost:4321/sef-kr/
npm run build    # dist/ 생성
```

## 배포

`main` 브랜치에 push하면 `.github/workflows/deploy.yml`이 자동으로 빌드하고 배포합니다.
처음 한 번은 저장소 **Settings → Pages → Source**를 **GitHub Actions**로 설정해야 합니다.
커스텀 도메인을 연결하면 사이트 경로는 빌드 시 자동으로 맞춰집니다.

## 교육신청 접수 방식

GitHub Pages는 서버가 없는 정적 호스팅이라, 신청서는 **방문자의 메일 앱으로 작성된 메일**(`mailto:`)로 접수됩니다. 메일 앱이 없는 환경을 위해 "신청 내용 복사"와 전화 접수도 함께 제공합니다.
메일 앱 없이 바로 접수되게 하려면 Formspree, Google Forms 같은 폼 수신 서비스를 연결하면 됩니다.
