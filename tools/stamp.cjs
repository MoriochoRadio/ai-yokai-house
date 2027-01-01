// 새 판을 올릴 때 파일 주소에 도장을 찍습니다. 브라우저가 옛 파일과 새 파일을 섞어 쓰지 않게
// node tools/stamp.cjs
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  root = path.join(__dirname, '..'),
  file = path.join(root, 'index.html'),
  html = fs.readFileSync(file, 'utf8').replace(/(src|href)="((?:vendor|kit|heroines|src)\/[\w.-]+\.js|(?:style|bond)\.css)(?:\?v=\w+)?"/g, (_, k, u) => {
    const v = crypto
      .createHash('sha1')
      .update(fs.readFileSync(path.join(root, u)))
      .digest('hex')
      .slice(0, 8);
    return `${k}="${u}?v=${v}"`;
  });
fs.writeFileSync(file, html);
