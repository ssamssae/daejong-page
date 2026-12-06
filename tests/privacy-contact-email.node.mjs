// 메모요·심플 가계부 공개 개인정보 처리방침의 연락 메일이
// 앱 안 피드백 메일·다른 방침과 같은 회사 메일인지 본다.
// 스토어 심사와 손님은 방침의 연락처로 문의한다. (T-261207-041)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => fs.readFileSync(path.join(root, 'public', name), 'utf8');

const files = ['privacy.html', 'privacy-mini-expense.html'];

for (const file of files) {
  test(`${file} — 연락 메일이 회사 메일이다`, () => {
    const html = read(file);
    assert.match(
      html,
      /mailto:minusbetastudio@gmail\.com/,
      '회사 메일 mailto 링크가 있어야 한다',
    );
    for (const old of ['ssamssae@me.com', 'ssamssae@naver.com']) {
      assert.ok(!html.includes(old), `개인 메일 「${old}」이 없어야 한다`);
    }
  });
}
