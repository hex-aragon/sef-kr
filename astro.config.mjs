// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages(프로젝트 페이지)에서는 /<repo>/ 하위 경로로 서비스되고,
// 커스텀 도메인을 연결하면 루트(/)로 서비스된다.
// 배포 워크플로가 SITE_URL / BASE_PATH 환경변수로 이를 주입한다.
// HTTPS 강제 설정 전에는 http 로 넘어오므로 검색엔진용 주소는 항상 https 로 고정
const site = (process.env.SITE_URL || 'https://hex-aragon.github.io').replace(/^http:\/\/(?!localhost)/, 'https://');
const base = process.env.BASE_PATH ?? '/sef-kr';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  // CSS 를 HTML 에 포함: 배포 직후 캐시된 옛 HTML 이 열려도 스타일이 깨지지 않게
  build: { format: 'directory', inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
