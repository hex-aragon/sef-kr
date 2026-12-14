/* 관리자 화면 (SPA). 데이터 접근 권한은 DB RLS 가 최종 판단한다. */
import { sb, esc, clean, mediaUrl, fmtDate } from '../lib/sb';
import { applyCategories, galleryCategories } from '../data/site';
import { paginate, pagerHtml, bindPager } from '../lib/pager';
import { normalizeOrg, orgChartHtml, type OrgData } from '../lib/orgchart-html';

type Row = Record<string, any>;
const $ = <T extends HTMLElement = HTMLElement>(s: string, el: ParentNode = document) => el.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
let view = $('#view');
/** 화면 전환 세대 번호 — 늦게 도착한 이전 화면의 응답이 새 화면을 덮어쓰지 않게 막는다 */
let routeGen = 0;
const stale = (g: number) => g !== routeGen;
const actions = $('#view-actions');
let me: { id: string; email: string; role: string } | null = null;

// ---------------------------------------------------------------- utils
function toast(msg: string, err = false) {
  const t = $('#a-toast');
  t.textContent = msg;
  t.className = `a-toast on${err ? ' err' : ''}`;
  clearTimeout((t as any)._h);
  (t as any)._h = setTimeout(() => (t.className = 'a-toast'), 2600);
}
const fail = (e: any) => { console.error(e); toast(e?.message ? `오류: ${e.message}` : '오류가 발생했습니다', true); };
const kst = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).replace(' ', 'T').slice(0, 16) : '');
const fromKst = (v: string) => (v ? new Date(`${v}:00+09:00`).toISOString() : null);
const fmtDT = (iso?: string | null) => (iso ? kst(iso).replace('T', ' ').replaceAll('-', '.') : '');
const daysAgo = (n: number) => { const d = new Date(Date.now() + 9 * 3600e3); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
function setTitle(t: string, acts = '') { $('#view-title').textContent = t; actions.innerHTML = acts; document.title = `${t} | 관리자`; }
function confirmBox(msg: string) { return window.confirm(msg); }

// ---------------------------------------------------------------- upload
async function compressImage(file: File, max = 1920, q = 0.85) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { blob: file as Blob, ext: (file.name.split('.').pop() || 'bin').toLowerCase(), w: 0, h: 0, type: file.type };
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as any);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);   // 재인코딩 → EXIF(위치정보 등) 제거
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/webp', q));
  return { blob, ext: 'webp', w, h, type: 'image/webp' };
}
async function upload(file: File, folder: string, image = true) {
  if (file.size > 20 * 1024 * 1024) throw new Error('20MB 이하 파일만 올릴 수 있습니다.');
  const { blob, ext, w, h, type } = image ? await compressImage(file) : { blob: file as Blob, ext: (file.name.split('.').pop() || 'bin').toLowerCase(), w: 0, h: 0, type: file.type || 'application/octet-stream' };
  const path = `${folder}/${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: type, cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return { path, w, h, size: blob.size };
}
function pickFiles(accept: string, multiple = false): Promise<File[]> {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple;
    i.onchange = () => res([...(i.files ?? [])]); i.click();
  });
}
/** 끌어다 놓기 + 클릭(또는 Enter) 선택 영역 */
function makeDropzone(zone: HTMLElement, accept: string, multiple: boolean, onFiles: (f: File[]) => void) {
  zone.tabIndex = 0; zone.setAttribute('role', 'button');
  const exts = accept.split(',').map((a) => a.trim().toLowerCase());
  const ok = (f: File) => exts.some((a) => (a === 'image/*' ? f.type.startsWith('image/') : f.name.toLowerCase().endsWith(a)));
  zone.onclick = async () => { const fs = await pickFiles(accept, multiple); if (fs.length) onFiles(fs); };
  zone.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zone.click(); } };
  zone.ondragover = (e) => { e.preventDefault(); zone.classList.add('over'); };
  zone.ondragleave = () => zone.classList.remove('over');
  zone.ondrop = (e) => {
    e.preventDefault(); zone.classList.remove('over');
    const all = [...(e.dataTransfer?.files ?? [])], fs = all.filter(ok);
    if (all.length > fs.length) toast(`올릴 수 없는 형식 ${all.length - fs.length}개는 제외했습니다`, true);
    if (fs.length) onFiles(multiple ? fs : fs.slice(0, 1));
  };
}
/** 목록 아래 페이지 번호 연결 */
const PER_ADMIN = 20;

// ---------------------------------------------------------------- rich text editor
function richEditor(host: HTMLElement, html: string, folder: string) {
  host.innerHTML = `<div class="rte"><div class="rte-bar">
    <button type="button" data-cmd="bold" title="굵게"><b>B</b></button>
    <button type="button" data-cmd="italic" title="기울임"><i>I</i></button>
    <button type="button" data-cmd="underline" title="밑줄"><u>U</u></button>
    <button type="button" data-block="H2" title="제목">H2</button>
    <button type="button" data-block="H3" title="소제목">H3</button>
    <button type="button" data-block="P" title="본문">¶</button>
    <button type="button" data-cmd="insertUnorderedList" title="글머리 목록">•</button>
    <button type="button" data-cmd="insertOrderedList" title="번호 목록">1.</button>
    <button type="button" data-act="link" title="링크">🔗</button>
    <button type="button" data-act="image" title="이미지 삽입">🖼</button>
    <button type="button" data-cmd="removeFormat" title="서식 지우기">⌫</button>
    <button type="button" data-act="source" title="HTML 보기">&lt;/&gt;</button>
  </div><div class="rte-body" contenteditable="true" data-placeholder="내용을 입력하세요"></div><textarea class="rte-src" hidden></textarea></div>`;
  const body = $('.rte-body', host), src = $<HTMLTextAreaElement>('.rte-src', host);
  body.innerHTML = clean(html);
  host.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button'); if (!b) return;
    body.focus();
    if (b.dataset.cmd) document.execCommand(b.dataset.cmd);
    if (b.dataset.block) document.execCommand('formatBlock', false, b.dataset.block);
    if (b.dataset.act === 'link') { const u = prompt('링크 주소 (https://...)'); if (u) document.execCommand('createLink', false, u); }
    if (b.dataset.act === 'image') {
      const [f] = await pickFiles('image/*'); if (!f) return;
      try { toast('이미지 업로드 중…'); const r = await upload(f, folder); body.focus(); document.execCommand('insertImage', false, mediaUrl(r.path)); toast('이미지를 넣었습니다'); } catch (er) { fail(er); }
    }
    if (b.dataset.act === 'source') {
      if (src.hidden) { src.value = body.innerHTML; src.hidden = false; body.hidden = true; }
      else { body.innerHTML = clean(src.value); src.hidden = true; body.hidden = false; }
    }
  });
  // 붙여넣기 시 외부 서식 정리
  body.addEventListener('paste', (e) => {
    const h = e.clipboardData?.getData('text/html');
    if (!h) return;
    e.preventDefault();
    document.execCommand('insertHTML', false, clean(h).replace(/ style="[^"]*"/g, '').replace(/ class="[^"]*"/g, ''));
  });
  return () => clean(src.hidden ? body.innerHTML : src.value);
}

// ---------------------------------------------------------------- generic CRUD
type Field = { key: string; label: string; type: 'text' | 'textarea' | 'rich' | 'date' | 'datetime' | 'select' | 'bool' | 'number' | 'image' | 'images' | 'files' | 'url'; options?: string[]; required?: boolean; hint?: string; half?: boolean };
type Entity = {
  title: string; table: string; folder: string; where?: Row; defaults?: Row;
  order: [string, boolean][]; search: string[];
  columns: { label: string; render: (r: Row) => string; cls?: string }[];
  fields: Field[];
  /** 저장 직전 값 보정. 문자열을 돌려주면 그 메시지로 저장 중단 */
  beforeSave?: (p: Row) => string | void;
  /** 삭제 후 정리 (예: 사진 파일 삭제) */
  afterDelete?: (r: Row) => Promise<void>;
};
const removeMedia = async (paths: string[]) => {
  const own = paths.filter((p) => /^(gallery|news|mou|courses|popups|partners|faq|pages)\//.test(p));
  if (own.length) await sb.storage.from('media').remove(own);
};

const ENTITIES: Record<string, Entity> = {
  courses: {
    title: '교육과정', table: 'courses', folder: 'courses', order: [['sort', false], ['id', false]], search: ['title', 'branch', 'category'],
    defaults: { status: 'open', sort: 0, attachments: [] },
    columns: [
      { label: '분류', render: (r) => esc(r.category) },
      { label: '지사', render: (r) => esc(r.branch) },
      { label: '과정명', render: (r) => `<b>${esc(r.title)}</b>` },
      { label: '접수기간', render: (r) => esc(r.apply_period) },
      { label: '상태', render: (r) => r.status === 'open' ? '<span class="chip green">모집중</span>' : r.status === 'closed' ? '<span class="chip gray">마감</span>' : '<span class="chip red">숨김</span>' },
      { label: '조회', render: (r) => String(r.views ?? 0), cls: 'num' },
      { label: '좋아요', render: (r) => String(r.likes ?? 0), cls: 'num' },
    ],
    fields: [
      { key: 'category', label: '교육 분류', type: 'select', options: applyCategories, required: true, half: true },
      { key: 'status', label: '상태', type: 'select', options: ['open', 'closed', 'hidden'], hint: 'open=모집중, closed=마감, hidden=숨김', half: true },
      { key: 'title', label: '연수과정명', type: 'text', required: true },
      { key: 'branch', label: '지사', type: 'text', half: true },
      { key: 'place', label: '연수장소', type: 'text', half: true },
      { key: 'period', label: '연수기간', type: 'text', hint: '예: 2026-03-01~2026-12-31 · 상시 과정은 "상시 운영"', half: true },
      { key: 'apply_period', label: '접수기간', type: 'text', half: true },
      { key: 'capacity', label: '정원', type: 'text', half: true },
      { key: 'sort', label: '정렬 순서', type: 'number', hint: '클수록 위에 표시', half: true },
      { key: 'detail', label: '상세 안내', type: 'rich' },
      { key: 'attachments', label: '첨부파일', type: 'files' },
    ],
  },
  news: {
    title: '안전법령 및 소식', table: 'posts', folder: 'news', where: { board: 'news' }, defaults: { board: 'news', category: '소식', published: true, attachments: [], sort: 0 },
    order: [['published_at', false]], search: ['title', 'summary'],
    columns: [
      { label: '분류', render: (r) => `<span class="chip ${r.category === '법령' ? 'green' : 'orange'}">${esc(r.category)}</span>` },
      { label: '제목', render: (r) => `<b>${esc(r.title)}</b>${r.link ? ' ↗' : ''}` },
      { label: '게시일', render: (r) => fmtDate(r.published_at) },
      { label: '공개', render: (r) => r.published ? (new Date(r.published_at) > new Date() ? '<span class="chip orange">예약</span>' : '<span class="chip green">공개</span>') : '<span class="chip gray">비공개</span>' },
      { label: '조회', render: (r) => String(r.views ?? 0), cls: 'num' },
      { label: '좋아요', render: (r) => String(r.likes ?? 0), cls: 'num' },
    ],
    fields: [
      { key: 'category', label: '분류', type: 'select', options: ['소식', '법령'], half: true },
      { key: 'published_at', label: '게시일시', type: 'datetime', hint: '미래 시각이면 예약 발행', half: true },
      { key: 'title', label: '제목', type: 'text', required: true },
      { key: 'summary', label: '요약', type: 'textarea', hint: '목록에 보이는 한두 줄 설명' },
      { key: 'link', label: '외부 링크', type: 'url', hint: '입력하면 목록에서 바로 이 주소로 이동 (예: 국가법령정보센터)' },
      { key: 'body', label: '본문', type: 'rich' },
      { key: 'attachments', label: '첨부파일', type: 'files' },
      { key: 'published', label: '공개', type: 'bool' },
    ],
  },
  faq: {
    title: '자주찾는질문', table: 'posts', folder: 'faq', where: { board: 'faq' }, defaults: { board: 'faq', published: true, sort: 0, attachments: [] },
    order: [['sort', false], ['id', true]], search: ['title', 'body'],
    columns: [
      { label: '질문', render: (r) => `<b>${esc(r.title)}</b>` },
      { label: '순서', render: (r) => String(r.sort), cls: 'num' },
      { label: '공개', render: (r) => r.published ? '<span class="chip green">공개</span>' : '<span class="chip gray">비공개</span>' },
    ],
    fields: [
      { key: 'title', label: '질문', type: 'text', required: true },
      { key: 'body', label: '답변', type: 'rich' },
      { key: 'sort', label: '정렬 순서', type: 'number', hint: '클수록 위에 표시', half: true },
      { key: 'published', label: '공개', type: 'bool', half: true },
    ],
  },
  mou: {
    title: 'MOU·인증·지정서', table: 'posts', folder: 'mou', where: { board: 'mou' }, defaults: { board: 'mou', category: 'MOU', published: true, attachments: [], sort: 0 },
    order: [['published_at', false]], search: ['title'],
    columns: [
      { label: '이미지', render: (r) => r.thumbnail ? `<img class="thumb" src="${esc(mediaUrl(r.thumbnail))}" alt="" loading="lazy" />` : '' },
      { label: '구분', render: (r) => `<span class="chip">${esc(r.category)}</span>` },
      { label: '제목', render: (r) => `<b>${esc(r.title)}</b>` },
      { label: '일자', render: (r) => fmtDate(r.published_at) },
    ],
    fields: [
      { key: 'category', label: '구분', type: 'select', options: ['MOU', '인증', '지정'], half: true },
      { key: 'published_at', label: '일자', type: 'datetime', half: true },
      { key: 'title', label: '제목', type: 'text', required: true },
      { key: 'thumbnail', label: '대표 이미지 (지정서·협약서 사진)', type: 'image' },
      { key: 'body', label: '설명', type: 'rich' },
      { key: 'attachments', label: '첨부파일', type: 'files' },
      { key: 'published', label: '공개', type: 'bool' },
    ],
  },
  partners: {
    title: '협력기관', table: 'partners', folder: 'partners', order: [['sort', false], ['id', true]], search: ['name'],
    defaults: { published: true, sort: 0 },
    columns: [
      { label: '로고', render: (r) => r.logo_path ? `<img class="thumb" style="object-fit:contain;background:#fff" src="${esc(mediaUrl(r.logo_path))}" alt="" />` : '<span class="muted">로고 없음</span>' },
      { label: '기관명', render: (r) => `<b>${esc(r.name)}</b>` },
      { label: '링크', render: (r) => esc(r.link) },
      { label: '순서', render: (r) => String(r.sort), cls: 'num' },
      { label: '공개', render: (r) => r.published ? '<span class="chip green">공개</span>' : '<span class="chip gray">비공개</span>' },
    ],
    fields: [
      { key: 'name', label: '기관명', type: 'text', required: true },
      { key: 'logo_path', label: '로고 이미지', type: 'image', hint: '가로형 로고 권장 (배경 투명 PNG 가능). 없으면 기관명이 글자로 표시됩니다.' },
      { key: 'link', label: '홈페이지 주소', type: 'url', hint: 'https:// 로 시작', half: true },
      { key: 'sort', label: '정렬 순서', type: 'number', hint: '클수록 앞에 표시', half: true },
      { key: 'published', label: '공개', type: 'bool' },
    ],
  },
  gallery: {
    title: '갤러리', table: 'gallery', folder: 'gallery', order: [['sort', false], ['taken_on', false], ['id', false]], search: ['title', 'category', 'body'],
    defaults: { published: true, sort: 0, category: galleryCategories[0], images: [], taken_on: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }) },
    columns: [
      { label: '대표 사진', render: (r) => `<img class="thumb" src="${esc(mediaUrl((r.images?.[0]) ?? r.image_path))}" alt="" loading="lazy" />` },
      { label: '분류', render: (r) => `<span class="chip">${esc(r.category)}</span>` },
      { label: '제목', render: (r) => `<b>${esc(r.title)}</b>` },
      { label: '사진', render: (r) => `${(r.images?.length || 1)}장`, cls: 'num' },
      { label: '촬영일', render: (r) => fmtDate(r.taken_on) || `<span class="muted">(등록 ${fmtDate(r.created_at)})</span>` },
      { label: '조회', render: (r) => String(r.views ?? 0), cls: 'num' },
      { label: '좋아요', render: (r) => String(r.likes ?? 0), cls: 'num' },
      { label: '공개', render: (r) => r.published ? '<span class="chip green">공개</span>' : '<span class="chip gray">비공개</span>' },
    ],
    fields: [
      { key: 'category', label: '분류', type: 'select', options: galleryCategories, half: true },
      { key: 'taken_on', label: '촬영일', type: 'date', half: true, hint: '비워 두면 등록일로 표시' },
      { key: 'title', label: '제목', type: 'text', required: true },
      { key: 'images', label: '사진', type: 'images', required: true, hint: '첫 번째 사진이 목록에 보이는 대표 사진입니다. ← → 로 순서를 바꾸거나 [대표로]를 누르세요.' },
      { key: 'body', label: '본문', type: 'rich' },
      { key: 'sort', label: '정렬 순서', type: 'number', hint: '클수록 위에 표시 (보통 0)', half: true },
      { key: 'published', label: '공개', type: 'bool', half: true },
    ],
    beforeSave: (p) => { if (!p.images?.length) return '사진을 1장 이상 올려 주세요'; p.image_path = p.images[0]; },
    afterDelete: (r) => removeMedia([...(r.images ?? []), r.image_path].filter(Boolean)),
  },
  popups: {
    title: '알림·배너', table: 'popups', folder: 'popups', order: [['sort', false], ['id', false]], search: ['title'],
    defaults: { enabled: true, layer: true, sort: 0 },
    columns: [
      { label: '이미지', render: (r) => r.image_path ? `<img class="thumb" src="${esc(mediaUrl(r.image_path))}" alt="" />` : '' },
      { label: '제목', render: (r) => `<b>${esc(r.title)}</b>` },
      { label: '노출 기간', render: (r) => `${r.starts_at ? fmtDT(r.starts_at) : '즉시'} ~ ${r.ends_at ? fmtDT(r.ends_at) : '계속'}` },
      { label: '표시 방식', render: (r) => r.layer ? '알림 카드' : '메인 배너' },
      { label: '상태', render: (r) => { const now = new Date(); const on = r.enabled && (!r.starts_at || new Date(r.starts_at) <= now) && (!r.ends_at || new Date(r.ends_at) > now); return on ? '<span class="chip green">노출중</span>' : '<span class="chip gray">미노출</span>'; } },
    ],
    fields: [
      { key: 'title', label: '제목', type: 'text', required: true },
      { key: 'body', label: '문구', type: 'textarea', hint: '이미지가 없을 때 표시' },
      { key: 'image_path', label: '팝업 이미지', type: 'image', hint: '이미지를 넣으면 이미지 팝업으로 표시' },
      { key: 'link', label: '연결 주소', type: 'text', hint: '사이트 내부는 apply/ 처럼, 외부는 https:// 로 시작 · 공지 글(news/번호/)을 넣으면 그 글의 첨부파일이 받기 버튼으로 표시', half: true },
      { key: 'link_label', label: '버튼 문구', type: 'text', half: true },
      { key: 'starts_at', label: '노출 시작', type: 'datetime', half: true },
      { key: 'ends_at', label: '노출 종료', type: 'datetime', hint: '지나면 자동으로 내려감', half: true },
      { key: 'sort', label: '정렬 순서', type: 'number', half: true },
      { key: 'layer', label: '첫 화면 알림 카드로 띄우기 (끄면 메인 배너 줄에 표시)', type: 'bool', half: true },
      { key: 'enabled', label: '사용', type: 'bool' },
    ],
  },
};

async function listView(key: string) {
  const E = ENTITIES[key];
  setTitle(E.title, `<button class="btn primary" id="new-btn">+ 새로 등록</button>`);
  view.innerHTML = `<div class="toolbar"><input class="input search" type="search" placeholder="검색" id="q" /><span class="grow"></span><span class="muted" id="cnt"></span></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr>${E.columns.map((c) => `<th class="${c.cls ?? ''}">${c.label}</th>`).join('')}</tr></thead><tbody id="rows"><tr><td class="empty-row" colspan="${E.columns.length}">불러오는 중…</td></tr></tbody></table></div>`;
  $('#new-btn').onclick = () => (location.hash = `#/${key}/new`);
  let q = sb.from(E.table).select('*');
  for (const [k, v] of Object.entries(E.where ?? {})) q = q.eq(k, v);
  for (const [col, asc] of E.order) q = q.order(col, { ascending: asc });
  const g = routeGen;
  const { data, error } = await q;
  if (stale(g)) return;
  if (error) return fail(error);
  const rows = data as Row[];
  let page = 1;
  view.insertAdjacentHTML('beforeend', '<nav class="a-pager" id="pager" aria-label="페이지"></nav>');
  const draw = () => {
    const s = ($<HTMLInputElement>('#q').value || '').trim().toLowerCase();
    const list = rows.filter((r) => !s || E.search.some((k) => String(r[k] ?? '').toLowerCase().includes(s)));
    const pg = paginate(list, page, PER_ADMIN); page = pg.page;
    $('#cnt').textContent = `${list.length}건${pg.pages > 1 ? ` · ${pg.page}/${pg.pages}쪽` : ''}`;
    $('#pager').innerHTML = pagerHtml(pg.page, pg.pages);
    $('#rows').innerHTML = list.length
      ? pg.items.map((r) => `<tr data-id="${r.id}">${E.columns.map((c) => `<td class="${c.cls ?? ''}">${c.render(r)}</td>`).join('')}</tr>`).join('')
      : `<tr><td class="empty-row" colspan="${E.columns.length}">등록된 항목이 없습니다.</td></tr>`;
  };
  draw();
  $('#q').addEventListener('input', () => { page = 1; draw(); });
  bindPager($('#pager'), (p) => { page = p; draw(); }, view);
  $('#rows').addEventListener('click', (e) => { const tr = (e.target as HTMLElement).closest<HTMLElement>('tr[data-id]'); if (tr) location.hash = `#/${key}/${tr.dataset.id}`; });
}

