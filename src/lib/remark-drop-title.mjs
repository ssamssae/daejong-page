import { resolve, sep } from 'node:path';

// T-261222-098: 인사이트·작업일지 글은 ArticleFrame 이 제목을 이미 보여 준다.
// 본문 첫 줄이 「# 제목」이면 같은 제목이 두 번 나와서(인사이트 119편) 그 줄만 뺀다. 원문 파일은 그대로 둔다.
const ROOTS = ['insights', 'worklog'].map((name) => resolve('src/content', name) + sep);
export default function remarkDropTitle() {
  return (tree, file) => {
    if (!ROOTS.some((root) => resolve(String(file.path || '')).startsWith(root))) return;
    const first = tree.children.findIndex((node) => node.type !== 'yaml' && node.type !== 'toml');
    if (first >= 0 && tree.children[first].type === 'heading' && tree.children[first].depth === 1) tree.children.splice(first, 1);
  };
}
