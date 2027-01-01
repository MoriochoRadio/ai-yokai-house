// 서린: 설녀. 은빛 머리, 어깨가 드러나는 몸에 붙는 저고리, 옆이 트인 치마, 하숙집 앞치마와 바보털.
// 옷장: CK.seorin('wave' | 'pony' | 'hime' | 'sakura' | 'cafe' | 'moon' | 'snow')로 머리와 옷을 바꿉니다. 기본은 물결 머리.
(function (root) {
  'use strict';
  const CK = root.CK,
    V = CK.V,
    { mix, smooth, curve, shell, fit } = CK,
    PI = Math.PI,
    RAD = PI / 180,
    HEAD = () => [['Head', 1]];
  const PAL = {
    hair: '#f0f3fd',
    hairDeep: '#c3d2f6',
    tip: '#8dbcf3',
    cloth: '#f4f8ff',
    cuff: '#2f4180',
    persimmon: '#f07a45',
    persimmonD: '#c9552c',
    skirt0: '#2c3a78',
    skirt1: '#4a70b6',
    skirt2: '#9cc4ea',
    apron: '#fdf1dd',
    sock: '#f8faff',
    clothD: '#d9e6fa', // 몸판과 소매의 그늘진 쪽
    sleeveD: '#c9dbf7',
    lining: '#8ea6d8',
    skirtIn: '#27315f',
    edge: '#eef5ff',
    bead: '#a8e4ff',
    patch: '#f7dfbd',
    fold: '112,140,214',
    pleat: '24,30,78',
    motif: '245,250,255',
    inkC: '#3c4c8c', // 외곽선: 윗옷, 치마, 끈
    inkN: '#1c2450',
    inkW: '#6b2a3a'
  };
  const BASE = Object.assign({}, PAL);
  const HAIRMAT = { shade: [0.68, 0.73, 0.93], strand: [0.84, 0.885, 0.985], shineC: '#ffffff', line: '#44559c', shine: 0.85 };
  const tone = y => CK.mixc(PAL.hair, PAL.hairDeep, smooth(1.6, 1.42, y) * 0.5);
  const signed = az => (az > 180 ? az - 360 : az);

  // ── 머리 뼈대 ──
  const BY = [1.4, 1.31, 1.2, 1.09, 0.985]; // 뒷머리 마디 높이
  const backX = curve([
      [0.95, 0.15],
      [1.09, 0.142],
      [1.2, 0.134],
      [1.31, 0.122],
      [1.4, 0.113],
      [1.45, 0.112]
    ]),
    backZ = curve([
      [0.95, -0.132],
      [1.09, -0.122],
      [1.2, -0.118],
      [1.31, -0.124],
      [1.4, -0.134],
      [1.45, -0.14]
    ]),
    edgeZ = curve([
      [0.95, -0.075],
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
    [s * 0.096, 1.23, 0.142],
    [s * 0.095, 1.165, 0.158]
  ];
  const TAIL = [
    [0, 1.6, -0.095],
    [0, 1.632, -0.158],
    [0, 1.56, -0.205],
    [0, 1.43, -0.215],
    [0, 1.29, -0.205],
    [0, 1.15, -0.19],
    [0, 1.02, -0.18]
  ];
  const chainsFor = st => rig => {
    const o = [
      {
        names: rig.chain('ahoge', 'Head', [
          [0.008, 1.648, 0.014],
          [0.03, 1.674, 0.026],
          [0.055, 1.672, 0.042]
        ]),
        stiff: 160,
        drag: 5,
        grav: 0.2
      },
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
    if (st.hair !== 'pony')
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
    if (st.hair !== 'pony')
      for (const [S, s] of [
        ['longL', 1],
        ['longR', -1]
      ])
        o.push({ names: rig.chain(S, 'Head', LONG(s)), stiff: 75, drag: 8, grav: 1.4, body: 0.014, limit: 0.4 });
    if (st.hair === 'pony') {
      o.push({ names: rig.chain('tail', 'Head', TAIL.slice(1)), stiff: 50, drag: 5, grav: 1.8, body: 0.03, limit: 0.7 });
    }
    o.push({ names: rig.chain('gor', 'Chest', GO), stiff: 55, drag: 5, grav: 1.5 });
    return o;
  };
  const GO = [
    [-0.05, 1.155, 0.126],
    [-0.054, 1.1, 0.122],
    [-0.058, 1.045, 0.118],
    [-0.062, 0.985, 0.12],
    [-0.066, 0.925, 0.126]
  ];

  // ── 히메컷: 일자 앞머리, 볼 옆에서 자른 옆머리, 허리까지 곧은 뒷머리 ──
  function himeHair(rig, P, st) {
    const wavy = st.hair === 'wave';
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
      [0, 1, 2, 3, 4].map(c => [0, 1, 2, 3, 4].map(i => 'bk' + c + i)),
      [0.5, 0.625, 0.75, 0.875, 1],
      'Head'
    );
    const lane = (u0, k) => {
      const az = mix(70, 290, u0),
        a = signed(az),
        v = 1 - 2 * u0;
      return CK.path([
        shell(a, 86, 0.016 + k),
        shell(a, 64, 0.025 + k),
        shell(a, 36, 0.032 + k),
        shell(a, 6, 0.032 + k),
        ...BY.map(y => {
          const p = drop(v, y);
          if (k) p[2] -= k;
          if (wavy) {
            const w = smooth(1.42, 1.1, y) * 0.034;
            p[0] += w * Math.sin(y * 25 + v * 3);
            p[2] += w * 0.5 * Math.cos(y * 24 + v * 3);
          }
          return p;
        })
      ]);
    };
    const memo = {},
      L = (u, k) => memo[u.toFixed(4) + k] || (memo[u.toFixed(4) + k] = lane(u, k)),
      outB = (u, t, p) =>
        t < 0.4
          ? CK.outOf(p)
          : V.norm(V.lerp(CK.outOf(p), [Math.sin(((1 - 2 * u) * PI) / 2) * 0.9, 0, -Math.cos(((1 - 2 * u) * PI) / 2)], smooth(0.4, 0.55, t)));
    const colB = t => CK.mixc(tone(mix(1.63, 1.4, smooth(0, 0.5, t))), PAL.tip, smooth(0.6, 1.02, t) * 0.85);
    CK.curtain(G, {
      n: wavy ? 21 : 27,
      seg: 4,
      nt: wavy ? 54 : 44,
      vary: 1,
      seed: 3,
      at: (u, t) => L(u, 0)(t),
      out: outB,
      bulge: wavy ? 0.0058 : 0.004,
      thick: 0.01,
      jag: wavy ? 0.16 : 0.003,
      notch: wavy ? 0 : 0.004,
      taper: wavy ? 0.92 : 0,
      taperFrom: 0.6,
      col: colB,
      w: back,
      id: 10
    });
    P.hair(G.build(), HAIRMAT);
    G = rig.geo();
    let id = 60;
    // 앞머리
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
    if (!wavy)
      CK.curtain(G, {
        n: 13,
        seg: 4,
        nt: 24,
        vary: 0.9,
        seed: 8,
        at: (u, t) => bang(u)(t),
        out: (u, t, p) => CK.outOf(p),
        bulge: 0.0036,
        thick: 0.006,
        jag: 0,
        notch: 0.002,
        col: t => CK.mixc(tone(mix(1.63, 1.5, t)), PAL.tip, smooth(0.7, 1.05, t) * 0.45),
        w: CK.joined(['bang0', 'bang1'], [0.72, 0.9], 'Head'),
        id
      });
    else sweep(G, 20);
    id = 80;
    // 볼 옆머리: 턱 높이에서 일자로
    for (const s of [1, -1]) {
      const S = s > 0 ? 'sideL' : 'sideR',
        y1 = wavy ? 1.352 : 1.402,
        side = u => {
          const az = mix(43, 82, u) * s;
          return CK.path([
            shell(az * 0.9, 82, 0.018),
            shell(az, 60, 0.029),
            shell(az, 32, 0.037),
            shell(az, 4, 0.036),
            V.add(shell(az, 4, 0.033), [-s * 0.004, -0.055, 0.001]),
            [shell(az, 4, 0.028)[0] * (wavy ? 0.9 : 0.96), y1, shell(az, 4, 0.028)[2] + (wavy ? 0.016 : 0.002)]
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
        bulge: 0.0038,
        thick: 0.007,
        jag: wavy ? 0.22 : 0,
        notch: wavy ? 0 : 0.003,
        taper: wavy ? 0.92 : 0,
        taperFrom: 0.55,
        col: t => CK.mixc(tone(mix(1.63, 1.46, t)), PAL.tip, smooth(0.62, 1.05, t) * 0.6),
        w: CK.joined([S + 0, S + 1, S + 2], [0.66, 0.82, 1], 'Head'),
        id
      });
      id += 6;
      // 어깨 앞으로 흘러내린 긴 옆머리
      const N = s > 0 ? 'longL' : 'longR',
        J = [0, 1, 2, 3, 4].map(i => N + i),
        lp = LONG(s),
        long = u => {
          const az = mix(80, 98, u) * s,
            d = (u - 0.5) * 0.042;
          return CK.path([
            shell(az * 0.95, 78, 0.016),
            shell(az, 50, 0.034),
            shell(az, 20, 0.038),
            shell(az, -8, 0.03),
            ...lp.map((p, i) => {
              const k = smooth(0, 3, i),
                w = wavy ? 0.024 * smooth(0, 2, i) * Math.sin(i * 2.1 + 0.5) : 0;
              return [p[0] + s * (d * mix(0.35, 0.9, k) + w), p[1], p[2] - d * mix(0.8, 0.45, k)];
            })
          ]);
        };
      CK.curtain(G, {
        n: 4,
        seg: 4,
        nt: 44,
        vary: 0.9,
        seed: 12,
        flip: s < 0,
        at: (u, t) => long(u)(t),
        out: (u, t, p) => V.norm(V.lerp(CK.outOf(p), [s * 0.5, 0.05, 0.86], smooth(0.45, 0.7, t))),
        bulge: 0.0044,
        thick: 0.007,
        jag: wavy ? 0.16 : 0.003,
        notch: wavy ? 0 : 0.004,
        taper: wavy ? 0.92 : 0,
        taperFrom: 0.6,
        col: t => CK.mixc(tone(mix(1.6, 1.4, smooth(0, 0.5, t))), PAL.tip, smooth(0.6, 1.02, t) * 0.85),
        w: CK.joined(J, [0.5, 0.625, 0.75, 0.875, 1], 'Head'),
        id
      });
      id += 6;
    }
    ahoge(G);
    const bg = G.build();
    P.hair(bg, HAIRMAT);
    P.bangs(bg);
  }
  const ahoge = G => {
    CK.lock(G, {
      pts: [
        [0.004, 1.628, 0.01],
        [0.008, 1.656, 0.014],
        [0.03, 1.681, 0.026],
        [0.066, 1.672, 0.048]
      ],
      up: () => [0, 0.3, 1],
      width: t => 0.0075 * Math.sin(PI * Math.min(1, t * 0.85 + 0.15)),
      thick: 0.005,
      col: () => CK.hex(PAL.hair),
      w: CK.along(['ahoge0', 'ahoge1', 'ahoge2'], 0.05, 'Head'),
      id: 1
    });
    CK.lock(G, {
      pts: [
        [-0.004, 1.628, 0.008],
        [-0.012, 1.646, 0.01],
        [-0.03, 1.654, 0.02]
      ],
      up: () => [0, 0.3, 1],
      width: t => 0.0042 * Math.sin(PI * Math.min(1, t * 0.85 + 0.15)),
      thick: 0.003,
      col: () => CK.hex(PAL.hair),
      w: HEAD,
      id: 2
    });
  };
  // 옆으로 넘긴 앞머리
  function sweep(G, id) {
    const pz = 20,
      wB = CK.joined(['bang0', 'bang1'], [0.6, 0.85], 'Head'),
      shape = (w, k) => t =>
        w * (t < 0.42 ? mix(0.45, 1, smooth(0, 0.42, t)) : Math.pow(Math.max(0, 1 - Math.pow((t - 0.42) / 0.58, k || 1.7)), 0.95)),
      full = a => t => mix(0.0035, a, smooth(0.22, 0.6, t)) * (1 - 0.6 * smooth(0.62, 1, t));
    const B = (az, tip, w, o) => {
      o = o || {};
      const side = az < pz ? -1 : 1,
        k = Math.min(1, Math.abs(az - pz) / 60),
        L = o.lift || 0;
      CK.hairLock(G, {
        pts: [
          V.lerp(shell(pz, 66, 0.016), shell(pz + side * 46, 80, 0.018), k),
          shell(mix(pz, az, 0.6), 55, 0.034 + L),
          shell(mix(pz, az, 0.93), 31, 0.034 + L),
          ...tip
        ],
        width: shape(w, o.sharp),
        thick: full(o.th || 0.0095),
        line: 0.8,
        col: t => CK.mixc(tone(mix(1.6, 1.47, t)), PAL.tip, smooth(0.62, 1.05, t) * 0.55),
        w: wB,
        id: id++,
        nt: 24,
        roll: o.roll || 0
      });
    };
    B(
      36,
      [
        [0.062, 1.552, 0.11],
        [0.086, 1.526, 0.096],
        [0.104, 1.487, 0.074]
      ],
      0.0205,
      { roll: 0.25 }
    );
    B(
      56,
      [
        [0.086, 1.537, 0.085],
        [0.103, 1.492, 0.062],
        [0.108, 1.44, 0.06]
      ],
      0.017,
      { roll: 0.2 }
    );
    B(
      10,
      [
        [0.018, 1.552, 0.118],
        [0.006, 1.523, 0.121],
        [-0.014, 1.498, 0.118]
      ],
      0.0165,
      { sharp: 1.5, roll: -0.1 }
    );
    B(
      -8,
      [
        [-0.018, 1.547, 0.118],
        [-0.042, 1.516, 0.113],
        [-0.07, 1.492, 0.098]
      ],
      0.0215,
      { roll: -0.2 }
    );
    B(
      -30,
      [
        [-0.054, 1.542, 0.106],
        [-0.08, 1.507, 0.09],
        [-0.101, 1.474, 0.068]
      ],
      0.02,
      { roll: -0.2 }
    );
    B(
      -52,
      [
        [-0.082, 1.532, 0.085],
        [-0.102, 1.488, 0.063],
        [-0.107, 1.436, 0.06]
      ],
      0.017,
      { roll: -0.2 }
    );
    B(
      22,
      [
        [0.04, 1.56, 0.112],
        [0.05, 1.543, 0.11],
        [0.06, 1.522, 0.104]
      ],
      0.023,
      { lift: -0.008, th: 0.006 }
    );
    B(
      -44,
      [
        [-0.072, 1.55, 0.088],
        [-0.082, 1.526, 0.08],
        [-0.092, 1.5, 0.07]
      ],
      0.023,
      { lift: -0.008, th: 0.006 }
    );
    B(
      24,
      [
        [0.04, 1.552, 0.117],
        [0.048, 1.528, 0.117],
        [0.044, 1.5, 0.114]
      ],
      0.0065,
      { lift: 0.004, sharp: 1.3 }
    );
    B(
      -20,
      [
        [-0.038, 1.546, 0.114],
        [-0.05, 1.518, 0.11],
        [-0.064, 1.482, 0.104]
      ],
      0.0062,
      { lift: 0.005, sharp: 1.3 }
    );
  }
  // ── 높이 묶은 머리 ──
  function ponyHair(rig, P) {
    let G = rig.geo();
    const line = curve([
      [0, 36],
      [30, 32],
      [52, 14],
      [64, -4],
      [76, -12],
      [92, -12],
      [110, -34],
      [180, -46]
    ]);
    CK.cap(G, line, y => tone(y), 0.006);
    const g = [0, 1.612, -0.118],
      gd = V.norm([(g[0] - CK.SKULL.c[0]) / CK.SKULL.r[0], (g[1] - CK.SKULL.c[1]) / CK.SKULL.r[1], (g[2] - CK.SKULL.c[2]) / CK.SKULL.r[2]]),
      dirp = (d, k) => {
        const C = CK.SKULL;
        return [C.c[0] + d[0] * (C.r[0] + k), C.c[1] + d[1] * (C.r[1] + k), C.c[2] + d[2] * (C.r[2] + k)];
      };
    const comb = (u, t) => {
      const az = mix(-178, 178, u),
        a = Math.abs(az),
        e = line(a) + (a < 50 ? 14 : 0),
        d0 = [Math.cos(e * RAD) * Math.sin(az * RAD), Math.sin(e * RAD), Math.cos(e * RAD) * Math.cos(az * RAD)],
        d = CK.slerpDir(d0, gd, t * 0.97);
      return dirp(d, 0.01 + 0.016 * Math.sin(PI * Math.min(1, t * 1.15)) + 0.012 * smooth(0.7, 1, t));
    };
    CK.curtain(G, {
      n: 40,
      seg: 4,
      nt: 22,
      vary: 0.9,
      seed: 4,
      flip: true,
      at: comb,
      out: (u, t, p) => CK.outOf(p),
      bulge: 0.0042,
      thick: 0.004,
      col: t => tone(mix(1.44, 1.62, t)),
      w: HEAD,
      id: 10
    });
    // 꼬리
    const T = ['tail0', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5'],
      w = CK.joined(T, [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1], 'Head'),
      r = CK.rand(21);
    let id = 60;
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * PI * 2 + r() * 0.3,
        ring = i % 2 ? 1 : 0.55,
        l = mix(0.8, 1, r()),
        sp = curve([
          [0, 0.012],
          [0.16, 0.03],
          [0.45, 0.052],
          [0.8, 0.046],
          [1, 0.026]
        ]);
      CK.lock(G, {
        pts: TAIL.map((q, k) => {
          const t = k / 6,
            s = sp(t) * ring,
            wv = 0.014 * smooth(0.3, 1, t) * Math.sin(t * 7 + 1.0);
          return [
            q[0] + Math.cos(a) * s * 1.1 + wv,
            mix(TAIL[0][1], q[1], k ? l : 1) + (k < 2 ? Math.sin(a) * s * 0.7 : 0),
            q[2] + Math.sin(a) * s * (k < 2 ? 0.3 : 0.75)
          ];
        }),
        up: (t, p) => V.norm([Math.cos(a), 0.15, Math.sin(a) - 0.25]),
        width: t => 0.0195 * mix(0.55, 1, smooth(0, 0.3, t)) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.45) / 0.55, 1.8)), 0.9),
        thick: t => 0.01 * (1 - 0.6 * t),
        col: t => CK.mixc(tone(mix(1.62, 1.42, t)), PAL.tip, smooth(0.45, 1, t) * 0.9),
        w,
        id: id++,
        nt: 40,
        line: 0.85
      });
    }
    P.hair(G.build(), HAIRMAT);
    G = rig.geo();
    sweep(G, 100);
    for (const s of [1, -1]) {
      const S = s > 0 ? 'sideL' : 'sideR',
        J = [S + 0, S + 1, S + 2],
        shp = (w, k) => t => w * (t < 0.42 ? mix(0.4, 1, smooth(0, 0.42, t)) : Math.pow(Math.max(0, 1 - Math.pow((t - 0.42) / 0.58, k)), 0.95)),
        c = t => CK.mixc(tone(mix(1.6, 1.43, t)), PAL.tip, smooth(0.55, 1.05, t) * 0.8),
        near = (t, q) => V.norm(V.lerp(CK.outOf(q), [s * 0.7, 0.05, 0.7], smooth(0.3, 0.8, t)));
      CK.lock(G, {
        pts: [
          shell(s * 46, 64, 0.02),
          shell(s * 62, 38, 0.036),
          [s * 0.108, 1.505, 0.062],
          [s * 0.112, 1.455, 0.066],
          [s * 0.104, 1.405, 0.078],
          [s * 0.1, 1.35, 0.092],
          [s * 0.108, 1.3, 0.108]
        ],
        up: near,
        width: shp(0.0165, 1.5),
        thick: t => 0.01 * (1 - 0.5 * t),
        col: c,
        w: CK.joined(J, [0.5, 0.67, 0.85], 'Head'),
        id: 120 + s,
        nt: 36,
        line: 0.85
      });
      CK.lock(G, {
        pts: [shell(s * 60, 58, 0.022), shell(s * 74, 34, 0.034), [s * 0.118, 1.495, 0.04], [s * 0.118, 1.445, 0.044], [s * 0.106, 1.395, 0.054]],
        up: near,
        width: shp(0.011, 1.4),
        thick: t => 0.008 * (1 - 0.5 * t),
        col: c,
        w: CK.joined(J, [0.6, 0.8, 1], 'Head'),
        id: 124 + s,
        nt: 28,
        line: 0.8
      });
    }
    ahoge(G);
    const bg = G.build();
    P.hair(bg, HAIRMAT);
    P.bangs(bg);
    G = rig.geo();
    CK.bow(G, { at: [0, 1.64, -0.14], up: [0, 0.55, -0.8], right: [-1, 0, 0], size: 0.078, col: PAL.persimmon, dark: PAL.persimmonD, w: HEAD() });
    for (const s of [-1, 1])
      CK.strip(G, {
        pts: [
          [0, 1.635, -0.155],
          [s * 0.038, 1.595, -0.185],
          [s * 0.066, 1.53, -0.2],
          [s * 0.074, 1.46, -0.212]
        ],
        up: () => [0, 0.2, -1],
        width: t => mix(0.01, 0.02, t),
        col: PAL.persimmon,
        w: t => (t < 0.5 ? HEAD() : [['tail0', 1]])
      });
    P.wearGeo(G.build(), { shade: [0.8, 0.62, 0.74], line: '#6b2a3a', side: THREE.DoubleSide, rim: 0.3 });
  }
  function pinOn(rig, P, st) {
    const G = rig.geo(),
      pin = st.hair === 'pony' ? shell(60, 38, 0.05) : shell(56, 34, 0.048),
      pu = CK.outOf(pin),
      pr = V.norm(V.cross([0, 1, 0], pu)),
      pv = V.cross(pu, pr);
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3 + 0.2,
        dir = V.add(V.mul(pr, Math.cos(a)), V.mul(pv, Math.sin(a)));
      CK.strip(G, {
        pts: [pin, V.add(pin, V.mul(dir, 0.014)), V.add(pin, V.mul(dir, 0.026))],
        up: () => pu,
        width: t => 0.0046 * (1 - 0.75 * t),
        thick: 0.003,
        col: '#bfe6ff',
        w: HEAD(),
        nt: 4,
        line: 0.7
      });
      for (const e of [-1, 1]) {
        const d2 = V.add(V.mul(dir, 0.8), V.mul(V.cross(pu, dir), e * 0.6)),
          b = V.add(pin, V.mul(dir, 0.013));
        CK.strip(G, { pts: [b, V.add(b, V.mul(d2, 0.009))], up: () => pu, width: 0.0022, thick: 0.002, col: '#dff4ff', w: HEAD(), nt: 2, line: 0.5 });
      }
    }
    CK.ball(G, V.add(pin, V.mul(pu, 0.002)), 0.0068, { col: PAL.persimmon, w: HEAD(), a: [0.7, 0, 0] });
    if (st.hair !== 'pony') {
      const b = V.add(pin, V.add(V.mul(pv, -0.016), V.mul(pu, 0.001)));
      for (const e of [-1, 1])
        CK.strip(G, {
          pts: [b, V.add(b, [e * 0.006 + 0.004, -0.03, 0.003]), V.add(b, [e * 0.012 + 0.006, -0.066, 0.002])],
          up: () => pu,
          width: t => mix(0.004, 0.0085, t),
          thick: 0.002,
          col: e > 0 ? PAL.persimmon : PAL.persimmonD,
          w: HEAD(),
          nt: 8,
          line: 0.7
        });
    }
    P.wearGeo(G.build(), { shade: [0.78, 0.66, 0.78], line: '#6b2a3a', side: THREE.DoubleSide, rim: 0.3 });
  }

  // ── 옷 ──
  const TH = th => {
    const a = Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
    return a;
  };
  const LOOK = {
    // 어깨를 드러낸 저고리 + 발목까지 붙다가 옆이 트인 치마
    A: {
      top: th => {
        const a = TH(th);
        return (
          mix(1.262, 1.247, smooth(0, 0.5, a)) -
          0.018 * Math.exp((-a * a) / 0.03) +
          0.012 * smooth(0.3, 1.0, a) * smooth(1.6, 1.1, a) +
          0.01 * smooth(1.9, 2.9, a)
        );
      },
      skirt: {
        y0: 1.075,
        y1: 0.135,
        ease: 0.0065,
        slitAt: 0.98,
        slit: y => {
          const t = smooth(0.72, 0.14, y);
          return 0.02 * smooth(0.735, 0.71, y) + 0.56 * Math.pow(t, 0.8);
        },
        flow: y => 0.03 * smooth(0.95, 0.7, y) + 1.15 * Math.pow(smooth(0.66, 0.06, y), 1.3),
        pleats: 9,
        deep: 0.13
      },
      apron: [0.71, 0.84, 0.98],
      sock: 0.19
    },
    B: {
      top: th => {
        const a = TH(th);
        return (
          mix(1.262, 1.247, smooth(0, 0.5, a)) -
          0.018 * Math.exp((-a * a) / 0.03) +
          0.012 * smooth(0.3, 1.0, a) * smooth(1.6, 1.1, a) +
          0.01 * smooth(1.9, 2.9, a)
        );
      },
      short: {
        y0: 1.075,
        y1: 0.64,
        pleats: 13,
        deep: 0.015,
        profile: [
          [0, 0.088],
          [0.05, 0.097],
          [0.14, 0.126],
          [0.3, 0.16],
          [0.5, 0.174],
          [0.75, 0.188],
          [1, 0.208]
        ]
      },
      apron: [0, 0.82, 0],
      sock: 0.6
    },
    C: {
      halter: true,
      skirt: {
        y0: 1.075,
        y1: 0.33,
        ease: 0.0065,
        slitAt: 0.8,
        slit: y => {
          const t = smooth(0.735, 0.33, y);
          return 0.02 * smooth(0.75, 0.72, y) + 0.66 * Math.pow(t, 0.7);
        },
        hem: th => 0.3 + 0.05 * Math.pow(Math.max(0, Math.cos((th - PI) / 2)), 0) + 0.085 * Math.pow(Math.abs(Math.cos(th / 2)), 14),
        flow: y => 0.02 * smooth(0.95, 0.7, y) + 0.42 * smooth(0.6, 0.3, y),
        pleats: 11,
        deep: 0.3
      },
      apron: [0.73, 0.84, 0.96],
      sock: 0.19
    }
  };
  function clothes(rig, P, st) {
    const K = LOOK[st.wear],
      wB = p => CK.bodyW(p[1]),
      mat = { shade: [0.74, 0.79, 0.96], line: PAL.inkC, side: THREE.DoubleSide, edge: 0.05, rim: 0.25 },
      navy = { shade: [0.7, 0.74, 0.94], line: PAL.inkN, side: THREE.DoubleSide, rim: 0.2 },
      warm = { shade: [0.8, 0.62, 0.74], line: PAL.inkW, side: THREE.DoubleSide, rim: 0.3 };
    // 몸판
    let G = rig.geo();
    const armY = x => 1.262 + 0 * x,
      // 등 쪽 옷 끝: 겨드랑이에서 등 가운데로 부드럽게 올라갑니다
      backTop = th => {
        const a = Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
        return mix(1.237, 1.292, smooth(1.85, 2.75, a));
      },
      top = K.halter
        ? th => {
            const a = Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
            return a > 1.8 ? backTop(th) : mix(1.345, 1.237, smooth(1.5, 1.8, a));
          }
        : K.top,
      keep = K.halter
        ? p => {
            const ax = Math.abs(p[0]),
              y = p[1];
            if (y < 1.235) return true;
            if (p[2] < -0.012) return true;
            const edge = halterEdge(y);
            if (ax > edge) return false;
            if (p[2] > 0 && y > 1.262 && ax < (y - 1.262) * 0.86) return false;
            return true;
          }
        : null;
    CK.bodice(G, {
      y0: 1.04,
      top,
      ease: 0.0042,
      flare: 0.008,
      nt: K.halter ? 44 : 26,
      keep,
      col: p => CK.mixc(PAL.cloth, PAL.clothD, smooth(1.17, 1.05, p[1]))
    });
    P.wearGeo(G.build(), Object.assign({ map: CK.tex(bodyMap(), { wrapS: THREE.RepeatWrapping }) }, mat));
    // 깃: 목선을 따라 돌고 앞에서 엇갈려 옆구리로
    G = rig.geo();
    const T = K.top || (th => 1.262),
      onE = (th, dy, k) => fit(T(th) + dy, th, k),
      dg = (x, y, k) => CK.onFit(x, y, k),
      band = (c, wd, dy, k) => {
        // 뒤에서 왼쪽 앞(+x)으로 와서 오른쪽 아래로 내려가는 겉자락
        const P1 = [];
        for (let i = 0; i <= 14; i++) P1.push(onE(mix(PI, 0.6, i / 14), dy, k));
        P1.push(dg(0.03, 1.243 + dy, k), dg(0.004, 1.222 + dy, k), dg(-0.022, 1.196 + dy, k), dg(-0.046, 1.166 + dy, k));
        CK.strip(G, {
          pts: P1,
          nt: 76,
          up: (t, p) => V.norm([p[0], 0.05, p[2] - 0.03]),
          width: wd,
          thick: 0.0035,
          col: c,
          w: (t, p) => wB(p),
          line: 0.7
        });
        const P2 = [];
        for (let i = 0; i <= 14; i++) P2.push(onE(mix(-PI, -0.42, i / 14), dy, k - 0.0025));
        P2.push(dg(-0.012, 1.244 + dy, k - 0.0025), dg(0.012, 1.226 + dy, k - 0.003));
        CK.strip(G, {
          pts: P2,
          nt: 70,
          up: (t, p) => V.norm([p[0], 0.05, p[2] - 0.03]),
          width: wd,
          thick: 0.0035,
          col: c,
          w: (t, p) => wB(p),
          line: 0.7
        });
      };
    if (!K.halter) {
      band(PAL.cuff, 0.0105, -0.004, 0.0075);
      band('#ffffff', 0.0036, 0.0085, 0.0085);
    } else {
      const col = (s, c, wd, k, dy) => {
        const Q = [
          [0, 1.352 + dy, -0.066],
          [s * 0.04, 1.352 + dy, -0.044],
          [s * 0.058, 1.346 + dy, -0.006],
          [s * 0.052, 1.328 + dy, 0.04 + k * 0.4],
          CK.onFit(s * 0.036, 1.3 + dy, k),
          CK.onFit(s * 0.016, 1.272 + dy, k),
          CK.onFit(-s * 0.008, 1.244 + dy, k)
        ];
        if (s > 0) Q.push(CK.onFit(-0.028, 1.21 + dy, k), CK.onFit(-0.047, 1.17 + dy, k));
        CK.strip(G, {
          pts: Q,
          nt: 50,
          up: (t, p) => (t < 0.35 ? V.norm([p[0] * 6, 0.8, p[2] * 5]) : V.norm([p[0] * 1.2, 0.25, p[2] + 0.02])),
          width: wd,
          thick: 0.004,
          col: c,
          w: (t, p) => wB(p)
        });
      };
      CK.strip(G, {
        pts: Array.from({ length: 25 }, (_, i) => {
          const th = mix(1.88, 2 * PI - 1.88, i / 24);
          return fit(backTop(th) - 0.001, th, 0.0055);
        }),
        nt: 70,
        up: (t, p) => V.norm([p[0], 0.1, p[2]]),
        width: 0.0055,
        thick: 0.003,
        col: PAL.cuff,
        w: (t, p) => wB(p),
        line: 0.6
      });
      col(-1, PAL.cuff, 0.0125, 0.006, 0);
      col(-1, '#ffffff', 0.0046, 0.01, 0.01);
      col(1, PAL.cuff, 0.0125, 0.01, 0);
      col(1, '#ffffff', 0.0046, 0.013, 0.01);
      for (const s of [1, -1])
        for (const bk of [0, 1]) {
          const Q = [];
          for (let i = 0; i <= 10; i++) {
            const y = mix(1.238, 1.338, i / 10),
              ax = mix(0.108, 0.052, Math.pow(smooth(1.225, 1.35, y), 0.8));
            if (!bk) Q.push(CK.onFit(s * ax, y, 0.006));
          }
          if (!bk) {
            const q0 = Q[0],
              z0 = fit(1.238, 0, 0)[2] + fit(1.238, PI, 0)[2],
              a0 = Math.atan2(Math.abs(q0[0]), q0[2] - z0 / 2);
            for (let i = 1; i <= 6; i++) Q.unshift(fit(1.238 + 0.004 * Math.sin(i), s * mix(a0, 1.9, i / 6), 0.0055));
          }
          if (Q.length)
            CK.strip(G, {
              pts: Q,
              nt: 40,
              up: (t, p) => V.norm([p[0], 0.1, p[2]]),
              width: 0.0055,
              thick: 0.003,
              col: PAL.cuff,
              w: (t, p) => wB(p),
              line: 0.6
            });
        }
    }
    P.wearGeo(G.build(), navy);
    // 목에 두른 가는 띠와 눈꽃 구슬
    if (!K.halter) {
      G = rig.geo();
      CK.loft;
      G.loft(3, 28, (t, th) => {
        const y = mix(1.366, 1.377, t),
          b = Math.sin(t * PI) * 0.0008;
        return {
          p: [Math.sin(th) * (0.0425 + b), y + 0.007 * -Math.cos(th), -0.014 + Math.cos(th) * (0.0435 + b)],
          col: PAL.cuff,
          w: [['Neck', 1]],
          a: [0.6, 0, 0]
        };
      });
      CK.ball(G, [0, 1.355, 0.034], [0.0058, 0.0074, 0.005], { col: PAL.bead, w: [['Neck', 1]], a: [0.6, 0, 0] });
      P.wearGeo(G.build(), navy);
    }
    // 팔에 따로 끼우는 소매
    G = rig.geo();
    const x0 = 0.178;
    for (const s of [1, -1])
      CK.sleeve(G, s, {
        x0,
        r: curve([
          [0, 0.0435],
          [0.05, 0.044],
          [0.12, 0.0425],
          [0.5, 0.043],
          [1, 0.044]
        ]),
        drop: curve([
          [0, 0.044],
          [0.08, 0.045],
          [0.35, 0.052],
          [0.62, 0.09],
          [0.85, 0.106],
          [1, 0.088]
        ]),
        flat: 0.92,
        col: t => (t > 0.885 ? CK.hex(PAL.cuff) : CK.mixc(PAL.cloth, PAL.sleeveD, smooth(0.35, 0.87, t))),
        lining: PAL.lining
      });
    P.wearGeo(G.build(), Object.assign({ map: CK.tex(sleeveMap(), { wrapS: THREE.RepeatWrapping }) }, mat));
    G = rig.geo();
    for (const s of [1, -1]) {
      const S = s > 0 ? 'L' : 'R',
        w = [[S + '_UpperArm', 1]];
      G.loft(
        3,
        26,
        (t, th) => {
          const x = x0 + mix(-0.005, 0.01, t),
            r = 0.0455 + 0.0012 * Math.sin(t * PI);
          return { p: [s * x, 1.303 + Math.cos(th) * r, 0.003 + Math.sin(th) * r * 0.95], col: PAL.cuff, w, a: [0.7, 0, 0] };
        },
        { flip: s < 0 }
      );
    }
    P.wearGeo(G.build(), Object.assign({}, warm, { shade: [0.76, 0.68, 0.82], line: '#3a2a4a' }));
    // 고름
    G = rig.geo();
    const gw = CK.joined(['gor0', 'gor1', 'gor2', 'gor3', 'gor4'], [0, 0.25, 0.5, 0.75, 1], 'Chest'),
      kn = CK.onFit(-0.048, 1.158, 0.014);
    CK.strip(G, {
      pts: GO.map(p => [p[0], p[1], p[2] + 0.01]),
      up: () => [0, 0, 1],
      width: t => mix(0.007, 0.0125, smooth(0, 0.5, t)),
      col: PAL.persimmon,
      w: gw,
      nt: 26
    });
    CK.strip(G, {
      pts: GO.slice(0, 4).map((p, i) => [p[0] + 0.01 + i * 0.006, p[1] - 0.004 * i, p[2] + 0.006]),
      up: () => [0, 0, 1],
      width: t => mix(0.007, 0.0115, smooth(0, 0.5, t)),
      col: PAL.persimmonD,
      w: t => gw(t * 0.75),
      nt: 20
    });
    CK.bow(G, {
      at: kn,
      up: [-0.25, 0.1, 1],
      right: [0.95, 0.28, 0.2],
      size: 0.036,
      loops: [1],
      col: PAL.persimmon,
      dark: PAL.persimmonD,
      w: [['Chest', 1]]
    });
    P.wearGeo(G.build(), warm);
    // 치마
    const skc = t => (t < 0.55 ? CK.mixc(PAL.skirt0, PAL.skirt1, t / 0.55) : CK.mixc(PAL.skirt1, PAL.skirt2, smooth(0.55, 1, t))),
      skm = {
        map: CK.tex(skirtMap(K.skirt ? (K.skirt.y1 < 0.2 ? 0.46 : 0.6) : 1), { wrapS: THREE.RepeatWrapping }),
        shade: [0.68, 0.7, 0.9],
        line: PAL.inkN,
        side: THREE.DoubleSide,
        edge: 0.02,
        rim: 0.22
      },
      apm = { map: CK.tex(apronMap()), shade: [0.84, 0.74, 0.8], line: '#7a4a48', side: THREE.DoubleSide, edge: 0.02, rim: 0.2 },
      frm = { shade: [0.84, 0.76, 0.84], line: '#8a5a58', side: THREE.DoubleSide, edge: 0.1, rim: 0.2 };
    if (K.skirt) {
      const sk = Object.assign({ col: skc, lining: PAL.skirtIn }, K.skirt);
      G = rig.geo();
      CK.slimSkirt(G, sk);
      P.wearGeo(G.build(), skm);
      G = rig.geo();
      CK.slimEdge(G, sk, { y: 0.725, width: 0.014, col: PAL.edge });
      P.wearGeo(G.build(), Object.assign({}, mat, { rim: 0.1 }));
      const f = CK.slim(sk),
        [yb, h0, h1] = K.apron,
        half = u => mix(h0 * 0.8, h1, smooth(0, 0.6, u)),
        ap = { f, y0: 1.078, y1: yb, half, off: 0.008, round: 0.05, col: PAL.apron, w: p => CK.legW(p) };
      if (st.apron !== false) {
        G = rig.geo();
        CK.drape(G, ap);
        P.wearGeo(G.build(), apm);
      }
      G = rig.geo();
      if (st.apron !== false) CK.frill(G, {
        len: 0.034,
        col: CK.mixc('#ffffff', PAL.apron, 0.35),
        w: p => CK.legW(p),
        n: 110,
        at: q => {
          const y = yb + 0.05 * Math.pow(Math.abs(q), 3) + 0.004,
            p = f(y, q * half(1), 0.01);
          return { p, out: V.norm([p[0], 0, p[2]]), down: [0, -1, 0] };
        }
      });
      if (st.apron !== false) P.wearGeo(G.build(), frm);
    } else {
      const sk = Object.assign(
          { col: t => (t < 0.5 ? CK.mixc(PAL.skirt0, PAL.skirt1, t / 0.5) : CK.mixc(PAL.skirt1, PAL.skirt2, smooth(0.5, 1, t))), lining: PAL.skirtIn },
          K.short
        ),
        w0 = rig.warp([0, sk.y0, 0])[1],
        w1 = rig.warp([0, sk.y1, 0])[1];
      P.cloth.sk0.value.set(w0, w1, 0, 0);
      skm.cloth = apm.cloth = frm.cloth = P.cloth;
      G = rig.geo();
      G.loft(
        14,
        64,
        (t, th) => {
          const y = mix(0.98, 0.7, t),
            p = fit(y, th, 0.0035);
          return { p, col: PAL.skirtIn, w: CK.legW(p), a: [0, -0.2, 0] };
        },
        { flip: true }
      );
      P.wearGeo(G.build(), navy); // 속바지
      G = rig.geo();
      CK.skirt(G, sk);
      P.wearGeo(G.build(), skm);
      G = rig.geo();
      if (st.apron !== false) CK.panel(G, { skirt: sk, t0: 0, t1: K.apron[1], half: u => mix(0.55, 0.66, smooth(0, 0.5, u)), off: 0.008, round: 0.05, col: PAL.apron });
      if (st.apron !== false) P.wearGeo(G.build(), apm);
      const R = CK.skirtR(Object.assign({}, sk, { deep: 0.009 }));
      G = rig.geo();
      if (st.apron !== false) CK.frill(G, {
        len: 0.032,
        col: CK.mixc('#ffffff', PAL.apron, 0.35),
        w: () => [['Hips', 1]],
        n: 110,
        at: q => {
          const t = K.apron[1] - 0.05 * Math.pow(Math.abs(q), 3) - 0.005,
            th = q * 0.665,
            p = R(t, th, 0.013);
          return { p, out: V.norm([p[0], 0, p[2]]), down: V.norm([p[0] * 0.8, -1, p[2] * 0.8]) };
        }
      });
      if (st.apron !== false) P.wearGeo(G.build(), frm);
      // 긴 버선 끝동
      G = rig.geo();
      for (const s of [1, -1]) {
        const S = s > 0 ? 'L' : 'R';
        G.loft(3, 28, (t, th) => {
          const y = mix(K.sock - 0.012, K.sock + 0.008, t),
            r = 0.053 + 0.001 * Math.sin(t * PI);
          return {
            p: [s * 0.0605 + Math.sin(th) * r * 0.96, y, 0.0 + Math.cos(th) * r * 1.06],
            col: PAL.cuff,
            w: [[S + '_UpperLeg', 1]],
            a: [0.7, 0, 0]
          };
        });
      }
      P.wearGeo(G.build(), navy);
    }
    // 버선: 코끝에 감색 방울
    G = rig.geo();
    CK.sock(G, { col: PAL.sock, tip: 0.016, top: K.sock > 0.3 ? 0.175 : 0.205, trim: K.sock > 0.3 ? null : PAL.cuff });
    P.wearGeo(G.build(), mat);
    G = rig.geo();
    for (const s of [1, -1])
      CK.ball(G, [s * 0.0445, 0.076, 0.143], 0.0085, {
        col: PAL.persimmon,
        w: [[(s > 0 ? 'L' : 'R') + '_ToeBase', 1]],
        a: [0.6, 0, 0],
        nt: 8,
        ns: 12
      });
    P.wearGeo(G.build(), warm);
    // 허리띠와 앞치마 끈
    G = rig.geo();
    G.loft(4, 56, (t, th) => {
      const y = mix(1.058, 1.092, t),
        p = fit(y, th, 0.011 + (t > 0.1 && t < 0.9 ? 0.002 : -0.002));
      return { p, col: PAL.persimmon, w: CK.bodyW(y), a: [0.8, 0, 0], uv: [th / 6.28, t] };
    });
    const zb = fit(1.075, PI, 0.016)[2];
    CK.bow(G, { at: [0, 1.076, zb], up: [0, 0, -1], right: [-1, 0, 0], size: st.apron === false ? 0.085 : 0.07, col: st.apron === false ? PAL.persimmon : PAL.apron, dark: st.apron === false ? PAL.persimmonD : '#ead3b4', w: [['Spine', 1]] });
    const bb = y => (K.skirt ? CK.slim(K.skirt)(y, PI, 0.014)[2] : CK.skirtR(K.short)((K.short.y0 - y) / (K.short.y0 - K.short.y1), PI, 0.02)[2]);
    for (const s of [-1, 1])
      CK.strip(G, {
        pts: [
          [0, 1.074, zb - 0.004],
          [s * 0.028, 1.0, Math.min(zb, bb(1.0)) - 0.004],
          [s * 0.042, 0.91, bb(0.91) - 0.004],
          [s * 0.048, 0.82, bb(0.82) - 0.004]
        ],
        up: () => [0, 0.3, -1],
        width: 0.013,
        col: st.apron === false ? PAL.persimmon : PAL.apron,
        w: [['Hips', 1]]
      });
    P.wearGeo(G.build(), Object.assign({}, warm, { shade: [0.84, 0.72, 0.78], rim: 0.2 }));
  }
  // 머리, 옷 모양, 빛깔을 묶은 한 벌. 빛깔은 적힌 것만 바뀝니다
  const STYLE = {
    hime: { hair: 'hime', wear: 'A' },
    pony: { hair: 'pony', wear: 'B' },
    wave: { hair: 'wave', wear: 'C' },
    sakura: {
      hair: 'wave',
      wear: 'A',
      apron: false,
      pal: {
        cloth: '#fff3f6',
        clothD: '#fbd5df',
        sleeveD: '#f9c6d4',
        lining: '#e58aa6',
        cuff: '#c04f76',
        persimmon: '#7fae6b',
        persimmonD: '#5a8a50',
        skirt0: '#c9517c',
        skirt1: '#ec8fae',
        skirt2: '#ffd7e2',
        skirtIn: '#a23d63',
        edge: '#fff3f6',
        bead: '#ffc4d4',
        sock: '#fff8fa',
        fold: '222,120,152',
        pleat: '140,36,82',
        motif: '255,248,250',
        trim: '255,226,234',
        shape: 'petal',
        inkC: '#a04a6a',
        inkN: '#6e1f42',
        inkW: '#35522e'
      }
    },
    cafe: {
      hair: 'pony',
      wear: 'B',
      pal: {
        cloth: '#ffffff',
        clothD: '#e7e3f0',
        sleeveD: '#dcd6ea',
        lining: '#8d86a4',
        cuff: '#2c2634',
        persimmon: '#c93a56',
        persimmonD: '#962843',
        skirt0: '#1f1b28',
        skirt1: '#332c3e',
        skirt2: '#574c66',
        skirtIn: '#16131d',
        edge: '#ffffff',
        bead: '#ff9db0',
        apron: '#ffffff',
        patch: '#ffe4e9',
        sock: '#ffffff',
        fold: '134,124,168',
        pleat: '10,8,18',
        motif: '255,232,238',
        trim: '255,214,224',
        shape: 'heart',
        inkC: '#4a4460',
        inkN: '#120f1a',
        inkW: '#5a1226'
      }
    },
    moon: {
      hair: 'hime',
      wear: 'C',
      apron: false,
      pal: {
        cloth: '#343a72',
        clothD: '#232752',
        sleeveD: '#4f4f9c',
        lining: '#8d7fd0',
        cuff: '#e6c272',
        persimmon: '#e6c272',
        persimmonD: '#b48b45',
        skirt0: '#15173a',
        skirt1: '#2c2f68',
        skirt2: '#6d62b4',
        skirtIn: '#0f102a',
        edge: '#e6c272',
        bead: '#ffe7a8',
        sock: '#e9e6fb',
        fold: '14,16,52',
        pleat: '6,7,30',
        motif: '255,226,150',
        trim: '120,84,30',
        shape: 'star',
        inkC: '#14163a',
        inkN: '#0b0c22',
        inkW: '#5e4218'
      }
    },
    snow: {
      hair: 'wave',
      wear: 'B',
      apron: false,
      pal: {
        cloth: '#fffdfb',
        clothD: '#f3dcdc',
        sleeveD: '#f4d2d4',
        lining: '#d8848e',
        cuff: '#b92a42',
        persimmon: '#2f8060',
        persimmonD: '#1f5c45',
        skirt0: '#8e1b32',
        skirt1: '#c5304a',
        skirt2: '#ee7480',
        skirtIn: '#6a1226',
        edge: '#ffffff',
        sock: '#ffffff',
        fold: '206,120,132',
        pleat: '80,8,26',
        trim: '255,232,232',
        inkC: '#8a3a4a',
        inkN: '#4e0d1e',
        inkW: '#123a2b'
      }
    }
  };
  // 옷 주름: 끝이 뾰족한 붓자국
  function fold(g, x0, y0, x1, y1, w, bend, a) {
    const dx = x1 - x0,
      dy = y1 - y0,
      l = Math.hypot(dx, dy) || 1,
      nx = -dy / l,
      ny = dx / l,
      mx = (x0 + x1) / 2 + nx * bend,
      my = (y0 + y1) / 2 + ny * bend;
    g.fillStyle = `rgba(${PAL.fold},${a * 0.8})`;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1);
    g.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
    g.fill();
  }
  function sleeveMap() {
    const c = CK.canvas(1024, 1024),
      g = c.getContext('2d'),
      r = CK.rand(5);
    for (let k = -1; k <= 1; k++) {
      const o = k * 1024;
      for (let i = 0; i < 15; i++) {
        const u = r() * 1024,
          v = 330 + r() * 150;
        fold(g, o + u, v - 60 - r() * 110, o + u + (r() - 0.5) * 190, v + 70 + r() * 130, 9 + r() * 9, (r() - 0.5) * 60, 0.34);
      }
      for (let i = 0; i < 10; i++) {
        const u = i * 102 + r() * 60;
        fold(g, o + u, 590 + r() * 90, o + u + (r() - 0.5) * 90, 890, 10 + r() * 10, (r() - 0.5) * 50, 0.3);
      }
      for (let i = 0; i < 7; i++) {
        const u = i * 146 + r() * 90;
        fold(g, o + u, 10, o + u + (r() - 0.5) * 70, 160 + r() * 90, 10, (r() - 0.5) * 40, 0.26);
      }
    }
    g.strokeStyle = g.fillStyle = `rgba(${PAL.trim || '214,232,255'},.9)`;
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      g.save();
      g.translate(i * 171 + 85, 958);
      g.scale(1.55, 1);
      flake(g, 0, 0, 25, i);
      g.restore();
    }
    g.fillStyle = `rgba(${PAL.trim || '214,232,255'},.95)`;
    g.fillRect(0, 900, 1024, 5);
    return c;
  }
  function bodyMap() {
    const c = CK.canvas(1024, 1024),
      g = c.getContext('2d'),
      r = CK.rand(9); // 가로 0과 1024가 앞 가운데, 세로는 아래에서 위
    for (const o of [0, 1024]) {
      for (let i = 0; i < 9; i++) {
        const s = (i - 4) * 46 + (r() - 0.5) * 18;
        fold(g, o + s * 1.15, 90, o + s * 0.75 + (r() - 0.5) * 24, 270 + r() * 110, 8 + r() * 5, (r() - 0.5) * 26, 0.36);
      }
      for (const s of [-1, 1]) {
        fold(g, o + s * 235, 690, o + s * 95, 560, 13, s * 22, 0.34);
        fold(g, o + s * 235, 640, o + s * 120, 470, 12, s * 26, 0.3);
        fold(g, o + s * 225, 740, o + s * 120, 690, 10, s * 12, 0.26);
      }
    }
    for (let i = 0; i < 9; i++) {
      const u = 512 + (i - 4) * 52;
      fold(g, u, 90, u + (r() - 0.5) * 40, 300 + r() * 160, 10, (r() - 0.5) * 26, 0.3);
    }
    return c;
  }
  // 치마와 소맷부리에 놓는 무늬. 정해 두지 않으면 눈꽃
  const SHAPE = {
    petal: (g, r) => {
      for (let k = 0; k < 5; k++) {
        g.rotate(PI * 0.4);
        g.beginPath();
        g.moveTo(0, -r * 0.1);
        g.bezierCurveTo(-r * 0.62, -r * 0.5, -r * 0.34, -r * 1.02, -r * 0.08, -r * 0.98);
        g.lineTo(0, -r * 0.84);
        g.lineTo(r * 0.08, -r * 0.98);
        g.bezierCurveTo(r * 0.34, -r * 1.02, r * 0.62, -r * 0.5, 0, -r * 0.1);
        g.fill();
      }
    },
    star: (g, r) => {
      g.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * PI) / 4,
          q = k % 2 ? r * 0.26 : r;
        g[k ? 'lineTo' : 'moveTo'](Math.sin(a) * q, -Math.cos(a) * q);
      }
      g.fill();
    },
    heart: (g, r) => {
      g.beginPath();
      g.moveTo(0, r * 0.8);
      g.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.7, -r * 1.1, 0, -r * 0.35);
      g.bezierCurveTo(r * 0.7, -r * 1.1, r * 1.4, -r * 0.1, 0, r * 0.8);
      g.fill();
    }
  };
  function flake(g, x, y, r, a) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.lineWidth = Math.max(1, r * 0.13);
    if (PAL.shape) {
      SHAPE[PAL.shape](g, r);
      return g.restore();
    }
    for (let k = 0; k < 6; k++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -r);
      g.moveTo(0, -r * 0.55);
      g.lineTo(r * 0.28, -r * 0.82);
      g.moveTo(0, -r * 0.55);
      g.lineTo(-r * 0.28, -r * 0.82);
      g.stroke();
    }
    g.restore();
  }
  // squash: 긴 치마에서는 그림이 세로로 늘어나므로 무늬를 미리 눌러 그립니다
  function skirtMap(squash) {
    const c = CK.canvas(2048, 1024),
      g = c.getContext('2d'),
      r = CK.rand(11);
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = r() * 2048,
        y0 = r() * 200,
        l = 300 + r() * 600,
        q = g.createLinearGradient(0, y0, 0, y0 + l);
      q.addColorStop(0, `rgba(${PAL.pleat},.30)`);
      q.addColorStop(1, `rgba(${PAL.pleat},0)`);
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(x, y0);
      g.quadraticCurveTo(x + 7 + r() * 8, y0 + l * 0.5, x + 4, y0 + l);
      g.quadraticCurveTo(x - 8, y0 + l * 0.5, x, y0);
      g.fill();
    }
    g.fillStyle = `rgba(${PAL.motif},.95)`;
    g.fillRect(0, 962, 2048, 12);
    g.fillStyle = `rgba(${PAL.motif},.6)`;
    g.fillRect(0, 984, 2048, 5);
    g.strokeStyle = g.fillStyle = `rgba(${PAL.motif},.95)`;
    for (let i = 0; i < 26; i++) {
      g.save();
      g.translate(((i + 0.5) * 2048) / 26 + (r() - 0.5) * 20, 890 - (i % 2) * 62 + (r() - 0.5) * 26);
      g.scale(1, squash);
      flake(g, 0, 0, i % 2 ? 21 : 31, r());
      g.restore();
    }
    g.fillStyle = `rgba(${PAL.motif},.85)`;
    for (let i = 0; i < 170; i++) {
      const y = 940 - Math.pow(r(), 1.7) * 420;
      g.beginPath();
      g.arc(r() * 2048, y, 1.6 + r() * 3.2, 0, 7);
      g.fill();
    }
    return c;
  }
  function apronMap() {
    const c = CK.canvas(512, 512),
      g = c.getContext('2d');
    g.strokeStyle = PAL.persimmon;
    g.scale(1, 0.62);
    g.lineWidth = 9;
    g.strokeRect(12, -20, 488, 836);
    g.lineWidth = 3;
    g.strokeRect(28, -20, 456, 818);
    g.translate(0, 80);
    g.fillStyle = PAL.patch;
    g.strokeStyle = PAL.persimmonD;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(166, 190);
    g.lineTo(346, 190);
    g.lineTo(346, 330);
    g.quadraticCurveTo(346, 356, 320, 356);
    g.lineTo(192, 356);
    g.quadraticCurveTo(166, 356, 166, 330);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = PAL.persimmon;
    if (PAL.shape) {
      g.translate(256, 282);
      SHAPE[PAL.shape](g, 36);
      return c;
    }
    g.beginPath();
    g.ellipse(256, 282, 32, 27, 0, 0, 7);
    g.fill();
    g.fillStyle = '#5f8f55';
    g.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.78;
      g.moveTo(256, 260);
      g.quadraticCurveTo(256 + Math.cos(a) * 20, 256 + Math.sin(a) * 6 - 8, 256 + Math.cos(a) * 22, 260 + Math.sin(a) * 10);
      g.quadraticCurveTo(256 + Math.cos(a) * 8, 268, 256, 260);
    }
    g.fill();
    return c;
  }

  const iris = {
    scale: 1.1,
    top: '#1f3a86',
    mid: '#3d8fdc',
    low: '#8fe9f7',
    glow: '#e6fdff',
    ring: '#161d4a',
    pupil: '#0e1540',
    pattern: (g, rx, ry) => {
      g.save();
      g.scale(1, ry / rx);
      g.strokeStyle = 'rgba(226,250,255,.62)';
      g.lineCap = 'round';
      for (let k = 0; k < 6; k++) {
        g.rotate(Math.PI / 3);
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(0, -44);
        g.lineTo(0, -92);
        g.stroke();
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(0, -66);
        g.lineTo(13, -82);
        g.moveTo(0, -66);
        g.lineTo(-13, -82);
        g.stroke();
      }
      g.restore();
    }
  };
  // 어깨만 트인 몸판의 진동 둘레: 높이마다 천이 닿는 x
  const halterEdge = y => mix(0.108, 0.052, Math.pow(smooth(1.225, 1.35, y), 0.8));
  const hold = K => p => {
    const [x, y, z] = p,
      ax = Math.abs(x);
    if (y < 1.04) return 0;
    const low = smooth(0.15, 0.118, ax) * smooth(1.25, 1.225, y);
    if (!K.halter) return low;
    const e = halterEdge(y);
    return Math.max(low, smooth(e + 0.035, e - 0.004, ax) * smooth(1.36, 1.3, y));
  };
  const tuck = K => p => {
    const [x, y, z] = p,
      ax = Math.abs(x);
    if (y > 1.1 && y < 1.236 && ax < 0.14) return 0.007;
    if (K.halter && y >= 1.236 && y < 1.262 && z > -0.012 && ax < halterEdge(y) - 0.006) return 0.006;
    if (K.halter && z <= -0.012 && y >= 1.236 && ax < 0.13 - (y - 1.236) * 1.1 && y < 1.283) return 0.006;
    if (ax < 0.2 && K.skirt && y < 0.86 && y > 0.705) return 0.012;
    if (ax < 0.2 && K.short && y < 0.86 && y > 0.72) return 0.01;
    if (ax > 0.185 && ax < 0.5) return mix(0.01, 0.018, Math.exp(-Math.pow((ax - 0.327) / 0.06, 2)));
    return 0;
  };
  CK.seorin = name => {
    const st = STYLE[name] || STYLE.wave,
      K = LOOK[st.wear];
    return {
      name: '서린',
      style: name,
      shape: { eye: 1.13, eyeTilt: -0.03, eyeGap: -0.0015, jaw: 0.045, face: 0.955, head: 0.95, leg: 1.09, shoulder: 0.965 },
      chains: chainsFor(st),
      closet: { pin: -1, ear: '#e3ebfd' },
      wear: (rig, P) => {
        Object.assign(PAL, BASE, { trim: null, shape: null }, st.pal);
        st.hair === 'pony' ? ponyHair(rig, P) : himeHair(rig, P, st);
        pinOn(rig, P, st);
        clothes(rig, P, st);
      },
      face: {
        skin: { light: '#fff1ec', deep: '#eebfc6', blush: '#f58fa2', shade: [0.9, 0.79, 0.88], line: '#a8586e', hairShade: '#e6c3d4' },
        iris,
        lash: '#1d2450',
        lashMid: '#46558f',
        brow: '#6574b4',
        through: 0.5,
        socks: K.sock > 0.3 ? { y: K.sock, color: (st.pal && st.pal.sock) || BASE.sock, fat: 0.0015 } : null,
        tuck: tuck(K),
        hold: hold(K),
        cut: p => p[1] < 0.16
      }
    };
  };
  CK.SEORIN_STYLES = [
    ['wave', '물결 머리'],
    ['pony', '높이 묶은 머리'],
    ['hime', '곧은 히메컷'],
    ['sakura', '벚꽃 나들이옷'],
    ['cafe', '찻집 점원복'],
    ['moon', '달밤 산책옷', 1],
    ['snow', '첫눈 잔치옷', 2]
  ];
  CK.SEORIN = CK.seorin('wave');
})(typeof self !== 'undefined' ? self : globalThis);