async function editView(key: string, id: string) {
  const E = ENTITIES[key];
  let row: Row = { ...(E.defaults ?? {}) };
  if (id !== 'new') {
    const g = routeGen;
    const { data, error } = await sb.from(E.table).select('*').eq('id', id).single();
    if (stale(g)) return;
    if (error) return fail(error);
    row = data;
  }
  setTitle(`${E.title} ${id === 'new' ? '등록' : '수정'}`, `<a class="btn" href="#/${key}">← 목록</a>`);
  const getters: Record<string, () => any> = {};
  const removed: string[] = [];   // 편집 중 뺀 사진 (저장 후 파일 정리)
  view.innerHTML = `<form class="form card" id="edit-form" novalidate></form>`;
  const form = $('#edit-form');
  let rowWrap: HTMLElement | null = null;
  for (const f of E.fields) {
    const el = document.createElement('div');
    el.className = 'field';
    const req = f.required ? ' <span style="color:var(--a-danger)">*</span>' : '';
    const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : '';
    const v = row[f.key];
    const id_ = `f-${f.key}`;
    if (f.type === 'text' || f.type === 'url') { el.innerHTML = `<label for="${id_}">${f.label}${req}</label><input class="input" id="${id_}" type="${f.type === 'url' ? 'url' : 'text'}" ${f.required ? 'required' : ''} value="${esc(v)}" />${hint}`; getters[f.key] = () => ($<HTMLInputElement>(`#${id_}`).value.trim() || null); }
    if (f.type === 'number') { el.innerHTML = `<label for="${id_}">${f.label}</label><input class="input" id="${id_}" type="number" value="${esc(v ?? 0)}" />${hint}`; getters[f.key] = () => Number($<HTMLInputElement>(`#${id_}`).value || 0); }
    if (f.type === 'textarea') { el.innerHTML = `<label for="${id_}">${f.label}${req}</label><textarea class="input" id="${id_}">${esc(v)}</textarea>${hint}`; getters[f.key] = () => ($<HTMLTextAreaElement>(`#${id_}`).value.trim() || null); }
    if (f.type === 'date') { el.innerHTML = `<label for="${id_}">${f.label}</label><input class="input" id="${id_}" type="date" value="${esc(v ?? '')}" />${hint}`; getters[f.key] = () => ($<HTMLInputElement>(`#${id_}`).value || null); }
    if (f.type === 'datetime') { el.innerHTML = `<label for="${id_}">${f.label}</label><input class="input" id="${id_}" type="datetime-local" value="${esc(kst(v) || (f.key === 'published_at' ? kst(new Date().toISOString()) : ''))}" />${hint}`; getters[f.key] = () => fromKst($<HTMLInputElement>(`#${id_}`).value); }
    if (f.type === 'select') { el.innerHTML = `<label for="${id_}">${f.label}${req}</label><select class="input" id="${id_}">${(f.options ?? []).map((o) => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>${hint}`; getters[f.key] = () => $<HTMLSelectElement>(`#${id_}`).value; }
    if (f.type === 'bool') { el.innerHTML = `<label class="switch"><input type="checkbox" id="${id_}" ${v ? 'checked' : ''} /> ${f.label}</label>${hint}`; getters[f.key] = () => $<HTMLInputElement>(`#${id_}`).checked; }
    if (f.type === 'rich') { el.innerHTML = `<span class="lbl">${f.label}</span><div></div>${hint}`; getters[f.key] = richEditor($('div', el), v ?? '', E.folder); }
    if (f.type === 'image') {
      let path: string | null = v ?? null;
      el.innerHTML = `<span class="lbl">${f.label}</span><div class="img-field"><img alt="" ${path ? `src="${esc(mediaUrl(path))}"` : 'hidden'} /><div class="dropzone sm" data-up>이미지를 끌어다 놓거나 <b>클릭해서 선택</b></div><button type="button" class="btn sm danger" data-rm ${path ? '' : 'hidden'}>삭제</button></div>${hint}`;
      const img = $<HTMLImageElement>('img', el);
      makeDropzone($('[data-up]', el), 'image/*', false, async ([file]) => {
        try { toast('업로드 중…'); const r = await upload(file, E.folder); path = r.path; img.src = mediaUrl(path); img.hidden = false; $('[data-rm]', el).hidden = false; toast('업로드 완료'); } catch (er) { fail(er); }
      });
      $('[data-rm]', el).onclick = () => { path = null; img.hidden = true; $('[data-rm]', el).hidden = true; };
      getters[f.key] = () => path;
    }
    if (f.type === 'images') {
      const imgs: string[] = Array.isArray(v) && v.length ? [...v] : row.image_path ? [row.image_path] : [];
      el.innerHTML = `<span class="lbl">${f.label}${req}</span>
        <div class="dropzone" data-dz>사진을 여기로 끌어다 놓거나 <b>클릭해서 선택</b>하세요<br/><small>여러 장을 한 번에 올릴 수 있습니다 · 자동으로 웹용 크기로 줄이고 위치정보(EXIF)를 지웁니다</small></div>
        <div class="thumbs" data-thumbs></div>${hint}`;
      const box = $('[data-thumbs]', el);
      const draw = () => {
        box.innerHTML = imgs.length ? imgs.map((p, i) => `<figure class="thumb-item" data-i="${i}"><img src="${esc(mediaUrl(p))}" alt="${i + 1}번째 사진" loading="lazy" />
          ${i === 0 ? '<span class="cover">대표</span>' : ''}<span class="no">${i + 1}</span>
          <div class="thumb-acts"><button type="button" class="btn sm" data-mv="-1" ${i === 0 ? 'disabled' : ''} aria-label="앞으로">←</button>
          ${i ? '<button type="button" class="btn sm" data-cover>대표로</button>' : ''}
          <button type="button" class="btn sm" data-mv="1" ${i === imgs.length - 1 ? 'disabled' : ''} aria-label="뒤로">→</button>
          <button type="button" class="btn sm danger" data-x aria-label="사진 삭제">✕</button></div></figure>`).join('')
          : '<p class="muted" style="margin:0">아직 올린 사진이 없습니다.</p>';
      };
      draw();
      makeDropzone($('[data-dz]', el), 'image/*', true, async (files) => {
        let n = 0;
        for (const file of files) {
          try { toast(`사진 올리는 중 (${n + 1}/${files.length})`); const r = await upload(file, E.folder); imgs.push(r.path); n++; draw(); } catch (er) { fail(er); }
        }
        toast(`${n}장 추가했습니다 · 저장을 눌러야 반영됩니다`);
      });
      box.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button'); const fig = b?.closest<HTMLElement>('[data-i]');
        if (!b || !fig) return;
        const i = Number(fig.dataset.i);
        if (b.dataset.mv) { const j = i + Number(b.dataset.mv); [imgs[i], imgs[j]] = [imgs[j], imgs[i]]; }
        else if ('cover' in b.dataset) imgs.unshift(imgs.splice(i, 1)[0]);
        else if ('x' in b.dataset) { if (!confirmBox('이 사진을 빼시겠습니까?')) return; removed.push(imgs.splice(i, 1)[0]); }
        draw();
      });
      getters[f.key] = () => [...imgs];
    }
    if (f.type === 'files') {
      let files: { name: string; path: string; size?: number }[] = Array.isArray(v) ? [...v] : [];
      el.innerHTML = `<span class="lbl">${f.label}</span><div class="files-list"></div><div class="dropzone sm" data-up>첨부할 파일을 여기로 끌어다 놓거나 <b>클릭해서 선택</b> (여러 개 가능)</div><span class="hint">PDF, 한글(HWP), 워드, 엑셀, 이미지 · 파일당 20MB 이하</span>`;
      const drawFiles = () => {
        $('.files-list', el).innerHTML = files.map((a, i) => `<div><span>📎 ${esc(a.name)}</span><a class="btn sm" href="${esc(mediaUrl(a.path))}" target="_blank" rel="noopener">보기</a><button type="button" class="btn sm danger" data-i="${i}">삭제</button></div>`).join('');
      };
      drawFiles();
      el.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (b) { files.splice(Number(b.dataset.i), 1); drawFiles(); } });
      makeDropzone($('[data-up]', el), '.pdf,.hwp,.hwpx,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.zip', true, async (picked) => {
        for (const file of picked) {
          try { toast(`업로드 중: ${file.name}`); const r = await upload(file, `${E.folder}/files`, false); files.push({ name: file.name, path: r.path, size: r.size }); drawFiles(); } catch (er) { fail(er); }
        }
        if (picked.length) toast('첨부 완료 · 저장을 눌러야 반영됩니다');
      });
      getters[f.key] = () => files;
    }
    if (f.half) {
      if (!rowWrap) { rowWrap = document.createElement('div'); rowWrap.className = 'row2'; form.append(rowWrap); }
      rowWrap.append(el);
      if (rowWrap.children.length === 2) rowWrap = null;
    } else { rowWrap = null; form.append(el); }
  }
  const acts = document.createElement('div');
  acts.className = 'form-actions';
  acts.innerHTML = `<button class="btn primary" type="submit">저장</button>${id !== 'new' ? '<button class="btn danger" type="button" data-del>삭제</button>' : ''}<a class="btn" href="#/${key}">취소</a>`;
  form.append(acts);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload: Row = { ...(E.where ?? {}) };
    for (const f of E.fields) payload[f.key] = getters[f.key]();
    for (const f of E.fields) if (f.required && (!payload[f.key] || (Array.isArray(payload[f.key]) && !payload[f.key].length))) { toast(`${f.label}을(를) 입력해 주세요`, true); return; }
    const stop = E.beforeSave?.(payload); if (stop) { toast(stop, true); return; }
    if (payload.published_at === null && 'published_at' in payload) delete payload.published_at;
    const btn = $<HTMLButtonElement>('button[type=submit]', form); btn.disabled = true;
    const res = id === 'new' ? await sb.from(E.table).insert(payload).select('id').single() : await sb.from(E.table).update(payload).eq('id', id).select('id').single();
    btn.disabled = false;
    if (res.error) return fail(res.error);
    if (removed.length) await removeMedia(removed.filter((p) => !(payload.images ?? []).includes(p)));
    toast('저장했습니다');
    location.hash = `#/${key}`;
  });
  $('[data-del]', form)?.addEventListener('click', async () => {
    if (!confirmBox('삭제하시겠습니까? 되돌릴 수 없습니다.')) return;
    const { error } = await sb.from(E.table).delete().eq('id', id);
    if (error) return fail(error);
    await E.afterDelete?.(row).catch(() => {});
    toast('삭제했습니다'); location.hash = `#/${key}`;
  });
}

