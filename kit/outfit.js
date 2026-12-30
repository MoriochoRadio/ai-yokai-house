// 옷 도구: 저고리, 소매, 깃, 치마, 앞치마, 버선. 좌표는 바탕 기준입니다.
(function (root) {
  'use strict';
  const CK = root.CK,
    V = CK.V,
    { mix, smooth, clamp, curve } = CK;
  // 몸통 단면. 옷마다 품을 더할 수 있습니다
  const RX = curve([
    [0.8, 0.158],
    [0.95, 0.147],
    [1.0, 0.126],
    [1.045, 0.099],
    [1.09, 0.0865],
    [1.13, 0.0925],
    [1.17, 0.1065],
    [1.21, 0.1165],
    [1.25, 0.121],
    [1.285, 0.119],
    [1.31, 0.11],
    [1.33, 0.083],
    [1.35, 0.058],
    [1.37, 0.05]
  ]);
  const ZF = curve([
    [0.8, 0.1],
    [0.95, 0.108],
    [1.0, 0.114],
    [1.09, 0.115],
    [1.13, 0.121],
    [1.17, 0.138],
    [1.205, 0.148],
    [1.235, 0.141],
    [1.27, 0.114],
    [1.3, 0.089],
    [1.33, 0.066],
    [1.35, 0.045],
    [1.37, 0.038]
  ]);
  const ZB = curve([
    [0.8, -0.13],
    [0.95, -0.105],
    [1.0, -0.075],
    [1.05, -0.042],
    [1.09, -0.028],
    [1.13, -0.032],
    [1.17, -0.046],
    [1.21, -0.058],
    [1.26, -0.066],
    [1.3, -0.067],
    [1.33, -0.062],
    [1.35, -0.056],
    [1.37, -0.052]
  ]);
  const ring = (CK.torso = (y, th, k) => {
    k = k || 0;
    const f = ZF(y) + k,
      b = ZB(y) - k,
      c = (f + b) / 2 - 0.01,
      s = Math.sin(th),
      q = Math.cos(th),
      e = q > 0 ? 0.8 : 0.92;
    return [Math.sign(s) * Math.pow(Math.abs(s), e) * (RX(y) + k), y, c + (q > 0 ? f - c : c - b) * q];
  });
  const front = (CK.torsoZ = (x, y, k) => {
    k = k || 0;
    const f = ZF(y) + k,
      b = ZB(y) - k,
      c = (f + b) / 2 - 0.01,
      s = Math.pow(Math.min(1, Math.abs(x) / (RX(y) + k)), 1 / 0.8);
    return c + (f - c) * Math.sqrt(Math.max(0, 1 - s * s));
  });
  const body = (CK.bodyW = y => {
    const a = [
      ['Hips', smooth(1.03, 0.97, y)],
      ['Spine', smooth(0.96, 1.03, y) * smooth(1.13, 1.07, y)],
      ['Chest', smooth(1.07, 1.13, y) * smooth(1.25, 1.18, y)],
      ['UpperChest', smooth(1.18, 1.25, y) * smooth(1.4, 1.35, y)],
      ['Neck', smooth(1.35, 1.4, y)]
    ];
    return a;
  });
  CK.onBody = (x, y, k) => [x, y, front(x, y, k)];

  // 윗옷 몸판. vneck(x, y)가 참인 앞쪽은 비웁니다
  CK.top = (G, o) => {
    const nt = 30,
      ns = 48,
      y0 = o.y0,
      y1 = o.y1,
      hole = (x, y, z) => z > 0 && o.vneck && o.vneck(x, y);
    const rows = [],
      pts = [];
    for (let i = 0; i <= nt; i++) {
      const y = mix(y0, y1, i / nt),
        row = [],
        pr = [];
      for (let k = 0; k <= ns; k++) {
        const th = ((k % ns) / ns) * Math.PI * 2,
          p = ring(y, th, (o.ease || 0.004) + (o.flare || 0) * smooth(y0 + 0.05, y0, y));
        let w = body(y);
        const ax = Math.abs(p[0]),
          sh = smooth(0.095, 0.135, ax) * smooth(1.22, 1.28, y);
        if (sh > 0) {
          const s = p[0] > 0 ? 'L' : 'R';
          w = w.map(q => [q[0], q[1] * (1 - sh * 0.6)]);
          w.push([s + '_UpperArm', sh * 0.6]);
        }
        row.push(G.vert(p, [k / ns, i / nt], o.col(p), w, [1, smooth(1.24, 1.12, y) * smooth(1.05, 1.12, y) * (Math.cos(th) > 0 ? -0.12 : 0), 0]));
        pr.push(p);
      }
      rows.push(row);
      pts.push(pr);
    }
    G.grid(rows, false, (r, k) => {
      const p = pts[r][k],
        q = pts[r + 1][(k + 1) % (ns + 1)];
      return hole((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2]);
    });
  };
  // 소매. s=1 왼팔. drop(t) 아래로 늘어지는 깊이, r(t) 윗부분 굵기
  CK.sleeve = (G, s, o) => {
    const S = s > 0 ? 'L' : 'R',
      x0 = o.x0 == null ? 0.088 : o.x0,
      x1 = o.x1 || 0.555,
      nt = 26,
      ns = 20;
    const f = (t, th, inner) => {
      const x = mix(x0, x1, t),
        c = Math.cos(th),
        si = Math.sin(th),
        r = o.r(t) - (inner || 0),
        d = o.drop(t) - (inner || 0),
        y = 1.304 - 0.009 * t + (c > 0 ? c * r : c * d),
        z = 0.004 - 0.016 * smooth(0.3, 1, t) + si * r * (o.flat || 1) * (c < 0 ? mix(1, 0.72, c * c * clamp(d / r - 1, 0, 1)) : 1);
      const e = smooth(0.285, 0.365, x),
        a = smooth(0.08, 0.16, x),
        w = [
          ['UpperChest', (1 - a) * (1 - e)],
          [S + '_USleeve', a * (1 - e)],
          [S + '_LSleeve', e]
        ];
      return { p: [s * x, y, z], uv: [th / 6.2832, t], col: o.col(t), w, a: [1, c < -0.3 ? -0.1 : 0, 0] };
    };
    G.loft(nt, ns, (t, th) => f(t, th, 0), { flip: s < 0 });
    if (o.lining) {
      G.loft(5, ns, (u, th) => Object.assign(f(1 - u * 0.28, th, 0.003 + u * 0.004), { col: o.lining, a: [0, -0.6, 0] }), { flip: s < 0 });
    }
  };
  CK.sleeveBones = rig => {
    for (const S of ['L', 'R']) {
      rig.addBone(S + '_USleeve', S + '_UpperArm', rig.rest[S + '_UpperArm']);
      rig.addBone(S + '_LSleeve', S + '_LowerArm', rig.rest[S + '_LowerArm']);
    }
  };
  // 치마. y0 허리, y1 밑단
  const SK = (CK.skirtR = o => {
    const w = curve(
      o.profile || [
        [0, 0.104],
        [0.05, 0.118],
        [0.16, 0.172],
        [0.4, 0.222],
        [0.7, 0.262],
        [1, 0.29]
      ]
    );
    return (t, th, k) => {
      const r = w(t) + (k || 0),
        y = mix(o.y0, o.y1, t),
        n = o.pleats || 16,
        a = (o.deep || 0.012) * smooth(0.02, 0.5, t),
        wv = Math.cos(th * n + Math.sin(th * 3) * 0.5),
        pl = a * (Math.sign(wv) * Math.pow(Math.abs(wv), 0.7)),
        zc = mix((ZF(o.y0) + ZB(o.y0)) / 2, -0.005, smooth(0, 0.3, t)),
        zr = mix(0.78, 0.96, smooth(0, 0.3, t));
      return [Math.sin(th) * (r + pl), y, zc + Math.cos(th) * (r + pl) * zr];
    };
  });
  const skirtW = y => [
    ['Spine', smooth(1.02, 1.08, y)],
    ['Hips', smooth(1.08, 1.02, y)]
  ];
  CK.skirt = (G, o) => {
    const f = SK(o),
      nt = o.nt || 22,
      ns = o.ns || 112;
    G.loft(
      nt,
      ns,
      (t, th) => {
        const p = f(t, th);
        return { p, uv: [th / 6.2832, t], col: o.col(t, th), w: skirtW(p[1]), a: [1, -0.1 * smooth(0.35, 0, t), 0] };
      },
      { flip: true }
    );
    if (o.lining)
      G.loft(
        3,
        ns,
        (t, th) => {
          const p = f(1 - t * 0.3, th, -0.004);
          return { p, uv: [0, 0], col: o.lining, w: skirtW(p[1]), a: [0, -0.6, 0] };
        },
        { flip: true }
      );
  };
  // 치마 위에 얹는 앞판
  CK.panel = (G, o) => {
    const f = SK(o.skirt),
      rows = [],
      nt = o.nt || 16,
      ns = o.ns || 26;
    for (let i = 0; i <= nt; i++) {
      const row = [],
        u = i / nt,
        t = mix(o.t0, o.t1, u);
      for (let k = 0; k <= ns; k++) {
        const s = (k / ns) * 2 - 1,
          half = o.half(u),
          th = s * half,
          sag = o.round ? o.round * Math.pow(Math.abs(s), 3) * smooth(0.6, 1, u) : 0,
          sm = Object.assign({}, o.skirt),
          p = f(t - sag, th, 0),
          r = CK.skirtR(Object.assign({}, o.skirt, { deep: (o.skirt.deep || 0.012) * 0.45 }))(
            t - sag,
            th,
            (o.off || 0.008) + 0.006 * smooth(0, 0.4, u)
          );
        row.push(G.vert(r, [k / ns, u], typeof o.col === 'function' ? o.col(u, s) : o.col, skirtW(p[1]), [1, 0, 0]));
      }
      rows.push(row);
    }
    G.grid(rows, true);
    return rows;
  };
  // 허리끈처럼 몸통을 한 바퀴 도는 띠
  CK.belt = (G, o) => {
    G.loft(4, 40, (t, th) => {
      const y = mix(o.y0, o.y1, t),
        p = ring(y, th, o.off + (t > 0.1 && t < 0.9 ? 0.002 : -0.002));
      return { p, col: o.col, w: body(y), a: [0.8, 0, 0], uv: [th / 6.28, t] };
    });
  };
  // 매듭과 리본
  CK.bow = (G, o) => {
    const c = o.at,
      up = V.norm(o.up),
      rt = V.norm(o.right),
      dn = V.cross(rt, up),
      P = (a, b, h) => V.add(c, V.add(V.mul(rt, a * o.size), V.add(V.mul(dn, b * o.size), V.mul(up, h * o.size))));
    // 고리: 매듭에서 나가 부풀었다가 뒤로 돌아오는 납작한 물방울
    for (const s of o.loops || [-1, 1])
      G.loft(
        16,
        14,
        (t, th) => {
          const a = t * Math.PI,
            x = 0.06 + (1.08 * (1 - Math.cos(a))) / 2,
            w = Math.pow(Math.sin(a), 0.75) * mix(0.18, 0.5, smooth(0, 0.75, t)) + 0.05 * (1 - t),
            h = Math.pow(Math.sin(a), 0.8) * 0.24 + 0.03,
            y = -0.1 * Math.sin(x * 2.2),
            cs = Math.cos(th),
            sn = Math.sin(th);
          return {
            p: P(s * x, y + sn * w, 0.14 + cs * h - 0.06 * x),
            uv: [th / 6.28, t],
            col: cs < -0.1 ? o.dark : CK.mixc(o.col, o.dark, 0.55 * Math.pow(Math.max(0, 1 - x * 1.6), 2)),
            w: o.w,
            a: [0.9, 0, 0]
          };
        },
        { flip: s > 0 }
      );
    CK.ball(G, P(0, -0.01, 0.17), [o.size * 0.17, o.size * 0.2, o.size * 0.16], { col: o.col, w: o.w, a: [0.9, 0, 0], nt: 8, ns: 12 });
  };

  // ── 몸에 붙는 옷 ──  둘레는 바탕 몸을 고무줄로 감싼 모양(CK.BASE.hull)에서 가져옵니다
  // fit(y, th, ease): 높이 y, 방향 th(0 앞, π/2 왼쪽)의 옷감 위 점. 무릎 아래(.50)는 다리 사이를 잇는 통으로 이어집니다
  let H = null;
  const hull = () => {
    if (H) return H;
    const B = CK.BASE.hull,
      n = B.s[0][1].length,
      m = B.ys.length,
      R = B.s.map(s => s[1].slice()),
      Z = B.s.map(s => s[0]);
    for (let k = 0; k < 4; k++) {
      const r2 = R.map(r => r.slice()),
        z2 = Z.slice();
      for (let i = 1; i + 1 < m; i++) {
        z2[i] = (Z[i - 1] + 2 * Z[i] + Z[i + 1]) / 4;
        for (let j = 0; j < n; j++)
          r2[i][j] = Math.max(R[i][j], (R[i - 1][j] + 2 * R[i][j] + R[i + 1][j] + R[i][(j + 1) % n] + R[i][(j + n - 1) % n]) / 6);
      }
      for (let i = 0; i < m; i++) {
        R[i] = r2[i];
        Z[i] = z2[i];
      }
    }
    return (H = { ys: B.ys, R, Z, n, m });
  };
  const fit = (CK.fit = (y, th, ease) => {
    const h = hull(),
      f = clamp((y - h.ys[0]) / (h.ys[1] - h.ys[0]), 0, h.m - 1.001),
      i = Math.floor(f),
      u = f - i,
      a = ((((th / (2 * Math.PI)) % 1) + 1) % 1) * h.n,
      j = Math.floor(a),
      v = a - j,
      j1 = (j + 1) % h.n,
      r = mix(mix(h.R[i][j], h.R[i][j1], v), mix(h.R[i + 1][j], h.R[i + 1][j1], v), u) + (ease || 0);
    return [Math.sin(th) * r, y, mix(h.Z[i], h.Z[i + 1], u) + Math.cos(th) * r];
  });
  // 앞뒤 가운데 x 위치에서 몸 겉면의 점
  CK.onFit = (x, y, ease, back) => {
    const s = x < 0 ? -1 : 1,
      ax = Math.abs(x),
      P = a => fit(y, s * (back ? Math.PI - a : a), ease);
    let top = 0,
      mx = 0;
    for (let a = 0; a <= 1.7; a += 0.05) {
      const q = Math.abs(P(a)[0]);
      if (q > mx) {
        mx = q;
        top = a;
      }
    }
    if (ax >= mx) return P(top);
    let lo = 0,
      hi = top;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      if (Math.abs(P(m)[0]) < ax) lo = m;
      else hi = m;
    }
    return P((lo + hi) / 2);
  };
  // 다리를 따라가는 무게: 엉덩이 → 허벅지 → 종아리
  const legW = (CK.legW = (p, spread) => {
    const y = p[1],
      l = smooth(-(spread || 0.07), spread || 0.07, p[0]),
      hip = smooth(0.78, 0.92, y),
      kn = smooth(0.6, 0.5, y),
      sp = smooth(1.0, 1.08, y);
    if (y > 0.93)
      return [
        ['Spine', sp],
        ['Hips', 1 - sp]
      ];
    const o = [['Hips', hip]];
    for (const [s, k] of [
      ['L', l],
      ['R', 1 - l]
    ]) {
      o.push([s + '_UpperLeg', (1 - hip) * k * (1 - kn)], [s + '_LowerLeg', (1 - hip) * k * kn]);
    }
    return o;
  });
  // 윗옷 몸판. top(th)는 그 방향에서 옷이 끝나는 높이(어깨를 드러내거나 목까지 올리거나). keep(p)이 거짓이면 비움
  CK.bodice = (G, o) => {
    const nt = o.nt || 26,
      ns = 64,
      rows = [],
      pts = [];
    for (let i = 0; i <= nt; i++) {
      const row = [],
        pr = [];
      for (let k = 0; k <= ns; k++) {
        const th = ((k % ns) / ns) * Math.PI * 2,
          y = mix(o.y0, o.top(th), i / nt),
          p = fit(y, th, (o.ease || 0.004) + (o.flare || 0) * smooth(o.y0 + 0.04, o.y0, y));
        row.push(G.vert(p, [k / ns, i / nt], typeof o.col === 'function' ? o.col(p, th) : o.col, o.w ? o.w(p) : body(y), [i === nt ? 0.8 : 1, 0, 0]));
        pr.push(p);
      }
      rows.push(row);
      pts.push(pr);
    }
    G.grid(
      rows,
      false,
      o.keep &&
        ((r, k) => {
          const a = pts[r][k],
            b = pts[r + 1][k + 1];
          return !o.keep([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
        })
    );
  };
  // 옷 끝을 따라 도는 띠. at(u)는 길 위의 점, u 0..1
  CK.trim = (G, o) => {
    const P = [],
      n = o.n || 40;
    for (let i = 0; i <= n; i++) P.push(o.at(i / n));
    return CK.strip(
      G,
      Object.assign(
        {
          pts: P,
          nt: n * 2,
          thick: 0.0035,
          up: (t, p) => {
            const c = fit(p[1], 0, 0),
              d = fit(p[1], Math.PI, 0);
            return V.norm([p[0], 0, p[2] - (c[2] + d[2]) / 2]);
          },
          w: (t, p) => body(p[1])
        },
        o
      )
    );
  };
  // 몸에 붙는 치마. slit(y)는 옆트임이 벌어진 각도(0이면 닫힘), slitAt은 트임 방향. flow(y)는 몸에서 떨어지는 정도
  CK.slim = o => (y, th, k) => {
    const p = fit(y, th, (o.ease || 0.006) + (k || 0)),
      f = o.flow ? o.flow(y) : 0,
      n = o.pleats || 9,
      wv = Math.sin(th * n + 1.3) * 0.5 + Math.sin(th * (n - 4) + 0.4) * 0.5,
      g = 1 + f,
      a = (o.deep || 0.1) * f * wv;
    return [p[0] * (g + a), y, p[2] * (g + a)];
  };
  CK.slimSkirt = (G, o) => {
    const f = CK.slim(o),
      nt = o.nt || 34,
      ns = o.ns || 96,
      a0 = o.slitAt || 0,
      build = inner => {
        const rows = [],
          n = inner ? Math.round(nt * 0.7) : nt;
        for (let i = 0; i <= n; i++) {
          const t = inner ? mix(0.3, 1, i / n) : i / n,
            row = [];
          for (let k = 0; k <= ns; k++) {
            const u = k / ns,
              y1 = o.hem ? o.hem(u * Math.PI * 2) : o.y1,
              y = mix(o.y0, y1, t),
              g = o.slit(y),
              lap = 0.16 * smooth(0.03, 0, g),
              th = a0 + mix(g - lap, Math.PI * 2 - g, u),
              p = f(y, th, inner ? -0.0045 : 0.004 * smooth(0.06, 0, u) * smooth(0.1, 0, g));
            row.push(G.vert(p, [th / 6.2832, t], inner ? o.lining : o.col(t, th), legW(p), [inner ? 0 : 1, inner ? -0.5 : 0, 0]));
          }
          rows.push(row);
        }
        G.grid(rows, !inner);
      };
    build(false);
    if (o.lining) build(true);
  };
  // 트임과 밑단을 따라 도는 흰 단
  CK.slimEdge = (G, o, e) => {
    const f = CK.slim(o),
      a0 = o.slitAt || 0,
      hem = th => (o.hem ? o.hem(th) : o.y1);
    for (const s of [0, 1]) {
      const P = [],
        n = 22;
      for (let i = 0; i <= n; i++) {
        const y = mix(e.y, hem(s * Math.PI * 2), i / n),
          g = o.slit(y);
        P.push(f(y, a0 + (s ? -g : g) + (s ? -1 : 1) * e.width * 0.1, e.off || 0.003));
      }
      CK.strip(G, {
        pts: P,
        nt: 50,
        up: (t, p) => V.norm([p[0], 0, p[2]]),
        width: e.width * 0.5,
        thick: 0.002,
        col: e.col,
        w: (t, p) => legW(p),
        line: 0.5
      });
    }
    const P = [],
      y0 = hem(0),
      g0 = o.slit(y0);
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      P.push(f(hem(u * Math.PI * 2) + e.width * 0.5, a0 + mix(g0, Math.PI * 2 - g0, u), e.off || 0.003));
    }
    CK.strip(G, {
      pts: P,
      nt: 160,
      up: (t, p) => V.norm([p[0], 0, p[2]]),
      width: e.width * 0.5,
      thick: 0.002,
      col: e.col,
      w: (t, p) => legW(p),
      line: 0.5
    });
  };
  // 옷 위에 드리운 앞판. f(y, th, k)는 아래 옷의 겉면
  CK.drape = (G, o) => {
    const rows = [],
      nt = o.nt || 18,
      ns = o.ns || 28;
    for (let i = 0; i <= nt; i++) {
      const u = i / nt,
        row = [];
      for (let k = 0; k <= ns; k++) {
        const s = (k / ns) * 2 - 1,
          y = mix(o.y0, o.y1, u) + (o.round || 0) * Math.pow(Math.abs(s), 3) * smooth(0.5, 1, u),
          p = o.f(y, s * o.half(u), o.off || 0.008);
        row.push(G.vert(p, [k / ns, u], typeof o.col === 'function' ? o.col(u, s) : o.col, o.w(p), [1, 0, 0]));
      }
      rows.push(row);
    }
    G.grid(rows, true);
    return rows;
  };
  // 주름 장식. at(q) 단 위의 점과 바깥 방향, q -1..1
  CK.frill = (G, o) => {
    const rows = [],
      n = o.n || 150;
    for (let i = 0; i <= 4; i++) {
      const u = i / 4,
        row = [];
      for (let k = 0; k <= n; k++) {
        const q = (k / n) * 2 - 1,
          a = o.at(q),
          wv = Math.sin(k * (o.freq || 0.84)),
          p = V.add(a.p, V.add(V.mul(a.down, u * o.len), V.mul(a.out, u * o.len * 0.3 + wv * (o.amp || 0.006) * u)));
        row.push(G.vert(p, [0, 0], o.col, o.w(a.p), [0.8, -0.1 * (1 - u) + 0.05 * wv, 0]));
      }
      rows.push(row);
    }
    G.grid(rows, !o.flip);
  };
  // 발을 매끈하게 덮는 버선이나 신. 바탕의 발은 face.cut: p => p[1] < .165 로 지웁니다
  // tip 코가 들린 높이, top 발목 어디까지, open 신발처럼 발등을 판 정도(0이면 버선)
  CK.sock = (G, o) => {
    const W = curve([
        [-0.082, 0.004],
        [-0.074, 0.019],
        [-0.055, 0.028],
        [-0.02, 0.0305],
        [0.02, 0.0345],
        [0.055, 0.0405],
        [0.085, 0.0405],
        [0.11, 0.032],
        [0.13, 0.018],
        [0.146, 0.006],
        [0.152, 0.002]
      ]),
      T = curve([
        [-0.082, 0.06],
        [-0.074, 0.098],
        [-0.055, 0.128],
        [-0.01, 0.13],
        [0.02, 0.112],
        [0.055, 0.088],
        [0.085, 0.07],
        [0.11, 0.06],
        [0.13, 0.054 + (o.tip || 0.01) * 0.6],
        [0.152, 0.046 + (o.tip || 0.01) * 1.6]
      ]),
      B = curve([
        [-0.082, 0.05],
        [-0.074, 0.014],
        [-0.055, 0.01],
        [0, 0.016],
        [0.05, 0.013],
        [0.09, 0.01],
        [0.115, 0.014],
        [0.135, 0.028 + (o.tip || 0.01) * 0.6],
        [0.152, 0.044 + (o.tip || 0.01) * 1.6]
      ]),
      top = o.top || 0.205;
    for (const s of o.sides || [1, -1]) {
      const S = s > 0 ? 'L' : 'R',
        wF = z => {
          const k = smooth(0.07, 0.1, z);
          return [
            [S + '_Foot', 1 - k],
            [S + '_ToeBase', k]
          ];
        },
        cx = z => s * (0.0485 + 0.004 * smooth(0, 0.08, z) - 0.008 * smooth(0.09, 0.15, z));
      G.loft(
        30,
        20,
        (t, th) => {
          const z = mix(-0.082, 0.152, 0.5 - 0.5 * Math.cos(t * Math.PI) * 0.55 - 0.5 * 0.45 * (1 - 2 * t)),
            b = B(z),
            h = T(z),
            c = Math.cos(th),
            sn = Math.sin(th),
            w = W(z),
            y = c > 0 ? mix(b + (h - b) * 0.36, h, Math.pow(c, 0.85)) : mix(b + (h - b) * 0.36, b, Math.pow(-c, 0.55)),
            col = typeof o.col === 'function' ? o.col(z, c) : o.col;
          return { p: [cx(z) + sn * w, y, z], uv: [th / 6.283, t], col, w: wF(z), a: [0.9, 0, 0] };
        },
        { flip: true }
      );
      const leg = (y0, y1, e, col, n, line) =>
        G.loft(n, 24, (t, th) => {
          const y = mix(y0, y1, t),
            k = smooth(0.1, 0.2, y);
          return {
            p: [s * 0.049 + Math.sin(th) * (mix(0.027, 0.0243, k) + e), y, mix(-0.029, -0.0325, k) + Math.cos(th) * (mix(0.0385, 0.0345, k) + e)],
            uv: [th / 6.283, t],
            col,
            w: [
              [S + '_Foot', smooth(0.17, 0.12, y)],
              [S + '_LowerLeg', smooth(0.12, 0.17, y)]
            ],
            a: [line, 0, 0]
          };
        });
      leg(0.085, top, 0, typeof o.col === 'function' ? o.col(-0.03, 1) : o.col, 6, 0.9);
      if (o.trim) leg(top - 0.014, top + 0.002, 0.0022, o.trim, 3, 0.7);
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
