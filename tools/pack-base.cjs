// VRoid의 CC0 예제 모델(HairSample_Female)에서 얼굴과 손, 목, 다리만 뽑아 kit/base-data.js로 줄여 담습니다.
//   node tools/pack-base.cjs HairSample_Female.vrm
// 몸통과 허벅지, 속옷 그림, 머리카락, 옷, 귀는 담지 않습니다. 옷과 머리카락은 kit이 새로 만듭니다.
const fs = require('fs'),
  path = require('path'),
  R = require('./vrm-read.cjs')(process.argv[2]),
  { j, acc } = R,
  { createCanvas, loadImage } = require('@napi-rs/canvas');
if (R.vrm.meta.licenseName !== 'CC0') throw new Error('CC0 모델이 아닙니다');
const world = [],
  parent = [];
const walk = (i, p, o) => {
  const t = j.nodes[i].translation || [0, 0, 0];
  world[i] = [o[0] + t[0], o[1] + t[1], o[2] + t[2]];
  parent[i] = p;
  (j.nodes[i].children || []).forEach(c => walk(c, i, world[i]));
};
j.scenes[0].nodes.forEach(i => walk(i, -1, [0, 0, 0]));
// 화면 앞(+z)을 보게 돌림. 돌리면 VRoid의 L이 그대로 인물의 왼쪽(+x)이 됩니다
const name = {},
  order = [],
  S = n => n.replace(/^J_(Bip|Adj)_/, '').replace(/^C_/, ''),
  keep = n => (/^J_Bip/.test(n) && !/_end$/.test(n)) || /FaceEye/.test(n);
j.nodes.forEach((n, i) => {
  if (keep(n.name)) {
    name[i] = order.length;
    order.push(i);
  }
});
const main = i => {
  while (name[i] == null) {
    i = parent[i];
    if (i < 0) return 0;
  }
  return name[i];
};
const joints = order.map(i => {
  let p = parent[i];
  while (p >= 0 && name[p] == null) p = parent[p];
  const w = world[i];
  return [S(j.nodes[i].name), p >= 0 ? name[p] : -1, +(-w[0]).toFixed(4), +w[1].toFixed(4), +(-w[2]).toFixed(4)];
});
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const parts = {},
  used = {};
