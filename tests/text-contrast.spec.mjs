// T-261224-037: 작업장의 종류별 쪽에서 보이는 글자마다 바탕과의 대비를 잰다.
// 실행: npm run build 뒤 dist 를 띄우고 WORKSHOP_PREVIEW_URL=<주소> npx playwright test tests/text-contrast.spec.mjs
// 색은 브라우저 캔버스로 읽는다. 글자로 뜯어 읽으면 `color(srgb 1 1 1 / 0.7)` 꼴을 놓쳐 결함 0 으로 잘못 나온다.
import { expect, test } from '@playwright/test';

const base = process.env.WORKSHOP_PREVIEW_URL || 'http://localhost:8772';
const paths = [
  '/',
  '/issues.html/',
  '/dead-ends.html/',
  '/notes/dead-ends/2026-05-05-rail-booking-playwright-bot-detection/',
  '/dead-ends/detail.html?slug=2026-05-05-rail-booking-playwright-bot-detection',
  '/worklog/',
  '/insights/',
  '/newsletter/',
  '/system/',
  '/lab/',
  '/how-i-use-ai/',
];
// 회사 공용 파랑(--accent)·흐린 글자색이 연한 바탕 위에서 3.9~4.4 로 나와 4.5 에 못 미치는 곳이 남아 있다.
// 그 색의 원본은 회사 홈이라 여기서 못 고친다. 그래서 실패 선은 3 으로 두고, 4.5(큰 글자 3) 미달은 쪽마다 출력한다.
const FAIL_BELOW = 3;
const FIRST_CARD = '.issue-card.primary, .dead-card.primary'; // 이번에 고친 카드는 4.5 를 그대로 지킨다.

