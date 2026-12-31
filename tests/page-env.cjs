// index.html을 창 없이 엽니다. 그림(WebGL)은 끄고 화면 글자, 버튼, 저장을 확인합니다
const { JSDOM, VirtualConsole } = require('jsdom'),
  { createCanvas, loadImage } = require('@napi-rs/canvas'),
  path = require('path'),
  url = require('url'),
  ROOT = path.join(__dirname, '..');
exports.open = async (query, store) => {
  const errors = [],
    vc = new VirtualConsole();
  vc.on('jsdomError', e => {
    if (!/Could not load (link|img)|Not implemented: HTMLMedia/.test(e.message)) errors.push(e.message + (e.detail ? ' ' + e.detail : ''));
  });
  vc.on('error', (...a) => errors.push(a.map(String).join(' ')));
  let queue = [],
    now = 0;
  const dom = await JSDOM.fromFile(path.join(ROOT, 'index.html'), {
      url: url.pathToFileURL(path.join(ROOT, 'index.html')).href.replace('file://', 'http://localhost') + (query || ''),
      runScripts: 'outside-only',
      virtualConsole: vc,
      pretendToBeVisual: true
    }),
    w = dom.window;
  Object.defineProperty(w, 'innerWidth', { value: 1200, writable: true });
  Object.defineProperty(w, 'innerHeight', { value: 720, writable: true });
  w.requestAnimationFrame = f => queue.push(f);
  w.confirm = () => true;
  if (store) for (const k in store) w.localStorage.setItem(k, store[k]);
  const G = new WeakMap();
  w.HTMLCanvasElement.prototype.getContext = function (t) {
    if (t !== '2d') return null;
    let c = G.get(this);
    if (!c || c.width !== this.width || c.height !== this.height) {
      c = createCanvas(this.width, this.height);
      G.set(this, c);
    }
    return c.getContext('2d');
  };
  w.Image = class {
    set src(u) {
      loadImage(u).then(
        i => {
          const o = i;
          this.real = o;
          this.width = o.width;
          this.height = o.height;
          this.onload && this.onload();
        },
        e => this.onerror && this.onerror(e)
      );
    }
  };
  const draw = createCanvas(1, 1).getContext('2d').constructor.prototype,
    old = draw.drawImage;
  if (!draw.patched) {
    draw.patched = 1;
    draw.drawImage = function (i, ...a) {
      return old.call(this, (i && i.real) || i, ...a);
    };
  }
  if (w.HTMLDialogElement && !w.HTMLDialogElement.prototype.showModal) {
    w.HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '');
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open');
      this.open = false;
      this.dispatchEvent(new w.Event('close'));
    };
  }
  for (const s of w.document.querySelectorAll('script[src]'))
    w.eval(require('fs').readFileSync(path.join(ROOT, s.getAttribute('src').split('?')[0]), 'utf8'));
  for (let i = 0; i < 400 && w.document.body.dataset.mode === 'load'; i++) await new Promise(r => setTimeout(r, 25));
  const step = (sec, each) => {
    for (let t = 0; t < sec; t += 1 / 30) {
      now += 1000 / 30;
      const q = queue;
      queue = [];
      for (const f of q) f(now);
      if (each && each() === false) return false;
    }
    return true;
  };
  return {
    w,
    d: w.document,
    $: s => w.document.querySelector(s),
    step,
    errors,
    click: s => w.document.querySelector(s).click(),
    key: k => w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true })),
    storage: () => ({ ...w.localStorage }),
    close: () => w.close()
  };
};
