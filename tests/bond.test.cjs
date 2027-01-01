// 곁에 있기(src/bond.js)의 셈과 대사. 세 게임이 같은 파일을 씁니다. 화면 없이 돕니다: node --test tests/bond.test.cjs
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  R = path.join(__dirname, '..');
// 그리는 곳은 흉내만 냅니다
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 8 : el()), apply: () => el(), construct: () => el(), set: () => true });
const c = vm.createContext({ console, setTimeout, document: { createElement: () => el() } });
c.self = c.window = c.globalThis = c;
c.YH = {};
const html = fs.readFileSync(R + '/index.html', 'utf8'),
  files = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]),
  need = f => /^(vendor\/three|kit|girl|heroines)/.test(f) || /part\.js$|src\/bond(-lines)?\.js$/.test(f);
for (const f of files.filter(need)) vm.runInContext(fs.readFileSync(R + '/' + f, 'utf8'), c, { filename: f });
const CK = c.CK,
  found = c.YH.BOND || (c.TD && c.TD.BOND) || c.BondLines,
  cast = (found.lines ? [found] : Object.values(found)).map((p, i) => Object.assign({ id: p.id || Object.keys(found)[i] }, p));
const { NEED, RANKS, DO, BODY, A_DAY } = CK.BOND;
const disk = (at = {}) => ({ at, get: k => JSON.parse(at[k] || 'null'), set: (k, v) => (at[k] = JSON.stringify(v)), del: k => delete at[k] });
const make = (o = {}) => {
  const time = { now: new Date(2027, 4, 5, 13) },
    store = o.store || disk();
  return { time, store, b: new CK.Bond(Object.assign({ key: 'k', store, cast, clock: () => time.now, rnd: o.rnd || (() => 0) }, o.more)) };
};
const who = cast[0].id;

test('장신구, 몸짓, 표정, 새 옷의 이름이 모두 있다', () => {
  assert.equal(CK.CLOSET.length, 11);
  for (const k in BODY) for (const [act, mood] of BODY[k]) assert.ok(CK.ACTS[act] && CK.MOODS[mood], k + ' ' + act + ' ' + mood);
  const looks = [CK.SEORIN_STYLES, CK.NABI_STYLES, CK.DAEYOUNG_STYLES, CK.GEUMEUM_STYLES].filter(Boolean);
  assert.ok(looks.length);
  for (const L of looks) {
    assert.ok(L.length >= 4);
    assert.ok(!L[0][2], '처음 옷은 누구나 입음');
    for (const [id, name, rank] of L) assert.ok(id && name && (rank || 0) < RANKS.length);
  }
});

test('대사가 빠짐없이 있고 빈칸이 남지 않는다', () => {
  const keys = 'first back dawn morning day evening night days talk named eyes0 eyes1 eyes2 eyesLose eyesWin eyesQuit high clap highMiss rps rpsGo rpsWin rpsLose rpsDraw wink twirl nyan heart pinky chu pat poke box gift wore fit miss envy calm grumble wait rank'.split(' ');
  for (const p of cast) {
    for (const k of keys) assert.ok(p.lines[k] && Object.keys(p.lines[k]).length, p.name + ' ' + k);
    assert.equal(p.lines.rank.length, RANKS.length - 1);
    assert.equal(p.call.length, RANKS.length);
    const { b } = make(),
      all = [],
      walk = x => (typeof x === 'string' ? all.push(x) : Object.values(x).forEach(walk));
    walk(p.lines);
    assert.equal(new Set(all).size, all.length, p.name + '의 같은 대사');
    for (const i of b.gifts(p.id)) assert.ok(p.lines.gift[i.id], p.name + ' 선물 ' + i.id);
    for (const l of p.likes) assert.ok(b.gifts(p.id).some(i => i.id === l), '좋아하는 선물이 서랍에 없음');
    for (const you of ['', '하늘', '봄'])
      for (const pts of NEED) {
        b.data.you = you;
        b.data.who[p.id].pts = pts;
        for (const t of all) assert.match(b.fill(p.id, t), /^[^{}]+$/, t);
        for (const k of keys) if (!/^(days|gift|rank)$/.test(k)) assert.match(b.line(p.id, k), /[가-힣]/, k);
      }
  }
});

test('이름의 받침에 맞춰 조사가 바뀐다', () => {
  const { b } = make(),
    call = b.person(who).call[0][1];
  b.data.you = '봄';
  const x = call.replace('{n}', '봄'),
    has = (x.charCodeAt(x.length - 1) - 0xac00) % 28 > 0;
  assert.equal(b.fill(who, '{you가} {you는} {you를}'), has ? `${x}이 ${x}은 ${x}을` : `${x}가 ${x}는 ${x}를`);
});

