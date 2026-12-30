// 움직임: 자세 값을 스프링으로 따라가게 하고, 팔다리는 손발이 갈 곳에서 거꾸로 풉니다(IK).
(function (root) {
  'use strict';
  const CK = root.CK, { clamp, mix, smooth } = CK, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qp = new THREE.Quaternion(), E = new THREE.Euler();
  const vec = a => new THREE.Vector3(a[0], a[1], a[2]);
  // 표정 묶음. face 값의 이름은 CK.FACE
  CK.MOODS = {
    calm: { up: .25 }, happy: { up: .7, browJoy: .5, blush: .25 }, smile: { joyL: 1, joyR: 1, up: .8, browJoy: .8, blush: .5 }, laugh: { joyL: 1, joyR: 1, A: .75, up: .5, browJoy: 1, blush: .55 },
    proud: { joyL: 1, joyR: 1, grin: .55, browUp: .5, blush: .35 }, surprise: { wide: .8, browUp: .8, O: .5, iris: .82 }, panic: { wide: 1, browSad: 1, browUp: .4, wave: .5, A: .55, iris: .62, gloom: .55 }, oops: { browSad: 1, blinkL: .25, blinkR: .25, I: .5, gazeX: .8, gazeY: -.3 },
    sad: { eyeSad: .8, browSad: 1, down: .5, gazeY: -.5 }, teary: { eyeSad: 1, browSad: 1, wave: .8, blush: .35 }, pout: { eyeAngry: .25, browAngry: .45, down: .7, blush: .5, hatch: .5, gazeX: -.7 }, angry: { eyeAngry: .7, browAngry: 1, down: .6 },
    shy: { eyeSad: .3, browSad: .6, blush: 1, hatch: .8, up: .3, gazeX: .5, gazeY: -.5 }, focus: { browAngry: .4, eyeAngry: .2, U: .15, blinkL: .12, blinkR: .12 }, sleepy: { blinkL: .55, blinkR: .55, browSad: .3 }, asleep: { blinkL: 1, blinkR: 1, O: .12 }, squeeze: { cross: 1, browSad: .6, wave: .7, blush: .4 },
    curious: { wide: .3, browUp: .5, U: .1, iris: 1.04 }, smug: { blinkL: .3, blinkR: .3, browUp: .3, grin: .3, up: .6, gazeX: .2 }
  };
  // 자세. L/R은 [손 위치, 손가락 방향, 손바닥 방향, 팔꿈치 방향]. 오른손은 x를 뒤집어 씁니다
  const mir = h => h.map(v => [-v[0], v[1], v[2]]), both = h => ({ L: h, R: mir(h) });
  CK.POSES = {
    rest: both([[.205, .855, .085], [-.02, -1, .16], [-1, 0, .1], [.25, 0, -1]]),
    clasp: { L: [[.030, 1.03, .215], [-.75, -.55, .25], [.1, -.2, -1], [1, -.2, -.35]], R: [[-.030, 1.045, .205], [.75, -.55, .25], [-.1, -.2, -1], [-1, -.2, -.35]], curlL: .35, curlR: .35 },
    apron: { L: [[.10, .98, .22], [-.35, -.9, .2], [0, 0, -1], [1, 0, -.3]], R: [[-.10, .98, .22], [.35, -.9, .2], [0, 0, -1], [-1, 0, -.3]], curlL: .7, curlR: .7 },
    hips: Object.assign(both([[.165, 1.125, .055], [-.55, -.25, .75], [-.75, -.3, -.4], [1, -.15, -.45]]), { curlL: .45, curlR: .45, chest: [-.06, 0, 0] }),
    think: { L: [[-.02, 1.15, .195], [-1, .05, .1], [0, -1, -.1], [1, -.3, -.2]], R: [[-.020, 1.408, .158], [.35, .9, -.1], [.35, 0, -1], [-1, -.6, .1]], curlL: .3, curlR: .62, head: [.05, .05, -.10] },
    hush: { L: [[.10, .98, .20], [-.3, -.9, .2], [-.3, 0, -1], [1, 0, -.3]], R: [[-.035, 1.462, .175], [.55, .8, .05], [.1, .1, -1], [-1, -.5, .1]], curlL: .4, curlR: .25 },
    startle: Object.assign(both([[.155, 1.40, .135], [.10, .98, .10], [-.35, .1, 1], [.9, -1, -.2]]), { curlL: .08, curlR: .08, chest: [-.10, 0, 0], head: [-.04, 0, 0] }),
    fists: Object.assign(both([[.095, 1.295, .215], [-.2, .95, .2], [-1, 0, -.2], [.9, -1, .1]]), { curlL: 1, curlR: 1 }),
    cheer: Object.assign(both([[.215, 1.72, .06], [.05, 1, 0], [-.4, 0, 1], [1, .1, .1]]), { curlL: .9, curlR: .9, chest: [-.10, 0, 0], head: [-.08, 0, 0] }),
    wave: { L: [[.205, .855, .085], [-.02, -1, .16], [-1, 0, .1], [.25, 0, -1]], R: [[-.285, 1.535, .16], [-.12, 1, .05], [0, .1, 1], [-1, -.8, 0]], curlL: .25, curlR: .05, head: [0, 0, .07] },
    behind: { L: [[.035, 1.02, -.165], [-.8, -.5, 0], [0, .2, -1], [1, 0, -.8]], R: [[-.035, 1.03, -.175], [.8, -.5, 0], [0, .2, -1], [-1, 0, -.8]], curlL: .4, curlR: .4 },
    cheeks: Object.assign(both([[.088, 1.475, .110], [-.12, 1, -.25], [-1, .05, -.25], [1, -1, .1]]), { curlL: .15, curlR: .15, head: [.10, 0, 0] }),
    flail: Object.assign(both([[.36, 1.40, .20], [.7, .7, .2], [0, -.4, 1], [.5, -1, -.2]]), { curlL: .02, curlR: .02 }),
    carry: Object.assign(both([[.125, 1.14, .30], [-.25, .1, 1], [-1, .1, 0], [1, -.6, -.3]]), { curlL: .45, curlR: .45 }),
    // 쪼그려 앉아 두 손으로 턱을 괴고 조는 자세
    nap: Object.assign(both([[.075, .93, .30], [-.10, .95, -.15], [-1, .05, -.25], [1, -1, .1]]), { curlL: .5, curlR: .5, chest: [.30, 0, 0], head: [.16, 0, .10], hip: [-.47, -.10, .10] }),
    droop: Object.assign(both([[.15, .85, .17], [-.05, -1, .1], [-1, 0, .1], [.3, 0, -1]]), { curlL: .3, curlR: .3, chest: [.20, 0, 0], head: [.26, 0, 0] })
  };
  const KEYS = ['px', 'pz', 'yaw', 'hx', 'hy', 'hz', 'hrx', 'hry', 'hrz', 'cx', 'cy', 'cz', 'nx', 'ny', 'nz', 'cl', 'cr', 'shl', 'shr', 'tuck']; for (const s of ['L', 'R']) for (const k of ['p', 'f', 'q', 'e']) for (let i = 0; i < 3; i++) KEYS.push(s + k + i);

  CK.Motion = class {
    constructor(person) { this.P = person; this.B = person.bones; this.R = person.rig.rest; this.v = {}; this.d = {}; this.goal = {}; for (const k of KEYS) this.v[k] = this.d[k] = this.goal[k] = 0; this.mood = 'calm'; this.moodW = 1; this.faceNow = Object.assign({}, CK.FACE); this.pose = 'rest'; this.poseHold = null; this.t = 0; this.blinkAt = 1.5; this.blink = 0; this.phase = 0; this.speed = 0; this.look = null; this.gaze = [0, 0]; this.sac = [0, 0]; this.sacAt = 0; this.talk = 0; this.act = null; this.arm = { L: null, R: null }; this.freq = 2.6; this.damp = .74; this.rate = 1; this.compose(0); for (const k of KEYS) this.v[k] = this.goal[k]; this.legLen = { a: this.R.L_UpperLeg[1] - this.R.L_LowerLeg[1], b: this.R.L_LowerLeg[1] - this.R.L_Foot[1] }; this.trip = 0; }
    // 한 번 하고 마는 몸짓. f(t, goal, motion)이 false면 끝
    play(name, o) { const a = CK.ACTS[name]; if (!a) throw new Error('없는 몸짓 ' + name); this.act = { f: a.f, dur: (o && o.dur) || a.dur, t: 0, o: o || {}, name }; if (a.mood) this.flash(a.mood, this.act.dur + .3); return this.act; }
    flash(mood, sec) { this.flashMood = mood; this.flashT = sec; }
    compose(dt) {
      const g = this.goal, t = this.t, P = CK.POSES[this.pose] || CK.POSES.rest, br = Math.sin(t * 1.75), sw = Math.sin(t * .62), sw2 = Math.sin(t * .37 + 1);
      const set = (s, h) => { const c = s === 'L' ? 1 : -1; ['p', 'f', 'q', 'e'].forEach((k, n) => { for (let i = 0; i < 3; i++) g[s + k + i] = h[n][i]; }); };
      set('L', P.L); set('R', P.R); g.cl = P.curlL == null ? .28 : P.curlL; g.cr = P.curlR == null ? .28 : P.curlR; const c = P.chest || [0, 0, 0], h = P.head || [0, 0, 0];
      g.hx = sw * .011; g.hy = -.004 + br * .0015; g.hz = 0; g.hrx = 0; g.hry = sw2 * .03; g.hrz = -sw * .022; g.cx = c[0] + .012 * br + .02; g.cy = c[1] - sw2 * .03; g.cz = c[2] + sw * .022; g.nx = h[0] + .02 * Math.sin(t * .9); g.ny = h[1] + .03 * sw2; g.nz = h[2] + .025 * Math.sin(t * .5 + 2); g.shl = g.shr = br * .012; g.tuck = 0; if (P.hip) { g.hy += P.hip[0]; g.hz += P.hip[1] || 0; g.hrx += P.hip[2] || 0; }
      for (const s of ['L', 'R']) g[s + 'p1'] += br * .004;
      // 걷기
      const v = this.speed, w = clamp(v / .8, 0, 1.6); if (w > .02) { const a = Math.sin(this.phase), b = Math.sin(this.phase * 2); g.hy += -.012 * w + b * .010 * w; g.hx += a * .012 * w; g.hrz += a * .03 * w; g.hry += Math.cos(this.phase) * .07 * w; g.cy -= Math.cos(this.phase) * .10 * w; g.cx += .04 * w; g.nz -= a * .02 * w; if (this.pose === 'rest') { g.Lp2 += -Math.cos(this.phase) * .11 * w; g.Rp2 += Math.cos(this.phase) * .11 * w; g.Lp1 += .02 * w; g.Rp1 += .02 * w; } }
      // 바라보기
      if (this.look) { const hw = this.B.Head.getWorldPosition(X), dx = this.look.x - hw.x, dy = this.look.y - (hw.y + .06), dz = this.look.z - hw.z, yaw = Math.atan2(dx, dz) - this.v.yaw, a = Math.atan2(Math.sin(yaw), Math.cos(yaw)), pi = Math.atan2(dy, Math.hypot(dx, dz)); const k = this.lookW == null ? 1 : this.lookW, ya = clamp(a, -1.15, 1.15) * k; g.ny += ya * .62; g.cy += ya * .16; g.nx -= clamp(pi, -.7, .6) * .62 * k; this.gazeGoal = [clamp((a - ya * .78) * 2.4, -1, 1), clamp(pi * .38 * 2.4, -1, 1)]; } else this.gazeGoal = [0, 0];
      for (const s of ['L', 'R']) { const a = this.arm[s]; if (a) { if (a.p) { const q = this.local(a.p); for (let i = 0; i < 3; i++) g[s + 'p' + i] = q[i]; } for (const [k, n] of [['f', 'f'], ['q', 'q'], ['e', 'e']]) if (a[n]) for (let i = 0; i < 3; i++) g[s + k + i] = a[n][i]; if (a.curl != null) g[s === 'L' ? 'cl' : 'cr'] = a.curl; } }
      if (this.act) { const A = this.act; A.t += dt * (A.o.speed || 1); A.f(A.t / A.dur, g, this, A.t, A.o); if (A.t >= A.dur) { this.act = null; if (A.o.done) A.o.done(); } }
    }
    // 세상 좌표를 몸 기준으로
    local(p) { const c = Math.cos(this.v.yaw), s = Math.sin(this.v.yaw), x = p.x - this.v.px, z = p.z - this.v.pz; return [c * x - s * z, p.y - (this.floor || 0), s * x + c * z]; }
    place(x, z, yaw) { for (const [k, q] of [['px', x], ['pz', z], ['yaw', yaw]]) if (q != null) { this.v[k] = this.goal[k] = q; this.d[k] = 0; } }
    update(dt, wind) {
      dt = Math.min(dt, .05) * this.rate; this.t += dt; const vv = this.v, d = this.d, g = this.goal; this.compose(dt);
      this.phase += dt * Math.PI * 2 * (this.speed > .02 ? .95 + this.speed * .55 : 0);
      const n = Math.max(1, Math.ceil(dt / .01)), h = dt / n; for (const k of KEYS) { if (k === 'px' || k === 'pz' || k === 'yaw') { vv[k] = g[k]; continue; } const f = (/^[LR]|^c[lr]/.test(k) ? this.freq * 1.15 : /^n/.test(k) ? this.freq * .95 : this.freq) * Math.PI * 2 * (this.act && this.act.o.snap || 1), z = this.damp; for (let i = 0; i < n; i++) { d[k] += (f * f * (g[k] - vv[k]) - 2 * z * f * d[k]) * h; vv[k] += d[k] * h; } }
      this.bones(); this.faceStep(dt); this.P.settle(dt, wind);
    }
    rot(b, x, y, z) { b.rotation.set(x, y, z, 'YXZ'); }
    bones() {
      const v = this.v, B = this.B, R = this.R; this.P.group.position.set(v.px, this.floor || 0, v.pz); this.P.group.rotation.y = v.yaw;
      B.Hips.position.set(R.Hips[0] + v.hx, R.Hips[1] + v.hy, R.Hips[2] + v.hz); this.rot(B.Hips, v.hrx, v.hry, v.hrz); this.rot(B.Spine, v.cx * .3, v.cy * .25, v.cz * .4); this.rot(B.Chest, v.cx * .4, v.cy * .4, v.cz * .4); this.rot(B.UpperChest, v.cx * .3, v.cy * .35, v.cz * .2); this.rot(B.Neck, v.nx * .4 - v.cx * .25, v.ny * .4, v.nz * .4 - v.cz * .3); this.rot(B.Head, v.nx * .6 - v.cx * .25, v.ny * .6, v.nz * .6 - v.cz * .3);
      B.L_Shoulder.rotation.set(0, 0, v.shl); B.R_Shoulder.rotation.set(0, 0, -v.shr); this.P.group.updateMatrixWorld(true);
      for (const s of ['L', 'R']) { this.armIK(s); this.legIK(s); this.fingers(s, s === 'L' ? v.cl : v.cr); }
    }
    setWorld(b, x, y) { X.copy(x).normalize(); Z.crossVectors(X, y).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); Q.setFromRotationMatrix(M); b.parent.getWorldQuaternion(Qp); b.quaternion.copy(Qp.invert().multiply(Q)); b.updateMatrixWorld(true); }
    solve(S, T, pole, a, b) { const d = T.clone().sub(S), l = clamp(d.length(), Math.abs(a - b) + .01, (a + b) * .9995); d.normalize(); const c = (a * a + l * l - b * b) / (2 * l), h = Math.sqrt(Math.max(0, a * a - c * c)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), e = S.clone().addScaledVector(d, c).addScaledVector(p, h), w = S.clone().addScaledVector(d, l); const n = new THREE.Vector3().crossVectors(e.clone().sub(S), w.clone().sub(e)); if (n.lengthSq() < 1e-9) n.crossVectors(p, d).negate(); return { e, w, n: n.normalize() }; }
    armIK(s) {
      const v = this.v, B = this.B, k = s === 'L' ? 1 : -1, W = this.P.group.matrixWorld, up = B[s + '_UpperArm'], lo = B[s + '_LowerArm'], ha = B[s + '_Hand'], S = up.getWorldPosition(new THREE.Vector3()), g = i => new THREE.Vector3(v[s + i + 0], v[s + i + 1], v[s + i + 2]), T = g('p').applyMatrix4(W), rot = a => a.transformDirection(W);
      const f = rot(g('f')), p = rot(g('q')), e = rot(g('e')); T.addScaledVector(f, -.045); const r = this.solve(S, T, e, lo.position.length(), ha.position.length());
      this.setWorld(up, r.e.clone().sub(S).multiplyScalar(k), r.n.clone().multiplyScalar(-k)); this.setWorld(lo, r.w.clone().sub(r.e).multiplyScalar(k), r.n.clone().multiplyScalar(-k)); this.setWorld(ha, f.multiplyScalar(k), p.negate());
    }
    legIK(s) {
      const v = this.v, B = this.B, k = s === 'L' ? 1 : -1, up = B[s + '_UpperLeg'], lo = B[s + '_LowerLeg'], ft = B[s + '_Foot'], R = this.R, w = clamp(this.speed / .8, 0, 1.6), ph = this.phase + (k > 0 ? 0 : Math.PI), st = .15 * Math.min(1.25, w), lift = Math.max(0, Math.sin(ph)) * .075 * Math.min(1, w), z = -Math.cos(ph) * st * Math.sign(this.dirZ || 1), F = new THREE.Vector3(R[s + '_Foot'][0] + k * .012, R[s + '_Foot'][1] + lift + v.tuck * .16, R[s + '_Foot'][2] + z - v.tuck * .12);
      if (this.feet) { F.x += this.feet[s][0]; F.y += this.feet[s][1]; F.z += this.feet[s][2]; } if (this.air) F.y += this.air; F.applyMatrix4(this.P.group.matrixWorld); const S = up.getWorldPosition(new THREE.Vector3()), W = this.P.group.matrixWorld, pole = new THREE.Vector3(k * .12, 0, 1).transformDirection(W), r = this.solve(S, F, pole, lo.position.length(), ft.position.length());
      const frame = (b, dir) => { Y.copy(dir).normalize().negate(); X.copy(r.n); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); Q.setFromRotationMatrix(M); b.parent.getWorldQuaternion(Qp); b.quaternion.copy(Qp.invert().multiply(Q)); b.updateMatrixWorld(true); }; frame(up, r.e.clone().sub(S)); frame(lo, r.w.clone().sub(r.e)); const pitch = (w > .02 ? Math.max(0, Math.sin(ph + 1.1)) * .5 * Math.min(1, w) : 0) + v.tuck * .7; Q.setFromEuler(E.set(pitch, v.yaw + k * .10, 0, 'YXZ')); ft.parent.getWorldQuaternion(Qp); ft.quaternion.copy(Qp.invert().multiply(Q));
    }
    fingers(s, c) { const k = s === 'L' ? 1 : -1, B = this.B; ['Index', 'Middle', 'Ring', 'Little'].forEach((f, i) => { const a = (c * (1.25 + i * .06) + (1 - c) * .04 * i) * k; for (const [n, m] of [[1, 1], [2, 1.25], [3, .8]]) B[s + '_' + f + n].rotation.set(0, n === 1 ? (i - 1.2) * -.05 * (1 - c) * k : 0, -a * m); }); B[s + '_Thumb1'].rotation.set(0, -.25 * c * k, -.25 * c * k); B[s + '_Thumb2'].rotation.set(0, .5 * c * k, 0); B[s + '_Thumb3'].rotation.set(0, .55 * c * k, 0); }
    faceStep(dt) {
      this.P.feel = this.flashT > 0 ? this.flashMood : this.mood; const F = this.faceNow, base = CK.MOODS[this.P.feel] || {}; if (this.flashT > 0) this.flashT -= dt; const k = 1 - Math.exp(-dt * 13);
      if (this.t > this.blinkAt) { this.blink = 1; this.blinkAt = this.t + 1.6 + Math.random() * 3.6; if (Math.random() < .18) this.blinkAt = this.t + .28; } this.blink = Math.max(0, this.blink - dt / .16); const bl = Math.sin(Math.min(1, this.blink) * Math.PI);
      if (this.t > this.sacAt) { this.sacAt = this.t + .5 + Math.random() * 2; this.sac = [(Math.random() - .5) * .25, (Math.random() - .5) * .16]; }
      for (const n in F) { if (n === 'blinkL' || n === 'blinkR') continue; let want = base[n] == null ? (n === 'iris' ? 1 : 0) : base[n]; if (n === 'gazeX') want += this.gazeGoal[0] + this.sac[0]; if (n === 'gazeY') want += this.gazeGoal[1] + this.sac[1]; F[n] += (want - F[n]) * (n[0] === 'g' && n !== 'grin' && n !== 'gasp' && n !== 'gloom' ? 1 - Math.exp(-dt * 24) : n === 'blush' || n === 'hatch' || n === 'gloom' ? 1 - Math.exp(-dt * 5) : k); }
      this.bL = (this.bL || 0) + ((base.blinkL || 0) - (this.bL || 0)) * k; this.bR = (this.bR || 0) + ((base.blinkR || 0) - (this.bR || 0)) * k; const open = 1 - F.joyL; const out = Object.assign({}, F, { blinkL: Math.max(this.bL, bl * open), blinkR: Math.max(this.bR, bl * open) });
      if (this.talk > 0) { this.talk -= dt; const m = Math.abs(Math.sin(this.t * 11) * Math.sin(this.t * 5.3 + 1)); out.A = Math.max(out.A * .3, m * .55); out.O = out.O * .4 + Math.max(0, Math.sin(this.t * 7.1)) * .22; out.up *= .5; }
      this.P.face.apply(out);
    }
  };
  // 몸짓 모음
  const bump = (t, a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return Math.sin(x * Math.PI); };
  const pose = (g, name, w) => { const P = CK.POSES[name]; for (const s of ['L', 'R']) ['p', 'f', 'q', 'e'].forEach((k, n) => { for (let i = 0; i < 3; i++) g[s + k + i] = mix(g[s + k + i], P[s][n][i], w); }); g.cl = mix(g.cl, P.curlL == null ? .28 : P.curlL, w); g.cr = mix(g.cr, P.curlR == null ? .28 : P.curlR, w); if (P.chest) g.cx += P.chest[0] * w; if (P.head) { g.nx += P.head[0] * w; g.ny += P.head[1] * w; g.nz += P.head[2] * w; } };
  CK.blendPose = pose;
  const hold = (t, a, b) => smooth(0, a, t) * (1 - smooth(1 - b, 1, t));
  CK.ACTS = {
    nod: { dur: .9, f: (t, g) => { g.nx += .22 * (bump(t, 0, .45) + .7 * bump(t, .45, .95)); } },
    shake: { dur: 1.1, f: (t, g) => { g.ny += .32 * Math.sin(t * Math.PI * 4) * (1 - t); } },
    tilt: { dur: 1.5, mood: 'curious', f: (t, g) => { const w = hold(t, .2, .25); g.nz += .24 * w; g.cz += .04 * w; pose(g, 'think', w * .0); } },
    bow: { dur: 1.9, f: (t, g) => { const w = hold(t, .3, .3); g.cx += .62 * w; g.hrx += .16 * w; g.hz -= .05 * w; g.nx += .18 * w; pose(g, 'clasp', w); } },
    cheer: { dur: 1.5, mood: 'laugh', f: (t, g, m) => { pose(g, 'cheer', hold(t, .12, .22)); const c = bump(t, 0, .16), j = bump(t, .16, .48), l = bump(t, .48, .64); g.hy += -.07 * c + .13 * j - .06 * l; m.air = Math.max(0, .11 * j); g.tuck += j * .55; if (t >= .98) m.air = 0; } },
    hop: { dur: .75, f: (t, g, m) => { const c = bump(t, 0, .25), j = bump(t, .22, .72), l = bump(t, .72, 1); g.hy += -.05 * c + .09 * j - .04 * l; m.air = Math.max(0, .075 * j); if (t >= .97) m.air = 0; } },
    startle: { dur: 1.3, mood: 'panic', f: (t, g, m) => { const w = hold(t, .06, .25); pose(g, 'startle', w); const j = bump(t, 0, .22); g.hy += .07 * j - .035 * w; m.air = Math.max(0, .06 * j); g.hz -= .06 * w; g.shl += .16 * w; g.shr += .16 * w; if (t > .9) m.air = 0; } },
    flail: { dur: 1.7, mood: 'panic', f: (t, g) => { const w = hold(t, .1, .2), a = Math.sin(t * 46), b = Math.cos(t * 46); pose(g, 'flail', w); g.Lp1 += a * .13 * w; g.Rp1 -= a * .13 * w; g.Lp2 += b * .07 * w; g.Rp2 -= b * .07 * w; g.cz += a * .05 * w; g.ny += b * .10 * w; g.hy += Math.abs(a) * .012 * w; } },
    pat: { dur: 2.6, mood: 'smile', f: (t, g) => { const w = hold(t, .12, .2); g.nx += (.16 + .02 * Math.sin(t * 38)) * w; g.nz += .06 * Math.sin(t * 19) * w; g.hy -= .022 * w; g.shl += .10 * w; g.shr += .10 * w; pose(g, 'clasp', w * .9); } },
    scold: { dur: 2.4, mood: 'teary', f: (t, g) => { const w = hold(t, .12, .25); pose(g, 'apron', w); g.nx += .26 * w; g.cx += .10 * w; g.shl += .13 * w; g.shr += .13 * w; g.hy -= .02 * w; } },
    sulk: { dur: 2.6, mood: 'pout', f: (t, g) => { const w = hold(t, .15, .2); g.ny -= .55 * w; g.cy -= .2 * w; g.nx -= .05 * w; pose(g, 'hips', w); } },
    proud: { dur: 2.2, mood: 'proud', f: (t, g) => { const w = hold(t, .12, .2); pose(g, 'hips', w); g.nx -= .14 * w; g.cx -= .05 * w; g.hy += .012 * Math.sin(t * 14) * w; } },
    shy: { dur: 2.6, mood: 'shy', f: (t, g) => { const w = hold(t, .15, .2); pose(g, 'cheeks', w); g.cy += .10 * Math.sin(t * 9) * w; g.hry += .06 * Math.sin(t * 9) * w; } },
    wave: { dur: 2, mood: 'happy', f: (t, g) => { const w = hold(t, .15, .2), a = Math.sin(t * 25); pose(g, 'wave', w); g.Rp0 += a * .045 * w; g.Rf0 += a * .35 * w; } },
    shiver: { dur: 1.4, mood: 'squeeze', f: (t, g) => { const w = hold(t, .1, .2), a = Math.sin(t * 90); pose(g, 'fists', w); g.cy += a * .02 * w; g.hx += a * .004 * w; g.shl += .14 * w; g.shr += .14 * w; g.nx += .08 * w; } },
    slip: { dur: 1.9, mood: 'panic', f: (t, g, m) => { const a = Math.sin(t * 40) * (1 - t), w = hold(t, .05, .25); pose(g, 'flail', w); g.Lp1 += a * .16; g.Rp1 -= a * .16; g.cx += (-.30 * Math.cos(t * 13)) * w * (1 - t * .6); g.hz += -.09 * w * Math.cos(t * 13); g.hy -= .06 * w; m.feet = t < .97 ? { L: [0, Math.max(0, a) * .05, a * .14], R: [0, Math.max(0, -a) * .05, -a * .14] } : null; } },
    blow: { dur: 1.8, mood: 'focus', f: (t, g) => { const w = hold(t, .2, .2); pose(g, 'hush', w); g.nx += .12 * w; g.cx += .14 * w; } },
    stretch: { dur: 2.6, mood: 'sleepy', f: (t, g) => { const w = hold(t, .3, .3); pose(g, 'cheer', w); g.hy += .012 * w; g.cz += .10 * Math.sin(t * 5) * w; } }
  };
})(typeof self !== 'undefined' ? self : globalThis);
