// 광고·「광고 제거」 인앱 구매가 있는 다섯 앱의 공개 개인정보 처리방침이
// 실제 앱이 하는 일(AdMob 광고 + 광고 제거 1회성 인앱 구매)을 빠짐없이 적는지 본다.
// 스토어(애플 5.1.1 · 플레이 사용자 데이터 정책)는 방침이 앱의 실제 처리를 다 적기를 요구한다.
// (T-261204-056)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => fs.readFileSync(path.join(root, 'public', name), 'utf8');

// stores = 앱 안에서 「광고 제거」 구매 줄이 보이는 마켓.
//   both    — iOS·안드로이드 모두 구매 줄이 보인다.
//   android — iOS 설정 화면은 구매·복원 줄을 숨긴다(App Store Connect 에 상품 없음).
// interstitial = 전면 광고 코드가 있는 앱.
const apps = [
  { file: 'privacy-hankeup.html', stores: 'android', interstitial: false },
  { file: 'privacy-mini-expense.html', stores: 'both', interstitial: true },
  { file: 'privacy-yakmukja.html', stores: 'both', interstitial: false },
  { file: 'privacy-wordyo.html', stores: 'android', interstitial: false },
  { file: 'privacy-pomodoro.html', stores: 'android', interstitial: false },
];

// <h2>제목</h2> 부터 다음 <h2> 앞까지.
function section(html, title) {
  const start = html.indexOf(`<h2>${title}</h2>`);
  if (start === -1) return '';
  const next = html.indexOf('<h2>', start + 4);
  return html.slice(start, next === -1 ? undefined : next);
}

for (const app of apps) {
  test(`${app.file} — 광고·광고 제거 인앱 구매를 적는다`, () => {
    const html = read(app.file);
    const ads = section(html, '광고');
    const pay = section(html, '결제');

    assert.match(html, /AdMob/, '① AdMob 언급');

    assert.ok(pay, '「결제」 절이 있어야 한다');
    assert.match(pay, /광고 제거/, '② 결제 절에 광고 제거');
    assert.match(pay, /인앱 (결제|구매)/, '③ 결제 절에 인앱 결제·구매');
    assert.match(pay, /Google Play/, '④ 결제 절에 Google Play');
    assert.match(pay, /Apple App Store/, '④ 결제 절에 Apple App Store');
    assert.match(pay, /인앱 결제 시스템을 통해서만/, '④ 결제는 마켓의 인앱 결제 시스템이 처리');
    assert.match(pay, /결제 정보를 수집하거나 저장하지 않습니다/, '결제 수단 정보 비수집');
    assert.match(pay, /구매 복원/, '구매 복원 안내');

    if (app.stores === 'both') {
      assert.match(
        pay,
        /iOS: Apple App Store, Android: Google Play/,
        '두 마켓 모두 결제를 처리한다고 적는다',
      );
    } else {
      assert.match(pay, /Android: Google Play/, '안드로이드 Google Play 결제');
      assert.match(
        pay,
        /iOS\(Apple App Store\) 앱에는 현재 광고 제거 구매 메뉴가 없습니다/,
        'iOS 앱에 구매 메뉴가 없다는 사실',
      );
    }

    assert.ok(ads, '광고 절이 있어야 한다');
    assert.match(ads, /배너/, '광고 절에 배너 광고 종류');
    if (app.interstitial) {
      assert.match(ads, /전면/, '⑤ 광고 절에 전면 광고');
    }

    // 한줄일기에만 있는 것(구독·주문번호 복원·프록시)은 옮기지 않는다.
    for (const word of ['구독', '주문번호', 'Cloudflare', '프록시']) {
      assert.ok(!pay.includes(word), `결제 절에 한줄일기 전용 문구 「${word}」 없음`);
    }
  });
}

test('privacy-miniexpense.html (옛 주소) — 지금 방침 주소로 이어 준다', () => {
  const html = read('privacy-miniexpense.html');
  assert.match(html, /href="\/?privacy-mini-expense\.html"/, '지금 방침 링크');
});
