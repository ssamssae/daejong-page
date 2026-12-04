// 나눠요(옛 이름: 더치페이 계산기) 공개 개인정보 처리방침이
// 앱이 실제로 하는 일(기기 안 저장 · AdMob 배너 광고 · 「광고 제거」 1회성 인앱 구매)을
// 빠짐없이, 틀린 문장 없이 적는지 본다.
// 스토어(애플 5.1.1 · 플레이 사용자 데이터 정책)는 방침이 앱의 실제 처리를 다 적기를 요구한다.
// 앱 사실 근거 = dutch_pay_calculator origin/main a54ae96. (T-261204-069)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'public', 'privacy-dutchpay.html'), 'utf8');

// <h2>제목</h2> 부터 다음 <h2> 앞까지.
function section(title) {
  const start = html.indexOf(`<h2>${title}</h2>`);
  if (start === -1) return '';
  const next = html.indexOf('<h2>', start + 4);
  return html.slice(start, next === -1 ? undefined : next);
}

test('앱 이름 — 나눠요(옛 이름: 더치페이 계산기)', () => {
  assert.match(html, /<title>나눠요 개인정보 처리방침<\/title>/, '⑤ 문서 제목이 나눠요');
  assert.match(html, /<h1>나눠요 개인정보 처리방침<\/h1>/, '⑤ 큰 제목이 나눠요');
  assert.match(html, /나눠요\(옛 이름: 더치페이 계산기\)/, '⑤ 옛 이름을 함께 적는다');
});

test('광고 — AdMob 배너 광고, 광고 제거 구매 뒤에는 불러오지 않는다', () => {
  const ads = section('광고');
  assert.match(html, /AdMob/, '① AdMob 언급');
  assert.ok(ads, '「광고」 절이 있어야 한다');
  assert.match(ads, /배너 광고/, '광고 종류 = 배너');
  assert.ok(!ads.includes('전면'), '앱에 전면 광고 코드가 없으므로 전면 광고를 적지 않는다');
  assert.match(ads, /광고 제거/, '② 광고 절에 광고 제거');
});

test('결제 — 광고 제거 1회성 인앱 구매를 두 마켓이 처리한다', () => {
  const pay = section('결제');
  assert.ok(pay, '「결제」 절이 있어야 한다');
  assert.match(pay, /광고 제거/, '② 결제 절에 광고 제거');
  assert.match(pay, /1회성 인앱 구매/, '③ 인앱 구매');
  assert.match(
    pay,
    /iOS: Apple App Store, Android: Google Play\)의 인앱 결제 시스템을 통해서만/,
    '④ App Store 와 Google Play 가 결제를 처리한다',
  );
  assert.match(pay, /결제 정보를 수집하거나 저장하지 않습니다/, '결제 수단 정보 비수집');
  assert.match(pay, /구매 복원/, '구매 복원 안내');
  // 한줄일기에만 있는 것(구독·주문번호 복원·프록시)은 옮기지 않는다.
  for (const word of ['구독', '주문번호', 'Cloudflare', '프록시']) {
    assert.ok(!pay.includes(word), `결제 절에 다른 앱 전용 문구 「${word}」 없음`);
  }
});

test('데이터 저장 — 기기 안에 저장하는 것을 사실대로 적는다', () => {
  const store = section('데이터 저장');
  assert.ok(store, '「데이터 저장」 절이 있어야 한다');
  assert.match(store, /기기 안에/, '⑥ 기기 안 저장 문장');
  for (const word of ['사다리', '룰렛', '제비뽑기', '팀 나누기', '계좌번호']) {
    assert.ok(store.includes(word), `⑥ 기기에 저장하는 「${word}」`);
  }
  assert.match(store, /서버로 보내지 않/, '서버 전송 없음');
  assert.match(store, /앱을 삭제하면/, '앱 삭제 때 함께 지워짐');
  assert.match(store, /카톡으로 공유/, '계좌번호는 사용자가 공유할 때만 공유 글에 들어간다');
  assert.match(store, /정산 화면의 금액·인원수/, '정산 입력값은 저장하지 않는다는 사실');
});

test('틀린 옛 문장이 남아 있지 않다', () => {
  const wrong = [
    '영구 저장되지 않습니다',
    '메모리(RAM) 상에서만',
    '메모리에서만',
    '입력값은 저장되지 않음',
    '계산기은',
  ];
  for (const sentence of wrong) {
    assert.ok(!html.includes(sentence), `⑦ 틀린 문장 「${sentence}」 없음`);
  }
});

test('최종 업데이트 날짜', () => {
  assert.match(html, /최종 업데이트: 2026년 12월 4일/);
});
