// 하루의 흐름: 망설이고, 하고, 결과를 보고, 반응을 받습니다. 화면(DOM)은 ui 손잡이로만 만집니다.
(function (root) {
  'use strict';
  const YH = root.YH,
    CK = root.CK,
    { clamp, mix, smooth } = CK,
    V3 = (x, y, z) => new THREE.Vector3(x, y, z),
    pick = (a, r) => a[Math.floor((r || Math.random)() * a.length)];
  YH.SLOTS = 14;
  YH.VIA = { serve: ['stove'], tidy: ['sink'], mop: ['fridge'] }; // 일하는 도중에 들르는 자리
  YH.SEE = 0.18; // 어깨너머로 배우는 몫
  YH.CAT_DAY = 3;
  YH.SOLO = 7; /* 이레마다 가르치지 않고 지켜보는 날 */ // 나비는 사흘째 아침에 옵니다
  // 사고나 결과가 일어났을 때의 몸짓과 표정
  const REACT = {
    ladleStuck: ['startle', 'panic'],
    soupFroze: ['startle', 'panic'],
    boilOver: ['flail', 'panic'],
    burnt: ['startle', 'oops'],
    sinkIce: ['startle', 'surprise'],
    broke: ['startle', 'squeeze'],
    rink: ['startle', 'surprise'],
    plantIce: ['tilt', 'oops'],
    bingsu: ['proud', 'proud'],
    tableIce: ['tilt', 'curious'],
    slid: ['flail', 'panic'],
    sinkStuck: ['tilt', 'curious'],
    served: ['bow', 'happy'],
    servedCool: ['proud', 'smug'],
    washed: ['proud', 'proud'],
    mopped: ['proud', 'happy'],
    watered: ['nod', 'smile'],
    calmed: ['nod', 'smug'],
    snowman: ['hop', 'laugh'],
    nothing: ['tilt', 'oops'],
    noBowl: ['tilt', 'curious'],
    noSoup: ['tilt', 'curious'],
    emptyStir: ['tilt', 'oops'],
    tidied: ['nod', 'happy'],
    tookAway: ['tilt', 'oops'],
    splashed: ['flail', 'squeeze'],
    dusted: ['proud', 'smug'],
    achoo: ['shiver', 'squeeze'],
    catKnock: ['tilt', 'smug'],
    catBat: ['tilt', 'curious'],
    catDangle: ['nod', 'smile'],
    catSun: ['stretch', 'sleepy'],
    overWater: ['tilt', 'oops'],
    lukewarm: ['tilt', 'smug'],
    rawSoup: ['proud', 'smug'],
    burntSoup: ['proud', 'oops'],
    potOn: ['nod', 'smug'],
    fireOff: ['nod', 'smug'],
    stirred: ['nod', 'happy'],
    dizzy: ['tilt', 'oops']
  };

  // 상을 돌아가는 길. 상 둘레 네모를 지나게 되면 모서리를 한두 개 거칩니다
  const BOX = [0.24, 0.74, 1.6, 1.66],
    CORNERS = [
      [0.15, 0.65],
      [1.7, 0.65],
      [1.7, 1.75],
      [0.15, 1.75]
    ];
  const hits = (a, b) => {
    let t0 = 0,
      t1 = 1;
    for (const k of [0, 1]) {
      const d = b[k] - a[k],
        lo = BOX[k],
        hi = BOX[k + 2];
      if (Math.abs(d) < 1e-6) {
        if (a[k] <= lo || a[k] >= hi) return false;
      } else {
        const u = (lo - a[k]) / d,
          v = (hi - a[k]) / d;
        t0 = Math.max(t0, Math.min(u, v));
        t1 = Math.min(t1, Math.max(u, v));
      }
    }
    return t0 < t1;
  };
  YH.route = (a, b) => {
    if (!hits(a, b)) return [b];
    const len = P => P.reduce((n, p, i) => n + Math.hypot(p[0] - (i ? P[i - 1] : a)[0], p[1] - (i ? P[i - 1] : a)[1]), 0),
      ok = P => P.every((p, i) => !hits(i ? P[i - 1] : a, p));
    let best = null;
    const see = P => {
      if (ok(P) && (!best || len(P) < len(best))) best = P;
    };
    CORNERS.forEach((c, i) => {
      see([c, b]);
      for (const k of [1, 3]) see([c, CORNERS[(i + k) % 4], b]);
    });
    return best || [b];
  };
  // 몸을 움직이는 사람. 서린과 나비가 함께 씁니다
  YH.Actor = class {
    constructor(game, spec, home) {
      this.g = game;
      this.P = new CK.Person(spec);
      this.m = new CK.Motion(this.P);
      this.x = home.x;
      this.z = home.z;
      this.yaw = home.yaw;
      this.m.place(home.x, home.z, home.yaw);
      this.v = 0;
      this.path = [];
      this.face = home.yaw;
      this.busy = null;
      this.shadow = game.K.blob();
      game.scene.add(this.P.group);
    }
    go(spot, o) {
      this.path = YH.route([this.x, this.z], [spot.x, spot.z]);
      this.face = spot.yaw;
      this.speed = (o && o.speed) || 1.05;
      return () => !this.path.length && Math.abs(Math.atan2(Math.sin(this.yaw - this.face), Math.cos(this.yaw - this.face))) < 0.12;
    }
    step(dt) {
      const m = this.m;
      let want = this.face,
        v = 0;
      if (this.stun > 0) this.stun -= dt;
      else if (this.path.length) {
        const [tx, tz] = this.path[0],
          dx = tx - this.x,
          dz = tz - this.z,
          d = Math.hypot(dx, dz);
        want = Math.atan2(dx, dz);
        const last = this.path.length === 1,
          da = Math.abs(Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)));
        v = this.speed * clamp(1.25 - da, 0.05, 1) * (last ? clamp(d / 0.35, 0.28, 1) : 1);
        if (d < 0.035 || (!last && d < 0.2)) {
          this.path.shift();
        } else if (d < 0.22 && last) {
          this.x += dx * Math.min(1, (v * dt) / d);
          this.z += dz * Math.min(1, (v * dt) / d);
          want = this.face;
        } else {
          this.x += Math.sin(this.yaw) * v * dt;
          this.z += Math.cos(this.yaw) * v * dt;
        }
      }
      let e = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw));
      this.yaw += clamp(e * (1 - Math.exp(-dt * 9)), -dt * 6, dt * 6);
      this.v += (v - this.v) * (1 - Math.exp(-dt * 9));
      m.speed = this.v;
      m.goal.px = this.x;
      m.goal.pz = this.z;
      m.goal.yaw = this.yaw;
      m.update(dt, this.g.wind);
      this.shadow.position.x = this.x;
      this.shadow.position.z = this.z + 0.02;
      this.shadow.material.opacity = 1 - (m.air || 0) * 3;
    }
    // f 손가락, q 손바닥 방향은 몸 기준입니다(z 앞, 왼손이 +x). grip이면 p는 손이 아니라 쥐는 물건의 자리
    hand(s, p, o) {
      if (p && o && o.grip) {
        const c = Math.cos(this.yaw),
          n = Math.sin(this.yaw),
          F = V3(...o.f).normalize(),
          Q = V3(...o.q);
        Q.addScaledVector(F, -Q.dot(F)).normalize();
        const x = F.x * 0.022 + Q.x * 0.03,
          z = F.z * 0.022 + Q.z * 0.03;
        p = V3(p.x - c * x - n * z, p.y - F.y * 0.022 - Q.y * 0.03, p.z + n * x - c * z);
      }
      this.m.arm[s] = p ? Object.assign({ p }, o) : null;
    }
    free() {
      this.m.arm.L = this.m.arm.R = null;
    }
    head() {
      return this.P.bones.Head.getWorldPosition(V3());
    }
  };

  YH.Game = class {
    // o: scene, K 부엌, cam, ui, rnd, save
    constructor(o) {
      Object.assign(this, o);
      this.rnd = o.rnd || Math.random;
      this.h = new YH.House({ rnd: this.rnd });
      this.h.onEvent = e => this.event(e);
      this.scene = o.K.scene;
      this.s = { heat: 0.2, shy: 0, nerves: 0, habit: 0, trust: 0.3 };
      this.mind = new YH.Mind({ rnd: this.rnd, nature: YH.NATURE.seorin });
      this.who = 'seorin';
      this.SAY = YH.SAY;
      this.sel = 'seorin';
      this.cat = null;
      this.queue = [];
      this.allow = this.allowFor(this);
      this.A = new YH.Actor(this, CK.SEORIN, YH.SPOT.owner);
      this.mode = 'title';
      this.co = null;
      this.wait = 0;
      this.slot = 0;
      this.t = 0;
      this.shot = 'room';
      this.shotT = 0;
      this.album = {};
      this.hist = [];
      this.today = null;
      this.intent = null;
      this.left = { show: 3, snack: 2 };
      this.speed = 1;
      this.wind = { x: 0, z: 0 };
      this.camP = V3(0, 1.5, 4.4);
      this.camL = V3(0, 1.2, 0);
      this.camF = 30;
      this.guests = [];
    }
    // 두 사람이 함께 쓰는 부엌: 같은 자리나 걸레를 동시에 잡지 않게
    allowFor(R) {
      const can = {};
      for (const id of YH.CAN[R.who]) can[YH.ACT[id].i] = 1;
      const g = R.main || R;
      return a => {
        if (!can[a]) return false;
        const O = R === g ? g.cat : g,
          n = O && O.co && (O.now || O.intent);
        if (!n) return true;
        const A = YH.ACTS[a],
          B = YH.ACTS[n.a];
        if (A.where === 'owner' && B.where === 'owner') return false;
        const far = (p, q) => Math.hypot(YH.SPOT[p].x - YH.SPOT[q].x, YH.SPOT[p].z - YH.SPOT[q].z);
        if (far(A.where, B.where) <= 0.85) return false;
        // 도중에 들르는 자리까지 겹치지 않게
        return [A.where, ...(YH.VIA[A.id] || [])].every(p => [B.where, ...(YH.VIA[B.id] || [])].every(q => far(p, q) > 0.5));
      };
    }
    // 나비를 들입니다. 배우는 머리와 기분은 따로 갖고, 부엌과 하루는 서린과 함께 씁니다
    addCat(q) {
      const g = this,
        c = Object.create(this);
      Object.assign(c, {
        main: g,
        who: 'nabi',
        SAY: YH.SAY_NABI,
        s: { heat: 0.2, shy: 0, nerves: 0, habit: 0, trust: 0.25, keen: 0.8 },
        mind: new YH.Mind({ rnd: this.rnd, nature: YH.NATURE.nabi }),
        A: new YH.Actor(this, CK.NABI, YH.SPOT.sun),
        co: null,
        wait: 0,
        intent: null,
        now: null,
        demo: null,
        lastLine: '',
        slipAt: 0,
        today: this.catDayLog(),
        envy: 0
      });
      for (const k of ['lad', 'held', 'mopP', 'mopOn', 'canOn', 'canP', 'doorOn', 'popOn', 'gust'])
        Object.defineProperty(c, k, {
          get: () => g[k],
          set: v => {
            g[k] = v;
          }
        });
      c.allow = this.allowFor(c);
      this.cat = c;
      if (q) {
        c.mind.load(q.mind);
        Object.assign(c.s, q.s);
      }
      c.burstShy = function () {
        const m = this.A.m;
        this.s.shy = 0.1;
        this.s.keen = 0.1;
        m.play('stretch');
        m.flash('pout', 2.2);
        this.say('bored');
      };
      this.guests = [c.A];
      return c;
    }
    catDayLog() {
      return { useful: 0, bad: 0, acts: [], fb: 0, praise: 0, scold: 0 };
    }
    get picked() {
      return this.sel === 'nabi' && this.cat ? this.cat : this;
    }
    pick(who) {
      if (who === 'nabi' && !this.cat) return;
      this.sel = who;
      this.shotT = 0;
      this.ui.pick && this.ui.pick(who);
    }
    later(sec, f) {
      this.queue.push({ t: sec, f });
    }
    // 나비의 하루. 차례마다 귀담아듣는 마음(keen)이 오르내리고, 꼬리에 그대로 드러납니다
    *catDay() {
      const s = this.s;
      yield 2 + this.rnd() * 2;
      for (;;) {
        s.keen = clamp(s.keen + (this.rnd() - 0.48) * 0.75, 0.05, 1);
        yield* this.turn();
        yield 0.6 + this.rnd() * 1.4;
      }
    }
    slip() {
      const A = this.A,
        g = this.main;
      this.slipAt = this.t + 5;
      A.stun = 1.5;
      A.m.play('slip', { big: 1 });
      A.m.flash('panic', 1.7);
      this.s.nerves = clamp(this.s.nerves + 0.25, 0, 1.2);
      this.h.say('catSlip', { who: 'nabi' });
      this.say('catSlip');
      this.sfx('mew');
      this.focus('mid', 1.8);
      g.later(2.1, () => {
        g.A.m.flash('oops', 2);
        g.say('catSlipBy');
      });
    }
    say(k, o) {
      const L = this.SAY[k];
      if (!L) return;
      // 주머니에서 하나씩 꺼내 다 쓰면 다시 섞습니다. 같은 말이 잇달아 나오지 않게
      const B = (this.bag = Object.prototype.hasOwnProperty.call(this, 'bag') ? this.bag : {});
      if (!B[k] || !B[k].length) {
        B[k] = L.map((_, i) => i);
        for (let i = B[k].length - 1; i > 0; i--) {
          const j = Math.floor(this.rnd() * (i + 1));
          [B[k][i], B[k][j]] = [B[k][j], B[k][i]];
        }
        if (L.length > 1 && L[B[k][B[k].length - 1]] === this.lastLine) B[k].unshift(B[k].pop());
      }
      const t = (this.lastLine = L[B[k].pop()]);
      this.A.m.talk = Math.min(2.4, 0.5 + t.length * 0.055);
      this.ui.speak(t, Object.assign({ who: this.who, sec: 2.2 + t.length * 0.07 }, o));
    }
    leak() {
      const s = this.s;
      return 1.7 * Math.max(0, s.shy - 0.5) + 1.3 * Math.max(0, s.nerves - 0.5);
    }
    event(e) {
      if (this.today && this.mode === 'day') {
        const v = this.today.ev;
        v[e.kind] = (v[e.kind] || 0) + 1;
        if (e.kind === 'snowman') this.today.snow = Math.max(this.today.snow || 0, e.size);
      }
      // 부엌에서 일어난 일
      const al = YH.ALBUM.find(a => a[0] === e.kind);
      if (al && (!al[3] || al[3](e)) && !this.album[e.kind]) {
        this.album[e.kind] = { day: this.h.day };
        this.fresh = this.fresh || [];
        this.fresh.push(e.kind);
        this.ui.album(al);
      }
      if (this.mode !== 'day') return;
      const K = this.K,
        sp = YH.SPOT;
      if (e.kind === 'boilOver') {
        K.burst(0, K.sx, 1.09, K.sz + 0.06, 16, { v: 0.5, up: 0.25, g: 1.6, size: 0.06, life: 0.8, col: [1, 0.95, 0.85] });
        this.surprise(e.kind);
      }
      if (e.kind === 'iceFloor' && e.n > 1) {
        this.sfx('ice');
      }
      if (e.kind === 'slid') {
        this.surprise('slid');
      }
      if (e.kind === 'broke') {
        this.sfx('break');
      }
      if (e.kind === 'burnt') {
        this.surprise('burnt');
      }
      const c = this.cat;
      if (c && c.co) {
        if (e.kind === 'iceFloor' && e.x != null && Math.hypot(c.A.x - e.x, c.A.z - e.z) < 1.15 && !(c.A.P.tell && c.A.P.tell.ice > 0)) {
          c.A.P.tell.ice = 7;
          this.later(0.4, () => {
            this.h.say('iceTail', { who: 'nabi' });
            c.A.m.play('startle', { big: 1 });
            c.say('iceTail');
            this.sfx('mew');
            this.later(2.4, () => {
              this.A.m.flash('oops', 2);
              this.say('iceTailBy');
            });
          });
        }
        if (e.kind === 'catBat')
          this.later(1.6, () => {
            this.A.m.play('startle');
            this.A.m.flash('sad', 2.6);
            this.say('catBatBy');
          });
      }
    }
    surprise(kind) {
      if (this.A.m.act && this.A.m.act.o.big) return;
      const R = this.reaction(kind, REACT[kind]);
      this.pendingReact = null;
      this.A.m.play(R[0], { big: 1 });
      this.A.m.flash(R[1], 1.8);
      // 같은 일이 금방 또 일어나면 놀라기만 합니다
      const W = (this.told = this.told || {});
      if (!(this.t < W[kind])) this.say(kind);
      W[kind] = this.t + 45;
      this.focus('room', 1.6);
    }
    sfx(n, v) {
      if (this.sound) this.sound.play(n, v);
    }
    focus(shot, sec) {
      const g = this.main || this;
      if (g.sel !== this.who) return;
      g.shot = shot;
      g.shotT = sec;
    }

    // ---- 하루 ----
    startDay() {
      this.K.decorate(this.stamps || 0);
      this.solo = this.h.day % YH.SOLO === 0;
      this.mode = 'day';
      this.slot = 0;
      this.left = { show: 3, snack: this.bonus ? 3 : 2 };
      this.bonus = false;
      this.envy = 0;
      this.mind.want = null;
      this.demo = null;
      this.today = { day: this.h.day, useful: 0, bad: 0, acts: [], fb: 0, ev: {}, start: this.belief(), praise: 0, scold: 0 };
      this.s.shy = 0;
      this.s.nerves *= 0.3;
      this.s.heat = 0.2;
      this.mind.recent = [];
      this.fresh = [];
      if (this.h.day >= YH.CAT_DAY && !this.cat) {
        this.addCat();
        this.newCat = 1;
      }
      const c = this.cat;
      if (c) {
        c.envy = 0;
        c.demo = null;
        c.mind.want = null;
        c.today = this.catDayLog();
        c.today.start = c.belief();
        c.mind.recent = [];
        c.s.shy = 0;
        c.s.nerves *= 0.3;
        c.co = c.catDay();
        c.wait = this.newCat ? 99 : 1;
      }
      this.wish = YH.wishFor(this.h.day, this.rnd, this.wished || []);
      if (this.wish) this.wished = [...(this.wished || []), this.wish.id].slice(-6);
      this.co = this.day();
      this.wait = 0;
      this.ui.day(this.h.day);
    }
    *day() {
      const A = this.A,
        m = A.m;
      A.free();
      m.pose = 'clasp';
      m.mood = 'happy';
      if (this.h.day === 1) yield* this.arrive();
      else if (this.newCat) yield* this.catArrive();
      else if (this.solo) {
        this.focus('close', 5);
        this.say2('오늘은 저희끼리 해 볼게요. 보기만 하세요. 손대면 얼려요.');
        m.play('proud');
        yield 3.6;
      } else {
        const y = this.recall();
        if (y) this.say2(y);
        else this.say('morning');
        yield y ? 2.6 : 1.6;
      }
      // 해 질 무렵에 고른 시범도 보여 주고 끝냅니다
      while (this.slot < YH.SLOTS || this.demo) {
        yield* this.turn();
        this.slot = Math.min(YH.SLOTS, this.slot + 1);
        this.ui.clock(this.slot / YH.SLOTS);
      }
      this.ui.intent(null, 'seorin');
      this.intent = null;
      A.free();
      m.pose = 'clasp';
      yield A.go(YH.SPOT.owner);
      this.focus('close', 3);
      m.play('bow');
      const sc = this.h.score();
      this.say(sc >= 55 ? 'goodDay' : sc >= 20 ? 'okDay' : 'badDay');
      yield 2.6;
      this.endDay();
    }
    say2(t, o) {
      this.A.m.talk = Math.min(2.4, 0.5 + t.length * 0.055);
      this.ui.speak(t, Object.assign({ who: this.who, sec: 2.2 + t.length * 0.07 }, o));
    }
    *arrive() {
      const m = this.A.m;
      this.focus('close', 9);
      m.play('bow');
      this.say2('오늘부터 하숙하게 된 서린이에요. 산에서 왔어요.');
      yield 3.4;
      m.play('proud');
      this.say2('살림이요? 식은 죽 먹기죠. 전 뭐든 식히거든요.');
      yield 3.4;
      this.ui.tip('start');
      m.pose = 'clasp';
      yield 0.8;
    }
    *catArrive() {
      const c = this.cat,
        m = c.A.m;
      this.newCat = 0;
      this.pick('nabi');
      m.pose = 'nap';
      m.mood = 'asleep';
      this.shot = 'close';
      this.shotT = 99;
      yield 1.2;
      this.say2('…부엌에 고양이가 있는데요.');
      yield 2.6;
      m.pose = 'rest';
      m.mood = 'smug';
      m.play('stretch');
      yield 1.6;
      m.look = this.camP.clone();
      c.say2(YH.SAY_NABI.hello[0]);
      yield 3.2;
      this.say('catCame');
      yield 2.4;
      c.say2(YH.SAY_NABI.hello2[0]);
      yield 3.2;
      this.pick('seorin');
      this.ui.tip('cat');
      c.wait = 1;
    }
    // 어제 일기에서 가장 크게 배운 것을 아침에 꺼냅니다
    recall() {
      const d = (this.diaries || [])[this.diaries ? this.diaries.length - 1 : 0],
        x = d && d.learnt[0];
      if (!x || !x.n || this.rnd() < 0.35) return '';
      return x.up
        ? pick([`어제 배운 거 안 잊었어요. ${x.n}, ${['살살', '조금만 차갑게', '힘껏'][x.p]}. 맞죠?`, `꿈에서도 연습했어요. ${x.n}요.`], this.rnd)
        : pick([`${x.n}, 오늘은 안 할게요. …안 하고 싶어요. 아마도요.`, `어제 혼난 거 기억해요. ${x.n}. 네, 네.`], this.rnd);
    }
    // 한 번의 차례: 고르기 → 망설임 → 하기 → 결과 → 반응 기다리기
    *turn() {
      const A = this.A,
        m = A.m,
        s = this.s;
      A.free();
      m.pose = s.nerves > 0.55 ? 'apron' : 'clasp';
      m.mood = this.baseMood();
      let ctx = YH.context(this.h, s),
        c = this.mind.choose(ctx, this.allow),
        tries = 0;
      if (this.demo) {
        c = { a: this.demo.a, p: 0, sure: 1, f: YH.feat(ctx, this.demo.a, 0), demo: 1 };
      }
      for (;;) {
        const sp = YH.SPOT[YH.ACTS[c.a].where];
        this.intent = { a: c.a, p: c.p, sure: c.sure, ctx, ans: 0, at: tries ? -9 : this.t };
        this.ui.intent(this.intent, this.who);
        if (c.demo) {
          this.intent.demo = 1;
          // 다른 사람이 그 자리에 있으면 비킬 때까지 기다립니다
          for (let t = 0; t < 7 && !this.allow(c.a); t += 0.3) yield 0.3;
          break;
        }
        const unsure = c.sure < 0.35;
        if (unsure && this.rnd() < 0.5) {
          m.look = this.camP.clone();
          if (this.rnd() < 0.3) this.say('unsure');
          m.flash('curious', 1.4);
        } else m.look = V3(sp.x, 1.1, sp.z - 0.5);
        // 배운 값이 말로 새어 나옵니다: 좋아할 줄 알고 하거나, 혼날 줄 알면서 하거나
        if (!unsure && !tries && this.t > (this.hintAt || 0) && this.rnd() < 0.45) {
          const k = c.mu > 0.6 ? 'known' : c.mu < -0.25 ? 'sly' : '';
          if (k) {
            this.hintAt = this.t + 55;
            this.say(k);
            if (k === 'sly') m.flash('oops', 1.4);
          }
        }
        if (this.rnd() < 0.5) this.act(unsure ? 'unsure' : 'sure');
        let T = (unsure ? 2.6 : 2.0) * (this.h.day === 1 ? 1.25 : 1);
        if (this.solo) T = 0.9;
        while (T > 0 && !this.intent.ans && !this.demo) {
          T -= this.dt;
          yield 0;
        }
        if (this.demo) {
          c = { a: this.demo.a, p: 0, sure: 1, f: YH.feat(ctx, this.demo.a, 0), demo: 1 };
          continue;
        }
        if (this.intent.ans < 0 && tries < 3) {
          tries++;
          m.play('shake');
          this.say('hintNo');
          yield 0.9;
          ctx = YH.context(this.h, s);
          const bad = c.a,
            bp = c.p;
          for (let k = 0; k < 6; k++) {
            c = this.mind.choose(ctx, this.allow);
            if (c.a !== bad || c.p !== bp) break;
          }
          continue;
        }
        if (this.intent.ans > 0) {
          m.play('nod');
          this.say('hintYes');
          yield 0.5;
        }
        break;
      }
      const id = YH.ACTS[c.a].id;
      this.now = { id, a: c.a, p: c.p };
      this.mind.begin(ctx, c);
      if (c.demo) {
        this.say('watch');
        this.mind.show(ctx, c.a, 0);
        this.demo = null;
      }
      const res = yield* this.perform(id, c.p);
      this.mind.end();
      if (res) this.mind.futile(res);
      this.intent = null;
      this.ui.intent(null, this.who);
      if (res) {
        this.today.acts.push([c.a, c.p]);
        if (res.good > 0.5 && res.good > res.bad) this.today.useful++;
        if (res.bad > 0.5) this.today.bad++;
        yield* this.react(res);
      }
      s.heat = clamp(s.heat + (this.h.stove.on ? 0.1 : 0.02) - (id === 'cool' ? 0.7 : id === 'snack' ? 0.4 : 0), 0, 1);
      A.free();
      m.look = this.camP.clone();
      this.now = null;
      yield 1.1;
      const b = !this.main && this.h.table.bowls.find(x => !x.old);
      if (b && this.rnd() < 0.8) yield* this.eat(b);
    }
    baseMood() {
      const s = this.s;
      if (this.main) return s.nerves > 0.55 ? 'angry' : s.keen > 0.62 ? 'happy' : s.keen < 0.3 ? 'pout' : 'smug';
      return s.nerves > 0.55 ? 'sad' : s.shy > 0.55 ? 'shy' : s.heat > 0.75 ? 'sleepy' : s.trust > 0.5 ? 'happy' : 'calm';
    }
    *eat(b) {
      this.h.eat();
      this.ui.eat(b);
      this.sfx(b.frozen ? 'ice' : 'cup');
      this.A.m.look = this.camP.clone();
      yield 1;
    }
    *react(r) {
      const A = this.A,
        m = A.m,
        e = r.ev.filter(x => x.kind !== 'nothing').slice(-1)[0] || r.ev[0];
      const extra = this.h.log.slice(-6).find(x => x.t === this.h.t && /broke|slid/.test(x.kind)),
        k = extra ? extra.kind : e && e.kind,
        g = this.main || this;
      if (!k) return;
      const R = this.reaction(k, REACT[k]);
      if (R) {
        A.free();
        m.look = this.camP.clone();
        if (A.z < 0) {
          A.face = A.x > 0.9 ? -0.35 : A.x < -0.9 ? 0.35 : 0;
          yield 0.28;
        }
        m.play(R[0]);
        m.flash(R[1], 2.2);
        if (r.bad > 0.5) {
          this.focus('mid', 2.6);
          this.sfx('oops');
          if (g.slot > 0) this.ui.tip('bad');
        } else if (r.good > 0.5) {
          this.focus('mid', 2.2);
          this.sfx('good');
        }
      }
      this.say(k);
      this.chat(k);
      yield 1.5;
    }
    get other() {
      return this.main || this.cat;
    }
    // 한 사람의 일에 다른 한 사람이 끼어드는 말
    chat(k) {
      const O = this.other,
        g = this.main || this,
        L = O && O.co && !(this.main ? g.newCat : 0) && YH.CHAT[O.who][k];
      if (!L || g.t < (g.chatAt || 0) || O.A.stun > 0 || (O.now && O.now.id === 'sun') || g.rnd() > 0.6) return;
      g.chatAt = g.t + 13;
      g.later(2.3, () => {
        if (g.mode !== 'day') return;
        const h = this.A.head();
        if (!O.now) {
          O.A.m.look = h;
          if (!O.A.path.length && !O.A.m.act) O.act('chat');
        }
        O.A.m.flash(L[1], 2.2);
        O.say2(pick(L[0], g.rnd));
      });
    }
    // 한 사람만 말을 들으면 다른 한 사람도 듣고 있습니다: 어깨너머로 조금 배우고, 칭찬이 쏠리면 샘을 냅니다
    overhear(hit, y, kind) {
      const O = this.other,
        g = this.main || this;
      if (!O || !O.co) return;
      if (y > 0) this.envy = 0;
      if (this.envy === 0) this.mind.want = null;
      if (O.now && O.now.id === 'sun') return;
      for (const h of hit || []) if (h.ctx && YH.CAN[O.who].includes(YH.ACTS[h.a].id)) O.mind.see(h.ctx, h.a, h.p, y, YH.SEE * h.w);
      if (y < 0) return;
      O.envy = Math.min(1.2, (O.envy || 0) + (kind === 'praise' ? 0.3 : 0.4));
      if (O.envy > 0.85 && g.t > (O.envyAt || 0)) {
        O.envyAt = g.t + 40;
        g.later(1.9, () => O.sulk());
      }
    }
    // 샘: 서린은 냉기가 새고, 나비는 귀가 쫑긋해져서 다음 말을 잘 듣습니다. 둘 다 주인 옆에 오고 싶어집니다
    sulk() {
      const g = this.main || this;
      if (g.mode !== 'day') return;
      this.envy = 0.5;
      this.mind.want = { [YH.ACT.owner.i]: 0.7, [(this.main ? YH.ACT.knock : YH.ACT.snowman).i]: 0.25 };
      this.A.m.flash('pout', 2.6);
      if (!this.now) this.act('sulk');
      if (this.main) this.s.keen = 1;
      else {
        this.s.nerves = clamp(this.s.nerves + 0.45, 0, 1.2);
        const h = this.A.head();
        this.K.burst(1, h.x, h.y - 0.4, h.z, 8, { v: 0.6, up: 0.3, size: 0.05, life: 1.2, spin: 2, col: [0.84, 0.94, 1] });
      }
      this.h.say('envy', { who: this.who });
      this.say('envy');
    }

    // ---- 몸으로 하기 ----
    *perform(id, p) {
      const A = this.A,
        m = A.m,
        K = this.K,
        h = this.h,
        T = YH.SPOT,
        L = () => (this.main ? -9 : this.leak()),
        cold = (x, y, z, n) => {
          if (p + L() >= 1.5) {
            K.burst(1, x, y, z, n || 14, { v: 0.7, up: 0.5, size: 0.055, life: 1.2, spin: 2, col: [0.82, 0.93, 1] });
            this.sfx('ice');
          } else if (p + L() >= 0.8) K.burst(1, x, y, z, 5, { v: 0.35, up: 0.3, size: 0.035, life: 1, spin: 2, col: [0.85, 0.94, 1] });
        };
      const done = () => (this.main ? h.paw(id, p) : h.finish(id, p, L()));
      m.look = null;
      let r;
      const over = (sec, f) => {
        let t = 0;
        return () => {
          t += this.dt;
          f(Math.min(1, t / sec), t);
          return t >= sec;
        };
      };
      // 손잡이가 선 물건을 쥐는 손, 냄비에 얹은 왼손
      const ROD = { R: { curl: 0.9, grip: 1, f: [0.3, -0.12, 0.95], q: [0.95, 0, -0.3] }, L: { curl: 0.9, grip: 1, f: [-0.3, -0.12, 0.95], q: [-0.95, 0, -0.3] } },
        POT = { curl: 0.3, shape: 'cup', f: [-0.15, -0.3, 0.94], q: [-0.95, -0.25, -0.2] };
      switch (id) {
        case 'cook': {
          yield A.go(T.stove);
          m.look = V3(K.sx, 0.95, K.sz);
          m.mood = 'focus';
          if (h.pot.full < 0.3 || h.pot.burnt) {
            for (let i = 0; i < 3; i++) {
              A.hand('R', V3(K.sx + 0.1, 1.34, K.sz + 0.14), { curl: 0.7, f: [0.3, -0.25, 0.92], q: [0.1, -0.95, -0.25] });
              A.hand('L', V3(K.sx - 0.17, 1.06, K.sz + 0.08), POT);
              yield 0.32;
              const c = [['#5fae5a'], ['#fdf8ea'], ['#e86a3a']][i][0];
              K.burst(2, K.sx + 0.06, 1.28, K.sz + 0.04, 5, { v: 0.12, up: -0.4, g: 3, size: 0.035, life: 0.45, col: c });
              A.hand('R', V3(K.sx + 0.03, 1.22, K.sz + 0.1), { curl: 0.1, f: [0.3, -0.25, 0.92], q: [0.1, -0.95, -0.25] });
              this.sfx('plop');
              yield 0.3;
            }
          }
          A.hand('R', V3(K.sx + 0.16, 0.925, K.sz + 0.29), { curl: 0.6, f: [0, -0.4, 1], q: [0.3, -0.9, -0.4] });
          yield 0.5;
          this.sfx('fire');
          cold(K.sx, 1.05, K.sz);
          r = done();
          yield 0.5;
          break;
        }
        case 'stir': {
          yield A.go(T.stove);
          m.look = V3(K.sx, 1.0, K.sz);
          m.mood = 'focus';
          const w = p === 2 ? 11 : p ? 7.5 : 5;
          yield over(2.4, (u, t) => {
            const a = t * w,
              x = K.sx + Math.cos(a) * 0.052,
              z = K.sz + Math.sin(a) * 0.045;
            this.lad = [x, K.pot.position.y + 0.055 + 0.05 * h.pot.full, z];
            A.hand('R', V3(x, this.lad[1] + 0.2, z + 0.065), ROD.R);
            A.hand('L', V3(K.sx - 0.17, 1.06, K.sz + 0.08), POT);
            if (Math.random() < 0.06) this.sfx('stir');
          });
          cold(K.sx, 1.1, K.sz);
          r = done();
          if (r.ev.some(e => e.kind === 'ladleStuck')) {
            yield over(1.3, (u, t) => {
              const k = Math.abs(Math.sin(t * 9)) * 0.03;
              K.pot.position.y = 0.945 + k;
              this.lad[1] = 1.06 + k;
              A.hand('R', V3(this.lad[0], this.lad[1] + 0.24, this.lad[2] + 0.065), ROD.R);
              A.hand('L', V3(this.lad[0], this.lad[1] + 0.16, this.lad[2] + 0.065), ROD.L);
              m.flash('squeeze', 0.4);
            });
            K.pot.position.y = 0.945;
          } else yield 0.3;
          this.lad = null;
          break;
        }
        case 'off': {
          yield A.go(T.stove);
          m.look = V3(K.sx, 0.95, K.sz);
          A.hand('R', V3(K.sx + 0.16, 0.925, K.sz + 0.29), { curl: 0.6, f: [0, -0.4, 1], q: [0.3, -0.9, -0.4] });
          yield 0.6;
          this.sfx('click');
          cold(K.sx, 1.05, K.sz);
          r = done();
          yield 0.3;
          break;
        }
        case 'serve': {
          const ok = h.pot.full >= 0.15 && h.sink.clean > 0;
          if (ok) {
            yield A.go(T.stove);
            m.look = V3(K.sx, 1.0, K.sz);
            this.held = { frozen: h.pot.ice > 0 };
            m.mood = 'focus';
            yield over(1.1, u => {
              const y = 1.08 + Math.sin(u * Math.PI) * 0.1;
              this.lad = u < 0.85 ? [K.sx + 0.03 + u * 0.1, y, K.sz + 0.02 + u * 0.05] : null;
              A.hand('R', V3(K.sx + 0.03 + u * 0.1, y + 0.2, K.sz + 0.085 + u * 0.05), ROD.R);
              A.hand('L', V3(K.sx - 0.16, 1.108, K.sz + 0.17), { curl: 0.3, shape: 'cup', q: [0, 1, 0], f: [-0.4, 0.05, 0.9] });
              this.held.p = [K.sx - 0.16, 1.13, K.sz + 0.16];
            });
            this.lad = null;
            A.free();
            m.pose = 'carry';
            this.held.p = null;
            this.sfx('plop');
            yield 0.3;
          }
          yield A.go(T.table, { speed: p === 2 ? 1.3 : 0.8 });
          m.look = V3(K.tx, 0.75, K.tz);
          if (ok) {
            const n = h.table.bowls.length,
              bx = K.tx - 0.3 + n * 0.2;
            yield over(0.7, u => {
              const q = V3(mix(A.x, bx, u), mix(1.1, 0.8, u), mix(A.z + 0.28, K.tz, u));
              this.held.p = [q.x, q.y - 0.02, q.z];
              A.hand('L', V3(q.x + 0.07, q.y + 0.02, q.z - 0.03), { curl: 0.4 });
              A.hand('R', V3(q.x - 0.07, q.y + 0.02, q.z - 0.03), { curl: 0.4 });
              m.goal.cx += 0.25 * u;
            });
            cold(bx, 0.82, K.tz);
            this.held = null;
          }
          r = done();
          this.sfx('cup');
          m.pose = 'clasp';
          yield 0.4;
          break;
        }
        case 'wash': {
          yield A.go(T.sink);
          m.look = V3(K.kx, 0.9, -1.35);
          m.mood = 'focus';
          K.stream.visible = h.sink.ice < 0.35;
          this.sfx('water');
          const w = p === 2 ? 13 : 8;
          yield over(2.8, (u, t) => {
            const a = t * w;
            A.hand('L', V3(K.kx - 0.1, 0.985 + 0.012 * Math.sin(a), -1.28), { curl: 0.45, f: [-0.4, -0.5, 0.77], q: [-0.55, -0.6, -0.6] });
            A.hand('R', V3(K.kx + 0.05 + Math.cos(a) * 0.05, 1.0 + Math.sin(a) * 0.035, -1.28), { curl: 0.4, f: [0.45, -0.5, 0.74], q: [0.35, -0.75, -0.55] });
            if (Math.random() < 0.1)
              K.burst(0, K.kx + (Math.random() - 0.5) * 0.2, 0.99, -1.32, 1, {
                v: 0.12,
                up: 0.35,
                size: 0.028,
                life: 0.9,
                alpha: 0.7,
                col: [0.94, 0.98, 1]
              });
          });
          cold(K.kx, 1.0, -1.34, 18);
          K.stream.visible = false;
          const b = h.count.broken;
          r = done();
          if (h.count.broken > b) {
            K.toss(K.kx + 0.2, 1.0, -1.2, K.kx + 0.32, -0.35);
          }
          yield 0.3;
          break;
        }
        case 'mop': {
          yield A.go({ x: -1.12, z: -0.62, yaw: Math.PI * 1.1 });
          this.mopOn = true;
          m.pose = 'carry';
          yield 0.2;
          yield A.go(T.floor);
          m.mood = 'focus';
          const w = p === 2 ? 8 : 4.6;
          this.sfx('mop');
          yield over(3.0, (u, t) => {
            const a = Math.sin(t * w),
              c = Math.cos(A.yaw),
              s = Math.sin(A.yaw),
              W = (x, z) => [A.x + c * x + s * z, A.z - s * x + c * z],
              b = W(a * 0.34, 0.52),
              t1 = W(a * 0.06 + 0.02, 0.2);
            this.mopP = { x: b[0], z: b[1], tx: t1[0], tz: t1[1] };
            const H = k => V3(mix(b[0], t1[0], k), mix(0.05, 1.18, k), mix(b[1], t1[1], k));
            A.hand('R', H(0.98), { curl: 0.95, grip: 1, f: [0.5, 0, 0.85], q: [0.85, 0.1, -0.5] });
            A.hand('L', H(0.74), { curl: 0.95, grip: 1, f: [-0.5, -0.1, 0.85], q: [-0.85, 0.1, -0.5] });
            m.look = V3(b[0], 0.1, b[1]);
            m.goal.hry += a * 0.12;
            m.goal.cy += a * 0.1;
            if (Math.random() < 0.12) K.puff(2, b[0], 0.05, b[1], { vy: 0.3, size: 0.03, life: 0.4, col: [0.85, 0.94, 1] });
          });
          cold(A.x + 0.1, 0.15, A.z + 0.4, 26);
          r = done();
          this.mopP = null;
          yield 0.4;
          break;
        }
        case 'water': {
          yield A.go(T.plant);
          m.look = V3(1.86, 0.95, -1.3);
          this.canOn = true;
          let a0 = 0;
          yield over(2.2, (u, t) => {
            a0 = smooth(0.1, 0.35, u) * (1 - smooth(0.85, 1, u));
            const q = V3(1.66, 1.16 + a0 * 0.05, -1.12);
            this.canP = { x: q.x, y: q.y, z: q.z, tilt: a0 };
            // 주둥이가 엄지 쪽으로 가게 왼손으로 들고, 기울이면 손목도 함께 기웁니다
            const tl = a0 * 0.75,
              top = V3(-0.04, 0.156, 0).applyEuler(new THREE.Euler(0, 0.35, -tl)).add(q);
            A.hand('L', top, { curl: 0.95, grip: 1, f: [-0.1, -0.15, 0.98], q: [Math.sin(tl), -Math.cos(tl), -0.15] });
            if (a0 > 0.6 && Math.random() < 0.6)
              K.puff(0, 1.8, 1.12, -1.24, { vy: -0.2, vx: 0.06, vz: -0.05, g: 3.4, size: 0.018, life: 0.42, col: [0.75, 0.88, 1] });
          });
          cold(1.86, 1.0, -1.28, 18);
          r = done();
          this.canOn = false;
          yield 0.3;
          break;
        }
        case 'tidy': {
          yield A.go(T.table);
          m.look = V3(K.tx, 0.75, K.tz);
          const n = h.table.bowls.length;
          if (n) {
            yield over(0.7, u => {
              const bx = K.tx - 0.3 + (n - 1) * 0.2;
              A.hand('L', V3(bx + 0.08, 0.83, K.tz - 0.03), { curl: 0.3, shape: 'cup', f: [-0.25, -0.3, 0.92], q: [-0.95, 0.1, -0.2] });
              A.hand('R', V3(bx - 0.08, 0.83, K.tz - 0.03), { curl: 0.3, shape: 'cup', f: [0.25, -0.3, 0.92], q: [0.95, 0.1, -0.2] });
              m.goal.cx += 0.25 * u;
            });
          }
          cold(K.tx, 0.82, K.tz);
          const b = h.count.broken;
          r = done();
          if (h.count.broken > b) {
            K.toss(0.5, 0.85, 1.0, 0.3, 0.75);
            A.free();
            yield 0.5;
          } else if (n) {
            A.free();
            this.held = { frozen: false, empty: true };
            m.pose = 'carry';
            yield A.go(T.sink);
            this.held = null;
            m.pose = 'clasp';
            this.sfx('cup');
            yield 0.3;
          } else yield 0.5;
          break;
        }
        case 'cool': {
          yield A.go(T.fridge);
          this.doorOn = 1;
          this.sfx('door');
          m.mood = 'smile';
          m.look = V3(-1.8, 0.9, -1.2);
          m.pose = 'cheeks';
          yield over(2.8, () => {
            if (Math.random() < 0.35)
              K.puff(Math.random() < 0.3 ? 1 : 0, -1.8 + (Math.random() - 0.5) * 0.4, 0.5 + Math.random() * 0.6, -1.0, {
                vz: 0.35,
                vy: -0.05,
                size: 0.06,
                grow: 0.06,
                life: 1.2,
                alpha: 0.45,
                spin: 1,
                col: [0.88, 0.95, 1]
              });
          });
          this.doorOn = 0;
          r = done();
          m.pose = 'clasp';
          yield 0.3;
          break;
        }
        case 'snack': {
          yield A.go(T.fridge);
          this.doorOn = 1;
          this.sfx('door');
          m.look = V3(-1.8, 0.8, -1.2);
          A.hand('R', V3(-1.72, 1.0, -0.95), { curl: 0.6, f: [0.1, -0.1, 1], q: [0.6, -0.8, 0] });
          yield 0.8;
          this.doorOn = 0;
          if (h.pops > 0) {
            this.popOn = true;
            A.free();
            A.face = -0.35;
            const POP = { curl: 0.95, grip: 1, f: [0.85, 0.35, 0.25], q: [0.2, 0.15, -0.97] };
            m.look = this.camP.clone();
            m.flash('oops', 1);
            yield over(0.8, () => {
              const hd = A.head();
              A.hand('R', V3(hd.x - 0.13, hd.y - 0.2, hd.z + 0.17), POP);
            });
            yield over(1.7, (u, t) => {
              const hd = A.head(),
                c = Math.cos(A.yaw),
                s = Math.sin(A.yaw),
                near = 0.5 + 0.5 * Math.sin(t * 6),
                fx = s * (0.13 + near * 0.03),
                fz = c * (0.13 + near * 0.03);
              A.hand('R', V3(hd.x + fx - c * 0.02, hd.y - 0.1 - (1 - near) * 0.02, hd.z + fz + s * 0.02), POP);
              m.flash('squeeze', 0);
              m.flash('smile', 0.3);
            });
          }
          r = done();
          this.popOn = false;
          yield 0.2;
          break;
        }
        case 'snowman': {
          yield A.go(T.counter);
          m.look = V3(0.1, 1.0, -1.38);
          m.mood = 'laugh';
          yield over(3.0, (u, t) => {
            const a = t * 7;
            A.hand('L', V3(0.0, 1.03 + 0.04 * Math.sin(a), -1.27), { curl: 0.3, shape: 'cup', f: [-0.35, -0.15, 0.92], q: [-0.9, -0.2, -0.38] });
            A.hand('R', V3(0.2, 1.03 - 0.04 * Math.sin(a), -1.27), { curl: 0.3, shape: 'cup', f: [0.35, -0.15, 0.92], q: [0.9, -0.2, -0.38] });
            if (Math.random() < 0.2)
              K.puff(1, 0.1 + (Math.random() - 0.5) * 0.25, 1.1, -1.35, { vy: 0.15, size: 0.035, spin: 2, life: 0.9, col: [0.9, 0.96, 1] });
          });
          cold(0.1, 1.05, -1.36, 16);
          r = done();
          yield 0.3;
          break;
        }
        case 'dust': {
          yield A.go(T.shelf);
          m.look = V3(-0.1, 1.95, -1.6);
          m.mood = 'focus';
          const w = p === 2 ? 15 : 8;
          yield over(2.4, (u, t) => {
            const x = A.x - 0.1 + Math.sin(t * w) * 0.16;
            A.hand('R', V3(x, 1.88, -1.3), { curl: 0.15, f: [0, 0.6, 0.8], q: [0, -0.8, 0.6] });
            m.goal.hy += 0.012 * Math.sin(t * w);
            if (Math.random() < 0.3)
              K.puff(0, x, 1.9, -1.45, {
                vy: -0.1,
                vx: (Math.random() - 0.5) * 0.2,
                vz: 0.2,
                g: 0.1,
                size: 0.05,
                grow: 0.05,
                life: 1.1,
                alpha: 0.35,
                col: [0.86, 0.82, 0.78]
              });
          });
          const b = h.count.broken;
          r = done();
          if (h.count.broken > b) K.toss(-0.1, 1.95, -1.5, 0.1, -0.55);
          yield 0.3;
          break;
        }
        case 'knock': {
          yield A.go(T.shelf);
          m.mood = 'curious';
          m.look = V3(-0.2, 1.95, -1.6);
          yield over(2.0, (u, t) => {
            const k = Math.min(1, u * 1.1),
              tap = Math.max(0, Math.sin(t * 9)) * 0.05;
            A.hand('L', V3(A.x - 0.26 + k * 0.05 - tap, 1.9, -1.36), { curl: 0.7, shape: 'paw', f: [-0.3, 0.5, 0.8], q: [-0.2, -0.85, 0.45] });
            if (u > 0.5 && u < 0.8) m.look = this.camP.clone();
            else m.look = V3(-0.2, 1.95, -1.6);
          });
          const b = h.count.broken;
          r = done();
          if (h.count.broken > b) {
            K.toss(-0.3, 1.98, -1.5, -0.25, -0.5);
            this.sfx('break');
          }
          yield 0.5;
          break;
        }
        case 'sun': {
          yield A.go(T.sun);
          m.pose = 'nap';
          m.mood = 'asleep';
          m.look = null;
          r = done();
          yield 5;
          m.mood = 'sleepy';
          m.pose = 'rest';
          m.play('stretch');
          yield 1.6;
          break;
        }
        case 'bat': {
          yield A.go(T.counter);
          m.mood = 'curious';
          const sm = h.snowman > 0.15,
            q = sm ? [0.1, 1.06, -1.34] : [-0.16, 1.72, -1.44];
          m.look = V3(...q);
          yield over(2.0, (u, t) => {
            const a = Math.sin(t * 8);
            A.hand('L', V3(q[0] - 0.08 + Math.max(0, a) * 0.1, q[1] + 0.03, q[2] + 0.1), { curl: 0.75, shape: 'paw', f: [-0.15, 0.35, 0.92], q: [-0.1, -0.92, 0.35] });
            A.hand('R', V3(q[0] + 0.1 - Math.max(0, -a) * 0.1, q[1] + 0.02, q[2] + 0.11), { curl: 0.75, shape: 'paw', f: [0.15, 0.35, 0.92], q: [0.1, -0.92, 0.35] });
          });
          r = done();
          if (sm) K.burst(1, 0.1, 1.05, -1.34, 14, { v: 0.8, up: 0.6, size: 0.05, life: 1, spin: 3, col: [0.92, 0.97, 1] });
          yield 0.3;
          break;
        }
        case 'owner': {
          yield A.go(this.main ? T.beside : T.owner);
          m.look = this.camP.clone();
          m.pose = this.rnd() < 0.5 ? 'behind' : 'clasp';
          this.focus('close', 4);
          r = done();
          m.flash(this.s.trust > 0.4 ? 'happy' : 'smug', 2.5);
          this.act('owner');
          yield 2.4;
          break;
        }
      }
      if (id === 'mop') {
        yield A.go({ x: -1.12, z: -0.62, yaw: Math.PI * 1.1 });
        this.mopOn = false;
        A.free();
        m.pose = 'clasp';
      }
      A.free();
      m.pose = 'clasp';
      m.mood = this.baseMood();
      return r;
    }

    // ---- 주인의 반응 ----
    teach(kind) {
      if (this.mode !== 'day') return false;
      if ((this.main || this).solo) {
        this.ui.toast('오늘은 가르치지 않고 지켜보는 날이에요');
        return false;
      }
      const m = this.A.m,
        s = this.s,
        day = this.today,
        cat = !!this.main,
        g = this.main || this,
        ear = cat ? 0.35 + 0.95 * s.keen : 1;
      if (kind === 'show') return false;
      if (kind === 'snack' && this.left.snack <= 0) {
        this.ui.toast('홍시 셔벗이 다 떨어졌어요');
        return false;
      }
      const y = kind === 'scold' ? -1 : 1,
        w = kind === 'snack' ? 2 : 1;
      this.lastTeach = this.t;
      let hit = null,
        said = false;
      const I = !this.now && kind !== 'pat' && kind !== 'snack' ? this.intent : null;
      // 같은 생각에 두 번 누른 것은 한 번으로 칩니다
      if (I && I.ans) return false;
      // 말풍선이 뜨자마자 눌렀다면 그 생각이 아니라 방금 끝난 일에 한 말입니다
      if (I && (this.t - I.at > 0.35 * g.speed || !this.mind.recent.length)) {
        this.intent.ans = y;
        this.mind.hint(this.intent.ctx, this.intent.a, this.intent.p, y, ear);
        if (y > 0) this.mind.praise++;
        else this.mind.scold++;
        hit = [{ a: this.intent.a, p: this.intent.p, w: 1 }];
        day[y > 0 ? 'praise' : 'scold']++;
        day.fb++;
        day.hints = (day.hints || 0) + 1;
        this.ui.credit(hit, y, true, this);
        this.overhear(null, y, kind);
        this.sfx(y > 0 ? 'praise' : 'scold');
        return true;
      }
      if (!this.mind.recent.length) {
        if (y > 0) {
          this.say('praiseWhat');
          said = true;
        }
        this.ui.credit(null, y, false, this);
      } else {
        hit = this.mind.feedback(y, { w: w * ear });
        this.ui.credit(hit, y, false, this);
      }
      this.overhear(hit, y, kind);
      day.fb++;
      day[y > 0 ? 'praise' : 'scold']++;
      const calm = !this.now;
      if (y > 0) {
        s.nerves = Math.max(0, s.nerves - 0.25);
        s.trust = clamp(s.trust + 0.03, 0, 1);
        s.shy = clamp(s.shy + (kind === 'pat' ? 0.48 : kind === 'snack' ? 0.25 : 0.34) * (1 - s.habit * 0.7), 0, 1.2);
        if (cat) s.keen = clamp(s.keen + (kind === 'snack' ? 0.5 : kind === 'pat' ? 0.22 : -0.06), 0.05, 1);
        s.habit = clamp(s.habit + 0.035, 0, 1);
        const hd = this.A.head();
        this.K.burst(3, hd.x, hd.y + 0.22, hd.z + 0.1, kind === 'pat' ? 7 : 4, { v: 0.3, up: 0.55, size: 0.05, life: 1.2, col: '#ff8fa6' });
        this.sfx('praise');
        if (kind === 'snack') {
          this.left.snack--;
          day.snacks = (day.snacks || 0) + 1;
          s.heat = Math.max(0, s.heat - 0.3);
          this.ui.left(this.left);
          if (calm) this.act('snack');
          this.say('snack');
        } else if (kind === 'pat') {
          if (calm) this.act('pat');
          else m.flash(s.trust > 0.5 ? 'melt' : 'bashful', 2);
          this.say('pat');
          this.focus('close', 2.4);
        } else {
          if (calm) this.act('praise');
          else m.flash(s.trust > 0.5 ? 'sparkle' : 'shy', 1.6);
          if (!said) this.say('praise');
        }
        if (s.shy > 0.92) {
          this.burstShy();
        }
      } else {
        if (cat) s.keen = clamp(s.keen - 0.18, 0.05, 1);
        s.nerves = clamp(s.nerves + 0.32, 0, 1.2);
        s.trust = clamp(s.trust - 0.02, 0, 1);
        s.shy *= 0.5;
        if (calm) this.act('scold');
        else m.flash(cat ? 'jito' : 'teary', 1.8);
        this.say(s.nerves > 0.8 ? 'scared' : 'scold');
        this.sfx('scold');
      }
      return true;
    }
    burstShy() {
      const A = this.A,
        h = A.head();
      this.s.shy = 0.35;
      this.h.wet(A.x, A.z, 0.5);
      this.h.wet(A.x + 0.3, A.z + 0.2, 0.4);
      this.h.wet(A.x - 0.3, A.z + 0.2, 0.4);
      this.h.freeze(A.x, A.z, 2.6, 'shy');
      if (/stove/.test((this.now && YH.ACT[this.now.id].where) || '')) {
        const P = this.h.pot;
        if (P.full > 0) {
          P.temp = -4;
          P.ice = Math.max(P.ice, 0.8);
        }
      }
      this.h.say('shyBurst');
      A.m.play('flail', { big: 1 });
      A.m.flash('squeeze', 1.8);
      this.say('shyBurst');
      for (let k = 0; k < 3; k++)
        this.K.burst(1, h.x, h.y - 0.3 - k * 0.3, h.z, 16, { v: 1.8, up: 0.8, size: 0.07, life: 1.5, spin: 3, col: [0.84, 0.94, 1] });
      this.sfx('ice');
      this.focus('mid', 2.2);
      this.gust = 1;
    }
    demoAct(a) {
      if (this.left.show <= 0 || this.mode !== 'day' || this.solo || !YH.CAN[this.who].includes(YH.ACTS[a].id)) return false;
      if (this.demo) {
        // 아직 보여 주기 전이면 고른 일만 바꿉니다
        this.demo = { a };
        return true;
      }
      this.left.show--;
      this.ui.left(this.left);
      this.demo = { a };
      this.today.fb++;
      this.today.shows = (this.today.shows || 0) + 1;
      return true;
    }

    // 배운 것 요약: 상황마다 가장 마음이 가는 일
    belief() {
      const C = YH.CTX,
        out = [];
      for (let c = 0; c < C.length; c++) {
        const ctx = C.map((_, i) => (i === 0 || i === c ? 1 : 0)),
          row = [];
        for (const A of YH.ACTS) {
          if (!YH.CAN[this.who].includes(A.id)) continue;
          let b = null;
          for (let p = 0; p < 3; p++) {
            const f = YH.feat(ctx, A.i, p),
              mu = this.mind.mean(f),
              sd = Math.sqrt(this.mind.variance(f));
            if (!b || mu > b.mu) b = { a: A.i, p, mu, sd, sure: this.mind.certain(f) };
          }
          row.push(b);
        }
        out.push(row);
      }
      return out;
    }
    // 힘 조절 버릇: 무엇을 만질 때 끝까지 힘을 쓰고 싶어 하는 정도(0~1). fresh면 아무것도 안 배웠을 때
    power(prop, fresh) {
      const M = this.mind,
        F1 = YH.ACTS.length * YH.CTX.length,
        NP = YH.PROPS.length,
        j = YH.PROPS.indexOf(prop),
        own = this.main ? [-0.1, 0.1, 0.12] : [-0.35, 0, 0.28],
        e = [0, 1, 2].map(p => Math.exp(3 * (own[p] + (fresh ? 0 : M.m[F1 + p * NP + j] + M.m[F1 + 3 * NP + p]))));
      return e[2] / (e[0] + e[1] + e[2]);
    }
    // 이레째 통지표: 첫날과 오늘을 견줍니다
    report(T) {
      const a = this.hist[0],
        b = this.hist[this.hist.length - 1],
        g = T.score,
        W = ['water', 'dish', 'food'].map(k => [{ water: '물', dish: '그릇', food: '음식' }[k], this.power(k, true), this.power(k)]);
      return {
        word:
          g >= 75
            ? '집을 통째로 맡겨도 됩니다'
            : g >= 50
              ? '반나절은 집을 비워도 됩니다'
              : g >= 25
                ? '장 보러 다녀올 만큼은 됩니다'
                : '소화기를 가까이 두세요',
        first: a,
        last: b,
        power: W,
        taught: this.hist.reduce((n, d) => n + d.p + d.n, 0)
      };
    }
    endDay() {
      this.mode = 'night';
      const T = this.today;
      T.score = this.h.score();
      T.count = Object.assign({}, this.h.count);
      T.end = this.belief();
      T.fresh = this.fresh;
      if (this.wish) {
        const ok = !!this.wish.ok(this),
          was = this.stamps || 0;
        this.stamps = was + (ok ? 1 : 0);
        this.bonus = ok;
        T.wish = { text: this.wish.text, ok, stamps: this.stamps, gift: ok ? YH.DECOR.find(d => d[0] === this.stamps) : null };
      }
      T.diary = YH.diary(this, T);
      this.hist.push({
        d: T.day,
        s: T.score,
        u: T.useful / Math.max(1, T.acts.length),
        b: T.bad,
        p: T.praise,
        n: T.scold,
        h: T.hints || 0,
        sh: T.shows || 0,
        sn: T.snacks || 0,
        k: T.acts.filter(a => a[1] === 2).length / Math.max(1, T.acts.length)
      });
      T.solo = this.solo;
      if (this.solo) T.report = this.report(T);
      if (T.day % YH.LETTER === 0) this.letters = [...(this.letters || []), (T.letter = YH.letter(this, T))];
      this.mind.sleep();
      this.s.nerves *= 0.4;
      const c = this.cat;
      if (c) {
        const t = c.today;
        t.end = c.belief();
        t.note = YH.note(c, t);
        T.cat = t;
        c.mind.sleep();
        c.co = null;
        c.now = c.intent = null;
        c.A.free();
        c.A.path = [];
        c.A.stun = 0;
        c.A.x = 0.34;
        c.A.z = 0.92;
        c.A.yaw = c.A.face = -0.18;
        c.A.m.pose = 'behind';
        c.A.m.mood = 'smug';
        this.ui.intent(null, 'nabi');
        this.diaries[this.diaries.length - 1].cat = t.note;
      }
      for (const k of ['lad', 'held', 'mopP', 'mopOn', 'canOn', 'doorOn', 'popOn']) this[k] = null;
      this.queue.length = 0;
      this.K.stream.visible = false;
      this.pick('seorin');
      this.ui.night(T);
      this.save && this.save(this.pack());
    }
    nextDay() {
      this.h.newDay();
      this.A.x = YH.SPOT.owner.x;
      this.A.z = YH.SPOT.owner.z;
      this.A.yaw = this.A.face = YH.SPOT.owner.yaw;
      this.A.path = [];
      if (this.cat) {
        const A = this.cat.A,
          q = YH.SPOT.sun;
        A.x = q.x;
        A.z = q.z;
        A.yaw = A.face = q.yaw;
        A.m.pose = 'rest';
      }
      this.startDay();
    }
    pack() {
      return {
        v: 1,
        day: this.h.day,
        grow: this.h.plant.grow,
        dust: this.h.dust,
        mind: this.mind.save(),
        s: this.s,
        album: this.album,
        letters: this.letters || [],
        stamps: this.stamps || 0,
        bonus: !!this.bonus,
        wished: this.wished || [],
        hist: this.hist,
        diary: (this.diaries || []).slice(-30),
        cat: this.cat ? { mind: this.cat.mind.save(), s: this.cat.s } : null
      };
    }
    unpack(q) {
      if (!q || q.v !== 1 || !this.mind.load(q.mind)) return false;
      this.h.day = q.day;
      this.h.plant.grow = q.grow || 0;
      if (q.dust != null) this.h.dust = q.dust;
      Object.assign(this.s, q.s);
      this.album = q.album || {};
      this.letters = q.letters || [];
      this.stamps = q.stamps || 0;
      this.bonus = !!q.bonus;
      this.wished = q.wished || [];
      this.hist = q.hist || [];
      this.diaries = q.diary || [];
      this.K.decorate(this.stamps);
      if (q.cat) this.addCat(q.cat);
      return true;
    }

    // ---- 매 프레임 ----
    update(dt, aspect) {
      dt = Math.min(dt, 0.05) * this.speed;
      this.dt = dt;
      this.t += dt;
      const s = this.s,
        K = this.K;
      if (this.mode === 'day' && !this.hold) {
        this.h.step(dt);
        this.mind.tick(dt);
        s.shy = Math.max(0, s.shy - dt * 0.045);
        s.nerves = Math.max(0, s.nerves - dt * 0.022);
        for (const R of [this, this.cat]) if (R) R.envy = Math.max(0, (R.envy || 0) - dt * 0.004);
        this.run(this);
        const c = this.cat;
        if (c && c.co) {
          this.run(c);
          const q = c.s;
          q.shy = Math.max(0, q.shy - dt * 0.05);
          q.nerves = Math.max(0, q.nerves - dt * 0.03);
          c.mind.tick(dt);
          const A = c.A;
          if (A.v > 0.35 && !(A.stun > 0) && this.t > c.slipAt && this.h.iceAt(A.x, A.z) > 0.32) c.slip();
          if (this.h.iceAt(A.x, A.z) < 0.2 && c.slipAt > 0 && this.t > c.slipAt) c.slipAt = 0;
          const dx = A.x - this.A.x,
            dz = A.z - this.A.z,
            d = Math.hypot(dx, dz);
          // 서로 비켜섭니다. 걷는 사람만 옆으로 돌아가고, 일하는 사람은 밀리지 않습니다
          if (d < 0.52 && d > 0.01) {
            const k = (0.52 - d) * Math.min(1, dt * 9);
            for (const [X, sg] of [
              [A, 1],
              [this.A, -1]
            ]) {
              if (X.v < 0.1 || X.stun > 0) continue;
              const nx = (sg * dx) / d,
                nz = (sg * dz) / d,
                side = Math.cos(X.yaw) * nx - Math.sin(X.yaw) * nz > 0 ? 1 : -1;
              X.x = clamp(X.x + (nx - nz * side * 0.8) * k, -2.2, 2.2);
              X.z = clamp(X.z + (nz + nx * side * 0.8) * k, -0.95, 1.9);
            }
          }
        }
        for (const q of this.queue) q.t -= dt;
        const due = this.queue.filter(q => q.t <= 0);
        if (due.length) {
          this.queue = this.queue.filter(q => q.t > 0);
          for (const q of due) q.f();
        }
      }
      this.gust = Math.max(0, (this.gust || 0) - dt * 0.8);
      this.wind.x = Math.sin(this.t * 3) * this.gust * 5;
      this.wind.z = this.gust * 2;
      this.A.step(dt);
      for (const g of this.guests) g.step(dt);
      this.props(dt);
      K.sync(this.h, dt, this.mode === 'day' ? this.slot / YH.SLOTS : 0.3);
      this.camera(dt, aspect);
    }
    run(R) {
      const dt = this.dt;
      if (!R.co) return;
      if (typeof R.wait === 'function') {
        if (R.wait()) R.wait = 0;
      } else R.wait -= dt;
      let n = 0;
      while (typeof R.wait !== 'function' && R.wait <= 0 && R.co && n++ < 3) {
        const r = R.co.next();
        if (r.done) {
          R.co = null;
          break;
        }
        R.wait = r.value;
        if (r.value === 0) break;
      }
    }
    props(dt) {
      const K = this.K,
        own = (...ids) => (this.cat && this.cat.now && ids.includes(this.cat.now.id) ? this.cat.A : this.A),
        A = own('tidy'),
        hwOf = X => s => X.P.bones[s + '_Hand'].getWorldPosition(V3()),
        hw = hwOf(A);
      if (this.lad) {
        K.ladle.position.set(...this.lad);
        K.ladle.rotation.set(0, Math.PI, 0);
      } else {
        K.ladle.position.set(-0.18, 1.8, -1.6);
        K.ladle.rotation.set(0, 0, 0);
      }
      if (this.held) {
        const L = hw('L'),
          R = hw('R'),
          q = this.held.p;
        K.hold.visible = true;
        if (q) K.hold.position.set(...q);
        else K.hold.position.set((L.x + R.x) / 2 + Math.sin(A.yaw) * 0.1, (L.y + R.y) / 2 - 0.02, (L.z + R.z) / 2 + Math.cos(A.yaw) * 0.1);
        K.holdSoup.visible = !this.held.empty;
        const c = this.held.frozen ? [0.85, 0.94, 1] : K.soupCol || [0.88, 0.55, 0.28];
        K.holdSoup.material.color.setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace);
      } else K.hold.visible = false;
      const M = K.mop;
      if (this.mopP) {
        const q = this.mopP,
          d = V3(q.tx - q.x, 1.15, q.tz - q.z).normalize();
        M.position.set(q.x, 0, q.z);
        M.quaternion.setFromUnitVectors(V3(0, 1, 0), d);
      } else if (this.mopOn) {
        const B = own('mop'),
          R = hwOf(B)('R');
        M.position.set(R.x + Math.sin(B.yaw) * 0.06, 0.1, R.z + Math.cos(B.yaw) * 0.06);
        M.rotation.set(0, 0, 0.04);
      } else {
        M.position.copy(K.mopRest);
        M.rotation.set(0, 0, 0.12);
      }
      K.can.visible = !!this.canOn && !!this.canP;
      if (this.canP) {
        K.can.position.set(this.canP.x, this.canP.y, this.canP.z);
        K.can.rotation.set(0, 0.35, -this.canP.tilt * 0.75);
      }
      K.pop.visible = !!this.popOn;
      if (this.popOn) {
        const B = own('snack'),
          R = B.P.bones.R_Hand;
        R.updateWorldMatrix(true, false);
        K.pop.position.set(-0.068, -0.026, 0.045).applyMatrix4(R.matrixWorld);
        const hd = B.head();
        K.pop.quaternion.setFromUnitVectors(
          V3(0, 1, 0),
          V3(hd.x - K.pop.position.x, hd.y - 0.03 - K.pop.position.y, hd.z - K.pop.position.z)
            .multiplyScalar(0.7)
            .add(V3(0, 0.1, 0))
            .normalize()
        );
      }
      K.door.rotation.y += ((this.doorOn ? -1.5 : 0) - K.door.rotation.y) * (1 - Math.exp(-dt * 8));
    }
    camera(dt, aspect) {
      const a = aspect || 1.6,
        tall = a < 0.9,
        me = this.mode === 'day' ? this.picked : this,
        A = me.A,
        two = this.cat && this.mode === 'day' ? (this.cat.A.x + this.A.x) / 2 : A.x;
      if (this.shotT > 0) {
        this.shotT -= dt;
        if (this.shotT <= 0) this.shot = 'room';
      } else this.shot = me.now && !A.path.length && A.z < -0.5 && Math.cos(A.yaw) < 0 ? 'work' : 'room';
      let P,
        L,
        F = 30;
      const back = A.z < 0;
      if (this.mode === 'title') {
        P = V3(A.x + 0.55 + Math.sin(this.t * 0.3) * 0.05, 1.52, A.z + (tall ? 2.5 : 2.2));
        L = V3(A.x + (tall ? 0 : -0.42), tall ? 1.3 : 1.36, A.z);
        F = tall ? 32 : 28;
      } else if (this.shot === 'close') {
        const low = clamp(1.5 - A.head().y, 0, 0.8) * 0.92;
        P = V3(A.x + 0.35, 1.58 - low * 0.55, Math.min(4.2, A.z + (tall ? 2.35 : 1.95)));
        L = V3(A.x, (tall ? 1.36 : 1.42) - low * 0.85, A.z);
        F = 28;
      } else if (this.shot === 'work') {
        const side = A.x < 0.1 ? 1 : -1,
          k = tall ? 1.45 : 1;
        P = V3(clamp(A.x + side * 1.85 * k, -2.3, 2.3), 1.58, A.z + 0.95 * k + (tall ? 0.5 : 0));
        L = V3(A.x - side * 0.1, tall ? 1.05 : 1.14, A.z - 0.1);
        F = tall ? 38 : 33;
      } else if (this.shot === 'mid') {
        P = V3(A.x * 0.8, 1.55, A.z + (tall ? 4.0 : 3.0));
        L = V3(A.x, tall ? 1.08 : 1.18, A.z);
        F = 30;
      } else {
        const d = tall ? 5.4 : 4.1;
        const ax = mix(two, A.x, tall ? 0.85 : 0.55);
        P = V3(ax * 0.55 + 0.1, 1.72, d - 0.4 + Math.min(0.4, Math.max(0, A.z * 0.3)));
        L = V3(ax * (tall ? 0.92 : 0.72) + 0.06, tall ? 1.0 : 1.05, -0.35 + A.z * 0.35);
        F = tall ? 32 : 30;
      }
      if (this.mode === 'photo') {
        // 사진관: 얼굴 높이 근처에서만 돌아봅니다
        const q = this.photo,
          y = q.y || mix(1.4, tall ? 0.98 : 1.0, clamp((q.d - 1.4) / 2.6, 0, 1)),
          f = tall ? (q.seen.length > 1 ? 1.6 : 1.25) : 1;
        L = V3(0, y, 0.55);
        P = V3(Math.sin(q.yaw) * q.d * f, clamp(y + 0.12 + q.up, 1.15, 2.2), L.z + Math.cos(q.yaw) * q.d * f);
        F = 28;
      }
      if (this.mode === 'night') {
        P = V3(A.x + 0.3, 1.56, A.z + (tall ? 2.9 : 2.5));
        L = V3(A.x + (tall ? 0 : -0.5), tall ? 1.05 : 1.36, A.z);
        F = 30;
      }
      const k = 1 - Math.exp(-dt * (this.snap ? 99 : this.mode === 'photo' ? 9 : 2.6));
      this.snap = false;
      this.camP.lerp(P, k);
      this.camL.lerp(L, k);
      this.camF += (F - this.camF) * k;
      const c = this.cam;
      c.fov = this.camF;
      c.aspect = a;
      c.position.copy(this.camP);
      c.lookAt(this.camL);
      c.updateProjectionMatrix();
      if (this.mode !== 'day') {
        A.m.look = this.camP.clone();
        if (this.cat) this.cat.A.m.look = this.camP.clone();
      }
    }
  };

  // 일기: 문장 틀에 오늘의 실제 값과 바뀐 마음을 끼웁니다
  // 가장 오래 안 쓴 문장부터 고릅니다. 숫자만 다른 문장은 같은 문장으로 봅니다
  const dryPick = (book, of) => (a, r) => {
    const flat = s => s.replace(/\d+/g, '#'),
      last = a.map(s => {
        for (let i = (book || []).length - 1; i >= 0; i--) if ((of(book[i]) || []).some(x => flat(x) === flat(s))) return i;
        return -1;
      }),
      m = Math.min(...last);
    return pick(
      a.filter((_, i) => last[i] === m),
      r
    );
  };
  YH.diary = (g, T) => {
    const L = [],
      c = T.count,
      r = g.rnd,
      A = YH.ACTS,
      sure = b => (b.sure > 0.5 ? '확실하다.' : b.sure > 0.3 ? '아마 그렇다.' : '아직 잘 모르겠다.');
    const D = T.day,
      dry = dryPick(g.diaries, d => d.L);
    L.push(
      dry(
        [
          `하숙 ${D}일째. 눈은 안 왔다. 부엌에는 왔다.`,
          `${D}일째 밤. 냉장고 돌아가는 소리가 자장가 같다.`,
          `하숙 ${D}일째. 인간의 부엌은 아직 뜨겁다.`,
          `${D}일째. 앞치마에 손을 닦았더니 앞치마가 섰다.`,
          `하숙 ${D}일째. 주인이 웃는 횟수를 세다가 까먹었다.`,
          `${D}일째 밤. 김서방에게 오늘 일을 다 말했다. 녹으면서 들어 주었다.`,
          `하숙 ${D}일째. 냄비와 눈이 마주쳤다. 내가 먼저 피했다.`
        ],
        r
      )
    );
    const one = (...a) => L.push(dry(a, r));
    if (c.served)
      one(
        `따뜻한 국을 ${c.served}그릇이나 냈다. 내가. 이 손으로.`,
        `국 ${c.served}그릇. 김이 났다. 진짜 김이었다.`,
        `주인이 국을 ${c.served}그릇 비웠다. 그릇 바닥이 이렇게 예쁜 줄 몰랐다.`,
        `오늘 낸 국은 ${c.served}그릇. 맛은 모른다. 주인 얼굴이 맛있다고 했다.`
      );
    else if (c.iced)
      one(
        '국을 냈는데 숟가락이 안 들어갔다. 주인은 웃었다. 웃은 거 맞겠지.',
        '국그릇을 뒤집어도 국이 안 쏟아졌다. 이건 장점이다.',
        '국을 얼렸다. 여름에 다시 칭찬받을 요리다.'
      );
    else
      one(
        '오늘은 국을 못 냈다. 주인 배에서 소리가 났다.',
        '국은 내일의 요리로 미뤘다. 어제도 그랬던 것 같다.',
        '상이 하루 종일 비어 있었다. 상도 심심했을 것이다.',
        '냄비랑 오래 마주 봤지만 국이 되지는 않았다.'
      );
    if (c.broken)
      one(
        `그릇 ${c.broken}개가 스스로 떨어졌다. 목격자는 없다.`,
        `오늘 깨진 것은 ${c.broken}개. 마음은 빼고 센 것이다.`,
        `조각을 ${c.broken}번 쓸었다. 빗자루와 친해졌다.`
      );
    // 가장 크게 바뀐 믿음 셋
    const ch = [];
    T.end.forEach((row, ci) =>
      row.forEach((b, ai) => {
        const o = T.start[ci][ai],
          d = b.mu - o.mu;
        if (ci === 0 || Math.abs(d) > 0.02) ch.push({ ci, b, d });
      })
    );
    ch.sort((x, y) => Math.abs(y.d) * (y.ci ? 1 : 0.8) - Math.abs(x.d) * (x.ci ? 1 : 0.8));
    const used = {};
    T.learnt = [];
    for (const x of ch) {
      if (T.learnt.length >= 3 || Math.abs(x.d) < 0.12) break;
      if (used[x.b.a]) continue;
      used[x.b.a] = 1;
      const n = A[x.b.a].name,
        w = x.ci ? YH.CTX[x.ci][0] + ' ' : '',
        hw = ['살살 ', '조금 차갑게 ', '힘껏 얼려 가며 '][x.b.p];
      const up = x.d > 0;
      T.learnt.push({ up, n, p: x.b.p, text: up ? `${w}${hw}${n}. 주인이 좋아한다. ${sure(x.b)}` : `${w}${n}, 주인이 싫어한다. ${sure(x.b)}` });
    }
    if (g.solo) L.push('주인이 하루 종일 보기만 했다. 떨리지 않았다. 바닥이 조금 언 건 우연이다.');
    else if (!T.fb)
      one(
        '주인은 오늘 아무 말이 없었다. 나는 하고 싶은 걸 했다.',
        '하루 종일 조용했다. 눈 내리는 산 같아서 조금 그리웠다.',
        '주인이 말이 없다. 잘하고 있는 건지, 포기한 건지 모르겠다.'
      );
    else if (T.scold > T.praise * 2 && T.scold > 3) L.push('많이 혼났다. 뭘 하면 안 되는지는 알겠는데, 뭘 하면 되는지는 모르겠다.');
    else if (T.praise > 6 && T.scold < 2) L.push('칭찬을 ' + T.praise + '번 받았다. 세어 본 건 아니다. 세어졌다.');
    if (T.wish)
      L.push(
        T.wish.ok
          ? `쪽지에 적힌 ‘${T.wish.text}’를 해냈다. 도장이 ${T.wish.stamps}개다. 세상에서 제일 예쁜 도장이다.`
          : dry([`‘${T.wish.text}’는 못 지켰다. 쪽지를 뒤집어 놓았다.`, `‘${T.wish.text}’. 내일의 나에게 맡긴다.`], r)
      );
    if (T.ev.envy)
      L.push(
        g.album.envy && T.ev.envy > 1 ? '오늘은 샘이 났다. 부엌이 추웠던 건 그것과 상관없다.' : '주인은 손이 둘인데 왜 한 번에 한 사람만 쓰다듬을까.'
      );
    if (g.s.habit > 0.5 && r() < 0.22)
      one(
        '요즘은 칭찬을 들어도 덜 언다. 조금 아쉽다.',
        '칭찬을 듣고도 바닥이 멀쩡했다. 어른이 된 기분이다. 원래 어른이지만.',
        '칭찬에 익숙해지면 안 된다. 안 되는데 벌써 기다리고 있다.'
      );
    if (T.day >= YH.CAT_DAY && g.cat) {
      const n = g.cat.today,
        cnt = {};
      for (const a of n.acts) cnt[a[0]] = (cnt[a[0]] || 0) + 1;
      const top = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0];
      if (T.day === YH.CAT_DAY) L.push('고양이가 들어왔다. 집세는 귀여움으로 낸다고 했다. 인간 세상의 규칙은 어렵다.');
      else if (n.bad > n.useful)
        one(
          `나비가 또 사고를 쳤다. ${n.bad}번. 내가 친 사고는 세지 않았다.`,
          `나비의 사고는 ${n.bad}번. 나비는 두 번이라고 우겼다.`,
          `나비 뒤를 따라다니며 치웠다. 내가 치우는 쪽이 될 줄은 몰랐다.`
        );
      else if (n.useful > T.useful)
        one(`나비가 나보다 많이 도왔다. ${n.useful}번이다. 다시 세어도 ${n.useful}번이다.`, '나비가 나보다 일을 잘한 날이다. 분해서 이불을 얼렸다.');
      else if (n.useful > 2)
        one('나비가 오늘은 도움이 됐다. 꼬리가 하루 종일 서 있었다.', `나비가 ${n.useful}번이나 도왔다. 칭찬했더니 자는 척했다.`);
      else if (cnt[top] > 2)
        one(
          `나비는 오늘 ${A[top].name}만 ${cnt[top]}번 했다. 무슨 뜻이 있는 걸까. 없을 것이다.`,
          `나비의 하루는 거의 다 ${A[top].name}였다. 부럽지 않다. 조금만 부럽다.`
        );
      else one('나비와 하루 종일 비켜 다녔다. 발을 세 번 밟혔다.', '나비가 옆에서 하품을 했다. 옮았다. 요괴도 옮는다.');
    }
    T.lines = L;
    (g.diaries = g.diaries || []).push({ d: T.day, L, learnt: T.learnt, s: T.score });
    return L;
  };
  // 나비의 메모: 길게 쓰기 싫어서 몇 줄만. 내용은 역시 실제로 바뀐 마음에서 옵니다
  YH.note = (c, T) => {
    const L = [],
      dry = dryPick(c.main.diaries, d => d.cat),
      ch = [];
    if (!T.acts.length) return ['잤다.'];
    T.end.forEach((row, ci) =>
      row.forEach((b, ai) => {
        const d = b.mu - T.start[ci][ai].mu;
        ch.push({ ci, b, d });
      })
    );
    ch.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
    const used = {};
    for (const x of ch) {
      if (L.length >= 3 || Math.abs(x.d) < 0.12) break;
      if (used[x.b.a]) continue;
      used[x.b.a] = 1;
      const n = YH.ACTS[x.b.a].name,
        h = YH.HOW_NABI[x.b.p];
      L.push(x.d > 0 ? `${n}, ${h}. 하면 쓰다듬어 준다. 메모.` : `${n}. 하면 목소리가 낮아진다. 안 볼 때 하자.`);
    }
    if (!L.length)
      L.push(
        dry(
          ['배운 거 없음. 이미 완벽함.', '오늘은 쉬는 날로 정함. 내가.', '새로 안 것: 없음. 낮잠: 있음.', '어제랑 같음. 어제가 좋았으므로 문제없음.'],
          c.rnd
        )
      );
    L.push(
      dry(
        c.s.trust > 0.5
          ? [
              '이 집, 나쁘지 않다.',
              '방석 자리는 이제 내 거다. 서류는 필요 없다.',
              '나가라고 해도 안 나간다. 물론 안 물어봤다.',
              '서린이가 이불을 덮어 줬다. 차가웠다. 그냥 덮었다.'
            ]
          : ['아직 임시로 있는 거다.', '문은 열려 있다. 안 나갈 뿐이다.', '짐은 안 풀었다. 짐이 없다.'],
        c.rnd
      )
    );
    return L;
  };
})(typeof self !== 'undefined' ? self : globalThis);
