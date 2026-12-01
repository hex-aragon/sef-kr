import type { APIRoute } from 'astro';
import { org, programs, designations } from '../data/site';
import { getCourses, getFaq, getNews } from '../lib/content';

export const GET: APIRoute = async ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const u = (p: string) => new URL(`${base}/${p}`, site).href;
  const [courses, faq, news] = await Promise.all([getCourses(), getFaq(), getNews()]);
  const out = [
    `# ${org.name} (${org.nameEn})`,
    '',
    `> ${org.name}는 구조 및 응급처치, 수상안전, 어린이놀이시설 안전관리자 교육, 교직원 직무연수, 분야별 전문가 양성 등 국민 안전교육을 운영하는 기관입니다. ${designations.map((d) => d.title).join(', ')}.`,
    '',
    `- 주소: ${org.address}`,
    `- 대표전화: ${org.tel} / 팩스: ${org.fax} / 이메일: ${org.email}`,
    `- 상담: 카카오톡 채널 ${org.kakao}`,
    `- 전체 텍스트: ${u('llms-full.txt')}`,
    '',
    '## 기관 소개',
    `- [기관 소개](${u('about/')}): 설립 목적과 안전교육 환경운동`,
    `- [회장인사말](${u('about/greeting/')})`,
    `- [연혁](${u('about/history/')}): 2009년부터의 주요 이력`,
    `- [조직도](${u('about/organization/')})`,
    `- [오시는길](${u('about/location/')}): 부산 사직실내체육관, 교통편`,
    '',
    '## 주요사업',
    ...programs.map((p) => `- [${p.title}](${u(`programs/${p.slug}/`)}): ${p.summary}`),
    '',
    '## 교육신청',
    `- [교육신청 안내](${u('apply/')}): 과정 목록과 온라인 신청서`,
    ...courses.filter((c: any) => c.status !== 'hidden').map((c: any) => `- [${c.title}](${u(`apply/course/${c.id}/`)}): ${c.category}${c.place ? `, 장소 ${c.place}` : ''}${c.status === 'closed' ? ' (마감)' : ''}`),
    '',
    '## 자주찾는질문',
    ...faq.map((f: any) => `- [${f.title}](${u('community/faq/')})`),
    '',
    '## 안전법령 및 소식',
    ...news.slice(0, 15).map((p: any) => `- [${p.title}](${p.link || u(`news/${p.id}/`)})`),
    '',
    '## Optional',
    `- [갤러리](${u('community/gallery/')}): 전국 학교·기관 안전교육 현장 사진`,
    `- [MOU체결, 인증 및 지정서 내역](${u('community/certifications/')})`,
    `- [개인정보처리방침](${u('privacy/')})`,
    '',
  ];
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
