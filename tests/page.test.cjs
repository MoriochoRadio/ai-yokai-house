const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  { JSDOM } = require('jsdom'),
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

test('처음 하는 사람: 두 번 누르기, 안내 중에 누르기, 시범 바꾸기, 도중에 닫기', async () => {
  let p = await open('?nogl&seed=4');
  const G = () => p.w.YH.game,
    tip = () => !p.$('#tip').hidden;
  p.click('#go');
  p.step(12, () => !tip());
  assert.match(p.$('#tip p').textContent, /말풍선/);
  p.key('1');
  assert.equal(tip(), false, '안내 중에 누르면 안내가 덮임');
  assert.equal(G().today.fb, 0, '아직 한 일이 없으면 세지 않음');
  // 생각이 떠 있을 때 두 번 눌러도 한 번으로
  p.step(20, () => !(G().intent && !G().now));
  p.step(0.8);
  p.key('1');
  p.key('1');
  assert.equal(G().today.fb, 1);
  assert.equal(G().mind.praise, 1);
  // 보여 주기 전에 시범을 바꾸면 횟수는 그대로
  p.step(3, () => !G().now);
  p.key('3');
  p.click('#demo-list button');
  p.key('3');
  p.click('#demo-list button:nth-child(3)');
  assert.equal(G().left.show, 2);
  // 첫 사고에는 꾸중 안내가 한 번 나온다
  let bad = 0;
  p.step(900, () => {
    if (tip()) {
      if (/사고가 났네요/.test(p.$('#tip p').textContent)) bad++;
      p.click('#tip button');
    }
    return G().slot < 9;
  });
  assert.equal(bad, 1);
  // 하루를 마치지 않고 닫으면 다음에 처음부터, 안내도 다시
  const half = p.storage();
  assert.deepEqual(p.errors, []);
  p.close();
  p = await open('?nogl&seed=4', half);
  p.click('#go');
  p.step(12, () => !tip());
  assert.ok(tip());
  p.step(900, () => {
    if (tip()) p.click('#tip button');
    return p.d.body.dataset.mode !== 'night';
  });
  const s = p.storage(),
    dust = G().h.dust;
  p.close();
  p = await open('?nogl&seed=4', s);
  assert.ok(Math.abs(G().h.dust - dust) < 1e-6, '선반 먼지도 이어진다');
  p.click('#go');
  p.step(8);
  assert.doesNotMatch(p.$('#tip p').textContent, /말풍선/);
  p.close();
  // 읽을 수 없는 저장은 치워 두고 새로 시작
  p = await open('?nogl&seed=4', {
    'yokai-house-1': JSON.stringify({ ...JSON.parse(s['yokai-house-1']), cat: { mind: null }, stamps: 1, hist: [1], album: null, s: null, diary: 3 })
  });
  assert.equal(p.$('#go').disabled, false);
  p.click('#go');
  p.step(3);
  assert.equal(p.d.body.dataset.mode, 'day');
  assert.deepEqual(p.errors, []);
  p.close();
});

test('3D 화면과 대신 나오는 그림은 늘 창을 꽉 채운다', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'),
    w = new JSDOM(read('index.html').replace(/<link[^>]*>/g, '').replace('</head>', `<style>${read('style.css')}</style></head>`)).window;
  for (const id of ['view', 'still']) {
    const c = w.getComputedStyle(w.document.getElementById(id));
    assert.deepEqual([c.position, c.width, c.height], ['fixed', '100%', '100%'], id);
  }
});

test('곁에 있기: 놀고, 선물하고, 갈아입히고, 다시 열면 이어진다. 배우는 머리는 그대로', async () => {
  const p = await open('?nogl&seed=5'),
    b = (k, v) => [...p.d.querySelectorAll('.bd button')].find(x => x.dataset.bd === k && (v == null || x.dataset.v === v)),
    hit = (k, v) => {
      const x = b(k, v);
      assert.ok(x && !x.disabled, k + ' ' + v);
      x.click();
      p.step(3);
    },
    me = () => p.w.YH.app.bond.data.who.seorin;
  p.step(1);
  p.click('.bd-knob');
  p.step(4);
  assert.match(p.$('.bd-line').textContent, /[가-힣]/);
  assert.ok(b('do', 'chu').disabled);
  for (const k of ['talk', 'high', 'rps', 'eyes']) {
    hit('do', k);
    if (k === 'high') hit('hit');
    if (k === 'rps') hit('hand', '0');
    p.step(k === 'eyes' ? 20 : 6);
    if (b('quit')) hit('quit');
    p.step(4);
    assert.ok(b('tab', 'do'), k + ' 다음에 돌아오지 않음');
  }
  assert.ok(me().pts > 5);
  hit('tab', 'gift');
  hit('gift', 'muffler');
  p.step(6);
  assert.deepEqual([...me().worn], ['muffler']);
  hit('tab', 'wear');
  hit('wear', 'muffler');
  assert.equal(me().worn.length, 0);
  hit('close');
  assert.equal(p.$('.bd-knob').hidden, false);
  assert.equal(p.d.body.dataset.mode, 'title');
  const pts = me().pts;
  p.click('#go');
  p.step(1);
  assert.equal(p.d.body.dataset.mode, 'day');
  assert.equal(p.$('.bd-knob').hidden, true, '일하는 낮에는 열지 않음');
  assert.deepEqual(p.errors, []);
  const saved = p.storage();
  p.close();
  const q = await open('?nogl', saved);
  assert.equal(q.w.YH.app.bond.data.who.seorin.pts, pts);
  assert.deepEqual(q.errors, []);
  q.close();
});