const add = (key, mesh, re, cut) => {
  const m = j.meshes[mesh],
    skin = j.skins[j.nodes.find(n => n.mesh === mesh).skin].joints,
    map = new Map(),
    P = [],
    N = [],
    U = [],
    J = [],
    W = [],
    I = [],
    src = [];
  let A, names;
  for (const p of m.primitives) {
    if (!re.test(j.materials[p.material].name)) continue;
    A = p;
    names = (p.extras || m.extras || {}).targetNames;
    const pos = acc(p.attributes.POSITION),
      nor = acc(p.attributes.NORMAL),
      uv = acc(p.attributes.TEXCOORD_0),
      jo = acc(p.attributes.JOINTS_0),
      we = acc(p.attributes.WEIGHTS_0),
      ix = acc(p.indices);
    const bones = v => {
      const o = {};
      for (let k = 0; k < 4; k++)
        if (we[v * 4 + k] > 0) {
          const b = main(skin[jo[v * 4 + k]]);
          o[b] = (o[b] || 0) + we[v * 4 + k];
        }
      return Object.entries(o).sort((a, b) => b[1] - a[1]);
    };
    for (let t = 0; t < ix.length; t += 3) {
      const tri = [ix[t], ix[t + 1], ix[t + 2]];
      if (cut && !tri.every(v => cut([-pos[v * 3], pos[v * 3 + 1], -pos[v * 3 + 2]], joints[bones(v)[0][0]][0]))) continue;
      for (const v of tri) {
        if (!map.has(v)) {
          map.set(v, map.size);
          src.push(v);
          P.push(-pos[v * 3], pos[v * 3 + 1], -pos[v * 3 + 2]);
          N.push(-nor[v * 3], nor[v * 3 + 1], -nor[v * 3 + 2]);
          U.push(uv[v * 2], uv[v * 2 + 1]);
          const b = bones(v),
            s = b.slice(0, 4).reduce((a, x) => a + x[1], 0);
          for (let k = 0; k < 4; k++) {
            J.push(b[k] ? +b[k][0] : 0);
            W.push(b[k] ? Math.round((b[k][1] / s) * 255) : 0);
          }
        }
        I.push(map.get(v));
      }
    }
  }
  const o = (parts[key] = {
    n: src.length,
    p: b64(Int16Array.from(P, x => Math.round(x * 18000))),
    nr: b64(Int8Array.from(N, x => Math.round(x * 127))),
    uv: b64(Uint16Array.from(U, x => Math.round(Math.max(0, Math.min(1, x)) * 65535))),
    j: b64(Uint8Array.from(J)),
    w: b64(Uint8Array.from(W)),
    i: b64(Uint16Array.from(I))
  });
  if (names) {
    o.m = {};
    names.forEach((nm, k) => {
      const s = nm.replace(/^.*Fcl_/, '').replace(/^.*EyeExtra_On/, 'EXTRA_On');
      if (/^ALL_/.test(s) || (/^HA_/.test(s) && !/Fung1_Up$/.test(s))) return;
      const d = acc(A.targets[k].POSITION),
        id = [],
        q = [];
      src.forEach((v, i) => {
        const a = [-d[v * 3], d[v * 3 + 1], -d[v * 3 + 2]];
        if (Math.hypot(...a) > 2e-5) {
          id.push(i);
          q.push(...a.map(x => Math.round(x * 180000)));
        }
      });
      if (id.length) {
        if (q.some(x => Math.abs(x) > 32767)) throw new Error('너무 큰 표정 ' + s);
        o.m[s] = [b64(Uint16Array.from(id)), b64(Int16Array.from(q))];
      }
    });
  }
  console.log(key, src.length, I.length / 3, Object.keys(o.m || {}).length);
};
add('skin', 0, /Face_00_SKIN/);
add('mouth', 0, /FaceMouth/);
add('white', 0, /EyeWhite/);
add('line', 0, /Eyeline/);
add('lash', 0, /Eyelash/);
add('brow', 0, /FaceBrow/);
add('iris', 0, /EyeIris/);
add('extra', 0, /EyeExtra/);
add(
  'body',
  1,
  /Body_00_SKIN/,
  (p, b) =>
    /Hand|Index|Middle|Ring|Little|Thumb|Foot|Toe|LowerLeg|Neck|Head|LowerArm|UpperArm|Shoulder/.test(b) ||
    (/UpperLeg/.test(b) && p[1] < 0.8) ||
    (/Chest/.test(b) && p[1] > 1.165)
);
// 몸에 붙는 옷을 위한 둘레: 높이마다 몸을 고무줄로 감싼 모양(볼록 껍질). 옷감은 오목한 곳에 달라붙지 않으니까요
const pos = acc(j.meshes[1].primitives[0].attributes.POSITION),
  jo = acc(j.meshes[1].primitives[0].attributes.JOINTS_0),
  sk = j.skins[1].joints,
  tris = [];
for (const p of j.meshes[1].primitives)
  if (/Body_00/.test(j.materials[p.material].name)) {
    const I = acc(p.indices);
    for (let t = 0; t < I.length; t += 3) {
      const v = [I[t], I[t + 1], I[t + 2]];
      if (
        !v.some(q => {
          const b = joints[main(sk[jo[q * 4]])][0];
          return /Arm|Hand|Index|Middle|Ring|Little|Thumb/.test(b) && Math.abs(pos[q * 3]) > 0.118;
        })
      )
        tris.push(v);
    }
  }
const NA = 48,
  ys = [];
