import { productIcon } from '../lib/product-icons.mjs';
import retiredProducts from './retired-products.json';

// 정본 제품 데이터 (T-260723-061) — 랜딩(index)·제품(products) 페이지 공통 소스.
//   제품 개수·공개 브릿지 버전을 여기 한 곳에서만 관리하고, 두 페이지가 빌드타임에
//   파생한다(length·버전 파생). 손으로 박은 상수의 스테일 재발방지 — T-260722-012 phase1
//   근본패턴(스테일=하드코딩 상수에서만 발생)의 잔여 축(제품개수·브릿지버전) 마무리.

// T-261220-028: 회사 목록(kangdaejong-com catalog.json status)에 맞춰 남는 앱만 둔다.
export const apps = [
  {
    name: '메모요', ...productIcon('memoyo'), status: 'iOS LIVE',
    desc: '생각날 때 바로 적는 메모장.',
    links: [
      { label: 'App Store', url: 'https://apps.apple.com/kr/app/id6762068073?pt=128771490&ct=workshop&mt=8' },
    ],
  },
  {
    name: '노래찾기', ...productIcon('noraechatgi'), status: 'iOS LIVE',
    desc: '버튼 한 번으로 주변 음악의 제목과 가수를 찾아요.',
    links: [
      { label: 'App Store', url: 'https://apps.apple.com/kr/app/id6820080312?pt=128771490&ct=workshop&mt=8' },
    ],
  },
];

export const saas = [
  {
    id: 'cheotireum',
    name: '첫이름',
    ...productIcon('cheotireum'),
    // T-261220-028: 회사 목록 platforms = web. 토스·스토어 주소는 두지 않는다.
    status: '작명서 웹 1,000원',
    desc: '사주와 부족한 오행, 한자 뜻풀이와 발음·획수를 함께 살펴 가족이 고르는 아기 이름 작명서예요.',
    links: [
      { label: '웹에서 시작하기', url: 'https://cheotireum.kangdaejong.com/' },
      { label: '무료 샘플', url: 'https://cheotireum.kangdaejong.com/sample-report' },
      { label: '한자 확인', url: 'https://cheotireum.kangdaejong.com/hanja-check' },
    ],
  },
  {
    name: '2027 신년 토정비결',
    ...productIcon('tojeong'),
    status: '웹',
    desc: '띠별 한 줄은 무료, 생일을 넣은 1년 풀이는 1,000원이에요.',
    links: [
      { label: '웹에서 시작하기', url: 'https://tojeong.kangdaejong.com/' },
    ],
  },
  {
    name: '모여요',
    ...productIcon('moyeoyo'),
    status: '웹',
    desc: '모일 장소와 시간을 지도에서 함께 정해요.',
    links: [
      { label: '웹에서 시작하기', url: 'https://moyeoyo.kangdaejong.com/' },
    ],
  },
];

// 공개 브릿지 버전 단일 소스 — status 문구·release URL 을 여기서 파생해 페이지 간 drift 를 없앤다.
// (버전 자체의 실 릴리스 대조는 별도 게이트 몫 — 잔여, PR 본문 참조.)
const grokRepo = 'https://github.com/ssamssae/grok-telegram-bridge';
const codexRepo = 'https://github.com/ssamssae/codex-telegram-bridge';
const claudeRepo = 'https://github.com/ssamssae/claude-telegram-bridge';
const cursorRepo = 'https://github.com/ssamssae/cursor-telegram-bridge';
const localRepo = 'https://github.com/ssamssae/local-telegram-bridge';
const grokbotRepo = 'https://github.com/ssamssae/grokbot-telegram-bridge';
export const bridges = {
  grok: { version: '0.5.3', repo: grokRepo },
  codex: { version: '0.9.9', repo: codexRepo },
  claude: { version: '0.14.2', repo: claudeRepo },
  cursor: { version: '0.4.2', repo: cursorRepo },
  local: { version: '0.2.0', repo: localRepo },
  grokbot: { version: '0.1.0', repo: grokbotRepo },
} as const;

