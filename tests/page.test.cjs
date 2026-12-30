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
  assert.ok(n > 5 && kinds.size >= 3, `나비가 한 일 ${[...kinds]}`);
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

test('사진관: 자세와 표정을 고르고, 나가면 원래 화면과 자리로 돌아온다', async () => {
  const p = await open('?nogl&seed=3&day=5'),
    G = p.w.YH.game,
    at = [G.A.x, G.A.z];
  p.click('#title [data-photo]');
  assert.equal(p.d.body.dataset.mode, 'title', '3D가 없으면 열리지 않음');
  const S = new p.w.YH.Studio({ el: p.$('#studio'), game: () => G, K: G.K, canvas: () => null, toast() {}, leave: m => (p.d.body.dataset.mode = m) });
  S.open('title');
  p.$('#st-who [data-stwho="duo"]').click();
  p.$('#st-turn [data-stturn="nabi"]').click();
  p.$('#st-pose [data-stpose="paws"]').click();
  p.$('#st-mood [data-stmood="smug"]').click();
  assert.equal(G.cat.A.m.pose, 'paws');
  assert.equal(G.cat.A.m.mood, 'smug');
  assert.equal(G.cat.A.P.group.visible, true);
  for (const b of p.d.querySelectorAll('#st-pose button')) assert.ok(p.w.CK.POSES[b.dataset.stpose], b.textContent);
  for (const b of p.d.querySelectorAll('#st-mood button')) assert.ok(p.w.CK.MOODS[b.dataset.stmood], b.textContent);
  S.drag(9999, 9999);
  S.zoom(0.01);
  p.step(1);
  assert.ok(G.camP.y >= 1.15 && G.camP.y <= 2.2, '카메라는 눈높이 근처');
  S.close();
  assert.deepEqual([G.A.x, G.A.z], at);
  assert.equal(G.mode, 'title');
  assert.deepEqual(p.errors, []);
  p.close();
});