test('같은 일로는 하루에 정해진 만큼만 오르고, 다음 날 다시 오른다', () => {
  const { b, time } = make();
  for (let i = 0; i < 20; i++) b.did(who, 'talk');
  assert.equal(b.data.who[who].pts, DO.talk[2] * DO.talk[3]);
  time.now = new Date(2027, 4, 6, 13);
  b.did(who, 'talk');
  assert.equal(b.data.who[who].pts, DO.talk[2] * (DO.talk[3] + 1));
});

test('사이가 깊어지면 할 수 있는 일이 열린다', () => {
  const { b } = make();
  assert.equal(b.can(who, 'chu'), false);
  assert.equal(b.gain(who, NEED[1] - 1).up, false);
  assert.equal(b.gain(who, 1).up, true);
  assert.equal(b.can(who, 'wink'), true);
  assert.equal(b.can(who, 'heart'), false);
  b.gain(who, 9999);
  assert.equal(b.rank(who), RANKS.length - 1);
  assert.equal(b.part(who), 1);
  for (const k in DO) assert.ok(b.can(who, k) && b.doName(who, k), k);
});

test('선물은 하루 몇 개까지, 같은 자리 장신구는 하나만 걸친다', () => {
  const { b, time } = make(),
    L = b.gifts(who),
    like = b.person(who).likes[0];
  assert.equal(b.give(who, like).liked, true);
  assert.equal(b.give(who, like), null);
  const more = L.filter(i => i.id !== like);
  for (let i = 1; i < A_DAY; i++) assert.ok(b.give(who, more.shift().id));
  assert.equal(b.left(who), 0);
  assert.equal(b.give(who, more[0].id), null);
  for (let d = 6; more.length; d++) {
    time.now = new Date(2027, 4, d, 13);
    for (let i = 0; i < A_DAY && more.length; i++) assert.ok(b.give(who, more.shift().id));
  }
  const slots = b.data.who[who].worn.map(id => CK.CLOSET.find(i => i.id === id).slot);
  assert.equal(new Set(slots).size, slots.length);
  for (const no of b.person(who).no || []) assert.equal(b.give(who, no), null);
});

test('인사는 첫 만남, 오랜만, 시간대에 따라 다르다', () => {
  const { b, time } = make();
  assert.equal(b.hello(who).key, 'first');
  assert.equal(b.hello(who).key, 'day');
  time.now = new Date(2027, 4, 12, 8);
  assert.equal(b.hello(who).key, 'back');
  assert.equal(b.hello(who).key, 'morning');
  time.now = new Date(2027, 11, 25, 20);
  assert.equal(b.hello(who).key, 'days');
  for (const [h, k] of [[2, 'dawn'], [19, 'evening'], [23, 'night']]) {
    time.now = new Date(2027, 11, 26, h);
    assert.equal(b.hello(who).key, k);
  }
});

test('한 사람하고만 오래 놀면 이미 아는 다른 사람이 삐친다', () => {
  const { b } = make();
  for (let i = 0; i < 9; i++) b.did(who, 'talk');
  assert.equal(b.envied(), null, '모르는 사이면 삐치지 않음');
  if (cast.length < 2) return;
  b.data.who[cast[1].id].pts = NEED[1];
  assert.equal(b.envied(), cast[1].id);
  assert.equal(b.envied(), null);
});

test('저장했다 열면 그대로고, 망가지거나 막힌 저장에도 멈추지 않는다', () => {
  const a = make();
  a.b.data.you = '하늘';
  a.b.give(who, a.b.person(who).likes[0]);
  const again = make({ store: a.store });
  assert.deepEqual(JSON.parse(JSON.stringify(again.b.data)), JSON.parse(JSON.stringify(a.b.data)));
  again.b.wipe();
  assert.deepEqual(a.store.at, {});
  assert.equal(again.b.data.who[who].pts, 0);
  const bad = ['7', '[]', '"x"', '{"who":5}', '{"you":3,"envy":"nobody","who":{"' + who + '":{"pts":"many","gave":"cat","worn":["cat","zzz"],"n":[1],"seen":null,"fit":{}}}}', '{망가짐'];
  for (const s of bad) {
    const { b } = make({ store: disk({ k: s }) });
    assert.equal(b.data.who[who].pts, 0, s);
    assert.equal(b.data.who[who].worn.length, 0, s);
    assert.ok(b.hello(who).text);
  }
  const shut = () => {
      throw new Error('막힘');
    },
    { b } = make({ store: { get: shut, set: shut, del: shut } });
  assert.ok(b.did(who, 'talk').gain > 0);
  b.wipe();
});