// 돌려주는 값: measured = 잰 글자, unmeasured = 바탕이 그림·그러데이션 등이라 못 잰 글자(통과로 세지 않는다).
const measure = (page) => page.evaluate((firstCard) => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const rgba = (css) => {
    if (cache.has(css)) return cache.get(css);
    // 못 읽는 색을 넣으면 fillStyle 이 앞 값 그대로 남는다. 앞 값을 둘로 바꿔 봐서 못 읽은 것을 가려낸다.
    const seen = ['#010203', '#040506'].map((sentinel) => { ctx.fillStyle = sentinel; ctx.fillStyle = css; return ctx.fillStyle; });
    if (seen[0] !== seen[1]) throw new Error(`색을 읽지 못했다: ${css}`);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    cache.set(css, [r, g, b, a / 255]);
    return cache.get(css);
  };
  const over = (top, under) => {
    const a = top[3] + under[3] * (1 - top[3]);
    if (!a) return [0, 0, 0, 0];
    return [...[0, 1, 2].map((i) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a), a];
  };
  const luminance = (c) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const v = c[i] / 255;
    return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }, 0);
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const hex = (c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  const parentOf = (el) => el.assignedSlot || el.parentElement || (el.getRootNode() instanceof ShadowRoot ? el.getRootNode().host : null);

  const media = [];
  const measured = [];
  const unmeasured = [];

  // 글자색과 바탕색을 안쪽부터 바깥쪽으로 쌓는다. opacity 는 그 칸의 글자와 바탕에 함께 걸린다.
  const record = (el, text, colorCss, rect, style) => {
    const where = `${el.tagName.toLowerCase()}${[...el.classList].slice(0, 2).map((name) => `.${name}`).join('')}`;
    const sample = text.replace(/\s+/g, ' ').trim().slice(0, 40);
    const skip = (why) => unmeasured.push({ where, sample, why });
    if (el instanceof SVGElement) return skip('SVG 글자');
    let fg = rgba(colorCss);
    let bg = [0, 0, 0, 0];
    for (let node = el; node; node = parentOf(node)) {
      const s = getComputedStyle(node);
      if (s.filter !== 'none' || s.mixBlendMode !== 'normal') return skip('필터·섞기');
      if (bg[3] < 0.999 && s.backgroundImage !== 'none') return skip('바탕 그림·그러데이션');
      const layer = rgba(s.backgroundColor);
      fg = over(fg, layer);
      bg = over(bg, layer);
      const opacity = Number(s.opacity);
      fg = [...fg.slice(0, 3), fg[3] * opacity];
      bg = [...bg.slice(0, 3), bg[3] * opacity];
    }
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    if (media.some((m) => !m.el.contains(el) && x > m.left && x < m.right && y > m.top && y < m.bottom)) return skip('그림과 겹침');
    fg = over(fg, [255, 255, 255, 1]);
    bg = over(bg, [255, 255, 255, 1]);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (Number(style.fontWeight) >= 700 && size >= 18.66);
    measured.push({ where, sample, ratio: Math.floor(contrast(fg, bg) * 100) / 100, need: large ? 3 : 4.5, fg: hex(fg), bg: hex(bg), size, first: !!el.closest(firstCard) });
  };

  const seen = (rect) => rect.width > 1 && rect.height > 1 && rect.right + scrollX > 0 && rect.bottom + scrollY > 0;
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: false });
  // 화면 읽기 도구만 읽는 1px 글자(.sr-only 류)는 눈에 보이지 않는다.
  const hiddenForEyes = (el) => {
    for (let node = el; node; node = parentOf(node)) {
      const s = getComputedStyle(node);
      if (s.position === 'absolute' && (s.clip === 'rect(0px, 0px, 0px, 0px)' || s.clipPath === 'inset(50%)')) return true;
    }
    return false;
  };
  const readable = /[\p{L}\p{N}]/u; // 가운뎃점·화살표처럼 글자도 숫자도 없는 장식은 빼고 잰다.

  const elements = [];
  const collect = (root) => root.querySelectorAll('*').forEach((el) => {
    elements.push(el);
    if (el.shadowRoot) collect(el.shadowRoot);
  });
  collect(document);
  for (const el of elements) if (/^(img|video|canvas|picture|iframe)$/i.test(el.tagName) && shown(el)) {
    const { left, right, top, bottom } = el.getBoundingClientRect();
    media.push({ el, left, right, top, bottom });
  }
  for (const el of elements) {
    if (/^(script|style|noscript|template|title|option)$/i.test(el.tagName) || !shown(el) || hiddenForEyes(el)) continue;
    const style = getComputedStyle(el);
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !readable.test(node.data)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = [...range.getClientRects()].find(seen);
      if (rect) record(el, node.data, style.webkitTextFillColor, rect, style);
    }
    if (el.matches('input, textarea') && el.placeholder && !el.value && seen(el.getBoundingClientRect())) {
      const hint = getComputedStyle(el, '::placeholder');
      record(el, el.placeholder, hint.webkitTextFillColor, el.getBoundingClientRect(), hint);
    }
    for (const pseudo of ['::before', '::after']) {
      const s = getComputedStyle(el, pseudo);
      if (/^"/.test(s.content) && readable.test(s.content) && s.display !== 'none' && seen(el.getBoundingClientRect())) {
        if (s.backgroundImage !== 'none' || rgba(s.backgroundColor)[3] > 0) unmeasured.push({ where: `${el.tagName.toLowerCase()}${pseudo}`, sample: s.content, why: '바탕 있는 꾸밈 글자' });
        else record(el, s.content, s.webkitTextFillColor, el.getBoundingClientRect(), s);
      }
    }
  }
  return { measured, unmeasured };
}, FIRST_CARD);

const line = (item) => `${item.ratio} (기준 ${item.need}) ${item.where} 「${item.sample}」 글자 ${item.fg} 바탕 ${item.bg} ${item.size}px`;
const failing = (items) => items.filter((item) => item.ratio < (item.first ? item.need : FAIL_BELOW)).map(line);
const countBy = (items, key) => [...items.reduce((sum, item) => sum.set(key(item), (sum.get(key(item)) || 0) + 1), new Map())].map(([name, n]) => `${name} ×${n}`);

