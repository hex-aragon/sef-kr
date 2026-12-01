import type { APIRoute } from 'astro';
import { seo } from '../data/site';

export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const bots = ['Yeti', 'Daumoa', 'Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended'];
  const lines = [
    ...(seo.daum ? [`#DaumWebMasterTool:${seo.daum}`, ''] : []),
    'User-agent: *',
    'Allow: /',
    `Disallow: ${base}/admin/`,
    '',
    ...bots.flatMap((b) => [`User-agent: ${b}`, 'Allow: /', `Disallow: ${base}/admin/`, '']),
    `Sitemap: ${new URL(`${base}/sitemap.xml`, site).href}`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
