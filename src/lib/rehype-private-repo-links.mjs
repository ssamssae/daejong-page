import { PRIVATE_GITHUB_REPOS } from './private-github-repos.mjs';

// T-261223-005: 본문의 비공개 저장소 링크는 바깥에서 404 다.
// 빌드 때 링크만 풀고 글자(굵은 글씨 포함)는 남긴다. 원문 파일은 고치지 않는다.
const privateRepos = new Set(PRIVATE_GITHUB_REPOS.map((name) => name.toLowerCase()));

export function isPrivateRepoHref(href) {
  if (typeof href !== 'string' || !href) return false;
  let url;
  try {
    url = new URL(href);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  const host = url.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') return false;
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length < 2) return false;
  let name = decodeURIComponent(parts[1]);
  if (name.toLowerCase().endsWith('.git')) name = name.slice(0, -4);
  return privateRepos.has(`${parts[0]}/${name}`.toLowerCase());
}

const unwrap = (node) => {
  if (!node.children) return;
  node.children = node.children.flatMap((child) => {
    unwrap(child);
    if (child.type === 'element' && child.tagName === 'a' && isPrivateRepoHref(child.properties?.href)) {
      return child.children || [];
    }
    return [child];
  });
};

export default function rehypePrivateRepoLinks() {
  return (tree) => {
    unwrap(tree);
  };
}
