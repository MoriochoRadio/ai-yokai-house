const test = require('node:test'),
  assert = require('node:assert'),
  { open } = require('./page-env.cjs');
const DAY = 900; // 하루는 게임 시간으로 이 안에 끝나야 합니다

test('첫 화면에서 하루를 보내고 일기를 쓰고, 다시 열면 이어진다', async () => {
  const p = await open('?nogl&seed=5');
  assert.deepEqual(p.errors, []);
  assert.equal(p.d.body.dataset.mode, 'title');
  assert.equal(p.$('#fresh').hidden, true);
  p.click('#go');
  p.step(1);
  assert.equal(p.d.body.dataset.mode, 'day');
  assert.equal(p.$('#goals').children.length, 4);
  const G = () => p.w.YH.game;
  let seen = null,
    thinks = new Set(),
    said = 0;
  const live = () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
    if (!p.$('#think').hidden) thinks.add(p.$('#think b').textContent);
    if (!p.$('#say').hidden) said++;
    const L = G().h.last;
    if (L && L !== seen && !G().now) {
      seen = L;
      p.key(L.bad > 0.4 ? '2' : '1');
    }
    return p.d.body.dataset.mode !== 'night';
  };
  assert.equal(p.step(DAY, live), false, '하루가 끝나지 않음');
  assert.ok(thinks.size > 4, '생각이 다양하지 않음');
  assert.ok(said > 100);
  assert.match(p.$('#night-score').textContent, /점/);
  assert.match(p.$('#night-lines').textContent, /1일째/);
  assert.ok(G().mind.praise + G().mind.scold > 5);
  assert.deepEqual(p.errors, []);
  const saved = p.storage();
  assert.ok(saved['yokai-house-1'], '저장되지 않음');
  assert.ok(saved['yokai-house-1'].length < 400000, '저장이 너무 큼: ' + saved['yokai-house-1'].length);
  const before = Array.from(G().mind.m);
  p.close();
  const q = await open('?nogl', saved);
  assert.match(q.$('#go').textContent, /2일째/);
  q.w.YH.game.mind.m.forEach((x, i) => assert.ok(Math.abs(x - before[i]) < 1e-4));
  q.click('#go');
  q.step(3);
  assert.equal(q.$('#memo-day').textContent, '2일째');
  assert.deepEqual(q.errors, []);
  q.close();
});

test('메뉴 네 가지가 열리고 닫힌다', async () => {
  const p = await open('?nogl&seed=2');
  p.click('#go');
  p.step(20, () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
  });
  p.key('1');
  p.step(12, () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
  });
  p.key('2');
  for (const k of ['diary', 'mind', 'album', 'set']) {
    p.click(`[data-sheet="${k}"]`);
    assert.ok(p.$('#sheet').hasAttribute('open'), k);
    assert.ok(p.$('#sheet-body').textContent.length > 20, k);
    assert.doesNotMatch(p.$('#sheet-body').textContent, /undefined|NaN/);
    const t = p.w.YH.game.h.t;
    p.step(2);
    assert.equal(p.w.YH.game.h.t, t, '종이를 펴면 시간이 멈춰야 함');
    p.click('#close');
    assert.ok(!p.$('#sheet').hasAttribute('open'));
  }
  assert.deepEqual(p.errors, []);
  p.close();
});

test('시범을 고르면 그 일을 하고 횟수가 준다', async () => {
  const p = await open('?nogl&seed=3');
  p.click('#go');
  p.step(14, () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
  });
  p.key('3');
  assert.equal(p.$('#demo').hidden, false);
  const b = [...p.d.querySelectorAll('#demo-list button')].find(x => x.textContent === '바닥 닦기');
  b.click();
  assert.match(p.$('#n-show').textContent, /2번/);
  let did = false;
  p.step(60, () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
    if (p.w.YH.game.now && p.w.YH.game.now.id === 'mop' && p.w.YH.game.now.p === 0) did = true;
    return !did;
  });
  assert.ok(did);
  assert.deepEqual(p.errors, []);
  p.close();
});

test('나비가 오면 고를 수 있고, 둘이 함께 하루를 보낸다', async () => {
  const p = await open('?nogl&seed=11&day=3');
  p.click('#go');
  const G = () => p.w.YH.game,
    seen = {},
    kinds = new Set();
  p.step(2);
  assert.ok(G().cat, '나비가 오지 않음');
  assert.equal(p.$('#who').hidden, false);
  let n = 0;
  const live = () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
    const L = G().h.last,
      C = G().h.lastCat;
    if (L && L !== seen.L && !G().now) {
      seen.L = L;
      G().pick('seorin');
      p.key(L.bad > 0.4 ? '2' : '1');
    }
    if (C && C !== seen.C && !G().cat.now) {
      seen.C = C;
      kinds.add(C.id);
      G().pick('nabi');
      p.key(C.bad > 0.4 ? '2' : '1');
      n++;
    }
    return p.d.body.dataset.mode !== 'night';
  };
  assert.equal(p.step(1200, live), false);
  assert.ok(n > 5 && kinds.size > 3, `나비가 한 일 ${[...kinds]}`);
  assert.ok(G().cat.mind.n > 3);
  assert.match(p.$('#night-lines').textContent, /나비의 메모/);
  assert.ok(G().cat.mind.book.every(b => p.w.YH.CAN.nabi.includes(p.w.YH.ACTS[b.a].id)));
  p.click('#night-mind');
  p.click('[data-whose="nabi"]');
  assert.match(p.$('#sheet-body').textContent, /우당탕/);
  assert.doesNotMatch(p.$('#sheet-body').textContent, /undefined|NaN/);
  p.click('#close');
  const saved = p.storage();
  assert.deepEqual(p.errors, []);
  p.close();
  const q = await open('?nogl', saved);
  assert.ok(q.w.YH.game.cat);
  q.click('#go');
  q.step(5);
  assert.deepEqual(q.errors, []);
  q.close();
});

test('이레째에는 가르치지 못하고, 끝나면 통지표가 나온다', async () => {
  const p = await open('?nogl&seed=6&day=6');
  const G = p.w.YH.game;
  G.hist.push({ d: 1, s: 10, u: 0.1, b: 4, p: 3, n: 2, k: 0.6 });
  p.click('#go');
  assert.equal(p.$('#solo').hidden, false);
  let n = 0;
  const m0 = Array.from(p.w.YH.game.mind.m);
  assert.equal(
    p.step(1200, () => {
      if (!p.$('#tip').hidden) p.click('#tip button');
      if (n++ % 200 === 0) p.key('1');
      if (n === 100) p.click('#ff');
      return p.d.body.dataset.mode !== 'night';
    }),
    false
  );
  assert.match(p.$('#night-chart').textContent, /이레 통지표/);
  assert.ok(p.w.YH.game.mind.praise === 0);
  assert.ok(m0.every((x, i) => Math.abs(x) >= Math.abs(p.w.YH.game.mind.m[i]) - 1e-9));
  assert.deepEqual(p.errors, []);
  p.close();
});
