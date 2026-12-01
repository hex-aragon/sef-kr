# 국민안전교육진흥회 웹사이트

국민안전교육진흥회 홈페이지 소스입니다.

## 구성

- 화면: [Astro](https://astro.build) 정적 사이트, GitHub Pages 배포
- 데이터·관리자: Supabase (게시판, 교육과정, 갤러리, 팝업, 교육 신청, 방문 통계)
- 관리자 화면: `/admin/` (등록된 관리자만 로그인 가능)

## 개발

```bash
npm install
npm run dev
```

## 배포

`main` 브랜치에 push하면 GitHub Actions가 빌드 후 GitHub Pages로 배포합니다.
