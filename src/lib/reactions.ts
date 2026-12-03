/**
 * 게시물 조회수·좋아요 (브라우저 전용)
 * - 방문자 구분은 브라우저에 저장한 무작위 토큰 사용
 * - 조회수는 같은 탭 세션에서 게시물당 1회만 올린다
 * - 부정 증가(봇) 방지는 서버에서 처리: 같은 네트워크 기준 게시물당 좋아요 횟수·짧은 시간 내 반복 횟수 제한
 */
import { sb } from './sb';
import type { RxTable } from './reactions-html';
export { reactionsHtml } from './reactions-html';


function token(): string | null {
  try {
    let t = localStorage.getItem('sef:rx');
    if (!t || !/^[0-9a-f-]{36}$/.test(t)) { t = crypto.randomUUID(); localStorage.setItem('sef:rx', t); }
    return t;
  } catch { return null; }
}
function firstView(table: string, id: number) {
  try {
    const k = `sef:v:${table}:${id}`;
    if (sessionStorage.getItem(k)) return false;
    sessionStorage.setItem(k, '1');
    return true;
  } catch { return true; }
}
/** 막대에 실제 값 연결 + 조회수 1 증가(세션당 1회) + 좋아요 토글 */
export async function hydrate(el: HTMLElement) {
  if (el.dataset.rxReady) return;
  el.dataset.rxReady = '1';
  const table = el.dataset.rxTable as RxTable, id = Number(el.dataset.rxId);
  const v = el.querySelector<HTMLElement>('[data-rx-v]')!, l = el.querySelector<HTMLElement>('[data-rx-l]')!;
  const btn = el.querySelector<HTMLButtonElement>('[data-rx-like]')!;
  const tk = token();
  const set = (likes: number, liked: boolean) => {
    l.textContent = likes.toLocaleString();
    btn.setAttribute('aria-pressed', String(liked));
    btn.setAttribute('aria-label', liked ? `좋아요 취소 (현재 ${likes}개)` : `좋아요 (현재 ${likes}개)`);
  };
  const { data } = await sb.rpc('reactions', { p_table: table, p_id: id, p_token: tk, p_view: firstView(table, id) });
  if (data) { v.textContent = Number(data.views).toLocaleString(); set(data.likes, data.liked); }
  if (!tk) { btn.disabled = true; btn.title = '이 브라우저에서는 좋아요를 누를 수 없습니다'; return; }
  btn.addEventListener('click', async () => {
    if (btn.dataset.busy) return;
    btn.dataset.busy = '1';
    const was = btn.getAttribute('aria-pressed') === 'true';
    const n = Number(l.textContent!.replace(/,/g, '')) || 0;
    set(Math.max(0, n + (was ? -1 : 1)), !was);   // 낙관적 반영
    const { data: r, error } = await sb.rpc('toggle_like', { p_table: table, p_id: id, p_token: tk });
    if (error || !r) set(n, was); else set(r.likes, r.liked);
    const msg = el.querySelector<HTMLElement>('[data-rx-msg]');
    if (msg) { msg.textContent = r?.limited ? '잠시 후 다시 시도해 주세요.' : ''; if (r?.limited) setTimeout(() => (msg.textContent = ''), 4000); }
    delete btn.dataset.busy;
  });
}

export const hydrateAll = (root: ParentNode = document) =>
  root.querySelectorAll<HTMLElement>('[data-rx-table]').forEach((el) => void hydrate(el));