// T-261129-019: Jarvis Mac 은 뺐다(11/03 오프보딩, 저장소 비공개라 GitHub 링크 404) → retired-products.json 「종료」 묶음.
export const tools = [
  {
    name: '입타 (Ipta)', ...productIcon('ipta'), status: 'Mac · Windows · 오픈소스',
    desc: 'Mac · Windows용 한국어 음성 입력. 받아쓰기는 내 컴퓨터에서 처리하고, AI 문장 다듬기는 선택해서 사용해요.',
    links: [
      // T-261129-019: 최신 릴리스 = Mac v0.1.31·Windows v0.1.30(2026-11-29 gh release list 실측, 회사 홈 /ipta/ 와 같음).
      { label: 'Mac 다운로드', url: 'https://github.com/ssamssae/ipta/releases/tag/v0.1.31' },
      { label: 'Windows 다운로드', url: 'https://github.com/ssamssae/ipta/releases/tag/v0.1.30' },
      { label: '사용 안내', url: 'https://kangdaejong.com/ipta/' },
    ],
  },
  {
    // T-261129-019: 회사 홈 정본의 쉬운 글 검사기 카드와 같은 설명·주소. 소스는 공개하지 않은 크롬 확장이다.
    name: '쉬운 글 검사기', ...productIcon('easy-writing'), status: '크롬 확장 · 무료 · 광고 없음',
    desc: '긴 문장·어려운 말·겹친 피동·영어 낱말을 찾아 쉬운 한국어로 고치게 도와줘요. 글은 이 컴퓨터 밖으로 보내지 않아요.',
    links: [
      { label: '크롬 웹스토어에서 받기', url: 'https://chromewebstore.google.com/detail/annognjibpjomgopeakkbcnbabgpbpol' },
    ],
  },
  {
    name: 'Grok Telegram Bridge', ...productIcon('bridge-grok'), status: '오픈소스 · 공개 배포',
    desc: '텔레그램으로 자기 컴퓨터의 Grok 세션을 부리는 브릿지. Claude·Codex·Cursor·Local 브릿지의 형제 도구예요.',
    links: [
      { label: 'GitHub', url: bridges.grok.repo },
      { label: 'Release', url: `${bridges.grok.repo}/releases/latest` },
    ],
  },
  {
    name: 'Codex Telegram Bridge', ...productIcon('bridge-codex'), status: '오픈소스 · 공개 배포',
    desc: 'Codex CLI REPL을 텔레그램에서 제어하는 전용 브릿지. 텍스트·이미지·영상·음성·파일 입력, 진행보고, reasoning mirror, typing recovery를 지원해요.',
    links: [
      { label: 'GitHub', url: bridges.codex.repo },
      { label: 'Release', url: `${bridges.codex.repo}/releases/latest` },
    ],
  },
  {
    name: 'Claude Telegram Bridge', ...productIcon('bridge-claude'), status: '오픈소스 · 공개 배포',
    desc: 'Claude Code live tmux 세션을 텔레그램으로 연결하는 전용 브릿지. claude -p 없이 세션 주입·transcript 추출·미디어 local_path 전달로 동작해요.',
    links: [
      { label: 'GitHub', url: bridges.claude.repo },
      { label: 'Release', url: `${bridges.claude.repo}/releases/latest` },
    ],
  },
  {
    name: 'Cursor Telegram Bridge', ...productIcon('bridge-cursor'), status: '오픈소스 · 공개 배포',
    desc: '이미 떠 있는 Cursor TUI 세션을 텔레그램으로 연결하는 전용 브릿지. 긴 턴 대기, 모델 선택, 승인 버튼을 폰에서 다뤄요.',
    links: [
      { label: 'GitHub', url: bridges.cursor.repo },
      { label: 'Release', url: `${bridges.cursor.repo}/releases/latest` },
    ],
  },
  {
    name: 'Local Telegram Bridge', ...productIcon('bridge-local'), status: '오픈소스 · 공개 배포',
    desc: '로컬 Ollama·LM Studio 모델을 텔레그램과 터미널의 같은 대화로 연결하는 브릿지. 모델별 기록·clear·재시작 복구를 지원해요.',
    links: [
      { label: 'GitHub', url: bridges.local.repo },
      { label: 'Release', url: `${bridges.local.repo}/releases/latest` },
    ],
  },
  {
    name: 'Grok Bot Telegram Bridge', ...productIcon('bridge-grokbot'), status: '오픈소스 · 공개 배포',
    desc: '텔레그램으로 그록봇 앱의 봇 하나와 대화하는 브릿지. 텔레그램 글은 루틴 웹훅으로 넘기고, 봇의 답은 앱의 대화 기록에서 읽어 돌려줘요. 화면 자동화를 쓰지 않아요.',
    links: [
      { label: 'GitHub', url: bridges.grokbot.repo },
      { label: 'Release', url: `${bridges.grokbot.repo}/releases/latest` },
    ],
  },
];

