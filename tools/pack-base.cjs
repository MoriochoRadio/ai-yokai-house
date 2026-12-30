// VRoid의 CC0 예제 모델(HairSample_Female)에서 얼굴과 손, 목, 다리만 뽑아 kit/base-data.js로 줄여 담습니다.
//   node tools/pack-base.cjs HairSample_Female.vrm
// 몸통과 허벅지, 속옷 그림, 머리카락, 옷, 귀는 담지 않습니다. 옷과 머리카락은 kit이 새로 만듭니다.
const fs = require('fs'), path = require('path'), R = require('./vrm-read.cjs')(process.argv[2]), { j, acc } = R, { createCanvas, loadImage } = require('@napi-rs/canvas');
if (R.vrm.meta.licenseName !== 'CC0') throw new Error('CC0 모델이 아닙니다');
const world = [], parent = []; const walk = (i, p, o) => { const t = j.nodes[i].translation || [0, 0, 0]; world[i] = [o[0] + t[0], o[1] + t[1], o[2] + t[2]]; parent[i] = p; (j.nodes[i].children || []).forEach(c => walk(c, i, world[i])); }; j.scenes[0].nodes.forEach(i => walk(i, -1, [0, 0, 0]));
// 화면 앞(+z)을 보게 돌림. 돌리면 VRoid의 L이 그대로 인물의 왼쪽(+x)이 됩니다
const name = {}, order = [], S = n => n.replace(/^J_(Bip|Adj)_/, '').replace(/^C_/, ''), keep = n => /^J_Bip/.test(n) && !/_end$/.test(n) || /FaceEye/.test(n);
j.nodes.forEach((n, i) => { if (keep(n.name)) { name[i] = order.length; order.push(i); } });
const main = i => { while (name[i] == null) { i = parent[i]; if (i < 0) return 0; } return name[i]; };
const joints = order.map(i => { let p = parent[i]; while (p >= 0 && name[p] == null) p = parent[p]; const w = world[i]; return [S(j.nodes[i].name), p >= 0 ? name[p] : -1, +(-w[0]).toFixed(4), +w[1].toFixed(4), +(-w[2]).toFixed(4)]; });
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const parts = {}, used = {};
const add = (key, mesh, re, cut) => {
  const m = j.meshes[mesh], skin = j.skins[j.nodes.find(n => n.mesh === mesh).skin].joints, map = new Map(), P = [], N = [], U = [], J = [], W = [], I = [], src = []; let A, names;
  for (const p of m.primitives) {
    if (!re.test(j.materials[p.material].name)) continue; A = p; names = (p.extras || m.extras || {}).targetNames; const pos = acc(p.attributes.POSITION), nor = acc(p.attributes.NORMAL), uv = acc(p.attributes.TEXCOORD_0), jo = acc(p.attributes.JOINTS_0), we = acc(p.attributes.WEIGHTS_0), ix = acc(p.indices);
    const bones = v => { const o = {}; for (let k = 0; k < 4; k++) if (we[v * 4 + k] > 0) { const b = main(skin[jo[v * 4 + k]]); o[b] = (o[b] || 0) + we[v * 4 + k]; } return Object.entries(o).sort((a, b) => b[1] - a[1]); };
    for (let t = 0; t < ix.length; t += 3) { const tri = [ix[t], ix[t + 1], ix[t + 2]]; if (cut && !tri.every(v => cut([-pos[v * 3], pos[v * 3 + 1], -pos[v * 3 + 2]], joints[bones(v)[0][0]][0]))) continue; for (const v of tri) { if (!map.has(v)) { map.set(v, map.size); src.push(v); P.push(-pos[v * 3], pos[v * 3 + 1], -pos[v * 3 + 2]); N.push(-nor[v * 3], nor[v * 3 + 1], -nor[v * 3 + 2]); U.push(uv[v * 2], uv[v * 2 + 1]); const b = bones(v), s = b.slice(0, 4).reduce((a, x) => a + x[1], 0); for (let k = 0; k < 4; k++) { J.push(b[k] ? +b[k][0] : 0); W.push(b[k] ? Math.round(b[k][1] / s * 255) : 0); } } I.push(map.get(v)); } }
  }
  const o = parts[key] = { n: src.length, p: b64(Int16Array.from(P, x => Math.round(x * 18000))), nr: b64(Int8Array.from(N, x => Math.round(x * 127))), uv: b64(Uint16Array.from(U, x => Math.round(Math.max(0, Math.min(1, x)) * 65535))), j: b64(Uint8Array.from(J)), w: b64(Uint8Array.from(W)), i: b64(Uint16Array.from(I)) };
  if (names) { o.m = {}; names.forEach((nm, k) => { const s = nm.replace(/^.*Fcl_/, '').replace(/^.*EyeExtra_On/, 'EXTRA_On'); if (/^ALL_/.test(s) || /^HA_/.test(s) && !/Fung1_Up$/.test(s)) return; const d = acc(A.targets[k].POSITION), id = [], q = []; src.forEach((v, i) => { const a = [-d[v * 3], d[v * 3 + 1], -d[v * 3 + 2]]; if (Math.hypot(...a) > 2e-5) { id.push(i); q.push(...a.map(x => Math.round(x * 180000))); } }); if (id.length) { if (q.some(x => Math.abs(x) > 32767)) throw new Error('너무 큰 표정 ' + s); o.m[s] = [b64(Uint16Array.from(id)), b64(Int16Array.from(q))]; } }); }
  console.log(key, src.length, I.length / 3, Object.keys(o.m || {}).length);
};
add('skin', 0, /Face_00_SKIN/); add('mouth', 0, /FaceMouth/); add('white', 0, /EyeWhite/); add('line', 0, /Eyeline/); add('lash', 0, /Eyelash/); add('brow', 0, /FaceBrow/); add('iris', 0, /EyeIris/); add('extra', 0, /EyeExtra/);
add('body', 1, /Body_00_SKIN/, (p, b) => /Hand|Index|Middle|Ring|Little|Thumb|Foot|Toe|LowerLeg|Neck|Head/.test(b) || /LowerArm/.test(b) && Math.abs(p[0]) > .47 || /UpperChest|Shoulder/.test(b) && p[1] > 1.27 && Math.abs(p[0]) < .085 && (p[2] > -.03 || p[1] > 1.345));
// 몸통 둘레를 재서 옷이 몸을 뚫지 않게 합니다 (높이마다, 24방향)
const pos = acc(j.meshes[1].primitives[0].attributes.POSITION), jo = acc(j.meshes[1].primitives[0].attributes.JOINTS_0), sk = j.skins[1].joints, bodyIdx = new Set(); for (const p of j.meshes[1].primitives) if (/Body_00/.test(j.materials[p.material].name)) acc(p.indices).forEach(i => bodyIdx.add(i));
const NA = 24, ys = []; for (let y = .80; y <= 1.36; y += .02) ys.push(+y.toFixed(3)); const torso = ys.map(y => { const r = new Array(NA).fill(0); for (const v of bodyIdx) { const x = -pos[v * 3], h = pos[v * 3 + 1], z = -pos[v * 3 + 2], b = joints[main(sk[jo[v * 4]])][0]; if (Math.abs(h - y) > .016 || /Arm|Hand/.test(b) && Math.abs(x) > .125) continue; const a = Math.atan2(x, z), k = Math.round(a / (2 * Math.PI) * NA + NA) % NA; r[k] = Math.max(r[k], Math.hypot(x, z)); } for (let k = 0; k < NA; k++) if (!r[k]) { let a = 1; while (!r[(k + a) % NA] && a < 9) a++; let b = 1; while (!r[(k - b + NA) % NA] && b < 9) b++; r[k] = (r[(k + a) % NA] * b + r[(k - b + NA) % NA] * a) / (a + b) || 0; } return r.map((_, k) => +((r[k] + r[(NA - k) % NA]) / 2).toFixed(4)); });
(async () => {
  const tex = {}, put = async (k, i, w, h, q, paint) => { const im = await loadImage(R.image(i)), c = createCanvas(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); if (paint) paint(g, w, h); tex[k] = 'data:image/webp;base64,' + c.toBuffer('image/webp', q).toString('base64'); console.log(k, (tex[k].length / 1365).toFixed(1) + 'KB'); };
  await put('mouth', 0, 256, 256, 85); await put('line', 5, 512, 128, 90); await put('lash', 7, 512, 128, 90); await put('brow', 8, 512, 128, 90); await put('extra', 14, 256, 128, 85);
  await put('skin', 11, 1024, 1024, 88); await put('body', 15, 1024, 1024, 82, (g, w, h) => { g.fillStyle = '#f3d3bf'; g.fillRect(w * .24, h * .2, w * .52, h * .46); });
  const out = '// VRoid Project의 예제 모델 HairSample_Female(CC0 1.0)에서 얼굴, 목, 손, 다리만 뽑아 줄인 자료입니다. tools/pack-base.cjs가 만듭니다.\n(function (r) { (r.CK = r.CK || {}).BASE = ' + JSON.stringify({ joints, parts, torso: { ys, r: torso }, tex }) + '; })(typeof self !== "undefined" ? self : globalThis);\n';
  fs.writeFileSync(path.join(__dirname, '../kit/base-data.js'), out); console.log((out.length / 1024).toFixed(0) + 'KB', joints.length, '뼈');
})();