// 색이 서서히 바뀌는 도중에 재면 옛 색이 나온다. 전환을 끄고 끝난 색을 잰다.
const open = async (page, path) => {
  const response = await page.goto(base + path);
  expect(response.status(), path).toBe(200);
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
  await expect(page.locator('#view .loading')).toHaveCount(0); // 옛 상세 쪽은 글을 받아 와서 그린다.
  await page.evaluate(() => document.fonts.ready.then(() => null));
};

for (const width of [390, 1440]) for (const path of paths) test(`글자 대비 ${path} (폭 ${width})`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await open(page, path);
  const { measured, unmeasured } = await measure(page);
  const low = measured.filter((item) => item.ratio < item.need);
  console.log([
    `[대비] ${path} 폭 ${width}: 잰 글자 ${measured.length} · 기준 미달 ${low.length} · 못 잰 글자 ${unmeasured.length}`,
    ...countBy(low, (item) => `${item.ratio} ${item.where} 글자 ${item.fg} 바탕 ${item.bg}`).map((text) => `  미달 ${text}`),
    ...countBy(unmeasured, (item) => `${item.why} ${item.where}`).map((text) => `  못 잼 ${text}`),
  ].join('\n'));
  expect(measured.length, '잰 글자가 너무 적다 — 쪽이 비었거나 검사가 글자를 못 찾았다').toBeGreaterThan(20);
  expect(failing(measured), path).toEqual([]);
});

// 첫 카드의 등급은 날마다 바뀐다. 색이 따로 없는 등급(low·unknown)과 마우스를 올린 때도 읽혀야 한다.
for (const [path, selector] of [['/issues.html/', '.issue-card.primary'], ['/dead-ends.html/', '.dead-card.primary']]) {
  test(`첫 카드는 등급이 바뀌거나 마우스를 올려도 읽힌다 ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, path);
    const card = page.locator(selector);
    await expect(card).toHaveCount(1);
    await card.locator('.badge-row span').evaluateAll((els) => els.forEach((el) => el.classList.remove('severity-high', 'severity-medium', 'recurrence-high', 'recurrence-medium')));
    for (const state of ['그대로', '마우스 올림']) {
      if (state === '마우스 올림') await card.hover();
      const inCard = (await measure(page)).measured.filter((item) => item.first);
      console.log(`[첫 카드] ${path} ${state}: 바탕 ${inCard[0]?.bg} ${inCard.map((item) => `${item.where} ${item.ratio}`).join(' · ')}`);
      expect(inCard.length, state).toBeGreaterThanOrEqual(4);
      expect(failing(inCard), state).toEqual([]);
    }
  });
}

// 자를 먼저 잰다: 답을 아는 글자로 이 검사가 결함을 놓치지 않는지 본다.
test('재는 법: 투명한 글자색·겹친 투명도·그림 바탕을 바르게 가려낸다', async ({ page }) => {
  // 답이 정해진 시험용 색이라 공용 색 변수를 쓰지 않는다(회사 색이 바뀌어도 답은 그대로다).
  await page.setContent([
    '<body style="margin:0;background:#fff;font:16px sans-serif">', // tokens:fixed
    '<p style="background:rgb(234,241,254);color:color(srgb 1 1 1 / 0.7)">가 흰 글자</p>', // tokens:fixed
    '<p style="color:#000">나 검은 글자</p>',
    '<div style="background:#000;opacity:.5"><p style="color:#fff">다 반투명 칸</p></div>', // tokens:fixed
    '<p style="background:linear-gradient(#000,#fff);color:#fff">라 그러데이션</p>', // tokens:fixed
    '<p style="color:#949494;font-size:24px">마 큰 글자</p>',
    '<p style="display:none;color:#fff">바 숨은 글자</p>', // tokens:fixed
  ].join(''));
  const { measured, unmeasured } = await measure(page);
  expect(measured.map(({ sample, ratio, need }) => [sample[0], ratio, need])).toEqual([
    ['가', 1.09, 4.5], ['나', 21, 4.5], ['다', 3.97, 4.5], ['마', 3.03, 3],
  ]);
  expect(unmeasured.map(({ sample, why }) => [sample[0], why])).toEqual([['라', '바탕 그림·그러데이션']]);
  expect(failing(measured)).toHaveLength(1);
});
