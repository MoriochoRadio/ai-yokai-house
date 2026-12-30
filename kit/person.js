// 한 사람 세우기: 뼈대 + 얼굴 + 몸 + 머리 + 옷 + 흔들림. 움직임은 motion.js가 맡습니다.
(function (root) {
  'use strict';
  const CK = root.CK,
    V = CK.V,
    { clamp, mix, smooth } = CK,
    v0 = new THREE.Vector3(),
    v1 = new THREE.Vector3(),
    v2 = new THREE.Vector3(),
    v3 = new THREE.Vector3(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    q2 = new THREE.Quaternion(),
    m0 = new THREE.Matrix4();
  // 흔들리는 사슬 (머리, 고름, 댕기). 끝점을 시간에 따라 따라가게 한 뒤 뼈를 그쪽으로 돌립니다
  CK.Spring = class {
    constructor(rig, names, o) {
      this.o = Object.assign({ stiff: 60, drag: 6, grav: 2.2, wind: 1 }, o);
      this.j = names.map((n, i) => {
        const b = rig.bones[n],
          nx = rig.bones[names[i + 1]],
          ax = nx ? nx.position.clone() : i ? b.position.clone() : new THREE.Vector3(0, -0.05, 0);
        return { b, ax: ax.clone().normalize(), len: ax.length(), p: null, v: new THREE.Vector3(), rest: b.quaternion.clone() };
      });
    }
    reset() {
      for (const j of this.j) j.p = null;
    }
    step(dt, wind, t) {
      const o = this.o;
      for (let i = 0; i < this.j.length; i++) {
        const j = this.j[i],
          pa = j.b.parent;
        pa.updateWorldMatrix(false, false);
        pa.getWorldQuaternion(q0);
        v0.copy(j.b.position).applyMatrix4(pa.matrixWorld); // 뿌리
        const aim = v1.copy(j.ax).applyQuaternion(q0).multiplyScalar(j.len).add(v0);
        if (!j.p || j.p.distanceTo(aim) > 0.6) {
          j.p = aim.clone();
          j.v.set(0, 0, 0);
        }
        const n = Math.max(1, Math.ceil(dt / 0.012)),
          h = dt / n,
          soft = o.stiff * (1 - (0.45 * i) / this.j.length);
        for (let k = 0; k < n; k++) {
          v2.copy(aim).sub(j.p).multiplyScalar(soft);
          v2.y -= o.grav;
          if (wind) {
            v2.x += wind.x * o.wind * (1 + 0.6 * Math.sin(t * 2.3 + i));
            v2.z += wind.z * o.wind * (1 + 0.6 * Math.sin(t * 1.7 + i * 1.3));
          }
          j.v.addScaledVector(v2, h).multiplyScalar(Math.exp(-o.drag * h));
          j.p.addScaledVector(j.v, h);
          v3.copy(j.p).sub(v0);
          const l = v3.length() || 1;
          v3.multiplyScalar(1 / l);
          if (o.limit) {
            v2.copy(aim).sub(v0).normalize();
            const c = v3.dot(v2),
              L = Math.cos(o.limit);
            if (c < L) {
              q1.setFromUnitVectors(v2, v3);
              const a = Math.acos(clamp(c, -1, 1));
              q2.identity().slerp(q1, o.limit / a);
              v3.copy(v2).applyQuaternion(q2);
              j.v.multiplyScalar(0.6);
            }
          }
          j.p.copy(v0).addScaledVector(v3, j.len);
          if (o.hit) o.hit(j.p, i);
        }
        v3.copy(j.p).sub(v0).normalize();
        q1.copy(q0).invert();
        v3.applyQuaternion(q1);
        q2.setFromUnitVectors(j.ax, v3);
        j.b.quaternion.copy(q2);
        j.b.updateMatrixWorld(true);
      }
    }
  };
  CK.Person = class {
    // spec: { shape, face, chains(rig), wear(rig, person) }
    constructor(spec) {
      this.spec = spec;
      const rig = (this.rig = new CK.Rig(spec.shape));
      CK.sleeveBones(rig);
      this.group = new THREE.Group();
      this.group.add(rig.root);
      this.bones = rig.bones;
      this.springs = [];
      const chains = spec.chains ? spec.chains(rig) : [];
      rig.skeleton();
      this.headInv = { value: new THREE.Matrix4() };
      this.headC = rig.warp(CK.SKULL.c);
      this.cloth = {
        sk0: { value: new THREE.Vector4(1, 0, 0, 0) },
        sk1: { value: new THREE.Vector4() },
        legL: { value: new THREE.Vector4() },
        legR: { value: new THREE.Vector4() },
        skT: { value: 0 }
      };
      this.face = new CK.VFace(rig, spec.face, this.group);
      CK.skinBody(rig, spec.face, this.group);
      spec.wear(rig, this);
      for (const c of chains) this.springs.push(new CK.Spring(rig, c.names, c.body ? Object.assign({ hit: this.bump(c.body) }, c) : c));
      this.sway = new THREE.Vector2();
      this.swayV = new THREE.Vector2();
      this.hipP = null;
      this.twist = 0;
      this.sleeve = { L: 0, R: 0 };
      this.t = Math.random() * 9;
    }
    // 긴 머리가 등이나 어깨를 뚫지 않게 몸 겉면 밖으로 밀어냄. k는 띄울 거리
    bump(k) {
      const C = this.bones.Chest,
        r = this.rig.rest.Chest,
        lift = this.rig.warp([0, 1.1, 0])[1] - 1.1,
        m = new THREE.Matrix4(),
        q = new THREE.Vector3();
      return (p, i) => {
        if (!i) m.copy(C.matrixWorld).invert();
        q.copy(p).applyMatrix4(m);
        const y = q.y + r[1] - lift,
          x = q.x + r[0],
          z = q.z + r[2];
        if (y > 1.36 || y < 0.62) return;
        const o = CK.fit(y, 0, 0),
          b = CK.fit(y, Math.PI, 0),
          c = (o[2] + b[2]) / 2,
          th = Math.atan2(x, z - c),
          f = CK.fit(y, th, k),
          R = Math.hypot(f[0], f[2] - c),
          d = Math.hypot(x, z - c);
        if (d >= R || d < 1e-4) return;
        const g = R / d;
        q.set(x * g - r[0], q.y, c + (z - c) * g - r[2]);
        p.copy(q.applyMatrix4(C.matrixWorld));
      };
    }
    // 머리카락 한 벌
    hair(geo, o) {
      const m = CK.toon(Object.assign({ hair: 1, headInv: this.headInv, edge: 0.06, soft: 0.03, side: THREE.DoubleSide }, o));
      CK.stencil(m, 0);
      const p = CK.pair(geo, m, this.rig.skel, this.group);
      return p;
    }
    bangs(geo) {
      CK.mesh(geo, CK.hairShadow({ color: this.spec.face.skin.hairShade }), this.rig.skel, this.group).renderOrder = 1;
    }
    wearGeo(geo, o) {
      const m = CK.toon(o);
      CK.stencil(m, 0);
      return CK.pair(geo, m, this.rig.skel, this.group, o && o.noLine);
    }
    // 뼈 자세가 정해진 뒤 부릅니다
    settle(dt, wind) {
      this.t += dt;
      const R = this.rig,
        B = this.bones;
      this.group.updateMatrixWorld(true);
      // 소매: 늘어진 쪽이 늘 땅을 향하게 팔 둘레로 돌림
      for (const S of ['L', 'R']) {
        const s = S === 'L' ? 1 : -1,
          el = B[S + '_LowerArm'],
          up = B[S + '_UpperArm'];
        const ang = b => {
          b.getWorldQuaternion(q0).invert();
          v0.set(0, -1, 0).applyQuaternion(q0);
          const m = Math.hypot(v0.y, v0.z);
          return [Math.atan2(-v0.z, -v0.y), m];
        };
        const [a, m] = ang(el),
          k = this.sleeve;
        let want = m > 0.25 ? a : k[S];
        let d = want - k[S];
        d = Math.atan2(Math.sin(d), Math.cos(d));
        k[S] += d * (1 - Math.exp(-dt * 7));
        k[S] = Math.atan2(Math.sin(k[S]), Math.cos(k[S]));
        const c = clamp(k[S], -2.2, 2.2);
        B[S + '_LSleeve'].rotation.x = c;
        B[S + '_USleeve'].rotation.x = c * 0.45;
      }
      // 치마: 엉덩이가 움직인 만큼 밑단이 늦게 따라옴
      const h = B.Hips.getWorldPosition(v0).clone(),
        hq = B.Hips.getWorldQuaternion(q0);
      if (!this.hipP || h.distanceTo(this.hipP) > 0.5) this.hipP = h.clone();
      v1.copy(this.hipP).sub(h);
      this.hipP.copy(h);
      const inv = q1.copy(hq).invert();
      v1.applyQuaternion(inv);
      if (wind) {
        v2.set(wind.x, 0, wind.z).applyQuaternion(inv);
        v1.x += v2.x * dt * 0.05;
        v1.z += v2.z * dt * 0.05;
      }
      this.sway.x += v1.x * 0.9;
      this.sway.y += v1.z * 0.9;
      const n = Math.max(1, Math.ceil(dt / 0.012)),
        e = dt / n;
      for (let i = 0; i < n; i++) {
        this.swayV.x += (-this.sway.x * 70 - this.swayV.x * 7) * e;
        this.swayV.y += (-this.sway.y * 70 - this.swayV.y * 7) * e;
        this.sway.x += this.swayV.x * e;
        this.sway.y += this.swayV.y * e;
      }
      this.sway.x = clamp(this.sway.x, -0.16, 0.16);
      this.sway.y = clamp(this.sway.y, -0.16, 0.16);
      const yaw = Math.atan2(2 * (hq.w * hq.y + hq.x * hq.z), 1 - 2 * (hq.y * hq.y + hq.x * hq.x));
      let dy = yaw - (this.yaw == null ? yaw : this.yaw);
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      this.yaw = yaw;
      this.twist += -dy * 0.8;
      this.twist *= Math.exp(-dt * 5);
      const c = this.cloth,
        rest = R.rest.Hips[1],
        drop = Math.max(0, rest - B.Hips.position.y);
      c.sk1.value.set(this.sway.x, this.sway.y, clamp(this.twist, -0.6, 0.6), Math.min(1, this.swayV.length() * 1.2 + (this.stir || 0)));
      c.sk0.value.z = drop;
      c.sk0.value.w = drop * 1.1;
      c.skT.value = this.t;
      for (const S of ['L', 'R']) {
        v1.set(0, 0, 0);
        const kn = B[S + '_LowerLeg'].getWorldPosition(v1);
        B.Hips.worldToLocal(kn);
        const r = R.rest[S + '_LowerLeg'],
          hr = R.rest.Hips;
        const dz = kn.z - (r[2] - hr[2]);
        c['leg' + S].value.set(r[0], 0, r[2] + 0.1, clamp(dz, 0, 0.22) * 0.55);
      }
      if (this.spec.live) this.spec.live(this, dt);
      for (const s of this.springs) s.step(dt, wind, this.t);
      B.Head.updateWorldMatrix(true, false);
      m0.copy(B.Head.matrixWorld);
      const hr = R.rest.Head;
      m0.multiply(new THREE.Matrix4().makeTranslation(this.headC[0] - hr[0], this.headC[1] - hr[1], this.headC[2] - hr[2]));
      this.headInv.value.copy(m0).invert();
      this.group.updateMatrixWorld(true);
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
