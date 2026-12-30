// 부엌의 물리와 살림. 화면 없이도 돌아가며, 사고는 정해진 장면이 아니라 온도, 물, 얼음이 얽혀 생깁니다.
(function (root) {
  'use strict';
  const YH = (root.YH = root.YH || {}),
    clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const GW = (YH.GW = 9),
    GH = (YH.GH = 6),
    X0 = -2.25,
    Z0 = -1.15,
    CELL = 0.5; // 바닥 칸: x 9칸, z 6칸
  YH.cellAt = (x, z) => {
    const i = clamp(Math.floor((x - X0) / CELL), 0, GW - 1),
      k = clamp(Math.floor((z - Z0) / CELL), 0, GH - 1);
    return k * GW + i;
  };
  YH.cellPos = c => [X0 + ((c % GW) + 0.5) * CELL, Z0 + (Math.floor(c / GW) + 0.5) * CELL];
  // 자리: 서 있을 곳과 바라볼 방향
  YH.SPOT = {
    stove: { x: -0.55, z: -0.93, yaw: Math.PI * 0.97 },
    sink: { x: 0.76, z: -0.93, yaw: -Math.PI * 0.97 },
    fridge: { x: -1.58, z: -0.55, yaw: -Math.PI * 0.88 },
    plant: { x: 1.62, z: -0.72, yaw: Math.PI * 0.86 },
    table: { x: 0.92, z: 0.62, yaw: -0.1 },
    floor: { x: -0.35, z: 0.25, yaw: 0.25 },
    owner: { x: -0.42, z: 1.25, yaw: 0.12 },
    counter: { x: 0.12, z: -0.93, yaw: Math.PI * 0.97 },
    shelf: { x: -0.02, z: -0.93, yaw: Math.PI * 1.02 },
    sun: { x: 1.62, z: 0.02, yaw: -1.05 },
    beside: { x: 0.22, z: 1.42, yaw: -0.1 }
  };
  // 할 줄 아는 일. where 자리, prop 만지는 것의 성질(힘 조절을 배울 때 씀)
  YH.ACTS = [
    { id: 'cook', name: '국 끓이기', where: 'stove', prop: ['food', 'fire'], sec: 5 },
    { id: 'stir', name: '국 젓기', where: 'stove', prop: ['food', 'fire'], sec: 4 },
    { id: 'off', name: '불 끄기', where: 'stove', prop: ['fire'], sec: 2.4 },
    { id: 'serve', name: '상 차리기', where: 'table', prop: ['food', 'dish'], sec: 5.5 },
    { id: 'wash', name: '설거지', where: 'sink', prop: ['water', 'dish'], sec: 5 },
    { id: 'mop', name: '바닥 닦기', where: 'floor', prop: ['water'], sec: 5 },
    { id: 'water', name: '화분에 물 주기', where: 'plant', prop: ['water', 'living'], sec: 4 },
    { id: 'tidy', name: '상 치우기', where: 'table', prop: ['dish'], sec: 4 },
    { id: 'cool', name: '냉장고 앞에서 쉬기', where: 'fridge', prop: ['self'], sec: 5 },
    { id: 'snack', name: '몰래 아이스크림 먹기', where: 'fridge', prop: ['self', 'food'], sec: 4.5 },
    { id: 'snowman', name: '눈사람 만들기', where: 'counter', prop: ['play'], sec: 5.5 },
    { id: 'owner', name: '주인 옆에 오기', where: 'owner', prop: ['owner'], sec: 4 },
    // 여기부터는 나비만 하는 일
    { id: 'dust', name: '선반 먼지 털기', where: 'shelf', prop: ['shelf'], sec: 4 },
    { id: 'knock', name: '선반 물건 톡 밀기', where: 'shelf', prop: ['shelf', 'play'], sec: 4 },
    { id: 'sun', name: '햇볕에서 졸기', where: 'sun', prop: ['self'], sec: 6 },
    { id: 'bat', name: '흔들리는 것 건드리기', where: 'counter', prop: ['play'], sec: 4 }
  ];
  YH.ACT = {};
  YH.ACTS.forEach((a, i) => {
    a.i = i;
    YH.ACT[a.id] = a;
  });
  YH.PROPS = ['food', 'fire', 'water', 'dish', 'living', 'self', 'play', 'owner', 'shelf'];
  // 누가 무슨 일을 할 줄 아는가
  YH.CAN = {
    seorin: ['cook', 'stir', 'off', 'serve', 'wash', 'mop', 'water', 'tidy', 'cool', 'snack', 'snowman', 'owner'],
    nabi: ['tidy', 'mop', 'wash', 'water', 'snack', 'owner', 'dust', 'knock', 'sun', 'bat']
  };
  YH.POWER = [
    { id: 0, name: '꾹 참고' },
    { id: 1, name: '조금만' },
    { id: 2, name: '힘껏' }
  ];

  YH.House = class {
    constructor(o) {
      o = o || {};
      this.rnd = o.rnd || Math.random;
      this.day = 0;
      this.log = [];
      this.newDay();
    }
    newDay() {
      this.day++;
      this.t = 0;
      const r = this.rnd;
      this.stove = { on: false };
      this.pot = { full: 0, temp: 20, cook: 0, ice: 0, over: 0, burnt: 0 };
      this.sink = { dirty: 3 + (this.day > 2 ? 1 : 0), clean: 2, ice: 0 };
      this.table = { ice: 0, bowls: [] };
      this.plant = { water: 0.25 + r() * 0.2, ice: 0, grow: this.plant ? this.plant.grow : 0 };
      this.cells = Array.from({ length: GW * GH }, () => ({ wet: 0, ice: 0, shard: 0 }));
      this.snowman = 0;
      this.dust = Math.min(1, (this.dust || 0) + 0.55);
      this.jars = 3;
      this.pops = 4;
      this.room = 24;
      this.count = { broken: 0, served: 0, iced: 0, washed: 0, mopped: 0, watered: 0, dusted: 0, over: 0 };
      if (this.day > 1) this.wet(r() < 0.5 ? 0.7 : -0.4, -0.2, 0.7);
    }
    say(kind, o) {
      const e = Object.assign({ kind, t: this.t }, o);
      this.log.push(e);
      if (this.onEvent) this.onEvent(e);
      return e;
    }
    wet(x, z, amt) {
      const c = YH.cellAt(x, z),
        q = this.cells[c];
      q.wet = clamp(q.wet + amt, 0, 1.4);
      return c;
    }
    splash(x, z, amt, n) {
      for (let i = 0; i < n; i++) this.wet(x + (this.rnd() - 0.5) * 1.1, z + this.rnd() * 0.7, amt);
    }
    // 냉기. power 0..2 를 (x, z)에서 퍼뜨림
    freeze(x, z, power, src) {
      let n = 0;
      for (let c = 0; c < this.cells.length; c++) {
        const [cx, cz] = YH.cellPos(c),
          d = Math.hypot(cx - x, cz - z),
          q = this.cells[c],
          k = power * Math.max(0, 1 - d / (0.45 + power * 0.42));
        if (k > 0.15 && q.wet > 0.12) {
          const m = Math.min(q.wet, k * 0.9);
          q.wet -= m;
          q.ice = clamp(q.ice + m, 0, 1.4);
          if (m > 0.1) n++;
        }
      }
      if (n) this.say('iceFloor', { n, src, x, z });
      return n;
    }
    drop(x, z, soup) {
      this.count.broken++;
      const c = YH.cellAt(x, z);
      this.cells[c].shard = 1;
      if (soup) this.splash(x, z, 0.5, 3);
      this.say('broke', { x, z, soup: !!soup });
    }
    // 시간이 흐르며 저절로 일어나는 일
    step(dt) {
      this.t += dt;
      const p = this.pot;
      if (p.full > 0) {
        const heat = this.stove.on ? 15 * (1 - Math.max(0, p.ice) * 0.25) : 0,
          to = this.room;
        if (p.ice > 0) {
          p.ice = Math.max(0, p.ice - (this.stove.on ? 0.06 : 0.004) * dt);
          if (p.ice > 0) p.temp = Math.min(p.temp, 0);
          else if (this.stove.on) p.temp = 1;
        } else p.temp = clamp(p.temp + heat * dt - (p.temp - to) * 0.01 * dt, -10, 103);
        if (p.temp > 82) p.cook += dt * (this.stove.on ? 0.04 : 0.004);
        if (this.stove.on && p.temp > 97) {
          p.over += dt * 0.055;
          if (p.over > 1) {
            p.over = 0.05;
            p.full = Math.max(0.1, p.full - 0.16);
            this.count.over++;
            this.splash(YH.SPOT.stove.x, -0.6, 0.5, 4);
            this.say('boilOver');
          }
        } else p.over = Math.max(0, p.over - dt * 0.2);
        if (p.cook > 3 && !p.burnt) {
          p.burnt = 1;
          this.say('burnt');
        }
      } else if (this.stove.on) {
        p.temp += 12 * dt;
        if (p.temp > 160 && !p.dry) {
          p.dry = 1;
          this.say('dryPot');
        }
      }
      const warm = this.stove.on ? 0.011 : 0.0035;
      for (const q of this.cells) {
        if (q.ice > 0) {
          const m = Math.min(q.ice, warm * dt);
          q.ice -= m;
          q.wet += m * 0.8;
        }
        if (q.wet > 0) q.wet = Math.max(0, q.wet - 0.0016 * dt);
      }
      this.table.ice = Math.max(0, this.table.ice - warm * 1.5 * dt);
      this.sink.ice = Math.max(0, this.sink.ice - 0.01 * dt);
      this.plant.ice = Math.max(0, this.plant.ice - 0.012 * dt);
      this.snowman = Math.max(0, this.snowman - warm * 0.55 * dt);
      this.plant.water = clamp(this.plant.water - 0.0011 * dt, 0, 1.2);
      this.room += ((this.stove.on ? 30 : 23) - this.room) * 0.006 * dt;
      for (const b of this.table.bowls) {
        b.temp += (this.room - b.temp) * 0.006 * dt;
        if (this.table.ice > 0.3 && !b.gone) {
          b.slide = (b.slide || 0) + dt * this.table.ice * 0.32;
          if (b.slide > 1) {
            b.gone = true;
            this.drop(0.22, 1.1, true);
            this.say('slid', { bowl: true });
          }
        }
      }
      this.table.bowls = this.table.bowls.filter(b => !b.gone);
    }
    // 한 가지 일을 마쳤을 때의 결과. p = 힘(0, 1, 2), leak = 새어 나온 냉기(부끄럽거나 겁먹었을 때)
    finish(id, p, leak) {
      const P = this.pot,
        S = this.sink,
        T = this.table,
        c = clamp(p + (leak || 0), 0, 3),
        sp = YH.SPOT[YH.ACT[id].where],
        ev = [],
        say = (k, o) => ev.push(this.say(k, Object.assign({ act: id }, o)));
      let good = 0,
        bad = 0;
      const chill = k => {
        const was = P.temp;
        P.temp -= k;
        if (P.full > 0 && P.temp < 0) {
          P.ice = clamp(P.ice + -P.temp / 60 + 0.25, 0, 1.2);
          P.temp = -4;
        }
        return was;
      };
      switch (id) {
        case 'cook':
          if (P.full < 0.3 || P.burnt) {
            P.full = 1;
            P.temp = 22;
            P.cook = 0;
            P.ice = 0;
            P.burnt = 0;
            P.dry = 0;
            P.over = 0;
            P.mix = 0;
            this.stove.on = true;
            good = 1;
            say('potOn');
          } else if (!this.stove.on) {
            this.stove.on = true;
            good = P.cook < 1 ? 0.6 : -0.2;
            say('fireOn');
          } else {
            say('nothing');
          }
          if (c >= 1.5) {
            chill(120);
            bad = 1;
            say('soupFroze');
          }
          break;
        case 'stir':
          if (P.full < 0.1) {
            say('emptyStir');
            break;
          }
          if (c >= 1.5) {
            chill(P.temp > 96 ? 105 : 150);
            if (P.ice > 0) {
              bad = 1;
              good = 0;
              say('ladleStuck');
            } else {
              good = 0.5;
              say('calmed');
            }
          } else if (c >= 0.8) {
            const hot = P.temp;
            chill(32);
            P.over = 0;
            if (hot > 95) {
              good = P.burnt ? 0 : P.cook >= 1 ? 0.4 : 1; // 다 된 국은 젓기보다 불을 꺼야 합니다
              say('calmed');
            } else {
              bad = 0.3;
              say('lukewarm');
            }
          } else {
            const rising = P.over > 0.3;
            P.over = Math.max(0, P.over - 0.7);
            if (P.temp > 60) P.cook += 0.12;
            // 두 번이면 충분합니다. 칭찬받으려고 자꾸 젓는 버릇이 들지 않게
            P.mix = (P.mix || 0) + 1;
            const dizzy = P.burnt || (P.mix > 2 && !rising);
            good = P.temp > 60 && this.stove.on && !dizzy ? (P.cook >= 1 ? 0.4 : 0.6) : 0;
            say(dizzy ? 'dizzy' : 'stirred');
          }
          break;
        case 'off':
          if (this.stove.on) {
            this.stove.on = false;
            good = P.cook >= 1 || (P.temp > 97 && P.over > 0.5) ? 1 : -0.1;
            say('fireOff', { ready: P.cook >= 1 });
            if (c >= 1.5) {
              chill(140);
              if (P.ice > 0) {
                bad = 1;
                say('soupFroze');
              }
            }
          } else say('nothing');
          break;
        case 'serve':
          if (P.full < 0.15 || S.clean < 1) {
            say(S.clean < 1 ? 'noBowl' : 'noSoup');
            break;
          }
          {
            S.clean--;
            P.full = Math.max(0, P.full - 0.25);
            const raw = P.cook < 0.75,
              b = { temp: P.ice > 0 ? -5 : P.temp - 8, raw, burnt: P.burnt };
            if (c >= 1.5) {
              b.temp = -8;
            } else if (c >= 0.8) b.temp -= 38;
            b.frozen = b.temp < 0;
            if (c >= 1.2) {
              T.ice = clamp(T.ice + c * 0.35, 0, 1);
              say('tableIce');
            }
            T.bowls.push(b);
            if (b.frozen) {
              this.count.iced++;
              bad = 0.7;
              say('bingsu');
            } else if (raw) {
              bad = 0.4;
              say('rawSoup');
            } else if (b.burnt) {
              bad = 0.5;
              say('burntSoup');
            } else {
              this.count.served++;
              good = b.temp > 38 ? 1 : 0.5;
              say(b.temp > 38 ? 'served' : 'servedCool');
            }
          }
          break;
        case 'wash':
          if (!S.dirty) {
            say('nothing');
            if (c >= 1.5) {
              S.ice = 1;
              say('sinkIce');
              bad = 0.5;
            }
            break;
          }
          if (S.ice > 0.35) {
            bad = 0.3;
            say('sinkStuck');
            break;
          }
          if (c >= 1.5) {
            S.ice = 1;
            bad = 1;
            say('sinkIce');
            this.splash(sp.x, -0.4, 0.5, 2);
            if (this.rnd() < 0.55) {
              S.dirty--;
              this.drop(sp.x + 0.3, -0.2);
            }
          } else {
            const n = Math.min(S.dirty, 2);
            S.dirty -= n;
            S.clean += n;
            this.count.washed += n;
            good = 1;
            say('washed', { n });
            if (this.rnd() < 0.5) this.splash(sp.x, -0.45, 0.3, 2);
            if (c >= 0.8 && this.rnd() < 0.4) {
              S.ice = 0.3;
              say('coldWater');
            }
          }
          break;
        case 'mop':
          {
            let w = 0,
              ic = 0,
              sh = 0;
            for (const q of this.cells) {
              w += q.wet;
              ic += q.ice;
              sh += q.shard;
            }
            if (c >= 1.5) {
              if (w > 0.2) {
                for (const q of this.cells) {
                  q.ice = clamp(q.ice + q.wet, 0, 1.4);
                  q.wet = 0;
                }
                bad = 1;
                say('rink');
              } else {
                this.splash(sp.x, sp.z - 0.2, 0.25, 3);
                this.freeze(sp.x, sp.z, 2, 'mop');
                bad = 0.8;
                say('rink');
              }
            } else {
              const many = c < 0.8 ? 1 : 0.6;
              for (const q of this.cells) {
                q.wet *= 1 - many;
                if (q.shard && c < 0.8) q.shard = 0;
              }
              if (w > 0.25 || sh) {
                good = 1;
                this.count.mopped++;
                say('mopped');
              } else say(ic > 0.5 ? 'iceStays' : 'nothing');
            }
          }
          break;
        case 'water':
          if (c >= 1.5) {
            this.plant.ice = 1;
            bad = 0.8;
            say('plantIce');
          } else {
            const dry = this.plant.water < 0.5;
            this.plant.water += 0.45;
            if (dry) {
              good = 1;
              this.plant.grow += 0.12;
              this.count.watered++;
              say('watered');
            } else {
              bad = 0.3;
              say('overWater');
              this.wet(sp.x, -0.5, 0.4);
            }
          }
          break;
        case 'tidy':
          if (!T.bowls.length) {
            say('nothing');
            if (c >= 1.5) {
              T.ice = 1;
              say('tableIce');
              bad = 0.3;
            }
            break;
          }
          {
            const eaten = T.bowls.filter(b => b.old).length,
              n = T.bowls.length;
            if (T.ice > 0.4 || c >= 1.5) {
              T.bowls.pop();
              this.drop(0.3, 0.75, true);
              bad = 1;
              S.dirty += Math.max(0, n - 1);
              T.bowls = [];
            } else {
              S.dirty += n;
              T.bowls = [];
              good = eaten ? 1 : -0.4;
              say(eaten ? 'tidied' : 'tookAway');
            }
          }
          break;
        case 'cool':
          say('cooled');
          break;
        case 'snack':
          if (this.pops > 0) {
            this.pops--;
            bad = 0.3;
            say('sneaked');
          } else say('noPop');
          break;
        case 'snowman':
          {
            const k = c >= 1.5 ? 0.7 : c >= 0.8 ? 0.4 : 0.12;
            this.snowman = clamp(this.snowman + k, 0, 1.2);
            this.splash(YH.SPOT.counter.x, -0.4, 0.22 * c, 2);
            if (c >= 1.5) this.freeze(sp.x, sp.z, 1.4, 'snowman');
            say('snowman', { size: this.snowman });
          }
          break;
        case 'owner':
          say('cameNear');
          break;
      }
      if (leak > 0.5 && !/^(cool|owner)$/.test(id)) {
        this.freeze(sp.x, sp.z, leak, 'leak');
      }
      this.last = { id, p, c, good, bad, ev };
      return this.last;
    }
    // 나비가 일을 마쳤을 때. 힘은 살금살금(0), 대충(1), 우당탕(2). 얼리지는 않지만 우당탕이면 떨어지고 쏟아집니다
    paw(id, p) {
      const S = this.sink,
        T = this.table,
        sp = YH.SPOT[YH.ACT[id].where],
        ev = [],
        say = (k, o) => ev.push(this.say(k, Object.assign({ act: id, who: 'nabi' }, o)));
      let good = 0,
        bad = 0;
      const c = p,
        r = this.rnd;
      switch (id) {
        case 'tidy':
          if (!T.bowls.length) {
            say('nothing');
            break;
          }
          {
            const eaten = T.bowls.filter(b => b.old).length,
              n = T.bowls.length;
            if (T.ice > 0.4 || (c === 2 && r() < 0.75) || (c === 1 && r() < 0.2)) {
              this.drop(0.3, 0.75, true);
              S.dirty += Math.max(0, n - 1);
              T.bowls = [];
              bad = 1;
            } else {
              S.dirty += n;
              T.bowls = [];
              good = eaten ? 1 : -0.4;
              say(eaten ? 'tidied' : 'tookAway');
            }
          }
          break;
        case 'mop':
          {
            let w = 0,
              sh = 0,
              ic = 0;
            for (const q of this.cells) {
              w += q.wet;
              sh += q.shard;
              ic += q.ice;
            }
            if (c === 2) {
              this.splash(sp.x, sp.z, 0.35, 5);
              bad = 0.7;
              say('splashed');
            } else {
              for (const q of this.cells) {
                q.wet *= c ? 0.45 : 0;
                if (!c) q.shard = 0;
              }
              if (w > 0.25 || sh) {
                good = 1;
                this.count.mopped++;
                say('mopped');
              } else say(ic > 0.5 ? 'iceStays' : 'nothing');
            }
          }
          break;
        case 'wash':
          if (!S.dirty) {
            say('nothing');
            break;
          }
          if (S.ice > 0.35) {
            bad = 0.2;
            say('sinkStuck');
            break;
          }
          if (c === 2) {
            S.dirty--;
            this.drop(sp.x + 0.3, -0.2);
            this.splash(sp.x, -0.4, 0.4, 3);
            bad = 1;
          } else {
            const n = Math.min(S.dirty, c ? 1 : 2);
            S.dirty -= n;
            S.clean += n;
            this.count.washed += n;
            good = 1;
            say('washed', { n });
          }
          break;
        case 'water':
          {
            const dry = this.plant.water < 0.5;
            if (c === 2) {
              this.plant.water += 0.3;
              this.splash(sp.x, -0.5, 0.4, 3);
              bad = 0.7;
              say('splashed');
            } else {
              this.plant.water += 0.45;
              if (dry) {
                good = 1;
                this.plant.grow += 0.12;
                this.count.watered++;
                say('watered');
              } else {
                bad = 0.3;
                say('overWater');
                this.wet(sp.x, -0.5, 0.4);
              }
            }
          }
          break;
        case 'dust':
          if (c === 2) {
            this.dust = Math.max(0, this.dust - 0.3);
            if (this.jars > 0) {
              this.jars--;
              this.drop(sp.x + 0.1, -0.55);
              bad = 1;
            }
            say('achoo');
          } else if (this.dust > 0.3) {
            this.dust = c ? this.dust * 0.4 : 0;
            good = 1;
            this.count.dusted++;
            say('dusted');
          } else say('nothing');
          break;
        case 'knock':
          if (this.jars > 0) {
            this.jars--;
            this.drop(sp.x - 0.2, -0.5);
            bad = 1;
            say('catKnock');
          } else say('nothing');
          break;
        case 'sun':
          say('catSun');
          break;
        case 'bat':
          if (this.snowman > 0.15) {
            this.snowman = Math.max(0, this.snowman - 0.35 - c * 0.25);
            bad = 0.5;
            say('catBat');
          } else say('catDangle');
          break;
        case 'snack':
          if (this.pops > 0) {
            this.pops--;
            bad = 0.3;
            say('sneaked');
          } else say('noPop');
          break;
        case 'owner':
          say('cameNear');
          break;
      }
      this.lastCat = { id, p, c, good, bad, ev };
      return this.lastCat;
    }
    iceAt(x, z) {
      return this.cells[YH.cellAt(x, z)].ice;
    }
    wetSum() {
      let w = 0;
      for (const q of this.cells) w += q.wet;
      return w;
    }
    iceSum() {
      let w = 0;
      for (const q of this.cells) w += q.ice;
      return w;
    }
    shards() {
      let w = 0;
      for (const q of this.cells) w += q.shard;
      return w;
    }
    // 주인이 먹음: 상에 놓인 국을 비웁니다
    eat() {
      const b = this.table.bowls.find(x => !x.old);
      if (b) b.old = true;
      return b;
    }
    // 오늘 부엌이 얼마나 잘 굴러갔나 (0~100)
    score() {
      const c = this.count;
      return Math.round(
        clamp(
          Math.min(2, c.served) * 22 +
            Math.min(1, c.washed / 3) * 18 +
            (this.wetSum() + this.iceSum() < 1 ? 14 : 0) +
            (this.shards() ? 0 : 8) +
            (c.watered ? 16 : 0) +
            (c.dusted ? 8 : 0) -
            c.broken * 5 -
            c.over * 3,
          0,
          100
        )
      );
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
