// 표정과 몸짓 고르기: 같은 일에도 그때 마음에 맞는 것 가운데 하나를 고릅니다.
// 보이는 것만 다룹니다. 배우는 머리(mind)와 기분 값(s)은 읽기만 하고 바꾸지 않습니다.
(function (root) {
  'use strict';
  const YH = root.YH,
    CK = root.CK,
    { clamp } = CK,
    one = L => L[Math.floor(Math.random() * L.length)];

  // [몸짓, 표정]. 표정을 안 적으면 몸짓에 딸린 표정(kit/moe.js)
  // 서린은 쿨한 척(cool)에서 시작해 믿음이 쌓이면 들키고(warm), 나중에는 숨기지 않습니다(melt)
  const ACTING = (YH.ACTING = {
    seorin: {
      praise: {
        cool: [['proud', 'smug'], ['hairfix', 'shy'], ['nod', 'smug'], ['shy'], ['fidget', 'shy']],
        warm: [['fidget', 'bashful'], ['hide', 'bashful'], ['giggle'], ['proud'], ['shy'], ['sway', 'bashful']],
        melt: [['heart', 'giggle'], ['wiggle', 'sparkle'], ['peace', 'wink'], ['giggle'], ['hide', 'fluster'], ['sway', 'happy']]
      },
      pat: {
        cool: [['pat'], ['fidget', 'fluster'], ['hide', 'bashful']],
        warm: [['nuzzle', 'bashful'], ['pat'], ['fidget', 'bashful']],
        melt: [['nuzzle', 'melt'], ['nuzzle', 'melt'], ['sway', 'melt']]
      },
      snack: [['cheer'], ['wiggle', 'sparkle'], ['clap', 'sparkle'], ['bounce', 'sparkle']],
      scold: {
        cool: [['scold'], ['sigh', 'sad'], ['fidget', 'teary']],
        warm: [['scold'], ['beg', 'plead'], ['fidget', 'teary']],
        melt: [['beg', 'plead'], ['scold'], ['hide', 'teary']]
      },
      poke: [['poke', 'surprise'], ['poke', 'fluster'], ['hide', 'bashful']],
      pokeMany: [['tantrum', 'pout'], ['sigh', 'jito'], ['hide', 'fluster']],
      unsure: [['tilt'], ['wonder', 'curious'], ['fidget', 'oops'], ['beg', 'plead']],
      sure: [['nod'], ['guts', 'determined'], ['salute', 'determined'], ['hairfix', 'smug']],
      owner: [['sway', 'happy'], ['fidget', 'shy'], ['peek', 'curious'], ['hairfix', 'shy']],
      sulk: [['tilt', 'pout'], ['tantrum', 'pout'], ['sigh', 'jito'], ['fidget', 'pout']],
      chat: [['tilt'], ['wonder'], ['giggle'], ['sigh']],
      calm: [['hairfix'], ['sway', 'happy'], ['tilt'], ['wonder', 'curious'], ['stretch']],
      tense: [['fidget', 'sad'], ['shiver'], ['sigh', 'sad']],
      tired: [['yawn', 'yawn'], ['sigh', 'sleepy'], ['nodoff', 'drowsy']],
      glad: [['sway', 'happy'], ['wiggle', 'sparkle'], ['giggle'], ['fidget', 'bashful']]
    },
    // 나비는 귀담아들을 때(glad)와 딴청 피울 때(bored)가 다릅니다
    nabi: {
      praise: {
        cool: [['stretch', 'jito'], ['yawn', 'yawn'], ['nod', 'smug'], ['hairfix', 'jito']],
        warm: [['proud', 'smug'], ['nyan', 'wink'], ['hairfix', 'smug'], ['sway', 'smug']],
        melt: [['nyan', 'sparkle'], ['wiggle', 'sparkle'], ['peace', 'wink'], ['nuzzle', 'melt']]
      },
      pat: {
        cool: [['nuzzle', 'jito'], ['pat', 'smug']],
        warm: [['nuzzle', 'melt'], ['nyan', 'melt']],
        melt: [['nuzzle', 'melt'], ['nuzzle', 'melt'], ['nyan', 'giggle']]
      },
      snack: [['nyan', 'sparkle'], ['bounce', 'sparkle'], ['cheer'], ['clap', 'sparkle']],
      scold: [['scold', 'pout'], ['sigh', 'jito'], ['hairfix', 'jito'], ['beg', 'plead']],
      poke: [['poke', 'jito'], ['nyan', 'pout'], ['poke', 'surprise']],
      pokeMany: [['tantrum', 'angry'], ['shake', 'jito'], ['nyan', 'angry']],
      unsure: [['peek', 'mischief'], ['tilt', 'curious'], ['wonder', 'mischief']],
      sure: [['nod', 'smug'], ['hairfix', 'smug'], ['guts', 'mischief']],
      owner: [['nyan', 'wink'], ['nuzzle', 'melt'], ['sway', 'smug'], ['beg', 'plead']],
      sulk: [['tantrum', 'pout'], ['tilt', 'pout'], ['sigh', 'jito']],
      chat: [['giggle', 'mischief'], ['peek', 'mischief'], ['tilt']],
      calm: [['stretch'], ['hairfix'], ['tilt'], ['peek', 'mischief'], ['sway', 'smug']],
      tense: [['shiver'], ['sigh', 'pout']],
      tired: [['yawn', 'yawn'], ['stretch', 'sleepy'], ['nodoff', 'drowsy']],
      glad: [['nyan', 'wink'], ['wiggle', 'sparkle'], ['sway', 'happy']]
    },
    // 부엌에서 일어난 일: play.js의 기본 반응과 섞어 씁니다
    event: {
      served: [['clap', 'sparkle'], ['salute', 'proud'], ['heart', 'giggle']],
      servedCool: [['hairfix', 'smug'], ['peace', 'wink']],
      bingsu: [['peace', 'smug'], ['clap', 'sparkle']],
      washed: [['peace', 'wink'], ['guts', 'determined'], ['wiggle', 'sparkle']],
      mopped: [['guts', 'determined'], ['wiggle', 'sparkle'], ['peace', 'wink']],
      watered: [['sway', 'happy'], ['peek', 'smile']],
      tidied: [['clap', 'happy'], ['guts', 'determined'], ['hairfix', 'smug']],
      calmed: [['sigh', 'smile'], ['guts', 'determined']],
      stirred: [['sway', 'happy'], ['nod', 'sparkle']],
      potOn: [['salute', 'determined'], ['guts', 'determined']],
      fireOff: [['peace', 'wink'], ['hairfix', 'smug']],
      snowman: [['bounce', 'sparkle'], ['clap', 'sparkle'], ['wiggle', 'laugh']],
      burnt: [['facepalm', 'dazed'], ['hide', 'bashful']],
      burntSoup: [['hairfix', 'oops'], ['fidget', 'oops']],
      nothing: [['fidget', 'oops'], ['giggle', 'bashful'], ['hairfix', 'oops']],
      emptyStir: [['giggle', 'bashful'], ['facepalm', 'dazed']],
      noBowl: [['wonder', 'curious'], ['peek', 'curious']],
      noSoup: [['wonder', 'curious'], ['peek', 'curious']],
      sinkStuck: [['peek', 'curious'], ['wonder', 'curious']],
      overWater: [['facepalm', 'dazed'], ['fidget', 'oops']],
      plantIce: [['hide', 'bashful'], ['fidget', 'oops']],
      tookAway: [['beg', 'plead'], ['fidget', 'oops']],
      dizzy: [['facepalm', 'dazed'], ['nodoff', 'dazed']],
      dusted: [['nyan', 'smug'], ['peace', 'wink']],
      achoo: [['sneeze', 'yawn'], ['sneeze', 'yawn']],
      catKnock: [['peek', 'mischief'], ['hairfix', 'smug'], ['giggle', 'mischief']],
      catBat: [['bounce', 'sparkle'], ['nyan', 'mischief']],
      catDangle: [['nyan', 'sparkle'], ['wiggle', 'sparkle']],
      catSun: [['yawn', 'yawn'], ['nodoff', 'drowsy']]
    }
  });

  // 사람마다 따로 기억할 것 (나비는 서린의 값을 물려받으므로 밖에 둡니다)
  const memo = new WeakMap(),
    of = R => memo.get(R) || (memo.set(R, { next: 4, n: 0, at: -99, said: -99 }), memo.get(R)),
    tier = R => {
      const v = R.main ? R.s.keen * 0.7 + R.s.trust * 0.4 : R.s.trust + R.s.habit * 0.15;
      return v < 0.42 ? 'cool' : v < 0.72 ? 'warm' : 'melt';
    },
    G = YH.Game.prototype;

  // 지금 마음에 맞는 몸짓 하나
  G.act = function (kind, o) {
    let L = ACTING[this.who][kind];
    if (L && !Array.isArray(L)) L = L[tier(this)];
    if (!L) return;
    const [a, mood] = one(L),
      m = this.A.m;
    m.play(a, o);
    if (mood) m.flash(mood, CK.ACTS[a].dur + 0.5);
  };
  // 일의 결과에 대한 반응: 절반쯤은 기본, 나머지는 여러 가지
  G.reaction = function (kind, base) {
    const L = ACTING.event[kind];
    return L && Math.random() < 0.6 ? one(L) : base;
  };
  // 콕 찌르기. 가르침이 아니라 장난이라 배우는 것은 없습니다
  G.poke = function (side) {
    const m = this.A.m,
      q = of(this);
    if (this.mode !== 'day' || this.A.stun > 0 || (m.act && m.act.o.big)) return false;
    q.n = this.t - q.at > 18 ? 1 : q.n + 1;
    q.at = this.t;
    const many = q.n > 3;
    if (!this.now && !this.A.path.length) this.act(many ? 'pokeMany' : 'poke', { side });
    else m.flash(many ? 'jito' : 'fluster', 1.5);
    m.look = this.camP.clone();
    if (this.t - q.said > 3) {
      q.said = this.t;
      this.say(many ? 'pokeMany' : 'poke');
    }
    return true;
  };
  // 손이 비었을 때의 버릇과, 온몸에 배어 나오는 기분
  G.charm = function (dt) {
    const A = this.A,
      m = A.m,
      s = this.s,
      q = of(this),
      glad = this.main ? clamp((s.keen - 0.5) * 2, 0, 1) : clamp(s.shy * 1.1, 0, 1) * (s.trust > 0.4 ? 1 : 0.6),
      tired = this.main ? clamp((0.3 - s.keen) * 2, 0, 0.6) : clamp((s.heat - 0.55) * 2, 0, 1);
    m.body = this.mode === 'photo' ? { tense: 0, glad: 0, tired: 0 } : { tense: clamp(s.nerves, 0, 1), glad, tired };
    if (this.mode === 'photo' || this.now || A.path.length || A.stun > 0 || m.act || m.arm.L || m.arm.R || A.v > 0.05) return;
    if ((q.next -= dt) > 0) return;
    q.next = 5 + Math.random() * 7;
    this.act(s.nerves > 0.55 ? 'tense' : tired > 0.35 ? 'tired' : glad > 0.45 && Math.random() < 0.7 ? 'glad' : 'calm');
  };
  const update = G.update;
  G.update = function (dt, aspect) {
    const r = update.call(this, dt, aspect);
    this.charm(dt);
    if (this.cat) this.cat.charm(dt);
    return r;
  };
})(typeof self !== 'undefined' ? self : globalThis);
