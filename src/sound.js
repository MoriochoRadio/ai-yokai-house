// 소리: 파일 없이 그 자리에서 만듭니다. 오르골 배경음과 부엌 소리
(function (root) {
  'use strict';
  const YH = (root.YH = root.YH || {});
  YH.Sound = class {
    constructor(o) {
      this.vol = o && o.vol != null ? o.vol : 0.6;
      this.music = !(o && o.music === false);
      this.ctx = null;
      this.next = 0;
      this.step = 0;
    }
    // 브라우저는 사용자가 한 번 누른 뒤에만 소리를 냅니다
    wake() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const A = root.AudioContext || root.webkitAudioContext;
      if (!A) return;
      const c = (this.ctx = new A());
      this.out = c.createGain();
      this.out.gain.value = this.vol;
      const k = c.createDynamicsCompressor();
      this.out.connect(k);
      k.connect(c.destination);
      this.bgm = c.createGain();
      this.bgm.gain.value = this.music ? 0.32 : 0;
      this.bgm.connect(this.out);
      const n = c.sampleRate,
        b = (this.noise = c.createBuffer(1, n, n)),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.next = c.currentTime + 0.4;
    }
    setVol(v) {
      this.vol = v;
      if (this.out) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
    setMusic(on) {
      this.music = on;
      if (this.bgm) this.bgm.gain.setTargetAtTime(on ? 0.32 : 0, this.ctx.currentTime, 0.2);
    }
    tone(f, o) {
      const c = this.ctx,
        t = c.currentTime + (o.at || 0),
        g = c.createGain(),
        s = c.createOscillator();
      s.type = o.type || 'sine';
      s.frequency.setValueAtTime(f, t);
      if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + o.len);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(o.g || 0.2, t + (o.up || 0.006));
      g.gain.exponentialRampToValueAtTime(0.0005, t + o.len);
      s.connect(g);
      g.connect(o.bus || this.out);
      s.start(t);
      s.stop(t + o.len + 0.05);
    }
    hiss(o) {
      const c = this.ctx,
        t = c.currentTime + (o.at || 0),
        s = c.createBufferSource(),
        g = c.createGain(),
        f = c.createBiquadFilter();
      s.buffer = this.noise;
      s.loop = true;
      f.type = o.type || 'bandpass';
      f.frequency.setValueAtTime(o.f, t);
      if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.len);
      f.Q.value = o.q || 1;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(o.g || 0.15, t + (o.up || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0005, t + o.len);
      s.connect(f);
      f.connect(g);
      g.connect(this.out);
      s.start(t, Math.random() * 0.5);
      s.stop(t + o.len + 0.05);
    }
    play(n) {
      if (!this.ctx || this.vol <= 0) return;
      const T = (f, o) => this.tone(f, o),
        H = o => this.hiss(o);
      switch (n) {
        case 'ice':
          for (let i = 0; i < 6; i++) T(1500 + Math.random() * 1900, { len: 0.16 + Math.random() * 0.2, g: 0.055, at: i * 0.035, type: 'triangle' });
          H({ f: 5200, to: 2600, len: 0.4, g: 0.07, q: 0.8 });
          break;
        case 'break':
          H({ f: 3600, len: 0.22, g: 0.3, q: 0.6 });
          for (let i = 0; i < 7; i++)
            T(1900 + Math.random() * 2600, { len: 0.12 + Math.random() * 0.25, g: 0.06, at: 0.02 + Math.random() * 0.22, type: 'square' });
          break;
        case 'praise':
          [784, 988, 1175].forEach((f, i) => T(f, { len: 0.34, g: 0.13, at: i * 0.07, type: 'triangle' }));
          break;
        case 'scold':
          T(196, { len: 0.24, g: 0.22, type: 'triangle', to: 150 });
          T(147, { len: 0.3, g: 0.2, at: 0.13, type: 'triangle', to: 110 });
          break;
        case 'good':
          [659, 880].forEach((f, i) => T(f, { len: 0.28, g: 0.09, at: i * 0.09, type: 'triangle' }));
          break;
        case 'oops':
          T(420, { len: 0.34, g: 0.12, to: 190, type: 'triangle' });
          break;
        case 'plop':
          T(300, { len: 0.13, g: 0.2, to: 640 });
          break;
        case 'cup':
          T(1320, { len: 0.22, g: 0.07, type: 'triangle' });
          T(2110, { len: 0.14, g: 0.035 });
          break;
        case 'click':
          H({ f: 2600, len: 0.05, g: 0.2, q: 2 });
          break;
        case 'fire':
          H({ f: 2600, len: 0.06, g: 0.2, q: 2 });
          H({ f: 420, to: 260, len: 0.7, g: 0.16, at: 0.1, q: 0.7 });
          break;
        case 'stir':
          H({ f: 900, to: 1300, len: 0.16, g: 0.03, q: 1.4, up: 0.05 });
          break;
        case 'water':
          H({ f: 1500, to: 1900, len: 2.6, g: 0.055, q: 0.6, up: 0.2 });
          break;
        case 'mop':
          for (let i = 0; i < 4; i++) H({ f: 520, to: 900, len: 0.5, g: 0.06, at: i * 0.68, q: 0.9, up: 0.2 });
          break;
        case 'door':
          T(110, { len: 0.16, g: 0.25, to: 80 });
          H({ f: 500, len: 0.14, g: 0.1 });
          break;
        case 'mew':
          T(620, { len: 0.34, g: 0.1, to: 980, type: 'triangle', up: 0.06 });
          T(980, { len: 0.26, g: 0.06, to: 560, at: 0.2, type: 'triangle', up: 0.03 });
          break;
        case 'album':
          [1175, 1568, 2093].forEach((f, i) => T(f, { len: 0.5, g: 0.07, at: i * 0.09 }));
          break;
        case 'night':
          [523, 392, 330, 262].forEach((f, i) => T(f, { len: 0.8, g: 0.1, at: i * 0.22, type: 'triangle' }));
          break;
      }
    }
    // 오르골: 다섯 음계에서 천천히 거니는 가락. 밤에는 느리고 낮게
    tick(night) {
      const c = this.ctx;
      if (!c || !this.music) return;
      const beat = night ? 0.56 : 0.42;
      // 다른 창에 다녀온 사이 밀린 음을 한꺼번에 치지 않게
      if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.15;
      while (this.next < c.currentTime + 0.25) {
        const at = Math.max(0, this.next - c.currentTime),
          S = [0, 2, 4, 7, 9],
          bar = Math.floor(this.step / 6),
          rootN = [0, -3, 5, -5][bar % 4] + (night ? -5 : 0),
          hz = n => 523.25 * Math.pow(2, n / 12),
          k = this.step % 6;
        if (k === 0) this.tone(hz(rootN - 24), { len: 1.5, g: 0.16, at, bus: this.bgm, type: 'triangle' });
        if (k === 2 || k === 4) this.tone(hz(rootN - 12 + 7), { len: 0.7, g: 0.05, at, bus: this.bgm, type: 'triangle' });
        const r = Math.sin(this.step * 12.9898 + Math.floor(bar / 8) * 7.7) * 43758.5453,
          u = r - Math.floor(r);
        if (k === 0 || u > 0.45) {
          this.mel = Math.max(0, Math.min(9, (this.mel == null ? 4 : this.mel) + Math.round((u - 0.5) * 5)));
          const n = S[this.mel % 5] + 12 * Math.floor(this.mel / 5) + (rootN === -5 ? 0 : 0);
          this.tone(hz(n), { len: 1.1, g: 0.13, at, bus: this.bgm });
          this.tone(hz(n + 12), { len: 0.5, g: 0.03, at, bus: this.bgm });
        }
        this.step++;
        this.next += beat;
      }
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
