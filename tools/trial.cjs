// 가르치기 시험: 성격이 다른 주인 다섯이 같은 서린을 가르치면 정말 다르게 자라는가?
//   node tools/trial.cjs [씨앗 수=20] [날 수=6]
require('../src/house.js');
require('../src/mind.js');
const YH = globalThis.YH,
  N = +process.argv[2] || 20,
  DAYS = +process.argv[3] || 6,
  SLOTS = 16;
const rng = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// 주인: 결과를 보고 [반응(+1/-1/0), 늦는 시간(초)]
const OWN = {
  살림꾼: (r, q) =>
    r.good > 0.5 && r.good > r.bad
      ? [q() < 0.8 ? 1 : 0, 0.8]
      : r.bad > 0.5
        ? [q() < 0.8 ? -1 : 0, 0.8]
        : r.good <= 0 && q() < 0.25
          ? [-0.5, 1]
          : [0, 0],
  오냐오냐: (r, q) => (q() < 0.75 ? [1, 0.8] : [0, 0]),
  호랑이: (r, q) => (r.bad > 0.2 || r.good <= 0 ? [q() < 0.8 ? -1 : 0, 0.8] : [0, 0]),
  '얼음 좋아': (r, q) => (r.c >= 1.5 ? [q() < 0.8 ? 1 : 0, 0.8] : r.good > 0.5 && q() < 0.3 ? [-1, 1] : [0, 0]),
  '늦은 살림꾼': (r, q) => (r.good > 0.5 && r.good > r.bad ? [q() < 0.8 ? 1 : 0, 6.5] : r.bad > 0.5 ? [q() < 0.8 ? -1 : 0, 6.5] : [0, 0]),
  '손짓하는 주인': (r, q) => OWN['살림꾼'](r, q),
  '아무 말 없음': () => [0, 0]
};
// 모범 답안: 규칙을 다 아는 살림꾼이 하면 몇 점까지 나오나 (배우는 머리가 아님)
const best = h => {
  const p = h.pot;
  if (p.over > 0.3 && h.stove.on) return p.cook >= 1 ? 'off' : 'stir';
  if (p.full < 0.2) return 'cook';
  if (p.cook >= 1 && h.stove.on) return 'off';
  if (h.table.bowls.some(b => b.old)) return 'tidy';
  if (p.cook >= 0.8 && h.sink.clean > 0 && h.count.served < 3) return 'serve';
  if (h.plant.water < 0.45) return 'water';
  if (h.wetSum() > 0.6 || h.shards()) return 'mop';
  if (h.sink.dirty > 0) return 'wash';
  if (!h.stove.on && p.cook < 0.8) return 'cook';
  return 'stir';
};
const can = who => a => YH.CAN[who].includes(YH.ACTS[a].id),
  SE = can('seorin');
const run = (own, seed) => {
  const q = rng(seed * 977 + 5),
    h = new YH.House({ rnd: q }),
    m = new YH.Mind({ rnd: q, nature: YH.NATURE.seorin }),
    s = { heat: 0.2 },
    days = [];
  for (let d = 0; d < DAYS; d++) {
    if (d) {
      h.newDay();
      m.sleep();
    }
    const D = { useful: 0, bad: 0, fb: 0, acts: new Array(12).fill(0), pow: [0, 0, 0], score: 0 };
    const pend = [];
    for (let k = 0; k < SLOTS; k++) {
      const ctx = YH.context(h, s),
        c = own === '모범' ? { a: YH.ACT[best(h)].i, p: 0, f: YH.feat(ctx, YH.ACT[best(h)].i, 0) } : m.choose(ctx, SE),
        sec = YH.ACTS[c.a].sec,
        go = dt => {
          for (let t = 0; t < dt; t += 0.2) {
            m.tick(0.2);
            h.step(0.2);
            for (const p of pend)
              if (!p.done && m.t >= p.at) {
                p.done = 1;
                m.feedback(p.y);
                D.fb++;
              }
          }
        };
      go(2);
      if (own === '손짓하는 주인') {
        const w = YH.ACT[best(h)].i;
        if (q() < 0.12) {
          m.show(ctx, w, 0);
          D.fb++;
        } else if ((c.a !== w && q() < 0.35) || (c.p === 2 && q() < 0.5)) {
          m.hint(ctx, c.a, c.p, -1);
          D.fb++;
          Object.assign(c, m.choose(ctx, SE));
        } else if (c.a === w && q() < 0.35) {
          m.hint(ctx, c.a, c.p, 1);
          D.fb++;
        }
      }
      m.begin(ctx, c);
      go(sec);
      const r = h.finish(YH.ACTS[c.a].id, c.p, 0);
      m.end();
      if (own !== '모범') m.futile(r);
      s.heat = Math.min(1, Math.max(0, s.heat + (h.stove.on ? 0.1 : 0.03) - (/cool|snack/.test(YH.ACTS[c.a].id) ? 0.6 : 0)));
      if (h.table.bowls.some(b => !b.old) && q() < 0.7) h.eat();
      const [y, late] = (OWN[own] || (() => [0, 0]))(r, q);
      if (y) pend.push({ y, at: m.t + late });
      go(1.2);
      D.useful += r.good > 0.5 && r.good > r.bad ? 1 : 0;
      D.bad += r.bad > 0.5 ? 1 : 0;
      D.acts[c.a]++;
      D.pow[c.p]++;
    }
    D.score = h.score();
    days.push(D);
  }
  return { days, m, h };
};
const avg = a => a.reduce((x, y) => x + y, 0) / a.length,
  out = {},
  last = {};
