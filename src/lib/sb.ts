/**
 * Supabase 클라이언트 (브라우저 전용).
 * URL 과 publishable key 는 공개용 값이다. 데이터 보호는 DB 의 RLS 정책이 담당한다.
 */
import { createClient } from '@supabase/supabase-js';
import DOMPurify from 'dompurify';

export const SUPABASE_URL = 'https://gulzpiykbcligwfzmzmg.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_CzbqiVGhvy2MM4BYIBmsng_uWsKXXJC';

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

/** 관리자가 작성한 HTML 을 안전하게 정화 */
export const clean = (html?: string | null) =>
  DOMPurify.sanitize(html ?? '', { ADD_ATTR: ['target', 'rel'], FORBID_TAGS: ['style', 'form', 'input'] });

/** 사이트 내부 링크(상대경로)를 base 경로에 맞춤 */
export const siteLink = (href?: string | null) => {
  if (!href) return '';
  if (/^(https?:|mailto:|tel:|#)/.test(href)) return href;
  const base = (import.meta.env.BASE_URL as string).replace(/\/$/, '');
  return `${base}/${href.replace(/^\//, '')}`;
};

export const fmtDate = (d?: string | null) => (d ? d.slice(0, 10).replaceAll('-', '.') : '');

export type Attachment = { name: string; path: string; size?: number };
export const attachmentsHtml = (list?: Attachment[] | null) =>
  !list?.length
    ? ''
    : `<ul class="attach-list">${list
        .map((a) => `<li><a href="${esc(mediaUrl(a.path))}" target="_blank" rel="noopener" download>📎 ${esc(a.name)}${a.size ? ` <small>(${Math.round(a.size / 1024)}KB)</small>` : ''}</a></li>`)
        .join('')}</ul>`;
