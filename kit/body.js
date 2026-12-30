// 몸과 얼굴: VRoid CC0 바탕(base-data.js)을 인물마다 다르게 빚어 뼈대와 함께 세웁니다.
(function (root) {
  'use strict';
  const CK = root.CK,
    V = CK.V,
    { clamp, mix, smooth } = CK,
    EYE = [0.0435, 1.4795];
  const dec = (s, T) => {
    const b = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'),
      u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return new T(u.buffer);
  };
  const canvas = (CK.canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  });
  CK.tex = (c, o) => {
    const t = new THREE.Texture(c);
    t.flipY = false;
    t.premultiplyAlpha = true;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 4;
    t.colorSpace = THREE.NoColorSpace;
    Object.assign(t, o);
    t.needsUpdate = true;
    return t;
  };

  // 빚기: 같은 바탕에서 키, 다리 길이, 얼굴 길이, 턱, 눈매를 바꿉니다
  const SHAPE = { leg: 1.085, head: 0.95, face: 1.05, jaw: 0.06, eye: 1, eyeTilt: 0, eyeGap: 0, shoulder: 1.03, neck: 1.06, hand: 0.9 };
  const shaper = s => {
    const lift = 0.92 * (s.leg - 1);
    return p => {
      let [x, y, z] = p,
        ax = Math.abs(x),
        sg = x < 0 ? -1 : 1;
      if (y > 1.36 && ax < 0.16) {
        const e = Math.exp(-((ax - EYE[0]) ** 2 / 0.0011 + (y - EYE[1]) ** 2 / 0.0009)) * smooth(-0.01, 0.03, z);
        const k = 1 + (s.eye - 1) * e;
        ax = EYE[0] + (ax - EYE[0]) * k;
        y = EYE[1] + (y - EYE[1]) * k;
        y += (ax - EYE[0]) * s.eyeTilt * e;
        ax += s.eyeGap * e;
        if (y < EYE[1]) y = EYE[1] + (y - EYE[1]) * mix(1, s.face, smooth(1.33, 1.385, y));
        ax *= 1 - s.jaw * smooth(1.475, 1.395, y) * smooth(-0.04, 0.03, z);
        const h = mix(1, s.head, smooth(1.35, 1.41, y));
        ax *= h;
        z = 0.0 + (z - 0.0) * h;
        y = 1.385 + (y - 1.385) * mix(1, s.head, smooth(1.385, 1.4, y));
      }
      if (y > 1.36 && ax > 0.08) ax = 0.08 + (ax - 0.08) * (1 - 0.42 * smooth(1.36, 1.4, y)); // 귀를 작게
      if (ax > 0.52) {
        const k = 1 - (1 - s.hand) * smooth(0.52, 0.56, ax);
        ax = 0.53 + (ax - 0.53) * k;
        y = 1.299 + (y - 1.299) * k;
        z = 0.01 + (z - 0.01) * k;
      }
      y += (s.neck - 1) * 0.08 * smooth(1.33, 1.4, y);
      ax *= mix(1, s.shoulder, smooth(0.05, 0.11, ax) * smooth(1.05, 1.2, y));
      y = y < 0.92 ? y * s.leg : y + lift;
      return [sg * ax, y, z];
    };
  };

  CK.Rig = class {
    constructor(shape) {
      const B = CK.BASE;
      this.shape = Object.assign({}, SHAPE, shape);
      const D = (this.warp = shaper(this.shape));
      this.bones = {};
      this.index = {};
      this.rest = {};
      this.list = [];
      this.root = new THREE.Bone();
      for (const [name, pa, x, y, z] of B.joints) this.addBone(name, pa < 0 ? null : B.joints[pa][0], D([x, y, z]));
    }
    addBone(name, parent, pos) {
      const b = new THREE.Bone();
      b.name = name;
      const q = parent ? this.rest[parent] : [0, 0, 0];
      b.position.set(pos[0] - q[0], pos[1] - q[1], pos[2] - q[2]);
      (parent ? this.bones[parent] : this.root).add(b);
      this.bones[name] = b;
      this.rest[name] = pos;
      this.index[name] = this.list.length;
      this.list.push(b);
      return b;
    }
    skeleton() {
      this.root.updateMatrixWorld(true);
      return (this.skel = new THREE.Skeleton(this.list));
    }
    geo() {
      const g = new CK.Geo(this.index);
      g.warp = this.warp;
      return g;
    }
    // 흔들리는 뼈 사슬. pts는 바탕 좌표
    chain(name, parent, pts) {
      const o = [];
      pts.forEach((p, i) => {
        const n = name + i;
        this.addBone(n, i ? name + (i - 1) : parent, this.warp(p));
        o.push(n);
      });
      return o;
    }
  };

  // 바탕 조각을 three 도형으로. morph는 필요한 꼭짓점만 CPU에서 더합니다
  const part = (rig, key, col, line) => {
    const q = CK.BASE.parts[key],
      D = rig.warp,
      n = q.n,
      P0 = Float32Array.from(dec(q.p, Int16Array), x => x / 18000),
      g = new THREE.BufferGeometry(),
      P = new Float32Array(n * 3),
      nr = dec(q.nr, Int8Array),
      N = new Float32Array(n * 3),
      uv = Float32Array.from(dec(q.uv, Uint16Array), x => x / 65535),
      w = Float32Array.from(dec(q.w, Uint8Array), x => x / 255),
      jt = dec(q.j, Uint8Array);
    for (let i = 0; i < n; i++) {
      P.set(D([P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]]), i * 3);
      N.set(V.norm([nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]]), i * 3);
      let s = 0;
      for (let k = 0; k < 4; k++) s += w[i * 4 + k];
      for (let k = 0; k < 4; k++) w[i * 4 + k] /= s;
    }
    const c = new Float32Array(n * 3),
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      c.set(col, i * 3);
      a.set([line == null ? 1 : line, 0, 0], i * 3);
    }
    const at = (k, d, s) => g.setAttribute(k, new THREE.BufferAttribute(d, s));
    at('position', P, 3);
    at('normal', N, 3);
    at('oNormal', N.slice(), 3);
    at('uv', uv, 2);
    at('color', c, 3);
    at('aux', a, 3);
    at('skinIndex', Uint16Array.from(jt), 4);
    at('skinWeight', w, 4);
    g.setIndex(new THREE.BufferAttribute(dec(q.i, Uint16Array), 1));
    const morph = {};
    if (q.m)
      for (const k in q.m) {
        const id = dec(q.m[k][0], Uint16Array),
          d = dec(q.m[k][1], Int16Array),
          o = new Float32Array(d.length);
        for (let i = 0; i < id.length; i++) {
          const v = id[i],
            t = D([P0[v * 3] + d[i * 3] / 180000, P0[v * 3 + 1] + d[i * 3 + 1] / 180000, P0[v * 3 + 2] + d[i * 3 + 2] / 180000]);
          for (let e = 0; e < 3; e++) o[i * 3 + e] = t[e] - P[v * 3 + e];
        }
        morph[k] = [id, o];
      }
    return { g, base: P.slice(), raw: P0, morph, n };
  };
  CK.part = part;

  const imgs = {};
  let ready = null;
  CK.load = loader =>
    (ready =
      ready ||
      Promise.all(
        Object.entries(CK.BASE.tex).map(async ([k, u]) => {
          imgs[k] = loader
            ? await loader(u)
            : await new Promise((ok, no) => {
                const i = new Image();
                i.onload = () => ok(i);
                i.onerror = no;
                i.src = u;
              });
        })
      ));
  const paint = (k, f) => {
    const im = imgs[k],
      c = canvas(im.width, im.height),
      g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    if (f) {
      const d = g.getImageData(0, 0, c.width, c.height),
        a = d.data;
      for (let i = 0; i < a.length; i += 4) f(a, i);
      g.putImageData(d, 0, 0);
    }
    return c;
  };
  // 피부색 바꾸기: 원래 그림의 명암만 남기고 새 색으로
  CK.skinTone = (k, s) => {
    const A = CK.hex(s.light).map(x => x * 255),
      B = CK.hex(s.deep).map(x => x * 255);
    const c = paint(k, (a, i) => {
      const t = clamp((238 - (a[i + 1] * 0.7 + a[i + 2] * 0.3)) / 110, 0, 1.25);
      for (let e = 0; e < 3; e++) a[i + e] = clamp(A[e] + (B[e] - A[e]) * t, 0, 255);
    });
    if (k === 'skin') {
      // 다문 입선: 멀리서도 웃는지 시무룩한지 보이게 가운데가 도톰한 선을 덧그립니다
      const g = c.getContext('2d'),
        w = c.width,
        x = 0.043 * w,
        y = 0.7563 * w,
        h = (s.lip == null ? 0.0036 : s.lip) * w;
      g.fillStyle = s.line;
      g.globalAlpha = 0.72;
      g.beginPath();
      g.moveTo(w / 2 - x, y);
      g.quadraticCurveTo(w / 2, y - h * 2.6, w / 2 + x, y);
      g.quadraticCurveTo(w / 2, y + h * 2.6, w / 2 - x, y);
      g.fill();
      g.globalAlpha = 1;
    }
    return c;
  };
  CK.inked = (k, dark, mid, bold) => {
    const A = CK.hex(dark),
      B = CK.hex(mid);
    return paint(k, (a, i) => {
      const t = a[i] / 255;
      for (let e = 0; e < 3; e++) a[i + e] = (A[e] + (B[e] - A[e]) * t * t) * 255;
      if (bold) a[i + 3] = Math.min(255, a[i + 3] * bold);
    });
  };
  CK.baseImage = k => imgs[k];

  // 눈동자. 가운데 무늬는 인물마다 다르게 그립니다
  CK.drawIris = o => {
    const c = canvas(1024, 512),
      g = c.getContext('2d');
    for (const [cx, side] of [
      [256, -1],
      [768, 1]
    ]) {
      g.save();
      g.translate(cx, 256);
      const rx = 119,
        ry = 136,
        el = (x, y, a, b, r) => {
          g.beginPath();
          g.ellipse(x, y, a, b, r || 0, 0, 7);
        };
      el(0, 0, rx, ry);
      g.save();
      g.clip();
      let q = g.createLinearGradient(0, -ry, 0, ry);
      q.addColorStop(0, o.top);
      q.addColorStop(0.34, o.top);
      q.addColorStop(0.62, o.mid);
      q.addColorStop(1, o.low);
      g.fillStyle = q;
      g.fillRect(-140, -140, 280, 280);
      // 아래쪽에 고인 빛과 가는 결
      q = g.createRadialGradient(0, ry * 0.62, 6, 0, ry * 0.5, rx * 1.02);
      q.addColorStop(0, o.glow);
      q.addColorStop(0.35, o.glow + 'aa');
      q.addColorStop(1, o.glow + '00');
      g.fillStyle = q;
      g.fillRect(-140, -140, 280, 280);
      g.lineCap = 'round';
      for (let k = 0; k < 40; k++) {
        const a = (k / 40) * 6.283,
          r0 = 46,
          r1 = 74 + ((k * 37) % 23);
        g.strokeStyle = Math.sin(a) > -0.1 ? 'rgba(255,255,255,.20)' : 'rgba(255,255,255,.09)';
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 1.14);
        g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 1.14);
        g.stroke();
      }
      if (o.pattern) o.pattern(g, rx, ry);
      q = g.createRadialGradient(0, 0, 4, 0, 0, 44);
      q.addColorStop(0, o.pupil);
      q.addColorStop(0.78, o.pupil);
      q.addColorStop(1, o.pupil + '00');
      g.save();
      g.scale(0.86, 1.16);
      g.fillStyle = q;
      el(0, 0, 46, 46);
      g.fill();
      g.restore();
      q = g.createLinearGradient(0, -ry, 0, ry * 0.05);
      q.addColorStop(0, o.ring + 'f2');
      q.addColorStop(0.45, o.ring + '99');
      q.addColorStop(1, o.ring + '00');
      g.fillStyle = q;
      g.fillRect(-140, -140, 280, 170);
      g.strokeStyle = o.rimC || 'rgba(255,255,255,.55)';
      g.lineWidth = 7;
      g.beginPath();
      g.ellipse(0, 0, rx - 17, ry - 17, 0, 0.35, 2.8);
      g.stroke();
      g.restore();
      g.lineWidth = 12;
      g.strokeStyle = o.ring;
      el(0, 0, rx - 5, ry - 5);
      g.stroke();
      g.fillStyle = '#fff';
      el(-40, -56, 36, 30, -0.4);
      g.fill();
      g.globalAlpha = 0.95;
      el(46, 60, 17, 15, -0.4);
      g.fill();
      g.globalAlpha = 0.75;
      el(-4, -92, 12, 8);
      g.fill();
      g.globalAlpha = 0.6;
      el(-56, 40, 8, 11);
      g.fill();
      g.restore();
    }
    return c;
  };
  const drawWhite = () => {
    const c = canvas(512, 256),
      g = c.getContext('2d');
    g.fillStyle = '#f4f5fc';
    g.fillRect(0, 0, 512, 256);
    const q = g.createLinearGradient(0, 100, 0, 170);
    q.addColorStop(0, '#a9aed0');
    q.addColorStop(0.45, '#cfd4ea');
    q.addColorStop(1, '#f4f5fc');
    g.fillStyle = q;
    g.fillRect(0, 0, 512, 170);
    return c;
  };
  // 볼 붉힘(r), 볼 빗금(g), 이마 그늘(b)
  const drawDeco = () => {
    const c = canvas(512, 512),
      g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 512, 512);
    g.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) {
      const x = 256 + s * 98,
        y = 342;
      g.save();
      g.translate(x, y);
      g.scale(1.45, 0.8);
      const q = g.createRadialGradient(0, 0, 2, 0, 0, 36);
      q.addColorStop(0, '#d00000');
      q.addColorStop(0.5, '#900000');
      q.addColorStop(1, '#000000');
      g.fillStyle = q;
      g.fillRect(-40, -40, 80, 80);
      g.restore();
      g.strokeStyle = '#00ff00';
      g.lineWidth = 2.4;
      g.lineCap = 'round';
      for (let k = -1; k <= 1; k++) {
        g.beginPath();
        g.moveTo(x + k * 12 + 4, y - 8);
        g.lineTo(x + k * 12 - 4, y + 8);
        g.stroke();
      }
    }
    const q = g.createLinearGradient(0, 170, 0, 300);
    q.addColorStop(0, '#0000ff');
    q.addColorStop(1, '#000000');
    g.fillStyle = q;
    g.fillRect(0, 0, 512, 300);
    g.globalCompositeOperation = 'source-over';
    return c;
  };

  // 표정 값을 얼굴에 옮기는 손잡이. 어느 얼굴이든 같은 이름을 씁니다
  CK.FACE = {
    blinkL: 0,
    blinkR: 0,
    joyL: 0,
    joyR: 0,
    wide: 0,
    eyeAngry: 0,
    eyeSad: 0,
    cross: 0,
    browAngry: 0,
    browSad: 0,
    browJoy: 0,
    browUp: 0,
    A: 0,
    I: 0,
    U: 0,
    E: 0,
    O: 0,
    up: 0,
    down: 0,
    grin: 0,
    wave: 0,
    gasp: 0,
    gazeX: 0,
    gazeY: 0,
    blush: 0,
    hatch: 0,
    gloom: 0,
    iris: 1
  };
  const MORPH = {
    blinkL: 'EYE_Close_L',
    blinkR: 'EYE_Close_R',
    joyL: 'EYE_Joy_L',
    joyR: 'EYE_Joy_R',
    wide: 'EYE_Surprised',
    eyeAngry: 'EYE_Angry',
    eyeSad: 'EYE_Sorrow',
    browAngry: 'BRW_Angry',
    browSad: 'BRW_Sorrow',
    browJoy: 'BRW_Joy',
    browUp: 'BRW_Surprised',
    A: 'MTH_A',
    I: 'MTH_I',
    U: 'MTH_U',
    E: 'MTH_E',
    O: 'MTH_O',
    up: 'MTH_Fun',
    down: 'MTH_Angry',
    grin: 'MTH_Joy',
    wave: 'MTH_Sorrow',
    gasp: 'MTH_Surprised',
    cross: 'EYE_Extra',
    cross2: 'EXTRA_On'
  };

  CK.VFace = class {
    constructor(rig, spec, group) {
      this.rig = rig;
      const tone = spec.skin,
        S = this;
      this.parts = [];
      this.last = '';
      const add = (key, mat, o) => {
        o = o || {};
        const p = part(rig, key, [1, 1, 1], o.line);
        p.key = key;
        p.mesh = CK.mesh(p.g, mat, rig.skel, group);
        p.mesh.renderOrder = o.order || 0;
        if (o.line) CK.mesh(p.g, mat.outline(), rig.skel, group);
        S.parts.push(p);
        return p;
      };
      const skinMat = (this.skinMat = CK.toon({
        map: CK.tex(CK.skinTone('skin', tone)),
        tint: 1,
        deco: CK.tex(drawDeco(), { premultiplyAlpha: false }),
        blush: tone.blush,
        shade: tone.shade,
        line: tone.line,
        edge: -0.12,
        soft: 0.03,
        rim: 0.3
      }));
      CK.stencil(skinMat, 1);
      this.decoA = skinMat.u.decoA.value;
      const skin = add('skin', skinMat, { line: 0.8 });
      this.softNormals(skin);
      add('mouth', CK.toon({ map: CK.tex(paint('mouth')), tint: 1, rim: 0, edge: -2, side: THREE.DoubleSide }));
      add('white', CK.stencil(CK.toon({ map: CK.tex(drawWhite()), tint: 1, rim: 0, edge: -2, side: THREE.DoubleSide }), 1));
      const iris = CK.tex(CK.drawIris(spec.iris)),
        line = CK.tex(CK.inked('line', spec.lash, spec.lashMid || spec.lash, 1.6)),
        lash = CK.tex(CK.inked('lash', spec.lash, spec.lashMid || spec.lash, 1.5)),
        brow = CK.tex(CK.inked('brow', spec.brow, spec.brow, 3)),
        ex = CK.tex(paint('extra'));
      add('iris', CK.layer({ map: iris }), { order: 2 });
      add('line', CK.layer({ map: line }), { order: 3 });
      add('lash', CK.layer({ map: lash }), { order: 4 });
      add('brow', CK.layer({ map: brow }), { order: 5 });
      add('extra', CK.layer({ map: ex }), { order: 6 });
      if (spec.through !== 0) {
        for (const [k, t] of [
          ['line', line],
          ['brow', brow]
        ]) {
          const q = add(k, CK.layer({ map: t, push: 0.035, alpha: (spec.through || 0.45) * (k === 'brow' ? 1.6 : 1) }), { order: 8 });
          if (k === 'line') S.thruLine = q.mesh;
        }
      }
      this.irisK = spec.iris.scale || 1;
      this.eyeC = {};
      {
        const ip = this.parts.find(q => q.key === 'iris');
        for (const s of ['L', 'R']) {
          let c = [0, 0],
            n = 0;
          for (let i = 0; i < ip.n; i++)
            if (ip.base[i * 3] > 0 === (s === 'L')) {
              c[0] += ip.base[i * 3];
              c[1] += ip.base[i * 3 + 1];
              n++;
            }
          const r = rig.rest[s + '_FaceEye'],
            b = rig.bones[s + '_FaceEye'];
          this.eyeC[s] = { d: [c[0] / n - r[0], c[1] / n - r[1]], p: b.position.clone() };
        }
      }
      this.now = Object.assign({}, CK.FACE);
      this.apply(this.now);
    }
    // 얼굴 그늘이 코와 볼에서 얼룩지지 않도록 법선을 둥글게
    softNormals(p) {
      const N = p.g.attributes.normal,
        P = p.g.attributes.position,
        h = this.rig.rest.Head;
      for (let i = 0; i < p.n; i++) {
        const x = P.getX(i),
          y = P.getY(i),
          z = P.getZ(i),
          s = V.norm([x * 1.15, (y - h[1] - 0.085) * 0.55, z + 0.02]),
          n = [N.getX(i), N.getY(i), N.getZ(i)],
          k = 0.82 * smooth(0.1, 0.06, Math.abs(x)),
          m = V.norm(V.lerp(n, s, k));
        N.setXYZ(i, m[0], m[1], m[2]);
      }
    }
    apply(e) {
      const v = {};
      for (const k in MORPH) {
        let x = k === 'cross2' ? e.cross : e[k];
        if (/^(blink|joy|wide|eye)/.test(k)) x *= 1 - e.cross;
        v[MORPH[k]] = x;
      }
      const sum = e.blinkL + e.joyL;
      if (sum > 1) {
        v.EYE_Close_L /= sum;
        v.EYE_Joy_L /= sum;
      }
      const s2 = e.blinkR + e.joyR;
      if (s2 > 1) {
        v.EYE_Close_R /= s2;
        v.EYE_Joy_R /= s2;
      }
      const sig = Object.values(v)
        .map(x => Math.round(x * 100))
        .join();
      if (sig !== this.last) {
        this.last = sig;
        for (const p of this.parts) {
          const A = p.g.attributes.position,
            a = A.array;
          a.set(p.base);
          for (const k in v) {
            const w = v[k],
              m = p.morph[k];
            if (!m || Math.abs(w) < 0.004) continue;
            const id = m[0],
              d = m[1];
            for (let i = 0; i < id.length; i++) {
              const j = id[i] * 3;
              a[j] += d[i * 3] * w;
              a[j + 1] += d[i * 3 + 1] * w;
              a[j + 2] += d[i * 3 + 2] * w;
            }
          }
          A.needsUpdate = true;
        }
      }
      for (const s of ['L', 'R']) {
        const b = this.rig.bones[s + '_FaceEye'];
        b.rotation.set(clamp(-e.gazeY, -1, 1) * 0.14, clamp(e.gazeX, -1, 1) * 0.24, 0);
        const k = e.iris * this.irisK,
          q = this.eyeC[s];
        b.scale.set(k, k, 1);
        b.position.set(q.p.x + q.d[0] * (1 - k), q.p.y + q.d[1] * (1 - k), q.p.z);
      }
      if (this.thruLine) this.thruLine.visible = e.cross < 0.4 && e.blinkL + e.joyL < 1.6; // 질끈 감은 눈 뒤로 원래 눈 선이 비치지 않게
      this.decoA.set(e.blush, e.hatch, e.gloom);
    }
  };
  // 몸 피부. spec.socks: 색 또는 { y, color, band }, spec.tuck(p): 옷 속에 숨은 살을 안으로 물리는 깊이(바탕 좌표), spec.cut(p)가 참이면 그 살을 지움(신발 속 발 등)
  CK.skinBody = (rig, spec, group) => {
    const p = part(rig, 'body', [1, 1, 1], 0.8),
      m = CK.toon({
        map: CK.tex(CK.skinTone('body', spec.skin)),
        tint: 1,
        shade: spec.skin.shade,
        line: spec.skin.line,
        edge: 0.02,
        soft: 0.03,
        rim: 0.3,
        flat: 1
      }),
      P = p.g.attributes.position,
      N = p.g.attributes.normal,
      A = p.g.attributes.aux,
      C = p.g.attributes.color,
      h = rig.rest.Head,
      so = typeof spec.socks === 'string' ? { y: 0.19, color: spec.socks } : spec.socks;
    for (let i = 0; i < p.n; i++) {
      const y = P.getY(i),
        q = p.raw.subarray(i * 3, i * 3 + 3);
      if (y > h[1] - 0.07 && Math.abs(P.getX(i)) < 0.1) A.setXYZ(i, y > h[1] - 0.02 ? 0 : 0.7, -0.9 * smooth(h[1] - 0.055, h[1] - 0.012, y), 0);
      if (so && q[1] < so.y) {
        A.setZ(i, 1);
        C.setXYZ(i, ...CK.hex(so.color));
        const f = so.fat || 0;
        P.setXYZ(i, P.getX(i) + N.getX(i) * f, y + N.getY(i) * f, P.getZ(i) + N.getZ(i) * f);
      }
      // 몸판에 덮인 살은 몸판과 같은 뼈를 따라가야 팔을 들어도 옷 밖으로 나오지 않습니다. spec.hold(p)는 그 정도(0~1)
      const hd = spec.hold ? spec.hold(q) : 0;
      if (hd > 0.01) {
        const S = p.g.attributes.skinIndex,
          W = p.g.attributes.skinWeight,
          m = {};
        for (let k = 0; k < 4; k++) {
          const j = S.array[i * 4 + k];
          m[j] = (m[j] || 0) + W.array[i * 4 + k] * (1 - hd);
        }
        let sum = 0;
        const B = CK.bodyW(q[1]).filter(b => b[1] > 0);
        for (const b of B) sum += b[1];
        for (const b of B) m[rig.index[b[0]]] = (m[rig.index[b[0]]] || 0) + (b[1] / sum) * hd;
        const L = Object.entries(m)
            .sort((x, y) => y[1] - x[1])
            .slice(0, 4),
          t = L.reduce((n, x) => n + x[1], 0);
        for (let k = 0; k < 4; k++) {
          S.array[i * 4 + k] = L[k] ? +L[k][0] : 0;
          W.array[i * 4 + k] = L[k] ? L[k][1] / t : 0;
        }
      }
      const k = spec.tuck ? spec.tuck(q) : 0;
      if (k) {
        P.setXYZ(i, P.getX(i) - N.getX(i) * k, y - N.getY(i) * k, P.getZ(i) - N.getZ(i) * k);
        A.setX(i, 0);
      }
    }
    if (spec.cut) {
      const I = p.g.index.array,
        J = [];
      for (let t = 0; t < I.length; t += 3)
        if (![I[t], I[t + 1], I[t + 2]].every(v => spec.cut(p.raw.subarray(v * 3, v * 3 + 3)))) J.push(I[t], I[t + 1], I[t + 2]);
      p.g.setIndex(J);
    }
    CK.pair(p.g, m, rig.skel, group);
    return p;
  };
})(typeof self !== 'undefined' ? self : globalThis);