// ---------------------------------------------------------------- pages (인사말·조직도·연혁)
async function pagesView() {
  setTitle('기관소개 페이지', '');
  const g = routeGen;
  const { data, error } = await sb.from('pages').select('*');
  if (stale(g)) return;
  if (error) return fail(error);
  const by = Object.fromEntries((data ?? []).map((p) => [p.slug, p]));
  view.innerHTML = `<div class="form">
    <div class="card"><h2 style="margin:0 0 12px;font-size:16px">회장인사말</h2><div id="ed-greeting"></div><div class="form-actions"><button class="btn primary" data-save="greeting">저장</button></div></div>
    <div class="card"><h2 style="margin:0 0 4px;font-size:16px">조직도</h2><p class="muted" style="margin:0 0 14px">칸을 채우면 홈페이지 조직도가 자동으로 그려집니다. 저장하면 조직도 페이지에 바로 반영됩니다.</p>
      <div class="org-ed">
        <label class="field"><span class="lbl">상위 직책 <small class="muted">(위에서부터 한 줄에 하나 · 예: 회장, 부회장)</small></span><textarea class="input" id="o-line" rows="3"></textarea></label>
        <div class="row2"><label class="field"><span class="lbl">이사회 칸 이름</span><input class="input" id="o-board" placeholder="이사회" /></label>
        <label class="field"><span class="lbl">옆 조직 <small class="muted">(한 줄에 하나 · '감사'가 들어가면 감사 색으로 표시)</small></span><textarea class="input" id="o-side" rows="3"></textarea></label></div>
        <label class="field"><span class="lbl">사무국 칸 이름</span><input class="input" id="o-office" placeholder="사무국" /></label>
        <div class="field"><span class="lbl">부서와 담당 업무</span><div id="o-teams" class="org-teams"></div><div><button type="button" class="btn sm" id="o-add">+ 부서 추가</button></div></div>
        <div class="field"><span class="lbl">미리보기</span><figure class="orgc org-preview" id="o-prev"></figure></div>
      </div><div class="form-actions"><button class="btn primary" data-save="organization">저장</button></div></div>
    <div class="card"><h2 style="margin:0 0 12px;font-size:16px">연혁</h2><div id="history" style="display:grid;gap:12px"></div><div class="form-actions"><button class="btn primary" data-save="history">저장</button></div></div></div>`;
  const get: Record<string, () => string> = {
    greeting: richEditor($('#ed-greeting'), by.greeting?.body ?? '', 'pages'),
  };
  const org = normalizeOrg(by.organization?.data);
  const lines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
  $<HTMLTextAreaElement>('#o-line').value = org.line.join('\n');
  $<HTMLInputElement>('#o-board').value = org.board;
  $<HTMLTextAreaElement>('#o-side').value = org.side.map((x) => x.name).join('\n');
  $<HTMLInputElement>('#o-office').value = org.office;
  const teams = org.teams.map((t) => ({ ...t }));
  const readOrg = (): OrgData => ({
    line: lines($<HTMLTextAreaElement>('#o-line').value), board: $<HTMLInputElement>('#o-board').value.trim(),
    side: lines($<HTMLTextAreaElement>('#o-side').value).map((name) => ({ name, audit: name.includes('감사') })),
    office: $<HTMLInputElement>('#o-office').value.trim(), teams: teams.filter((t) => t.name.trim()).map((t) => ({ name: t.name.trim(), duties: t.duties })),
  });
  const preview = () => { $('#o-prev').innerHTML = orgChartHtml(readOrg()); };
  const drawTeams = () => {
    $('#o-teams').innerHTML = teams.map((t, i) => `<div class="org-team" data-t="${i}"><input class="input" data-k="name" value="${esc(t.name)}" placeholder="부서 이름" aria-label="${i + 1}번째 부서 이름" />
      <textarea class="input" data-k="duties" rows="3" placeholder="담당 업무 (한 줄에 하나)" aria-label="${i + 1}번째 부서 담당 업무">${esc(t.duties.join('\n'))}</textarea>
      <div class="org-team-acts"><button type="button" class="btn sm" data-mv="-1" ${i ? '' : 'disabled'} aria-label="위로">↑</button><button type="button" class="btn sm" data-mv="1" ${i < teams.length - 1 ? '' : 'disabled'} aria-label="아래로">↓</button><button type="button" class="btn sm danger" data-del aria-label="부서 삭제">삭제</button></div></div>`).join('');
    preview();
  };
  drawTeams();
  $('#o-teams').addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement; const tm = teams[Number(t.closest<HTMLElement>('[data-t]')!.dataset.t)];
    if (t.dataset.k === 'name') tm.name = t.value; else tm.duties = lines(t.value);
    preview();
  });
  $('#o-teams').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button'); if (!b) return;
    const i = Number(b.closest<HTMLElement>('[data-t]')!.dataset.t);
    if (b.dataset.mv) { const j = i + Number(b.dataset.mv); [teams[i], teams[j]] = [teams[j], teams[i]]; }
    else if ('del' in b.dataset) { if (!confirmBox(`'${teams[i].name || '이름 없는'}' 부서를 지울까요?`)) return; teams.splice(i, 1); }
    drawTeams();
  });
  $('#o-add').onclick = () => { teams.push({ name: '', duties: [] }); drawTeams(); $<HTMLInputElement>(`[data-t="${teams.length - 1}"] [data-k=name]`).focus(); };
  ['#o-line', '#o-board', '#o-side', '#o-office'].forEach((s) => $(s).addEventListener('input', preview));
  const periods: { key: string; label: string; items: { year: string; events: string[] }[] }[] = by.history?.data?.periods ?? [];
  const drawHistory = () => {
    $('#history').innerHTML = periods.map((p, pi) => `<div class="history-period"><b>${esc(p.label)}</b>
      ${p.items.map((it, ii) => `<div class="history-item"><input class="input" data-p="${pi}" data-i="${ii}" data-k="year" value="${esc(it.year)}" placeholder="2024.03" />
        <textarea class="input" data-p="${pi}" data-i="${ii}" data-k="events" placeholder="한 줄에 한 항목">${esc(it.events.join('\n'))}</textarea>
        <button type="button" class="btn sm danger" data-rm="${pi}:${ii}">삭제</button></div>`).join('')}
      <div><button type="button" class="btn sm" data-add="${pi}">+ 항목 추가</button></div></div>`).join('');
  };
  drawHistory();
  $('#history').addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement; const it = periods[Number(t.dataset.p)].items[Number(t.dataset.i)];
    if (t.dataset.k === 'year') it.year = t.value; else it.events = t.value.split('\n').map((s) => s.trim()).filter(Boolean);
  });
  $('#history').addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.dataset.add) { periods[Number(t.dataset.add)].items.push({ year: '', events: [] }); drawHistory(); }
    if (t.dataset.rm) { const [p, i] = t.dataset.rm.split(':').map(Number); periods[p].items.splice(i, 1); drawHistory(); }
  });
  view.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-save]'); if (!b) return;
    const slug = b.dataset.save!;
    let payload: Row;
    if (slug === 'history') payload = { data: { periods } };
    else if (slug === 'organization') {
      const o = readOrg();
      if (!o.line.length && !o.teams.length) { toast('상위 직책이나 부서를 하나 이상 입력해 주세요', true); return; }
      payload = { data: o };
    } else payload = { body: get[slug]() };
    const { error } = await sb.from('pages').update(payload).eq('slug', slug);
    error ? fail(error) : toast('저장했습니다');
  });
}

