import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

test('randompick privacy page matches the current app (AdMob banner, remove-ads purchase, on-device storage)', async ({ page }) => {
  const sourcePath = path.resolve('public', 'privacy-randompick.html');
  const source = fs.readFileSync(sourcePath, 'utf8');

  expect(source).toContain('숫자 6개를 한 번에 5세트');
  expect(source).toContain('개인정보를 수집하지 않습니다');
  expect(source).toContain('Google AdMob');
  expect(source).toContain('배너 광고');
  expect(source).toContain('광고를 없애는 1회성 인앱 구매');
  expect(source).toContain('외부 서버로 보내지 않습니다');
  // T-261204-070 에서 지운 거짓 문장(광고·분석 SDK 없음)이 다시 들어오면 실패한다.
  expect(source).not.toContain('광고, 분석 SDK');
  expect(source).not.toContain('회차별 통계');
  expect(source).not.toContain('추천 번호');

  const builtPath = path.resolve('dist', 'privacy-randompick.html');
  await page.goto(pathToFileURL(builtPath).href);
  await expect(page.getByRole('heading', { name: '행운번호 생성기 개인정보 처리방침' })).toBeVisible();
  await expect(page.getByText('숫자 6개를 한 번에 5세트', { exact: false })).toBeVisible();

  const screenshotDir = path.resolve('test-results', 'privacy-randompick');
  fs.mkdirSync(screenshotDir, { recursive: true });
  await page.screenshot({
    path: path.join(screenshotDir, 'privacy-randompick.png'),
    fullPage: true,
  });
  console.log(`screenshot:path=${screenshotDir}`);
});
