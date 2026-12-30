// 모양 만들기: 고리를 이어 붙인 통(loft), 머리카락 가닥(lock), 띠(strip). 모든 길이는 미터입니다.
(function (root) {
  'use strict';
  const CK = (root.CK = root.CK || {});
  const V = (CK.V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    norm: a => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  });
  const clamp = (CK.clamp = (x, a, b) => (x < a ? a : x > b ? b : x)),
    mix = (CK.mix = (a, b, t) => a + (b - a) * t);
  const smooth = (CK.smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  });
  CK.rand = seed => {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  CK.hex = h => {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  };
  CK.mixc = (a, b, t) => V.lerp(typeof a === 'string' ? CK.hex(a) : a, typeof b === 'string' ? CK.hex(b) : b, t);

  // 넘치지 않는 부드러운 곡선: curve([[t, 값], ...])(t)
  const curve = (CK.curve = pts => {
    const n = pts.length,
      d = [],
      m = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    for (let i = 0; i < n; i++)
      m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
    return t => {
      if (t <= pts[0][0]) return pts[0][1];
      if (t >= pts[n - 1][0]) return pts[n - 1][1];
      let i = 0;
      while (t > pts[i + 1][0]) i++;
      const h = pts[i + 1][0] - pts[i][0],
        s = (t - pts[i][0]) / h,
        a = s * s * s,
        b = s * s;
      return (2 * a - 3 * b + 1) * pts[i][1] + (a - 2 * b + s) * h * m[i] + (3 * b - 2 * a) * pts[i + 1][1] + (a - b) * h * m[i + 1];
    };
  });
  // 점들을 지나는 길: path([p, p, ...])(0..1)
  CK.path = P => {
    const n = P.length - 1;
    return t => {
      const f = clamp(t, 0, 1) * n,
        i = Math.min(n - 1, Math.floor(f)),
        s = f - i,
        a = P[Math.max(0, i - 1)],
        b = P[i],
        c = P[i + 1],
        e = P[Math.min(n, i + 2)],
        o = [];
      for (let k = 0; k < 3; k++)
        o.push(
          0.5 * (2 * b[k] + (c[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * s * s + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * s * s * s)
        );
      return o;
    };
  };

  // 꼭짓점 모음. w는 [[뼈 이름, 무게], ...]
  CK.Geo = class {
    constructor(boneIndex) {
      this.bi = boneIndex || null;
      this.p = [];
      this.uv = [];
      this.c = [];
      this.a = [];
      this.si = [];
      this.sw = [];
      this.ix = [];
      this.fix = [];
    }
    get n() {
      return this.p.length / 3;
    }
    // a = [외곽선 굵기, 그늘 치우침, 자유값(머리: 가닥 번호, 얼굴: 얼굴 그림 여부)]
    vert(p, uv, col, w, a, fixedNormal) {
      const i = this.n;
      if (this.warp) p = this.warp(p);
      if (typeof col === 'string') col = CK.hex(col);
      this.p.push(p[0], p[1], p[2]);
      this.uv.push(uv ? uv[0] : 0, uv ? uv[1] : 0);
      this.c.push(col[0], col[1], col[2]);
      a = a || [1, 0, 0];
      this.a.push(a[0], a[1] || 0, a[2] || 0);
      if (this.bi) {
        const s = (w || [])
          .filter(x => x[1] > 1e-4)
          .sort((x, y) => y[1] - x[1])
          .slice(0, 4);
        let t = 0;
        for (const x of s) t += x[1];
        for (let k = 0; k < 4; k++) {
          if (s[k] && this.bi[s[k][0]] == null) throw new Error('뼈가 없음: ' + s[k][0]);
          this.si.push(s[k] ? this.bi[s[k][0]] : 0);
          this.sw.push(s[k] ? s[k][1] / t : 0);
        }
      }
      if (fixedNormal) this.fix.push([i, fixedNormal]);
      return i;
    }
    tri(a, b, c) {
      this.ix.push(a, b, c);
    }
    quad(a, b, c, d) {
      this.ix.push(a, b, c, a, c, d);
    }
    // rows: 줄마다 같은 수의 꼭짓점 번호. close면 옆으로 한 바퀴 이음
    grid(rows, flip, skip) {
      for (let r = 0; r + 1 < rows.length; r++)
        for (let k = 0; k + 1 < rows[r].length; k++) {
          if (skip && skip(r, k)) continue;
          const a = rows[r][k],
            b = rows[r][k + 1],
            c = rows[r + 1][k + 1],
            d = rows[r + 1][k];
          flip ? this.quad(a, d, c, b) : this.quad(a, b, c, d);
        }
    }
    // 고리를 쌓은 통. f(t, th) => {p, col, w, a, uv}
    loft(nt, ns, f, o) {
      o = o || {};
      const rows = [];
      for (let i = 0; i <= nt; i++) {
        const row = [];
        for (let k = 0; k <= ns; k++) {
          const t = o.ts ? o.ts[i] : i / nt,
            th = (k / ns) * Math.PI * 2,
            v = f(t, k === ns && !o.open ? 0 : th, k / ns);
          row.push(this.vert(v.p, v.uv || [k / ns, t], v.col, v.w, v.a, v.n));
        }
        rows.push(row);
      }
      this.grid(rows, o.flip, o.skip);
      for (const e of [o.cap0 ? 0 : -1, o.cap1 ? nt : -1]) {
        if (e < 0) continue;
        const R = rows[e];
        let c = [0, 0, 0];
        for (let k = 0; k < ns; k++) c = V.add(c, this.p.slice(R[k] * 3, R[k] * 3 + 3));
        const i0 = R[0],
          q = this.vert(V.mul(c, 1 / ns), [0, 0], this.c.slice(i0 * 3, i0 * 3 + 3), null, this.a.slice(i0 * 3, i0 * 3 + 3));
        if (this.bi)
          for (let k = 0; k < 4; k++) {
            this.si[q * 4 + k] = this.si[i0 * 4 + k];
            this.sw[q * 4 + k] = this.sw[i0 * 4 + k];
          }
        for (let k = 0; k < ns; k++) (e === 0) !== !!o.flip ? this.tri(q, R[k + 1], R[k]) : this.tri(q, R[k], R[k + 1]);
      }
      return rows;
    }
    // 이어진 자리(같은 위치)는 법선도 이어 줍니다
    build(o) {
      o = o || {};
      const n = this.n,
        N = new Float32Array(n * 3),
        P = this.p,
        key = new Map(),
        id = new Int32Array(n);
      for (let i = 0; i < n; i++) {
        const k =
          Math.round(P[i * 3] * 2e4) +
          ',' +
          Math.round(P[i * 3 + 1] * 2e4) +
          ',' +
          Math.round(P[i * 3 + 2] * 2e4) +
          (o.split ? ',' + this.a[i * 3 + 2] : '');
        let j = key.get(k);
        if (j == null) key.set(k, (j = i));
        id[i] = j;
      }
      for (let t = 0; t < this.ix.length; t += 3) {
        const a = this.ix[t] * 3,
          b = this.ix[t + 1] * 3,
          c = this.ix[t + 2] * 3,
          ux = P[b] - P[a],
          uy = P[b + 1] - P[a + 1],
          uz = P[b + 2] - P[a + 2],
          vx = P[c] - P[a],
          vy = P[c + 1] - P[a + 1],
          vz = P[c + 2] - P[a + 2],
          x = uy * vz - uz * vy,
          y = uz * vx - ux * vz,
          z = ux * vy - uy * vx;
        for (const q of [a, b, c]) {
          const j = id[q / 3] * 3;
          N[j] += x;
          N[j + 1] += y;
          N[j + 2] += z;
        }
      }
      for (let i = 0; i < n; i++) {
        const j = id[i] * 3,
          l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1;
        if (id[i] === i) {
          N[j] /= l;
          N[j + 1] /= l;
          N[j + 2] /= l;
        } else {
          N[i * 3] = N[j];
          N[i * 3 + 1] = N[j + 1];
          N[i * 3 + 2] = N[j + 2];
        }
      }
      const O = N.slice();
      for (const [i, v] of this.fix) N.set(v, i * 3);
      const g = new THREE.BufferGeometry(),
        at = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s));
      at('position', new Float32Array(P), 3);
      at('normal', N, 3);
      at('oNormal', O, 3);
      at('uv', new Float32Array(this.uv), 2);
      at('color', new Float32Array(this.c), 3);
      at('aux', new Float32Array(this.a), 3);
      if (this.bi) {
        at('skinIndex', new Uint16Array(this.si), 4);
        at('skinWeight', new Float32Array(this.sw), 4);
      }
      g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.ix) : new Uint16Array(this.ix), 1));
      return g;
    }
  };

  // 머리카락 한 가닥. pts 길, up(t, p)는 바깥쪽 방향, width/thick은 숫자나 함수
  CK.lock = (G, o) => {
    const P = CK.path(o.pts),
      nt = o.nt || Math.max(8, o.pts.length * 4),
      W = typeof o.width === 'function' ? o.width : t => o.width * taper(t, o.root == null ? 0.5 : o.root),
      T = typeof o.thick === 'function' ? o.thick : t => (o.thick || o.width * 0.42 || 0.008) * taper(t, 0.6),
      sec = [
        [-1, -0.12],
        [-0.62, 0.52],
        [0, 1],
        [0.62, 0.52],
        [1, -0.12],
        [0, -0.45]
      ],
      ns = sec.length,
      rows = [];
    let side = null;
    for (let i = 0; i <= nt; i++) {
      const t = i / nt,
        p = P(t),
        d = V.norm(V.sub(P(Math.min(1, t + 0.01)), P(Math.max(0, t - 0.01))));
      let up = V.norm(o.up(t, p));
      up = V.norm(V.sub(up, V.mul(d, V.dot(up, d))));
      side = V.cross(d, up);
      if (o.roll) {
        const r = typeof o.roll === 'function' ? o.roll(t) : o.roll,
          c = Math.cos(r),
          s = Math.sin(r),
          u2 = V.add(V.mul(up, c), V.mul(side, s));
        side = V.cross(d, u2);
        up = u2;
      }
      const w = W(t),
        h = T(t),
        row = [];
      for (let k = 0; k <= ns; k++) {
        const q = sec[k % ns],
          off = o.off ? o.off(t) : 0;
        row.push(
          G.vert(V.add(p, V.add(V.mul(side, q[0] * w), V.mul(up, q[1] * h + off))), [k % ns < 5 ? (q[0] + 1) / 2 : 0.5, t], o.col(t, q[0]), o.w(t), [
            (o.line == null ? 1 : o.line) * Math.min(1, w / 0.004 + 0.15),
            q[1] < 0 ? -0.35 : 0,
            o.id || 0
          ])
        );
      }
      rows.push(row);
    }
    G.grid(rows, false);
    return rows;
  };
  const taper = (CK.taper = (t, root) =>
    t < 0.3 ? mix(root, 1, smooth(0, 0.3, t)) : Math.pow(Math.max(0, 1 - Math.pow((t - 0.3) / 0.7, 2.1)), 0.8));
  // 띠. pts 길, up 바깥 방향, 폭과 두께
  CK.strip = (G, o) => {
    const P = CK.path(o.pts),
      nt = o.nt || o.pts.length * 5,
      rows = [],
      W = typeof o.width === 'function' ? o.width : () => o.width,
      h = o.thick || 0.003;
    for (let i = 0; i <= nt; i++) {
      const t = i / nt,
        p = P(t),
        d = V.norm(V.sub(P(Math.min(1, t + 0.01)), P(Math.max(0, t - 0.01))));
      let up = V.norm(o.up(t, p));
      up = V.norm(V.sub(up, V.mul(d, V.dot(up, d))));
      const s = V.cross(d, up),
        w = W(t),
        row = [],
        sec = [
          [-1, 0],
          [-0.85, 1],
          [0.85, 1],
          [1, 0],
          [0, -0.4],
          [-1, 0]
        ];
      for (const q of sec)
        row.push(
          G.vert(
            V.add(p, V.add(V.mul(s, q[0] * w + (o.shift || 0)), V.mul(up, q[1] * h))),
            [(q[0] + 1) / 2, t],
            typeof o.col === 'function' ? o.col(t, q[0]) : o.col,
            typeof o.w === 'function' ? o.w(t, p) : o.w,
            [o.line == null ? 0.8 : o.line, 0, o.id || 0]
          )
        );
      rows.push(row);
    }
    G.grid(rows, false);
    for (const R of [rows[0], rows[nt]]) {
      const f = R !== rows[0];
      for (let k = 1; k + 1 < 5; k++) f ? G.tri(R[0], R[k], R[k + 1]) : G.tri(R[0], R[k + 1], R[k]);
    }
    return rows;
  };
  // 공 모양
  CK.ball = (G, c, r, o) =>
    G.loft(o.nt || 8, o.ns || 12, (t, th) => {
      const a = t * Math.PI,
        R = typeof r === 'number' ? [r, r, r] : r;
      return {
        p: [c[0] + Math.sin(a) * Math.sin(th) * R[0], c[1] - Math.cos(a) * R[1], c[2] + Math.sin(a) * Math.cos(th) * R[2]],
        col: o.col,
        w: o.w,
        a: o.a
      };
    });
  if (typeof module !== 'undefined') module.exports = CK;
})(typeof self !== 'undefined' ? self : globalThis);
