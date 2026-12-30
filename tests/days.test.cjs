const test = require('node:test'),
  assert = require('node:assert'),
  { open } = require('./page-env.cjs');
const DAY = 900; // 하루는 게임 시간으로 이 안에 끝나야 합니다

test('이레째에는 가르치지 못하고, 끝나면 통지표가 나온다', async () => {
  const p = await open('?nogl&seed=6&day=6');
  const G = p.w.YH.game;
  G.hist.push({ d: 1, s: 10, u: 0.1, b: 4, p: 3, n: 2, k: 0.6 });
  p.click('#go');
  assert.equal(p.$('#solo').hidden, false);
  let n = 0;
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
  assert.ok(
    p.w.YH.game.mind.book.every(b => b.own),
    '지켜보는 날에는 혼자 깨달은 것만 남습니다'
  );
  assert.deepEqual(p.errors, []);
  p.close();
});

test('오늘의 목표: 쪽지에 보이고, 끝나면 도장과 다음 날 간식으로 이어진다', async () => {
  const p = await open('?nogl&seed=9&day=2'),
    G = p.w.YH.game;
  p.w.YH.wishFor = () => ({ id: 'test', text: '숨쉬기', now: () => '잘하는 중', ok: () => true });
  p.click('#go');
  p.step(2);
  assert.match(p.$('#goals').textContent, /숨쉬기/);
  G.slot = 99;
  p.step(60, () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
    return p.d.body.dataset.mode !== 'night';
  });
  assert.match(p.$('#night-chart').textContent, /이뤘어요.*눈꽃 모빌/);
  assert.equal(JSON.parse(p.storage()['yokai-house-1']).stamps, 1);
  p.click('#next');
  p.step(1);
  assert.equal(G.left.snack, 3);
  assert.equal(G.K.decor.mobile.visible, true);
  assert.deepEqual(p.errors, []);
  p.close();
});

test('한 사람만 칭찬하면 다른 한 사람이 샘내고, 어깨너머로 조금 배운다', async () => {
  const p = await open('?nogl&seed=4&day=5'),
    G = p.w.YH.game;
  p.click('#go');
  p.step(9, () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
  });
  const f = p.w.YH.feat([1, 0, 0, 0, 0, 0, 0, 0, 0, 0], p.w.YH.ACT.wash.i, 0),
    before = G.cat.mind.mean(f);
  G.now = null;
  G.intent = null;
  for (let i = 0; i < 4; i++) {
    G.cat.now = null;
    G.mind.recent = [{ ctx: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0], a: p.w.YH.ACT.wash.i, p: 0, f, t0: G.mind.t - 3, t1: G.mind.t - 1 }];
    G.teach('praise');
    G.s.shy = 0;
  }
  assert.ok(G.cat.mind.mean(f) > before + 0.02, '어깨너머 배움');
  assert.ok(G.cat.mind.mean(f) < G.mind.mean(f), '직접 들은 쪽이 더 많이 배움');
  p.step(4);
  assert.ok(G.today.ev.envy >= 1, '샘');
  assert.ok(G.album.envy);
  assert.deepEqual(p.errors, []);
  p.close();
});

test('열나흘째 밤에는 편지가 오고, 주인 유형은 기록에서 나온다', async () => {
  const p = await open('?nogl&seed=5&day=13'),
    G = p.w.YH.game,
    Y = p.w.YH;
  for (let d = 1; d < 14; d++) G.hist.push({ d, s: 30, u: 0.1 + d * 0.03, b: 1, p: 5, n: 4, h: 1, sh: 0, sn: 1, k: 0.3 });
  p.click('#go');
  p.step(2);
  G.slot = 99;
  p.step(90, () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
    return p.d.body.dataset.mode !== 'night';
  });
  assert.equal(p.$('#read').hidden, false);
  p.click('#read');
  assert.match(p.$('#sheet-body').textContent, /주인님께.*살림꾼 주인.*서린 드림/);
  assert.equal(JSON.parse(p.storage()['yokai-house-1']).letters.length, 1);
  const H = o => Array.from({ length: 13 }, (_, i) => Object.assign({ d: i + 1, p: 0, n: 0, h: 0, sh: 0, sn: 0 }, o));
  assert.equal(Y.ownerType(H({}), 0.3), 'quiet');
  assert.equal(Y.ownerType(H({ p: 9, n: 0 }), 0.5), 'sweet');
  assert.equal(Y.ownerType(H({ p: 1, n: 8 }), 0.5), 'tiger');
  assert.equal(Y.ownerType(H({ p: 8, n: 2 }), 0.9), 'ice');
  assert.equal(Y.ownerType(H({ p: 7, n: 5, h: 8, sh: 2 }), 0.2), 'guide');
  assert.deepEqual(p.errors, []);
  p.close();
});

test('걸을 때 상을 뚫지 않고, 일하는 사람을 밀지 않는다', async () => {
  const p = await open('?nogl&seed=12&day=8'),
    G = p.w.YH.game,
    Y = p.w.YH,
    inTable = A => Math.abs(A.x - 0.92) < 0.52 && Math.abs(A.z - 1.2) < 0.3;
  for (const a of Object.values(Y.SPOT)) for (const b of Object.values(Y.SPOT)) assert.ok(Y.route([a.x, a.z], [b.x, b.z]).length <= 3);
  p.click('#go');
  let table = 0,
    close = 0,
    deep = 0;
  p.step(260, () => {
    if (!p.$('#tip').hidden) p.click('#tip button');
    if (p.d.body.dataset.mode === 'night') return false;
    for (const A of [G.A, G.cat.A]) {
      if (inTable(A)) table++;
      if (A.z < -1) deep++;
    }
    if (Math.hypot(G.A.x - G.cat.A.x, G.A.z - G.cat.A.z) < 0.36) close++;
  });
  assert.equal(deep, 0);
  assert.ok(table < 15 && close < 30, `상 ${table}, 겹침 ${close}`);
  p.close();
});
