/** sitemap·llms.txt 공용: 사이트의 공개 페이지 목록 */
import { nav, programs } from '../data/site';
import { getNews, getCourses, getGallery } from './content';

export type SitePage = { path: string; title: string; lastmod?: string; image?: string; priority?: number };

export async function sitePages(): Promise<SitePage[]> {
  const fixed: SitePage[] = [
    { path: '', title: '홈', priority: 1 },
    ...nav.flatMap((n) => n.children.filter((c) => !c.href.includes('?')).map((c) => ({ path: c.href, title: c.label, priority: 0.8 }))),
    ...programs.map((p) => ({ path: `programs/${p.slug}/`, title: p.title, priority: 0.8 })),
    { path: 'privacy/', title: '개인정보처리방침', priority: 0.3 },
    { path: 'email-policy/', title: '이메일무단수집거부', priority: 0.3 },
  ];
  const [news, courses, gallery] = await Promise.all([getNews(), getCourses(), getGallery()]);
  const dyn: SitePage[] = [
    ...news.filter((p: any) => !p.link).map((p: any) => ({ path: `news/${p.id}/`, title: p.title, lastmod: p.published_at, priority: 0.6 })),
    ...courses.filter((c: any) => c.status !== 'hidden').map((c: any) => ({ path: `apply/course/${c.id}/`, title: c.title, lastmod: c.updated_at, priority: 0.7 })),
    ...gallery.map((g: any) => ({ path: `community/gallery/${g.id}/`, title: g.title, lastmod: g.taken_on || g.created_at, image: (g.images?.[0]) || g.image_path, priority: 0.4 })),
  ];
  const seen = new Set<string>();
  return [...fixed, ...dyn].filter((p) => (seen.has(p.path) ? false : (seen.add(p.path), true)));
}
