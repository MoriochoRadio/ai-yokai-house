// 나비: 고양이 귀 아가씨. 윤기 나는 검은 긴 생머리 히메컷에 삼색 고양이처럼 치자색과 흰 가닥이 섞이고, 꼬리가 속마음을 들킵니다.
(function (root) {
  'use strict';
  const CK = root.CK,
    V = CK.V,
    { mix, smooth, curve, shell, fit } = CK,
    PI = Math.PI,
    HEAD = [['Head', 1]];
  const PAL = {
    hair: '#3a3142',
    hairDeep: '#241d2e',
    amber: '#f0a23c',
    cream: '#fff4e0',
    cloth: '#f6b93f',
    clothD: '#e2952a',
    black: '#2b2433',
    green: '#1f6b5c',
    greenD: '#164a45',
    red: '#d9473d',
    pink: '#f6a9a6',
    white: '#fffaf0',
    sleeveD: '#fbdfa6',
    lining: '#e9a24a',
    skirtIn: '#0f3a37',
    bloom: '255,246,214', // 저고리의 꽃무늬
    crease: '190,100,20',
    paw: '246,185,63', // 치마의 발자국
    pleat: '6,30,34',
    redD: '#a82f2c',
    inkC: '#6b3a1c',
    inkG: '#0c2a2a'
  };
  const BASE = Object.assign({}, PAL);
  // 나비의 옷장. 모양은 같고 빛깔과 무늬 색이 바뀝니다. 귀, 꼬리, 머리는 그대로
  const LOOKS = {
    gold: {},
    rose: {
      cloth: '#ef7f9d',
      clothD: '#d3557a',
      black: '#3a1f38',
      green: '#6d3a66',
      greenD: '#45224a',
      red: '#ffd166',
      redD: '#c99335',
      white: '#fff5f8',
      sleeveD: '#ffd0dc',
      lining: '#e0708f',
      skirtIn: '#2f1634',
      bloom: '255,236,242',
      crease: '160,40,86',
      paw: '255,190,208',
      pleat: '30,8,36',
      inkC: '#7a2444',
      inkG: '#220a26'
    },
    mint: {
      cloth: '#a5dfd0',
      clothD: '#74c0b0',
      black: '#35535c',
      green: '#fdf6e6',
      greenD: '#efe0c4',
      red: '#f2805a',
      redD: '#c25a38',
      sleeveD: '#cdeee4',
      lining: '#6fbcab',
      skirtIn: '#d9c7a4',
      bloom: '248,255,252',
      crease: '40,120,106',
      paw: '242,128,90',
      pleat: '170,140,92',
      inkC: '#2c6a60',
      inkG: '#8a7048'
    },
    night: {
      cloth: '#3f3a70',
      clothD: '#28244e',
      black: '#16131f',
      green: '#4b4590',
      greenD: '#1f1c40',
      red: '#e6bf68',
      redD: '#a9823c',
      white: '#f2efff',
      sleeveD: '#c9c2ee',
      lining: '#7b70c4',
      skirtIn: '#131127',
      bloom: '255,222,140',
      crease: '10,8,34',
      paw: '255,222,140',
      pleat: '6,5,22',
      inkC: '#14122c',
      inkG: '#08071a'
    }
  };
  const HAIRMAT = { shade: [0.66, 0.6, 0.8], strand: [0.8, 0.76, 0.88], shineC: '#c9b8e6', line: '#120c1c', shine: 0.62 };
  const tone = y => CK.mixc(PAL.hair, PAL.hairDeep, smooth(1.6, 1.42, y) * 0.6),
    signed = az => (az > 180 ? az - 360 : az);
  const BY = [1.4, 1.31, 1.2, 1.09, 0.985, 0.9];
  const backX = curve([
      [0.86, 0.15],
      [1.09, 0.138],
      [1.2, 0.13],
      [1.31, 0.12],
      [1.4, 0.113],
      [1.45, 0.112]
    ]),
    backZ = curve([
      [0.86, -0.15],
      [0.98, -0.138],
      [1.09, -0.122],
      [1.2, -0.118],
      [1.31, -0.124],
      [1.4, -0.134],
      [1.45, -0.14]
    ]),
    edgeZ = curve([
      [0.86, -0.09],
      [1.2, -0.072],
      [1.31, -0.07],
      [1.4, -0.04],
      [1.45, -0.015]
    ]);
  const drop = (v, y) => {
    const a = Math.abs(v),
      s = v < 0 ? -1 : 1;
    return [s * backX(y) * Math.sin(((a * PI) / 2) * 0.98), y, mix(backZ(y), edgeZ(y), 1 - Math.pow(Math.cos((a * PI) / 2), 0.75))];
  };
  const LONG = s => [
    [s * 0.108, 1.4, 0.02],
    [s * 0.104, 1.335, 0.062],
    [s * 0.099, 1.285, 0.105],
    [s * 0.096, 1.225, 0.144]
  ];
  const TAIL = [
    [0, 0.93, -0.108],
    [0.012, 0.9, -0.19],
    [0.05, 0.85, -0.27],
    [0.11, 0.83, -0.33],
    [0.175, 0.86, -0.365],
    [0.215, 0.93, -0.37],
    [0.218, 1.005, -0.35],
    [0.19, 1.062, -0.33]
  ];
  const EAR = s => ({ base: shell(s * 40, 57, 0.004), dir: V.norm([s * 0.42, 0.9, 0.06]) });
  const chains = rig => {
    const o = [
      {
        names: rig.chain('bang', 'Head', [
          [0, 1.555, 0.118],
          [0, 1.52, 0.12]
        ]),
        stiff: 460,
        drag: 12,
        grav: 0.1,
        wind: 0.25
      }
    ];
    for (const [S, s] of [
      ['sideL', 1],
      ['sideR', -1]
    ])
      o.push({
        names: rig.chain(S, 'Head', [
          [s * 0.11, 1.5, 0.05],
          [s * 0.108, 1.455, 0.05],
          [s * 0.104, 1.4, 0.052]
        ]),
        stiff: 200,
        drag: 9,
        grav: 0.3,
        wind: 0.5
      });
    for (let c = 0; c < 5; c++)
      o.push({
        names: rig.chain(
          'bk' + c,
          'Head',
          BY.map(y => drop(1 - c / 2, y))
        ),
        stiff: 70,
        drag: 7,
        grav: 1.4,
        body: 0.02,
        limit: 0.26
      });
    for (const [S, s] of [
      ['longL', 1],
      ['longR', -1]
    ])
      o.push({ names: rig.chain(S, 'Head', LONG(s)), stiff: 75, drag: 8, grav: 1.4, body: 0.014, limit: 0.4 });
    // 귀와 꼬리는 흔들림이 아니라 마음이 움직입니다 (tail.js)
    for (const [S, s] of [
      ['earL', 1],
      ['earR', -1]
    ]) {
      const e = EAR(s);
      rig.addBone(S, 'Head', rig.warp(e.base));
    }
    TAIL.slice(0, 7).forEach((p, i) => rig.addBone('tail' + i, i ? 'tail' + (i - 1) : 'Hips', rig.warp(p)));
    return o;
  };

  function hair(rig, P) {
    let G = rig.geo();
    CK.cap(
      G,
      curve([
        [0, 34],
        [40, 26],
        [62, 0],
        [80, -14],
        [110, -40],
        [180, -55]
      ]),
      y => tone(y),
      0.006
    );
    const back = CK.webbed(
        [0, 1, 2, 3, 4].map(c => [0, 1, 2, 3, 4, 5].map(i => 'bk' + c + i)),
        [4 / 9, 5 / 9, 6 / 9, 7 / 9, 8 / 9, 1],
        'Head'
      ),
      memo = {};
    const lane = (u, k) =>
      memo[u.toFixed(4) + k] ||
      (memo[u.toFixed(4) + k] = (() => {
        const a = signed(mix(70, 290, u)),
          v = 1 - 2 * u;
        return CK.path([
          shell(a, 86, 0.016 + k),
          shell(a, 64, 0.025 + k),
          shell(a, 36, 0.032 + k),
          shell(a, 6, 0.032 + k),
          ...BY.map(y => {
            const p = drop(v, y);
            p[2] -= k;
            return p;
          })
        ]);
      })());
    const out = (u, t, p) =>
      t < 0.38
        ? CK.outOf(p)
        : V.norm(V.lerp(CK.outOf(p), [Math.sin(((1 - 2 * u) * PI) / 2) * 0.9, 0, -Math.cos(((1 - 2 * u) * PI) / 2)], smooth(0.38, 0.52, t)));
    // 삼색: 한 줄은 치자색, 한 줄은 흰색. 끝에는 안쪽 색이 비칩니다
    const streak = u => (u > 0.115 && u < 0.19 ? PAL.amber : u > 0.81 && u < 0.865 ? PAL.cream : null);
    CK.curtain(G, {
      n: 27,
      seg: 4,
      nt: 48,
      vary: 1,
      seed: 6,
      at: (u, t) => lane(u, 0)(t),
      out,
      bulge: 0.0038,
      thick: 0.01,
      jag: 0.003,
      notch: 0.004,
      col: (t, u) => {
        const s = streak(u),
          b = tone(mix(1.63, 1.4, smooth(0, 0.5, t)));
        return s ? CK.mixc(b, s, smooth(0.1, 0.22, t)) : CK.mixc(b, PAL.amber, smooth(0.9, 1.04, t) * 0.55);
      },
      w: back,
      id: 10
    });
    P.hair(G.build(), HAIRMAT);
    // 속머리: 움직일 때만 보이는 치자색
    G = rig.geo();
    CK.curtain(G, {
      n: 15,
      seg: 2,
      nt: 30,
      vary: 0.8,
      seed: 9,
      flip: true,
      at: (u, t) => {
        const p = lane(mix(0.03, 0.97, u), 0)(t * 0.965);
        return V.add(p, V.mul(out(u, t, p), -0.013));
      },
      out: (u, t, p) => V.mul(out(u, t, p), -1),
      bulge: 0.003,
      thick: 0.002,
      col: t => CK.mixc(PAL.clothD, PAL.amber, t),
      w: back,
      id: 200
    });
    P.hair(G.build(), { shade: [0.74, 0.58, 0.62], strand: [0.88, 0.78, 0.74], shineC: '#ffe2b0', line: '#5a2c1c', shine: 0.3 });
    G = rig.geo();
    let id = 60;
    const cut = 1.5045,
      bang = u => {
        const az = mix(47, -47, u);
        return CK.path([
          shell(az * 0.9, 84, 0.017),
          shell(az, 64, 0.026),
          shell(az, 42, 0.032),
          shell(az, 18, 0.034),
          [shell(az, -6, 0.029)[0], cut + 0.004 * Math.pow(Math.abs(az) / 47, 2), shell(az, -6, 0.029)[2]]
        ]);
      };
    CK.curtain(G, {
      n: 14,
      seg: 4,
      nt: 24,
      vary: 0.9,
      seed: 15,
      at: (u, t) => bang(u)(t),
      out: (u, t, p) => CK.outOf(p),
      bulge: 0.0034,
      thick: 0.006,
      jag: 0,
      notch: 0.002,
      col: (t, u) => {
        const b = tone(mix(1.63, 1.5, t));
        return u > 0.7 && u < 0.8
          ? CK.mixc(b, PAL.cream, smooth(0.05, 0.2, t))
          : u > 0.8 && u < 0.9
            ? CK.mixc(b, PAL.amber, smooth(0.05, 0.2, t))
            : b;
      },
      w: CK.joined(['bang0', 'bang1'], [0.72, 0.9], 'Head'),
      id
    });
    id = 80;
    for (const s of [1, -1]) {
      const S = s > 0 ? 'sideL' : 'sideR',
        side = u => {
          const az = mix(43, 82, u) * s;
          return CK.path([
            shell(az * 0.9, 82, 0.018),
            shell(az, 60, 0.029),
            shell(az, 32, 0.037),
            shell(az, 4, 0.036),
            V.add(shell(az, 4, 0.033), [-s * 0.004, -0.055, 0.001]),
            [shell(az, 4, 0.028)[0] * 0.96, 1.398, shell(az, 4, 0.028)[2] + 0.002]
          ]);
        };
      CK.curtain(G, {
        n: 5,
        seg: 4,
        nt: 26,
        vary: 0.8,
        seed: 5,
        flip: s < 0,
        at: (u, t) => side(u)(t),
        out: (u, t, p) => V.norm(V.lerp(CK.outOf(p), V.norm([p[0], 0, p[2] + 0.01]), smooth(0.5, 0.8, t))),
        bulge: 0.0036,
        thick: 0.007,
        jag: 0,
        notch: 0.003,
        col: t => CK.mixc(tone(mix(1.63, 1.46, t)), PAL.amber, smooth(0.93, 1.04, t) * 0.5),
        w: CK.joined([S + 0, S + 1, S + 2], [0.66, 0.82, 1], 'Head'),
        id
      });
      id += 6;
      const N = s > 0 ? 'longL' : 'longR',
        J = [0, 1, 2, 3].map(i => N + i),
        lp = LONG(s),
        long = u => {
          const az = mix(80, 98, u) * s,
            d = (u - 0.5) * 0.04;
          return CK.path([
            shell(az * 0.95, 78, 0.018),
            shell(az, 50, 0.029),
            shell(az, 20, 0.034),
            shell(az, -8, 0.028),
            ...lp.map((p, i) => {
              const k = smooth(0, 3, i);
              return [p[0] + s * d * mix(0.35, 0.9, k), p[1], p[2] - d * mix(0.8, 0.45, k)];
            })
          ]);
        };
      CK.curtain(G, {
        n: 4,
        seg: 4,
        nt: 40,
        vary: 0.9,
        seed: 12,
        flip: s < 0,
        at: (u, t) => long(u)(t),
        out: (u, t, p) => V.norm(V.lerp(CK.outOf(p), [s * 0.5, 0.05, 0.86], smooth(0.45, 0.7, t))),
        bulge: 0.004,
        thick: 0.007,
        jag: 0.003,
        notch: 0.004,
        col: t => CK.mixc(tone(mix(1.6, 1.4, smooth(0, 0.5, t))), PAL.amber, smooth(0.9, 1.04, t) * 0.55),
        w: CK.joined(J, [4 / 7, 5 / 7, 6 / 7, 1], 'Head'),
        id
      });
      id += 6;
    }
    const bg = G.build();
    P.hair(bg, HAIRMAT);
    P.bangs(bg);
    // 귀: 밖은 검은 털, 안은 분홍, 밑동에 흰 솜털
    G = rig.geo();
    const inn = rig.geo();
    for (const s of [1, -1]) {
      const e = EAR(s),
        w = [[s > 0 ? 'earL' : 'earR', 1]],
        up = e.dir,
        fr = V.norm([s * 0.34, 0.02, 0.94]),
        sd = V.norm(V.cross(up, fr)),
        f2 = V.norm(V.cross(sd, up)),
        hgt = 0.098,
        wid = 0.046,
        P3 = (x, y, z) => V.add(e.base, V.add(V.mul(sd, x), V.add(V.mul(up, y), V.mul(f2, z)))),
        prof = t => Math.pow(Math.max(0, 1 - Math.pow(t, 1.35)), 0.8);
      G.loft(14, 20, (t, th) => {
        const r = prof(t) * wid + 0.0015,
          c = Math.cos(th),
          x = Math.sin(th) * r,
          z = c > 0 ? c * r * 0.16 : c * r * 0.52,
          lean = 0.012 * t * t * s;
        return {
          p: P3(x + lean, -0.01 + t * hgt, z - 0.004),
          uv: [th / 6.283, t],
          col: s < 0 && t > 0.52 ? CK.mixc(PAL.hair, PAL.amber, smooth(0.52, 0.62, t)) : tone(1.6 - t * 0.05),
          w,
          a: [0.9, 0, 0]
        };
      });
      inn.loft(12, 14, (t, th) => {
        const r = prof(t) * wid * 0.72,
          c = Math.cos(th);
        return {
          p: P3(
            Math.sin(th) * r + 0.012 * t * t * s,
            0.002 + t * hgt * 0.82,
            prof(t) * wid * 0.16 + 0.0015 + Math.max(0, c) * 0.0015 - (1 - c * c) * 0.001
          ),
          col: CK.mixc(PAL.pink, '#fcd9cf', t),
          w,
          a: [0.0, 0, 0]
        };
      });
      for (const q of [-1, 0, 1])
        CK.lock(inn, {
          pts: [P3(q * 0.016, -0.002, 0.01), P3(q * 0.013, 0.022, 0.013), P3(q * 0.007 + 0.004 * s, 0.044 - Math.abs(q) * 0.008, 0.012)],
          up: () => f2,
          width: t => 0.0068 * (1 - t * 0.85),
          thick: 0.003,
          col: () => CK.hex(PAL.white),
          w: () => w,
          line: 0.5
        });
    }
    P.hair(G.build(), Object.assign({}, HAIRMAT, { shine: 0 }));
    P.wearGeo(inn.build(), { shade: [0.9, 0.72, 0.76], line: '#8a4a50', side: THREE.DoubleSide, rim: 0.1 });
    // 꼬리: 검은 털에 치자색 고리, 흰 끝
    G = rig.geo();
    const tp = CK.path(TAIL),
      tj = CK.joined(
        [0, 1, 2, 3, 4, 5, 6].map(i => 'tail' + i),
        [0, 1 / 7, 2 / 7, 3 / 7, 4 / 7, 5 / 7, 6 / 7],
        'Hips'
      );
    let pv = [1, 0, 0];
    const fr = [];
    for (let i = 0; i <= 44; i++) {
      const t = i / 44,
        d = V.norm(V.sub(tp(Math.min(1, t + 0.01)), tp(Math.max(0, t - 0.01))));
      pv = V.norm(V.sub(pv, V.mul(d, V.dot(pv, d))));
      fr.push([tp(t), pv, V.cross(d, pv)]);
    }
    G.loft(
      44,
      16,
      (t, th) => {
        const [c, a, b] = fr[Math.round(t * 44)],
          r =
            mix(0.015, 0.0235, smooth(0, 0.35, t)) *
              (1 + 0.05 * Math.sin(th * 5 + t * 40)) *
              Math.pow(Math.max(0, 1 - Math.pow(smooth(0.82, 1.0, t), 2)), 0.6) +
            0.0005,
          band = (t > 0.52 && t < 0.62) || (t > 0.3 && t < 0.36);
        return {
          p: V.add(c, V.add(V.mul(a, Math.sin(th) * r), V.mul(b, Math.cos(th) * r))),
          uv: [((th / 6.283) * 3) % 1, t],
          col: t > 0.8 ? PAL.cream : band ? PAL.amber : tone(1.52),
          w: t < 0.02 ? [['Hips', 1]] : tj(t),
          a: [0.9, 0, 0]
        };
      },
      { flip: true }
    );
    const tg = { value: new THREE.Color(0, 0, 0) };
    P.tailGlow = tg.value;
    P.hair(G.build(), Object.assign({}, HAIRMAT, { shine: 0, glow: tg }));
  }

  // ── 옷: 어깨를 드러낸 치자색 저고리, 짧고 붙는 초록 치마, 검은 긴 양말에 흰 발 ──
  const TOP = th => {
    const a = Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
    return (
      mix(1.262, 1.247, smooth(0, 0.5, a)) -
      0.041 * Math.exp((-a * a) / 0.024) +
      0.012 * smooth(0.3, 1, a) * smooth(1.6, 1.1, a) +
      0.01 * smooth(1.9, 2.9, a)
    );
  };
  const SK = {
    y0: 1.075,
    y1: 0.635,
    ease: 0.0065,
    slitAt: -0.95,
    slit: y => 0.02 * smooth(0.795, 0.77, y) + 0.4 * Math.pow(smooth(0.785, 0.635, y), 0.8),
    flow: y => 0.03 * smooth(0.95, 0.75, y) + 0.16 * smooth(0.76, 0.63, y),
    pleats: 11,
    deep: 0.14
  };
  function clothes(rig, P) {
    const wB = p => CK.bodyW(p[1]),
      mat = { shade: [0.9, 0.7, 0.66], line: PAL.inkC, side: THREE.DoubleSide, edge: 0.05, rim: 0.25 },
      dark = { shade: [0.66, 0.62, 0.82], line: '#0f0a18', side: THREE.DoubleSide, rim: 0.3 },
      green = { shade: [0.62, 0.7, 0.82], line: PAL.inkG, side: THREE.DoubleSide, edge: 0.03, rim: 0.24 },
      red = { shade: [0.76, 0.56, 0.7], line: '#5a1a20', side: THREE.DoubleSide, rim: 0.3 },
      white = { shade: [0.88, 0.8, 0.86], line: '#6a4a48', side: THREE.DoubleSide, edge: 0.05, rim: 0.2 };
    let G = rig.geo();
    CK.bodice(G, { y0: 1.04, top: TOP, ease: 0.0042, flare: 0.008, col: p => CK.mixc(PAL.cloth, PAL.clothD, smooth(1.17, 1.05, p[1]) * 0.5) });
    P.wearGeo(G.build(), Object.assign({ map: CK.tex(petals(), { wrapS: THREE.RepeatWrapping }) }, mat));
    G = rig.geo();
    const onE = (th, dy, k) => fit(TOP(th) + dy, th, k),
      band = (c, wd, dy, k) => {
        const A = [],
          B = [],
          dg = (x, y) => CK.onFit(x, y + dy, k);
        for (let i = 0; i <= 14; i++) {
          A.push(onE(mix(-PI, -0.6, i / 14), dy, k));
          B.push(onE(mix(PI, 0.42, i / 14), dy, k - 0.0025));
        }
        A.push(dg(-0.03, 1.243), dg(-0.004, 1.222), dg(0.022, 1.196), dg(0.046, 1.16), dg(0.058, 1.125), dg(0.062, 1.092));
        B.push(CK.onFit(0.012, 1.244 + dy, k - 0.0025), CK.onFit(-0.012, 1.226 + dy, k - 0.003));
        for (const Q of [A, B])
          CK.strip(G, {
            pts: Q,
            nt: 76,
            up: (t, p) => V.norm([p[0], 0.05, p[2] - 0.03]),
            width: wd,
            thick: 0.0035,
            col: c,
            w: (t, p) => wB(p),
            line: 0.7
          });
      };
    band(PAL.black, 0.011, -0.004, 0.0058);
    band(PAL.white, 0.0034, 0.0086, 0.0062);
    P.wearGeo(G.build(), dark);
    // 방울 목걸이
    G = rig.geo();
    G.loft(3, 28, (t, th) => {
      const y = mix(1.365, 1.378, t),
        b = Math.sin(t * PI) * 0.0008;
      return {
        p: [Math.sin(th) * (0.0425 + b), y - 0.007 * Math.cos(th), -0.014 + Math.cos(th) * (0.0435 + b)],
        col: PAL.red,
        w: [['Neck', 1]],
        a: [0.6, 0, 0]
      };
    });
    P.wearGeo(G.build(), red);
    G = rig.geo();
    CK.ball(G, [0, 1.35, 0.038], 0.0105, { col: '#ffd34f', w: [['Neck', 1]], a: [0.7, 0, 0], nt: 12, ns: 18 });
    CK.strip(G, {
      pts: [
        [-0.0095, 1.349, 0.0435],
        [0, 1.3485, 0.0492],
        [0.0095, 1.349, 0.0435]
      ],
      up: () => [0, 0, 1],
      width: 0.0012,
      thick: 0.001,
      col: '#8a4a12',
      w: [['Neck', 1]],
      line: 0
    });
    CK.ball(G, [0, 1.3445, 0.0478], 0.0022, { col: '#8a4a12', w: [['Neck', 1]], a: [0, 0, 0] });
    P.wearGeo(G.build(), mat);
    // 팔꿈치 아래로만 끼는 넓은 소매
    G = rig.geo();
    for (const s of [1, -1])
      CK.sleeve(G, s, {
        x0: 0.365,
        r: curve([
          [0, 0.0375],
          [0.1, 0.039],
          [0.5, 0.043],
          [1, 0.046]
        ]),
        drop: curve([
          [0, 0.0375],
          [0.12, 0.043],
          [0.5, 0.078],
          [0.85, 0.108],
          [1, 0.098]
        ]),
        flat: 0.92,
        col: t => (t > 0.86 ? CK.hex(PAL.black) : CK.mixc(PAL.white, PAL.sleeveD, smooth(0.3, 0.86, t))),
        lining: PAL.lining
      });
    P.wearGeo(G.build(), white);
    G = rig.geo();
    for (const s of [1, -1]) {
      const w = [[(s > 0 ? 'L' : 'R') + '_LSleeve', 1]];
      G.loft(
        3,
        24,
        (t, th) => {
          const x = 0.365 + mix(-0.006, 0.01, t),
            r = 0.0405 + 0.001 * Math.sin(t * PI);
          return { p: [s * x, 1.3038 + Math.cos(th) * r, 0.004 + Math.sin(th) * r * 0.95], col: PAL.red, w, a: [0.7, 0, 0] };
        },
        { flip: s < 0 }
      );
    }
    P.wearGeo(G.build(), red);
    // 치마, 속바지, 앞치마 대신 허리에 묶은 넓은 띠
    G = rig.geo();
    G.loft(
      14,
      64,
      (t, th) => {
        const y = mix(0.98, 0.7, t),
          p = fit(y, th, 0.003);
        return { p, col: PAL.black, w: CK.legW(p), a: [0, -0.2, 0] };
      },
      { flip: true }
    );
    P.wearGeo(G.build(), dark);
    const sk = Object.assign({ col: t => CK.mixc(PAL.greenD, PAL.green, smooth(0, 0.9, t)), lining: PAL.skirtIn }, SK);
    G = rig.geo();
    CK.slimSkirt(G, sk);
    P.wearGeo(G.build(), Object.assign({ map: CK.tex(paws(), { wrapS: THREE.RepeatWrapping }) }, green));
    G = rig.geo();
    CK.slimEdge(G, sk, { y: 0.775, width: 0.013, col: PAL.cloth });
    P.wearGeo(G.build(), Object.assign({}, mat, { rim: 0.1 }));
    G = rig.geo();
    G.loft(6, 56, (t, th) => {
      const y = mix(1.046, 1.098, t),
        p = fit(y, th, mix(0.0135, 0.0105, t) + 0.003 * Math.sin(t * PI));
      return { p, col: PAL.black, w: CK.bodyW(y), a: [0.8, 0, 0], uv: [th / 6.28, t] };
    });
    P.wearGeo(G.build(), dark);
    G = rig.geo();
    G.loft(3, 56, (t, th) => {
      const y = mix(1.066, 1.076, t),
        p = fit(y, th, 0.0175);
      return { p, col: PAL.red, w: CK.bodyW(y), a: [0.4, 0, 0] };
    });
    // 고름 대신 큰 매듭: 왼쪽 허리
    const kn = fit(1.072, 0.75, 0.024),
      kd = V.norm([Math.sin(0.75), 0, Math.cos(0.75)]);
    CK.bow(G, { at: kn, up: kd, right: V.norm(V.cross([0, 1, 0], kd)), size: 0.046, col: PAL.red, dark: PAL.redD, w: [['Spine', 1]] });
    for (const e of [-1, 1])
      CK.strip(G, {
        pts: [kn, V.add(fit(1.01, 0.75 + e * 0.1, 0.02), [0, 0, 0]), fit(0.94, 0.75 + e * 0.15, 0.02), fit(0.87, 0.75 + e * 0.18, 0.02)],
        up: () => kd,
        width: t => mix(0.006, 0.012, t),
        col: e > 0 ? PAL.red : PAL.redD,
        w: (t, p) => CK.legW(p),
        nt: 18
      });
    P.wearGeo(G.build(), red);
    // 흰 발: 양말 신은 고양이
    G = rig.geo();
    CK.sock(G, { col: PAL.white, tip: 0.004, top: 0.185, trim: PAL.cloth });
    P.wearGeo(G.build(), white);
    G = rig.geo();
    for (const s of [1, -1]) {
      const S = s > 0 ? 'L' : 'R';
      G.loft(3, 28, (t, th) => {
        const y = mix(0.578, 0.598, t),
          r = 0.0555 + 0.001 * Math.sin(t * PI);
        return { p: [s * 0.0605 + Math.sin(th) * r * 0.96, y, Math.cos(th) * r * 1.06], col: PAL.cloth, w: [[S + '_UpperLeg', 1]], a: [0.7, 0, 0] };
      });
    }
    P.wearGeo(G.build(), mat);
  }
  function petals() {
    const c = CK.canvas(1024, 1024),
      g = c.getContext('2d'),
      r = CK.rand(5);
    g.fillStyle = `rgba(${PAL.bloom},.55)`;
    for (let i = 0; i < 46; i++) {
      const x = r() * 1024,
        y = r() * 860,
        s = 9 + r() * 9;
      g.save();
      g.translate(x, y);
      g.rotate(r() * 6);
      for (let k = 0; k < 5; k++) {
        g.rotate(PI * 0.4);
        g.beginPath();
        g.ellipse(0, -s, s * 0.5, s * 0.8, 0, 0, 7);
        g.fill();
      }
      g.restore();
    }
    g.strokeStyle = `rgba(${PAL.crease},.28)`;
    g.lineWidth = 5;
    g.lineCap = 'round';
    for (const o of [0, 1024])
      for (let i = 0; i < 7; i++) {
        const u = o + (i - 3) * 50;
        g.beginPath();
        g.moveTo(u, 60);
        g.quadraticCurveTo(u + 12, 170, u * 1 + (r() - 0.5) * 30, 250 + r() * 90);
        g.stroke();
      }
    return c;
  }
  function paws() {
    const c = CK.canvas(2048, 1024),
      g = c.getContext('2d'),
      r = CK.rand(4);
    g.fillStyle = `rgba(${PAL.paw},.85)`;
    for (let i = 0; i < 20; i++) {
      const x = ((i + 0.5) * 2048) / 20,
        y = 860 - (i % 2) * 90,
        s = 17;
      g.save();
      g.translate(x, y);
      g.rotate((r() - 0.5) * 0.9);
      g.scale(1, 0.62);
      g.beginPath();
      g.ellipse(0, s * 0.5, s * 0.95, s * 0.8, 0, 0, 7);
      g.fill();
      for (let k = 0; k < 4; k++) {
        const a = -PI / 2 + (k - 1.5) * 0.55;
        g.beginPath();
        g.ellipse(Math.cos(a) * s * 1.35, Math.sin(a) * s * 1.2 + s * 0.3, s * 0.32, s * 0.42, 0, 0, 7);
        g.fill();
      }
      g.restore();
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * 2048,
        y0 = r() * 200,
        l = 300 + r() * 500,
        q = g.createLinearGradient(0, y0, 0, y0 + l);
      q.addColorStop(0, `rgba(${PAL.pleat},.30)`);
      q.addColorStop(1, `rgba(${PAL.pleat},0)`);
      g.fillStyle = q;
      g.fillRect(x, y0, 6 + r() * 6, l);
    }
    return c;
  }

  // 꼬리와 귀: 말은 능청스러워도 여기서 들킵니다. 기분마다 [꼬리 높이, 흔드는 폭, 빠르기, 부풀기, 귀 젖힘]
  const TELL = (CK.TAILS = {
    calm: [0, 0.16, 1.1, 0, 0],
    happy: [0.75, 0.14, 2.2, 0, -0.08],
    smile: [0.5, 0.16, 1.8, 0, -0.05],
    laugh: [0.9, 0.22, 3.4, 0, -0.08],
    proud: [0.85, 0.1, 1.6, 0, -0.1],
    smug: [0.35, 0.26, 1.5, 0, 0],
    curious: [0.55, 0.1, 2.6, 0, -0.12],
    shy: [-0.15, 0.3, 4.6, 0.12, 0.3],
    surprise: [0.9, 0.03, 9, 0.75, 0.25],
    panic: [0.9, 0.04, 11, 0.85, 0.55],
    oops: [-0.25, 0.06, 1.2, 0.2, 0.45],
    sad: [-0.55, 0.04, 0.7, 0, 0.6],
    teary: [-0.6, 0.03, 0.6, 0, 0.65],
    pout: [-0.05, 0.38, 3.6, 0.15, 0.4],
    angry: [0.1, 0.46, 5.2, 0.5, 0.6],
    sleepy: [-0.45, 0.04, 0.5, 0, 0.2],
    asleep: [-0.5, 0.02, 0.4, 0, 0.25],
    focus: [0.05, 0.08, 5.0, 0, -0.14],
    squeeze: [0.4, 0.1, 5, 0.3, 0.4]
  });
  function live(P, dt) {
    const g = P.tell || (P.tell = { v: TELL.calm.slice(), ph: 0, tw: 1.5, tL: 0, tR: 0 }),
      want = TELL[P.feel] || TELL.calm,
      k = 1 - Math.exp(-dt * 5);
    for (let i = 0; i < 5; i++) g.v[i] += (want[i] - g.v[i]) * k;
    g.ice = Math.max(0, (g.ice || 0) - dt);
    if (P.tailGlow) {
      const q = Math.min(1, g.ice);
      P.tailGlow.setRGB(0.3 * q, 0.42 * q, 0.55 * q);
    }
    g.ph += g.ice > 0 ? 0 : dt * g.v[2] * 2;
    const [up, am, , puff, ear] = g.v,
      B = P.bones;
    for (let i = 0; i < 7; i++) {
      const b = B['tail' + i],
        a = am * Math.sin(g.ph - i * 0.55) * (0.35 + i * 0.16);
      b.rotation.set(i < 3 ? up * [0.55, 0.34, 0.1][i] : up * -0.04, a * 0.9, a * 0.45);
      if (i === 1) b.scale.setScalar(1 + puff * 0.45);
    }
    if ((g.tw -= dt) < 0) {
      g.tw = 1.2 + Math.random() * 3.6;
      if (Math.random() < 0.5) g.tL = 1;
      else g.tR = 1;
    }
    for (const [S, s] of [
      ['L', 1],
      ['R', -1]
    ]) {
      const t = (g['t' + S] = Math.max(0, g['t' + S] - dt * 5)),
        q = Math.sin(t * Math.PI * 2) * 0.22;
      B['ear' + S].rotation.set(-ear * 0.35 + q * 0.3, s * (ear * 0.75 + q), -s * (ear * 0.85 + Math.abs(q) * 0.4));
    }
  }

  // 세로로 길쭉한 눈동자
  const iris = {
    scale: 1.1,
    top: '#8a5a10',
    mid: '#e8b52e',
    low: '#d6f08a',
    glow: '#fbffd2',
    ring: '#4a2a10',
    pupil: '#e8b52e',
    pattern: (g, rx, ry) => {
      g.fillStyle = '#2a1608';
      g.beginPath();
      g.ellipse(0, 4, 30, 88, 0, 0, 7);
      g.fill();
      g.strokeStyle = 'rgba(255,250,200,.5)';
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(0, 4, 38, 98, 0, 0.3, 2.8);
      g.stroke();
    }
  };
  CK.nabi = name => ({
    name: '나비',
    style: LOOKS[name] ? name : 'gold',
    closet: { ear: '#3a3142' },
    shape: { eye: 1.12, eyeTilt: 0.1, eyeGap: -0.0005, jaw: 0.055, face: 0.94, head: 0.95, leg: 1.085, shoulder: 0.96 },
    chains,
    wear: (rig, P) => {
      Object.assign(PAL, BASE, LOOKS[name]);
      hair(rig, P);
      clothes(rig, P);
    },
    live,
    face: {
      skin: { light: '#fff0e4', deep: '#e9b7a8', blush: '#f58a80', shade: [0.9, 0.77, 0.8], line: '#9a5046', hairShade: '#dcb4b4' },
      iris,
      lash: '#1c121c',
      lashMid: '#4a3440',
      brow: '#4a3a4c',
      through: 0.45,
      socks: { y: 0.59, color: (LOOKS[name] && LOOKS[name].black) || BASE.black, fat: 0.0015 },
      hold: p => (p[1] < 1.04 ? 0 : smooth(0.15, 0.118, Math.abs(p[0])) * smooth(1.262, 1.232, p[1])),
      tuck: p =>
        p[1] > 1.1 && p[1] < 1.234 && Math.abs(p[0]) < 0.14
          ? 0.007
          : Math.abs(p[0]) < 0.2 && p[1] < 0.86 && p[1] > 0.72
            ? 0.01
            : Math.abs(p[0]) > 0.34 && Math.abs(p[0]) < 0.5
              ? 0.0085 * smooth(0.34, 0.36, Math.abs(p[0]))
              : 0,
      cut: p => p[1] < 0.168
    }
  });
  CK.NABI_STYLES = [
    ['gold', '치자색 저고리'],
    ['rose', '장미색 저고리'],
    ['mint', '박하색 나들이옷', 1],
    ['night', '밤마실 옷', 2]
  ];
  CK.NABI = CK.nabi('gold');
})(typeof self !== 'undefined' ? self : globalThis);
