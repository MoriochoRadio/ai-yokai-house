// 손 시험: 세 게임이 같은 파일을 씁니다. node --test tests/hands.test.cjs (설치 없음)
const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const R = path.join(__dirname, '..'),
  dir = fs.existsSync(R + '/kit/hands.js') ? 'kit' : 'girl',
  three = [`${R}/vendor/three.min.js`, `${R}/${dir}/three.min.js`].find(f => fs.existsSync(f)),
  THREE = require(three),
  ctx = vm.createContext({ console, THREE, atob, btoa });
ctx.self = ctx.globalThis = ctx;
for (const f of ['mesh', 'toon', 'base-data', 'body', 'hair', 'outfit', 'person', 'motion', 'moods', 'moe', 'hands']) {
  const p = `${R}/${dir}/${f}.js`;
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
}
const CK = ctx.CK,
  V = () => new THREE.Vector3(),
  FOUR = ['Index', 'Middle', 'Ring', 'Little'];

// 옷과 얼굴 없이 뼈대만 세워 자세를 잡아 봅니다
function body(shape) {
  const rig = new CK.Rig(shape || {}),
    group = new THREE.Group();
  rig.skeleton();
  group.add(rig.root);
  const m = new CK.Motion({ rig, bones: rig.bones, group });
  const at = (s, n) => rig.bones[s + '_' + n].getWorldPosition(V()),
    tip = (s, f) => {
      const a = at(s, f + '2'),
        b = at(s, f + '3');
      return b.clone().add(b.clone().sub(a).multiplyScalar(0.9));
    };
  const set = () => {
    for (const k in m.v) m.v[k] = m.goal[k];
    m.bones();
    group.updateMatrixWorld(true);
  };
  return {
    m,
    at,
    tip,
    pose(name) {
      m.act = null;
      m.fing = null;
      m.hand = null;
      m.t = 0;
      m.lean = 0;
      m.pose = name;
      m.compose(0);
      set();
    },
    act(name, t, o) {
      m.pose = 'clasp';
      m.hand = null;
      m.play(name, o);
      m.act.t = m.act.dur * t;
      m.t = 0;
      m.compose(0);
      set();
    },
    bend(s) {
      const el = at(s, 'LowerArm'),
        w = at(s, 'Hand'),
        k = at(s, 'Middle1');
      return (w.clone().sub(el).angleTo(k.sub(w)) * 180) / Math.PI;
    }
  };
}
const B = body();

test('모든 자세에 손 모양이 있고, 이름이 틀리지 않음', () => {
  for (const k in CK.HAND_OF) for (const n of [].concat(typeof CK.HAND_OF[k] === 'string' ? CK.HAND_OF[k] : Object.values(CK.HAND_OF[k]))) assert.ok(CK.HANDS[n], `${k}: ${n}`);
  for (const k in CK.POSES) assert.ok(CK.HAND_OF[k], '손 모양 없는 자세 ' + k);
  for (const k in CK.handShape.V) assert.ok(CK.handShape.V[k].length === 26 && CK.handShape.V[k].every(Number.isFinite), k);
});
test('어느 자세에서도 손목이 무리하게 꺾이지 않음', () => {
  for (const k in CK.POSES) {
    B.pose(k);
    for (const s of ['L', 'R']) assert.ok(B.bend(s) < 70, `${k} ${s} ${B.bend(s).toFixed(0)}도`);
  }
});
test('주먹 쥔 엄지는 손가락 위에 붙고, 편 손의 엄지는 벌어짐', () => {
  B.pose('fists');
  for (const s of ['L', 'R']) assert.ok(B.tip(s, 'Thumb').distanceTo(B.at(s, 'Middle2')) < 0.035, s);
  B.pose('high');
  assert.ok(B.tip('R', 'Thumb').distanceTo(B.at('R', 'Middle2')) > 0.06);
});
test('손 하트: 손끝과 엄지 끝이 가운데에서 만남', () => {
  for (const hand of [0.8, 0.85, 0.9]) {
    const B = body({ hand });
    B.pose('heart');
    for (const f of ['Index', 'Thumb']) {
      const d = B.tip('L', f).distanceTo(B.tip('R', f));
      assert.ok(d < 0.014, `손 크기 ${hand} ${f} ${d.toFixed(3)}`);
    }
    assert.ok(B.tip('L', 'Index').y - B.tip('L', 'Thumb').y > 0.06, '위아래가 벌어져야 하트');
  }
});
test('가위바위보와 새끼손가락 약속: 펼 손가락만 펴짐', () => {
  const long = f => B.tip('R', f).distanceTo(B.at('R', 'Hand')) > 0.115,
    see = () => FOUR.map(f => +long(f)).join('');
  B.act('rps', 0.7, { hand: 0 });
  assert.equal(see(), '0000');
  B.act('rps', 0.7, { hand: 1 });
  assert.equal(see(), '1100');
  B.act('rps', 0.7, { hand: 2 });
  assert.equal(see().slice(0, 3), '111');
  B.act('pinky', 0.5);
  assert.ok(B.tip('R', 'Little').distanceTo(B.at('R', 'Hand')) > B.tip('R', 'Ring').distanceTo(B.at('R', 'Hand')) + 0.02);
});
test('몸짓이 끝나면 손이 원래 모양으로 돌아옴', () => {
  B.pose('clasp');
  const a = B.m.hand.R.slice();
  B.act('pinky', 0.5);
  assert.ok(B.m.hand.R.some((v, i) => Math.abs(v - a[i]) > 20));
  for (let i = 0; i < 400; i++) B.m.compose(1 / 60);
  assert.equal(B.m.act, null);
  assert.ok(B.m.hand.R.every((v, i) => Math.abs(v - a[i]) < 5));
});
