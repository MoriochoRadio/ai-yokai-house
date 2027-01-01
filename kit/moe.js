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
    mischief: { blinkL: 0.3, blinkR: 0.3, browAngry: 0.3, browUp: 0.25, grin: 0.55, up: 0.8, gazeX: 0.3, blush: 0.25 }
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
    mischief: [0.45, 0.3, 2.2, 0, -0.04]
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
  for (const k in ACTS) if (!CK.ACTS[k]) CK.ACTS[k] = ACTS[k];
  CK.MOE = { moods: Object.keys(MOODS), poses: Object.keys(POSES), acts: Object.keys(ACTS) };

  // ---- 온몸의 기분 ----
  // body = { tense 긴장, glad 신남, tired 지침 } 0~1. 무엇을 하고 있든 어깨, 고개, 숨에 조금씩 섞입니다
  const M = CK.Motion.prototype,
    compose = M.compose,
    play = M.play,
    fingers = M.fingers;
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
