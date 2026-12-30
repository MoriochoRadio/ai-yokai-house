// 머리 모양 도구. 좌표는 모두 바탕(빚기 전) 기준입니다.
(function (root) {
  'use strict';
  const CK = root.CK,
    V = CK.V,
    { mix, smooth, clamp } = CK,
    RAD = Math.PI / 180;
  const C = (CK.SKULL = { c: [0, 1.517, -0.01], r: [0.091, 0.109, 0.103] });
  // 머리뼈 겉면의 점. az 0=앞 90=왼쪽(+x), el 높이 각도, off 띄우기
  const shell = (CK.shell = (az, el, off) => {
    const a = az * RAD,
      e = el * RAD,
      k = off || 0;
    return [
      C.c[0] + Math.cos(e) * Math.sin(a) * (C.r[0] + k),
      C.c[1] + Math.sin(e) * (C.r[1] + k),
      C.c[2] + Math.cos(e) * Math.cos(a) * (C.r[2] + k)
    ];
  });
  const out = (CK.outOf = p => V.norm([(p[0] - C.c[0]) / C.r[0], ((p[1] - C.c[1]) / C.r[1]) * 0.8, (p[2] - C.c[2]) / C.r[2]]));
  // 사슬 무게: 길이 t를 뼈 여러 개에 나눔. from 전까지는 머리에 붙어 있음
  CK.along = (bones, from, head) => t => {
    if (t <= from) return [[head || 'Head', 1]];
    const f = ((t - from) / (1 - from)) * bones.length - 0.5;
    if (f < 0)
      return [
        [head || 'Head', 0.5 - f - 0.0],
        [bones[0], 0.5 + f]
      ];
    const i = Math.min(bones.length - 1, Math.floor(f)),
      k = clamp(f - i, 0, 1);
    return i + 1 < bones.length
      ? [
          [bones[i], 1 - k],
          [bones[i + 1], k]
        ]
      : [[bones[i], 1]];
  };
  // 머리 밑바탕. line(az)는 그 방향에서 머리카락이 내려오는 가장 낮은 각도
  CK.cap = (G, line, col, off) => {
    const rows = [],
      na = 40,
      ne = 12;
    for (let i = 0; i <= ne; i++) {
      const row = [];
      for (let k = 0; k <= na; k++) {
        const az = (k / na) * 360 - 180,
          lo = line(Math.abs(az)),
          el = mix(90, lo, i / ne);
        row.push(G.vert(shell(az, el, off || 0.006), [0.5, i / ne], col(shell(az, el, 0)[1]), [['Head', 1]], [i > ne - 2 ? 0.5 : 0.8, 0, 0]));
      }
      rows.push(row);
    }
    G.grid(rows, true);
  };
  CK.hairLock = (G, o) => CK.lock(G, Object.assign({ up: (t, p) => out(p), w: () => [['Head', 1]] }, o));
  // 사슬 무게(정확한 쪽): ts는 뼈마디가 놓인 길이. 마디 사이 한가운데에서 그 뼈만 따릅니다
  CK.joined = (bones, ts, head) => t => {
    const n = bones.length,
      h = head || 'Head',
      c = bones.map((_, i) => (i + 1 < n ? (ts[i] + ts[i + 1]) / 2 : Math.min(1, ts[i] + (ts[i] - ts[i - 1] || 0.1) / 2))),
      a0 = ts[0] - (c[0] - ts[0]);
    if (t <= a0) return [[h, 1]];
    if (t < c[0]) {
      const k = smooth(a0, c[0], t);
      return [
        [h, 1 - k],
        [bones[0], k]
      ];
    }
    for (let i = 0; i + 1 < n; i++)
      if (t < c[i + 1]) {
        const k = smooth(c[i], c[i + 1], t);
        return [
          [bones[i], 1 - k],
          [bones[i + 1], k]
        ];
      }
    return [[bones[n - 1], 1]];
  };
  // 땋은 머리. path 길, 마디마다 좌우로 엇갈린 도톰한 가닥
  CK.braid = (G, o) => {
    const P = CK.path(o.pts),
      n = o.n || 16;
    for (let i = 0; i < n; i++) {
      const t0 = i / n,
        t = (i + 0.5) / n,
        s = i % 2 ? 1 : -1,
        p = P(t),
        d = V.norm(V.sub(P(Math.min(1, t + 0.02)), P(Math.max(0, t - 0.02))));
      let up = o.up(t, p);
      up = V.norm(V.sub(up, V.mul(d, V.dot(up, d))));
      const sd = V.cross(d, up),
        R = o.r(t),
        L = R * 2.05,
        ax = V.norm(V.add(d, V.mul(sd, -s * 0.62))),
        q = V.cross(ax, up);
      G.loft(
        8,
        10,
        (u, th) => {
          const h = u * 2 - 1,
            k = Math.pow(Math.max(0, 1 - h * h), 0.55) * (1 - 0.22 * h),
            c = V.add(p, V.add(V.mul(sd, s * R * 0.42), V.mul(up, R * 0.12)));
          return {
            p: V.add(c, V.add(V.mul(ax, h * L * 0.72), V.add(V.mul(q, Math.cos(th) * R * 0.82 * k), V.mul(up, Math.sin(th) * R * 0.78 * k)))),
            uv: [((th / 6.283) * 2) % 1, u],
            col: o.col(t, u),
            w: o.w(t),
            a: [0.9, Math.abs(h) > 0.8 ? -0.2 : 0, i + 20]
          };
        },
        { flip: true }
      );
    }
  };

  // 머리카락 폭포: 가닥이 틈 없이 이어진 한 장. 히메컷처럼 끝을 곧게 자르거나, 긴 생머리를 늘어뜨릴 때 씁니다
  // at(u, t) 길 위의 점(u 옆으로 0..1, t 뿌리에서 끝), out(u, t, p) 바깥 방향, n 가닥 수, jag 끝이 들쭉날쭉한 정도, notch 가닥 사이가 파인 정도, taper 끝으로 갈수록 가닥이 갈라져 뾰족해지는 정도(taperFrom부터)
  CK.curtain = (G, o) => {
    const r = CK.rand(o.seed || 1),
      n = o.n,
      seg = o.seg || 4,
      nt = o.nt || 24,
      cut = [0],
      rows = [];
    for (let i = 0; i < n; i++) cut.push(cut[i] + 1 + (o.vary == null ? 0.9 : o.vary) * (r() * 2 - 1) * 0.7);
    for (let i = 0; i <= n; i++) cut[i] /= cut[n];
    const S = [];
    for (let k = 0; k < n; k++)
      S.push({ a: cut[k], b: cut[k + 1], l: 1 - (o.jag || 0) * r(), id: (o.id || 0) + k + 1, h: mix(0.7, 1.25, r()), d: r() - 0.5 });
    const bulge = o.bulge == null ? 0.004 : o.bulge,
      thick = o.thick || 0.006;
    for (let i = 0; i <= nt; i++) {
      const t0 = i / nt,
        row = [],
        end = 1 - smooth(0.86, 1, t0),
        put = (s, q, inner) => {
          const u = mix(mix(s.a, s.b, q), (s.a + s.b) / 2 + s.d * (s.b - s.a), (o.taper || 0) * Math.pow(smooth(o.taperFrom || 0.68, 1, t0), 1.4)),
            e = Math.abs(q * 2 - 1),
            t = t0 * mix(1, s.l * (1 - (o.notch || 0) * Math.pow(e, 3)), smooth(0.3, 1, t0)),
            p = o.at(u, t),
            d = o.out(u, t, p),
            h = inner
              ? -thick * mix(0.15, 1, end) * smooth(0, 0.15, t0)
              : bulge * s.h * Math.sqrt(Math.max(0, 1 - e * e)) * smooth(0, 0.22, t0) * mix(0.12, 1, end) + (o.lift ? o.lift(u, t) : 0);
          row.push(G.vert(V.add(p, V.mul(d, h)), [q, t0], o.col(t, u), o.w(t, u), [o.line == null ? 0.9 : o.line, inner ? -0.3 : 0, s.id]));
        };
      for (const s of S) for (let k = 0; k <= seg; k++) put(s, k / seg, false);
      for (let j = n - 1; j >= 0; j--) {
        put(S[j], 1, true);
        put(S[j], 0, true);
      }
      row.push(row[0]);
      rows.push(row);
    }
    G.grid(rows, !!o.flip);
    const R = rows[nt],
      m = n * (seg + 1);
    for (let j = 0; j < n; j++) {
      const a = j * (seg + 1),
        i1 = m + (n - 1 - j) * 2,
        i0 = i1 + 1;
      for (let k = 0; k < seg; k++)
        o.flip ? G.tri(R[a + k], R[k < seg / 2 ? i0 : i1], R[a + k + 1]) : G.tri(R[a + k], R[a + k + 1], R[k < seg / 2 ? i0 : i1]);
    }
    return rows;
  };
  // 여러 사슬에 나눠 매달기: cs = [[사슬 뼈 이름들], ...], 가로 u를 이웃한 두 사슬에 나눔
  CK.webbed = (cs, ts, head) => {
    const W = cs.map(b => CK.joined(b, ts, head));
    return (t, u) => {
      const f = clamp(u, 0, 1) * (cs.length - 1),
        i = Math.min(cs.length - 2, Math.floor(f)),
        k = smooth(0, 1, f - i),
        m = {};
      for (const [w, q] of [
        [W[i], 1 - k],
        [W[i + 1], k]
      ])
        for (const [b, x] of w(t)) m[b] = (m[b] || 0) + x * q;
      return Object.entries(m);
    };
  };
  CK.slerpDir = (a, b, t) => {
    a = V.norm(a);
    b = V.norm(b);
    const w = Math.acos(clamp(V.dot(a, b), -1, 1));
    if (w < 1e-3) return a;
    const s = Math.sin(w);
    return V.norm(V.add(V.mul(a, Math.sin((1 - t) * w) / s), V.mul(b, Math.sin(t * w) / s)));
  };
})(typeof self !== 'undefined' ? self : globalThis);
