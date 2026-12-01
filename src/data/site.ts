/**
 * 사이트 전역 데이터.
 * 원본 sef.kr 홈페이지에서 확인된 정보만 기본값으로 넣었다.
 * 내용 수정은 이 파일만 고치면 전체 페이지에 반영된다.
 */

export const org = {
  name: '국민안전교육진흥회',
  nameEn: 'Safety Education Foundation',
  slogan: '안전은 생명! 아는 만큼 안전합니다.',
  address: '부산광역시 동래구 사직로 55-32, 사직실내체육관 202호',
  tel: '051-501-1961',
  fax: '051-501-1962',
  email: 'sys7@hanmail.net',
  kakao: 'https://pf.kakao.com/_XSnnu',
  since: 2023,
};

/** 메인 '공인 기관' 영역 (원본 sec3) */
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
  tone: 'blue' | 'orange' | 'teal' | 'violet';
  summary: string;
  audience: string[];
  /** 교육신청 폼에서 미리 선택될 분류 */
  applyCategory?: string;
  /** 외부 플랫폼 연계 사업 */
  external?: { label: string; href: string };
};

/** 주요사업 (원본 sub02_01 ~ sub02_07) */
export const programs: Program[] = [
  {
    slug: 'first-aid',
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
    title: '어린이놀이시설 안전관리자 교육',
    short: '놀이시설 안전관리',
    icon: 'playground',
    tone: 'teal',
    summary: '어린이놀이시설 안전관리자를 대상으로 하는 안전관리 교육입니다.',
    audience: ['어린이놀이시설 안전관리자'],
    applyCategory: '어린이놀이시설 안전관리자 교육',
  },
  {
    slug: 'water-safety',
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
    title: '자원봉사 1365',
    short: '자원봉사 1365',
    icon: 'handHeart',
    tone: 'orange',
    summary: '1365 자원봉사포털과 연계한 안전 분야 자원봉사 활동입니다.',
    audience: ['청소년', '일반 시민'],
    external: { label: '1365 자원봉사포털 바로가기', href: 'https://www.1365.go.kr' },
  },
];

/** 교육신청 분류 (원본 sub03_01 category 목록) */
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

/** 메인 바로가기 카드 (원본 sec2-right) */
export const quickLinks = [
  { title: '교육신청', desc: '국민안전교육진흥회의 다양한 교육들을 만나보세요', href: 'apply/', icon: 'clipboard', tone: 'orange' },
  { title: '안전법령 및 소식', desc: '안전법령 및 소식을 알려드려요', href: 'news/', icon: 'scale', tone: 'blue' },
  { title: '갤러리', desc: '안전교육의 현장들을 둘러보아요', href: 'community/gallery/', icon: 'image', tone: 'teal' },
  { title: '자주찾는질문', desc: '국민안전교육진흥회의 모든 질문들을 알려드려요', href: 'community/faq/', icon: 'help', tone: 'violet' },
] as const;

/**
 * 팝업존 / 레이어 팝업.
 * enabled=false 로 끄거나 항목을 추가하면 된다. image 는 public/ 기준 경로.
 */
export const popups = [
  {
    id: 'renewal-2026',
    enabled: true,
    title: '홈페이지가 새롭게 단장했습니다',
    body: '더 빠르고 편리해진 국민안전교육진흥회 홈페이지에서 교육 신청과 소식을 확인하세요.',
    cta: { label: '교육신청 바로가기', href: 'apply/' },
  },
];

/**
 * 안전법령 및 소식 게시판 데이터.
 * 새 글은 배열 맨 앞에 추가. link 가 있으면 외부 원문으로 연결된다.
 */
