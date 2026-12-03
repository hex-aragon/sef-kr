/** 조회수·좋아요 막대 마크업 (빌드·브라우저 공용, DB 의존 없음) */
export type RxTable = 'posts' | 'gallery' | 'courses';
const heart = '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
const eye = '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';

/** 조회수·좋아요 막대 HTML (hydrate 로 실제 값 연결) */
export function reactionsHtml(table: RxTable, id: number, views = 0, likes = 0) {
  return `<div class="reactions" data-rx-table="${table}" data-rx-id="${id}">
    <span class="rx-views">${eye}조회 <b data-rx-v>${views.toLocaleString()}</b></span>
    <button type="button" class="rx-like" data-rx-like aria-pressed="false">${heart}<span>좋아요</span> <b data-rx-l>${likes.toLocaleString()}</b></button>
    <span class="rx-msg" data-rx-msg role="status"></span>
  </div>`;
}

