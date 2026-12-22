import { resolve, sep } from 'node:path';
import { OUR_APP_IDS, RETIRED_PLAY_PACKAGES } from './app-store-link.mjs';

// T-261222-098: 인사이트·작업일지 본문에 남은, 이미 내린 우리 앱의 스토어 링크를 글자만 남기고 푼다(누르면 404 라서).
// 원문 파일은 그대로 둔다. 뉴스레터는 발송 기록·유입 계측 때문에 건드리지 않는다.
const ROOTS = ['insights', 'worklog'].map((name) => resolve('src/content', name) + sep);
const apple = new RegExp(`^https://apps\\.apple\\.com/.*/id(${OUR_APP_IDS.join('|')})(\\D|$)`);
const packages = new Set(RETIRED_PLAY_PACKAGES);
export function isRetiredStoreHref(href) {
  if (typeof href !== 'string') return false;
  if (apple.test(href)) return true;
  if (!href.startsWith('https://play.google.com/store/apps/details')) return false;
  return packages.has(new URL(href).searchParams.get('id'));
}
const unwrap = (node) => {
  if (!node.children) return;
  node.children = node.children.flatMap((child) => {
    unwrap(child);
    return child.type === 'element' && child.tagName === 'a' && isRetiredStoreHref(child.properties?.href) ? child.children : [child];
  });
};
export default function rehypeRetiredStoreLinks() {
  return (tree, file) => {
    if (ROOTS.some((root) => resolve(String(file.path || '')).startsWith(root))) unwrap(tree);
  };
}
