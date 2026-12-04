// 행운번호 생성기(lotto_calc, 옛 이름 randompick) 공개 개인정보 처리방침이
// 앱이 실제로 하는 일을 빠짐없이 적는지 본다.
//   - AdMob 배너 광고 (lib/widgets/ad_banner.dart)
//   - 「광고 제거」 1회성 인앱 구매, 상품 ID remove_ads (lib/services/ad_removal_service.dart)
//   - 저장한 번호 조합·광고 제거 상태를 기기 안에 저장 (lib/services/saved_sets.dart, ad_removal_service.dart)
//   - Android 광고 ID 권한 (android/app/src/main/AndroidManifest.xml)
// 스토어(애플 5.1.1 · 플레이 사용자 데이터 정책)는 방침이 앱의 실제 처리를 다 적기를 요구한다.
// 예전 방침은 「광고·분석 SDK 없음」「광고 식별자 수집 없음」「인터넷 권한 없음」「영구 저장 없음」이라고 적었다.
// (T-261204-070)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'public', 'privacy-randompick.html'), 'utf8');

// <h2>제목</h2> 부터 다음 <h2> 앞까지.
function section(title) {
  const start = html.indexOf(`<h2>${title}</h2>`);
  if (start === -1) return '';
  const next = html.indexOf('<h2>', start + 4);
  return html.slice(start, next === -1 ? undefined : next);
}

test('광고 — AdMob 배너와 광고 식별자 처리를 적는다', () => {
  const ads = section('광고');
  assert.match(html, /AdMob/, '① AdMob 언급');
  assert.ok(ads, '「광고」 절이 있어야 한다');
  assert.match(ads, /Google AdMob/, '광고 절에 Google AdMob');
  assert.match(ads, /배너 광고/, '광고 절에 배너 광고 종류');
  assert.match(ads, /광고 식별자/, '⑤ 광고 절에 광고 식별자 처리');
  assert.match(ads, /policies\.google\.com/, '⑤ Google 정책 링크');
  assert.match(ads, /광고 제거를 구매한 기기에서는 광고를 불러오지 않습니다/, '광고 제거 뒤 광고 안 불러옴');
});

test('결제 — 광고 제거 1회성 인앱 구매를 두 마켓이 처리한다고 적는다', () => {
  const pay = section('결제');
  assert.ok(pay, '「결제」 절이 있어야 한다');
  assert.match(pay, /광고 제거/, '② 결제 절에 광고 제거');
  assert.match(pay, /1회성 인앱 구매/, '③ 결제 절에 1회성 인앱 구매');
  assert.match(
    pay,
    /iOS: Apple App Store, Android: Google Play\)의 인앱 결제 시스템을 통해서만/,
    '④ App Store·Google Play 가 결제를 처리',
  );
  assert.match(pay, /결제 정보를 수집하거나 저장하지 않습니다/, '결제 수단 정보 비수집');
  assert.match(pay, /구매의 활성화 상태만/, '앱이 받는 것은 구매 상태뿐');
  assert.match(pay, /구매 복원/, '구매 복원 안내');
  // 한줄일기에만 있는 것(구독·주문번호 복원·프록시)은 옮기지 않는다.
  for (const word of ['구독', '주문번호', 'Cloudflare', '프록시']) {
    assert.ok(!pay.includes(word), `결제 절에 다른 앱 전용 문구 「${word}」 없음`);
  }
});

test('데이터 저장 — 저장한 번호와 광고 제거 상태를 기기 안에 둔다고 적는다', () => {
  const store = section('데이터 저장');
  assert.ok(store, '「데이터 저장」 절이 있어야 한다');
  assert.match(store, /저장한 번호 조합/, '⑥ 저장한 번호 조합');
  assert.match(store, /광고 제거 구매 상태/, '⑥ 광고 제거 상태');
  assert.match(store, /기기 안에만 저장/, '⑥ 기기 안 저장');
  assert.match(store, /서버로 보내지 않습니다/, '서버 전송 없음');
});

test('권한 — 매니페스트대로 인터넷·광고 ID 권한을 적는다', () => {
  const perm = section('권한');
  assert.ok(perm, '「권한」 절이 있어야 한다');
  assert.match(
    perm,
    /Android 앱은[^<]*인터넷 권한과[^<]*광고 ID 권한[^<]*사용합니다/,
    'Android 인터넷·광고 ID 권한 사용',
  );
});

test('면책 — 복권 구매·당첨 확인 기능이 없다는 뜻은 남긴다', () => {
  assert.match(html, /복권 구매나 당첨 확인 기능을 제공하지 않습니다/);
});

test('시행일 — 2026년 12월 4일', () => {
  assert.match(html, /시행일 및 최종 업데이트: 2026년 12월 4일/);
});

test('⑦ 앱 사실과 어긋나는 옛 문장이 없다', () => {
  const stale = [
    [/광고, 분석 SDK/, '「광고, 분석 SDK … 포함돼 있지 않습니다」'],
    [/광고 식별자 등을 일체 수집하지 않으며/, '광고 식별자 비수집'],
    [/광고 ID 권한을 요청하지 않습니다/, '광고 ID 권한 없음'],
    [/인터넷 권한도 사용하지 않으며/, '인터넷 권한 없음'],
    [/영구 저장하지 않으며/, '영구 저장 없음'],
    [/메모리\(RAM\)에서만/, '메모리에서만 처리'],
    [/복권 구매, 결제 또는 당첨 확인/, '결제 기능 없음으로 읽히는 면책'],
    [/오프라인 도구/, '오프라인 도구'],
    [/오프라인으로 동작/, '오프라인으로 동작'],
    [/외부 전송 없음/, '외부 전송 없음'],
    [/연령과 무관하게 안심하고/, '개인정보 수집 없음을 전제로 한 어린이 문장'],
  ];
  const found = stale.filter(([re]) => re.test(html)).map(([, label]) => label);
  assert.deepEqual(found, [], `남아 있는 옛 문장: ${found.join(', ')}`);
});
