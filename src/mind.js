// 배우는 머리. 주인의 칭찬과 꾸중을 예측하는 베이즈 선형 회귀(TAMER 방식)이고, 고를 때는 톰슨 표집을 씁니다.
//   점수(상황, 일, 힘) = 가중치 · 특징.  주인의 반응이 올 때마다 가중치의 평균과 불확실함을 정확히 고칩니다.
(function (root) {
  'use strict';
  const YH = root.YH,
    clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
    NA = YH.ACTS.length;
  // 그녀가 보는 상황. 사람이 읽을 수 있는 여덟 가지뿐입니다
  YH.CTX = [
    ['늘', () => 1],
    ['국이 덜 됐을 때', h => (h.pot.full > 0.15 && h.pot.cook < 1 ? 1 : 0)],
    ['국이 다 됐을 때', h => (h.pot.full > 0.15 && h.pot.cook >= 1 ? 1 : 0)],
    ['국이 넘치려 할 때', h => (h.pot.over > 0.35 ? 1 : 0)],
    ['설거지가 쌓였을 때', h => (h.sink.dirty >= 2 ? 1 : 0)],
    ['바닥이 젖었을 때', h => (h.wetSum() > 0.6 ? 1 : 0)],
    ['화분이 말랐을 때', h => (h.plant.water < 0.45 ? 1 : 0)],
    ['상에 빈 그릇이 있을 때', h => (h.table.bowls.some(b => b.old) ? 1 : 0)],
    ['몸이 더울 때', (h, s) => (s.heat > 0.6 ? 1 : 0)],
    ['선반에 먼지가 쌓였을 때', h => (h.dust > 0.4 ? 1 : 0)],
    ['냄비가 비었을 때', h => (h.pot.full <= 0.15 ? 1 : 0)]
  ];
  const NC = YH.CTX.length,
    NP = YH.PROPS.length,
    D = NA * NC + 3 * NP + 3;
  YH.DIM = D;
  const F1 = NA * NC;
  YH.context = (h, s) => YH.CTX.map(c => c[1](h, s));
  // 특징: [일 x 상황] + [힘 x 만지는 것의 성질] + [힘]
  const feat = (YH.feat = (ctx, a, p) => {
    const ix = [],
      v = [];
    for (let c = 0; c < NC; c++)
      if (ctx[c]) {
        ix.push(a * NC + c);
        v.push(ctx[c]);
      }
    const pr = YH.ACTS[a].prop;
    for (const q of pr) {
      ix.push(F1 + p * NP + YH.PROPS.indexOf(q));
      v.push(1);
    }
    ix.push(F1 + 3 * NP + p);
    v.push(1);
    return { ix, v };
  });

  YH.FUTILE = ['nothing', 'noSoup', 'noBowl', 'emptyStir', 'noPop'];
  YH.SELF = 0.2; // 혼자 깨닫는 몫. 주인의 말 한마디는 1입니다
  YH.Mind = class {
    // o: rnd, noise 반응의 들쭉날쭉함, nature(a, p, ctx) 타고난 마음(주인과 상관없이 끌리는 정도)
    constructor(o) {
      o = Object.assign({ noise: 0.3, sBias: 0.55, sCtx: 0.6, sPow: 0.45, explore: 0.4 }, o);
      this.o = o;
      this.rnd = o.rnd || Math.random;
      this.m = new Float64Array(D);
      this.S = new Float64Array(D * D);
      this.prior = new Float64Array(D);
      for (let i = 0; i < D; i++) {
        const s = i < F1 ? (i % NC === 0 ? o.sBias : o.sCtx) : o.sPow;
        this.S[i * D + i] = s * s;
        this.prior[i] = s * s;
      }
      this.nature = o.nature || (() => 0);
      this.recent = [];
      this.n = 0;
      this.praise = 0;
      this.scold = 0;
      this.t = 0;
      this.book = [];
      this.shyDrill = 0;
    }
    gauss() {
      const u = Math.max(1e-9, this.rnd());
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * this.rnd());
    }
    mean(f) {
      let s = 0;
      for (let k = 0; k < f.ix.length; k++) s += this.m[f.ix[k]] * f.v[k];
      return s;
    }
    variance(f) {
      let s = 0;
      for (let i = 0; i < f.ix.length; i++) for (let j = 0; j < f.ix.length; j++) s += f.v[i] * f.v[j] * this.S[f.ix[i] * D + f.ix[j]];
      return Math.max(0, s);
    }
    // 얼마나 겪어 봤나: 처음의 불확실함 가운데 배우면서 사라진 몫 (0 처음, 1 확실)
    certain(f) {
      let p = 0;
      for (const i of f.ix) p += this.prior[i];
      return clamp(1 - this.variance(f) / p, 0, 1);
    }
    // 관찰 하나: 특징 f에서 반응 y, 믿음의 무게 w
    learn(f, y, w) {
      if (w < 0.02) return;
      const S = this.S,
        n = f.ix.length,
        Sx = new Float64Array(D);
      for (let i = 0; i < D; i++) {
        let s = 0;
        for (let k = 0; k < n; k++) s += S[i * D + f.ix[k]] * f.v[k];
        Sx[i] = s;
      }
      let q = 0;
      for (let k = 0; k < n; k++) q += Sx[f.ix[k]] * f.v[k];
      const r = (this.o.noise * this.o.noise) / w,
        g = 1 / (q + r),
        e = (y - this.mean(f)) * g;
      for (let i = 0; i < D; i++) this.m[i] += Sx[i] * e;
      for (let i = 0; i < D; i++) {
        const a = Sx[i] * g;
        if (a) for (let j = 0; j < D; j++) S[i * D + j] -= a * Sx[j];
      }
      this.n++;
    }
    // 하룻밤: 조금 흐릿해집니다. 습관이 굳지만 다시 배울 틈도 생깁니다
    sleep() {
      for (let i = 0; i < D; i++) {
        this.S[i * D + i] += (this.prior[i] - this.S[i * D + i]) * 0.06;
        this.m[i] *= 0.985;
      }
    }
    // 같은 일을 잇달아 하기는 지루해서 조금 덜 끌립니다
    // 고르기. 톰슨 표집: 가능성마다 '이럴지도 몰라' 하는 점수를 뽑아 가장 높은 것
    choose(ctx, allow) {
      const c = [];
      for (let a = 0; a < NA; a++) {
        if (allow && !allow(a)) continue;
        for (let p = 0; p < 3; p++) {
          const f = feat(ctx, a, p),
            mu = this.mean(f),
            sd = Math.sqrt(this.variance(f)),
            own = this.nature(a, p, ctx) - (a === this.lastA ? 0.3 : 0) + ((this.want && this.want[a]) || 0);
          c.push({ a, p, f, mu, sd, own, s: mu + own + sd * this.o.explore * this.gauss() });
        }
      }
      c.sort((x, y) => y.s - x.s);
      const best = c[0];
      best.sure = this.certain(best.f);
      best.second = c.find(x => x.a !== best.a);
      return best;
    }
    // 일을 시작하고 끝낸 때를 기억해 두었다가, 반응이 오면 누구 몫인지 나눕니다
    begin(ctx, pick) {
      this.lastA = pick.a;
      this.recent.push({ ctx, a: pick.a, p: pick.p, f: pick.f || feat(ctx, pick.a, pick.p), t0: this.t, t1: null });
      if (this.recent.length > 5) this.recent.shift();
    }
    end() {
      const r = this.recent[this.recent.length - 1];
      if (r) r.t1 = this.t;
    }
    tick(dt) {
      this.t += dt;
    }
    // 사람의 반응은 보통 0.2~4초 늦습니다. 일이 벌어진 때가 그 구간과 얼마나 겹치는지로 몫을 매깁니다
    blame() {
      const lo = this.t - 4,
        hi = this.t - 0.2,
        w = [];
      let sum = 0;
      for (const r of this.recent) {
        const a = Math.max(r.t0, lo),
          b = Math.min(r.t1 == null ? hi : r.t1 + 0.6, hi),
          k = Math.max(0, b - a) * (r.t1 == null ? 1 : 1.25);
        w.push(k);
        sum += k;
      }
      return sum > 0.05 ? w.map(x => x / sum) : w.map((_, i) => (i === w.length - 1 ? 1 : 0));
    }
    feedback(y, o) {
      const w = this.blame(),
        hit = [];
      this.recent.forEach((r, i) => {
        if (w[i] > 0.05) {
          const before = this.mean(r.f);
          this.learn(r.f, y, w[i] * ((o && o.w) || 1));
          hit.push({ a: r.a, p: r.p, ctx: r.ctx, w: w[i], before, after: this.mean(r.f) });
        }
      });
      if (y > 0) this.praise++;
      else this.scold++;
      for (const h of hit) this.book.push({ t: this.t, y, a: h.a, p: h.p, ctx: h.ctx, w: h.w, before: h.before, after: h.after });
      return hit;
    }
    // 일을 시작하기 전에 '그거 하려고?'에 답해 준 경우: 그 생각 하나에만 붙음
    hint(ctx, a, p, y, ear) {
      const f = feat(ctx, a, p),
        b = this.mean(f);
      this.learn(f, y, 0.8 * (ear || 1));
      this.book.push({ t: this.t, y, a, p, ctx, w: 1, before: b, after: this.mean(f), hint: 1 });
    }
    // 헛수고: 빈 냄비를 젓거나 다 마신 상을 차리려다 말면, 아무도 말해 주지 않아도 조금은 압니다
    futile(r) {
      const q = this.recent[this.recent.length - 1];
      if (!q || r.good > 0.05 || !r.ev.length || !r.ev.every(e => YH.FUTILE.includes(e.kind))) return false;
      const b = this.mean(q.f);
      this.learn(q.f, -0.5, YH.SELF);
      this.book.push({ t: this.t, y: -0.5, a: q.a, p: q.p, ctx: q.ctx, w: YH.SELF, before: b, after: this.mean(q.f), own: 1 });
      return true;
    }
    // 어깨너머: 옆 사람이 한 일과 들은 말을 보고 조금만 따라 배웁니다
    see(ctx, a, p, y, w) {
      const f = feat(ctx, a, p),
        b = this.mean(f);
      this.learn(f, y, w);
      this.book.push({ t: this.t, y, a, p, ctx, w, before: b, after: this.mean(f), seen: 1 });
    }
    // 시범: 이 상황에서 이 일을, 힘은 빼고. 다른 일은 조금 덜 좋아 보이게 됩니다
    show(ctx, a, p) {
      this.learn(feat(ctx, a, p || 0), 1, 1.1);
      this.book.push({ t: this.t, y: 1, a, p: p || 0, ctx, w: 1, before: 0, after: this.mean(feat(ctx, a, p || 0)), shown: 1 });
    }
    // 겉으로 보여 주는 마음: 이 상황에서 이 일을 할 확률(어림)
    chances(ctx, n, allow) {
      const c = new Float64Array(NA),
        pw = new Float64Array(3),
        keep = this.rnd;
      for (let i = 0; i < (n || 200); i++) {
        const b = this.choose(ctx, allow);
        c[b.a]++;
        pw[b.p]++;
      }
      for (let i = 0; i < NA; i++) c[i] /= n || 200;
      for (let i = 0; i < 3; i++) pw[i] /= n || 200;
      return { act: c, pow: pw };
    }
    save() {
      const U = [];
      for (let i = 0; i < D; i++) for (let j = 0; j <= i; j++) U.push(+this.S[i * D + j].toPrecision(4));
      return { m: Array.from(this.m, x => +x.toFixed(5)), S: U, n: this.n, praise: this.praise, scold: this.scold };
    }
    load(q) {
      if (!q || !q.m || q.m.length !== D || q.S.length !== (D * (D + 1)) / 2) return false;
      this.m.set(q.m);
      for (let i = 0, k = 0; i < D; i++) for (let j = 0; j <= i; j++) this.S[i * D + j] = this.S[j * D + i] = q.S[k++];
      this.n = q.n;
      this.praise = q.praise;
      this.scold = q.scold;
      return true;
    }
  };
  // 타고난 마음. 서린: 힘껏 하는 버릇, 놀기와 간식을 좋아하고, 더우면 냉장고로 갑니다
  YH.NATURE = {
    seorin: (a, p, ctx) => {
      const id = YH.ACTS[a].id;
      let v = [-0.35, 0, 0.28][p];
      if (id === 'snack') v += 0.18;
      if (id === 'snowman') v += 0.12;
      if (id === 'cool') v += ctx[8] ? 0.75 : -0.25;
      if (id === 'owner') v += 0.05;
      if (ctx[3] && (id === 'stir' || id === 'off')) v += 0.35; // 넘치려는 냄비에는 저도 모르게 손이 갑니다
      if (ctx[10] && id === 'cook') v += 0.2; // 빈 냄비는 쓸쓸해 보입니다
      if (ctx[2] && id === 'serve') v += 0.3; // 다 된 국 냄새
      return v;
    },
    nabi: (a, p, ctx) => {
      const id = YH.ACTS[a].id;
      let v = [-0.1, 0.1, 0.12][p];
      if (id === 'snack') v += 0.35;
      if (id === 'owner') v += 0.22;
      if (id === 'wash') v -= 0.45;
      if (id === 'mop') v -= 0.25;
      if (id === 'knock') v += 0.3;
      if (id === 'sun') v += 0.3;
      if (id === 'bat') v += ctx.toy ? 0.4 : 0.12;
      return v;
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
