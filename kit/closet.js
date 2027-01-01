// 장신구 서랍: 고양이 귀 머리띠, 안경, 목도리처럼 몸을 다시 세우지 않고 바로 씌웠다 벗기는 것들.
// 세 게임(ai-yokai-house, ai-vtuber, ai-demon-queen)이 같은 파일을 씁니다. moe.js 다음에 불러옵니다.
(function (root) {
  'use strict';
  const CK = root.CK,
    V = CK.V,
    { mix, smooth } = CK,
    PI = Math.PI,
    H = () => [['Head', 1]],
    N = () => [['Neck', 1]];
  // 머리 위의 한 점과 그 둘레 방향. lift는 머리카락 두께만큼 띄우기
  const seat = (az, el, lift) => {
    const p = CK.shell(az, el, lift),
      up = CK.outOf(p),
      rt = V.norm(V.cross([0, 1, 0], up));
    return { p, up, rt, fw: V.cross(up, rt) };
  };
  // 귀에서 귀까지 도는 머리띠
  const band = (G, lift, w, col, o) => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const a = mix(-1, 1, i / 16),
        el = 90 - Math.abs(a) * 84;
      pts.push(V.add(CK.shell(a < 0 ? -90 : 90, el, lift), [0, 0, 0.012]));
    }
    CK.strip(G, Object.assign({ pts, nt: 60, up: (t, p) => CK.outOf(p), width: w, thick: 0.006, col, w: H() }, o));
  };
  const petal = (G, s, r, n, col, mid) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * PI * 2,
        d = V.add(V.mul(s.rt, Math.cos(a)), V.mul(s.fw, Math.sin(a)));
      CK.lock(G, {
        pts: [V.add(s.p, V.mul(s.up, 0.002)), V.add(s.p, V.add(V.mul(d, r * 0.6), V.mul(s.up, r * 0.28))), V.add(s.p, V.add(V.mul(d, r), V.mul(s.up, r * 0.16)))],
        up: () => s.up,
        width: t => r * 0.44 * Math.pow(Math.sin(PI * Math.min(1, 0.16 + t * 0.78)), 0.7),
        thick: 0.0022,
        col: t => CK.mixc(col[1], col[0], smooth(0, 0.6, t)),
        w: H,
        id: 1,
        nt: 8
      });
    }
    CK.ball(G, V.add(s.p, V.mul(s.up, r * 0.18)), r * 0.24, { col: mid, w: H(), a: [0.6, 0, 0], nt: 6, ns: 10 });
  };
  const leaf = (G, s, r, a, col) => {
    const d = V.add(V.mul(s.rt, Math.cos(a)), V.mul(s.fw, Math.sin(a)));
    CK.lock(G, {
      pts: [s.p, V.add(s.p, V.add(V.mul(d, r * 0.8), V.mul(s.up, r * 0.12))), V.add(s.p, V.mul(d, r * 1.5))],
      up: () => s.up,
      width: t => r * 0.34 * Math.sin(PI * Math.min(1, 0.1 + t * 0.9)),
      thick: 0.002,
      col: () => CK.hex(col),
      w: H,
      id: 2,
      nt: 8
    });
  };
  const SOFT = { shade: [0.84, 0.72, 0.8], line: '#6b3a4a', side: THREE.DoubleSide, rim: 0.25 },
    DARK = { shade: [0.66, 0.64, 0.82], line: '#15121f', side: THREE.DoubleSide, rim: 0.3 };

  // 저마다 { id, 이름, 자리, 만들기(G, lift, spec) -> 재질 }. 같은 자리(slot)에는 하나만
  const ITEMS = [
    {
      id: 'cat',
      name: '고양이 귀 머리띠',
      slot: 'head',
      make: (G, L, c) => {
        const dark = c.ear || '#3a3346',
          pink = '#f6a8b8';
        band(G, L + 0.004, 0.0075, dark);
        for (const s of [1, -1]) {
          const e = seat(s * 52, 62, L + 0.002),
            up = V.norm(V.add(e.up, [0, 0.5, 0])),
            fw = V.norm([s * 0.24, 0.05, 1]),
            sd = V.norm(V.cross(up, fw)),
            bk = V.cross(sd, up),
            P = (x, y, z) => V.add(e.p, V.add(V.mul(sd, x), V.add(V.mul(up, y), V.mul(bk, z)))),
            r = t => 0.036 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.3)), 0.8) + 0.001;
          G.loft(12, 18, (t, th) => {
            const q = Math.cos(th);
            return { p: P(Math.sin(th) * r(t), -0.008 + t * 0.078, (q > 0 ? 0.2 : 0.5) * q * r(t)), col: dark, w: H(), a: [0.9, 0, 0], uv: [0, t] };
          });
          G.loft(10, 12, (t, th) => {
            const q = Math.cos(th);
            return { p: P(Math.sin(th) * r(t) * 0.66, 0.002 + t * 0.06, 0.2 * r(t) + 0.0015 + 0.05 * q * r(t)), col: pink, w: H(), a: [0.1, 0, 0], uv: [0, t] };
          });
        }
        return DARK;
      }
    },
    {
      id: 'maid',
      name: '프릴 머리띠',
      slot: 'head',
      make: (G, L) => {
        band(G, L + 0.005, 0.012, '#ffffff');
        for (const row of [0, 1]) {
          const n = 15;
          for (let i = 0; i <= n; i++) {
            const a = mix(-62, 62, i / n),
              s = seat(a < 0 ? -90 : 90, 90 - Math.abs(a), L + 0.01),
              c = V.add(s.p, [0, 0.004 + row * 0.002, row ? 0.006 : 0.026]),
              r = (row ? 0.019 : 0.0155) * (1 - 0.25 * Math.pow(Math.abs(a) / 62, 2));
            CK.ball(G, V.add(c, V.mul(s.up, row ? 0.011 : 0.002)), [r * 0.9, r, r * 0.55], { col: row ? '#ffffff' : '#f3eef8', w: H(), a: [0.8, 0, 0], nt: 7, ns: 12 });
          }
        }
        for (const s of [1, -1]) {
          const e = seat(s * 90, 22, L + 0.012);
          CK.bow(G, { at: e.p, up: e.up, right: [0, 0, 1], size: 0.024, col: '#33304a', dark: '#1f1c30', w: H() });
        }
        return { shade: [0.82, 0.8, 0.92], line: '#5a5670', side: THREE.DoubleSide, rim: 0.2 };
      }
    },
    {
      id: 'ribbon',
      name: '커다란 리본',
      slot: 'head',
      make: (G, L) => {
        const s = seat(180, 66, L + 0.008),
          at = V.add(s.p, [0, 0.024, 0]);
        CK.bow(G, { at, up: [0, 0.35, -1], right: [1, 0.05, 0], size: 0.108, col: '#e2405a', dark: '#ab2745', w: H() });
        for (const e of [1, -1])
          CK.strip(G, {
            pts: [at, V.add(at, [e * 0.024, -0.05, -0.02]), V.add(at, [e * 0.04, -0.115, -0.014])],
            up: () => [0, 0.2, -1],
            width: t => mix(0.008, 0.017, t),
            col: e > 0 ? '#e2405a' : '#c83350',
            w: H(),
            nt: 12
          });
        return Object.assign({}, SOFT, { line: '#64142c', shade: [0.76, 0.58, 0.72] });
      }
    },
    {
      id: 'beret',
      name: '베레모',
      slot: 'head',
      make: (G, L) => {
        const c = CK.SKULL.c,
          top = CK.shell(0, 90, L)[1],
          tilt = (x, y, z) => {
            const a = -0.24,
              b = -0.1,
              dx = x,
              dy = y;
            const X = dx * Math.cos(a) - dy * Math.sin(a),
              Y = dx * Math.sin(a) + dy * Math.cos(a);
            return [c[0] + X + 0.006, top - 0.05 + Y * Math.cos(b) - z * Math.sin(b), c[2] - 0.004 + z * Math.cos(b) + Y * Math.sin(b)];
          };
        const prof = [
          [0.09, -0.014],
          [0.1, -0.006],
          [0.134, 0.006],
          [0.147, 0.026],
          [0.136, 0.05],
          [0.094, 0.07],
          [0.04, 0.078],
          [0.001, 0.079]
        ];
        const P = CK.path(prof.map(q => [q[0], q[1], 0]));
        G.loft(26, 40, (t, th) => {
          const q = P(t);
          return { p: tilt(Math.sin(th) * q[0], q[1] + 0.004 * Math.sin(th * 3 + 1) * smooth(0.1, 0.5, t), Math.cos(th) * q[0]), col: t < 0.1 ? '#7a2436' : CK.mixc('#b23a50', '#cf5a68', smooth(0.3, 0.9, t)), w: H(), a: [0.9, 0, 0], uv: [0, t] };
        });
        CK.ball(G, tilt(0, 0.087, 0), [0.006, 0.011, 0.006], { col: '#7a2436', w: H(), a: [0.7, 0, 0] });
        return Object.assign({}, SOFT, { line: '#4a1020', shade: [0.72, 0.56, 0.72] });
      }
    },
    {
      id: 'santa',
      name: '산타 모자',
      slot: 'head',
      make: (G, L) => {
        const c = CK.SKULL.c,
          top = CK.shell(0, 90, L)[1],
          path = CK.path([
            [0, top - 0.045, c[2] - 0.006],
            [-0.006, top + 0.02, c[2] - 0.014],
            [-0.034, top + 0.07, c[2] - 0.03],
            [-0.092, top + 0.072, c[2] - 0.034],
            [-0.136, top + 0.018, c[2] - 0.022],
            [-0.15, top - 0.05, c[2] - 0.008]
          ]),
          r = t => mix(0.116, 0.009, Math.pow(t, 0.72));
        G.loft(30, 30, (t, th) => {
          const p = path(t),
            d = V.norm(V.sub(path(Math.min(1, t + 0.02)), path(Math.max(0, t - 0.02)))),
            z = V.norm(V.sub([0, 0, 1], V.mul(d, d[2]))),
            x = V.cross(d, z),
            R = r(t);
          return { p: V.add(p, V.add(V.mul(x, Math.sin(th) * R), V.mul(z, Math.cos(th) * R * mix(1.05, 1, t)))), col: CK.mixc('#c9283c', '#e0485a', t), w: H(), a: [0.9, 0, 0], uv: [0, t] };
        });
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * PI * 2;
          CK.ball(G, [c[0] + Math.sin(a) * 0.117, top - 0.046 + 0.003 * Math.sin(i * 2.4), c[2] - 0.006 + Math.cos(a) * 0.123], [0.019, 0.0185, 0.019], { col: '#ffffff', w: H(), a: [0.5, 0, 0], nt: 7, ns: 10 });
        }
        CK.ball(G, path(1), 0.025, { col: '#ffffff', w: H(), a: [0.8, 0, 0], nt: 9, ns: 14 });
        return { shade: [0.8, 0.66, 0.78], line: '#6a1a2c', side: THREE.DoubleSide, rim: 0.25 };
      }
    },
    {
      id: 'wreath',
      name: '꽃 화관',
      slot: 'head',
      make: (G, L) => {
        const C = [
          ['#ffd3de', '#f48aa6'],
          ['#ffffff', '#dfe6ff'],
          ['#ffe39a', '#f4b24a']
        ];
        for (let i = 0; i < 16; i++) {
          const az = (i / 16) * 360 - 180,
            el = mix(50, 26, Math.abs(az) / 180),
            s = seat(az, el, L + 0.008);
          leaf(G, s, 0.017, i * 1.7, i % 2 ? '#6fa86a' : '#8cc27d');
          leaf(G, s, 0.017, i * 1.7 + 2.6, '#5d9660');
          petal(G, s, i % 3 ? 0.0165 : 0.0225, 5, C[i % 3], '#ffcf5a');
        }
        return Object.assign({}, SOFT, { line: '#7a4a58', rim: 0.15 });
      }
    },
    {
      id: 'glass',
      name: '동그란 안경',
      slot: 'face',
      make: (G, L, c) => {
        const y = 1.478 + (c.glassY || 0),
          z = 0.109 + (c.glassZ || 0),
          r = 0.0305;
        for (const s of [1, -1]) {
          const pts = [];
          for (let i = 0; i <= 30; i++) {
            const a = (i / 30) * PI * 2,
              x = s * 0.0405 + Math.sin(a) * r * 1.06;
            pts.push([x, y + Math.cos(a) * r, z - Math.pow(Math.abs(x) / 0.075, 2) * 0.019]);
          }
          CK.strip(G, { pts, nt: 60, up: (t, p) => [p[0] * 2, 0, 1], width: 0.0016, thick: 0.0026, col: '#3a2c38', w: H(), line: 0.5 });
          CK.strip(G, {
            pts: [[s * 0.0725, y + 0.007, z - 0.017], [s * 0.09, y + 0.008, 0.07], [s * 0.1, y + 0.006, 0.02]],
            up: () => [s, 0, 0.2],
            width: 0.0017,
            thick: 0.0024,
            col: '#3a2c38',
            w: H(),
            line: 0.5
          });
        }
        CK.strip(G, { pts: [[-0.0098, y + 0.006, z], [0, y + 0.0105, z + 0.004], [0.0098, y + 0.006, z]], up: () => [0, 0.2, 1], width: 0.0016, thick: 0.0024, col: '#3a2c38', w: H(), line: 0.5 });
        return Object.assign({}, DARK, { rim: 0.5 });
      }
    },
    {
      id: 'flower',
      name: '꽃 머리핀',
      slot: 'pin',
      make: (G, L, c) => {
        const e = c.pin || 1,
          s = seat(e * 47, 33, L + 0.01);
        leaf(G, s, 0.027, 2.3, '#6fa86a');
        leaf(G, s, 0.027, 3.9, '#5d9660');
        petal(G, s, 0.034, 6, ['#fff6fa', '#f59ab8'], '#ffcf5a');
        const q = seat(e * 62, 17, L + 0.01);
        petal(G, q, 0.02, 5, ['#ffd9e4', '#ef7fa3'], '#ffe08a');
        return Object.assign({}, SOFT, { line: '#8a3a5a', rim: 0.15 });
      }
    },
    {
      id: 'star',
      name: '별 머리핀',
      slot: 'pin',
      make: (G, L, c) => {
        for (const [az, el, r, col] of [
          [38, 27, 0.024, '#ffd34f'],
          [52, 15, 0.016, '#8fd4ff']
        ]) {
          const s = seat((c.pin || 1) * az, el, L + 0.008);
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * PI * 2 + PI / 2,
              d = V.add(V.mul(s.rt, Math.cos(a)), V.mul(s.fw, -Math.sin(a)));
            CK.lock(G, { pts: [V.sub(s.p, V.mul(d, r * 0.15)), V.add(s.p, V.add(V.mul(d, r * 0.5), V.mul(s.up, 0.002))), V.add(s.p, V.mul(d, r))], up: () => s.up, width: t => r * 0.42 * (1 - t) + 0.0006, thick: 0.004, col: () => CK.hex(col), w: H, id: 3, nt: 6 });
          }
        }
        return Object.assign({}, SOFT, { line: '#8a5a1a', shade: [0.86, 0.72, 0.66], rim: 0.5 });
      }
    },
    {
      id: 'muffler',
      name: '빨간 목도리',
      slot: 'neck',
      make: G => {
        const col = t => CK.mixc('#c9344a', '#e65f6c', 0.5 + 0.5 * Math.sin(t));
        for (const [y, r, h, k] of [
          [1.347, 0.071, 0.021, 0],
          [1.376, 0.065, 0.0195, 1]
        ])
          G.loft(12, 48, (t, th) => {
            const a = t * PI * 2,
              R = r + Math.cos(a) * 0.0185,
              lump = 1 + 0.05 * Math.sin(th * 5 + k * 2);
            return { p: [Math.sin(th) * R * lump, y - 0.012 * Math.cos(th) + Math.sin(a) * h, -0.012 + Math.cos(th) * R * 1.02 * lump], col: col(th * 9 + k), w: [['Neck', 0.45], ['UpperChest', 0.55]], a: [0.9, 0, 0], uv: [0, t] };
          });
        const end = (x, y1, c0) => {
          CK.strip(G, {
            pts: [[0.03, 1.352, 0.068], CK.onBody ? CK.onBody(x, 1.27, 0.02) : [x, 1.27, 0.13], CK.onBody ? CK.onBody(x + 0.006, 1.19, 0.022) : [x, 1.19, 0.16], [x + 0.01, y1, (CK.onBody ? CK.onBody(x, 1.14, 0.024)[2] : 0.15) - 0.01]],
            up: () => [0.1, 0.1, 1],
            width: t => mix(0.021, 0.027, t),
            thick: 0.007,
            col: c0,
            w: (t, p) => CK.bodyW(p[1]),
            nt: 24
          });
          for (let i = -2; i <= 2; i++)
            CK.strip(G, { pts: [[x + 0.01 + i * 0.0105, y1 + 0.004, (CK.onBody ? CK.onBody(x, 1.14, 0.024)[2] : 0.15) - 0.009], [x + 0.01 + i * 0.0115, y1 - 0.028, (CK.onBody ? CK.onBody(x, 1.12, 0.022)[2] : 0.14) - 0.01]], up: () => [0, 0, 1], width: 0.004, thick: 0.004, col: '#f7e6d8', w: (t, p) => CK.bodyW(p[1]), nt: 4 });
        };
        end(0.05, 1.075, '#d94357');
        return Object.assign({}, SOFT, { line: '#5e1426', shade: [0.76, 0.58, 0.72] });
      }
    },
    {
      id: 'bell',
      name: '방울 목걸이',
      slot: 'neck',
      make: G => {
        G.loft(4, 32, (t, th) => {
          const b = Math.sin(t * PI) * 0.001;
          return { p: [Math.sin(th) * (0.0435 + b), mix(1.362, 1.379, t) - 0.007 * Math.cos(th), -0.014 + Math.cos(th) * (0.0448 + b)], col: '#c8344a', w: N(), a: [0.7, 0, 0], uv: [0, t] };
        });
        CK.ball(G, [0, 1.35, 0.04], 0.0125, { col: '#ffd34f', w: N(), a: [0.7, 0, 0], nt: 12, ns: 18 });
        CK.ball(G, [0, 1.3445, 0.0515], 0.0026, { col: '#8a4a12', w: N(), a: [0, 0, 0] });
        return Object.assign({}, SOFT, { line: '#6a2a1c', rim: 0.5 });
      }
    }
  ];
  const BY = {};
  for (const i of ITEMS) BY[i.id] = i;
  CK.CLOSET = ITEMS;
  // 씌우기. want는 장신구 이름들. 처음 쓰는 것만 만들고 나머지는 숨겼다 보였다 합니다
  CK.adorn = (P, want) => {
    const have = (P.worn = P.worn || {}),
      c = P.spec.closet || {},
      used = {};
    for (const id of want || []) if (BY[id] && !(c.no || []).includes(id)) used[BY[id].slot] = id;
    const on = Object.values(used);
    for (const id of on)
      if (!have[id]) {
        const G = P.rig.geo(),
          mat = BY[id].make(G, c.lift == null ? 0.034 : c.lift, c);
        have[id] = P.wearGeo(G.build(), mat);
      }
    for (const id in have) for (const k of ['mesh', 'line']) if (have[id][k]) have[id][k].visible = on.includes(id);
    P.adorned = on;
    return on;
  };
})(typeof self !== 'undefined' ? self : globalThis);
