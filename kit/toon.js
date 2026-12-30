// 만화풍 칠하기: 두 톤 그림자, 색 있는 외곽선, 머리 윤기 띠, 치마 흔들림
(function (root) {
  'use strict';
  const CK = root.CK;
  // 모든 인물과 물건이 함께 쓰는 빛
  CK.light = {
    dir: { value: new THREE.Vector3(0.45, 0.62, 0.75).normalize() },
    amb: { value: new THREE.Color(1, 1, 1) },
    rim: { value: new THREE.Color(1, 1, 1) },
    res: { value: new THREE.Vector2(1280, 720) },
    px: { value: 1.6 }
  };
  const VERT = `
    attribute vec3 aux, oNormal; attribute vec3 color;
    varying vec3 vN, vC, vA, vW, vH; varying vec2 vUv;
    uniform vec2 res; uniform float px; uniform vec3 dir;
    #ifdef HEAD
      uniform mat4 headInv;
    #endif
    #ifdef CLOTHY
      uniform vec4 sk0; uniform vec4 sk1; uniform vec4 legL, legR; uniform float skT;
      // sk0: 허리 높이, 밑단 높이, 허리가 내려간 만큼, 퍼짐   sk1: 밑단 흔들림 xz, 비틀림, 바람
      vec3 cloth(vec3 p){ float t = clamp((sk0.x - p.y) / (sk0.x - sk0.y), 0., 1.), e = t * t * (1.6 - .6 * t);
        float a = sk1.z * e, c = cos(a), s = sin(a); p.xz = mat2(c, -s, s, c) * p.xz; float r = length(p.xz), ang = atan(p.x, p.z);
        p.xz *= 1. + sk0.w * e * .9; p.xz += sk1.xy * e; p.xz *= 1. + e * .025 * sin(ang * 5. + skT * 1.7) * (.35 + sk1.w);
        p.y += sk0.z * smoothstep(0., 1., t) * (1. - .0 * t); p.y += e * .018 * sk1.w * sin(ang * 3. - skT * 3.);
        for (int i = 0; i < 2; i++) { vec4 L = i == 0 ? legL : legR; vec2 d = p.xz - L.xz; float q = exp(-dot(d, d) / .012) * smoothstep(0., .45, t); p.z += q * L.w; }
        return p; }
    #endif
    #ifdef USE_SKINNING
      uniform mat4 bindMatrix, bindMatrixInverse; uniform highp sampler2D boneTexture; uniform float bs;
      vec4 bt(float i, float k){ float n = i * 4. + k, y = floor((n + .5) / bs); return texture2D(boneTexture, vec2((n - y * bs + .5) / bs, (y + .5) / bs)); }
      mat4 bone(float i){ return mat4(bt(i, 0.), bt(i, 1.), bt(i, 2.), bt(i, 3.)); }
    #endif
    void main(){
      vUv = uv; vC = color; vA = aux; vec3 transformed = position; 
      #ifdef OUTLINE
        vec3 objectNormal = oNormal;
      #else
        vec3 objectNormal = normal;
      #endif
      #ifdef CLOTHY
        transformed = cloth(position);
      #endif
      #ifdef USE_SKINNING
        mat4 sm = skinWeight.x * bone(skinIndex.x) + skinWeight.y * bone(skinIndex.y) + skinWeight.z * bone(skinIndex.z) + skinWeight.w * bone(skinIndex.w);
        sm = bindMatrixInverse * sm * bindMatrix; transformed = (sm * vec4(transformed, 1.)).xyz; objectNormal = mat3(sm) * objectNormal;
      #endif
      vec4 wp = modelMatrix * vec4(transformed, 1.); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * objectNormal);
      #ifdef HEAD
        vH = (headInv * wp).xyz;
      #endif
      vec4 mv = viewMatrix * wp; gl_Position = projectionMatrix * mv;
      #ifdef OUTLINE
        vec3 n = normalize(mat3(viewMatrix) * vN); vec2 k = (projectionMatrix * vec4(n, 0.)).xy; float l = length(k); 
        float far = clamp(1.5 / max(.2, -mv.z), .28, 1.35);
        gl_Position.xy += k / max(l, 1e-4) * min(1., l) * px * far * aux.x * 2. / res * gl_Position.w;
        gl_Position.z += .0006 * gl_Position.w;
      #endif
      #ifdef HSHADOW
        vec3 lv = normalize(mat3(viewMatrix) * dir); vec4 s = mv; s.xyz += vec3(-lv.x * .010, -.010 - .006 * lv.y, 0.); gl_Position = projectionMatrix * s; s.z += .05; vec4 q = projectionMatrix * s; gl_Position.z = q.z / q.w * gl_Position.w;
      #endif
      #ifdef THROUGH
        vec4 q = projectionMatrix * (mv + vec4(0., 0., THROUGH, 0.)); gl_Position.z = q.z / q.w * gl_Position.w;
      #endif
    }`;
  const FRAG = `
    varying vec3 vN, vC, vA, vW, vH; varying vec2 vUv;
    uniform vec3 dir; uniform vec3 amb, rim, shade, lineC, glow; uniform float soft, edge, shine, alpha, rimW;
    #ifdef MAP
      uniform sampler2D map;
    #endif
    #ifdef DECO
      uniform sampler2D deco; uniform vec3 decoA, blushC;
    #endif
    #ifdef FACE
      uniform sampler2D face; uniform vec4 faceBox;
    #endif
    #ifdef HAIR
      uniform vec3 shineC, strand;
    #endif
    void main(){
      vec3 base = vC;
      #ifdef MAP
        vec4 m = texture2D(map, vUv);
        #ifdef TINT
          base = m.rgb;
          #ifdef FLAT
            base = mix(base, vC, step(.5, vA.z));
          #endif
          #ifdef DECO
            vec3 dq = texture2D(deco, vUv).rgb; base = mix(base, blushC, dq.r * decoA.x); base = mix(base, blushC * .82, dq.g * decoA.y); base = mix(base, base * vec3(.62, .72, .98), dq.b * decoA.z);
          #endif
        #else
          base = base * (1. - m.a) + m.rgb;
        #endif
      #endif
      #ifdef OUTLINE
        if (vA.x < .02) discard;
        gl_FragColor = vec4(mix(base * base * .34, lineC, .45) * amb + glow * .25, 1.);
      #else
      vec3 N = normalize(vN); 
      #ifndef SIDE_FIX
        if (!gl_FrontFacing) N = -N;
      #endif
      vec3 Vw = normalize(cameraPosition - vW); float d = dot(N, dir) + vA.y;
      float lit = smoothstep(edge - soft, edge + soft, d);
      vec3 col = mix(base * shade, base, lit);
      #ifdef HAIR
        vec3 h = normalize(vH - vec3(0., .0, 0.)); vec3 vh = Vw; float el = asin(clamp(h.y, -1., 1.)), zig = (abs(vUv.x - .5) * 2.); 
        // 머릿결: 가닥마다 다른 가는 결과, 가장자리로 갈수록 짙은 색
        float hid = floor(vA.z + .5), r1 = fract(sin(hid * 78.233) * 437.585), su = vUv.x * (9. + 4. * r1) + r1 * 20. + sin(vUv.y * 5. + r1 * 9.) * .5, st = sin(su) * .5 + sin(su * 2.3 + r1 * 5.) * .5;
        float thin = smoothstep(.62, .95, st) * smoothstep(.02, .25, vUv.y) * (1. - .5 * smoothstep(.85, 1., vUv.y)), wide = smoothstep(.55, 1., abs(vUv.x * 2. - 1.));
        float near = clamp(1.25 - .22 * length(cameraPosition - vW), .30, 1.); col = mix(col, col * strand, clamp(thin * .75 + wide * .55, 0., 1.) * near); col = mix(col, col * 1.06, smoothstep(.55, .95, -st) * lit);
        float jitter = fract(sin(hid * 12.9898) * 437.585) - .5;
        float ctr = .74 + vh.y * .35 + jitter * .055 - zig * .045, wid = (.062 + .030 * r1) * (1. - .75 * zig * zig) + .006;
        float band = smoothstep(wid, wid * .30, abs(el - ctr)) * smoothstep(.0, .35, dot(N, Vw)) * step(.0, vA.y + .1);
        band += .6 * smoothstep(wid * .3, wid * .1, abs(el - ctr + .15)) * smoothstep(.3, .6, dot(N, Vw)) * step(.0, vA.y + .1);
        col = mix(col, shineC, clamp(band, 0., 1.) * shine * (.45 + .55 * lit));
      #endif
      float f = 1. - max(0., dot(N, Vw)); col += rim * smoothstep(1. - rimW, 1. - rimW * .55, f) * (.35 + .65 * lit) * .17 * step(.001, rimW);
      col = col * amb + glow;
      #ifdef FACE
        if (vA.z > .5) { vec2 q = (vH.xy - faceBox.xy) / faceBox.zw; if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) { vec4 t = texture2D(face, q); col = col * (1. - t.a) + t.rgb * mix(vec3(1.), amb, .85); } }
      #endif
      gl_FragColor = vec4(col, alpha);
      #endif
    }`;
  const THR = `
    varying vec3 vN, vC, vA, vW, vH; varying vec2 vUv; uniform sampler2D face; uniform vec4 faceBox; uniform vec3 amb; uniform float alpha;
    void main(){ if (vA.z < .5) discard; vec2 q = (vH.xy - faceBox.xy) / faceBox.zw; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) discard; vec4 t = texture2D(face, q); gl_FragColor = vec4(t.rgb * amb * alpha, t.a * alpha); }`;
  const c3 = v => {
    const a = typeof v === 'string' ? CK.hex(v) : v;
    return new THREE.Color().setRGB(a[0], a[1], a[2], THREE.LinearSRGBColorSpace);
  };
  CK.c3 = c3;
  // o: shade 그림자 곱, soft 경계 부드러움, edge 경계 위치, map, face, hair, cloth(uniform 묶음), side
  CK.toon = o => {
    o = o || {};
    const L = CK.light,
      u = {
        dir: L.dir,
        amb: o.amb || L.amb,
        rim: L.rim,
        res: L.res,
        px: L.px,
        shade: { value: c3(o.shade || [0.72, 0.74, 0.88]) },
        lineC: { value: c3(o.line || '#2a2444') },
        glow: o.glow || { value: new THREE.Color(0, 0, 0) },
        soft: { value: o.soft == null ? 0.035 : o.soft },
        edge: { value: o.edge == null ? 0.1 : o.edge },
        shine: { value: o.shine == null ? 0.8 : o.shine },
        alpha: { value: o.alpha == null ? 1 : o.alpha },
        rimW: { value: o.rim == null ? 0.38 : o.rim }
      },
      def = {};
    if (o.map) {
      def.MAP = 1;
      u.map = { value: o.map };
    }
    if (o.tint) def.TINT = 1;
    if (o.flat) def.FLAT = 1;
    if (o.deco) {
      def.DECO = 1;
      u.deco = { value: o.deco };
      u.decoA = { value: new THREE.Vector3() };
      u.blushC = { value: c3(o.blush || '#f29aa5') };
    }
    if (o.headInv) {
      def.HEAD = 1;
      u.headInv = o.headInv;
    }
    if (o.face) {
      def.FACE = 1;
      u.face = { value: o.face };
      u.faceBox = { value: o.faceBox };
    }
    if (o.hair) {
      def.HAIR = 1;
      u.shineC = { value: c3(o.shineC || '#ffffff') };
      u.strand = { value: c3(o.strand || [0.8, 0.84, 0.95]) };
    }
    if (o.cloth) {
      def.CLOTHY = 1;
      Object.assign(u, o.cloth);
    }
    const mk = (extra, p) =>
      new THREE.ShaderMaterial(
        Object.assign(
          { uniforms: u, defines: Object.assign({}, def, extra), vertexShader: VERT, fragmentShader: FRAG, side: o.side || THREE.FrontSide },
          p
        )
      );
    const m = mk({}, { transparent: o.alpha != null && o.alpha < 1, premultipliedAlpha: false });
    m.outline = () => mk({ OUTLINE: 1 }, { side: THREE.BackSide });
    m.u = u;
    return m;
  };
  // 앞머리 너머로 비치는 눈썹과 눈
  CK.through = o =>
    new THREE.ShaderMaterial({
      uniforms: {
        face: { value: o.face },
        faceBox: { value: o.faceBox },
        headInv: o.headInv,
        amb: CK.light.amb,
        res: CK.light.res,
        px: CK.light.px,
        alpha: { value: o.alpha || 0.5 }
      },
      defines: { HEAD: 1, THROUGH: (o.push || 0.03).toFixed(3) },
      vertexShader: VERT,
      fragmentShader: THR,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor
    });
  // 얼굴 위에 떨어지는 앞머리 그림자. 얼굴이 스텐실 1을, 머리카락이 0을 남겨 둡니다
  CK.stencil = (m, ref) => {
    m.stencilWrite = true;
    m.stencilRef = ref;
    m.stencilFunc = THREE.AlwaysStencilFunc;
    m.stencilZPass = THREE.ReplaceStencilOp;
    return m;
  };
  CK.hairShadow = o => {
    const m = new THREE.ShaderMaterial({
      uniforms: { dir: CK.light.dir, res: CK.light.res, px: CK.light.px, c: { value: c3(o.color || '#e9c3cf') } },
      defines: { HSHADOW: 1 },
      vertexShader: VERT,
      fragmentShader: 'uniform vec3 c; varying vec3 vA; void main(){ gl_FragColor = vec4(c, 1.); }',
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.ZeroFactor
    });
    m.stencilWrite = true;
    m.stencilRef = 1;
    m.stencilFunc = THREE.EqualStencilFunc;
    m.stencilZPass = THREE.IncrementStencilOp;
    return m;
  };
  // 눈, 눈썹처럼 얇은 그림 층
  CK.layer = o =>
    new THREE.ShaderMaterial({
      uniforms: {
        map: { value: o.map },
        amb: CK.light.amb,
        res: CK.light.res,
        px: CK.light.px,
        dir: CK.light.dir,
        alpha: { value: o.alpha == null ? 1 : o.alpha }
      },
      defines: o.push ? { THROUGH: o.push.toFixed(3) } : {},
      vertexShader: VERT,
      fragmentShader:
        'uniform sampler2D map; uniform vec3 amb; uniform float alpha; varying vec2 vUv; void main(){ vec4 t = texture2D(map, vUv); if (t.a < .004) discard; gl_FragColor = vec4(t.rgb * amb * alpha, t.a * alpha); }',
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor
    });
  const eye = new THREE.Matrix4();
  CK.mesh = (geo, m, skel, parent) => {
    let x;
    if (skel) {
      const n = Math.max(4, Math.ceil(Math.sqrt(skel.bones.length * 4) / 4) * 4);
      m.uniforms.bs = { value: n };
      x = new THREE.SkinnedMesh(geo, m);
      x.bind(skel, eye);
    } else x = new THREE.Mesh(geo, m);
    x.frustumCulled = false;
    if (parent) parent.add(x);
    return x;
  };
  // 그림과 외곽선을 한 벌로
  CK.pair = (geo, mat, skel, parent, noLine) => {
    const add = m => CK.mesh(geo, m, skel, parent);
    const a = add(mat),
      b = noLine ? null : add(mat.outline());
    if (b) b.userData.line = true;
    return { mesh: a, line: b };
  };
})(typeof self !== 'undefined' ? self : globalThis);
