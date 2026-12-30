// 머리 모양 도구. 좌표는 모두 바탕(빚기 전) 기준입니다.
(function (root) {
  'use strict';
  const CK = root.CK, V = CK.V, { mix, smooth, clamp } = CK, RAD = Math.PI / 180;
  const C = CK.SKULL = { c: [0, 1.517, -.010], r: [.091, .109, .103] };
  // 머리뼈 겉면의 점. az 0=앞 90=왼쪽(+x), el 높이 각도, off 띄우기
  const shell = CK.shell = (az, el, off) => { const a = az * RAD, e = el * RAD, k = off || 0; return [C.c[0] + Math.cos(e) * Math.sin(a) * (C.r[0] + k), C.c[1] + Math.sin(e) * (C.r[1] + k), C.c[2] + Math.cos(e) * Math.cos(a) * (C.r[2] + k)]; };
  const out = CK.outOf = p => V.norm([(p[0] - C.c[0]) / C.r[0], (p[1] - C.c[1]) / C.r[1] * .8, (p[2] - C.c[2]) / C.r[2]]);
  // 사슬 무게: 길이 t를 뼈 여러 개에 나눔. from 전까지는 머리에 붙어 있음
  CK.along = (bones, from, head) => t => { if (t <= from) return [[head || 'Head', 1]]; const f = (t - from) / (1 - from) * bones.length - .5; if (f < 0) return [[head || 'Head', .5 - f - .0], [bones[0], .5 + f]]; const i = Math.min(bones.length - 1, Math.floor(f)), k = clamp(f - i, 0, 1); return i + 1 < bones.length ? [[bones[i], 1 - k], [bones[i + 1], k]] : [[bones[i], 1]]; };
  // 머리 밑바탕. line(az)는 그 방향에서 머리카락이 내려오는 가장 낮은 각도
  CK.cap = (G, line, col, off) => { const rows = [], na = 40, ne = 12; for (let i = 0; i <= ne; i++) { const row = []; for (let k = 0; k <= na; k++) { const az = k / na * 360 - 180, lo = line(Math.abs(az)), el = mix(90, lo, i / ne); row.push(G.vert(shell(az, el, off || .006), [.5, i / ne], col(shell(az, el, 0)[1]), [['Head', 1]], [i > ne - 2 ? .5 : .8, 0, 0])); } rows.push(row); } G.grid(rows, true); };
  CK.hairLock = (G, o) => CK.lock(G, Object.assign({ up: (t, p) => out(p), w: () => [['Head', 1]] }, o));
  // 사슬 무게(정확한 쪽): ts는 뼈마디가 놓인 길이. 마디 사이 한가운데에서 그 뼈만 따릅니다
  CK.joined = (bones, ts, head) => t => { const n = bones.length, h = head || 'Head', c = bones.map((_, i) => i + 1 < n ? (ts[i] + ts[i + 1]) / 2 : Math.min(1, ts[i] + (ts[i] - ts[i - 1] || .1) / 2)), a0 = ts[0] - (c[0] - ts[0]); if (t <= a0) return [[h, 1]]; if (t < c[0]) { const k = smooth(a0, c[0], t); return [[h, 1 - k], [bones[0], k]]; } for (let i = 0; i + 1 < n; i++) if (t < c[i + 1]) { const k = smooth(c[i], c[i + 1], t); return [[bones[i], 1 - k], [bones[i + 1], k]]; } return [[bones[n - 1], 1]]; };
  // 땋은 머리. path 길, 마디마다 좌우로 엇갈린 도톰한 가닥
  CK.braid = (G, o) => { const P = CK.path(o.pts), n = o.n || 16; for (let i = 0; i < n; i++) { const t0 = i / n, t = (i + .5) / n, s = i % 2 ? 1 : -1, p = P(t), d = V.norm(V.sub(P(Math.min(1, t + .02)), P(Math.max(0, t - .02)))); let up = o.up(t, p); up = V.norm(V.sub(up, V.mul(d, V.dot(up, d)))); const sd = V.cross(d, up), R = o.r(t), L = R * 2.05, ax = V.norm(V.add(d, V.mul(sd, -s * .62))), q = V.cross(ax, up); G.loft(8, 10, (u, th) => { const h = u * 2 - 1, k = Math.pow(Math.max(0, 1 - h * h), .55) * (1 - .22 * h), c = V.add(p, V.add(V.mul(sd, s * R * .42), V.mul(up, R * .12))); return { p: V.add(c, V.add(V.mul(ax, h * L * .72), V.add(V.mul(q, Math.cos(th) * R * .82 * k), V.mul(up, Math.sin(th) * R * .78 * k)))), uv: [th / 6.283 * 2 % 1, u], col: o.col(t, u), w: o.w(t), a: [.9, Math.abs(h) > .8 ? -.2 : 0, i + 20] }; }, { flip: true }); } };
})(typeof self !== 'undefined' ? self : globalThis);
