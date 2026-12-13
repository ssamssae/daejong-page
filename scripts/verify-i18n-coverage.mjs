// verify-i18n-coverage.mjs — 작업장 KO·EN 전환 검사 (T-261213-076).
// 대종님 12/13 「기록 탭으로 가니까 … ko en 없어 여기도」. 회사 홈(kangdaejong-com scripts/verify-i18n-coverage.mjs)과 같은 규칙:
//   1) 공용 머리말이 있는 쪽은 KO·EN 단추(lang-toggle)를 가진다.
//   2) 단추가 있는 쪽의 한글(글·aria-label 류 속성·탭 제목·설명)은 전부 영어 사전(src/data/i18n-en.json)에 있다.
//      숫자는 {n} 틀로 찾는다(「전체 301편」 → 「전체 {n}편」). 날짜(「2026년 12월 13일」)는 모양으로 바뀐다.
//   3) 글 본문·글 제목·기록 모음은 번역하지 않는다 — data-i18n-skip 안은 보지 않는다.
//      글 쪽(「This post is available in Korean only.」)은 탭 제목·설명도 글 제목이라 보지 않는다.
//   4) 사전 값에 한글이 없고, {n} 개수가 키와 같다.
//   5) 스크립트가 나중에 써 넣는 문구(DYNAMIC)도 사전에 있다.
// 실패하면: 빠진 한글을 src/data/i18n-en.json 에 「"한국어": "English"」로 넣는다. 글처럼 번역하지 않을 자리면 그 요소에 data-i18n-skip 을 단다.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'parse5';

const DIST = process.argv[2] || 'dist';
const dict = JSON.parse(fs.readFileSync('src/data/i18n-en.json', 'utf8'));
const HANGUL = /[가-힣]/;
const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'template']);
const ATTRS = ['aria-label', 'alt', 'title', 'label', 'data-quote', 'data-scene', 'placeholder'];
const KO_DATE = /^(\d{4})년 (\d{1,2})월 (\d{1,2})일$/;
const NUM = /\d[\d,.]*/g;
const POST_MARK = 'This post is available in Korean only.';
// 스크립트가 만드는 문구(SiteSearch·Archive·catalog·Footer·ProductExamples·ListSearch·knowhow·skills·habits).
const DYNAMIC = [
  '{n}개의 기록', '{n}개의 제품', '복사했어요', '주소 복사', '이미지를 불러오지 못했어요. 아래 원본 링크로 열어주세요.', '이미지를 불러오는 중…',
  '해당하는 글이 없어요.', '{n}개 중 {n}개를 보여 줘요.', '{n}개 글을 찾았어요.', '찾는 중', '검색 색인을 불러오지 못했어요.',
  '{n} / {n}개', '{n} / {n}건', '검색 결과가 없어요. 검색어를 줄이거나 초기화해 보세요.', '인사이트', '뉴스레터', '작업일지', '글',
  // 시세판(public/sise/*.js)
  '조회 완료 {n} {n} {n} {n}:{n}:{n} · KRW · 자동 갱신 없음', '조회 실패 · 현재 가격 미확인', '코인 시세를 불러오지 못했어요 (네트워크/요청제한). 잠시 후 새로고침하세요.', '환율을 불러오지 못했어요 (네트워크). 잠시 후 새로고침하세요.', '기준일 {n}-{n}-{n} · ECB', '원', '🇺🇸 미국 달러', '🇯🇵 일본 엔', '🇪🇺 유로', '🇨🇳 중국 위안', '+ 추가', '삭제',
];

const norm = (text) => text.replace(/\s+/g, ' ').trim();
const covered = (text) => Object.hasOwn(dict, text) || KO_DATE.test(text) || Object.hasOwn(dict, text.replace(NUM, '{n}'));
const titleCovered = (text) => covered(text) || text.split(' — ').every((part) => covered(part));

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
})(DIST);

const errors = [];
const missing = new Map(); // 한글 → 처음 본 쪽
let checked = 0;
for (const file of files) {
  const rel = '/' + path.relative(DIST, file);
  const html = fs.readFileSync(file, 'utf8');
  const header = html.match(/<mb-header\b[^>]*>/);
  if (!header) continue;
  // 레이아웃 밖 정적 쪽(public/privacy*.html·dead-ends/detail.html)은 이 검사의 대상이 아니다 — Astro 레이아웃만 단추를 단다.
  if (!/data-astro-cid|astro-island|\/_astro\//.test(html)) continue;
  if (!/\blang-toggle\b/.test(header[0])) { errors.push(`${rel}: 공용 머리말에 KO·EN 단추(lang-toggle)가 없다`); continue; }
  checked++;
  const post = html.includes(POST_MARK);
  const note = (text) => { if (text && HANGUL.test(text) && !covered(text) && !missing.has(text)) missing.set(text, rel); };
  (function visit(node, skip) {
    if (node.nodeName === '#text') { if (!skip) note(norm(node.value)); return; }
    const tag = node.tagName;
    const attrs = node.attrs || [];
    if (tag === 'title') {
      const text = norm((node.childNodes || []).map((c) => c.value || '').join(''));
      if (!post && HANGUL.test(text) && !titleCovered(text) && !missing.has(text)) missing.set(text, rel);
      return;
    }
    if (tag === 'meta' && !post && attrs.some((a) => a.name === 'name' && a.value === 'description')) {
      note(norm(attrs.find((a) => a.name === 'content')?.value || ''));
    }
    const nextSkip = skip || SKIP_TAGS.has(tag) || attrs.some((a) => a.name === 'data-i18n-skip');
    if (!nextSkip && tag !== 'mb-header' && tag !== 'mb-footer') for (const a of attrs) if (ATTRS.includes(a.name)) note(norm(a.value));
    for (const child of node.childNodes || []) visit(child, nextSkip);
    if (node.content) visit(node.content, nextSkip);
  })(parse(html), false);
}

for (const key of DYNAMIC) if (!Object.hasOwn(dict, key)) errors.push(`스크립트 문구가 사전에 없다: ${key}`);
for (const [key, value] of Object.entries(dict)) {
  if (key.startsWith('__')) continue;
  if (typeof value !== 'string' || !value.trim()) errors.push(`사전 값이 비었다: ${key}`);
  else if (HANGUL.test(value)) errors.push(`사전 값에 한글이 있다: ${key} → ${value}`);
  else if ((key.match(/\{n\}/g) || []).length !== (value.match(/\{n\}/g) || []).length) errors.push(`{n} 개수가 다르다: ${key} → ${value}`);
}
for (const [text, rel] of missing) errors.push(`사전에 없는 한글 (${rel}): ${text}`);

if (checked === 0) errors.push(`${DIST}: 검사한 쪽이 0개다 — 빌드 결과를 확인한다`);
if (errors.length) {
  console.error(`i18n coverage: ${errors.length}건 실패 (${checked}쪽 검사)`);
  for (const line of errors.slice(0, 80)) console.error(' - ' + line);
  if (errors.length > 80) console.error(` … 그 밖 ${errors.length - 80}건`);
  console.error('고치는 법: src/data/i18n-en.json 에 "한국어": "English" 를 넣는다(숫자는 {n}). 글처럼 번역하지 않을 자리면 그 요소에 data-i18n-skip 을 단다.');
  process.exit(1);
}
console.log(`i18n coverage: ${checked}쪽 · 사전 ${Object.keys(dict).length}개 — 남은 한글 0`);
