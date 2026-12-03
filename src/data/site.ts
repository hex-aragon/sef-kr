/**
 * 사이트 전역 설정 (기관 정보, 메뉴, 사업 소개).
 * 게시글·교육과정·팝업·갤러리 등 운영 콘텐츠는 관리자 화면(DB)에서 관리한다.
 */

export const org = {
  name: '국민안전교육진흥회',
  nameEn: 'Public Safety Education Association',
  slogan: '안전은 생명! 아는 만큼 안전합니다.',
  address: '부산광역시 동래구 사직로 55-32, 사직실내체육관 202호',
  tel: '051-501-1961',
  fax: '051-501-1962',
  email: 'sys7@hanmail.net',
  kakao: 'https://pf.kakao.com/_XSnnu',
  since: 2023,
  /** 어린이놀이시설 안전관리자 사이버교육센터 */
  cyber: 'https://www.psea.kr/',
};

/**
 * 카카오맵 JavaScript 키 (공개용 값, developers.kakao.com → 내 애플리케이션 → 앱 키).
 * 비워 두면 '약도' 방식으로 표시된다. 키를 넣으면 카카오맵 API 지도로 바뀐다.
 * 키 발급 후 [플랫폼 → Web] 에 사이트 도메인을 등록해야 지도가 뜬다.
 */
export const kakaoMapKey = '';

/** 메인 '공인 기관' 영역 */
export const designations = [
  { icon: 'school', title: '교육부 산하 비영리 민간단체' },
  { icon: 'shield', title: '행정안전부 안전관리 지원기관' },
  { icon: 'lifebuoy', title: '국가자격 수상구조사 교육기관' },
  { icon: 'award', title: '교육부 우수교육기부 진로체험기관' },
] as const;

export type Program = {
  slug: string;
  title: string;
  short: string;
  icon: string;
  /** 사업 아이콘 (public/brand/icons) */
  img?: string;
  tone: 'blue' | 'orange' | 'teal' | 'violet';
  summary: string;
  audience: string[];
  /** 교육신청 폼에서 미리 선택될 분류 */
  applyCategory?: string;
  /** 외부 플랫폼 연계 사업 */
  external?: { label: string; href: string; note?: string };
};

/** 주요사업 */
export const programs: Program[] = [
  {
    slug: 'first-aid',
    img: 'brand/icons/p2.png',
    title: '구조 및 응급처치교육',
    short: '구조·응급처치',
    icon: 'heartPulse',
    tone: 'orange',
    summary: '위급한 순간, 내 곁의 생명을 지킬 수 있도록 구조 및 응급처치 역량을 기르는 교육입니다.',
    audience: ['교직원', '기관·단체', '일반 시민'],
    applyCategory: '교직원 대상 구조 및 응급처치 교육',
  },
  {
    slug: 'teacher-training',
    img: 'brand/icons/p1.png',
    title: '교직원 대상 직무연수',
    short: '교직원 직무연수',
    icon: 'school',
    tone: 'blue',
    summary: '학교 현장의 안전을 책임지는 교직원을 위한 안전 분야 직무연수입니다.',
    audience: ['유·초·중·고 교직원'],
    applyCategory: '특수분야 직무연수',
  },
  {
    slug: 'playground',
    img: 'brand/icons/p3.png',
    title: '어린이놀이시설 안전관리자 교육',
    short: '놀이시설 안전관리',
    icon: 'playground',
    tone: 'teal',
    summary: '어린이놀이시설 안전관리자를 대상으로 하는 안전관리 교육입니다.',
    audience: ['어린이놀이시설 안전관리자'],
    applyCategory: '어린이놀이시설 안전관리자 교육',
    external: { label: '사이버교육센터 바로가기', href: 'https://www.psea.kr/', note: '온라인 사이버교육은 국민안전교육진흥회 사이버교육센터에서 수강할 수 있습니다.' },
  },
  {
    slug: 'water-safety',
    img: 'brand/icons/p4.png',
    title: '수상안전 교육',
    short: '수상안전',
    icon: 'waves',
    tone: 'blue',
    summary: '물놀이·수상 활동 중 사고를 예방하고 대처하는 방법을 배우는 수상안전 교육입니다.',
    audience: ['학생', '교직원', '일반 시민'],
    applyCategory: '수상안전 교육',
  },
  {
    slug: 'expert',
    img: 'brand/icons/p5.png',
    title: '분야별 전문가 양성교육',
    short: '전문가 양성',
    icon: 'award',
    tone: 'violet',
    summary: '안전 분야별 전문 인력을 양성하는 교육 과정입니다.',
    audience: ['안전 분야 종사자', '예비 전문가'],
    applyCategory: '분야별 전문가 양성교육',
  },
  {
    slug: 'ggoomgil',
    img: 'brand/icons/p6.png',
    title: '꿈길(교육부)',
    short: '꿈길 진로체험',
    icon: 'compass',
    tone: 'teal',
    summary: '교육부 진로체험 지원 플랫폼 꿈길과 연계한 안전 분야 진로체험 프로그램입니다.',
    audience: ['초·중·고 학생'],
    external: { label: '꿈길 바로가기', href: 'https://www.ggoomgil.go.kr' },
  },
  {
    slug: 'volunteer',
    img: 'brand/icons/p7.png',
    title: '자원봉사 1365',
    short: '자원봉사 1365',
    icon: 'handHeart',
    tone: 'orange',
    summary: '1365 자원봉사포털과 연계한 안전 분야 자원봉사 활동입니다.',
    audience: ['청소년', '일반 시민'],
    external: { label: '1365 자원봉사포털 바로가기', href: 'https://www.1365.go.kr' },
  },
];

