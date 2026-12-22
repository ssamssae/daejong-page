// T-261222-098: 글 본문 정리 — 겹친 제목과 이미 내린 우리 앱 링크.
import test from 'node:test';
import assert from 'node:assert/strict';
import remarkDropTitle from '../src/lib/remark-drop-title.mjs';
import rehypeRetiredStoreLinks, { isRetiredStoreHref } from '../src/lib/rehype-retired-store-links.mjs';

const insight = { path: 'src/content/insights/a.md' };
const note = { path: 'public/issues/a.md' };
const h = (depth) => ({ type: 'heading', depth, children: [] });
const link = (href) => ({ type: 'element', tagName: 'a', properties: { href }, children: [{ type: 'text', value: '메모요' }] });

test('only the leading h1 of insights and worklogs is dropped', () => {
  const run = (children, file) => { const tree = { type: 'root', children }; remarkDropTitle()(tree, file); return tree.children.map((n) => n.depth); };
  assert.deepEqual(run([h(1), h(2)], insight), [2]);
  assert.deepEqual(run([h(2), h(1)], insight), [2, 1]);
  assert.deepEqual(run([h(1), h(2)], note), [1, 2]);
});

test('links to our closed store apps keep their words and lose the link', () => {
  const dead = 'https://play.google.com/store/apps/details?id=com.daejongkang.hanjul';
  assert.equal(isRetiredStoreHref(dead), true);
  assert.equal(isRetiredStoreHref('https://apps.apple.com/kr/app/id6762068073?mt=8'), true);
  assert.equal(isRetiredStoreHref('https://apps.apple.com/kr/app/id839333328'), false);
  assert.equal(isRetiredStoreHref('https://play.google.com/store/apps/details?id=viva.republica.toss'), false);
  const tree = { type: 'root', children: [{ type: 'element', tagName: 'p', properties: {}, children: [link(dead), link('https://example.com/')] }] };
  rehypeRetiredStoreLinks()(tree, insight);
  assert.deepEqual(tree.children[0].children.map((n) => n.type), ['text', 'element']);
});
