// T-261222-102: 작업일지 목록에 「날짜 작업일지 v1.0.0」만 되풀이되지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { headline, firstText, shorten } from '../src/lib/post-headline.mjs';

const dir = new URL('../src/content/worklog/', import.meta.url);
const parse = (file) => {
  const [, front, body] = readFileSync(new URL(file, dir), 'utf8').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const data = Object.fromEntries([...front.matchAll(/^(\w+):\s*"?(.*?)"?\s*$/gm)].map((m) => [m[1], m[2]]));
  return { file, data, body };
};

test('worklog headline prefers milestone, then summary, then the first text', () => {
  const title = '2026.12.21 작업일지 v1.0.0';
  assert.equal(headline({ data: { title, milestone: '짧은 제목', summary: '요약' }, body: '' }), '짧은 제목');
  assert.equal(headline({ data: { title, summary: '요약이에요' }, body: '' }), '요약이에요');
  assert.equal(headline({ data: { title }, body: '## 오늘\n\n- **메모요** 검색을 [고쳤다](https://a.b)' }), '메모요 검색을 고쳤다');
  assert.equal(headline({ data: { title }, body: '' }), title);
  assert.equal(headline({ data: { title: '뉴스레터 제목', summary: '요약' }, body: '' }), '뉴스레터 제목');
});

test('long text is cut at a word and marked', () => {
  const cut = shorten('가나다 '.repeat(40).trim());
  assert.ok(cut.length <= 73 && cut.endsWith('…'));
  assert.equal(firstText('# 제목만'), '');
});

test('every published worklog gets a real headline', () => {
  const posts = readdirSync(dir).filter((f) => f.endsWith('.md')).map(parse);
  assert.ok(posts.length > 300);
  const generic = posts.filter((p) => /작업일지 v?\d/.test(headline(p)));
  assert.deepEqual(generic.map((p) => p.file), []);
});
