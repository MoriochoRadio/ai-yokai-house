const test = require('node:test'),
  assert = require('node:assert');
require('../src/house.js');
require('../src/mind.js');
const YH = globalThis.YH,
  A = YH.ACT;
const rng = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mind = (s, n) => new YH.Mind({ rnd: rng(s || 1), nature: YH.NATURE[n || 'seorin'] }),
  CTX = i => YH.CTX.map((_, k) => (k === 0 || k === i ? 1 : 0)),
  can = w => a => YH.CAN[w].includes(YH.ACTS[a].id),
  wait = (m, t) => {
    for (let x = 0; x < t; x += 0.1) m.tick(0.1);
  };
// 방금 한 일은 지루해서 덜 고르므로, 습관만 보려고 '방금 한 일'을 비우고 셉니다
const chance = (m, ctx, id, who) => {
  m.lastA = -1;
  return m.chances(ctx, 600, can(who || 'seorin')).act[A[id].i];
};

test('칭찬하면 그 일을 더, 꾸중하면 덜 한다', () => {
  for (const [y, up] of [
    [1, true],
    [-1, false]
  ]) {
    const m = mind(),
      c = CTX(4),
      b = chance(m, c, 'wash');
    for (let i = 0; i < 6; i++) {
      m.begin(c, { a: A.wash.i, p: 0 });
      wait(m, 3);
      m.end();
      wait(m, 0.8);
      m.feedback(y);
      wait(m, 6);
    }
    const a = chance(m, c, 'wash');
    assert.ok(up ? a > b + 0.15 : a <= b, `${b} → ${a}`);
  }
});
test('힘 조절은 만지는 것의 성질을 타고 다른 일로 번진다', () => {
  const m = mind(),
    c = CTX(4),
    gap = id => m.mean(YH.feat(c, A[id].i, 2)) - m.mean(YH.feat(c, A[id].i, 0));
  for (let i = 0; i < 6; i++) {
    m.begin(c, { a: A.wash.i, p: 2 });
    wait(m, 3);
    m.end();
    wait(m, 0.5);
    m.feedback(-1);
    wait(m, 6);
  }
  assert.ok(gap('mop') < -0.1, '물을 만지는 다른 일에도');
  assert.ok(gap('snowman') > gap('mop'), '노는 일에는 덜');
});
test('반응은 0.2초에서 4초 전의 일에 나뉘어 붙는다', () => {
  const m = mind(),
    c = CTX(0);
  m.begin(c, { a: A.wash.i, p: 0 });
  wait(m, 3);
  m.end();
  m.begin(c, { a: A.mop.i, p: 0 });
  wait(m, 1.4);
  const w = m.blame();
  assert.ok(w[0] > 0.3 && w[1] > 0.2 && Math.abs(w[0] + w[1] - 1) < 1e-9, w.join());
  wait(m, 6);
  const v = m.blame();
  assert.ok(v[1] > 0.99);
});
test('엉뚱한 때 칭찬하면 엉뚱한 버릇이 든다', () => {
  const m = mind(4),
    c = CTX(5),
    b = chance(m, c, 'snack');
  for (let i = 0; i < 6; i++) {
    m.begin(c, { a: A.mop.i, p: 0 });
    wait(m, 3);
    m.end();
    wait(m, 3);
    m.begin(c, { a: A.snack.i, p: 0 });
    wait(m, 3);
    m.end();
    wait(m, 0.5);
    m.feedback(1);
    wait(m, 6);
  }
  assert.ok(chance(m, c, 'snack') > b + 0.2);
  assert.ok(chance(m, c, 'snack') > chance(m, c, 'mop'));
});
test('시범 한 번이 말 한 번보다 세다', () => {
  const c = CTX(6),
    f = YH.feat(c, A.water.i, 0),
    a = mind(),
    b = mind();
  a.show(c, A.water.i, 0);
  b.hint(c, A.water.i, 0, 1);
  assert.ok(a.mean(f) > b.mean(f));
});
test('할 줄 아는 일만 고른다', () => {
  const m = mind(2, 'nabi');
  for (let i = 0; i < 300; i++) assert.ok(can('nabi')(m.choose(CTX(i % YH.CTX.length), can('nabi')).a));
});
test('저장했다 불러오면 같은 마음이다', () => {
  const m = mind(),
    c = CTX(3);
  for (let i = 0; i < 9; i++) {
    m.begin(c, { a: i % 12, p: i % 3 });
    wait(m, 2);
    m.end();
    wait(m, 0.5);
    m.feedback(i % 2 ? 1 : -1);
  }
  const q = JSON.parse(JSON.stringify(m.save())),
    n = mind(8);
  assert.ok(n.load(q));
  for (let a = 0; a < 12; a++) {
    const f = YH.feat(c, a, 1);
    assert.ok(Math.abs(m.mean(f) - n.mean(f)) < 1e-3);
    assert.ok(Math.abs(m.variance(f) - n.variance(f)) < 1e-3);
  }
  assert.equal(n.load({ m: [1] }), false);
  assert.ok(JSON.stringify(q).length < 200000);
});
