// T-261226-111: 컴퓨터 수와 공용 메뉴의 영어가 다시 어긋나면 짓기 전에 멈춘다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const dict = JSON.parse(read('src/data/i18n-en.json'));
const nodes = (read('src/data/fleet-topology.ts').match(/\{ name: '/g) || []).length;
const KO = ['', '한', '두', '세', '네', '다섯', '여섯'];
const EN = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

test('시스템 안내의 컴퓨터 수가 노드 구성 원본(fleet-topology.ts)과 같다', () => {
  assert.ok(nodes > 1);
  const { desc } = JSON.parse(read('src/data/system-guide.json')).modules.find((m) => m.key === 'stack');
  assert.ok(desc.startsWith(`${KO[nodes]} 대의 컴퓨터,`), desc);
  assert.ok(dict[desc].startsWith(`${EN[nodes]} computers,`), dict[desc]);
  assert.ok(read('src/pages/vibecoding.html.astro').includes(`컴퓨터 ${nodes}대와 여러 브릿지`));
});

// 회사 홈 public/mb-components.js 의 둘러보기 판·꼬리말 이름. 그 파일에 이름이 늘면 여기에도 넣는다.
test('공용 머리말·꼬리말의 제품과 매출 이름이 영어 사전에 있다', () => {
  for (const name of ['제품', '지금까지', '회사', '기록', '공지', '매출', '듬뿍', '브릿지', '입타', '토정비결', '첫이름', '잡탕 모음', '매출 공개', '기간과 판매처별로 확인한 매출', ...['GitHub', 'Instagram', 'Threads', 'X', 'YouTube', 'LinkedIn', 'Facebook', '네이버 블로그', 'Substack'].map((n) => `${n} (새 탭)`)]) {
    assert.ok(dict[name] && !/[가-힣]/.test(dict[name]), name);
  }
});