// ---------------------------------------------------------------- applications
const STATUS: Record<string, [string, string]> = { new: ['신규', 'orange'], contacted: ['연락 완료', 'green'], confirmed: ['확정', 'green'], cancelled: ['취소', 'gray'] };
async function applicationsView() {
  setTitle('교육 신청서', `<button class="btn" id="csv">엑셀(CSV) 다운로드</button><button class="btn danger" id="purge">보관기간 지난 신청서 파기</button>`);
  view.innerHTML = `<div class="toolbar"><select class="input" id="st" style="width:auto"><option value="">전체 상태</option>${Object.entries(STATUS).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join('')}</select>
    <select class="input" id="ct" style="width:auto"><option value="">전체 분류</option>${applyCategories.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
    <input class="input search" type="search" id="q" placeholder="이름·소속·연락처 검색" /><span class="grow"></span><span class="muted" id="cnt"></span></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>접수일시</th><th>상태</th><th>분류</th><th>성함</th><th>소속</th><th>연락처</th><th class="num">인원</th><th>희망일</th></tr></thead><tbody id="rows"></tbody></table></div>
    <nav class="a-pager" id="pager" aria-label="페이지"></nav><dialog class="a-dlg" id="dlg"></dialog>`;
  let page = 1;
  const g = routeGen;
  const { data, error } = await sb.from('applications').select('*').order('created_at', { ascending: false });
  if (stale(g)) return;
  if (error) return fail(error);
  const rows = data as Row[];
  const filtered = () => {
    const s = $<HTMLInputElement>('#q').value.trim().toLowerCase(), st = $<HTMLSelectElement>('#st').value, ct = $<HTMLSelectElement>('#ct').value;
    return rows.filter((r) => (!st || r.status === st) && (!ct || r.category === ct) && (!s || `${r.name} ${r.organization ?? ''} ${r.tel}`.toLowerCase().includes(s)));
  };
  const draw = () => {
    const list = filtered();
    const pg = paginate(list, page, PER_ADMIN); page = pg.page;
    $('#cnt').textContent = `${list.length}건${pg.pages > 1 ? ` · ${pg.page}/${pg.pages}쪽` : ''}`;
    $('#pager').innerHTML = pagerHtml(pg.page, pg.pages);
    $('#rows').innerHTML = list.length ? pg.items.map((r) => `<tr data-id="${r.id}"><td>${fmtDT(r.created_at)}</td><td><span class="chip ${STATUS[r.status][1]}">${STATUS[r.status][0]}</span></td>
      <td>${esc(r.category)}</td><td><b>${esc(r.name)}</b></td><td>${esc(r.organization)}</td><td>${esc(r.tel)}</td><td class="num">${r.headcount ?? ''}</td><td>${esc(r.preferred_date ?? '')}</td></tr>`).join('')
      : '<tr><td class="empty-row" colspan="8">신청서가 없습니다.</td></tr>';
  };
  draw();
  ['#q', '#st', '#ct'].forEach((s) => $(s).addEventListener('input', () => { page = 1; draw(); }));
  bindPager($('#pager'), (p) => { page = p; draw(); }, view);
  const dlg = $<HTMLDialogElement>('#dlg');
  $('#rows').addEventListener('click', (e) => {
    const tr = (e.target as HTMLElement).closest<HTMLElement>('tr[data-id]'); if (!tr) return;
    const r = rows.find((x) => x.id === Number(tr.dataset.id))!;
    dlg.innerHTML = `<header><h2>${esc(r.name)} · ${esc(r.category)}</h2><button class="btn sm" data-x>닫기</button></header>
      <div class="body"><dl class="kv"><dt>접수일시</dt><dd>${fmtDT(r.created_at)}</dd><dt>소속</dt><dd>${esc(r.organization)}</dd><dt>연락처</dt><dd><a href="tel:${esc(r.tel)}">${esc(r.tel)}</a></dd>
      <dt>이메일</dt><dd>${r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : ''}</dd><dt>예상 인원</dt><dd>${r.headcount ?? ''}</dd><dt>희망 일자</dt><dd>${esc(r.preferred_date ?? '')}</dd><dt>요청사항</dt><dd>${esc(r.message)}</dd></dl>
      <label class="field"><span class="lbl">처리 상태</span><select class="input" id="d-st">${Object.entries(STATUS).map(([k, [l]]) => `<option value="${k}"${k === r.status ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field"><span class="lbl">관리자 메모</span><textarea class="input" id="d-memo">${esc(r.admin_memo)}</textarea></label></div>
      <footer><button class="btn danger" data-del>삭제(파기)</button><span style="flex:1"></span><button class="btn primary" data-save>저장</button></footer>`;
    dlg.showModal();
    $('[data-x]', dlg).onclick = () => dlg.close();
    $('[data-save]', dlg).onclick = async () => {
      const upd = { status: $<HTMLSelectElement>('#d-st', dlg).value, admin_memo: $<HTMLTextAreaElement>('#d-memo', dlg).value || null };
      const { error } = await sb.from('applications').update(upd).eq('id', r.id);
      if (error) return fail(error);
      Object.assign(r, upd); draw(); dlg.close(); toast('저장했습니다'); refreshBadge();
    };
    $('[data-del]', dlg).onclick = async () => {
      if (!confirmBox('이 신청서를 영구 삭제(파기)할까요?')) return;
      const { error } = await sb.from('applications').delete().eq('id', r.id);
      if (error) return fail(error);
      rows.splice(rows.indexOf(r), 1); draw(); dlg.close(); toast('파기했습니다'); refreshBadge();
    };
  });
  $('#csv').onclick = () => {
    const head = ['접수일시', '상태', '분류', '성함', '소속', '연락처', '이메일', '인원', '희망일', '요청사항', '메모'];
    const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = filtered().map((r) => [fmtDT(r.created_at), STATUS[r.status][0], r.category, r.name, r.organization, r.tel, r.email, r.headcount, r.preferred_date, r.message, r.admin_memo].map(q).join(','));
    const blob = new Blob(['﻿' + [head.map(q).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `교육신청서_${daysAgo(0).replaceAll('-', '')}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#purge').onclick = async () => {
    const m = Number(prompt('몇 개월이 지난 신청서를 파기할까요? (개인정보처리방침의 보유기간에 맞게 입력)', '12'));
    if (!m || m < 1) return;
    if (!confirmBox(`${m}개월이 지난 신청서를 모두 영구 삭제합니다. 계속할까요?`)) return;
    const { data, error } = await sb.rpc('purge_applications', { p_months: m });
    if (error) return fail(error);
    toast(`${data}건 파기했습니다`); applicationsView();
  };
}

// ---------------------------------------------------------------- dashboard + stats
function lineChart(days: string[], series: { name: string; color: string; values: number[] }[]) {
  const W = 720, H = 240, P = { l: 36, r: 12, t: 12, b: 26 };
  const max = Math.max(4, ...series.flatMap((s) => s.values));
  const nice = Math.ceil(max / 4) * 4;
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(days.length - 1, 1);
  const y = (v: number) => P.t + (H - P.t - P.b) * (1 - v / nice);
  const grid = [0, 1, 2, 3, 4].map((k) => { const v = (nice / 4) * k; return `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e8eeea" /><text x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#74857c">${v}</text>`; }).join('');
  const ticks = days.map((d, i) => (i % Math.ceil(days.length / 6) === 0 || i === days.length - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#74857c">${d.slice(5).replace('-', '.')}</text>` : '')).join('');
  const lines = series.map((s) => `<path d="${s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`).join('');
  const last = series.map((s) => `<circle cx="${x(days.length - 1)}" cy="${y(s.values.at(-1) ?? 0)}" r="4" fill="${s.color}" stroke="#fff" stroke-width="2" />`).join('');
  const wrap = document.createElement('div');
  wrap.className = 'chart';
  wrap.innerHTML = `<div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join('')}</div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${series.map((s) => s.name).join(', ')} 추이">${grid}${ticks}${lines}${last}
    <line class="xh" y1="${P.t}" y2="${H - P.b}" stroke="#94a3a0" stroke-dasharray="3 3" visibility="hidden" /><rect x="${P.l}" y="${P.t}" width="${W - P.l - P.r}" height="${H - P.t - P.b}" fill="transparent" /></svg><div class="tip"></div>`;
  const svg = $('svg', wrap) as unknown as SVGSVGElement, tip = $('.tip', wrap), xh = svg.querySelector('.xh')!;
  svg.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(days.length - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (days.length - 1))));
    xh.setAttribute('x1', String(x(i))); xh.setAttribute('x2', String(x(i))); xh.setAttribute('visibility', 'visible');
    tip.innerHTML = `<b>${days[i].replaceAll('-', '.')}</b><br/>${series.map((s) => `${s.name} ${s.values[i].toLocaleString()}`).join('<br/>')}`;
    tip.style.left = `${(x(i) / W) * 100}%`; tip.style.top = `${(Math.min(...series.map((s) => y(s.values[i]))) / H) * 100}%`; tip.classList.add('on');
  });
  svg.addEventListener('pointerleave', () => { tip.classList.remove('on'); xh.setAttribute('visibility', 'hidden'); });
  const tbl = `<details class="tbl-view"><summary>표로 보기</summary><table class="tbl"><thead><tr><th>날짜</th>${series.map((s) => `<th class="num">${s.name}</th>`).join('')}</tr></thead><tbody>${days.map((d, i) => `<tr style="cursor:default"><td>${d}</td>${series.map((s) => `<td class="num">${s.values[i]}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
  wrap.insertAdjacentHTML('beforeend', tbl);
  return wrap;
}
function barList(items: [string, number][], unit = '') {
  const max = Math.max(1, ...items.map(([, v]) => v));
  return items.length
    ? `<div class="bars">${items.map(([k, v]) => `<div class="bar-row" title="${esc(k)}: ${v.toLocaleString()}${unit}"><span class="lbl">${esc(k)}</span><span class="track"><span class="fill" style="display:block;width:${(v / max) * 100}%"></span></span><span class="val">${v.toLocaleString()}</span></div>`).join('')}</div>`
    : '<p class="muted">아직 데이터가 없습니다.</p>';
}
const PAGE_NAMES: Record<string, string> = { '/': '홈', '/apply/': '교육신청', '/news/': '안전법령 및 소식', '/about/': '기관 소개', '/about/greeting/': '회장인사말', '/about/history/': '연혁', '/about/organization/': '조직도', '/about/location/': '오시는길', '/community/gallery/': '갤러리', '/community/faq/': '자주찾는질문', '/community/certifications/': 'MOU·인증', '/privacy/': '개인정보처리방침' };
const REF: Record<string, string> = { direct: '직접 접속', search: '검색(네이버·구글 등)', kakao: '카카오톡', sns: 'SNS·블로그', other: '기타 사이트' };
const DEV: Record<string, string> = { desktop: 'PC', mobile: '모바일', tablet: '태블릿' };

async function dashboardView() {
  setTitle('대시보드', `<select class="input" id="range" style="width:auto"><option value="7">최근 7일</option><option value="30" selected>최근 30일</option><option value="90">최근 90일</option></select>`);
  const g = routeGen;
  const render = async () => {
    if (stale(g)) return;
    const n = Number($<HTMLSelectElement>('#range').value);
    const since = daysAgo(n - 1);
    view.innerHTML = '<p class="muted">불러오는 중…</p>';
    const [st, apps, posts, courses] = await Promise.all([
      sb.from('stats_daily').select('day,path,referrer,device,views,visits').gte('day', since),
      sb.from('applications').select('id,status,created_at,category').gte('created_at', new Date(since + 'T00:00:00+09:00').toISOString()),
      sb.from('posts').select('title,views,board').order('views', { ascending: false }).limit(5),
      sb.from('courses').select('title,views').order('views', { ascending: false }).limit(5),
    ]);
    if (stale(g)) return;
    if (st.error) return fail(st.error);
    const rows = st.data ?? [];
    const days = Array.from({ length: n }, (_, i) => daysAgo(n - 1 - i));
    const byDay = (k: 'views' | 'visits') => days.map((d) => rows.filter((r) => r.day === d).reduce((a, r) => a + r[k], 0));
    const sum = (k: 'views' | 'visits', f: (r: any) => boolean = () => true) => rows.filter(f).reduce((a, r) => a + r[k], 0);
    const group = (key: string, names: Record<string, string> = {}) => {
      const m = new Map<string, number>();
      rows.forEach((r: any) => m.set(names[r[key]] ?? r[key], (m.get(names[r[key]] ?? r[key]) ?? 0) + (key === 'path' ? r.views : r.visits)));
      return [...m.entries()].sort((a, b) => b[1] - a[1]);
    };
    const today = daysAgo(0);
    const newApps = (apps.data ?? []).filter((a) => a.status === 'new').length;
    view.innerHTML = `<div class="tiles">
      <div class="tile"><div class="k">오늘 방문</div><div class="v">${sum('visits', (r) => r.day === today).toLocaleString()}</div><div class="d">페이지뷰 ${sum('views', (r) => r.day === today).toLocaleString()}</div></div>
      <div class="tile"><div class="k">기간 방문</div><div class="v">${sum('visits').toLocaleString()}</div><div class="d">최근 ${n}일</div></div>
      <div class="tile"><div class="k">기간 페이지뷰</div><div class="v">${sum('views').toLocaleString()}</div><div class="d">방문당 ${(sum('views') / Math.max(1, sum('visits'))).toFixed(1)}페이지</div></div>
      <div class="tile"><div class="k">기간 교육 신청</div><div class="v">${(apps.data ?? []).length}</div><div class="d"><a href="#/applications">미처리 ${newApps}건 →</a></div></div></div>
      <div class="card chart-card" style="margin-bottom:14px"><h2>방문 추이</h2><p class="sub">방문 = 브라우저 탭에서 처음 연 페이지 수 · 페이지뷰 = 열람한 전체 페이지 수 (IP·쿠키 미수집)</p><div id="trend"></div></div>
      <div class="grid2">
        <div class="card chart-card"><h2>많이 본 페이지</h2><p class="sub">페이지뷰 기준</p>${barList(group('path', PAGE_NAMES).slice(0, 8))}</div>
        <div class="card chart-card"><h2>유입 경로</h2><p class="sub">방문 기준</p>${barList(group('referrer', REF))}</div>
        <div class="card chart-card"><h2>접속 기기</h2><p class="sub">방문 기준</p>${barList(group('device', DEV))}</div>
        <div class="card chart-card"><h2>교육 분류별 신청</h2><p class="sub">최근 ${n}일</p>${barList(Object.entries((apps.data ?? []).reduce((m: Record<string, number>, a) => ((m[a.category] = (m[a.category] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]))}</div>
        <div class="card chart-card"><h2>인기 게시글</h2><p class="sub">누적 조회수</p>${barList((posts.data ?? []).filter((p) => p.views > 0).map((p) => [p.title, p.views]))}</div>
        <div class="card chart-card"><h2>인기 교육과정</h2><p class="sub">누적 조회수</p>${barList((courses.data ?? []).filter((p) => p.views > 0).map((p) => [p.title, p.views]))}</div>
      </div>`;
    $('#trend').append(lineChart(days, [{ name: '방문', color: '#12805a', values: byDay('visits') }, { name: '페이지뷰', color: '#e8710a', values: byDay('views') }]));
  };
  $('#range').addEventListener('change', render);
  render();
}

// ---------------------------------------------------------------- admins & account
async function adminsView() {
  setTitle('관리자 계정', '');
  const g = routeGen;
  const { data, error } = await sb.from('admins').select('*').order('created_at');
  if (stale(g)) return;
  if (error) return fail(error);
  const owner = me?.role === 'owner';
  view.innerHTML = `<div class="tbl-wrap" style="margin-bottom:16px"><table class="tbl"><thead><tr><th>이메일</th><th>역할</th><th>등록일</th><th></th></tr></thead><tbody>
    ${(data ?? []).map((a) => `<tr style="cursor:default"><td>${esc(a.email)}</td><td><span class="chip ${a.role === 'owner' ? 'green' : ''}">${a.role}</span></td><td>${fmtDate(a.created_at)}</td>
    <td>${owner && a.user_id !== me?.id ? `<button class="btn sm danger" data-rv="${a.user_id}">권한 해제</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
    ${owner ? `<div class="card form"><h2 style="margin:0;font-size:16px">관리자 추가</h2>
      <p class="muted" style="margin:0">① Supabase 대시보드 → Authentication → Users → <b>Add user</b>로 계정을 만든 뒤 ② 아래에 그 이메일을 입력하세요. (공개 회원가입은 막혀 있습니다)</p>
      <div class="row2"><input class="input" id="ad-email" type="email" placeholder="email@example.com" /><select class="input" id="ad-role"><option value="admin">admin (전체 관리)</option><option value="editor">editor</option><option value="owner">owner (관리자 관리 가능)</option></select></div>
      <div><button class="btn primary" id="ad-add">권한 부여</button></div></div>` : '<p class="muted">관리자 추가·해제는 owner 계정만 할 수 있습니다.</p>'}`;
  $('#ad-add')?.addEventListener('click', async () => {
    const { data: r, error } = await sb.rpc('grant_admin', { p_email: $<HTMLInputElement>('#ad-email').value, p_role: $<HTMLSelectElement>('#ad-role').value });
    if (error) return fail(error);
    if (r === 'not_found') return toast('해당 이메일의 계정이 없습니다. 먼저 Supabase에서 사용자를 만들어 주세요.', true);
    toast('권한을 부여했습니다'); adminsView();
  });
  view.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-rv]'); if (!b || !confirmBox('이 관리자의 권한을 해제할까요?')) return;
    const { error } = await sb.rpc('revoke_admin', { p_user: b.dataset.rv });
    error ? fail(error) : (toast('해제했습니다'), adminsView());
  });
}

async function accountView() {
  setTitle('내 계정·보안', '');
  const g = routeGen;
  const { data: f } = await sb.auth.mfa.listFactors();
  if (stale(g)) return;
  const totp = (f?.totp ?? []).filter((x) => x.status === 'verified');
  view.innerHTML = `<div class="form">
    <div class="card form"><h2 style="margin:0;font-size:16px">비밀번호 변경</h2>
      <input class="input" id="pw1" type="password" placeholder="새 비밀번호 (10자 이상)" autocomplete="new-password" />
      <input class="input" id="pw2" type="password" placeholder="새 비밀번호 확인" autocomplete="new-password" />
      <div><button class="btn primary" id="pw-save">변경</button></div></div>
    <div class="card form"><h2 style="margin:0;font-size:16px">2단계 인증 (OTP)</h2>
      ${totp.length ? `<p><span class="chip green">사용 중</span> 로그인 시 인증 앱 코드가 필요합니다.</p><div><button class="btn danger" id="mfa-off" data-id="${totp[0].id}">2단계 인증 해제</button></div>`
        : `<p class="muted" style="margin:0">Google Authenticator 등 인증 앱으로 로그인 보안을 강화합니다. <b>관리자 계정에는 사용을 권장합니다.</b></p><div><button class="btn primary" id="mfa-on">설정 시작</button></div><div id="mfa-setup"></div>`}
    </div></div>`;
  $('#pw-save').onclick = async () => {
    const a = $<HTMLInputElement>('#pw1').value, b = $<HTMLInputElement>('#pw2').value;
    if (a.length < 10) return toast('10자 이상 입력해 주세요', true);
    if (a !== b) return toast('비밀번호가 일치하지 않습니다', true);
    const { error } = await sb.auth.updateUser({ password: a });
    error ? fail(error) : toast('비밀번호를 변경했습니다');
  };
  $('#mfa-off')?.addEventListener('click', async (e) => {
    if (!confirmBox('2단계 인증을 해제할까요?')) return;
    const { error } = await sb.auth.mfa.unenroll({ factorId: (e.currentTarget as HTMLElement).dataset.id! });
    error ? fail(error) : (toast('해제했습니다'), accountView());
  });
  $('#mfa-on')?.addEventListener('click', async () => {
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: `admin-${Date.now()}` });
    if (error) return fail(error);
    $('#mfa-setup').innerHTML = `<p>인증 앱으로 QR을 스캔한 뒤 6자리 코드를 입력하세요.</p><img class="qr" src="${data.totp.qr_code}" alt="OTP QR 코드" />
      <p class="muted" style="font-size:12.5px">QR 스캔이 안 되면 키 입력: <code>${esc(data.totp.secret)}</code></p>
      <div class="row2"><input class="input" id="mfa-code" inputmode="numeric" placeholder="123456" /><button class="btn primary" id="mfa-verify">확인</button></div>`;
    $('#mfa-verify').onclick = async () => {
      const { error: er } = await sb.auth.mfa.challengeAndVerify({ factorId: data.id, code: $<HTMLInputElement>('#mfa-code').value.trim() });
      er ? fail(er) : (toast('2단계 인증을 설정했습니다'), accountView());
    };
  });
}

// ---------------------------------------------------------------- router & auth
async function refreshBadge() {
  const { count } = await sb.from('applications').select('id', { count: 'exact', head: true }).eq('status', 'new');
  const b = $('#nav-new'); b.textContent = String(count ?? 0); b.hidden = !count;
}
async function route() {
  const [, key = 'dashboard', id] = (location.hash || '#/dashboard').split('/');
  $$('.a-side a[href^="#/"]').forEach((a) => (a.getAttribute('href') === `#/${key}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $('.a-shell').classList.remove('nav-open');
  routeGen++;
  const fresh = view.cloneNode(false) as HTMLElement; // 이전 화면의 이벤트 리스너 제거
  view.replaceWith(fresh);
  view = fresh;
  try {
    if (key === 'dashboard') await dashboardView();
    else if (key === 'applications') await applicationsView();
    else if (key === 'pages') await pagesView();
    else if (key === 'admins') await adminsView();
    else if (key === 'account') await accountView();
    else if (ENTITIES[key]) await (id ? editView(key, id) : listView(key));
    else location.hash = '#/dashboard';
  } catch (e) { fail(e); }
  scrollTo(0, 0);
}

function showLogin(msg = '') {
  $('#a-app').hidden = true; $('#a-login').hidden = false; $('#login-msg').textContent = msg;
}
async function needMfa() {
  const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  return data?.nextLevel === 'aal2' && data.currentLevel !== 'aal2';
}
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showLogin();
  if (await needMfa()) { showLogin('인증 앱의 6자리 코드를 입력하세요.'); $('#mfa-field').hidden = false; return; }
  const { data: adm } = await sb.from('admins').select('role,email').eq('user_id', session.user.id).maybeSingle();
  if (!adm) { await sb.auth.signOut(); return showLogin('관리자 권한이 없는 계정입니다.'); }
  me = { id: session.user.id, email: adm.email, role: adm.role };
  $('#me-email').textContent = `${adm.email} (${adm.role})`;
  $('#a-login').hidden = true; $('#a-app').hidden = false;
  refreshBadge();
  route();
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target as HTMLFormElement);
  const btn = $<HTMLButtonElement>('button[type=submit]', e.target as HTMLElement); btn.disabled = true;
  $('#login-msg').textContent = '';
  try {
    if (!$('#mfa-field').hidden) {
      const { data: fs } = await sb.auth.mfa.listFactors();
      const factor = fs?.totp?.find((x) => x.status === 'verified');
      if (!factor) throw new Error('등록된 인증 수단이 없습니다.');
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code: String(f.get('code') ?? '').trim() });
      if (error) throw new Error('인증 코드가 올바르지 않습니다.');
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) });
      if (error) throw new Error('이메일 또는 비밀번호가 올바르지 않습니다.');
    }
    await boot();
  } catch (er: any) { $('#login-msg').textContent = er.message; }
  btn.disabled = false;
});
$('#logout').addEventListener('click', async () => { await sb.auth.signOut(); location.hash = ''; showLogin('로그아웃했습니다.'); });
$('#nav-toggle').addEventListener('click', () => $('.a-shell').classList.toggle('nav-open'));
addEventListener('hashchange', () => me && route());
boot();
