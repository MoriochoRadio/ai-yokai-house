// 부엌 3D: 방, 가구, 냄비와 그릇, 물과 얼음, 김과 눈송이. 상태는 house.js가 정하고 여기서는 그리기만 합니다.
(function (root) {
  'use strict';
  const CK = root.CK,
    YH = root.YH,
    V = CK.V,
    { mix, clamp, smooth } = CK,
    hex = CK.hex;
  const PAL = {
    wall: '#f3e3cd',
    wallLow: '#a9cdbf',
    tile: '#e9f1ea',
    wood: '#c98b5c',
    woodD: '#9a6340',
    floor: '#d9a878',
    floorD: '#c38f60',
    cream: '#fdf4e3',
    mint: '#8fc9b8',
    mintD: '#5fa593',
    steel: '#c3cbd8',
    steelD: '#8892a6',
    persimmon: '#f07a45',
    navy: '#33457f',
    ink: '#3a2c3c'
  };
  // 도형 조각
  const T = o => {
    const G = new CK.Geo();
    G.m = o || null;
    return G;
  };
  const box = (G, c, s, col, r) => {
    const [w, h, d] = s.map(x => x / 2);
    r = Math.min(r == null ? 0.012 : r, w * 0.9, h * 0.9, d * 0.9);
    const cc = typeof col === 'string' ? hex(col) : col,
      P = []; // 모서리를 깎은 상자
    const face = (ax, sg) => {
      const u = (ax + 1) % 3,
        v = (ax + 2) % 3,
        S = [w, h, d],
        I = [],
        n = [0, 0, 0];
      n[ax] = sg;
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ]) {
        const p = [0, 0, 0];
        p[ax] = sg * S[ax];
        p[u] = a * (S[u] - r);
        p[v] = b * (S[v] - r);
        I.push(G.vert(V.add(c, p), [(a + 1) / 2, (b + 1) / 2], cc, null, [1, 0, 0]));
      }
      sg > 0 ? G.quad(I[0], I[1], I[2], I[3]) : G.quad(I[0], I[3], I[2], I[1]);
      return I;
    };
    const F = {};
    for (const ax of [0, 1, 2]) for (const sg of [-1, 1]) F[ax + ':' + sg] = face(ax, sg);
    const pos = i => G.p.slice(i * 3, i * 3 + 3),
      out = (a, b, q, e) => {
        const A = pos(a),
          n = V.cross(V.sub(pos(b), A), V.sub(pos(q), A)),
          m = V.sub(V.mul(V.add(A, pos(q)), 0.5), c);
        if (V.dot(n, m) > 0) e == null ? G.tri(a, b, q) : G.quad(a, b, q, e);
        else e == null ? G.tri(a, q, b) : G.quad(a, e, q, b);
      };
    const find = (f, t) => f.find(i => t(V.sub(pos(i), c)));
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [0, 2]
    ]) {
      const k = 3 - a - b;
      for (const sa of [-1, 1])
        for (const sb of [-1, 1]) {
          const fa = F[a + ':' + sa],
            fb = F[b + ':' + sb],
            q = (f, o2, so, sk) => find(f, p => p[o2] * so > 0 && p[k] * sk > 0);
          out(q(fa, b, sb, -1), q(fa, b, sb, 1), q(fb, a, sa, 1), q(fb, a, sa, -1));
        }
    }
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const t = p => p[0] * sx > 0 && p[1] * sy > 0 && p[2] * sz > 0;
          out(find(F['0:' + sx], t), find(F['1:' + sy], t), find(F['2:' + sz], t));
        }
  };
  // 돌려 깎은 모양: prof = [[반지름, 높이], ...]
  const lathe = (G, c, prof, col, ns, aux) => {
    const n = prof.length - 1;
    G.loft(n, ns || 24, (t, th) => {
      const i = Math.round(t * n),
        [r, y] = prof[i],
        q = typeof col === 'function' ? col(i, y) : hex(col);
      return { p: [c[0] + Math.sin(th) * r, c[1] + y, c[2] + Math.cos(th) * r], col: q, a: aux || [1, 0, 0] };
    });
  };
  const tube = (G, pts, r, col, ns) => {
    const P = CK.path(pts),
      n = pts.length * 5;
    G.loft(
      n,
      ns || 8,
      (t, th) => {
        const d = V.norm(V.sub(P(Math.min(1, t + 0.02)), P(Math.max(0, t - 0.02)))),
          a = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
          x = V.norm(V.cross(d, a)),
          y = V.cross(x, d);
        return { p: V.add(P(t), V.add(V.mul(y, Math.cos(th) * r), V.mul(x, Math.sin(th) * r))), col: hex(col), a: [0.8, 0, 0] };
      },
      { cap0: true, cap1: true }
    );
  };
  const mat = o => CK.toon(Object.assign({ shade: [0.8, 0.72, 0.82], line: '#4a3040', edge: 0.06, soft: 0.02, rim: 0, side: THREE.FrontSide }, o));
  const put = (G, par, o, noLine) => {
    const g = G.build(),
      m = mat(o),
      k = CK.pair(g, m, null, par, noLine);
    return { mesh: k.mesh, line: k.line, m };
  };
  const group = (par, x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);
    par.add(g);
    return g;
  };

  const canvasTex = (w, h, f, o) => {
    const c = CK.canvas(w, h);
    f(c.getContext('2d'), w, h);
    const t = CK.tex(c, Object.assign({ flipY: true }, o));
    t.userData = { c };
    return t;
  };
  const plane = (par, w, h, tex, o) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial(Object.assign({ map: tex, transparent: true, premultipliedAlpha: true, toneMapped: false }, o))
    );
    par.add(m);
    return m;
  };

  // 바닥의 물과 얼음: 칸 값을 부드럽게 이어 물웅덩이와 얼음판으로
  const FLOOR_F = `precision highp float; varying vec2 vP; uniform sampler2D data; uniform vec3 amb; uniform float t;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    float cr(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(h(i + g), h(i + g + 7.3)), r = g + o - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
    void main(){ vec2 uv = vP / vec2(4.5, 3.); vec4 d = texture2D(data, uv); float nz = (n(vP * 5.) - .5) * .34 + (n(vP * 13.) - .5) * .12; float w = smoothstep(.20, .23, d.r + nz * step(.03, d.r)), i = smoothstep(.17, .20, d.g + nz * step(.03, d.g)); if (w + i < .01) discard;
      float gl = smoothstep(.62, .66, n(vP * vec2(3., 9.) + vec2(t * .12, 0.))); vec3 wc = mix(vec3(.38, .66, .93), vec3(.95, .98, 1.), gl * .85); float c = cr(vP * 3.4 + nz), edge = smoothstep(.05, .02, c), k2 = smoothstep(.30, .17, d.g + nz); vec3 ic = mix(vec3(.72, .87, .98), vec3(.93, .98, 1.), max(edge * .8, max(k2, smoothstep(.55, .60, n(vP * vec2(2., 7.) + 3.)) * .9)));
      vec3 col = mix(wc, ic, i); float al = mix(.70, .93, i) * max(w, i); gl_FragColor = vec4(col * amb * al, al); }`;

  YH.Kitchen = class {
    constructor(scene) {
      const S = (this.scene = scene),
        R = (this.root = group(S));
      this.t = 0;
      const G0 = T();
      // 벽과 바닥
      const floorTex = canvasTex(
        1024,
        1024,
        (g, w, h) => {
          const r = CK.rand(2);
          for (let i = 0; i < 9; i++)
            for (let k = 0; k < 4; k++) {
              const y = (i * h) / 9,
                x = ((k + (i % 2) * 0.5) * w) / 4 - w / 8,
                c = CK.mixc(PAL.floor, PAL.floorD, r());
              g.fillStyle = `rgb(${c.map(v => (v * 255) | 0)})`;
              g.fillRect(x, y, w / 4 + 1, h / 9 + 1);
              if (x < 0) g.fillRect(x + w, y, w / 4 + 1, h / 9 + 1);
              if (x + w / 4 > w) g.fillRect(x - w, y, w / 4 + 1, h / 9 + 1);
              g.fillStyle = 'rgba(120,70,40,.28)';
              g.fillRect(x, y, 4, h / 9);
              g.fillRect(0, y, w, 4);
              g.strokeStyle = 'rgba(140,85,50,.16)';
              g.lineWidth = 3;
              for (let q = 0; q < 3; q++) {
                const yy = y + 20 + r() * (h / 9 - 40);
                g.beginPath();
                g.moveTo(x + 14, yy);
                g.bezierCurveTo(x + 80, yy + r() * 14 - 7, x + 160, yy + r() * 14 - 7, x + w / 4 - 14, yy + r() * 8);
                g.stroke();
              }
            }
        },
        { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }
      );
      floorTex.repeat.set(2.4, 2.2);
      const fl = (this.floor = plane(R, 7.4, 6.4, floorTex, { transparent: false }));
      fl.rotation.x = -Math.PI / 2;
      fl.position.set(0, 0, 1.4);
      this.tinted = [fl];
      const wallTex = canvasTex(1024, 512, (g, w, h) => {
        const X = x => ((x + 3.7) / 7.4) * w,
          Y = y => h - (y / 3.0) * h;
        g.fillStyle = PAL.wall;
        g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(214,176,140,.25)';
        for (let x = 0; x < w; x += 26) g.fillRect(x, 0, 10, h);
        const ty = 1.62;
        g.fillStyle = PAL.tile;
        g.fillRect(X(-1.4), Y(ty), X(2.3) - X(-1.4), Y(0.8) - Y(ty));
        g.strokeStyle = 'rgba(140,175,165,.55)';
        g.lineWidth = 2;
        for (let y = 0.82; y < ty; y += 0.13) for (let x = -1.4; x < 2.3; x += 0.13) g.strokeRect(X(x), Y(y + 0.13), X(0.13) - X(0), Y(0) - Y(0.13));
        const r = CK.rand(8);
        for (let i = 0; i < 16; i++) {
          const x = X(-1.4 + 0.13 * ((r() * 28) | 0)),
            y = Y(0.82 + 0.13 * (1 + ((r() * 6) | 0)));
          g.fillStyle = ['rgba(143,201,184,.75)', 'rgba(240,170,120,.65)', 'rgba(160,190,230,.7)'][i % 3];
          g.fillRect(x + 1, y + 1, X(0.13) - X(0) - 2, Y(0) - Y(0.13) - 2);
        }
      });
      const wl = plane(R, 7.4, 3.0, wallTex, { transparent: false });
      wl.position.set(0, 1.5, -1.72);
      this.tinted.push(wl);
      const side = T();
      box(side, [-2.72, 1.5, 0.6], [0.1, 3, 4.8], '#ecd9c0', 0.01);
      box(side, [2.72, 1.5, 0.6], [0.1, 3, 4.8], '#ecd9c0', 0.01);
      put(side, R, { shade: [0.94, 0.9, 0.88] }, true);
      const base = T();
      box(base, [0, 0.05, -1.7], [7.4, 0.1, 0.04], PAL.woodD, 0.004);
      box(base, [0, 1.645, -1.7], [7.4, 0.035, 0.03], PAL.wood, 0.004);
      put(base, R, {});
      // 조리대
      const c = T();
      box(c, [0.12, 0.42, -1.42], [2.94, 0.8, 0.58], PAL.cream, 0.015);
      put(c, R, {});
      const c2 = T();
      for (let i = 0; i < 6; i++) {
        box(c2, [-1.1 + i * 0.488, 0.46, -1.128], [0.45, 0.6, 0.022], i === 1 ? '#f1e3cb' : PAL.mint, 0.012);
        box(c2, [-1.1 + i * 0.488, 0.7, -1.108], [0.12, 0.02, 0.022], PAL.persimmon, 0.006);
      }
      put(c2, R, {});
      const c3 = T();
      box(c3, [0.12, 0.845, -1.41], [3.0, 0.055, 0.64], PAL.wood, 0.014);
      put(c3, R, { shade: [0.78, 0.66, 0.74] });
      // 선반과 그릇, 양념통
      const sh = T();
      box(sh, [-0.15, 1.92, -1.6], [1.9, 0.035, 0.22], PAL.wood);
      for (const x of [-0.95, 0.65]) box(sh, [x, 1.86, -1.66], [0.03, 0.12, 0.1], PAL.woodD, 0.006);
      put(sh, R, {});
      const jar = T(),
        cols = ['#f0a35e', '#d9584a', '#f3d27a', '#8fc9b8', '#b98adf'];
      for (let i = 0; i < 5; i++) {
        const x = -0.98 + i * 0.15;
        lathe(
          jar,
          [x, 1.94, -1.6],
          [
            [0, 0],
            [0.05, 0],
            [0.052, 0.015],
            [0.052, 0.11],
            [0.044, 0.125],
            [0, 0.125]
          ],
          cols[i],
          16
        );
        lathe(
          jar,
          [x, 1.94, -1.6],
          [
            [0.046, 0.125],
            [0.048, 0.128],
            [0.048, 0.15],
            [0, 0.152]
          ],
          PAL.woodD,
          16
        );
      }
      for (let i = 0; i < 4; i++)
        lathe(
          jar,
          [0.02 + i * 0.012, 1.94 + i * 0.026, -1.6],
          [
            [0, 0.004],
            [0.05, 0.004],
            [0.085, 0.045],
            [0.08, 0.047],
            [0.045, 0.012],
            [0, 0.012]
          ],
          i % 2 ? '#fff' : '#dfeaf6',
          20
        );
      lathe(
        jar,
        [0.36, 1.94, -1.6],
        [
          [0, 0],
          [0.062, 0],
          [0.075, 0.05],
          [0.066, 0.11],
          [0.03, 0.14],
          [0.026, 0.17],
          [0.034, 0.18],
          [0, 0.18]
        ],
        '#7d9fd6',
        20
      );
      put(jar, R, {});
      this.buildStove();
      this.buildSink();
      this.buildFridge();
      this.buildTable();
      this.buildPlant();
      this.buildWindow();
      this.buildFloorFx();
      this.buildParts();
      this.buildSnowman();
      this.buildProps();
      this.buildDecor();
    }
    buildStove() {
      const R = this.root,
        x = (this.sx = -0.62),
        z = (this.sz = -1.36);
      const g = T();
      box(g, [x, 0.895, z], [0.6, 0.05, 0.46], '#39405a', 0.012);
      for (let k = 0; k < 3; k++) box(g, [x - 0.16 + k * 0.16, 0.895, z + 0.238], [0.05, 0.036, 0.02], PAL.persimmon, 0.008);
      put(g, R, { shade: [0.62, 0.62, 0.8] });
      const gr = T();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + 0.78;
        box(gr, [x + Math.cos(a) * 0.09, 0.93, z + Math.sin(a) * 0.09], [0.1, 0.014, 0.016], '#1f2438', 0.003);
      }
      lathe(
        gr,
        [x, 0.918, z],
        [
          [0, 0],
          [0.055, 0],
          [0.058, 0.012],
          [0, 0.014]
        ],
        '#565f7d',
        20
      );
      put(gr, R, { shade: [0.6, 0.6, 0.8] }, true);
      this.flame = group(R, x, 0.932, z);
      const f = T();
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * 6.283;
        f.loft(4, 6, (t, th) => {
          const r = 0.013 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) * (1 - t * 0.3);
          return {
            p: [Math.cos(a) * (0.062 + t * 0.012) + Math.cos(th) * r, t * 0.04, Math.sin(a) * (0.062 + t * 0.012) + Math.sin(th) * r],
            col: CK.mixc('#4f8cff', '#bfe6ff', t),
            a: [0, 1, 0]
          };
        });
      }
      put(f, this.flame, { shade: [1, 1, 1] }, true);
      const P = (this.pot = group(R, x, 0.945, z)),
        p = T();
      lathe(
        p,
        [0, 0, 0],
        [
          [0, 0],
          [0.105, 0],
          [0.122, 0.012],
          [0.128, 0.05],
          [0.128, 0.125],
          [0.134, 0.13],
          [0.134, 0.138],
          [0.12, 0.138],
          [0.118, 0.05],
          [0.1, 0.02],
          [0, 0.018]
        ],
        i => (i > 7 ? hex('#e9d9c0') : hex('#e2674a')),
        32
      );
      for (const s of [-1, 1])
        tube(
          p,
          [
            [s * 0.126, 0.098, -0.035],
            [s * 0.166, 0.104, -0.022],
            [s * 0.166, 0.104, 0.022],
            [s * 0.126, 0.098, 0.035]
          ],
          0.0085,
          '#3b3148'
        );
      put(p, P, { shade: [0.72, 0.58, 0.74], side: THREE.DoubleSide });
      this.soup = group(P, 0, 0.05, 0);
      this.soupTex = canvasTex(256, 256, () => {});
      const sp = (this.soupM = new THREE.Mesh(
        new THREE.CircleGeometry(0.119, 32),
        new THREE.MeshBasicMaterial({ map: this.soupTex, toneMapped: false })
      ));
      sp.rotation.x = -Math.PI / 2;
      this.soup.add(sp);
      this.tinted.push(sp);
      this.potIce = group(P, 0, 0.06, 0);
      const ic = T();
      lathe(
        ic,
        [0, 0, 0],
        [
          [0.119, 0],
          [0.119, 0.062],
          [0.1, 0.098],
          [0.055, 0.118],
          [0, 0.124]
        ],
        '#d7efff',
        14
      );
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05;
        lathe(
          ic,
          [Math.cos(a) * 0.07, 0.07, Math.sin(a) * 0.07],
          [
            [0.022, 0],
            [0.017, 0.05],
            [0, 0.085 + (k % 3) * 0.02]
          ],
          '#eef9ff',
          6
        );
      }
      put(ic, this.potIce, { shade: [0.7, 0.84, 1], line: '#5b86c4', alpha: 0.93, rim: 0.5 });
      this.lid = null;
      const ld = (this.ladle = group(R, 0, 0, 0)),
        l = T();
      lathe(
        l,
        [0, 0, 0],
        [
          [0, 0],
          [0.03, 0.003],
          [0.043, 0.022],
          [0.04, 0.024],
          [0.026, 0.01],
          [0, 0.008]
        ],
        PAL.steel,
        16
      );
      tube(
        l,
        [
          [0, 0.02, -0.04],
          [0, 0.1, -0.06],
          [0, 0.22, -0.066],
          [0, 0.27, -0.06]
        ],
        0.0055,
        PAL.steel
      );
      put(l, ld, { shade: [0.68, 0.7, 0.86], side: THREE.DoubleSide });
    }
    buildSink() {
      const R = this.root,
        x = (this.kx = 0.78),
        z = -1.38,
        g = T();
      box(g, [x, 0.872, z], [0.62, 0.012, 0.46], PAL.steel, 0.004);
      put(g, R, { shade: [0.7, 0.74, 0.9] });
      const b = T();
      box(b, [x, 0.876, z + 0.01], [0.52, 0.008, 0.36], '#7f8aa3', 0.003);
      put(b, R, { shade: [0.7, 0.74, 0.9] }, true);
      const f = T();
      tube(
        f,
        [
          [x, 0.86, z - 0.2],
          [x, 1.08, z - 0.2],
          [x, 1.16, z - 0.13],
          [x, 1.13, z - 0.05],
          [x, 1.09, z - 0.045]
        ],
        0.013,
        PAL.steel,
        10
      );
      box(f, [x + 0.07, 0.92, z - 0.2], [0.075, 0.018, 0.018], PAL.persimmon, 0.006);
      put(f, R, { shade: [0.66, 0.7, 0.88] });
      this.stream = group(R, x, 0.885, z - 0.045);
      const s = T();
      s.loft(6, 8, (t, th) => {
        const r = 0.007 * (1 + 0.25 * Math.sin(t * 9));
        return { p: [Math.sin(th) * r, t * 0.205, Math.cos(th) * r], col: hex('#dff2ff'), a: [0, 0.6, 0] };
      });
      put(s, this.stream, { shade: [0.8, 0.9, 1] }, true);
      this.stream.visible = false;
      this.dirty = [];
      this.clean = [];
      const dish = (par, col, dx, dy, dz, tilt) => {
        const o = group(par, dx, dy, dz),
          q = T();
        lathe(
          q,
          [0, 0, 0],
          [
            [0, 0],
            [0.045, 0],
            [0.082, 0.034],
            [0.078, 0.037],
            [0.043, 0.008],
            [0, 0.008]
          ],
          col,
          22
        );
        put(q, o, { side: THREE.DoubleSide });
        o.rotation.set(tilt || 0, 0, (tilt || 0) * 0.7);
        return o;
      };
      for (let i = 0; i < 7; i++)
        this.dirty.push(
          dish(
            R,
            i % 2 ? '#f6ead6' : '#f2dfe0',
            x - 0.1 + (i % 3) * 0.1,
            0.884 + ((i / 3) | 0) * 0.03 + (i % 3) * 0.004,
            z + 0.04 - (i % 2) * 0.03,
            0.1 * ((i % 3) - 1)
          )
        );
      for (let i = 0; i < 6; i++) this.clean.push(dish(R, '#ffffff', x + 0.46, 0.884 + i * 0.022, z + 0.02, 0));
      this.sinkIce = group(R, x, 0.876, z + 0.01);
      const ic = T();
      box(ic, [0, 0.075, 0], [0.5, 0.15, 0.34], '#cfeaff', 0.035);
      for (let k = 0; k < 5; k++)
        lathe(
          ic,
          [-0.2 + k * 0.1, 0.145, (k % 2) * 0.1 - 0.05],
          [
            [0.03, 0],
            [0.02, 0.05],
            [0, 0.1 + (k % 2) * 0.05]
          ],
          '#eef9ff',
          6
        );
      put(ic, this.sinkIce, { shade: [0.7, 0.84, 1], line: '#5b86c4', alpha: 0.8, rim: 0.5 });
      this.dishGeo = dish;
    }
    buildFridge() {
      const R = this.root,
        g = T(),
        x = -1.8;
      box(g, [x, 0.83, -1.36], [0.68, 1.62, 0.62], PAL.mint, 0.05);
      put(g, R, { shade: [0.7, 0.78, 0.84] });
      this.door = group(R, x - 0.33, 0.62, -1.045);
      const d = T();
      box(d, [0.33, 0, 0.02], [0.66, 1.14, 0.05], '#a3d7c8', 0.03);
      box(d, [0.58, 0.18, 0.065], [0.026, 0.24, 0.03], PAL.cream, 0.01);
      put(d, this.door, { shade: [0.7, 0.78, 0.84] });
      const u = T();
      box(u, [x, 1.42, -1.025], [0.66, 0.4, 0.05], '#a3d7c8', 0.03);
      box(u, [x + 0.25, 1.4, -0.98], [0.026, 0.16, 0.03], PAL.cream, 0.01);
      put(u, R, { shade: [0.7, 0.78, 0.84] });
      const inn = T();
      box(inn, [x, 0.62, -1.055], [0.58, 1.04, 0.012], '#eaf7ff', 0.01);
      for (let k = 0; k < 3; k++) box(inn, [x, 0.34 + k * 0.28, -1.045], [0.56, 0.014, 0.014], '#bcd9ea', 0.003);
      put(inn, R, { shade: [1, 1, 1] }, true);
      // 문에 붙은 쪽지와 자석
      const memo = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#fff6c9';
        g.fillRect(16, 16, 224, 224);
        g.strokeStyle = '#d8b25a';
        g.lineWidth = 5;
        for (let i = 0; i < 4; i++) {
          g.beginPath();
          g.moveTo(44, 84 + i * 36);
          g.lineTo(212 - i * 22, 84 + i * 36);
          g.stroke();
        }
        g.fillStyle = PAL.persimmon;
        g.beginPath();
        g.arc(128, 30, 17, 0, 7);
        g.fill();
      });
      const m = plane(R, 0.19, 0.19, memo);
      m.position.set(x - 0.1, 1.44, -0.995);
      m.rotation.z = 0.08;
      this.tinted.push(m);
    }
    buildTable() {
      const R = this.root,
        x = (this.tx = 0.92),
        z = (this.tz = 1.2),
        g = T();
      box(g, [x, 0.7, z], [1.1, 0.05, 0.62], PAL.wood, 0.02);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, [x + a * 0.47, 0.345, z + b * 0.24], [0.06, 0.66, 0.06], PAL.woodD, 0.012);
      put(g, R, { shade: [0.78, 0.64, 0.72] });
      const cl = T();
      box(cl, [x, 0.728, z], [0.98, 0.008, 0.34], '#f7e6cf', 0.003);
      box(cl, [x, 0.7285, z - 0.155], [0.98, 0.009, 0.018], PAL.persimmon, 0.003);
      box(cl, [x, 0.7285, z + 0.155], [0.98, 0.009, 0.018], PAL.persimmon, 0.003);
      put(cl, R, {}, true);
      this.tableIce = group(R, x, 0.736, z);
      const ic = T();
      const rows = [],
        n = 26;
      const c0 = ic.vert([0, 0.004, 0], [0, 0], hex('#e4f5ff'), null, [0, 0.4, 0]);
      let prev = null,
        first = null;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283,
          r = 1 + 0.16 * Math.sin(k * 2.4) + 0.1 * Math.sin(k * 5.1),
          v = ic.vert([Math.cos(a) * 0.5 * r, 0.002, Math.sin(a) * 0.28 * r], [0, 0], hex('#bfe2fb'), null, [1, 0.4, 0]);
        if (prev != null) ic.tri(c0, v, prev);
        else first = v;
        prev = v;
      }
      ic.tri(c0, first, prev);
      for (let k = 0; k < 9; k++) {
        const a = k * 0.7,
          r = 0.8;
        lathe(
          ic,
          [Math.cos(a) * 0.46 * r, 0, Math.sin(a) * 0.25 * r],
          [
            [0.014, 0],
            [0.01, 0.025],
            [0, 0.05 + (k % 3) * 0.02]
          ],
          '#f2fbff',
          5
        );
      }
      put(ic, this.tableIce, { shade: [0.8, 0.9, 1], line: '#7ba6d8', alpha: 0.86, side: THREE.DoubleSide });
      this.bowls = [];
      for (let i = 0; i < 4; i++) {
        const o = group(R, x - 0.3 + i * 0.2, 0.735, z + 0.02 + (i % 2) * 0.03),
          q = T();
        lathe(
          q,
          [0, 0, 0],
          [
            [0, 0],
            [0.036, 0],
            [0.042, 0.01],
            [0.072, 0.055],
            [0.069, 0.058],
            [0.04, 0.02],
            [0, 0.016]
          ],
          '#f8fbff',
          24
        );
        lathe(
          q,
          [0, 0, 0],
          [
            [0.0705, 0.046],
            [0.0735, 0.053]
          ],
          '#7d9fd6',
          24
        );
        put(q, o, { side: THREE.DoubleSide });
        const s = new THREE.Mesh(new THREE.CircleGeometry(0.062, 24), new THREE.MeshBasicMaterial({ toneMapped: false }));
        s.rotation.x = -Math.PI / 2;
        s.position.y = 0.046;
        o.add(s);
        const bs = group(o, 0, 0.044, 0),
          b = T();
        lathe(
          b,
          [0, 0, 0],
          [
            [0.062, 0],
            [0.058, 0.028],
            [0.036, 0.06],
            [0, 0.074]
          ],
          '#eaf6ff',
          12
        );
        lathe(
          b,
          [0, 0.062, 0],
          [
            [0, 0],
            [0.016, 0.004],
            [0.018, 0.016],
            [0, 0.028]
          ],
          PAL.persimmon,
          10
        );
        put(b, bs, { shade: [0.74, 0.86, 1], line: '#5b86c4' });
        this.bowls.push({ o, s, bs });
        o.visible = false;
      }
    }
    buildPlant() {
      const R = this.root,
        x = 1.86,
        z = -1.3,
        st = T();
      box(st, [x, 0.28, z], [0.4, 0.52, 0.36], PAL.wood, 0.02);
      put(st, R, { shade: [0.78, 0.64, 0.72] });
      const p = T();
      lathe(
        p,
        [x, 0.55, z],
        [
          [0, 0],
          [0.085, 0],
          [0.115, 0.15],
          [0.125, 0.155],
          [0.125, 0.18],
          [0.105, 0.18],
          [0.1, 0.15],
          [0, 0.15]
        ],
        PAL.persimmon,
        24
      );
      put(p, R, { shade: [0.76, 0.6, 0.72], side: THREE.DoubleSide });
      this.leaves = group(R, x, 0.7, z);
      const l = T(),
        r = CK.rand(4);
      for (let k = 0; k < 13; k++) {
        const a = k * 2.4,
          up = 0.22 + r() * 0.22,
          o = 0.08 + r() * 0.13,
          tip = [Math.cos(a) * o * 1.7, up * 0.78, Math.sin(a) * o * 1.5];
        CK.lock(l, {
          pts: [[0, 0, 0], [Math.cos(a) * o * 0.4, up * 0.6, Math.sin(a) * o * 0.4], [Math.cos(a) * o, up, Math.sin(a) * o], tip],
          up: () => [0, 1, 0],
          width: t => 0.034 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)), 0.8),
          thick: 0.006,
          col: t => CK.mixc('#4f9a68', '#9ed27a', t),
          w: () => null,
          nt: 14
        });
      }
      put(l, this.leaves, { shade: [0.62, 0.74, 0.78], line: '#2f5a44', side: THREE.DoubleSide });
      this.flowers = [];
      for (let k = 0; k < 5; k++) {
        const a = k * 1.35,
          o = group(this.leaves, Math.cos(a) * 0.1, 0.3 + (k % 3) * 0.05, Math.sin(a) * 0.09),
          q = T();
        for (let i = 0; i < 5; i++) {
          const b = i * 1.2566;
          CK.ball(q, [Math.cos(b) * 0.017, 0, Math.sin(b) * 0.017], [0.014, 0.007, 0.014], { col: hex('#ff9fb2'), nt: 5, ns: 8 });
        }
        CK.ball(q, [0, 0.005, 0], 0.009, { col: hex('#ffe08a'), nt: 5, ns: 8 });
        put(q, o, {});
        this.flowers.push(o);
      }
      this.plantIce = group(R, x, 0.7, z);
      const ic = T();
      lathe(
        ic,
        [0, 0, 0],
        [
          [0.1, 0],
          [0.2, 0.12],
          [0.24, 0.28],
          [0.17, 0.44],
          [0.06, 0.54],
          [0, 0.56]
        ],
        '#cfeaff',
        9
      );
      put(ic, this.plantIce, { shade: [0.7, 0.84, 1], line: '#5b86c4', alpha: 0.62, rim: 0.6 });
      const c = T();
      lathe(
        c,
        [0, 0, 0],
        [
          [0, 0],
          [0.055, 0],
          [0.06, 0.09],
          [0.05, 0.1],
          [0, 0.1]
        ],
        PAL.mintD,
        18
      );
      tube(
        c,
        [
          [0.05, 0.03, 0],
          [0.12, 0.06, 0],
          [0.17, 0.115, 0]
        ],
        0.01,
        PAL.mintD
      );
      tube(
        c,
        [
          [-0.045, 0.085, 0],
          [-0.085, 0.14, 0],
          [0.0, 0.165, 0],
          [0.045, 0.095, 0]
        ],
        0.007,
        PAL.mintD
      );
      this.can = group(R, 0, 0, 0);
      put(c, this.can, { shade: [0.66, 0.76, 0.84] });
    }
    // 목표를 이루면 하나씩 걸리는 것들 (wish.js의 YH.DECOR)
    buildDecor() {
      const R = this.root,
        D = (this.decor = {});
      const mo = (D.mobile = group(R, 1.28, 2.52, -1.38)),
        rod = T();
      box(rod, [0, 0, 0], [0.62, 0.014, 0.014], PAL.wood, 0.004);
      put(rod, mo, {});
      this.flakes = [];
      for (let i = 0; i < 4; i++) {
        const y = [-0.2, -0.34, -0.26, -0.4][i],
          f = group(mo, -0.27 + i * 0.18, y, 0),
          st = T(),
          g = T();
        box(st, [0, -y / 2, 0], [0.004, -y, 0.004], '#ffffff', 0.001);
        put(st, f, { shade: [0.9, 0.92, 1] }, true);
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3,
            q = (r, b) => [Math.sin(a + b) * r, Math.cos(a + b) * r, 0];
          tube(g, [[0, 0, 0], q(0.03, 0), q(0.062, 0)], 0.0055, i % 2 ? '#bfe0ff' : '#f4faff', 6);
          for (const e of [-1, 1]) tube(g, [q(0.036, 0), q(0.047, e * 0.2), q(0.058, e * 0.34)], 0.0045, i % 2 ? '#bfe0ff' : '#f4faff', 6);
        }
        put(g, f, { shade: [0.8, 0.88, 1], line: '#6a86b8' });
        this.flakes.push(f);
      }
      const cu = (D.cushion = group(R, YH.SPOT.sun.x, 0.004, YH.SPOT.sun.z)),
        c = T();
      cu.rotation.y = 0.5;
      // 통통한 생선: 몸통과 꼬리의 반지름을 이어 붙인 납작한 방석
      const wide = u => (u < 0.74 ? 0.25 * Math.sqrt(Math.max(0, 1 - ((u - 0.36) / 0.4) ** 2)) + 0.03 : mix(0.075, 0.19, (u - 0.74) / 0.26));
      c.loft(
        26,
        18,
        (t, th) => {
          const w = wide(t) * (t < 0.02 ? 0.3 : 1),
            stripe = Math.abs(((t * 9) % 1) - 0.5) < 0.16 && t > 0.3 && t < 0.72;
          return {
            p: [-0.45 + t * 0.9, 0.024 + Math.sin(th) * 0.024 * (t > 0.74 ? 0.6 : 1), Math.cos(th) * w],
            col: hex(t > 0.74 ? '#e58a6a' : stripe ? '#f7b89c' : '#f39a78'),
            a: [1, 0, 0]
          };
        },
        { cap0: true, cap1: true }
      );
      lathe(
        c,
        [-0.33, 0.045, 0.07],
        [
          [0.02, 0],
          [0.018, 0.008],
          [0, 0.01]
        ],
        '#3a2c3c',
        12
      );
      put(c, cu, {});
      const li = (D.lights = group(R)),
        wire = T(),
        P = i => [-1.08 + i * 0.158, 1.885 - 0.045 * Math.abs(Math.sin((i * Math.PI) / 3)), -1.475];
      tube(
        wire,
        Array.from({ length: 13 }, (_, i) => P(i)),
        0.004,
        '#5b6b58',
        5
      );
      put(wire, li, {}, true);
      const bu = T();
      for (let i = 0; i < 13; i++) {
        const [x, y, z] = P(i),
          col = ['#ffd36b', '#ff9b6b', '#9fd8ff', '#b7f0a8'][i % 4];
        lathe(
          bu,
          [x, y - 0.045, z],
          [
            [0, 0],
            [0.012, 0.006],
            [0.017, 0.018],
            [0.012, 0.034],
            [0.006, 0.042],
            [0, 0.043]
          ],
          col,
          10,
          [1, 0.9, 0]
        );
      }
      put(bu, li, { line: '#a0663a' });
      // 서린이 크레파스로 그린 그림
      const fr = (D.frame = group(R, 2.36, 1.92, -1.68)),
        w = T();
      for (const [x, y, sx, sy] of [
        [0, 0.17, 0.5, 0.035],
        [0, -0.17, 0.5, 0.035],
        [-0.235, 0, 0.035, 0.34],
        [0.235, 0, 0.035, 0.34]
      ])
        box(w, [x, y, 0.012], [sx, sy, 0.03], PAL.wood, 0.006);
      put(w, fr, {});
      const art = canvasTex(256, 176, g => {
        g.fillStyle = '#fffaf0';
        g.fillRect(0, 0, 256, 176);
        g.lineCap = g.lineJoin = 'round';
        const ln = (col, lw, ...p) => {
          g.strokeStyle = col;
          g.lineWidth = lw;
          g.beginPath();
          p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
          g.stroke();
        };
        ln('#c2703a', 6, [20, 160], [22, 74], [128, 22], [236, 72], [236, 160], [18, 161]);
        const who = (x, hair, robe, cat) => {
          g.fillStyle = robe;
          g.beginPath();
          g.moveTo(x, 104);
          g.lineTo(x - 22, 154);
          g.lineTo(x + 22, 154);
          g.fill();
          g.fillStyle = hair;
          g.beginPath();
          g.arc(x, 90, 21, 0, 7);
          g.fill();
          if (cat) for (const e of [-1, 1]) ln(hair, 9, [x + e * 9, 78], [x + e * 15, 64], [x + e * 18, 80]);
          g.fillStyle = '#ffe3cf';
          g.beginPath();
          g.arc(x, 94, 14, 0, 7);
          g.fill();
          for (const e of [-1, 1]) ln('#3a2c3c', 4, [x + e * 6, 92], [x + e * 6, 94]);
          ln('#d9584a', 3, [x - 4, 100], [x, 102], [x + 4, 100]);
        };
        who(82, '#a9c6ef', '#5f86cf');
        who(134, '#c98b5c', '#8fc9b8');
        who(186, '#3a2f3c', '#e8a93a', true);
        ln('#7fb0e8', 4, [30, 26], [46, 42]);
        ln('#7fb0e8', 4, [46, 26], [30, 42]);
        ln('#7fb0e8', 4, [38, 22], [38, 46]);
        ln('#f07a45', 4, [222, 30], [214, 22], [206, 30], [214, 42], [222, 30]);
      });
      const a = plane(fr, 0.45, 0.31, art, { transparent: false });
      a.position.z = 0.006;
      this.decorate(0);
    }
    decorate(n) {
      for (const d of YH.DECOR) this.decor[d[1]].visible = n >= d[0];
    }
    buildWindow() {
      const R = this.root,
        x = (this.wx = 1.28),
        y = 1.98,
        z = -1.69,
        w = 1.0,
        h = 0.74;
      this.sky = canvasTex(256, 256, g => g.scale(1, 256 / 192));
      const s = plane(R, w, h, this.sky, { transparent: false });
      s.position.set(x, y, z);
      const f = T();
      for (const [cx, cy, sx, sy] of [
        [0, h / 2, w + 0.1, 0.055],
        [0, -h / 2, w + 0.14, 0.06],
        [-w / 2, 0, 0.055, h],
        [w / 2, 0, 0.055, h],
        [0, 0, 0.035, h]
      ])
        box(f, [x + cx, y + cy, z + 0.03], [sx, sy, 0.06], PAL.cream, 0.01);
      put(f, R, {});
      const cu = T();
      for (const q of [-1, 1]) {
        const rows = [];
        for (let i = 0; i <= 10; i++) {
          const row = [];
          for (let k = 0; k <= 16; k++) {
            const u = k / 16,
              wd = mix(0.27, 0.2, smooth(0, 0.8, i / 10));
            row.push(
              cu.vert(
                [x + q * (w / 2 + 0.06 - u * wd), y + h / 2 + 0.06 - (i / 10) * (h + 0.14), z + 0.085 + 0.012 * Math.sin(k * 1.9)],
                [u, i / 10],
                CK.mixc('#fbe3c4', '#f3b48a', i / 10),
                null,
                [0.8, 0.06 * Math.sin(k * 1.9), 0]
              )
            );
          }
          rows.push(row);
        }
        cu.grid(rows, q < 0);
      }
      tube(
        cu,
        [
          [x - w / 2 - 0.16, y + h / 2 + 0.075, z + 0.085],
          [x + w / 2 + 0.16, y + h / 2 + 0.075, z + 0.085]
        ],
        0.012,
        PAL.woodD
      );
      put(cu, R, { side: THREE.DoubleSide, shade: [0.84, 0.72, 0.78] });
      this.flakes = Array.from({ length: 26 }, () => [Math.random(), Math.random(), 0.4 + Math.random() * 0.8]);
      this.skyAt = 0;
      const lamp = T();
      lathe(
        lamp,
        [0, 0, 0],
        [
          [0.17, 0],
          [0.155, 0.05],
          [0.06, 0.13],
          [0.02, 0.15],
          [0, 0.15]
        ],
        PAL.persimmon,
        28
      );
      tube(
        lamp,
        [
          [0, 0.15, 0],
          [0, 0.9, 0]
        ],
        0.006,
        PAL.ink
      );
      this.lamp = group(R, 0.55, 2.12, 0.35);
      put(lamp, this.lamp, { side: THREE.DoubleSide, shade: [0.8, 0.6, 0.7] });
    }
    drawSky(day, night) {
      const c = this.sky.userData.c,
        g = c.getContext('2d'),
        w = 256,
        h = 192,
        q = g.createLinearGradient(0, 0, 0, h),
        A = night > 0.5 ? ['#28366f', '#6d7fc0'] : day > 0.6 ? ['#f2a97c', '#ffe1b8'] : ['#9fc6ee', '#e6f2fc'];
      q.addColorStop(0, A[0]);
      q.addColorStop(1, A[1]);
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = night > 0.5 ? '#4a5a9c' : '#c3d7ec';
      g.beginPath();
      g.moveTo(0, 150);
      g.quadraticCurveTo(60, 96, 120, 138);
      g.quadraticCurveTo(190, 92, 256, 140);
      g.lineTo(256, 192);
      g.lineTo(0, 192);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(0, 176);
      g.quadraticCurveTo(130, 150, 256, 178);
      g.lineTo(256, 192);
      g.lineTo(0, 192);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.95)';
      for (const f of this.flakes) {
        g.beginPath();
        g.arc(f[0] * w, f[1] * h, 1.3 + f[2] * 1.6, 0, 7);
        g.fill();
      }
      this.sky.needsUpdate = true;
    }
    buildFloorFx() {
      const n = YH.GW * YH.GH;
      this.fd = new Uint8Array(n * 4);
      const t = (this.ft = new THREE.DataTexture(this.fd, YH.GW, YH.GH, THREE.RGBAFormat));
      t.magFilter = t.minFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      const g = new THREE.PlaneGeometry(4.5, 3.0);
      g.rotateX(-Math.PI / 2);
      this.fm = new THREE.ShaderMaterial({
        uniforms: { data: { value: t }, amb: CK.light.amb, t: { value: 0 } },
        vertexShader:
          'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = vec2(position.x + 2.25, position.z + 1.5); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: FLOOR_F,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor
      });
      const m = new THREE.Mesh(g, this.fm);
      m.position.set(0, 0.004, 0.35);
      this.root.add(m);
      const sh = canvasTex(128, 128, g => {
        const q = g.createRadialGradient(64, 64, 6, 64, 64, 62);
        q.addColorStop(0, 'rgba(70,40,60,.50)');
        q.addColorStop(0.6, 'rgba(70,40,60,.30)');
        q.addColorStop(1, 'rgba(70,40,60,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, 128, 128);
      });
      this.blob = tex => {
        const b = plane(this.root, 0.74, 0.58, sh, { depthWrite: false });
        b.rotation.x = -Math.PI / 2;
        b.position.y = 0.006;
        return b;
      };
      const tb = plane(this.root, 1.5, 1.0, sh, { depthWrite: false });
      tb.rotation.x = -Math.PI / 2;
      tb.position.set(0.92, 0.005, 1.22);
      {
        const st = canvasTex(128, 128, g => {
          g.save();
          g.transform(1, 0, -0.28, 1, 24, 0);
          g.fillStyle = 'rgba(255,226,150,.42)';
          g.fillRect(10, 8, 44, 112);
          g.fillRect(60, 8, 44, 112);
          g.restore();
        });
        const q = plane(this.root, 1.15, 0.95, st, { depthWrite: false });
        q.rotation.x = -Math.PI / 2;
        q.position.set(1.62, 0.0035, 0.02);
        q.material.blending = THREE.AdditiveBlending;
        this.sunPatch = q;
      }
      this.shards = [];
      for (let i = 0; i < 5; i++) {
        const o = group(this.root),
          q = T(),
          r = CK.rand(i + 3);
        for (let k = 0; k < 6; k++) {
          const a = r() * 6.28,
            d = r() * 0.14,
            c = [Math.cos(a) * d, 0.012, Math.sin(a) * d],
            s = 0.022 + r() * 0.025;
          const v = [0, 1, 2].map(j =>
            q.vert(
              V.add(c, [Math.cos(a + j * 2.1) * s, j === 1 ? 0.025 : 0, Math.sin(a + j * 2.1) * s * 0.8]),
              [0, 0],
              hex(k % 2 ? '#ffffff' : '#dbe9f8'),
              null,
              [1, 0, 0]
            )
          );
          q.tri(v[0], v[2], v[1]);
        }
        put(q, o, { side: THREE.DoubleSide });
        o.visible = false;
        this.shards.push(o);
      }
    }
    buildSnowman() {
      const o = (this.snowman = group(this.root, 0.1, 0.872, -1.38)),
        g = T(),
        w = hex('#f4f9ff');
      CK.ball(g, [0, 0.055, 0], [0.072, 0.062, 0.07], { col: w, nt: 10, ns: 18 });
      CK.ball(g, [0, 0.15, 0], [0.052, 0.048, 0.05], { col: w, nt: 10, ns: 18 });
      for (const s of [-1, 1]) CK.ball(g, [s * 0.017, 0.16, 0.046], 0.0055, { col: hex(PAL.ink), nt: 5, ns: 8 });
      lathe(g, [0, 0, 0], [[0, 0]].concat([[0, 0]]), '#fff', 4);
      CK.ball(g, [0, 0.146, 0.058], [0.006, 0.006, 0.018], { col: hex(PAL.persimmon), nt: 5, ns: 8 });
      tube(
        g,
        [
          [-0.05, 0.108, 0.02],
          [0, 0.098, 0.052],
          [0.05, 0.108, 0.02]
        ],
        0.01,
        PAL.persimmon
      );
      lathe(
        g,
        [0, 0.188, 0],
        [
          [0.036, 0],
          [0.036, 0.006],
          [0.024, 0.008],
          [0.022, 0.035],
          [0, 0.036]
        ],
        PAL.navy,
        14
      );
      put(g, o, { shade: [0.76, 0.84, 1], line: '#5b76b4' });
    }
    buildProps() {
      const R = this.root;
      this.mop = group(R);
      const m = T();
      tube(
        m,
        [
          [0, 0.1, 0],
          [0, 0.7, 0],
          [0, 1.25, 0]
        ],
        0.012,
        PAL.wood
      );
      for (let k = 0; k < 11; k++) {
        const a = (k / 11) * 6.283;
        CK.lock(m, {
          pts: [
            [0, 0.15, 0],
            [Math.cos(a) * 0.05, 0.1, Math.sin(a) * 0.035],
            [Math.cos(a) * 0.11, 0.015, Math.sin(a) * 0.07]
          ],
          up: () => [Math.cos(a), 0.4, Math.sin(a)],
          width: 0.024,
          thick: 0.012,
          col: () => hex('#f3efe6'),
          w: () => null,
          nt: 6
        });
      }
      put(m, this.mop, {});
      this.mop.position.set(-1.28, 0, -1.02);
      this.mop.rotation.z = 0.12;
      this.mopRest = this.mop.position.clone();
      this.pop = group(R);
      const p = T();
      box(p, [0, 0.055, 0], [0.044, 0.085, 0.022], '#ffb07a', 0.012);
      box(p, [0, -0.012, 0], [0.01, 0.06, 0.006], '#f1d9ae', 0.002);
      put(p, this.pop, {});
      this.pop.visible = false;
      this.hold = group(R);
      const b = T();
      lathe(
        b,
        [0, 0, 0],
        [
          [0, 0],
          [0.036, 0],
          [0.042, 0.01],
          [0.072, 0.055],
          [0.069, 0.058],
          [0.04, 0.02],
          [0, 0.016]
        ],
        '#f8fbff',
        24
      );
      put(b, this.hold, { side: THREE.DoubleSide });
      this.holdSoup = new THREE.Mesh(new THREE.CircleGeometry(0.062, 24), new THREE.MeshBasicMaterial({ toneMapped: false }));
      this.holdSoup.rotation.x = -Math.PI / 2;
      this.holdSoup.position.y = 0.046;
      this.hold.add(this.holdSoup);
      this.hold.visible = false;
      this.fall = [];
      for (let i = 0; i < 3; i++) {
        const o = this.dishGeo(R, '#ffffff', 0, 0, 0, 0);
        o.visible = false;
        this.fall.push({ o, v: null });
      }
      this.can.visible = false;
    }
    // 떨어뜨린 그릇이 날아가는 모습
    toss(x, y, z, tx, tz, done) {
      const f = this.fall.find(q => !q.v) || this.fall[0],
        T0 = 0.55;
      f.o.visible = true;
      f.o.position.set(x, y, z);
      f.v = { t: 0, x, y, z, vx: (tx - x) / T0, vz: (tz - z) / T0, vy: (0 - y + 4.9 * T0 * T0) / T0, done, T: T0 };
    }
    buildParts() {
      const N = (this.N = 260);
      this.pp = new Float32Array(N * 3);
      this.pa = new Float32Array(N * 4);
      this.pc = new Float32Array(N * 3);
      this.ps = Array.from({ length: N }, () => ({ l: 0 }));
      this.pi = 0;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3));
      g.setAttribute('a', new THREE.BufferAttribute(this.pa, 4));
      g.setAttribute('tint', new THREE.BufferAttribute(this.pc, 3));
      const tex = canvasTex(512, 128, g => {
        const c = i => i * 128 + 64;
        let q = g.createRadialGradient(c(0), 64, 4, c(0), 64, 56);
        q.addColorStop(0, 'rgba(255,255,255,.95)');
        q.addColorStop(0.72, 'rgba(255,255,255,.75)');
        q.addColorStop(0.82, 'rgba(255,255,255,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, 128, 128);
        g.strokeStyle = '#fff';
        g.lineCap = 'round';
        g.save();
        g.translate(c(1), 64);
        g.lineWidth = 9;
        for (let k = 0; k < 6; k++) {
          g.rotate(Math.PI / 3);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -52);
          g.moveTo(0, -28);
          g.lineTo(15, -42);
          g.moveTo(0, -28);
          g.lineTo(-15, -42);
          g.stroke();
        }
        g.restore();
        g.fillStyle = '#fff';
        g.save();
        g.translate(c(2), 64);
        g.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4,
            r = k % 2 ? 13 : 54;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.fill();
        g.restore();
        g.save();
        g.translate(c(3), 64);
        g.beginPath();
        g.moveTo(0, 46);
        g.bezierCurveTo(-66, -4, -40, -56, 0, -24);
        g.bezierCurveTo(40, -56, 66, -4, 0, 46);
        g.fill();
        g.restore();
      });
      this.pm = new THREE.ShaderMaterial({
        uniforms: { map: { value: tex }, h: { value: 700 } },
        vertexShader:
          'attribute vec4 a; attribute vec3 tint; varying vec3 c; varying vec3 k; uniform float h; void main(){ c = tint; k = vec3(a.x, a.z, a.w); vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = a.y * h / max(.2, -p.z); }',
        fragmentShader:
          'uniform sampler2D map; varying vec3 c; varying vec3 k; void main(){ vec2 q = gl_PointCoord - .5; float s = sin(k.z), o = cos(k.z); q = mat2(o, -s, s, o) * q; if (abs(q.x) > .5 || abs(q.y) > .5) discard; vec4 t = texture2D(map, vec2((q.x + .5 + k.y) / 4., .5 - q.y)); float al = t.a * k.x; if (al < .01) discard; gl_FragColor = vec4(c * al, al); }',
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor
      });
      const m = new THREE.Points(g, this.pm);
      m.frustumCulled = false;
      m.renderOrder = 20;
      this.root.add(m);
      this.pg = g;
    }
    // kind: 0 김, 1 눈송이, 2 반짝임, 3 마음
    puff(kind, x, y, z, o) {
      o = o || {};
      const i = (this.pi = (this.pi + 1) % this.N),
        p = this.ps[i];
      Object.assign(p, {
        l: o.life || 1.2,
        L: o.life || 1.2,
        vx: o.vx || 0,
        vy: o.vy == null ? 0.2 : o.vy,
        vz: o.vz || 0,
        g: o.g || 0,
        s: o.size || 0.05,
        gr: o.grow || 0,
        k: kind,
        r: Math.random() * 6,
        vr: o.spin || 0,
        a: o.alpha == null ? 0.9 : o.alpha
      });
      this.pp.set([x, y, z], i * 3);
      const c = typeof o.col === 'string' ? hex(o.col) : o.col || [1, 1, 1];
      this.pc.set(c, i * 3);
    }
    burst(kind, x, y, z, n, o) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283,
          v = (o.v || 0.8) * (0.4 + Math.random() * 0.8);
        this.puff(
          kind,
          x,
          y,
          z,
          Object.assign({}, o, {
            vx: Math.cos(a) * v,
            vz: Math.sin(a) * v * 0.8,
            vy: (o.up || 0.5) * (0.3 + Math.random()),
            life: (o.life || 1.1) * (0.6 + Math.random() * 0.7),
            size: (o.size || 0.05) * (0.6 + Math.random() * 0.8)
          })
        );
      }
    }
    drawSoup(h) {
      const P = h.pot,
        k = [P.cook, P.burnt, P.full > 0].map(x => Math.round(+x * 6)).join();
      if (k === this.soupKey) return;
      this.soupKey = k;
      const c = this.soupTex.userData.c,
        g = c.getContext('2d'),
        m = CK.mixc('#e8d3a0', P.burnt ? '#4a3327' : '#e08a45', clamp(P.cook, 0, 1));
      this.soupCol = m;
      const css = v => `rgb(${v.map(x => (x * 255) | 0)})`;
      g.fillStyle = css(m);
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = css(CK.mixc(m, '#ffffff', 0.22));
      const r = CK.rand(6);
      for (let i = 0; i < 14; i++) {
        g.beginPath();
        g.arc(r() * 256, r() * 256, 4 + r() * 9, 0, 7);
        g.fill();
      }
      for (let i = 0; i < 9; i++) {
        const x = 40 + r() * 176,
          y = 40 + r() * 176;
        g.save();
        g.translate(x, y);
        g.rotate(r() * 6);
        if (i % 3 === 0) {
          g.fillStyle = '#fdf8ea';
          g.fillRect(-19, -15, 38, 30);
          g.fillStyle = '#e6d8bb';
          g.fillRect(-19, 9, 38, 6);
        } else if (i % 3 === 1) {
          g.strokeStyle = '#5fae5a';
          g.lineWidth = 7;
          g.beginPath();
          g.arc(0, 0, 11, 0, 7);
          g.stroke();
        } else {
          g.fillStyle = '#e86a3a';
          g.beginPath();
          g.arc(0, 0, 13, 0, 7);
          g.fill();
        }
        g.restore();
      }
      this.soupTex.needsUpdate = true;
    }
    // 매 프레임: 살림 상태를 그대로 옮김
    sync(h, dt, day) {
      this.flakes.forEach((f, i) => (f.rotation.y = Math.sin(this.t * (0.5 + i * 0.13) + i * 2) * 1.1));
      this.t += dt;
      const t = this.t,
        P = h.pot,
        ez = 1 - Math.exp(-dt * 8),
        vis = (o, k, s) => {
          const v = (o.userData.v = (o.userData.v || 0) + ((k > 0.02 ? 1 : 0) * Math.max(0.45, Math.min(1, k)) - (o.userData.v || 0)) * ez);
          o.visible = v > 0.03;
          o.scale.setScalar(Math.max(0.001, v) * (s || 1));
        };
      this.flame.visible = h.stove.on;
      if (h.stove.on) this.flame.scale.set(1, 0.85 + 0.25 * Math.sin(t * 23) * Math.sin(t * 17), 1);
      this.drawSoup(h);
      this.soup.visible = P.full > 0.05;
      this.soup.position.y = 0.035 + 0.085 * Math.min(1, P.full);
      vis(this.potIce, P.ice);
      if (P.ice > 0.05) this.soup.visible = false;
      const boil = h.stove.on && P.temp > 92 && P.ice <= 0;
      this.pot.position.x = this.sx + (boil ? Math.sin(t * 40) * 0.0012 : 0);
      this.soupM.scale.setScalar(boil ? 1 + 0.012 * Math.sin(t * 19) : 1);
      const steam = P.full > 0.05 && P.ice <= 0 ? clamp((P.temp - 55) / 45, 0, 1) : 0;
      if (Math.random() < steam * dt * 9)
        this.puff(0, this.sx + (Math.random() - 0.5) * 0.14, 1.1, this.sz + (Math.random() - 0.5) * 0.1, {
          vy: 0.28 + Math.random() * 0.14,
          vx: (Math.random() - 0.5) * 0.06,
          size: 0.055,
          grow: 0.07,
          life: 1.5,
          alpha: 0.42
        });
      if (P.over > 0.45 && Math.random() < dt * 22 * P.over)
        this.puff(0, this.sx + (Math.random() - 0.5) * 0.22, 1.085, this.sz + 0.1, {
          vy: 0.05,
          g: 0.5,
          vz: 0.05,
          size: 0.035,
          life: 0.5,
          alpha: 0.95,
          col: [1, 0.97, 0.9]
        });
      if (P.burnt && h.stove.on && Math.random() < dt * 20)
        this.puff(0, this.sx + (Math.random() - 0.5) * 0.1, 1.1, this.sz, {
          vy: 0.3 + Math.random() * 0.2,
          vx: 0.05 + Math.random() * 0.1,
          size: 0.1 + Math.random() * 0.07,
          grow: 0.16,
          life: 1.7,
          alpha: 0.34,
          col: [0.32, 0.28, 0.34]
        });
      this.dirty.forEach((o, i) => {
        o.visible = i < h.sink.dirty;
      });
      this.clean.forEach((o, i) => {
        o.visible = i < h.sink.clean;
      });
      vis(this.sinkIce, h.sink.ice > 0.2 ? 0.5 + h.sink.ice * 0.5 : 0);
      vis(this.tableIce, h.table.ice > 0.15 ? 0.4 + h.table.ice * 0.6 : 0);
      this.bowls.forEach((b, i) => {
        const q = h.table.bowls[i];
        b.o.visible = !!q;
        if (!q) {
          b.o.userData.x = null;
          return;
        }
        const x = this.tx - 0.3 + i * 0.2 - (q.slide || 0) * 0.55,
          sh = q.old;
        b.o.position.x = x;
        b.o.rotation.y = (q.slide || 0) * 3;
        b.bs.visible = !!q.frozen && !sh;
        b.s.visible = !q.frozen && !sh;
        if (b.s.visible) {
          const c = q.raw ? hex('#e6d6ae') : q.burnt ? hex('#54382b') : hex('#e08a45'),
            A = CK.light.amb.value;
          b.s.material.color.setRGB(c[0] * A.r, c[1] * A.g, c[2] * A.b, THREE.LinearSRGBColorSpace);
          if (q.temp > 42 && Math.random() < dt * 3) this.puff(0, x, 0.82, this.tz, { vy: 0.16, size: 0.03, grow: 0.05, life: 1.1, alpha: 0.4 });
        }
      });
      const w = clamp(h.plant.water / 0.5, 0.35, 1);
      this.leaves.scale.set(1 + (1 - w) * 0.15, mix(0.62, 1, w), 1 + (1 - w) * 0.15);
      this.leaves.rotation.z = Math.sin(t * 0.8) * 0.02;
      vis(this.plantIce, h.plant.ice > 0.12 ? 0.6 + h.plant.ice * 0.4 : 0);
      this.flowers.forEach((f, i) => {
        const k = clamp(h.plant.grow * 4 - i * 0.55, 0, 1);
        f.visible = k > 0.02;
        f.scale.setScalar(Math.max(0.001, k));
      });
      {
        const s = h.snowman,
          o = this.snowman,
          v = (o.userData.v = (o.userData.v || 0) + (s - (o.userData.v || 0)) * ez);
        o.visible = v > 0.04;
        const a = 0.55 + Math.min(1.1, v) * 0.9;
        o.scale.set(a * (1 + 0.25 * Math.max(0, 0.35 - v)), a * Math.min(1, 0.35 + v * 1.6), a);
      }
      for (let i = 0; i < h.cells.length; i++) {
        const c = h.cells[i],
          k = i * 4,
          a = this.fd[k],
          b = this.fd[k + 1];
        this.fd[k] = a + (clamp(c.wet, 0, 1) * 255 - a) * Math.min(1, ez * 1.2);
        this.fd[k + 1] = b + (clamp(c.ice, 0, 1) * 255 - b) * Math.min(1, ez * 1.2);
        this.fd[k + 3] = 255;
      }
      this.ft.needsUpdate = true;
      this.fm.uniforms.t.value = t;
      let n = 0;
      for (let i = 0; i < h.cells.length && n < 5; i++)
        if (h.cells[i].shard) {
          const [x, z] = YH.cellPos(i);
          this.shards[n].position.set(x, 0, z);
          this.shards[n].visible = true;
          n++;
        }
      for (; n < 5; n++) this.shards[n].visible = false;
      for (const f of this.fall)
        if (f.v) {
          const v = f.v;
          v.t += dt;
          f.o.position.set(v.x + v.vx * v.t, v.y + v.vy * v.t - 4.9 * v.t * v.t, v.z + v.vz * v.t);
          f.o.rotation.set(v.t * 7, 0, v.t * 9);
          if (v.t >= v.T) {
            f.o.visible = false;
            f.v = null;
            if (v.done) v.done();
            this.burst(2, v.x + v.vx * v.T, 0.06, v.z + v.vz * v.T, 7, { v: 1.1, up: 0.9, g: 3, size: 0.05, life: 0.5, col: [0.95, 0.97, 1] });
          }
        }
      for (const f of this.flakes) {
        f[1] += dt * 0.09 * f[2];
        f[0] += Math.sin(t + f[2] * 9) * dt * 0.02;
        if (f[1] > 1) {
          f[1] = 0;
          f[0] = Math.random();
        }
      }
      if ((this.skyAt -= dt) < 0) {
        this.skyAt = 0.12;
        this.drawSky(day == null ? 0.3 : day, this.night || 0);
      }
      for (let i = 0; i < this.N; i++) {
        const p = this.ps[i];
        if (p.l <= 0) {
          this.pa[i * 4] = 0;
          continue;
        }
        p.l -= dt;
        p.vy -= p.g * dt;
        const f = Math.exp(-dt * 1.4);
        p.vx *= f;
        p.vz *= f;
        this.pp[i * 3] += p.vx * dt;
        this.pp[i * 3 + 1] += p.vy * dt;
        this.pp[i * 3 + 2] += p.vz * dt;
        p.s += p.gr * dt;
        p.r += p.vr * dt;
        const u = p.l / p.L;
        this.pa.set([p.a * Math.min(1, u * 2.2) * Math.min(1, (1 - u) * 9 + 0.2), p.s, p.k, p.r], i * 4);
      }
      const A = this.pg.attributes;
      A.position.needsUpdate = A.a.needsUpdate = A.tint.needsUpdate = true;
      const am = CK.light.amb.value;
      for (const m of this.tinted) m.material.color.setRGB(am.r, am.g, am.b, THREE.LinearSRGBColorSpace);
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
