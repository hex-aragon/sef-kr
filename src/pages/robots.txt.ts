import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return new Response(`User-agent: *\nDisallow: ${base}/admin/\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
