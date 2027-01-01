// 곁에 있는 시간: 친밀도, 선물과 옷장, 눈 맞춤, 하이파이브, 가위바위보, 약속, 질투와 인사.
// 세 게임(ai-yokai-house, ai-vtuber, ai-demon-queen)이 같은 파일을 씁니다. 대사는 bond-lines.js에 있습니다.
// 친밀도는 따로 저장합니다. 배우는 뇌, 믿음, 전투에는 손대지 않습니다.
(function (root) {
  'use strict';
  const CK = (root.CK = root.CK || {}),
    clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
    NEED = [0, 15, 45, 100, 180],
    RANKS = ['처음 만난 사이', '아는 사이', '편한 사이', '가까운 사이', '특별한 사이'],
    A_DAY = 2, // 하루에 줄 수 있는 선물
    // 하는 일: [이름, 필요한 사이, 한 번에 오르는 정, 하루에 오르는 횟수]
    DO = {
      talk: ['이야기하기', 0, 2, 3],
      eyes: ['눈 맞추기', 0, 4, 2],
      high: ['하이파이브', 0, 2, 3],
      rps: ['가위바위보', 0, 2, 5],
      wink: ['윙크 부탁하기', 1, 2, 2],
      twirl: ['한 바퀴 돌기', 1, 2, 2],
      nyan: ['고양이 흉내', 1, 3, 2],
      heart: ['손 하트', 2, 3, 2],
      pinky: ['새끼손가락 약속', 2, 5, 1],
      chu: ['손키스', 4, 5, 1]
    },
    MORE = { pat: [1, 5], poke: [1, 2], hello: [3, 1], calm: [4, 1] },
    GIFT = 8,
    LIKED = 14,
    HANDS = ['바위', '가위', '보'],
    dayOf = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
    hourOf = d => {
      const h = d.getHours();
      return h < 5 ? 'dawn' : h < 11 ? 'morning' : h < 17 ? 'day' : h < 22 ? 'evening' : 'night';
    },
    PAIR = { 은: '은는', 는: '은는', 이: '이가', 가: '이가', 을: '을를', 를: '을를', 과: '과와', 와: '과와', 아: '아야', 야: '아야' },
    tail = (w, j) => {
      const c = w.charCodeAt(w.length - 1) - 0xac00,
        full = c >= 0 && c < 11172 && c % 28 > 0;
      return w + PAIR[j][full ? 0 : 1];
    };

  // ---- 셈 ---- 화면 없이도 돌아갑니다
  class Bond {
    // o: key 저장 이름, cast 사람들, store { get, set, del }, clock(), rnd()
    constructor(o) {
      Object.assign(this, { clock: () => new Date(), rnd: Math.random }, o);
      this.last = {};
      this.run = { who: '', n: 0 };
      this.load();
    }
    // 하는 일의 이름. 사람마다 다르게 부를 수 있음(cast의 names)
    doName(who, k) {
      return (this.person(who).names || {})[k] || DO[k][0];
    }
    itemName(who, id) {
      return (this.person(who).names || {})[id] || CK.CLOSET.find(i => i.id === id).name;
    }
    load() {
      let d = null;
      try {
        d = this.store.get(this.key);
      } catch (e) {
        /* 저장이 막힌 브라우저 */
      }
      if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};
      const ids = (CK.CLOSET || []).map(i => i.id),
        list = a => (Array.isArray(a) ? a.filter((x, i) => ids.includes(x) && a.indexOf(x) === i) : []),
        num = x => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
      this.data = { you: typeof d.you === 'string' ? d.you.slice(0, 8) : '', envy: null, who: {} };
      for (const c of this.cast) {
        const s = (d.who && d.who[c.id]) || {},
          gave = list(s.gave);
        this.data.who[c.id] = {
          pts: num(s.pts),
          gave,
          worn: list(s.worn).filter(x => gave.includes(x)),
          fit: typeof s.fit === 'string' ? s.fit : null,
          day: typeof s.day === 'string' ? s.day : '',
          n: s.n && typeof s.n === 'object' && !Array.isArray(s.n) ? s.n : {},
          seen: num(s.seen),
          won: num(s.won),
          lost: num(s.lost)
        };
      }
      if (this.cast.some(c => c.id === d.envy)) this.data.envy = d.envy;
    }
    save() {
      try {
        this.store.set(this.key, this.data);
      } catch (e) {
        /* 저장이 막힌 브라우저 */
      }
    }
    wipe() {
      try {
        this.store.del(this.key);
      } catch (e) {
        /* 저장이 막힌 브라우저 */
      }
      this.run = { who: '', n: 0 };
      this.load();
    }
    person(who) {
      return this.cast.find(c => c.id === who);
    }
    of(who) {
      const s = this.data.who[who],
        t = dayOf(this.clock());
      if (s.day !== t) {
        s.day = t;
        s.n = {};
      }
      return s;
    }
    rank(who) {
      const p = this.data.who[who].pts;
      let r = 0;
      while (r + 1 < NEED.length && p >= NEED[r + 1]) r++;
      return r;
    }
    // 말투가 갈리는 세 단계
    tier(who) {
      return [0, 0, 1, 2, 2][this.rank(who)];
    }
    // 다음 사이까지 얼마나 왔는지 0~1
    part(who) {
      const r = this.rank(who),
        p = this.data.who[who].pts;
      return r + 1 < NEED.length ? (p - NEED[r]) / (NEED[r + 1] - NEED[r]) : 1;
    }
    can(who, k) {
      return !!DO[k] && this.rank(who) >= DO[k][1];
    }
    gain(who, pts) {
      const was = this.rank(who);
      this.data.who[who].pts += pts;
      this.run = this.run.who === who ? { who, n: this.run.n + 1 } : { who, n: 1 };
      const up = this.rank(who) > was;
      this.save();
      return { gain: pts, up };
    }
    // 같은 일은 하루에 몇 번까지만 정이 오릅니다. 하는 것은 몇 번이든 됩니다
    did(who, k) {
      const s = this.of(who),
        [pts, cap] = MORE[k] || DO[k].slice(2),
        n = (s.n[k] = (s.n[k] || 0) + 1);
      return this.gain(who, n <= cap ? pts : 0);
    }
    left(who) {
      return Math.max(0, A_DAY - (this.of(who).n.gift || 0));
    }
    gifts(who) {
      const no = this.person(who).no || [];
      return (CK.CLOSET || []).filter(i => !no.includes(i.id));
    }
    give(who, id) {
      const s = this.of(who);
      if (!this.gifts(who).some(i => i.id === id) || s.gave.includes(id) || !this.left(who)) return null;
      s.n.gift = (s.n.gift || 0) + 1;
      s.gave.push(id);
      this.wear(who, id, true);
      const liked = (this.person(who).likes || []).includes(id);
      return Object.assign({ liked }, this.gain(who, liked ? LIKED : GIFT));
    }
    wear(who, id, on) {
      const s = this.data.who[who],
        slot = i => (CK.CLOSET.find(x => x.id === i) || {}).slot;
      if (!s.gave.includes(id)) return;
      s.worn = s.worn.filter(x => x !== id && !(on && slot(x) === slot(id)));
      if (on) s.worn.push(id);
      this.save();
    }
    // 한 사람하고만 오래 놀면 다른 사람이 삐칩니다
    envied() {
      const o = this.cast.find(c => c.id !== this.run.who && (!c.here || c.here()) && this.rank(c.id) >= 1);
      if (this.run.n < 7 || this.data.envy || !o) return null;
      this.run.n = 0;
      this.data.envy = o.id;
      this.save();
      return o.id;
    }
    call(who) {
      const c = this.person(who).call[this.rank(who)];
      return this.data.you ? c[1].replace('{n}', this.data.you) : c[0];
    }
    fill(who, t) {
      const y = this.call(who);
      return t.replace(/\{you([은는이가을를과와아야]?)\}/g, (_, j) => (j ? tail(y, j) : y));
    }
    // 'pat' 같은 이름의 말 가운데 하나. 방금 한 말은 피합니다. 말은 그냥 목록이거나 사이별(세 단계) 목록
    line(who, key) {
      let L = this.person(who).lines[key];
      if (L == null) return '';
      if (typeof L === 'string') return this.fill(who, L);
      // 나중에 열리는 일은 앞 단계의 말이 없으므로 뒤에서부터 셉니다
      if (Array.isArray(L[0])) L = L[clamp(this.tier(who) - 3 + L.length, 0, L.length - 1)];
      let i = Math.floor(this.rnd() * L.length);
      if (L[i] === this.last[who + key]) i = (i + 1) % L.length;
      this.last[who + key] = L[i];
      return this.fill(who, L[i]);
    }
    // 오늘의 첫인사: 특별한 날, 오랜만, 시간대 순서로
    hello(who) {
      const s = this.of(who),
        d = this.clock(),
        now = Math.floor(d.getTime() / 864e5),
        gap = s.seen ? now - s.seen : -1,
        first = !s.n.hello,
        L = this.person(who).lines,
        key = `${d.getMonth() + 1}-${d.getDate()}`;
      s.seen = now;
      const got = this.did(who, 'hello'),
        say = gap < 0 ? 'first' : first && L.days && L.days[key] ? 0 : first && gap >= 3 ? 'back' : hourOf(d);
      return Object.assign({ text: say ? this.line(who, say) : this.fill(who, L.days[key]), key: say || 'days' }, got);
    }
  }

  // ---- 화면 ----
  // 하는 일마다 [몸짓, 표정]. 사이(0~2)에 따라 달라집니다
  const BODY = {
      talk: [['nod', 'calm'], ['sway', 'soft'], ['hairfix', 'lovey']],
      wink: [['peace', 'wink'], ['peace', 'wink'], ['peace', 'wink']],
      nyan: [['nyan', 'bashful'], ['nyan', 'fluster'], ['nyan', 'wink']],
      heart: [['heart', 'bashful'], ['heart', 'bashful'], ['heart', 'lovey']],
      twirl: [['twirl', 'aside'], ['twirl', 'giggle'], ['twirl', 'bliss']],
      chu: [['chu', 'chu'], ['chu', 'chu'], ['chu', 'chu']],
      hello: [['wave', 'smile'], ['wave', 'bliss'], ['bounce', 'starry']],
      first: [['wave', 'smile']],
      back: [['poke', 'awe'], ['bounce', 'tearsmile'], ['beg', 'tearsmile']],
      miss: [['peek', 'curious'], ['fidget', 'lonely'], ['beg', 'tearsmile']],
      envy: [['humph', 'jealous'], ['humph', 'jealous'], ['humph', 'sulkshy']],
      calm: [['fidget', 'sulkshy'], ['fidget', 'sulkshy'], ['nuzzle', 'bliss']],
      pat: [['fidget', 'fluster'], ['nuzzle', 'bashful'], ['nuzzle', 'melt']],
      poke: [['poke', 'surprise'], ['poke', 'fluster'], ['giggle', 'giggle']],
      wait: [['tilt', 'curious'], ['peek', 'tease'], ['fidget', 'dreamy']]
    },
    el = (tag, o, ...kids) => {
      const e = Object.assign(root.document.createElement(tag), o);
      e.append(...kids);
      return e;
    },
    HEART = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C4 14.5 1 10.8 1 6.7 1 3.4 3.5 1 6.6 1 8.8 1 10.8 2.2 12 4.2 13.2 2.2 15.2 1 17.4 1 20.5 1 23 3.4 23 6.7c0 4.1-3 7.8-11 14.3z"/></svg>';

  class Room {
    // o: bond, label 여는 버튼 글자, actor(who) -> { P, m } 또는 null, head(who) -> { x, y, r } 또는 null,
    //    enter(who), leave(), look(who) 사람을 바꿈, fits(who) -> [[id, 이름, 필요한 사이]], dress(who, id),
    //    speak(who, text) 목소리, body(who, act, mood) 덧붙일 반응, free() 지금 말을 걸어도 되는지,
    //    sound(이름), tell(t) 버튼이 없는 화면에서 알릴 때
    constructor(o) {
      Object.assign(this, o);
      this.who = this.bond.cast[0].id;
      this.tab = 'do';
      this.t = 0;
      this.jobs = [];
      this.met = {};
      this.game = null;
      this.idle = 0;
      this.opened = false;
      const d = root.document;
      this.knob = el('button', { className: 'bd-knob', type: 'button' });
      this.knob.innerHTML = HEART;
      this.knob.append(el('span', { textContent: this.label }));
      this.pop = el('p', { className: 'bd-pop', hidden: true });
      this.pop.setAttribute('role', 'status');
      this.box = el('section', { className: 'bd', hidden: true });
      this.box.setAttribute('aria-label', this.label);
      this.air = el('div', { className: 'bd-air' });
      this.air.setAttribute('aria-hidden', 'true');
      d.body.append(this.air, this.knob, this.pop, this.box);
      this.knob.addEventListener('click', () => this.open());
      this.box.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (b && !b.disabled) this.press(b.dataset, b);
      });
      this.box.addEventListener('change', e => {
        if (e.target.name !== 'bd-you') return;
        this.bond.data.you = e.target.value.trim().slice(0, 8);
        this.bond.save();
        this.say('named', ['fidget', 'soft']);
      });
      d.addEventListener('keydown', e => {
        if (e.key === 'Escape' && this.opened) this.close();
      });
      d.addEventListener('visibilitychange', () => this.away(d.hidden));
      this.show();
    }
    here() {
      return this.bond.cast.filter(c => !c.here || c.here());
    }
    name(who) {
      return this.bond.person(who).name;
    }
    // 여는 버튼은 말을 걸어도 되는 화면에서만
    show() {
      const on = !this.opened && this.free();
      if (this.knob.hidden === on) this.knob.hidden = !on;
      if (!on && !this.pop.hidden) this.pop.hidden = true;
    }
    open(who) {
      if (this.opened || !this.free()) return;
      if (who || !this.here().some(c => c.id === this.who)) this.who = who || this.here()[0].id;
      this.opened = true;
      this.tab = 'do';
      this.box.hidden = false;
      this.enter(this.who);
      this.show();
      this.greet();
      const b = this.box.querySelector('button');
      if (b) b.focus({ preventScroll: true });
    }
    close() {
      if (!this.opened) return;
      this.stop();
      this.jobs = [];
      this.opened = false;
      this.box.hidden = true;
      this.leave();
      this.show();
      this.knob.focus({ preventScroll: true });
    }
    greet() {
      const B = this.bond;
      if (B.data.envy === this.who) {
        this.say('envy');
        this.draw();
        return;
      }
      const h = B.hello(this.who);
      this.speakOut(h.text);
      this.move(BODY[h.key] ? h.key : 'hello');
      this.after(h);
    }
    // 몸짓과 표정. 그림이 없으면 말만 합니다
    move(key) {
      const L = Array.isArray(key) ? key : BODY[key][Math.min(this.bond.tier(this.who), BODY[key].length - 1)],
        a = this.actor(this.who),
        [act, mood, o] = L;
      if (a && CK.ACTS[act]) {
        a.m.play(act, o);
        if (CK.MOODS[mood]) a.m.flash(mood, CK.ACTS[act].dur + 1.2);
      }
      if (this.body) this.body(this.who, act, mood);
      return a;
    }
    speakOut(text) {
      if (!text) return;
      this.text = text;
      this.idle = 0;
      const p = this.box.querySelector('.bd-line');
      if (p) p.textContent = text;
      const a = this.actor(this.who);
      if (a) a.m.talk = Math.min(2.4, text.length * 0.07);
      if (this.speak) this.speak(this.who, text);
    }
    say(key, body) {
      this.speakOut(this.bond.line(this.who, key));
      if (body || BODY[key]) this.move(body || key);
    }
    later(sec, f) {
      this.jobs.push({ t: this.t + sec, f });
    }
    // 정이 오른 뒤: 하트가 뜨고, 사이가 가까워지면 그 말을 합니다
    after(r) {
      if (r.gain) this.hearts(Math.min(7, 2 + Math.round(r.gain / 2)));
      if (r.up) {
        const k = this.bond.rank(this.who),
          news = Object.keys(DO)
            .filter(x => DO[x][1] === k)
            .map(x => this.bond.doName(this.who, x))
            .concat((this.fits ? this.fits(this.who) : []).filter(f => f[2] === k).map(f => f[1]));
        this.later(2.8, () => {
          this.speakOut(this.bond.fill(this.who, this.bond.person(this.who).lines.rank[k - 1]));
          this.move([k > 2 ? 'heart' : 'fidget', k > 2 ? 'kyun' : 'bashful']);
          this.hearts(9);
          this.note(`${this.name(this.who)}, 이제 ${RANKS[k]}예요.${news.length ? ' 새로 할 수 있는 것: ' + news.join(', ') : ''}`);
        });
      }
      const o = this.bond.envied();
      if (o) this.later(r.up ? 7 : 2.5, () => this.note(`${this.name(o)}: ${this.bond.line(o, 'grumble')}`));
      this.draw();
    }
    note(t) {
      const n = this.box.querySelector('.bd-note');
      if (!this.opened || !n) return this.hail(t);
      n.textContent = t;
      n.hidden = false;
      this.noteT = 7;
    }
    // 버튼 곁의 작은 말풍선
    hail(t) {
      if (this.knob.hidden) return this.tell && this.tell(t);
      this.pop.textContent = t;
      this.pop.hidden = false;
      this.popT = 6.5;
    }
    hearts(n) {
      const q = this.head && this.head(this.who);
      if (!q || !this.opened) return;
      for (let i = 0; i < n; i++) {
        const s = el('i', { className: 'bd-heart' });
        s.innerHTML = HEART;
        s.style.cssText = `left:${Math.round(q.x + (Math.random() * 2.6 - 1.3) * q.r)}px;top:${Math.round(q.y + (Math.random() - 0.6) * q.r)}px;--s:${(0.7 + Math.random() * 0.9).toFixed(2)};--d:${Math.round(i * 90)}ms;--x:${Math.round(Math.random() * 50 - 25)}px`;
        this.air.append(s);
        this.jobs.push({ t: this.t + 2.6 + i * 0.09, f: () => s.remove(), fx: 1 });
      }
    }
    press(d) {
      const B = this.bond;
      this.idle = 0;
      if (d.bd === 'close') return this.close();
      if (d.bd === 'tab') {
        this.stop();
        this.tab = d.v;
        return this.draw('tab', d.v);
      }
      if (d.bd === 'who') {
        if (d.v === this.who) return;
        this.stop();
        this.jobs = this.jobs.filter(j => j.fx);
        this.who = d.v;
        this.look(d.v);
        this.draw();
        this.greet();
        return this.draw('who', d.v);
      }
      if (d.bd === 'calm') {
        B.data.envy = null;
        this.say('calm');
        return this.after(B.did(this.who, 'calm'));
      }
      if (d.bd === 'gift') return this.gift(d.v);
      if (d.bd === 'wear') {
        const s = B.of(this.who),
          on = !s.worn.includes(d.v);
        B.wear(this.who, d.v, on);
        this.dressUp(this.who);
        if (on) this.say('wore', ['hairfix', 'soft']);
        return this.draw('wear', d.v);
      }
      if (d.bd === 'fit') {
        B.of(this.who).fit = d.v;
        B.save();
        this.dress(this.who, d.v);
        this.dressUp(this.who);
        this.say('fit', ['twirl', this.bond.tier(this.who) ? 'bliss' : 'aside']);
        return this.draw('fit', d.v);
      }
      if (d.bd === 'do') return this.start(d.v);
      if (d.bd === 'hand') return this.hand(+d.v);
      if (d.bd === 'hit') return this.hit();
      if (d.bd === 'quit') return this.quit();
    }
    gift(id) {
      const r = this.bond.give(this.who, id);
      if (!r) return;
      const L = this.bond.person(this.who).lines,
        who = this.who;
      this.move(['receive', r.liked ? 'starry' : 'awe']);
      this.speakOut(this.bond.line(who, 'box'));
      this.later(1.9, () => {
        this.dressUp(who);
        this.speakOut(this.bond.fill(who, L.gift[id] || this.bond.line(who, 'wore')));
        this.move(r.liked ? ['bounce', 'lovey'] : ['hairfix', 'bashful']);
        this.after({ gain: r.gain, up: r.up });
      });
      this.draw();
    }
    // 옷장에 있는 대로 씌웁니다. 사람을 새로 세운 뒤에도 부릅니다
    dressUp(who) {
      const a = this.actor(who);
      if (a) CK.adorn(a.P, this.bond.data.who[who].worn);
    }
    start(k) {
      const B = this.bond;
      if (!B.can(this.who, k)) return;
      if (B.data.envy === this.who) return this.say('envy');
      this.jobs = this.jobs.filter(j => j.fx);
      if (k === 'high') {
        const a = this.move(['high', 'sparkle']);
        this.speakOut(B.line(this.who, 'high'));
        this.game = { k, t: 0, act: a && a.m.act };
        return this.draw('hit');
      }
      if (k === 'rps') {
        this.game = { k, t: 0 };
        this.speakOut(B.line(this.who, 'rps'));
        this.move(['guts', 'determined']);
        return this.draw('hand', '0');
      }
      if (k === 'eyes') {
        this.game = { k, t: 0, at: 0 };
        this.say('eyes0', ['tilt', 'soft']);
        return this.draw('quit');
      }
      if (k === 'pinky') this.move(['pinky', B.tier(this.who) > 1 ? 'lovey' : 'soft']);
      else this.move(k);
      this.speakOut(B.line(this.who, k));
      this.after(B.did(this.who, k));
      this.draw('do', k);
    }
    hit() {
      const g = this.game;
      if (!g || g.k !== 'high') return;
      const a = this.actor(this.who);
      if (g.act && a && a.m.act === g.act) g.act.o.hit = a.m.t;
      if (a) a.m.flash('bliss', 2);
      this.game = null;
      this.speakOut(this.bond.line(this.who, 'clap'));
      if (this.sound) this.sound('clap');
      this.after(this.bond.did(this.who, 'high'));
      this.draw('do', 'high');
    }
    hand(mine) {
      const g = this.game;
      if (!g || g.k !== 'rps' || g.mine != null) return;
      const hers = Math.floor(this.bond.rnd() * 3),
        r = (hers - mine + 3) % 3; // 0 비김, 1 내가 이김, 2 그가 이김 (바위 0, 가위 1, 보 2)
      Object.assign(g, { mine, hers, r, t: 0 });
      this.move(['rps', 'determined', { hand: hers }]);
      this.speakOut(this.bond.line(this.who, 'rpsGo'));
      this.draw();
    }
    settle() {
      const g = this.game,
        s = this.bond.of(this.who),
        a = this.actor(this.who);
      if (g.r === 1) s.won++;
      if (g.r === 2) s.lost++;
      const key = ['rpsDraw', 'rpsLose', 'rpsWin'][g.r];
      this.speakOut(this.bond.line(this.who, key));
      if (a) a.m.flash(['giggle', 'sulkshy', 'tease'][g.r], 2.6);
      this.game = null;
      this.later(1.5, () => this.move([['giggle', 'giggle'], ['tantrum', 'sulkshy'], ['bounce', 'tease']][g.r]));
      this.after(this.bond.did(this.who, 'rps'));
      this.note(`나 ${HANDS[g.mine]}, ${this.name(this.who)} ${HANDS[g.hers]}. ${['비겼어요', '이겼어요', '졌어요'][g.r]}. 지금까지 ${s.won}승 ${s.lost}패`);
      this.draw('do', 'rps');
    }
    quit() {
      const g = this.game;
      this.game = null;
      if (g && g.k === 'eyes') {
        this.say('eyesQuit', ['peek', 'lonely']);
        if (g.t > 4) this.after(this.bond.did(this.who, 'eyes'));
      }
      this.draw('do', g ? g.k : 'talk');
    }
    stop() {
      const a = this.actor(this.who);
      this.game = null;
      if (a) a.m.warm = 0;
    }
    gaze(dt) {
      const g = this.game,
        a = this.actor(this.who),
        T = [2.6, 5.4, 8.4];
      g.t += dt;
      const bar = this.box.querySelector('.bd-eyes i');
      if (bar) bar.style.transform = `scaleX(${clamp(g.t / T[2], 0, 1).toFixed(3)})`;
      if (a) {
        a.m.warm = clamp(g.t / T[2], 0, 1);
        if (!a.m.act) a.m.flash(['soft', 'touched', 'kyun'][g.at], 0.5);
      }
      if (g.at < 2 && g.t > T[g.at]) {
        g.at++;
        this.speakOut(this.bond.line(this.who, 'eyes' + g.at));
      }
      if (g.t < T[2]) return;
      // 가까워지면 가끔은 끝까지 버팁니다
      const wins = this.bond.rank(this.who) > 2 && this.bond.rnd() < 0.5;
      this.game = null;
      this.say(wins ? 'eyesWin' : 'eyesLose', wins ? ['sway', 'lovey'] : ['avert', 'kyun', { side: this.bond.rnd() < 0.5 ? 1 : -1 }]);
      this.after(this.bond.did(this.who, 'eyes'));
      this.draw('do', 'eyes');
    }
    // 곁에 있을 때 머리를 쓰다듬거나('pat') 콕 찌르면('poke')
    pet(k) {
      if (!this.opened || this.game) return;
      if (this.bond.data.envy === this.who) return k === 'pat' ? this.press({ bd: 'calm' }) : this.say('envy');
      this.say(k);
      this.after(this.bond.did(this.who, k));
    }
    // 게임 쪽에서 쓰다듬거나 찌른 것도 정으로 셉니다
    touched(who, k) {
      const r = this.bond.did(who, k);
      if (this.opened) this.after(r);
      else {
        if (r.up) this.hail(`${this.name(who)}, 이제 ${RANKS[this.bond.rank(who)]}예요.`);
        const o = this.bond.envied();
        if (o) this.hail(`${this.name(o)}: ${this.bond.line(o, 'grumble')}`);
      }
      return r;
    }
    // 다른 창을 보다 돌아오면
    away(hidden) {
      const now = this.bond.clock().getTime();
      if (hidden) return (this.gone = now);
      const s = (now - (this.gone || now)) / 1000;
      this.gone = 0;
      if (s < 45 || !this.free() || now - (this.missed || 0) < 240000) return;
      const who = this.opened ? this.who : (this.here().find(c => this.bond.rank(c.id) >= 1) || {}).id;
      if (!who) return;
      this.missed = now;
      const long = s > 420 && this.bond.rank(who) >= 2;
      if (this.opened && !this.game) this.say(long ? 'envy' : 'miss');
      else if (!this.opened) this.hail(`${this.name(who)}: ${this.bond.line(who, long ? 'envy' : 'miss')}`);
    }
    tick(dt) {
      this.t += dt;
      this.show();
      // 사람이 새로 섰으면(옷을 갈아입었거나, 새로 왔거나) 장신구를 다시 씌웁니다
      for (const c of this.here()) {
        const a = this.actor(c.id);
        if (a && a.P !== this.met[c.id]) {
          this.met[c.id] = a.P;
          this.dressUp(c.id);
        }
      }
      for (const j of this.jobs.filter(q => q.t <= this.t)) {
        this.jobs.splice(this.jobs.indexOf(j), 1);
        j.f();
      }
      if (this.popT > 0 && (this.popT -= dt) <= 0) this.pop.hidden = true;
      if (!this.opened) return;
      if (!this.free()) return this.close();
      if (this.noteT > 0 && (this.noteT -= dt) <= 0) this.box.querySelector('.bd-note').hidden = true;
      const g = this.game,
        a = this.actor(this.who);
      if (a && !(g && g.k === 'eyes') && a.m.warm) a.m.warm = Math.max(0, a.m.warm - dt * 0.25);
      if (g && g.k === 'eyes') this.gaze(dt);
      else if (g && g.k === 'high' && (g.t += dt) > 3.5) {
        this.game = null;
        this.say('highMiss', ['humph', 'sulkshy']);
        this.draw('do', 'high');
      } else if (g && g.k === 'rps' && g.mine != null && (g.t += dt) > 1.75) this.settle();
      if (!g && (this.idle += dt) > 16) {
        this.say('wait');
        this.idle = -Math.random() * 10;
      }
    }
    // 화면을 새로 그립니다. 누른 버튼(kind, v)에 초점을 되돌려 놓습니다
    draw(kind, v) {
      const B = this.bond,
        who = this.who,
        s = B.of(who),
        r = B.rank(who),
        you = B.data.you,
        btn = (k, val, name, o) => {
          const b = el('button', { type: 'button' }, el('b', { textContent: name }));
          b.dataset.bd = k;
          if (val != null) b.dataset.v = val;
          if (o && o.small) b.append(el('small', { textContent: o.small }));
          if (o && o.off) b.disabled = true;
          if (o && o.on != null) b.setAttribute('aria-pressed', String(o.on));
          if (o && o.cls) b.className = o.cls;
          return b;
        },
        note = this.noteT > 0 && this.box.querySelector('.bd-note'),
        kept = note ? note.textContent : '',
        meter = el('span', { className: 'bd-meter' }, el('i', {}));
      meter.firstChild.style.transform = `scaleX(${B.part(who).toFixed(3)})`;
      meter.setAttribute('role', 'progressbar');
      meter.setAttribute('aria-label', '다음 사이까지');
      meter.setAttribute('aria-valuenow', String(Math.round(B.part(who) * 100)));
      const head = el('header', {}, el('h2', { textContent: this.name(who) }), el('p', { className: 'bd-rank' }, RANKS[r], meter), btn('close', null, '나가기', { cls: 'bd-x' })),
        kids = [head];
      if (this.here().length > 1) {
        const w = el('div', { className: 'bd-row' });
        w.setAttribute('role', 'group');
        w.setAttribute('aria-label', '누구와 놀까요');
        w.append(...this.here().map(c => btn('who', c.id, c.name, { on: c.id === who })));
        kids.push(w);
      }
      const line = el('p', { className: 'bd-line', textContent: this.text || '' }),
        n = el('p', { className: 'bd-note', hidden: !kept, textContent: kept });
      line.setAttribute('aria-live', 'polite');
      n.setAttribute('role', 'status');
      kids.push(line, n);
      const g = this.game,
        grid = el('div', { className: 'bd-grid' });
      if (B.data.envy === who) {
        grid.append(btn('calm', null, '미안하다고 하고 달래 주기', { cls: 'bd-wide' }));
        kids.push(grid);
      } else if (g) {
        if (g.k === 'high') grid.append(btn('hit', null, '짝!', { cls: 'bd-big' }));
        if (g.k === 'rps' && g.mine == null) grid.append(...[1, 0, 2].map(h => btn('hand', h, HANDS[h])));
        if (g.k === 'rps' && g.mine != null) grid.append(el('p', { className: 'bd-wide', textContent: `나는 ${HANDS[g.mine]}!` }));
        if (g.k === 'eyes') grid.append(el('p', { className: 'bd-eyes bd-wide' }, el('i', {})), btn('quit', null, '먼저 눈 돌리기', { cls: 'bd-wide' }));
        grid.classList.add('bd-play');
        kids.push(grid);
      } else {
        const tabs = el('div', { className: 'bd-row' });
        tabs.append(
          ...[
            ['do', '함께하기'],
            ['gift', '선물'],
            ['wear', '옷장']
          ].map(t => btn('tab', t[0], t[1], { on: this.tab === t[0] }))
        );
        kids.push(tabs);
        if (this.tab === 'do') {
          for (const k in DO) grid.append(btn('do', k, this.bond.doName(who, k), r >= DO[k][1] ? null : { off: 1, small: RANKS[DO[k][1]] + '부터' }));
          const i = el('input', { name: 'bd-you', maxLength: 8, value: you, placeholder: '부를 이름', autocomplete: 'off' });
          kids.push(grid, el('label', { className: 'bd-you' }, '나를 이렇게 불러 줘요', i));
        } else if (this.tab === 'gift') {
          const left = B.left(who);
          for (const i of B.gifts(who)) {
            const had = s.gave.includes(i.id);
            grid.append(btn('gift', i.id, this.bond.itemName(who, i.id), { off: had || !left, small: had ? '이미 줬어요' : null }));
          }
          kids.push(el('p', { className: 'bd-tip', textContent: left ? `선물은 하루에 ${A_DAY}개까지 줄 수 있어요. 오늘은 ${left}개 남았어요.` : '오늘 줄 선물은 다 줬어요. 내일 또 골라 주세요.' }), grid);
        } else {
          const fits = this.fits ? this.fits(who) : [];
          if (fits.length) {
            const now = this.fitNow(who);
            grid.append(...fits.map(f => btn('fit', f[0], f[1], r >= f[2] ? { on: f[0] === now } : { off: 1, small: RANKS[f[2]] + '부터' })));
            kids.push(el('h3', { textContent: '옷' }), grid);
          }
          const more = el('div', { className: 'bd-grid' });
          more.append(...s.gave.map(id => btn('wear', id, this.bond.itemName(who, id), { on: s.worn.includes(id) })));
          kids.push(el('h3', { textContent: '장신구' }), s.gave.length ? more : el('p', { className: 'bd-tip', textContent: '선물한 장신구가 여기에 모여요.' }));
        }
      }
      const top = this.box.scrollTop;
      this.box.replaceChildren(...kids);
      this.box.scrollTop = top;
      if (kind) {
        const b = [...this.box.querySelectorAll('button:not(:disabled)')].find(x => x.dataset.bd === kind && (v == null || x.dataset.v === String(v)));
        if (b) b.focus({ preventScroll: true });
      }
    }
    fitNow(who) {
      const f = this.fits(who),
        s = this.bond.data.who[who].fit;
      return f.some(x => x[0] === s && this.bond.rank(who) >= x[2]) ? s : f[0][0];
    }
  }
  CK.Bond = Bond;
  CK.BondRoom = Room;
  CK.BOND = { NEED, RANKS, DO, BODY, A_DAY };
  if (typeof module !== 'undefined') module.exports = CK;
})(typeof self !== 'undefined' ? self : globalThis);