// T-261222-039: 토스 미니앱은 「테란」 하나다. 「문 연 약국」 미니앱은 2027-01-22 에 닫히고 약국은 테란 안의 칸이라 웹 도구로 옮겼다(대종님 2026-12-23).
//   첫이름·토정·모여요는 웹 주소로 카탈로그 카드에 두고, 내린 미니앱은 retired-products.json 으로 옮긴다.
//   주소 칸 이름이 url 이 아니라 href 인 것은 뉴스레터 링크 허용 목록(nl-product-links)이 카탈로그 카드 링크만 담기 때문이다.
export const miniApps = [
  { ...productIcon('terran'), name: '듬뿍', desc: '계산기와 서류 도구를 한곳에 모았어요.', href: 'https://tossminiapp.com/d/terran' },
];

export const webTools = [
  { id: 'yakguk', name: '문 연 약국', desc: '사는 곳을 고르면 지금·일요일·밤에 여는 약국이 나와요. 「듬뿍」 안에 있어요.', href: 'https://terran.kangdaejong.com/yakguk/?src=kdj-tools' },
  { id: 'yeonmal', name: '연말정산 미리 계산기 2026', desc: '연봉과 올해 쓴 돈을 넣으면 2027년 1월 연말정산 환급·추가 납부를 미리 계산해요.', href: 'https://yeonmal.kangdaejong.com/?src=kdj-tools' },
  { id: 'toejik', name: '퇴직금 계산기 2026', desc: '입사일과 최근 3개월 세전 월급을 넣으면 예상 퇴직금을 계산해요.', href: 'https://toejik.kangdaejong.com/?src=kdj-tools' },
  { id: 'calendar', name: '2027 달력 만들기', desc: '공휴일·대체공휴일·음력을 넣은 2027년 달력을 A4·탁상 크기 그림이나 PDF로 받아 인쇄해요.', href: 'https://calendar.kangdaejong.com/?src=kdj-tools' },
  { id: 'jibang', name: '지방 만들기', desc: '관계와 본관·성씨만 고르면 제사·차례에 쓰는 지방을 실제 크기 PDF로 만들어요.', href: 'https://jibang.kangdaejong.com/?src=kdj-tools' },
  { id: 'docbox', name: '신분증 가리개', desc: '신분증·등본 사진의 주민번호 뒷자리를 가리고 「제출용」 표시를 넣어 저장해요.', href: 'https://docbox.kangdaejong.com/?src=kdj-tools' },
  { id: 'talkyear', name: '우리 방 결산', desc: '카톡 대화 파일을 넣으면 사람별 말 수·자주 쓴 말·시간대를 보여 주고 올해 결산 카드를 만들어요.', href: 'https://talkyear.kangdaejong.com/?src=kdj-tools' },
  { id: 'alba', name: '알바 급여 계산기', desc: '시급제 알바의 근태·주휴수당·세금 3.3%를 넣어 급여를 계산해요. 데이터는 이 브라우저에만 남아요.', href: 'https://kangdaejong.com/alba/?src=kdj-tools' },
];

// T-261220-028: 카탈로그에서는 내렸지만 지난 뉴스레터 본문의 스토어 링크 hop 은 유지한다.
export const newsletterRetiredLinks = [
  { url: 'https://apps.apple.com/kr/app/id6764308678?pt=128771490&ct=workshop&mt=8' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.hanjul' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.simple_memo_app' },
  { url: 'https://apps.apple.com/kr/app/id6762072499?pt=128771490&ct=workshop&mt=8' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.dutchpay' },
  { url: 'https://apps.apple.com/kr/app/id6762100639?pt=128771490&ct=workshop&mt=8' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.yakmukja' },
  { url: 'https://apps.apple.com/kr/app/id6769037337?pt=128771490&ct=workshop&mt=8' },
  { url: 'https://play.google.com/store/apps/details?id=com.ssamssae.mini_expense' },
  { url: 'https://apps.apple.com/kr/app/id6811111727?pt=128771490&ct=workshop&mt=8' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.ireonayo' },
  { url: 'https://apps.apple.com/kr/app/id6812609143?pt=128771490&ct=workshop&mt=8' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.stillhere' },
  { url: 'https://apps.apple.com/kr/app/id6816725770?pt=128771490&ct=workshop&mt=8' },
  { url: 'https://play.google.com/store/apps/details?id=com.woorisai.our_sai' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.halilyo' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.moyeoyo' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.tongyeokyo' },
  { url: 'https://play.google.com/store/apps/details?id=com.ssamssae.malhaejwo' },
  { url: 'https://apps.apple.com/kr/app/id6791480413?pt=128771490&ct=workshop&mt=8' },
  { url: 'https://play.google.com/store/apps/details?id=com.daejongkang.cheotireum' },
];

export const ebooks = [];
export { retiredProducts };

export const productCounts = {
  apps: apps.length, tools: tools.length, saas: saas.length, ebooks: ebooks.length,
  total: apps.length + tools.length + saas.length + ebooks.length,
};