/** 교육신청 분류 */
/** 갤러리 게시판 분류 (관리자 > 갤러리에서 선택) */
export const galleryCategories = ['교육 현장', '행사·협약', '기타'];

export const applyCategories = [
  '어린이놀이시설 안전관리자 교육',
  '교직원 대상 구조 및 응급처치 교육',
  '해양경찰청 수상구조사 사전교육',
  '수상안전 교육',
  '분야별 전문가 양성교육',
  '특수분야 직무연수',
  '자율연수',
];

export type NavItem = { label: string; href: string; children: { label: string; href: string }[] };

/** 전체 메뉴 (GNB) */
export const nav: NavItem[] = [
  {
    label: '기관소개',
    href: 'about/',
    children: [
      { label: '소개', href: 'about/' },
      { label: '회장인사말', href: 'about/greeting/' },
      { label: '연혁', href: 'about/history/' },
      { label: '조직도', href: 'about/organization/' },
      { label: '오시는길', href: 'about/location/' },
    ],
  },
  {
    label: '주요사업',
    href: `programs/${programs[0].slug}/`,
    children: programs.map((p) => ({ label: p.title, href: `programs/${p.slug}/` })),
  },
  {
    label: '교육신청',
    href: 'apply/',
    children: applyCategories.map((c) => ({ label: c, href: `apply/?category=${encodeURIComponent(c)}` })),
  },
  {
    label: '안전법령 및 소식',
    href: 'news/',
    children: [{ label: '안전법령 및 소식', href: 'news/' }],
  },
  {
    label: '커뮤니티',
    href: 'community/gallery/',
    children: [
      { label: '갤러리', href: 'community/gallery/' },
      { label: '자주찾는질문', href: 'community/faq/' },
      { label: 'MOU체결, 인증 및 지정서 내역', href: 'community/certifications/' },
    ],
  },
];

/** 메인 바로가기 카드 */
export const quickLinks = [
  { title: '교육신청', desc: '국민안전교육진흥회의 다양한 교육들을 만나보세요', href: 'apply/', icon: 'clipboard', tone: 'orange' },
  { title: '안전법령 및 소식', desc: '안전법령 및 소식을 알려드려요', href: 'news/', icon: 'scale', tone: 'blue' },
  { title: '갤러리', desc: '안전교육의 현장들을 둘러보아요', href: 'community/gallery/', icon: 'image', tone: 'teal' },
  { title: '자주찾는질문', desc: '국민안전교육진흥회의 모든 질문들을 알려드려요', href: 'community/faq/', icon: 'help', tone: 'violet' },
] as const;

/**
 * 검색엔진 등록 정보.
 * 각 서비스에서 발급받은 값을 넣으면 사이트에 자동 반영된다(빈 값이면 출력하지 않음).
 *  - naver: 네이버 서치어드바이저 > 사이트 등록 > HTML 태그 방식의 content 값
 *  - google: Google Search Console > HTML 태그 방식의 content 값
 *  - daum: 다음 웹마스터도구 PIN 코드 (robots.txt 에 기록됨)
 */
export const seo = {
  naver: '',
  google: '',
  daum: '',
  keywords: ['국민안전교육진흥회', '안전교육', '응급처치교육', '심폐소생술 교육', '교직원 직무연수', '어린이놀이시설 안전관리자 교육', '수상안전 교육', '수상구조사', '자율연수', '부산 안전교육'],
};

/** 조직도 */
export const orgChart = {
  line: ['회장', '부회장'],
  board: '이사회',
  side: [{ name: '운영위원회' }, { name: '감사', audit: true }],
  office: '사무국장',
  teams: [
    { name: '관리부', duties: ['총무', '인사', '경리/회계'] },
    { name: '교육팀', duties: ['평생주기별 교육', '구조 및 응급처치', '전문 CPR 체계화'] },
    { name: '수상안전팀', duties: ['수상구조사 교육', '인명구조요원', '수상안전강사 양성'] },
    { name: '어린이놀이시설 관리부', duties: ['어린이놀이시설 안전관리자 교육', '어린이 안전교육', '어린이놀이시설 안전점검'] },
    { name: '자원봉사팀', duties: ['SAFE안전봉사단', '365안전캠페인', '안전지도자 육성 및 투입'] },
  ],
};
