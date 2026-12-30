// VRM(GLB)을 읽어 배열로 풀어 줍니다
const fs = require('fs');
module.exports = file => {
  const b = fs.readFileSync(file),
    n = b.readUInt32LE(12),
    j = JSON.parse(b.slice(20, 20 + n)),
    bin = b.slice(28 + n),
    T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array },
    S = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const acc = i => {
    const a = j.accessors[i],
      v = j.bufferViews[a.bufferView],
      C = T[a.componentType],
      s = S[a.type],
      o = (v.byteOffset || 0) + (a.byteOffset || 0),
      st = v.byteStride || 0,
      out = new C(a.count * s);
    if (st && st !== s * C.BYTES_PER_ELEMENT)
      for (let k = 0; k < a.count; k++)
        out.set(new C(bin.buffer.slice(bin.byteOffset + o + k * st, bin.byteOffset + o + k * st + s * C.BYTES_PER_ELEMENT)), k * s);
    else out.set(new C(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * s * C.BYTES_PER_ELEMENT)));
    return out;
  };
  const image = i => {
    const im = j.images[i],
      v = j.bufferViews[im.bufferView];
    return bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  };
  return { j, acc, image, vrm: (j.extensions || {}).VRM };
};
