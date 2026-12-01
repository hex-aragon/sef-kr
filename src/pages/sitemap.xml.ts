import type { APIRoute } from 'astro';
import { sitePages } from '../lib/seo-pages';
import { mediaUrlSSR } from '../lib/content';

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);

export const GET: APIRoute = async ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);
  const pages = await sitePages();
  const urls = pages.map((p) => {
    const loc = new URL(`${base}/${p.path}`, site).href;
    const lastmod = (p.lastmod ?? today).slice(0, 10);
    const img = p.image ? `<image:image><image:loc>${esc(mediaUrlSSR(p.image))}</image:loc><image:title>${esc(p.title)}</image:title></image:image>` : '';
    return `<url><loc>${esc(loc)}</loc><lastmod>${lastmod}</lastmod><priority>${(p.priority ?? 0.5).toFixed(1)}</priority>${img}</url>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
