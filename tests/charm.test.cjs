// 표정과 몸짓: 이름이 모두 있고, 고르는 일이 배우는 머리를 건드리지 않는지
const test = require('node:test'),
  assert = require('node:assert'),
  { open } = require('./page-env.cjs');

test('고를 수 있는 몸짓과 표정이 모두 있고, 콕 찌르기는 배움과 기분을 바꾸지 않는다', async () => {
  const p = await open('?nogl&seed=5'),
    { YH, CK } = p.w;
  let n = 0;
  const walk = L => {
    if (!Array.isArray(L)) return Object.values(L).forEach(walk);
    if (Array.isArray(L[0])) return L.forEach(walk);
    n++;
    assert.ok(CK.ACTS[L[0]], '없는 몸짓 ' + L[0]);
    if (L[1]) assert.ok(CK.MOODS[L[1]], '없는 표정 ' + L[1]);
  };
  walk(YH.ACTING);
  assert.ok(n > 150, n + '가지');
  for (const who of ['seorin', 'nabi']) for (const k of Object.keys(YH.ACTING.seorin)) assert.ok(YH.ACTING[who][k], who + ' ' + k);
  for (const k of CK.MOE.moods) assert.ok(CK.TAILS[k], '꼬리가 모르는 표정 ' + k);
  for (const a of CK.MOE.acts) for (const t of [0, 0.3, 0.7, 1]) assert.doesNotThrow(() => CK.ACTS[a].f(t, {}, {}, 0, {}), a);
  p.click('#go');
  p.step(3);
  const G = YH.game,
    brain = () => JSON.stringify([Array.from(G.mind.m), G.s, G.today.fb, G.today.praise, G.today.scold]),
    was = brain();
  for (let i = 0; i < 6; i++) G.poke(1);
  assert.equal(brain(), was);
  assert.ok(G.A.m.act);
  assert.deepEqual(p.errors, []);
  p.close && p.close();
});
