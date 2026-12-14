/**
 * Supabase 클라이언트 (브라우저 전용).
 * URL 과 publishable key 는 공개용 값이다. 데이터 보호는 DB 의 RLS 정책이 담당한다.
 */
import { createClient } from '@supabase/supabase-js';
import DOMPurify from 'dompurify';

import { SUPABASE_URL, SUPABASE_KEY } from './sb-config';
export { SUPABASE_URL, SUPABASE_KEY };

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'sef-auth' },
});

/** 업로드 파일 경로 → 공개 URL. '/'로 시작하면 사이트 내 정적 파일(public/) */
export const mediaUrl = (path?: string | null) => {
  if (!path) return '';
  if (/^https?:/.test(path)) return path;
  if (path.startsWith('/')) return `${(import.meta.env.BASE_URL as string).replace(/\/$/, '')}${path}`;
  return `${SUPABASE_URL}/storage/v1/object/public/media/${path}`;
};

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** 본문 안의 @media/·@site/ 자리표시를 실제 주소로 바꾼다 */
const resolveRefs = (html: string) =>
  html
    .replace(/(src|href)="@media\/([^"]+)"/g, (_, a, p) => `${a}="${mediaUrl(p)}"`)
    .replace(/href="@site\/([^"]*)"/g, (_, p) => `href="${siteLink(p)}"`);

/** 관리자가 작성한 HTML 을 안전하게 정화 */
export const clean = (html?: string | null) =>
  DOMPurify.sanitize(resolveRefs(html ?? ''), { ADD_ATTR: ['target', 'rel', 'loading'], FORBID_TAGS: ['style', 'form', 'input'] });

/** 아직 업로드되지 않은(깨진) 이미지는 숨기고 자리만 남긴다 */
if (typeof window !== 'undefined') {
  addEventListener('error', (e) => {
    const t = e.target as HTMLElement;
    if (t instanceof HTMLImageElement && !t.dataset.broken) {
      t.dataset.broken = '1';
      t.removeAttribute('src');
      t.classList.add('img-missing');
    }
  }, true);
}

/** 사이트 내부 링크(상대경로)를 base 경로에 맞춤 */
export const siteLink = (href?: string | null) => {
  if (!href) return '';
  if (/^(https?:|mailto:|tel:|#)/.test(href)) return href;
  const base = (import.meta.env.BASE_URL as string).replace(/\/$/, '');
  return `${base}/${href.replace(/^\//, '')}`;
};

export const fmtDate = (d?: string | null) => (d ? d.slice(0, 10).replaceAll('-', '.') : '');

export type Attachment = { name: string; path: string; size?: number };
/** 첨부파일 다운로드 주소 — 저장소 파일은 원래 파일 이름(한글)으로 저장되게 download 이름을 붙인다 */
export const downloadUrl = (a: Attachment) => {
  const u = mediaUrl(a.path);
  return u.includes('/storage/v1/object/public/') ? `${u}?download=${encodeURIComponent(a.name)}` : u;
};
export const attachmentsHtml = (list?: Attachment[] | null) =>
  !list?.length
    ? ''
    : `<ul class="attach-list">${list
        .map((a) => `<li><a href="${esc(downloadUrl(a))}">📎 ${esc(a.name)}${a.size ? ` <small>(${Math.round(a.size / 1024)}KB)</small>` : ''}</a></li>`)
        .join('')}</ul>`;
