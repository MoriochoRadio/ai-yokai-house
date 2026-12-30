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
