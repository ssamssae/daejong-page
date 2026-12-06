import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'public', 'privacy-calc-alarm.html');
const source = fs.readFileSync(sourcePath, 'utf8');

const must = [
  '계산기알람 개인정보 처리방침',
  '시행일: 2026년 9월 10일',
  'minusbetastudio@gmail.com',
  'ML Kit',
  'Android·iOS',
  'HTTPS',
  '카메라',
  '알림',
  'Google 백업',
  '원본은 이 앱이 지우지 않습니다',
  // 12/06 앱 기능에 맞춘 문단 (T-261206-091): 기상 기록·별점 창·「좋은 아침」 외부 링크·사진첩 미사용.
  '고친 날: 2026년 12월 6일',
  '기상 기록',
  '90일',
  '별점',
  '리뷰 내용을 받지 않습니다',
  '토스',
  '붙여 보내지 않습니다',
  '사진첩에서 사진을 가져오지 않습니다',
];
const leakedDevMeta = [
  'T-260908',
  '1425c8e',
  '612e83e',
  'SharedPreferences',
  'motjayo.alarms',
  'AAB',
  'PIN',
  '자리표시',
  '출시 초안',
  '총괄',
  'google_mobile_ads',
  'in_app_purchase',
  'AdsService',
  'BillingService',
  '문서 상태',
  '작업 ID',
  '커밋',
  'motjayo.',
  'in_app_review',
  'package_info_plus',
  'tossminiapp.com/s/',
];
const leakedFalseClaims = [
  '개인정보를 수집하지 않습니다',
  '법령을 준수',
  '즉시 제거됩니다',
  '항상 울림',
  'force-stop 뒤에도',
  // 사진 미션은 앱 카메라로만 찍고 사진첩을 쓰지 않는다 — 옛 문장은 갤러리 원본이 있는 것처럼 읽힌다.
  '사진 앱이나 갤러리에 있는 원본',
];

// iOS 알림 설명은 지금 앱 동작과 맞아야 한다 (T-261204-112):
// iOS 26 이상 = AlarmKit 알람(알람 권한), iOS 25 이하·알람 권한 거절 = 일반 알림.
const iosAlarmNotes = [];
if (!(source.includes('AlarmKit') || source.includes('알람 권한')) || !source.includes('iOS 26')) {
  iosAlarmNotes.push('missing iOS 26 alarm (AlarmKit/알람 권한) branch');
}
if (source.includes('iOS는 일반 로컬 알림을 사용하며')) {
  iosAlarmNotes.push('stale iOS local-notification-only sentence');
}
if (!source.includes('고친 날:')) {
  iosAlarmNotes.push('missing 고친 날: line');
}

const missing = [...must.filter((item) => !source.includes(item)), ...iosAlarmNotes];
const leaked = [...leakedDevMeta, ...leakedFalseClaims].filter((item) => source.includes(item));

const hrefs = [...source.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
const allowedHref = (href) =>
  href.startsWith('mailto:') ||
  href.startsWith('https://') ||
  href.startsWith('/') ||
  href.startsWith('#');
const badHrefs = hrefs.filter((href) => !allowedHref(href));
if (!hrefs.includes('mailto:minusbetastudio@gmail.com')) {
  badHrefs.push('missing mailto contact');
}
if (!hrefs.includes('https://developers.google.com/ml-kit/android-data-disclosure')) {
  badHrefs.push('missing ML Kit disclosure link');
}
if (!source.includes('https://work.kangdaejong.com/privacy-calc-alarm.html')) {
  badHrefs.push('missing canonical privacy URL');
}

const dist = path.join(root, 'dist', 'privacy-calc-alarm.html');
let distMissing = false;
if (fs.existsSync(dist)) {
  const built = fs.readFileSync(dist, 'utf8');
  if (!built.includes('계산기알람 개인정보 처리방침') || built.includes('출시 초안') || built.includes('T-260908')) {
    distMissing = true;
  }
}

if (missing.length || leaked.length || badHrefs.length || distMissing) {
  console.error(JSON.stringify({ missing, leaked, badHrefs, distPublicLanguageOk: !distMissing }, null, 2));
  process.exit(1);
}
console.log('privacy-calc-alarm public language checks: PASS');