for (let y = 0.2; y <= 1.345; y += 0.015) ys.push(+y.toFixed(3));
const at = v => [-pos[v * 3], pos[v * 3 + 1], -pos[v * 3 + 2]];
const hull = ys.map(y => {
  const Q = [];
  for (const t of tris) {
    const V = t.map(at);
    for (let k = 0; k < 3; k++) {
      const a = V[k],
        b = V[(k + 1) % 3];
      if ((a[1] - y) * (b[1] - y) < 0) {
        const u = (y - a[1]) / (b[1] - a[1]),
          x = a[0] + (b[0] - a[0]) * u,
          z = a[2] + (b[2] - a[2]) * u;
        Q.push([x, z], [-x, z]);
      }
    }
  }
  Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
    half = L => {
      const h = [];
      for (const p of L) {
        while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
        h.push(p);
      }
      h.pop();
      return h;
    },
    H = half(Q).concat(half(Q.slice().reverse()));
  let z0 = 9,
    z1 = -9;
  for (const p of H) {
    z0 = Math.min(z0, p[1]);
    z1 = Math.max(z1, p[1]);
  }
  const zc = (z0 + z1) / 2,
    r = [];
  for (let k = 0; k < NA; k++) {
    const a = (k / NA) * 2 * Math.PI,
      dx = Math.sin(a),
      dz = Math.cos(a);
    let best = 0;
    for (let i = 0; i < H.length; i++) {
      const p = H[i],
        q = H[(i + 1) % H.length],
        ex = q[0] - p[0],
        ez = q[1] - p[1],
        den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = (p[0] * ez - (p[1] - zc) * ex) / den,
        s = Math.abs(ex) > Math.abs(ez) ? (t * dx - p[0]) / ex : (zc + t * dz - p[1]) / ez;
      if (t > 0 && s >= -0.001 && s <= 1.001) best = Math.max(best, t);
    }
    r.push(+best.toFixed(4));
  }
  return [+zc.toFixed(4), r];
});
(async () => {
  const tex = {},
    put = async (k, i, w, h, q, paint) => {
      const im = await loadImage(R.image(i)),
        c = createCanvas(w, h),
        g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(im, 0, 0, w, h);
      if (paint) paint(g, w, h);
      tex[k] = 'data:image/webp;base64,' + c.toBuffer('image/webp', q).toString('base64');
      console.log(k, (tex[k].length / 1365).toFixed(1) + 'KB');
    };
  await put('mouth', 0, 256, 256, 85);
  await put('line', 5, 512, 128, 90);
  await put('lash', 7, 512, 128, 90);
  await put('brow', 8, 512, 128, 90);
  await put('extra', 14, 256, 128, 85);
  await put('skin', 11, 1024, 1024, 88);
  await put('body', 15, 1024, 1024, 82, (g, w, h) => {
    const x0 = Math.round(w * 0.24),
      y0 = Math.round(h * 0.265),
      ww = Math.round(w * 0.52),
      hh = Math.round(h * 0.42),
      row = createCanvas(ww, 1);
    row.getContext('2d').drawImage(g.canvas, x0, y0 - 3, ww, 1, 0, 0, ww, 1);
    g.drawImage(row, 0, 0, ww, 1, x0, y0 - 1, ww, hh);
    const d = g.getImageData(0, 0, w, h),
      a = d.data;
    for (let i = 0; i < a.length; i += 4)
      if (i / 4 / w > h * 0.47 && i / 4 / w < h * 0.7 && a[i + 2] > a[i] - 46) {
        a[i] = 240;
        a[i + 1] = 196;
        a[i + 2] = 172;
      }
    g.putImageData(d, 0, 0);
  });
  const out =
    '// VRoid Project의 예제 모델 HairSample_Female(CC0 1.0)에서 얼굴, 목, 손, 다리만 뽑아 줄인 자료입니다. tools/pack-base.cjs가 만듭니다.\n(function (r) { (r.CK = r.CK || {}).BASE = ' +
    JSON.stringify({ joints, parts, hull: { ys, s: hull }, tex }) +
    '; })(typeof self !== "undefined" ? self : globalThis);\n';
  fs.writeFileSync(path.join(__dirname, '../kit/base-data.js'), out);
  console.log((out.length / 1024).toFixed(0) + 'KB', joints.length, '뼈');
})();
