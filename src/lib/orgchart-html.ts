/** 조직도 데이터 → HTML (빌드·브라우저 공용). 데이터는 관리자 > 기관소개 페이지 > 조직도에서 편집 */
import { orgChart as fallback } from '../data/site';

export type OrgData = {
  line: string[]; board: string; side: { name: string; audit?: boolean }[]; office: string;
  teams: { name: string; duties: string[] }[];
};

const e = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** DB 값이 비었거나 형식이 틀리면 기본값 사용 */
export function normalizeOrg(d: any): OrgData {
  if (!d || !Array.isArray(d.line) || !Array.isArray(d.teams)) return fallback as OrgData;
  return {
    line: d.line.filter(Boolean).map(String),
    board: String(d.board ?? ''),
    side: (Array.isArray(d.side) ? d.side : []).filter((s: any) => s?.name).map((s: any) => ({ name: String(s.name), audit: !!s.audit })),
    office: String(d.office ?? ''),
    teams: d.teams.filter((t: any) => t?.name).map((t: any) => ({ name: String(t.name), duties: (Array.isArray(t.duties) ? t.duties : []).filter(Boolean).map(String) })),
  };
}

export function orgChartHtml(o: OrgData) {
  const v = '<span class="oc-v" aria-hidden="true"></span>';
  return [
    ...o.line.map((n, i) => `<div class="oc-node${i === 0 ? ' oc-head' : ''}">${e(n)}</div>${v}`),
    o.board || o.side.length
      ? `<div class="oc-row">${o.board ? `<div class="oc-node">${e(o.board)}</div>` : ''}${o.side.length ? `<div class="oc-side">${o.side.map((s) => `<div class="oc-node oc-sub${s.audit ? ' oc-audit' : ''}">${e(s.name)}</div>`).join('')}</div>` : ''}</div>${o.office || o.teams.length ? v : ''}`
      : '',
    o.office ? `<div class="oc-node">${e(o.office)}</div>` : '',
    o.teams.length
      ? `<ul class="oc-teams">${o.teams.map((t) => `<li><div class="oc-team">${e(t.name)}</div>${t.duties.length ? `<ul>${t.duties.map((d) => `<li>${e(d)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>`
      : '',
  ].join('');
}
