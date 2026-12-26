// T-261226-159: 「지금」 줄이 멈춘 앱을 아직 받는 것처럼 말하면 짓기 전에 멈춘다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const fold = JSON.parse(read('src/data/fold-story.json'));
const dead = JSON.parse(read('src/data/dead-ends-story.json'));
const uses = JSON.parse(read('src/data/ai-uses.json'));
const retired = JSON.parse(read('src/data/retired-products.json'));

const banned = [
  '아이폰·안드로이드에서 제공',
  '공개돼 있',
  '안드로이드에서 계속 냅니다',
  '비서로 쓰고 있다',
  '빠질 예정',
];

const nowLines = [
  ...fold.arcs.map((arc) => ({ file: 'src/data/fold-story.json', id: arc.id, title: arc.title, now: arc.now })),
  ...dead.entries.map((entry) => ({ file: 'src/data/dead-ends-story.json', id: entry.id, title: entry.title, now: entry.now || '' })),
];

test('지금 줄과 AI 활용 사례에 옛 판매·운영 문구가 없다', () => {
  const blobs = [
    ...nowLines.map((row) => `${row.file} ${row.id}: ${row.now}`),
    JSON.stringify(uses),
  ];
  for (const phrase of banned) {
    for (const blob of blobs) {
      assert.equal(blob.includes(phrase), false, `${phrase} :: ${blob.slice(0, 220)}`);
    }
  }
});

test('접은 제품 이름이 지금 줄이나 제목에 있으면 제공합니다로 끝나지 않는다', () => {
  const names = [];
  const walk = (node) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object') {
      if (typeof node.name === 'string') names.push(node.name);
      for (const value of Object.values(node)) walk(value);
    }
  };
  walk(retired);
  assert.ok(names.length > 0, 'retired-products.json 에 이름이 있다');
  for (const row of nowLines) {
    for (const name of names) {
      if (row.now.includes(name) || row.title.includes(name)) {
        const ends = row.now.endsWith('제공합니다.') || row.now.endsWith('제공합니다');
        assert.equal(ends, false, `${row.file} ${row.id} ${name}: ${row.now}`);
      }
    }
  }
});