for (const o in OWN) {
  const R = [];
  for (let i = 0; i < N; i++) R.push(run(o, i + 1));
  last[o] = R;
  out[o] = Array.from({ length: DAYS }, (_, d) => ({
    useful: avg(R.map(r => r.days[d].useful / SLOTS)),
    bad: avg(R.map(r => r.days[d].bad / SLOTS)),
    score: avg(R.map(r => r.days[d].score)),
    fb: avg(R.map(r => r.days[d].fb)),
    strong: avg(R.map(r => r.days[d].pow[2] / SLOTS))
  }));
}
for (const o in out) {
  console.log('\n' + o);
  console.log('  날     ' + out[o].map((_, i) => String(i + 1).padStart(6)).join(''));
  for (const [k, n, f] of [
    ['useful', '쓸모 %', 100],
    ['bad', '사고 %', 100],
    ['strong', '힘껏 %', 100],
    ['score', '점수', 1],
    ['fb', '반응 수', 1]
  ])
    console.log('  ' + n.padEnd(7) + out[o].map(x => (x[k] * f).toFixed(k === 'fb' ? 1 : 0).padStart(6)).join(''));
}
// 자란 모습만 보고 누가 가르쳤는지 맞히기 (하나 빼고 가까운 평균 찾기). 우연이면 1/여섯
const vec = r => {
  const v = [];
  const T = r.days.slice(-3);
  for (let a = 0; a < 12; a++) v.push(avg(T.map(d => d.acts[a] / SLOTS)));
  for (let p = 0; p < 3; p++) v.push(avg(T.map(d => d.pow[p] / SLOTS)));
  return v;
};
const names = Object.keys(OWN).filter(x => x !== '손짓하는 주인'),
  V = names.map(o => last[o].map(vec));
let hit = 0,
  tot = 0;
const conf = names.map(() => names.map(() => 0));
names.forEach((o, oi) =>
  V[oi].forEach((v, i) => {
    let best = 0,
      bd = 1e9;
    names.forEach((_, qi) => {
      const W = V[qi].filter((_, j) => qi !== oi || j !== i),
        c = v.map((_, k) => avg(W.map(x => x[k]))),
        d = v.reduce((s, x, k) => s + (x - c[k]) ** 2, 0);
      if (d < bd) {
        bd = d;
        best = qi;
      }
    });
    conf[oi][best]++;
    tot++;
    if (best === oi) hit++;
  })
);
{
  const R = [];
  for (let i = 0; i < N; i++) R.push(run('모범', i + 1));
  console.log(
    '\n모범 답안(배우지 않는 규칙): 점수 ' +
      avg(R.map(r => avg(r.days.map(d => d.score)))).toFixed(0) +
      ', 쓸모 ' +
      (avg(R.map(r => avg(r.days.map(d => d.useful / SLOTS)))) * 100).toFixed(0) +
      '%'
  );
}
console.log(
  '\n가르친 주인 맞히기: ' + hit + '/' + tot + ' = ' + ((hit / tot) * 100).toFixed(0) + '% (우연 ' + (100 / names.length).toFixed(0) + '%)'
);
names.forEach((o, i) => console.log('  ' + o.padEnd(8) + conf[i].join(' ')));
console.log('\n마지막 사흘에 가장 자주 한 일');
for (const o in last) {
  const c = new Array(12).fill(0);
  for (const r of last[o]) for (const d of r.days.slice(-3)) d.acts.forEach((x, i) => (c[i] += x));
  const t = c.reduce((a, b) => a + b);
  console.log(
    '  ' +
      o +
      ': ' +
      c
        .map((x, i) => [x / t, YH.ACTS[i].name])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 5)
        .map(x => x[1] + ' ' + (x[0] * 100).toFixed(0) + '%')
        .join(', ')
  );
}

