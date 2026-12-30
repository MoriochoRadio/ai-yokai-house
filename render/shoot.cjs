// 사진 찍기 (headless-gl). 쓰는 법은 README.
//   W=1600 H=2000 SHOTS='[{"pose":"clasp","mood":"happy","cam":[0.55,1.56,1.62],"at":[0.03,1.49,0],"fov":21}]' xvfb-run -a node render/shoot.cjs out.png
const E = require('./env.cjs'),
  fs = require('fs');
E.load(
  'kit/mesh.js',
  'kit/toon.js',
  'kit/base-data.js',
  'kit/body.js',
  'kit/hair.js',
  'kit/outfit.js',
  'kit/person.js',
  'kit/motion.js',
  process.env.WHO || 'heroines/seorin.js'
);
const bg = (w, h, o) => {
  const c = E.createCanvas(w, h),
    g = c.getContext('2d');
  let q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#5f7fc4');
  q.addColorStop(0.55, '#a9c4ea');
  q.addColorStop(1, '#eef3fb');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const [mx, my, mr] = o.moon;
  q = g.createRadialGradient(mx * w, my * h, mr * w * 0.9, mx * w, my * h, mr * w * 2.1);
  q.addColorStop(0, 'rgba(255,250,235,.55)');
  q.addColorStop(1, 'rgba(255,250,235,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#fdf7ea';
  g.beginPath();
  g.arc(mx * w, my * h, mr * w, 0, 7);
  g.fill();
  const r = CK.rand(4);
  for (let i = 0; i < 70; i++) {
    const s = ((1 + r() * 4) * w) / 900;
    g.globalAlpha = 0.35 + r() * 0.5;
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(r() * w, r() * h, s, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  return c;
};
const front = (g, w, h, seed) => {
  const r = CK.rand(seed);
  for (let i = 0; i < 9; i++) {
    const s = ((7 + r() * 16) * w) / 900,
      x = r() < 0.5 ? r() * w * 0.25 : w * (0.75 + r() * 0.25),
      y = r() * h,
      q = g.createRadialGradient(x, y, 0, x, y, s);
    q.addColorStop(0, 'rgba(255,255,255,.85)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(x - s, y - s, s * 2, s * 2);
  }
};
(async () => {
  await CK.load(E.loadImage);
  Math.random = CK.rand(3);
  const K = 2;
  CK.light.res.value.set(E.W, E.H);
  CK.light.px.value = +process.env.PX || 3.0;
  const P = new CK.Person(CK[process.env.SPEC || 'SEORIN']),
    sc = new THREE.Scene();
  sc.add(P.group);
  const m = new CK.Motion(P),
    cam = new THREE.PerspectiveCamera(24, E.W / E.H, 0.05, 50),
    out = [];
  const shots = JSON.parse(process.env.SHOTS);
  let n = 0;
  for (const s of shots) {
    m.act = null;
    m.flashT = 0;
    m.pose = s.pose || 'clasp';
    m.mood = s.mood || 'happy';
    m.place(0, 0, s.yaw || 0);
    cam.fov = s.fov || 22;
    cam.position.set(...s.cam);
    cam.lookAt(...s.at);
    cam.updateProjectionMatrix();
    m.look = new THREE.Vector3(...(s.look || s.cam));
    CK.light.dir.value.set(...(s.light || [-0.45, 0.62, 0.75])).normalize();
    const wind = s.wind ? { x: s.wind, z: 0 } : null;
    if (s.act) {
      m.play(s.act);
    }
    const T = s.t || 1.6;
    for (let i = 0; i < T * 60; i++) {
      m.update(1 / 60, wind);
      if (s.noblink) {
        m.blink = 0;
        m.blinkAt = 99;
      }
    }
    const t = new THREE.Texture(bg(E.W, E.H, { moon: s.moon || [0.5, 0.42, 0.36] }));
    t.needsUpdate = true;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.colorSpace = THREE.NoColorSpace;
    sc.background = t;
    E.r.render(sc, cam);
    const c = E.grab();
    front(c.getContext('2d'), E.W, E.H, 5 + n++);
    out.push(c);
  }
  E.sheet(out, +process.env.C || out.length, process.argv[2], 1 / K);
  process.exit(0);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
