// 손: 자세마다 어울리는 손 모양. 손가락 마디, 벌림, 엄지를 따로 정하고, 손목이 돌면 팔뚝도 함께 돕니다.
// 세 게임이 같은 파일을 씁니다. moe.js 다음에 읽습니다
(function (root) {
  const CK = (root.CK = root.CK || {});
  const D = Math.PI / 180,
    clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
    mix = (a, b, t) => a + (b - a) * t,
    F4 = ['Index', 'Middle', 'Ring', 'Little'];

  // ---- 손 모양 ----
  // f 손가락마다 [뿌리, 가운데, 끝] 마디를 굽힌 각도. 검지, 중지, 약지, 새끼 순서
  // s 벌림(도). 검지 쪽이 +. t 엄지 세 마디가 향하는 곳, r 엄지를 돌린 각도
  // 방향은 팔을 옆으로 뻗고 손바닥을 아래로 둔 왼손 기준: x 손끝, -y 손바닥, z 엄지 쪽
  const S = {
    // 힘을 뺀 손: 새끼로 갈수록 더 굽음
    relax: { f: [[14, 20, 10], [20, 26, 13], [25, 31, 15], [29, 33, 15]], s: [-2, -1, 1, 3], t: [[0.8, -0.34, 0.5], [0.9, -0.3, 0.3], [0.95, -0.28, 0.12]], r: 15 },
    // 얌전히 포갠 손
    soft: { f: [[9, 14, 7], [13, 18, 9], [17, 22, 10], [20, 24, 10]], s: [-6, -2, 2, 7], t: [[0.88, -0.3, 0.36], [0.95, -0.25, 0.16], [0.98, -0.2, 0]], r: 15 },
    open: { f: [[-4, 3, 2], [-3, 3, 2], [-2, 4, 2], [-1, 5, 3]], s: [7, 1, -5, -12], t: [[0.7, -0.12, 0.7], [0.74, -0.08, 0.66], [0.84, -0.04, 0.54]], r: 0 },
    flat: { f: [[2, 4, 2], [2, 4, 2], [3, 5, 2], [4, 6, 3]], s: [-5, -1, 2, 6], t: [[0.88, -0.14, 0.44], [0.97, -0.1, 0.2], [0.99, -0.08, 0.05]], r: 5 },
    fist: { f: [[74, 98, 52], [78, 100, 54], [81, 100, 54], [84, 96, 52]], s: [-3, 0, 2, 4], t: [[0.8, -0.54, 0.26], [0.62, -0.42, -0.66], [0.12, 0.06, -0.99]], r: 45 },
    // 무언가를 쥔 손: 엄지가 맞은편에서 받침
    grip: { f: [[50, 62, 32], [54, 66, 34], [58, 68, 34], [62, 66, 32]], s: [0, 0, 0, 1], t: [[0.6, -0.72, 0.34], [0.66, -0.72, 0.1], [0.66, -0.7, -0.25]], r: 50 },
    peace: { f: [[-2, 3, 2], [0, 4, 2], [80, 98, 52], [84, 96, 52]], s: [9, -7, 2, 4], t: [[0.7, -0.66, 0.24], [0.5, -0.36, -0.78], [0.3, 0.02, -0.95]], r: 45 },
    point: { f: [[1, 5, 3], [76, 98, 52], [80, 100, 54], [84, 96, 52]], s: [0, 0, 2, 4], t: [[0.72, -0.64, 0.28], [0.62, -0.5, -0.6], [0.2, -0.1, -0.97]], r: 45 },
    pinky: { f: [[74, 98, 52], [78, 100, 54], [80, 98, 54], [4, 12, 8]], s: [-3, 0, 2, -8], t: [[0.8, -0.54, 0.26], [0.62, -0.42, -0.66], [0.12, 0.06, -0.99]], r: 45 },
    // 고양이 발: 끝만 동그랗게 말고 엄지는 숨김
    paw: { f: [[28, 92, 48], [30, 94, 48], [32, 94, 48], [34, 90, 46]], s: [0, 0, 0, 1], t: [[0.84, -0.46, 0.28], [0.86, -0.42, -0.28], [0.7, -0.25, -0.66]], r: 35 },
    // 손 하트의 반쪽: 네 손가락은 둥근 어깨, 엄지는 아래 꼭지
    heart: { f: [[29, 50, 32], [30, 50, 32], [31, 51, 32], [32, 52, 32]], s: [-4, -1, 2, 5], t: [[-0.05, -0.95, 0.1], [-0.58, -0.81, 0], [-0.82, -0.56, -0.05]], r: 20 },
    // 오목하게 모은 손
    cup: { f: [[16, 22, 12], [19, 24, 13], [22, 26, 13], [26, 28, 14]], s: [-4, -1, 2, 7], t: [[0.86, -0.2, 0.46], [0.94, -0.24, 0.24], [0.96, -0.26, 0.05]], r: 15 },
    // 게임기: 손가락은 뒤를 감싸고 엄지는 위에서 스틱을 누름
    pad: { f: [[34, 58, 34], [40, 62, 36], [44, 64, 36], [48, 62, 34]], s: [1, 0, 0, 1], t: [[0.8, -0.28, 0.58], [0.74, -0.66, 0.12], [0.62, -0.76, -0.16]], r: 40 },
    // 볼이나 턱에 살짝 댄 손
    touch: { f: [[10, 16, 8], [16, 24, 12], [24, 32, 15], [30, 38, 18]], s: [-1, -1, 1, 3], t: [[0.84, -0.34, 0.42], [0.9, -0.34, 0.24], [0.93, -0.34, 0.08]], r: 20 },
    chin: { f: [[28, 50, 26], [62, 88, 46], [72, 94, 50], [78, 92, 50]], s: [2, 0, 1, 3], t: [[0.74, -0.5, 0.44], [0.86, -0.36, 0.34], [0.94, -0.2, 0.26]], r: 30 }
  };
  CK.HANDS = S;

  // 자세마다 쓰는 손 모양. 글자 하나면 두 손 모두, 없으면 굽힘 값(curl)에서 만듭니다
  const USE = (CK.HAND_OF = {
    rest: 'relax', droop: 'relax', grump: 'fist', behind: 'soft', clasp: 'soft', regal: 'soft', apron: 'relax',
    hips: 'soft', think: { L: 'soft', R: 'chin' }, hush: { L: 'relax', R: 'cup' }, startle: 'open', fists: 'fist',
    cheer: 'fist', wave: { L: 'relax', R: 'open' }, cheeks: 'touch', flail: 'open', nap: 'paw', carry: 'cup', peace: { L: 'soft', R: 'peace' },
    paws: 'paw', heart: 'heart', breath: { L: 'soft', R: 'cup' }, clap: 'flat', beg: 'flat', cover: { L: 'relax', R: 'flat' },
    hide: 'flat', salute: { L: 'soft', R: 'flat' }, ear: { L: 'relax', R: 'touch' }, crownUp: 'touch', fidget: 'point',
    palm: { L: 'relax', R: 'flat' }, guts: { L: 'soft', R: 'fist' }, high: { L: 'soft', R: 'open' }, pinky: { L: 'relax', R: 'pinky' },
    shake: { L: 'soft', R: 'fist' }, lips: { L: 'relax', R: 'flat' }, cradle: 'cup', wonder: { L: 'relax', R: 'chin' },
    crossed: 'soft', cross: 'soft', command: { L: 'soft', R: 'open' }, ohoho: { L: 'soft', R: 'touch' }, hem: 'grip', tuckin: 'fist', pad: 'pad'
  });

  // ---- 손목이 무리하게 꺾이던 자세를 다시 잡음 ----  [손 위치, 손가락 방향, 손바닥 방향, 팔꿈치 방향]
  const both = h => ({ L: h, R: h.map(v => [-v[0], v[1], v[2]]) });
  const FIX = {
    carry: both([[0.088, 1.13, 0.3], [-0.2, 0.1, 0.97], [-0.92, 0.35, -0.2], [1, -0.6, -0.3]]),
    crossed: {
      L: [[-0.1, 1.232, 0.2], [-0.94, 0.26, -0.22], [-0.2, -0.25, -0.95], [1, -0.7, 0.15]],
      R: [[0.1, 1.2, 0.172], [0.95, 0.2, -0.24], [0.2, -0.25, -0.95], [-1, -0.7, 0.15]]
    },
    clasp: {
      L: [[0.022, 1.028, 0.226], [-0.72, -0.62, 0.16], [0.08, -0.2, -1], [1, -0.2, -0.35]],
      R: [[-0.02, 1.04, 0.2], [0.66, -0.68, 0.12], [-0.08, -0.16, -1], [-1, -0.2, -0.35]]
    },
    regal: {
      L: [[0.03, 1.07, 0.222], [-0.86, -0.36, 0.18], [0.08, -0.35, -1], [1, -0.25, -0.3]],
      R: [[-0.03, 1.078, 0.197], [0.84, -0.42, 0.14], [-0.08, -0.3, -1], [-1, -0.25, -0.3]]
    },
    // 후 불 때 입 옆에 대는 손
    hush: {
      L: [[0.1, 0.98, 0.2], [-0.3, -0.9, 0.2], [-0.3, 0, -1], [1, 0, -0.3]],
      R: [[-0.062, 1.405, 0.17], [0.36, 0.92, 0.08], [0.72, -0.2, -0.66], [-1, -0.8, 0.1]]
    },
    fists: both([[0.098, 1.285, 0.225], [-0.42, 0.78, 0.46], [-0.72, -0.1, -0.68], [0.7, -1, -0.1]]),
    heart: both([[0.0745, 1.29, 0.25], [-0.28, 0.9, 0.3], [-0.95, -0.3, 0.02], [0.6, -1, 0]]),
    tuckin: both([[0.055, 1.16, 0.165], [-0.8, 0.5, 0.3], [-0.2, -0.1, -1], [0.9, -0.9, -0.1]]),
    paws: {
      L: [[0.135, 1.43, 0.18], [-0.05, 0.96, 0.28], [-0.1, -0.28, 0.96], [1, -1, 0]],
      R: [[-0.12, 1.32, 0.215], [0.08, 0.86, 0.5], [0.1, -0.5, 0.86], [-0.9, -1, 0]]
    },
    beg: both([[0.0145, 1.315, 0.215], [-0.03, 0.93, 0.36], [-1, 0, 0], [0.9, -1, 0]]),
    clap: both([[0.0145, 1.27, 0.25], [-0.03, 0.88, 0.46], [-1, 0, 0], [0.9, -1, 0]]),
    fidget: both([[0.085, 1.2, 0.235], [-0.97, 0.18, 0.16], [-0.1, -0.5, -0.86], [0.9, -0.9, -0.1]]),
    cradle: both([[0.062, 1.2, 0.27], [-0.5, 0.12, 0.85], [-0.15, 0.98, -0.1], [0.9, -1, -0.2]])
  };

  // ---- 섞기 ----  모양 하나를 숫자 26개로 펴 두고 섞습니다
  const flatten = h => [].concat(...h.f, h.s, ...h.t, h.r),
    V = {};
  for (const k in S) V[k] = flatten(S[k]);
  const lerp = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
  // 굽힘 값 0~1: 편 손, 힘 뺀 손, 쥔 손, 주먹
  const fromCurl = c =>
    c < 0.28 ? lerp(V.flat, V.relax, clamp(c / 0.28, 0, 1)) : c < 0.7 ? lerp(V.relax, V.grip, (c - 0.28) / 0.42) : lerp(V.grip, V.fist, clamp((c - 0.7) / 0.3, 0, 1));
  const shapeOf = (pose, s) => {
    const u = USE[pose],
      n = u && (typeof u === 'string' ? u : u[s]);
    return n ? V[n] : null;
  };
  // 몸짓이 손가락마다 정한 값(0 폄, 1 쥠)
  const fromDig = (base, d) => {
    const o = base.slice();
    for (let i = 0; i < 4; i++) {
      const w = clamp(d[i], 0, 1);
      for (let j = 0; j < 3; j++) o[i * 3 + j] = mix(V.open[i * 3 + j], V.fist[i * 3 + j], w);
      o[12 + i] = mix(V.open[12 + i], V.fist[12 + i], w);
    }
    const T = lerp(V.open, lerp(V.peace, V.fist, clamp(d[0], 0, 1)), clamp(d[2], 0, 1));
    for (let i = 16; i < 26; i++) o[i] = T[i];
    return o;
  };
  CK.handShape = { V, fromCurl, fromDig, shapeOf };

  // 어느 자세를 얼마나 섞었는지 motion.js의 blendPose가 알려 줍니다
  CK.poseNote = (g, name, w) => {
    if (g.hands) g.hands.push([name, w]);
  };

  CK.handsReady = () => {
    // 팔짱 자세가 따로 없던 게임에서는 moe.js가 손가락 콕콕 자세를 대신 쓰고 있었습니다
    if (CK.POSES.crossed === CK.POSES.fidget) CK.POSES.crossed = { curlL: 0.3, curlR: 0.3, chest: [-0.05, 0, 0], head: [-0.03, 0, 0] };
    for (const k in FIX) if (CK.POSES[k]) Object.assign(CK.POSES[k], FIX[k]);
  };
  if (CK.POSES) CK.handsReady();
  if (!CK.Motion || !root.THREE) return;

  const M = CK.Motion.prototype,
    compose = M.compose,
    armIK = M.armIK,
    v0 = new THREE.Vector3(),
    v1 = new THREE.Vector3(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    q2 = new THREE.Quaternion(),
    X = new THREE.Vector3(1, 0, 0);

  M.compose = function (dt) {
    const g = this.goal;
    g.hands = [];
    compose.call(this, dt);
    const H = this.hand || (this.hand = {});
    // 손이 작은 사람은 손 하트의 두 손을 그만큼 가까이
    let near = this.pose === 'heart' ? 1 : 0;
    for (const [n, w] of g.hands) near = mix(near, n === 'heart' ? 1 : 0, clamp(w, 0, 1));
    near *= 0.087 * (1 - ((this.P.rig && this.P.rig.shape.hand) || 0.9) / 0.9);
    g.Lp0 -= near;
    g.Rp0 += near;
    for (const s of ['L', 'R']) {
      const c = s === 'L' ? g.cl : g.cr,
        arm = this.arm[s];
      let o = arm && arm.curl != null ? (arm.shape && V[arm.shape]) || fromCurl(arm.curl) : shapeOf(this.pose, s) || fromCurl(c);
      for (const [n, w] of g.hands) if (w > 0.001 && CK.POSES[n]) o = lerp(o, shapeOf(n, s) || fromCurl(c), clamp(w, 0, 1));
      const F = this.fing && this.fing[s];
      if (F && F.w > 0.01) o = lerp(o, fromDig(o, F.d), clamp(F.w, 0, 1));
      // 가만히 있어도 손끝이 아주 조금 숨 쉽니다
      const a = Math.sin(this.t * 1.3 + (s === 'L' ? 0 : 1.7)) * 1.6;
      o = o.slice();
      for (let i = 0; i < 4; i++) o[i * 3] += a * (0.5 + i * 0.25);
      H[s] = H[s] && dt > 0 ? lerp(H[s], o, 1 - Math.exp(-dt * 16)) : o;
    }
  };

  M.fingers = function (s) {
    const h = this.hand && this.hand[s];
    if (!h) return;
    const k = s === 'L' ? 1 : -1,
      B = this.B,
      R = this.R;
    F4.forEach((f, i) => {
      for (let j = 0; j < 3; j++) B[s + '_' + f + (j + 1)].rotation.set(0, j ? 0 : -h[12 + i] * D * k, -h[i * 3 + j] * D * k);
    });
    // 엄지: 마디마다 향할 곳을 정해 돌립니다
    const t = [1, 2, 3].map(n => R[s + '_Thumb' + n]);
    q0.identity();
    for (let j = 0; j < 3; j++) {
      const a = t[Math.min(j, 1)],
        b = t[Math.min(j, 1) + 1];
      v0.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      v1.set(h[16 + j * 3] * k, h[17 + j * 3], h[18 + j * 3]).normalize();
      q1.setFromUnitVectors(v0, v1);
      q1.premultiply(q2.setFromAxisAngle(v1, h[25] * D * k));
      B[s + '_Thumb' + (j + 1)].quaternion.copy(q0.invert().multiply(q1));
      q0.copy(q1);
    }
  };

  // 손목을 돌리면 팔뚝이 절반을 나눠 돕니다. 손목 한 곳만 비틀려 가늘어지지 않게
  M.armIK = function (s) {
    armIK.call(this, s);
    const lo = this.B[s + '_LowerArm'],
      ha = this.B[s + '_Hand'],
      q = ha.quaternion;
    let a = 2 * Math.atan2(q.x, q.w);
    a = (((a + 0.7 + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI - 0.7;
    q0.setFromAxisAngle(X, a * 0.5);
    lo.quaternion.multiply(q0);
    q.premultiply(q0.invert());
    lo.updateMatrixWorld(true);
  };
})(typeof self !== 'undefined' ? self : globalThis);