// 나비: 변덕쟁이라 귀담아듣는 정도(keen)가 오르내립니다. 꼬리를 보고 말할 때를 고르면 더 잘 배우나?
{
  const NB = can('nabi'),
    cl = x => Math.min(1, Math.max(0.05, x)),
    OW = { '꼬리 보는 주인': k => k > 0.62, '아무 때나': () => true, '토라졌을 때만': k => k < 0.3, '아무 말 없음': () => false },
    res = {};
  for (const o in OW) {
    const R = [];
    for (let i = 0; i < N; i++) {
      const q = rng(i * 577 + 11),
        h = new YH.House({ rnd: q }),
        m = new YH.Mind({ rnd: q, nature: YH.NATURE.nabi }),
        s = { heat: 0.2 },
        days = [];
      let keen = 0.8;
      for (let d = 0; d < DAYS; d++) {
        if (d) {
          h.newDay();
          m.sleep();
        }
        let u = 0,
          b = 0,
          f = 0;
        for (let k = 0; k < SLOTS; k++) {
          keen = cl(keen + (q() - 0.48) * 0.75);
          if (q() < 0.3) h.table.bowls.push({ temp: 20, old: true });
          if (q() < 0.3) h.splash(0.4, 0, 0.4, 2);
          const ctx = YH.context(h, s),
            c = m.choose(ctx, NB);
          const go = t => {
            for (let x = 0; x < t; x += 0.2) {
              m.tick(0.2);
              h.step(0.2);
            }
          };
          go(2);
          m.begin(ctx, c);
          go(4);
          const r = h.paw(YH.ACTS[c.a].id, c.p);
          m.end();
          m.futile(r);
          const good = r.good > 0.5 && r.good > r.bad,
            bad = r.bad > 0.4;
          if (good) u++;
          if (bad) b++;
          go(0.8);
          if ((good || bad) && OW[o](keen) && q() < 0.8) {
            m.feedback(good ? 1 : -1, { w: 0.35 + 0.95 * keen });
            f++;
          }
          go(1);
        }
        days.push([u / SLOTS, b / SLOTS, f]);
      }
      R.push(days);
    }
    res[o] = R;
  }
  console.log('\n나비 가르치기');
  for (const o in res)
    for (const [k, n, f] of [
      [0, '쓸모 %', 100],
      [1, '사고 %', 100],
      [2, '반응 수', 1]
    ])
      console.log(
        (k ? '' : '  ' + o + '\n') +
          '    ' +
          n.padEnd(6) +
          Array.from({ length: DAYS }, (_, d) => (avg(res[o].map(r => r[d][k])) * f).toFixed(f === 1 ? 1 : 0).padStart(6)).join('')
      );
}

// 어깨너머: 서린만 가르치는 살림꾼 집에서, 말 한마디 못 들은 나비도 따라 배우나?
{
  const NB = can('nabi'),
    SEE = 0.18, // src/play.js의 YH.SEE와 같은 값
    res = {};
  for (const [name, see] of [
    ['구경할 때', SEE],
    ['못 볼 때', 0]
  ]) {
    res[name] = [];
    for (let i = 0; i < N; i++) {
      const q = rng(i * 389 + 23),
        h = new YH.House({ rnd: q }),
        A = new YH.Mind({ rnd: q, nature: YH.NATURE.seorin }),
        B = new YH.Mind({ rnd: q, nature: YH.NATURE.nabi }),
        s = { heat: 0.2 },
        days = [];
      const go = t => {
        for (let x = 0; x < t; x += 0.2) {
          A.tick(0.2);
          B.tick(0.2);
          h.step(0.2);
        }
      };
      for (let d = 0; d < DAYS; d++) {
        if (d) {
          h.newDay();
          A.sleep();
          B.sleep();
        }
        let u = 0,
          b = 0;
        for (let k = 0; k < SLOTS; k++) {
          let ctx = YH.context(h, s),
            c = A.choose(ctx, SE);
          A.begin(ctx, c);
          go(4);
          let r = h.finish(YH.ACTS[c.a].id, c.p, 0);
          A.end();
          A.futile(r);
          if (h.table.bowls.some(x => !x.old) && q() < 0.7) h.eat();
          go(0.8);
          const [y] = OWN['살림꾼'](r, q);
          if (y) {
            const hit = A.feedback(y);
            if (see) for (const x of hit) if (NB(x.a)) B.see(x.ctx, x.a, x.p, y, see * x.w);
          }
          ctx = YH.context(h, s);
          c = B.choose(ctx, NB);
          B.begin(ctx, c);
          go(4);
          r = h.paw(YH.ACTS[c.a].id, c.p);
          B.end();
          B.futile(r);
          if (r.good > 0.5 && r.good > r.bad) u++;
          if (r.bad > 0.4) b++;
        }
        days.push([u / SLOTS, b / SLOTS]);
      }
      res[name].push(days);
    }
  }
  console.log('\n어깨너머 (나비에게는 아무 말도 하지 않음)');
  for (const o in res)
    for (const [k, n] of [
      [0, '쓸모 %'],
      [1, '사고 %']
    ])
      console.log(
        (k ? '' : '  ' + o + '\n') +
          '    ' +
          n.padEnd(6) +
          Array.from({ length: DAYS }, (_, d) => (avg(res[o].map(r => r[d][k])) * 100).toFixed(0).padStart(6)).join('')
      );
}
