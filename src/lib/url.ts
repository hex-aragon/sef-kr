/** base 경로를 고려한 내부 링크 생성 (GitHub Pages 하위경로 / 커스텀 도메인 모두 대응) */
export function url(path = ''): string {
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.replace(/^\//, '');
  return `${base}/${clean}`;
}

/** 현재 경로가 해당 링크(또는 그 하위)인지 */
export function isActive(current: string, href: string): boolean {
  const norm = (s: string) => s.replace(/\/+$/, '') || '/';
  return norm(current) === norm(href) || (norm(href) !== norm(url('')) && norm(current).startsWith(norm(href) + '/'));
}
