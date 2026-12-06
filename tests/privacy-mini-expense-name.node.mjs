// 심플 가계부 공개 개인정보 처리방침이 스토어 이름 「심플 가계부」를 쓰고,
// 앱이 기기에 저장하는 월 예산까지 적는지 본다.
// 방침 글이 앱의 실제 저장과 맞아야 심사(5.1.1)와 손님 신뢰에 걸리지 않는다. (T-261207-049)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'public', 'privacy-mini-expense.html'), 'utf8');

const title = '심플 가계부 개인정보 처리방침';

// <h2>제목</h2> 부터 다음 <h2> 앞까지.
function section(title) {
  const start = html.indexOf(`<h2>${title}</h2>`);
  if (start === -1) return '';
  const next = html.indexOf('<h2>', start + 4);
  return html.slice(start, next === -1 ? undefined : next);
}

test('ⓐ 영어 이름 「Mini Expense」가 없다', () => {
  assert.ok(!html.includes('Mini Expense'), '「Mini Expense」 글자가 0 이어야 한다');
});

test('ⓑ 조사 오류 「가계부은」이 없다', () => {
  assert.ok(!html.includes('가계부은'), '「가계부은」 글자가 0 이어야 한다');
});

test('ⓒ <title> 과 <h1> 이 「심플 가계부 개인정보 처리방침」이다', () => {
  assert.equal(html.match(/<title>([^<]*)<\/title>/)?.[1], title, '<title>');
  assert.equal(html.match(/<h1>([^<]*)<\/h1>/)?.[1], title, '<h1>');
});

test('ⓓ 기기 저장 목록과 삭제 문단에 월 예산이 있다', () => {
  const stored = section('수집·처리하는 정보');
  assert.ok(stored, '「수집·처리하는 정보」 절이 있어야 한다');
  assert.match(stored, /<li><strong>월 예산<\/strong>/, '기기 저장 목록에 월 예산 줄');

  const removed = html.match(/앱이 저장한 모든 데이터\(([^)]*)\)/)?.[1] ?? '';
  assert.match(removed, /월 예산/, '삭제 문단 괄호에 월 예산');
});
