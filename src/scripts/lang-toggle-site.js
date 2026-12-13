// T-261213-076 · 작업장 모든 쪽 한국어/EN 전환. 대종님 12/13 「기록 탭으로 가니까 … ko en 없어 여기도」.
// 회사 홈 lang-toggle-site.js 와 같은 방식: 사전(src/data/i18n-en.json)은 EN 을 고른 적이 있거나 EN 단추를 누를 때만 받는다.
// 글 본문(작업일지·뉴스레터·인사이트·노트)과 기록 모음은 번역하지 않는다 — data-i18n-skip 이 붙은 곳은 그대로 두고,
// EN 일 때 「This post is available in Korean only.」 한 줄(data-en-only)만 보인다.
import { startLangToggle } from './lang-toggle-core.js';

export function bootSiteLang() {
  let started = false;
  const boot = () => {
    if (started) return;
    started = true;
    import('../data/i18n-en.json').then((module) => startLangToggle(module.default));
  };
  let saved = null;
  try { saved = localStorage.getItem('mb-lang'); } catch { /* 저장 불가 환경은 한국어 */ }
  const selected = document.querySelector('mb-header[lang-toggle]')?.getAttribute('lang');
  if (saved === 'en' || selected === 'en') boot();
  else document.addEventListener('mb-lang-change', boot, { once: true });
}

bootSiteLang();
