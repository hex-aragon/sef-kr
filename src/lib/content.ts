/**
 * 빌드 시점 콘텐츠 로더 (서버 전용).
 * 공개 키로 공개 데이터만 읽어 정적 HTML 에 미리 넣는다 → 검색엔진·AI 크롤러가 내용을 읽을 수 있음.
 * 화면에서는 이후 브라우저가 최신 데이터로 다시 그린다. 실패해도 빌드는 계속된다.
 */
import sanitizeHtml from 'sanitize-html';
import { SUPABASE_URL, SUPABASE_KEY } from './sb-config';

const cache = new Map<string, Promise<any[]>>();

export function rest<T = any>(pathAndQuery: string): Promise<T[]> {
  if (!cache.has(pathAndQuery)) {
    cache.set(pathAndQuery, (async () => {
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, { headers: { apikey: SUPABASE_KEY } });
        if (!r.ok) throw new Error(`${r.status}`);
        return (await r.json()) as T[];
      } catch (e) {
        console.warn(`[content] ${pathAndQuery} 불러오기 실패 → 빈 값 사용 (${(e as Error).message})`);
        return [];
      }
    })());
  }
  return cache.get(pathAndQuery)!;
}

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, '');
export const mediaUrlSSR = (p?: string | null) =>
  !p ? '' : /^https?:/.test(p) ? p : p.startsWith('/') ? `${BASE}${p}` : `${SUPABASE_URL}/storage/v1/object/public/media/${p}`;

/** 본문 HTML 정화 + @media/@site 자리표시 치환 (브라우저의 clean() 과 같은 결과) */
export function cleanSSR(html?: string | null) {
  const resolved = (html ?? '')
    .replace(/(src|href)="@media\/([^"]+)"/g, (_, a, p) => `${a}="${mediaUrlSSR(p)}"`)
    .replace(/href="@site\/([^"]*)"/g, (_, p) => `href="${BASE}/${p}"`);
  return sanitizeHtml(resolved, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'u', 's']),
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt', 'loading'], td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  });
}

export const plainText = (html?: string | null) =>
  sanitizeHtml((html ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d|tr)>/gi, '\n'), { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();

export const fmtDateSSR = (d?: string | null) => (d ? d.slice(0, 10).replaceAll('-', '.') : '');

// 자주 쓰는 데이터
export const getPages = () => rest<{ slug: string; title: string; body: string | null; data: any }>('pages?select=slug,title,body,data');
export const getPage = async (slug: string) => (await getPages()).find((p) => p.slug === slug);
export const getNews = () => rest('posts?select=id,category,title,summary,body,link,published_at,views,likes,attachments,legacy_idx&board=eq.news&order=published_at.desc,sort.desc');
export const getFaq = () => rest('posts?select=id,title,body&board=eq.faq&order=sort.desc,id.asc');
export const getMou = () => rest('posts?select=id,category,title,body,thumbnail,attachments,published_at&board=eq.mou&order=published_at.desc');
export const getCourses = () => rest('courses?select=id,legacy_idx,category,branch,title,period,apply_period,place,capacity,detail,attachments,status,views,likes,updated_at&order=sort.desc,id.desc');
export const getGallery = () => rest('gallery?select=id,legacy_idx,category,title,taken_on,created_at,image_path,images,body,views,likes&order=sort.desc,taken_on.desc.nullslast,legacy_idx.desc.nullsfirst');
