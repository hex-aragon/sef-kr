// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages(프로젝트 페이지)에서는 /<repo>/ 하위 경로로 서비스되고,
// 커스텀 도메인(sef.kr)을 연결하면 루트(/)로 서비스된다.
// 배포 워크플로가 SITE_URL / BASE_PATH 환경변수로 이를 주입한다.
const site = process.env.SITE_URL || 'https://hex-aragon.github.io';
const base = process.env.BASE_PATH ?? '/sef-kr';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
