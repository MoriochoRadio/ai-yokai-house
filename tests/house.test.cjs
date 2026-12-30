const test = require('node:test'),
  assert = require('node:assert');
require('../src/house.js');
require('../src/mind.js');
const YH = globalThis.YH;
const rng = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const house = s => new YH.House({ rnd: rng(s || 1) }),
  run = (h, sec) => {
    for (let t = 0; t < sec; t += 0.1) h.step(0.1);
  };

test('국은 불 위에서 끓고, 놔두면 넘치고, 끝내 탄다', () => {
  const h = house();
  h.finish('cook', 0, 0);
  assert.ok(h.stove.on);
  run(h, 12);
  assert.ok(h.pot.temp > 90);
  const seen = new Set();
  h.onEvent = e => seen.add(e.kind);
  run(h, 70);
  assert.ok(seen.has('boilOver'));
  assert.ok(seen.has('burnt'));
});
test('불을 끄면 더 익지 않고, 다 끓은 국은 따뜻하게 나간다', () => {
  const h = house();
  h.finish('cook', 0, 0);
  while (h.pot.cook < 1) h.step(0.1);
  h.finish('off', 0, 0);
  const c = h.pot.cook;
  run(h, 10);
  assert.ok(h.pot.cook < c + 0.1);
  const r = h.finish('serve', 0, 0);
  assert.equal(r.good, 1);
  assert.equal(h.count.served, 1);
});
test('힘껏 하면 언다: 국, 설거지물, 화분, 바닥', () => {
  const h = house();
  h.finish('cook', 0, 0);
  run(h, 8);
  h.finish('stir', 2, 0);
  assert.ok(h.pot.ice > 0);
  h.finish('wash', 2, 0);
  assert.ok(h.sink.ice > 0.5);
  h.finish('water', 2, 0);
  assert.ok(h.plant.ice > 0.5);
  h.splash(0, 0, 0.8, 5);
  h.finish('mop', 2, 0);
  assert.ok(h.iceSum() > 0.5);
});
test('살살 하면 얼지 않는다', () => {
  const h = house();
  h.splash(0, 0, 0.6, 5);
  for (const a of ['cook', 'stir', 'wash', 'mop', 'water']) h.finish(a, 0, 0);
  assert.equal(h.pot.ice, 0);
  assert.equal(h.iceSum(), 0);
  assert.equal(h.plant.ice, 0);
  assert.ok(h.wetSum() < 0.7);
});
test('부끄러우면 살살 해도 냉기가 샌다', () => {
  const h = house();
  h.finish('cook', 0, 0);
  run(h, 8);
  h.finish('stir', 0, 1.6);
  assert.ok(h.pot.ice > 0);
});
test('얼음은 불 켠 부엌에서 더 빨리 녹는다', () => {
  const f = on => {
    const h = house();
    for (const q of h.cells) q.ice = 0.5;
    h.stove.on = on;
    run(h, 20);
    return h.iceSum();
  };
  assert.ok(f(true) < f(false));
});
test('나비는 얼리지 않지만 우당탕이면 깨고 쏟는다', () => {
  const h = house(3);
  assert.ok(h.paw('knock', 0).bad > 0.5);
  assert.equal(h.count.broken, 1);
  const w = h.wetSum();
  h.paw('water', 2);
  assert.ok(h.wetSum() > w);
  assert.equal(h.iceSum(), 0);
  h.dust = 1;
  h.jars = 0;
  assert.equal(h.paw('dust', 0).good, 1);
  assert.equal(h.dust, 0);
});
test('점수는 0과 100 사이', () => {
  const h = house();
  assert.ok(h.score() >= 0);
  h.count.broken = 40;
  assert.equal(h.score(), 0);
  Object.assign(h.count, { broken: 0, served: 5, washed: 9, watered: 2, dusted: 3 });
  for (const q of h.cells) q.wet = q.ice = q.shard = 0;
  assert.equal(h.score(), 100);
});
