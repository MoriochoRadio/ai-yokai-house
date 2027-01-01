// 표정과 몸짓 더하기: 새 표정, 새 자세, 한 번 하는 몸짓, 온몸에 배어 나오는 기분. motion.js와 사람 파일 다음에 불러옵니다.
// 세 게임(ai-yokai-house, ai-vtuber, ai-demon-queen)이 같은 파일을 씁니다. 누가 언제 무엇을 하는지는 게임 쪽에서 정합니다.
(function (root) {
  'use strict';
  const CK = root.CK,
    { clamp, mix, smooth } = CK,
    PI = Math.PI;

  // ---- 표정 ----
  const MOODS = {
    wink: { joyR: 1, up: 0.9, browJoy: 0.5, grin: 0.2, blush: 0.45 },
    sparkle: { wide: 0.35, browUp: 0.35, browJoy: 0.6, up: 0.75, A: 0.3, iris: 1.14, blush: 0.55 },
    giggle: { joyL: 1, joyR: 1, browSad: 0.2, up: 0.95, blush: 0.7 },
    bashful: { joyL: 1, joyR: 1, browSad: 0.75, wave: 0.45, blush: 1, hatch: 0.85 },
    melt: { joyL: 0.85, joyR: 0.85, browSad: 0.35, up: 0.8, blush: 0.95, hatch: 0.3 },
    fluster: { wide: 0.6, browSad: 0.85, wave: 0.9, A: 0.15, blush: 1, hatch: 1, iris: 0.84, gazeX: 0.45 },
    plead: { eyeSad: 0.55, browSad: 0.95, wave: 0.3, iris: 1.16, blush: 0.7, gazeY: 0.25 },
    jito: { blinkL: 0.48, blinkR: 0.48, browAngry: 0.2, down: 0.35 },
    yawn: { blinkL: 0.92, blinkR: 0.92, browSad: 0.55, O: 1.0, A: 0.35, blush: 0.2 },
    drowsy: { blinkL: 0.68, blinkR: 0.68, browSad: 0.35, O: 0.06 },
    dazed: { cross: 1, browSad: 0.5, wave: 0.9, blush: 0.25, gloom: 0.2 },
    touched: { eyeSad: 0.35, browSad: 0.8, up: 0.6, blush: 0.75, iris: 1.1 },
    determined: { eyeAngry: 0.25, browAngry: 0.6, up: 0.35, iris: 1.04 },
    mischief: { blinkL: 0.3, blinkR: 0.3, browAngry: 0.3, browUp: 0.25, grin: 0.55, up: 0.8, gazeX: 0.3, blush: 0.25 },
    // 더 가는 표정. eye는 눈동자에 덧그리는 그림(heart 하트, star 별, wet 글썽임)
    starry: { wide: 0.4, browUp: 0.3, browJoy: 0.7, up: 0.9, A: 0.35, iris: 1.18, blush: 0.5, eye: 'star' },
    lovey: { browSad: 0.35, browJoy: 0.3, up: 0.85, A: 0.12, iris: 1.2, blush: 0.95, hatch: 0.25, eye: 'heart' },
    kyun: { wide: 0.5, browSad: 0.6, wave: 0.35, O: 0.1, iris: 1.16, blush: 1, hatch: 0.7, eye: 'heart' },
    soft: { blinkL: 0.2, blinkR: 0.2, browSad: 0.15, browJoy: 0.25, up: 0.65, iris: 1.08, blush: 0.45 },
    aside: { blinkL: 0.16, blinkR: 0.16, browSad: 0.35, wave: 0.2, gazeX: 0.75, blush: 0.65 },
    bliss: { joyL: 1, joyR: 1, browJoy: 0.5, up: 1, A: 0.4, blush: 0.85 },
    sulkshy: { blinkL: 0.24, blinkR: 0.24, browAngry: 0.35, browSad: 0.2, wave: 0.5, gazeX: -0.6, blush: 0.95, hatch: 0.5, puff: 0.5 },
    jealous: { blinkL: 0.36, blinkR: 0.36, browAngry: 0.45, down: 0.4, gazeX: 0.35, blush: 0.4, puff: 0.9 },
    relief: { joyL: 0.9, joyR: 0.9, browSad: 0.6, up: 0.4, O: 0.14, blush: 0.35 },
    awe: { wide: 0.7, browUp: 0.6, O: 0.4, iris: 1.12, blush: 0.3, eye: 'star' },
    lonely: { blinkL: 0.12, blinkR: 0.12, eyeSad: 0.55, browSad: 0.8, wave: 0.25, gazeY: -0.35, iris: 1.06, blush: 0.2, eye: 'wet' },
    tearsmile: { blinkL: 0.14, blinkR: 0.14, eyeSad: 0.45, browSad: 0.85, up: 0.85, iris: 1.1, blush: 0.75, eye: 'wet' },
    dreamy: { blinkL: 0.5, blinkR: 0.5, browSad: 0.3, up: 0.6, blush: 0.5 },
    doubt: { blinkL: 0.12, blinkR: 0.5, browUp: 0.3, browAngry: 0.15, down: 0.25, gazeX: -0.15 },
    tease: { blinkL: 0.24, blinkR: 0.24, browJoy: 0.35, grin: 0.5, up: 0.95, iris: 1.04, blush: 0.35 },
    chu: { joyR: 1, browJoy: 0.4, U: 0.8, O: 0.15, blush: 0.8 }
  };
  for (const k in MOODS) if (!CK.MOODS[k]) CK.MOODS[k] = MOODS[k];
  // 꼬리와 귀가 있는 사람(나비)은 여기서도 들킵니다: [꼬리 높이, 흔드는 폭, 빠르기, 부풀기, 귀 젖힘]
  const TAILS = {
    wink: [0.6, 0.22, 2.4, 0, -0.08],
    sparkle: [0.95, 0.2, 4.2, 0.1, -0.16],
    giggle: [0.8, 0.28, 3.8, 0, -0.06],
    bashful: [-0.1, 0.34, 5.2, 0.15, 0.35],
    melt: [0.7, 0.12, 1.2, 0, 0.3],
    fluster: [0.5, 0.1, 8, 0.6, 0.4],
    plead: [-0.2, 0.2, 2.6, 0, 0.35],
    jito: [0.05, 0.34, 2.0, 0, 0.25],
    yawn: [-0.2, 0.05, 0.7, 0, 0.3],
    drowsy: [-0.5, 0.03, 0.4, 0, 0.25],
    dazed: [-0.3, 0.16, 6, 0.3, 0.5],
    touched: [0.35, 0.16, 2.6, 0, 0.1],
    determined: [0.5, 0.06, 4.5, 0.1, -0.14],
    mischief: [0.45, 0.3, 2.2, 0, -0.04],
    starry: [1, 0.22, 4.6, 0.1, -0.18],
    lovey: [0.85, 0.24, 2.6, 0, 0.05],
    kyun: [0.9, 0.08, 7, 0.5, 0.3],
    soft: [0.5, 0.16, 1.5, 0, 0],
    aside: [-0.05, 0.3, 3.4, 0, 0.25],
    bliss: [0.9, 0.24, 2.8, 0, 0.1],
    sulkshy: [-0.1, 0.36, 4.4, 0.15, 0.4],
    jealous: [0, 0.46, 4.2, 0.3, 0.5],
    relief: [0.2, 0.1, 1.2, 0, 0.15],
    awe: [0.95, 0.05, 5, 0.3, -0.2],
    lonely: [-0.6, 0.04, 0.7, 0, 0.6],
    tearsmile: [0.2, 0.14, 2.4, 0, 0.3],
    dreamy: [0.1, 0.06, 0.6, 0, 0.2],
    doubt: [0.1, 0.24, 1.8, 0, 0.1],
    tease: [0.55, 0.28, 2, 0, -0.05],
    chu: [0.8, 0.2, 3, 0, 0]
  };
  if (CK.TAILS) Object.assign(CK.TAILS, TAILS);

  // ---- 자세 ----  [손 위치, 손가락 방향, 손바닥 방향, 팔꿈치 방향]
  const mir = h => h.map(v => [-v[0], v[1], v[2]]),
    both = h => ({ L: h, R: mir(h) }),
    HIP = [
      [0.165, 1.125, 0.055],
      [-0.55, -0.25, 0.75],
      [-0.75, -0.3, -0.4],
      [1, -0.15, -0.45]
    ],
    LOW = [
      [0.1, 1.0, 0.2],
      [-0.35, -0.9, 0.2],
      [0, 0, -1],
      [1, 0, -0.3]
    ],
    R = (p, f, q, e, o) => Object.assign({ L: LOW, R: [p, f, q, e], curlL: 0.5 }, o);
  const POSES = {
    peace: R([-0.165, 1.475, 0.17], [-0.2, 0.97, 0.05], [0.1, 0.1, 1], [-1, -0.9, 0], { L: HIP, curlL: 0.45, curlR: 0.1, head: [0, 0, 0.12] }),
    paws: {
      L: [
        [0.135, 1.43, 0.18],
        [-0.05, 0.98, 0.2],
        [-0.1, -0.2, 1],
        [1, -1, 0]
      ],
      R: [
        [-0.12, 1.3, 0.21],
        [0.05, 0.98, 0.2],
        [0.1, -0.2, 1],
        [-1, -1, 0]
      ],
      curlL: 0.72,
      curlR: 0.72,
      head: [0.02, 0, -0.12]
    },
    heart: Object.assign(
      both([
        [0.052, 1.285, 0.235],
        [-0.3, 0.95, 0.05],
        [-0.55, -0.35, -0.75],
        [1, -0.45, 0]
      ]),
      { curlL: 0.42, curlR: 0.42, head: [0.02, 0, 0.09] }
    ),
    clap: Object.assign(
      both([
        [0.03, 1.285, 0.25],
        [-0.1, 0.9, 0.42],
        [-1, 0, 0],
        [0.9, -1, 0]
      ]),
      { curlL: 0.06, curlR: 0.06 }
    ),
    beg: Object.assign(
      both([
        [0.02, 1.335, 0.2],
        [-0.18, 0.96, 0.1],
        [-1, 0, -0.1],
        [0.9, -1, 0]
      ]),
      { curlL: 0.3, curlR: 0.3, head: [-0.03, 0, 0.12] }
    ),
    cover: R([-0.03, 1.425, 0.178], [0.62, 0.75, -0.05], [0.2, 0.1, -1], [-1, -0.7, 0.1], { curlR: 0.16, head: [0.05, 0, 0.05] }),
    hide: Object.assign(
      both([
        [0.05, 1.475, 0.165],
        [-0.22, 0.96, 0],
        [-0.15, 0, -1],
        [1, -0.9, 0.1]
      ]),
      { curlL: 0.08, curlR: 0.08, head: [0.13, 0, 0] }
    ),
    salute: R([-0.1, 1.55, 0.13], [0.72, 0.62, -0.1], [-0.1, -0.5, -0.8], [-1, -0.35, 0.1], { L: HIP, curlL: 0.45, curlR: 0.04, chest: [-0.05, 0, 0] }),
    ear: R([-0.115, 1.465, 0.085], [0.12, 0.96, -0.22], [0.9, 0, -0.35], [-1, -0.8, 0.15], { curlR: 0.34, head: [0.04, -0.06, 0.1] }),
    crownUp: Object.assign(
      both([
        [0.1, 1.64, 0.08],
        [-0.45, 0.85, -0.1],
        [-0.9, 0, -0.3],
        [1, -0.35, 0.1]
      ]),
      { curlL: 0.35, curlR: 0.35, head: [0.04, 0, 0] }
    ),
    fidget: Object.assign(
      both([
        [0.02, 1.2, 0.225],
        [-0.78, 0.5, 0.28],
        [-0.2, -0.3, -1],
        [1, -0.7, -0.1]
      ]),
      { curlL: 0.6, curlR: 0.6, head: [0.1, 0, 0.04] }
    ),
    grump: Object.assign(
      both([
        [0.2, 1.0, 0.09],
        [0, -0.92, 0.35],
        [-1, 0, 0],
        [0.8, 0, -0.8]
      ]),
      { curlL: 1, curlR: 1, chest: [0.03, 0, 0] }
    ),
    palm: R([-0.025, 1.525, 0.16], [0.45, 0.88, -0.1], [0.2, 0, -1], [-1, -0.7, 0.1], { curlR: 0.14, head: [0.2, 0, 0] }),
    guts: R([-0.13, 1.36, 0.22], [-0.1, 0.96, 0.1], [0.5, 0, -0.9], [-0.7, -1, 0], { L: HIP, curlL: 0.45, curlR: 1 }),
    high: R([-0.15, 1.53, 0.27], [0, 0.99, 0.08], [0.05, 0.1, 1], [-1, -0.9, 0], { L: HIP, curlL: 0.45, curlR: 0.02 }),
    pinky: R([-0.07, 1.36, 0.3], [0.1, 0.93, 0.35], [0.35, -0.2, 0.9], [-1, -0.9, 0], { curlR: 1, head: [0.04, 0, 0.1] }),
    shake: R([-0.1, 1.38, 0.27], [0, 0.95, 0.3], [0.05, -0.25, 0.96], [-1, -0.9, 0], { L: HIP, curlL: 0.45, curlR: 1 }),
    lips: R([-0.012, 1.435, 0.165], [0.25, 0.95, 0.02], [0.1, 0, -1], [-1, -0.9, 0.1], { curlR: 0.2, head: [0.02, 0, 0.1] }),
    cradle: Object.assign(
      both([
        [0.045, 1.24, 0.235],
        [-0.55, 0.8, 0.15],
        [-0.25, 0.1, -0.95],
        [1, -0.75, 0]
      ]),
      { curlL: 0.32, curlR: 0.32, head: [0.1, 0, 0.05] }
    ),
    wonder: R([-0.05, 1.37, 0.19], [0.3, 0.92, -0.1], [0.3, 0, -1], [-1, -0.8, 0.1], { curlR: 0.7, head: [0, 0, 0.14] })
  };
  for (const k in POSES) if (!CK.POSES[k]) CK.POSES[k] = POSES[k];

  // ---- 한 번 하는 몸짓 ----
  const b = (g, n, w) => CK.blendPose(g, n, w),
    bump = (t, a, z) => Math.sin(clamp((t - a) / (z - a), 0, 1) * PI),
    hold = (t, a, z) => smooth(0, a, t) * (1 - smooth(1 - z, 1, t)),
    // 손가락마다 따로 굽히기 [검지, 중지, 약지, 새끼]. 몸짓이 끝나면 저절로 풀립니다
    dig = (m, s, d, w) => ((m.fing = m.fing || {}), (m.fing[s] = { d, w }));
  const ACTS = {
    // 쓰다듬기: 손 쪽으로 머리를 들이밂
    nuzzle: {
      dur: 2.8,
      mood: 'melt',
      f: (t, g) => {
        const w = hold(t, 0.14, 0.2),
          a = Math.sin(t * 17);
        b(g, 'fidget', w * 0.85);
        g.nx += 0.1 * w;
        g.nz += (0.1 + 0.07 * a) * w;
        g.cz += 0.03 * a * w;
        g.hy -= 0.014 * w;
        g.shl += 0.12 * w;
        g.shr += 0.12 * w;
      }
    },
    // 콕: 찔린 쪽에서 흠칫
    poke: {
      dur: 0.9,
      mood: 'surprise',
      f: (t, g, m, _, o) => {
        const s = o.side || 1,
          w = hold(t, 0.06, 0.6);
        g.nz += 0.2 * s * w;
        g.cz += 0.07 * s * w;
        g.ny -= 0.12 * s * w;
        g.hy += 0.03 * bump(t, 0, 0.3);
        g.shl += 0.16 * w;
        g.shr += 0.16 * w;
      }
    },
    giggle: {
      dur: 1.9,
      mood: 'giggle',
      f: (t, g) => {
        const w = hold(t, 0.14, 0.2),
          a = Math.abs(Math.sin(t * 24));
        b(g, 'cover', w);
        g.cx += (0.06 + 0.025 * a) * w;
        g.shl += (0.05 + 0.07 * a) * w;
        g.shr += (0.05 + 0.07 * a) * w;
        g.nz += 0.05 * w;
      }
    },
    // 얼굴을 가렸다가 손가락 사이로 슬쩍
    hide: {
      dur: 2.8,
      mood: 'bashful',
      f: (t, g) => {
        const w = hold(t, 0.1, 0.16),
          p = hold(clamp((t - 0.5) / 0.3, 0, 1), 0.3, 0.3);
        b(g, 'hide', w);
        g.Lp0 += 0.05 * p * w;
        g.Rp0 -= 0.05 * p * w;
        g.Lp1 -= 0.045 * p * w;
        g.Rp1 -= 0.045 * p * w;
        g.cy += 0.06 * Math.sin(t * 16) * w * (1 - p);
        g.shl += 0.12 * w;
        g.shr += 0.12 * w;
      }
    },
    wiggle: {
      dur: 2.0,
      mood: 'sparkle',
      f: (t, g) => {
        const w = hold(t, 0.12, 0.2),
          a = Math.sin(t * PI * 7);
        b(g, 'fists', w);
        g.hrz += 0.07 * a * w;
        g.cz -= 0.09 * a * w;
        g.nz += 0.08 * a * w;
        g.hx += 0.016 * a * w;
        g.hy += 0.012 * Math.abs(a) * w;
      }
    },
    bounce: {
      dur: 1.5,
      mood: 'sparkle',
      f: (t, g, m) => {
        const w = hold(t, 0.1, 0.15),
          j = Math.max(0, Math.sin(t * PI * 6)) * w;
        b(g, 'fists', w);
        g.hy += 0.07 * j - 0.02 * w;
        g.tuck += 0.3 * j;
        m.air = t > 0.95 ? 0 : 0.055 * j;
      }
    },
    clap: {
      dur: 1.7,
      mood: 'smile',
      f: (t, g) => {
        const w = hold(t, 0.12, 0.18),
          a = 0.5 + 0.5 * Math.cos(t * PI * 11);
        b(g, 'clap', w);
        g.Lp0 += 0.075 * a * w;
        g.Rp0 -= 0.075 * a * w;
        g.hy += 0.006 * a * w;
        g.nz += 0.06 * Math.sin(t * 8) * w;
      }
    },
    peace: {
      dur: 2.0,
      mood: 'wink',
      f: (t, g, m) => {
        const w = hold(t, 0.12, 0.2);
        b(g, 'peace', w);
        dig(m, 'R', [0, 0, 1, 1], w);
        g.cz -= 0.05 * w;
        g.hrz += 0.05 * w;
        g.nx -= 0.03 * w;
      }
    },
    heart: {
      dur: 2.2,
      mood: 'giggle',
      f: (t, g) => {
        const w = hold(t, 0.14, 0.2);
        b(g, 'heart', w);
        g.Lp2 += 0.05 * bump(t, 0.25, 0.6) * w;
        g.Rp2 += 0.05 * bump(t, 0.25, 0.6) * w;
        g.cx += 0.04 * w;
      }
    },
    nyan: {
      dur: 2.0,
      mood: 'wink',
      f: (t, g) => {
        const w = hold(t, 0.12, 0.2),
          a = Math.sin(t * PI * 4);
        b(g, 'paws', w);
        g.Lp1 += 0.035 * a * w;
        g.Rp1 -= 0.035 * a * w;
        g.nz -= 0.05 * a * w;
      }
    },
    salute: {
      dur: 1.6,
      mood: 'determined',
      f: (t, g) => {
        const w = hold(t, 0.1, 0.2);
        b(g, 'salute', w);
        g.hy += 0.008 * bump(t, 0, 0.25);
        g.nx -= 0.04 * w;
      }
    },
    // 머리카락을 귀 뒤로
    hairfix: {
      dur: 2.0,
      f: (t, g) => {
        const w = hold(t, 0.18, 0.25);
        b(g, 'ear', w);
        g.Rp2 -= 0.06 * smooth(0.3, 0.6, t) * w;
        g.Rp1 -= 0.03 * smooth(0.3, 0.6, t) * w;
      }
    },
    crownfix: {
      dur: 2.0,
      mood: 'determined',
      f: (t, g) => {
        const w = hold(t, 0.16, 0.2);
        b(g, 'crownUp', w);
        g.nz += 0.07 * Math.sin(t * 14) * w * (1 - t);
        g.Lp1 += 0.014 * Math.sin(t * 14) * w;
        g.Rp1 -= 0.014 * Math.sin(t * 14) * w;
      }
    },
    fidget: {
      dur: 2.6,
      mood: 'bashful',
      f: (t, g, m) => {
        const w = hold(t, 0.14, 0.2),
          a = Math.sin(t * 20);
        b(g, 'fidget', w);
        for (const s of ['L', 'R']) dig(m, s, [0.05, 0.8, 0.9, 0.9], w);
        g.Lp0 += 0.014 * (0.5 + 0.5 * a) * w;
        g.Rp0 -= 0.014 * (0.5 + 0.5 * a) * w;
        g.cy += 0.05 * Math.sin(t * 9) * w;
        g.shl += 0.07 * w;
        g.shr += 0.07 * w;
      }
    },
    beg: {
      dur: 2.4,
      mood: 'plead',
      f: (t, g) => {
        const w = hold(t, 0.14, 0.2);
        b(g, 'beg', w);
        g.cx += 0.08 * w;
        g.hy += 0.008 * Math.sin(t * 22) * w;
        g.hz += 0.02 * w;
      }
    },
    yawn: {
      dur: 2.7,
      mood: 'yawn',
      f: (t, g) => {
        const w = hold(t, 0.22, 0.25),
          u = bump(t, 0.1, 0.8);
        b(g, 'cover', w);
        g.Rp2 += 0.02 * w;
        g.nx -= 0.16 * u;
        g.cx -= 0.05 * u;
        g.shl += 0.1 * u;
        g.shr += 0.1 * u;
      }
    },
    // 꾸벅꾸벅 졸다가 화들짝
    nodoff: {
      dur: 3.4,
      mood: 'drowsy',
      f: (t, g) => {
        const d = smooth(0, 0.35, t) * (1 - smooth(0.36, 0.42, t)) + 1.25 * smooth(0.45, 0.78, t) * (1 - smooth(0.8, 0.84, t)),
          up = bump(t, 0.8, 1);
        g.nx += 0.3 * d - 0.1 * up;
        g.cx += 0.07 * d;
        g.nz += 0.06 * d;
        g.hy += 0.02 * up - 0.01 * d;
        g.shl += 0.14 * up;
        g.shr += 0.14 * up;
      }
    },
    tantrum: {
      dur: 1.8,
      mood: 'pout',
      f: (t, g, m) => {
        const w = hold(t, 0.08, 0.15),
          a = Math.sin(t * PI * 9);
        b(g, 'grump', w);
        g.Lp1 += 0.07 * Math.max(0, a) * w;
        g.Rp1 += 0.07 * Math.max(0, -a) * w;
        g.hy -= 0.01 * w;
        g.cz += 0.04 * a * w;
        g.shl += 0.13 * w;
        g.shr += 0.13 * w;
        g.nx += 0.05 * w;
        m.feet = t < 0.95 ? { L: [0, 0.07 * Math.max(0, a) * w, 0], R: [0, 0.07 * Math.max(0, -a) * w, 0] } : null;
      }
    },
    facepalm: {
      dur: 2.0,
      mood: 'dazed',
      f: (t, g) => {
        const w = hold(t, 0.12, 0.25);
        b(g, 'palm', w);
        g.cx += 0.08 * w;
        g.ny += 0.05 * Math.sin(t * 15) * w;
      }
    },
    sigh: {
      dur: 2.0,
      mood: 'jito',
      f: (t, g) => {
        const u = bump(t, 0, 0.4),
          d = smooth(0.35, 0.6, t) * (1 - smooth(0.8, 1, t));
        g.shl += 0.16 * u - 0.05 * d;
        g.shr += 0.16 * u - 0.05 * d;
        g.cx += -0.05 * u + 0.12 * d;
        g.nx += -0.05 * u + 0.16 * d;
        g.hy -= 0.018 * d;
      }
    },
    guts: {
      dur: 1.4,
      mood: 'determined',
      f: (t, g) => {
        const w = hold(t, 0.14, 0.25),
          p = bump(t, 0.14, 0.45);
        b(g, 'guts', w);
        g.Rp1 += (0.08 * p - 0.03) * w;
        g.cy += 0.1 * w;
        g.hy += 0.02 * p - 0.01 * w;
        g.nx -= 0.04 * w;
      }
    },
    // 몸을 기울여 들여다보기
    peek: {
      dur: 2.0,
      mood: 'curious',
      f: (t, g, m, _, o) => {
        const w = hold(t, 0.2, 0.25),
          s = o.side || 1;
        b(g, 'behind', w * 0.9);
        g.cz -= 0.2 * s * w;
        g.nz -= 0.16 * s * w;
        g.hrz += 0.05 * s * w;
        g.cx += 0.12 * w;
        g.hz += 0.02 * w;
      }
    },
    sneeze: {
      dur: 1.9,
      mood: 'yawn',
      f: (t, g) => {
        const u = bump(t, 0, 0.5),
          k = bump(t, 0.5, 0.72),
          w = hold(t, 0.35, 0.25);
        b(g, 'cover', w);
        g.nx += -0.18 * u + 0.4 * k;
        g.cx += -0.1 * u + 0.28 * k;
        g.hy -= 0.03 * k;
        g.shl += 0.16 * k;
        g.shr += 0.16 * k;
      }
    },
    sway: {
      dur: 3.2,
      mood: 'happy',
      f: (t, g) => {
        const w = hold(t, 0.14, 0.18),
          a = Math.sin(t * PI * 4);
        b(g, 'behind', w);
        g.hrz += 0.05 * a * w;
        g.cz -= 0.08 * a * w;
        g.nz -= 0.09 * a * w;
        g.hx += 0.014 * a * w;
      }
    },
    wonder: {
      dur: 2.0,
      mood: 'curious',
      f: (t, g, m) => {
        const w = hold(t, 0.16, 0.22);
        b(g, 'wonder', w);
        dig(m, 'R', [0, 0.9, 1, 1], w);
        g.cz += 0.04 * w;
      }
    }
  };
  // 손을 마주하는 몸짓들 (bond.js가 씁니다)
  Object.assign(ACTS, {
    // 하이파이브: 손바닥을 들고 기다리다가, 맞으면 톡 튐
    high: {
      dur: 4,
      mood: 'sparkle',
      f: (t, g, m, _, o) => {
        const w = hold(t, 0.08, 0.1),
          k = o.hit == null ? 0 : bump(m.t, o.hit, o.hit + 0.35);
        b(g, 'high', w);
        g.Rp2 -= 0.1 * k * w;
        g.Rp1 += 0.03 * k * w;
        g.hy += (0.008 * Math.sin(m.t * 9) + 0.03 * k) * w;
        g.cz -= 0.05 * w;
      }
    },
    // 새끼손가락 걸기
    pinky: {
      dur: 4.2,
      mood: 'soft',
      f: (t, g, m) => {
        const w = hold(t, 0.12, 0.14),
          a = smooth(0.35, 0.45, t) * (1 - smooth(0.8, 0.9, t));
        b(g, 'pinky', w);
        dig(m, 'R', [1, 1, 1, 0], w);
        g.Rp1 += 0.022 * Math.sin(m.t * 8) * a * w;
        g.nx += 0.03 * Math.sin(m.t * 8) * a;
      }
    },
    // 가위바위보: 세 번 흔들고 냄. o.hand = 0 바위, 1 가위, 2 보
    rps: {
      dur: 3.4,
      mood: 'determined',
      f: (t, g, m, _, o) => {
        const w = hold(t, 0.08, 0.14),
          q = clamp((t - 0.06) / 0.36, 0, 1),
          s = smooth(0.42, 0.47, t),
          f = [
            [1, 1, 1, 1],
            [0, 0, 1, 1],
            [0, 0, 0, 0]
          ][o.hand || 0];
        b(g, 'shake', w);
        g.Rp1 -= 0.07 * Math.abs(Math.sin(q * PI * 3)) * w;
        g.hy -= 0.012 * Math.abs(Math.sin(q * PI * 3)) * w;
        g.Rp2 += 0.05 * s * w;
        g.cr = mix(g.cr, o.hand === 2 ? 0.02 : 1, s * w);
        dig(m, 'R', f.map(v => mix(1, v, s)), w);
      }
    },
    // 손키스
    chu: {
      dur: 2.4,
      mood: 'chu',
      f: (t, g) => {
        const w = hold(t, 0.14, 0.2),
          p = smooth(0.42, 0.6, t);
        b(g, 'lips', w);
        g.Rp2 += 0.17 * p * w;
        g.Rp0 -= 0.06 * p * w;
        g.Rp1 -= 0.03 * p * w;
        g.Rf2 += 0.7 * p * w;
        g.Rq1 += 0.9 * p * w;
        g.nz += 0.07 * w;
        g.hz += 0.015 * p * w;
      }
    },
    // 선물을 두 손에 받아 들고 들여다보기
    receive: {
      dur: 2.6,
      mood: 'awe',
      f: (t, g) => {
        const w = hold(t, 0.14, 0.18),
          p = smooth(0.5, 0.7, t);
        b(g, 'cradle', w);
        g.nx += 0.16 * (1 - p) * w;
        g.hy += 0.014 * bump(t, 0.5, 0.75);
      }
    },
    // 새 옷을 입고 한 바퀴
    twirl: {
      dur: 2.3,
      mood: 'smile',
      f: (t, g, m) => {
        const w = hold(t, 0.1, 0.2);
        b(g, 'behind', w * 0.6);
        m.spin = t > 0.97 ? 0 : PI * 2 * smooth(0.08, 0.8, t);
        g.hy += 0.012 * Math.sin(t * PI * 5) * w;
        g.cz -= 0.05 * w;
      }
    },
    // 흥, 하고 고개를 돌렸다가 슬쩍 눈치 보기
    humph: {
      dur: 3.2,
      mood: 'jealous',
      f: (t, g, m, _, o) => {
        const w = hold(t, 0.1, 0.18),
          s = o.side || 1,
          p = bump(t, 0.5, 0.78);
        b(g, 'crossed', w);
        g.ny += 0.55 * s * (1 - 0.75 * p) * w;
        g.cy += 0.16 * s * w;
        g.nx -= 0.07 * w;
        g.shl += 0.08 * w;
        g.shr += 0.08 * w;
      }
    },
    // 눈이 마주치자 못 견디고 피하기
    avert: {
      dur: 2.4,
      mood: 'aside',
      f: (t, g, m, _, o) => {
        const w = hold(t, 0.1, 0.3),
          s = o.side || 1;
        b(g, 'ear', w * 0.95);
        g.ny += 0.34 * s * w;
        g.nx += 0.07 * w;
        g.cz -= 0.04 * s * w;
        g.shl += 0.08 * w;
      }
    }
  });
  if (!CK.POSES.crossed) CK.POSES.crossed = CK.POSES.fidget;
  for (const k in ACTS) if (!CK.ACTS[k]) CK.ACTS[k] = ACTS[k];
  CK.MOE = { moods: Object.keys(MOODS), poses: Object.keys(POSES), acts: Object.keys(ACTS) };

  // ---- 눈동자 ----
  // 표정에 eye가 있으면 눈동자 그림을 바꿔 끼웁니다. 처음 쓸 때 한 번 그려 사람마다 간직합니다
  const heart = (g, x, y, s) => {
      g.beginPath();
      g.moveTo(x, y + s * 0.9);
      g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.75, y - s * 1.15, x, y - s * 0.35);
      g.bezierCurveTo(x + s * 0.75, y - s * 1.15, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
      g.fill();
    },
    star = (g, x, y, s) => {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4,
          r = i % 2 ? s * 0.3 : s;
        g[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * r, y - Math.cos(a) * r);
      }
      g.closePath();
      g.fill();
    },
    DRAW = {
      heart: (g, o) => {
        g.fillStyle = o.heart || '#ff5f8f';
        heart(g, 0, 12, 62);
        g.fillStyle = 'rgba(255,255,255,.92)';
        g.beginPath();
        g.ellipse(-34, -42, 26, 20, -0.5, 0, 7);
        g.fill();
        g.globalAlpha = 0.85;
        heart(g, 50, 64, 15);
        g.globalAlpha = 1;
      },
      star: g => {
        g.fillStyle = '#fff';
        star(g, -30, -40, 62);
        star(g, 44, 48, 40);
        g.globalAlpha = 0.85;
        star(g, -38, 66, 22);
        star(g, 52, -38, 17);
        g.globalAlpha = 1;
      },
      wet: g => {
        g.fillStyle = 'rgba(255,255,255,.95)';
        g.beginPath();
        g.ellipse(-36, -46, 42, 35, -0.4, 0, 7);
        g.ellipse(42, 52, 28, 23, -0.4, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.5)';
        g.beginPath();
        g.ellipse(0, 96, 82, 24, 0, 0, 7);
        g.fill();
      }
    };
  CK.eyeMap = (P, kind) => {
    const M = (P.eyes = P.eyes || {});
    if (M[kind]) return M[kind];
    const c = CK.drawIris(P.spec.face.iris),
      g = c.getContext('2d');
    for (const x of [256, 768]) {
      g.save();
      g.translate(x, 256);
      g.beginPath();
      g.ellipse(0, 0, 112, 129, 0, 0, 7);
      g.clip();
      DRAW[kind](g, P.spec.face.iris);
      g.restore();
    }
    return (M[kind] = CK.tex(c));
  };
  const eyes = (P, kind) => {
    if ((P.eyeNow || '') === (kind || '') || !P.face.parts) return;
    const part = P.face.parts.find(q => q.key === 'iris'),
      u = part && part.mesh.material.uniforms.map;
    if (!u) return;
    if (!P.eyes) P.eyes = { '': u.value };
    u.value = kind ? CK.eyeMap(P, kind) : P.eyes[''];
    P.eyeNow = kind || '';
  };
  // ---- 잔표정 ----
  // 가만히 있을 때도 천천히 감았다 뜨고, 눈썹을 까딱하고, 입꼬리를 올립니다. [걸리는 시간, 더할 모양(k 0~1)]
  const TINY = [
    [1.1, (e, k) => ((e.blinkL = Math.max(e.blinkL, 0.95 * k * (1 - e.joyL))), (e.blinkR = Math.max(e.blinkR, 0.95 * k * (1 - e.joyR))))],
    [0.9, (e, k) => (e.browUp += 0.3 * k)],
    [1.6, (e, k) => (e.up = Math.min(1, e.up + 0.28 * k))],
    [0.7, (e, k) => ((e.U = Math.min(1, e.U + 0.22 * k)), (e.browSad = Math.min(1, e.browSad + 0.12 * k)))],
    [1.4, (e, k) => (e.iris += 0.07 * k)]
  ];
  const calmFace = b => !b.joyL && !b.joyR && !b.cross && !(b.blinkL > 0.3);
  function shade(m, e, dt) {
    // 부끄러움은 표정이 풀려도 볼에 조금 남습니다
    const base = CK.MOODS[m.P.feel] || {};
    m.glow = Math.max(m.flashT > 0 ? base.blush || 0 : 0, (m.glow || 0) * Math.exp(-dt / 3.5));
    e.blush = Math.max(e.blush, 0.6 * m.glow);
    if (m.warm) e.blush = Math.min(1, e.blush + 0.5 * m.warm); // 눈 맞춤으로 달아오른 정도
    const q = m.tiny;
    if (q) {
      const k = (m.t - q.t) / q.d;
      if (k >= 1) m.tiny = null;
      else q.f(e, Math.sin(Math.max(0, k) * PI));
    } else if (m.t > (m.tinyAt || (m.tinyAt = m.t + 2))) {
      m.tinyAt = m.t + 2.5 + Math.random() * 5;
      if (calmFace(base) && !(m.talk > 0)) {
        const p = TINY[Math.floor(Math.random() * TINY.length)];
        m.tiny = { t: m.t, d: p[0], f: p[1] };
      }
    }
    return e;
  }

  // ---- 온몸의 기분 ----
  // body = { tense 긴장, glad 신남, tired 지침 } 0~1. 무엇을 하고 있든 어깨, 고개, 숨에 조금씩 섞입니다
  const M = CK.Motion.prototype,
    compose = M.compose,
    play = M.play,
    faceStep = M.faceStep,
    bones = M.bones,
    fingers = M.fingers;
  M.faceStep = function (dt) {
    const F = this.P.face,
      apply = F.apply;
    F.apply = e => apply.call(F, shade(this, e, dt));
    try {
      faceStep.call(this, dt);
    } finally {
      delete F.apply;
    }
    eyes(this.P, (CK.MOODS[this.P.feel] || {}).eye);
  };
  // 한 바퀴 돌기: 자리를 잡는 각도(yaw)는 그대로 두고 그릴 때만 더합니다
  M.bones = function () {
    if (!this.act || this.act.name !== 'twirl') this.spin = 0;
    const y = this.v.yaw;
    this.v.yaw = y + (this.spin || 0);
    bones.call(this);
    this.v.yaw = y;
  };
  M.compose = function (dt) {
    this.fing = null;
    compose.call(this, dt);
    const B = this.body;
    if (!B) return;
    const g = this.goal,
      t = this.t,
      n = (this.bodyNow = this.bodyNow || { tense: 0, glad: 0, tired: 0 });
    for (const k in n) n[k] += ((B[k] || 0) - n[k]) * (1 - Math.exp(-dt * 2.5));
    const q = n.tense,
      j = n.glad,
      d = n.tired;
    g.shl += 0.1 * q - 0.03 * d;
    g.shr += 0.1 * q - 0.03 * d;
    g.cx += 0.05 * q + 0.07 * d + 0.012 * d * Math.sin(t * 2.3);
    g.nx += 0.04 * q + 0.08 * d;
    g.hx += 0.0016 * q * Math.sin(t * 31); // 떨림
    g.cz += 0.03 * j * Math.sin(t * 3.4);
    g.nz += 0.045 * j * Math.sin(t * 3.4 + 0.5);
    g.hy += 0.005 * j * Math.abs(Math.sin(t * 3.4));
  };
  M.play = function (name, o) {
    if (this.act) {
      this.air = 0;
      this.feet = null;
    } // 뛰던 중에 바뀌어도 공중에 남지 않게
    return play.call(this, name, o);
  };
  M.fingers = function (s, c) {
    fingers.call(this, s, c);
    const F = this.fing && this.fing[s];
    if (!F || F.w < 0.01) return;
    const k = s === 'L' ? 1 : -1;
    ['Index', 'Middle', 'Ring', 'Little'].forEach((f, i) => {
      const a = mix(c, F.d[i], F.w) * (1.25 + i * 0.06) * k;
      for (const [n, m] of [
        [1, 1],
        [2, 1.25],
        [3, 0.8]
      ])
        this.B[s + '_' + f + n].rotation.z = -a * m;
    });
  };
})(typeof self !== 'undefined' ? self : globalThis);
