/** 목록 페이징 (브라우저 공용) */
export function paginate<T>(list: T[], page: number, per: number) {
  const pages = Math.max(1, Math.ceil(list.length / per));
  const p = Math.min(Math.max(1, page), pages);
  return { items: list.slice((p - 1) * per, p * per), page: p, pages, offset: (p - 1) * per };
}

/** 페이지 번호 버튼 HTML. 처음·이전·번호(최대 7개)·다음·마지막 */
export function pagerHtml(page: number, pages: number) {
  if (pages <= 1) return '';
  const span = 7;
  const from = Math.max(1, Math.min(page - 3, pages - span + 1));
  const to = Math.min(pages, from + span - 1);
  const b = (p: number, label: string, aria: string, cur = false) =>
    `<button type="button" data-p="${p}" aria-label="${aria}"${cur ? ' aria-current="page"' : ''}>${label}</button>`;
  return [
    page > 1 ? b(1, '«', '첫 페이지') + b(page - 1, '‹', '이전 페이지') : '',
    ...Array.from({ length: to - from + 1 }, (_, i) => b(from + i, String(from + i), `${from + i}페이지`, from + i === page)),
    page < pages ? b(page + 1, '›', '다음 페이지') + b(pages, '»', '마지막 페이지') : '',
  ].join('');
}

/** nav 요소에 페이징 연결. go(p) 호출 시 onChange(p) 실행 */
export function bindPager(nav: HTMLElement, onChange: (p: number) => void, scrollTarget?: HTMLElement) {
  nav.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-p]');
    if (!b) return;
    onChange(Number(b.dataset.p));
    const t = scrollTarget ?? nav.parentElement;
    if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
