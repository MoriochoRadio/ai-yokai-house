// 사진관: 자세와 표정을 고르고, 돌려 보고, 사진 파일로 저장합니다
(function (root) {
  'use strict';
  const YH = root.YH,
    CK = root.CK,
    { clamp } = CK;
  const POSES = [
      ['clasp', '두 손 모으기'],
      ['peace', '브이'],
      ['heart', '두 손 하트'],
      ['breath', '입김 후'],
      ['paws', '고양이 손'],
      ['cheeks', '볼 감싸기'],
      ['hips', '허리에 손'],
      ['wave', '손 흔들기'],
      ['behind', '뒷짐'],
      ['think', '생각 중'],
      ['fists', '아자'],
      ['startle', '앗'],
      ['clap', '박수'],
      ['beg', '부탁해'],
      ['salute', '경례'],
      ['hide', '얼굴 가리기'],
      ['wonder', '궁금해'],
      ['guts', '불끈'],
      ['high', '하이파이브'],
      ['pinky', '새끼손가락'],
      ['lips', '쉿'],
      ['cradle', '품에 안기']
    ],
    MOODS = [
      ['happy', '방긋'],
      ['laugh', '활짝'],
      ['shy', '부끄'],
      ['smug', '능청'],
      ['proud', '으쓱'],
      ['pout', '뾰로통'],
      ['surprise', '깜짝'],
      ['curious', '갸웃'],
      ['teary', '울먹'],
      ['sleepy', '졸림'],
      ['calm', '새침'],
      ['squeeze', '질끈'],
      ['wink', '윙크'],
      ['sparkle', '반짝'],
      ['giggle', '키득'],
      ['plead', '간절'],
      ['melt', '사르르'],
      ['jito', '빤히'],
      ['starry', '초롱초롱'],
      ['lovey', '두근'],
      ['soft', '다정'],
      ['bliss', '행복'],
      ['jealous', '질투'],
      ['tearsmile', '울다 웃기'],
      ['tease', '장난'],
      ['chu', '쪽']
    ],
    NAME = { seorin: '서린', nabi: '나비', duo: '둘이' };
  const row = (key, L, now) => L.map(x => `<button data-${key}="${x[0]}" aria-pressed="${x[0] === now}">${x[1]}</button>`).join('');

  YH.Studio = class {
    // o: el 화면 조각, game(), K, canvas(), shoot(그린 뒤 부르는 함수), leave(되돌아갈 화면), toast
    constructor(o) {
      Object.assign(this, o);
      this.set = { who: 'seorin', turn: 'seorin', night: false, fx: 'none', name: true, seorin: ['peace', 'laugh'], nabi: ['paws', 'smug'] };
      this.el.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (b) this.press(b);
      });
    }
    open(back) {
      const g = this.game();
      this.back = back;
      this.was = [g.A, ...g.guests].map(A => ({ A, x: A.x, z: A.z, yaw: A.yaw, pose: A.m.pose, mood: A.m.mood }));
      g.mode = 'photo';
      g.photo = { yaw: 0.12, up: 0.05, d: 2.6, seen: [g.A] };
      if (!g.cat) this.set.who = 'seorin';
      this.lay();
      g.snap = true;
      this.draw();
    }
    close() {
      const g = this.game();
      for (const w of this.was) {
        const A = w.A;
        A.P.group.visible = A.shadow.visible = true;
        Object.assign(A, { x: w.x, z: w.z, yaw: w.yaw, face: w.yaw, path: [] });
        A.m.pose = w.pose;
        A.m.mood = w.mood;
        A.m.place(w.x, w.z, w.yaw);
      }
      g.mode = this.back;
      g.photo = null;
      g.snap = true;
      this.leave(this.back);
    }
    // 고른 대로 세웁니다
    lay() {
      const g = this.game(),
        s = this.set,
        duo = s.who === 'duo';
      for (const [w, A] of [
        ['seorin', g.A],
        ['nabi', g.cat && g.cat.A]
      ]) {
        if (!A) continue;
        const on = duo || s.who === w,
          x = duo ? (w === 'seorin' ? -0.27 : 0.27) : 0,
          yaw = duo ? (w === 'seorin' ? 0.16 : -0.16) : 0;
        A.P.group.visible = A.shadow.visible = on;
        A.free();
        Object.assign(A, { x, z: 0.55, yaw, face: yaw, path: [], stun: 0 });
        A.m.act = null;
        A.m.flashT = 0;
        A.m.pose = s[w][0];
        A.m.mood = s[w][1];
      }
      if (!duo) s.turn = s.who;
      g.photo.seen = [g.A, ...g.guests].filter(A => A.P.group.visible);
    }
    draw() {
      const s = this.set,
        g = this.game(),
        q = k => this.el.querySelector(k);
      q('#st-who').innerHTML = row('stwho', g.cat ? ['seorin', 'nabi', 'duo'].map(w => [w, NAME[w]]) : [['seorin', '서린']], s.who);
      q('#st-turn').hidden = s.who !== 'duo';
      q('#st-turn').innerHTML = row(
        'stturn',
        ['seorin', 'nabi'].map(w => [w, NAME[w] + ' 고르기']),
        s.turn
      );
      q('#st-pose').innerHTML = row('stpose', POSES, s[s.turn][0]);
      q('#st-mood').innerHTML = row('stmood', MOODS, s[s.turn][1]);
      q('#st-etc').innerHTML =
        `<button data-stnight aria-pressed="${s.night}">밤으로</button>` +
        `<button data-stfx="snow" aria-pressed="${s.fx === 'snow'}">눈송이</button><button data-stfx="heart" aria-pressed="${s.fx === 'heart'}">하트</button>` +
        `<button data-stname aria-pressed="${s.name}">글자 넣기</button>`;
    }
    press(b) {
      const d = b.dataset,
        s = this.set;
      if (b.id === 'st-close') return this.close();
      if (b.id === 'st-shot') return (this.want = true);
      if (d.stwho) s.who = d.stwho;
      if (d.stturn) s.turn = d.stturn;
      if (d.stpose) s[s.turn][0] = d.stpose;
      if (d.stmood) s[s.turn][1] = d.stmood;
      if (d.stfx) s.fx = s.fx === d.stfx ? 'none' : d.stfx;
      if (d.stnight != null) s.night = !s.night;
      if (d.stname != null) s.name = !s.name;
      const key = Object.keys(d)[0],
        val = d[key];
      this.lay();
      this.draw();
      const again = [...this.el.querySelectorAll('button')].find(x => Object.keys(x.dataset)[0] === key && x.dataset[key] === val);
      if (again) again.focus({ preventScroll: true });
    }
    // 끌어서 돌리고, 벌려서 다가갑니다
    drag(dx, dy) {
      const p = this.game().photo;
      p.yaw = clamp(p.yaw - dx * 0.006, -1.15, 1.15);
      p.up = clamp(p.up + dy * 0.004, -0.15, 0.8);
    }
    zoom(k) {
      const p = this.game().photo;
      p.d = clamp(p.d * k, 1.25, 4);
    }
    tick(dt) {
      const g = this.game(),
        s = this.set;
      if (s.fx !== 'none' && Math.random() < dt * 14) {
        const x = (Math.random() - 0.5) * 2.2,
          z = 0.2 + Math.random() * 0.9;
        if (s.fx === 'snow') this.K.puff(1, x, 2.2, z, { vy: -0.42, vx: 0.06, size: 0.04, spin: 1.5, life: 3.2, col: [0.9, 0.96, 1] });
        else if (Math.random() < 0.4) this.K.puff(3, x, 0.9 + Math.random() * 0.6, z - 0.4, { vy: 0.35, size: 0.06, life: 2, col: '#ff8fa6' });
      }
      for (const A of [g.A, ...g.guests]) A.m.look = g.camP.clone();
    }
    // 방금 그린 그림을 파일로
    shoot() {
      this.want = false;
      const v = this.canvas(),
        c = document.createElement('canvas'),
        w = (c.width = v.width),
        h = (c.height = v.height),
        g = c.getContext('2d');
      g.drawImage(v, 0, 0);
      if (this.set.name) {
        const u = Math.min(w, h) / 24;
        g.font = `${u}px 'Do Hyeon', sans-serif`;
        g.textAlign = 'right';
        g.lineJoin = 'round';
        g.lineWidth = u * 0.26;
        g.strokeStyle = '#fff';
        g.fillStyle = '#22305e';
        g.strokeText('초보 요괴 하숙집', w - u, h - u);
        g.fillText('초보 요괴 하숙집', w - u, h - u);
      }
      c.toBlob(b => {
        if (!b) return this.toast('사진을 만들지 못했어요');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = `yokai-house-${this.set.who}-${(this.n = (this.n || 0) + 1)}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        this.toast('사진을 저장했어요');
      }, 'image/png');
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
