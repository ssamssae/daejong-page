// T-261223-005: 비공개 저장소 링크는 글자만, 공개 저장소 링크와 굵은 글씨는 유지.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import rehypeGlossaryTips from '../src/lib/rehype-glossary-tips.mjs';
import rehypePrivateRepoLinks, { isPrivateRepoHref } from '../src/lib/rehype-private-repo-links.mjs';

const render = (markdown, { unwrap = true } = {}) => {
  const body = markdown.replace(/^---\n[\s\S]*?\n---\n/, '');
  let processor = unified().use(remarkParse).use(remarkGfm, { singleTilde: false }).use(remarkRehype);
  if (unwrap) processor = processor.use(rehypePrivateRepoLinks);
  return String(processor.use(rehypeStringify).processSync(body));
};

const hrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
const githubHrefs = (html) => hrefs(html).filter((href) => /github\.com\//.test(href));

const link = (href, children) => ({ type: 'element', tagName: 'a', properties: { href }, children });
const strong = (value) => ({ type: 'element', tagName: 'strong', properties: {}, children: [{ type: 'text', value }] });

test('private repo urls are recognized and public ones stay links', () => {
  assert.equal(isPrivateRepoHref('https://github.com/ssamssae/claude-automations/pull/2115'), true);
  assert.equal(isPrivateRepoHref('https://github.com/ssamssae/claude-automations.git'), true);
  assert.equal(isPrivateRepoHref('https://github.com/ssamssae/simple_memo_app/commit/018753f'), true);
  assert.equal(isPrivateRepoHref('https://github.com/ssamssae/daejong-page/pull/527'), false);
  assert.equal(isPrivateRepoHref('https://github.com/ssamssae/simple-memo-app/pull/142'), false);
  assert.equal(isPrivateRepoHref('https://github.com/ssamssae/kangdaejong-com/pull/61'), false);
  assert.equal(isPrivateRepoHref('https://github.com/settings/ssh/new'), false);
});

test('a private link becomes its words and keeps bold inside the link', () => {
  const tree = {
    type: 'root',
    children: [{
      type: 'element',
      tagName: 'p',
      properties: {},
      children: [
        link('https://github.com/ssamssae/cheotireum/pull/203', [strong('cheotireum PR #203')]),
        link('https://github.com/ssamssae/daejong-page/pull/527', [strong('daejong-page PR #527')]),
      ],
    }],
  };
  rehypePrivateRepoLinks()(tree);
  const [privateNode, publicNode] = tree.children[0].children;
  assert.equal(privateNode.tagName, 'strong');
  assert.equal(privateNode.children[0].value, 'cheotireum PR #203');
  assert.equal(publicNode.tagName, 'a');
  assert.equal(publicNode.properties.href, 'https://github.com/ssamssae/daejong-page/pull/527');
  assert.equal(publicNode.children[0].tagName, 'strong');
});

test('real worklog 2026-09-12 drops private repo links and keeps public ones', () => {
  const file = 'src/content/worklog/2026-09-12_v1.0.1.md';
  const before = render(readFileSync(file, 'utf8'), { unwrap: false });
  const after = render(readFileSync(file, 'utf8'));
  const beforeGithub = githubHrefs(before);
  const afterGithub = githubHrefs(after);
  const beforePrivate = beforeGithub.filter(isPrivateRepoHref);
  const afterPrivate = afterGithub.filter(isPrivateRepoHref);
  const beforePublic = beforeGithub.filter((href) => !isPrivateRepoHref(href));
  const afterPublic = afterGithub.filter((href) => !isPrivateRepoHref(href));
  assert.ok(beforePrivate.some((href) => href.includes('/cheotireum/pull/203')), 'real file has a private link');
  assert.ok(beforePublic.some((href) => href.includes('/daejong-page/pull/527')), 'real file has a public link');
  assert.equal(afterPrivate.length, 0);
  assert.deepEqual(afterPublic, beforePublic);
  assert.match(after, /cheotireum PR #203/);
  assert.match(after, /href="https:\/\/github\.com\/ssamssae\/daejong-page\/pull\/527"/);
  assert.doesNotMatch(after, /href="https:\/\/github\.com\/ssamssae\/cheotireum\//);
  console.log(`real ${file} github private ${beforePrivate.length}->${afterPrivate.length} public ${beforePublic.length}->${afterPublic.length}`);
});

test('real worklog keeps private-link words plain after the glossary pass', () => {
  const file = 'src/content/worklog/2026-09-12_v1.0.1.md';
  const body = readFileSync(file, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
  const html = String(unified()
    .use(remarkParse)
    .use(remarkGfm, { singleTilde: false })
    .use(remarkRehype)
    .use(rehypeGlossaryTips)
    .use(rehypePrivateRepoLinks)
    .use(rehypeStringify)
    .processSync({ path: file, value: body }));
  assert.match(html, /cheotireum PR #203/);
  assert.doesNotMatch(html, /cheotireum <span class="term-tip">/);
  assert.doesNotMatch(html, /href="https:\/\/github\.com\/ssamssae\/cheotireum\//);
  assert.match(html, /href="https:\/\/github\.com\/ssamssae\/daejong-page\/pull\/527"/);
  console.log('real worklog after glossary+unwrap keeps "cheotireum PR #203" as plain words');
});

test('real issue note bare private url becomes text', () => {
  const file = 'public/issues/2026-12-20-newsletter-gap-stale-repost.md';
  const before = render(readFileSync(file, 'utf8'), { unwrap: false });
  const after = render(readFileSync(file, 'utf8'));
  assert.match(before, /href="https:\/\/github\.com\/ssamssae\/claude-automations\/pull\/3237"/);
  assert.doesNotMatch(after, /href="https:\/\/github\.com\/ssamssae\/claude-automations\//);
  assert.match(after, /https:\/\/github\.com\/ssamssae\/claude-automations\/pull\/3237/);
  console.log(`real ${file} private href removed, url text kept`);
});

const markdownFiles = (dir) => {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...markdownFiles(path));
    else if (entry.name.endsWith('.md')) out.push(path);
  }
  return out;
};

test('content markdown keeps the same public github link count and drops private ones', () => {
  const files = [
    ...markdownFiles('src/content'),
    ...markdownFiles('public/knowhow'),
    ...markdownFiles('public/issues'),
    ...markdownFiles('public/dead-ends'),
  ];
  let beforePrivate = 0;
  let afterPrivate = 0;
  let beforePublic = 0;
  let afterPublic = 0;
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    const before = githubHrefs(render(source, { unwrap: false }));
    const after = githubHrefs(render(source));
    beforePrivate += before.filter(isPrivateRepoHref).length;
    afterPrivate += after.filter(isPrivateRepoHref).length;
    beforePublic += before.filter((href) => !isPrivateRepoHref(href)).length;
    afterPublic += after.filter((href) => !isPrivateRepoHref(href)).length;
  }
  assert.ok(beforePrivate > 0, 'corpus has private repo links');
  assert.equal(afterPrivate, 0);
  assert.equal(afterPublic, beforePublic);
  console.log(`corpus files ${files.length} github private ${beforePrivate}->${afterPrivate} public ${beforePublic}->${afterPublic}`);
});
