// T-261224-007: 긴 코드 이름이 쪽 전체나 카드·요약 칸을 옆으로 밀지 않는다.
// 실행: npm run build 뒤 dist 를 띄우고 WORKSHOP_PREVIEW_URL=<주소> npx playwright test tests/mobile-overflow.spec.mjs
import { expect, test } from '@playwright/test';

const base = process.env.WORKSHOP_PREVIEW_URL || 'http://localhost:8772';
const LONG = 'daily_worklog_newsletter·daily_public_publisher·daily_public_watchdog/TELEGRAM_BOT_TOKEN';
const paths = [
  '/issues.html/',
  '/notes/knowhow/2026-05-08-3way-agent-telegram-routing/',
  // 같은 틀(ArticleFrame)을 쓰는 다른 쪽
  '/notes/knowhow/2026-04-27-telegram-bot-api-raw-id/',
  '/notes/issues/2026-12-20-newsletter-gap-stale-repost/',
  '/notes/issues/2026-05-14-rotate-token-channel-mode-dead/',
  '/notes/dead-ends/2026-05-05-rail-booking-playwright-bot-detection/',
  '/worklog/2026-12-23_v100/',
];

// 칸 안에서 굴리는 것은 코드·표만 허용한다. 카드와 요약은 글이라 줄을 바꿔야 한다.
const measure = (page) => page.evaluate(() => ({
  page: document.documentElement.scrollWidth - innerWidth,
  boxes: [...document.querySelectorAll('.issue-card, .reading-summary')]
    .filter((el) => el.scrollWidth > el.clientWidth + 1)
    .map((el) => `${el.className} ${el.scrollWidth}/${el.clientWidth}`),
}));

for (const width of [390, 768, 1080]) test(`긴 코드 이름이 옆으로 넘치지 않는다 (폭 ${width})`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  for (const path of paths) {
    const response = await page.goto(base + path);
    expect(response.status(), path).toBe(200);
    await page.evaluate(() => document.fonts.ready.then(() => null));
    expect(await measure(page), path).toEqual({ page: 0, boxes: [] });
  }
});

// 최근 카드는 글이 쌓이면 바뀌므로, 긴 이름을 직접 넣어 칸의 규칙 자체를 고정한다.
test('카드와 요약은 어떤 긴 이름이 와도 줄을 바꾼다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, selector] of [[paths[0], '.issue-card p'], [paths[1], '.reading-summary']]) {
    await page.goto(base + path);
    const found = await page.locator(selector).evaluateAll((els, text) => els.map((el) => { el.textContent = text; }).length, LONG);
    expect(found, selector).toBeGreaterThan(0);
    expect(await measure(page), path).toEqual({ page: 0, boxes: [] });
  }
});
