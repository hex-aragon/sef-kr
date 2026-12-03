import type { APIRoute } from 'astro';
import { org, programs, designations } from '../data/site';
import { normalizeOrg } from '../lib/orgchart-html';
import { getPages, getCourses, getFaq, getNews, plainText } from '../lib/content';

export const GET: APIRoute = async ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const u = (p: string) => new URL(`${base}/${p}`, site).href;
  const [pages, courses, faq, news] = await Promise.all([getPages(), getCourses(), getFaq(), getNews()]);
  const orgChart = normalizeOrg(pages.find((p) => p.slug === 'organization')?.data);
  const page = (slug: string) => pages.find((p: any) => p.slug === slug);
  const sec = (title: string, href: string, body: string) => (body.trim() ? [`## ${title}`, `출처: ${href}`, '', body.trim(), ''] : []);
  const hist = page('history')?.data?.periods ?? [];
  const out = [
    `# ${org.name} (${org.nameEn})`, '',
    `${org.slogan}`,
    `공인 지정: ${designations.map((d) => d.title).join(' / ')}`,
    `주소: ${org.address} · 대표전화 ${org.tel} · 팩스 ${org.fax} · 이메일 ${org.email} · 카카오톡 채널 ${org.kakao}`, '',
    ...sec('기관 소개', u('about/'), plainText(page('about')?.body)),
    ...sec('회장인사말', u('about/greeting/'), plainText(page('greeting')?.body)),
    ...sec('연혁', u('about/history/'), hist.flatMap((p: any) => p.items.map((it: any) => `- ${it.year}: ${it.events.join(' / ')}`)).join('\n')),
    ...sec('조직도', u('about/organization/'), [`${orgChart.line.join(' → ')} → ${orgChart.board}(${orgChart.side.map((x) => x.name).join(', ')}) → ${orgChart.office}`, ...orgChart.teams.map((t) => `- ${t.name}: ${t.duties.join(', ')}`)].join('\n')),
    ...programs.flatMap((p) => sec(`주요사업 · ${p.title}`, u(`programs/${p.slug}/`), plainText(page(`program-${p.slug}`)?.body) || p.summary)),
    ...courses.filter((c: any) => c.status !== 'hidden').flatMap((c: any) => sec(`교육과정 · ${c.title}`, u(`apply/course/${c.id}/`),
      [`분류: ${c.category}`, `지사: ${c.branch ?? '-'}`, `연수기간: ${c.period ?? '-'}`, `접수기간: ${c.apply_period ?? '-'}`, `장소: ${c.place ?? '-'}`, `정원: ${c.capacity ?? '-'}`, c.status === 'closed' ? '상태: 마감' : '', '', plainText(c.detail)].filter((x) => x !== '').join('\n'))),
    ...sec('자주찾는질문', u('community/faq/'), faq.map((f: any) => `Q. ${f.title}\nA. ${plainText(f.body)}`).join('\n\n')),
    ...sec('안전법령 및 소식 (최근)', u('news/'), news.slice(0, 10).map((p: any) => `- ${p.published_at?.slice(0, 10) ?? ''} ${p.title}: ${(p.summary || plainText(p.body)).slice(0, 200)}`).join('\n')),
    ...sec('오시는길', u('about/location/'), `${org.address}\n도시철도: 3호선 종합운동장역 9번 출구 또는 사직역 1번 출구\n버스: 10-1, 12, 19, 44, 50, 57, 80-1, 111-2, 131, 189-1, 1002번\n마을버스: 동래구 10번, 부산진 17번`),
  ];
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