export const news = [
  {
    id: 1,
    type: '법령',
    title: '재난 및 안전관리 기본법',
    date: '2026-11-26',
    summary: '재난 및 안전관리 체계의 기본이 되는 법률입니다. 국가법령정보센터에서 최신 조문을 확인하세요.',
    link: 'https://www.law.go.kr/법령/재난및안전관리기본법',
  },
  {
    id: 2,
    type: '법령',
    title: '어린이놀이시설 안전관리법',
    date: '2026-11-26',
    summary: '어린이놀이시설 안전관리자 교육 등 관련 의무사항이 규정된 법률입니다.',
    link: 'https://www.law.go.kr/법령/어린이놀이시설안전관리법',
  },
  {
    id: 3,
    type: '법령',
    title: '수상에서의 수색·구조 등에 관한 법률',
    date: '2026-11-26',
    summary: '수상구조사 자격 등 수상 수색·구조에 관한 사항을 규정한 법률입니다.',
    link: 'https://www.law.go.kr/법령/수상에서의수색ㆍ구조등에관한법률',
  },
  {
    id: 4,
    type: '법령',
    title: '학교안전사고 예방 및 보상에 관한 법률',
    date: '2026-11-26',
    summary: '학교 안전교육 및 학교안전사고 예방에 관한 사항을 규정한 법률입니다.',
    link: 'https://www.law.go.kr/법령/학교안전사고예방및보상에관한법률',
  },
  {
    id: 5,
    type: '소식',
    title: '국민안전교육진흥회 홈페이지 리뉴얼 안내',
    date: '2026-11-26',
    summary: '모바일 환경과 접근성을 개선한 새 홈페이지를 오픈했습니다. 교육 신청은 [교육신청] 메뉴를 이용해 주세요.',
  },
];

/** 자주찾는질문 – 원본에서 확인 가능한 정보 기준 */
export const faqs = [
  {
    q: '교육은 어떻게 신청하나요?',
    a: '상단 메뉴의 [교육신청]에서 원하는 교육 분류를 선택하고 신청서를 작성해 주세요. 전화(051-501-1961)나 카카오톡 채널로도 문의하실 수 있습니다.',
  },
  {
    q: '어떤 교육을 운영하나요?',
    a: '구조 및 응급처치교육, 교직원 대상 직무연수, 어린이놀이시설 안전관리자 교육, 수상안전 교육, 분야별 전문가 양성교육 등을 운영하며, 꿈길(교육부)·자원봉사 1365와 연계한 활동도 진행합니다.',
  },
  {
    q: '단체(학교·기관) 교육도 가능한가요?',
    a: '교육신청서의 [인원]과 [요청사항]에 단체 정보를 적어 보내 주시면 담당자가 확인 후 연락드립니다.',
  },
  {
    q: '문의는 어디로 하면 되나요?',
    a: '전화 051-501-1961, 팩스 051-501-1962, 이메일 sys7@hanmail.net 또는 카카오톡 채널로 문의해 주세요.',
  },
  {
    q: '사무실 위치는 어디인가요?',
    a: '부산광역시 동래구 사직로 55-32, 사직실내체육관 202호입니다. [기관소개 > 오시는길]에서 지도 바로가기를 이용하실 수 있습니다.',
  },
];

/**
 * 갤러리 – public/images/gallery/ 에 사진을 넣고 아래 배열에 추가하면 노출된다.
 * 예) { src: 'images/gallery/2026-cpr.jpg', title: '교직원 응급처치 교육', date: '2026-05-01' }
 */
export const gallery: { src: string; title: string; date: string }[] = [];

/**
 * 교육 과정 게시판 (원본 sub03_01.php?boardid=edu 목록).
 * 원본 sef.kr에서 확인된 항목만 넣었다. 상세 본문(detail)은 원본 '내용보기' 자료를 받으면 채운다.
 */
export type Course = {
  id: number;
  category: string;
  branch: string;
  title: string;
  period: string;
  apply: string;
  place: string;
  capacity: string;
  detail?: string;
};
export const courses: Course[] = [
  {
    id: 5,
    category: '교직원 대상 구조 및 응급처치 교육',
    branch: '국민안전교육진흥회(중부)',
    title: '중부지역_교직원 대상 구조 및 응급처치 교육 안내(서울,경기,강원,충청)',
    period: '2024-09-03~2032-07-01',
    apply: '2024-09-03~2032-07-01',
    place: '신청인 지정장소 및 학교',
    capacity: '기수별 00명',
  },
  {
    id: 3,
    category: '교직원 대상 구조 및 응급처치 교육',
    branch: '국민안전교육진흥회(남부)',
    title: '남부지역_교직원 대상 구조 및 응급처치 교육',
    period: '2024-06-27~2064-06-30',
    apply: '2024-06-27~2080-12-31',
    place: '학교',
    capacity: '기수별 00명',
  },
];

/** 연혁 – 원본은 3개 기간 페이지(sub01_03_01~03). 원본 자료를 받으면 items 를 채운다. */
export const history: { key: string; label: string; items: { year: string; events: string[] }[] }[] = [
  { key: '2021', label: '2021 – 현재', items: [] },
  { key: '2016', label: '2016 – 2020', items: [] },
  { key: '2009', label: '2009 – 2015', items: [] },
];
