import { test, expect } from '@playwright/test';
// T-261213-076: 작업장 KO·EN 전환. 대종님 12/13 「기록 탭으로 가니까 가로세로가 넓어졌어 회사탭이랑 다르게 그리고 ko en 없어 여기도」.
// 머리말 KO·EN 단추 → 화면 글이 영어, 다른 쪽으로 옮겨도 EN 유지, 글 본문은 한국어 그대로 + 「Korean only」 안내, 폭은 회사 홈과 같은 1080px.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver(() => { const d = document.getElementById('mb-notice'); if (d && d.open) d.close(); })
      .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  });
});

test('KO·EN toggle switches the workshop to English and keeps it across pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const header = page.locator('mb-header');
  await expect(header.locator('.lang-button[data-lang="en"]')).toBeVisible();
  expect(Math.round((await header.locator('.inner').boundingBox()).width)).toBe(1080);
  await header.locator('.lang-button[data-lang="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(header.locator('.links a').first()).toHaveText('Products');
  await expect(page.locator('main h1').first()).not.toContainText(/[가-힣]/);
  await page.goto('/system/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('main h1').first()).not.toContainText(/[가-힣]/);
  await page.goto('/worklog/2026-12-10_v100/');
  await expect(page.locator('.lang-ko-only')).toBeVisible();
  await expect(page.locator('.lang-ko-only')).toHaveText('This post is available in Korean only.');
  await expect(page.locator('.prose')).toContainText(/[가-힣]/);
  await header.locator('.lang-button[data-lang="ko"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await expect(page.locator('.lang-ko-only')).toBeHidden();
  await expect(header.locator('.links a').first()).toHaveText('제품');
});
