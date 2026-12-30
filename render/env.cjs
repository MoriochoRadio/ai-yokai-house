// three.js r160 + headless-gl
const { createCanvas, loadImage, Path2D } = require('@napi-rs/canvas'),
  fs = require('fs');
const W = +process.env.W || 900,
  H = +process.env.H || 1200;
globalThis.self = globalThis;
globalThis.window = globalThis;
globalThis.Path2D = Path2D;
const noop = () => {};
globalThis.document = {
  createElement: () => {
    const c = createCanvas(4, 4);
    c.addEventListener = noop;
    c.style = {};
    return c;
  },
  createElementNS: () => document.createElement()
};
globalThis.THREE = require('../vendor/three.min.js');
const gl = require('gl')(W, H, { preserveDrawingBuffer: true, antialias: true, alpha: false, stencil: true });
let flip = false,
  pm = false;
const ps = gl.pixelStorei.bind(gl);
gl.pixelStorei = (k, v) => {
  if (k === 0x9240) flip = !!v;
  else if (k === 0x9241) pm = !!v;
  else ps(k, v);
};
const conv = c => {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height),
    q = new Uint8Array(d.data.buffer),
    w = c.width * 4,
    b = new Uint8Array(q.length);
  for (let y = 0; y < c.height; y++) b.set(q.subarray(y * w, y * w + w), (flip ? c.height - 1 - y : y) * w);
  if (pm)
    for (let i = 0; i < b.length; i += 4) {
      const a = b[i + 3] / 255;
      b[i] *= a;
      b[i + 1] *= a;
      b[i + 2] *= a;
    }
  return b;
};
const up = gl.texImage2D.bind(gl);
gl.texImage2D = (...a) => {
  const c = a[a.length - 1];
  return c && c.getContext ? up(a[0], a[1], a[2], c.width, c.height, 0, a[3], a[4], conv(c)) : up(...a);
};
const su = gl.texSubImage2D.bind(gl);
gl.texSubImage2D = (...a) => {
  const c = a[a.length - 1];
  return c && c.getContext ? su(a[0], a[1], a[2], a[3], c.width, c.height, a[4], a[5], conv(c)) : su(...a);
};
const canvas = { width: W, height: H, style: {}, addEventListener: noop, removeEventListener: noop, getContext: () => gl };
const cw = console.warn;
console.warn = (...a) => {
  if (!/WebGL ?1|WEBGL|EXT_|deprecated/.test(a.join(' '))) cw(...a);
};
const r = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
r.outputColorSpace = THREE.LinearSRGBColorSpace;
r.setSize(W, H, false);
const grab = () => {
  const b = new Uint8Array(W * H * 4);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b);
  const c = createCanvas(W, H),
    g = c.getContext('2d'),
    im = g.createImageData(W, H);
  for (let y = 0; y < H; y++) im.data.set(b.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
  g.putImageData(im, 0, 0);
  return c;
};
// 여러 장을 한 장으로
const sheet = (cs, cols, file, scale) => {
  scale = scale || 1;
  const rows = Math.ceil(cs.length / cols),
    w = (W * scale) | 0,
    h = (H * scale) | 0,
    c = createCanvas(w * cols, h * rows),
    g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  cs.forEach((x, i) => g.drawImage(x, (i % cols) * w, ((i / cols) | 0) * h, w, h));
  fs.writeFileSync(file, c.toBuffer('image/png'));
};
const load = (...f) => {
  for (const x of f) require('../' + x);
};
module.exports = { W, H, r, gl, grab, sheet, load, createCanvas, loadImage };
