// 열나흘째 밤의 편지. 어떤 주인이었는지는 그동안의 실제 기록과 바뀐 마음에서 읽습니다.
(function (root) {
  'use strict';
  const YH = (root.YH = root.YH || {});
  YH.LETTER = 14;
  // [이름, 한 줄 풀이, 나비의 한마디]
  YH.OWNERS = {
    quiet: ['지켜보는 주인', '거의 아무 말 없이 두고 봐 주는 사람', '말이 없길래 나무인 줄 알았어. 올라가려고 했지.'],
    ice: ['얼음을 사랑한 주인', '얼리면 웃어 주던 이상하고 고마운 사람', '이 집 추워. 다들 즐거워 보이니까 봐준다.'],
    sweet: ['오냐오냐 주인', '무슨 일을 해도 잘했다고 하는 사람', '이 집은 뭘 떨어뜨려도 칭찬해. 천국이야.'],
    tiger: ['호랑이 주인', '무섭지만 틀린 말은 안 하는 사람', '나보다 큰 고양이는 처음 봤어.'],
    guide: ['길잡이 주인', '하기 전에 먼저 알려 주는 사람', '하려고만 하면 말해 주더라. 귀찮게. 고맙게.'],
    snack: ['간식 인심 좋은 주인', '말보다 셔벗이 먼저 나오는 사람', '뇌물은 언제나 옳아.'],
    keeper: ['살림꾼 주인', '잘한 건 잘했다고, 아닌 건 아니라고 하는 사람', '빈틈이 없어. 병 하나 떨어뜨릴 틈은 있었지만.']
  };
  const topic = w => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '은' : '는');
  const sum = (H, k) => H.reduce((n, d) => n + (d[k] || 0), 0);
  // H는 날마다의 기록(p 칭찬, n 꾸중, h 미리 말해 줌, sn 간식, sh 시범), strong은 힘껏 하고 싶은 마음(0~1)
  YH.ownerType = (H, strong) => {
    const days = Math.max(1, H.filter(d => d.d % YH.SOLO).length),
      p = sum(H, 'p'),
      n = sum(H, 'n'),
      all = p + n + sum(H, 'sh');
    if (all / days < 2) return 'quiet';
    if (strong > 0.72 && p > n) return 'ice';
    if (p / (p + n || 1) > 0.88) return sum(H, 'sn') / days > 1.4 ? 'snack' : 'sweet';
    if (n / (p + n || 1) > 0.72) return 'tiger';
    if ((sum(H, 'h') + sum(H, 'sh')) / all > 0.45) return 'guide';
    return sum(H, 'sn') / days > 1.7 ? 'snack' : 'keeper';
  };
  YH.letter = (g, T) => {
    const H = g.hist,
      mid = D => D.reduce((n, d) => n + d.u, 0) / Math.max(1, D.length),
      a = mid(H.slice(0, 3)),
      b = mid(H.slice(-3)),
      strong = ['water', 'dish', 'food'].reduce((s, k) => s + g.power(k), 0) / 3,
      type = YH.ownerType(H, strong),
      O = YH.OWNERS[type],
      pc = v => Math.round(v * 100) + '%',
      A = YH.ACTS,
      hw = ['살살', '조금 차갑게', '힘껏'];
    // 가장 확실히 아는 것과 아직 짐작뿐인 것
    const B = g.belief(),
      job = x => !/^(owner|snack|cool|snowman)$/.test(A[x.a].id),
      know = B.flatMap((r, c) => r.filter(job).map(x => ({ x, c, v: x.mu * x.sure }))).sort((p, q) => q.v - p.v)[0],
      least = B[0].filter(job).sort((x, y) => x.sure - y.sure)[0],
      taught = sum(H, 'p') + sum(H, 'n') + sum(H, 'sh'),
      photos = Object.keys(g.album).length;
    const L = [`주인님께.`, `하숙한 지 ${T.day}일이 됐어요. 계약서에는 이 주만 살아 보고 정하기로 되어 있었죠.`];
    L.push(
      b > a + 0.05
        ? `처음 사흘 동안 제가 한 일 가운데 도움이 된 건 ${pc(a)}였어요. 요즘 사흘은 ${pc(b)}예요. 세어 봤어요. 두 번이요.`
        : `처음 사흘은 ${pc(a)}, 요즘 사흘은 ${pc(b)}. 도움이 된 일이 별로 안 늘었어요. 그래도 부엌은 아직 있어요.`
    );
    if (know.v > 0.15)
      L.push(
        `이제 ${know.c ? YH.CTX[know.c][0] + ' ' : ''}${A[know.x.a].name}만큼은 자신 있어요. ${hw[know.x.p]} 하면 되죠? 주인님이 그렇게 알려 주셨으니까요.`
      );
    else L.push('뭘 하면 좋아하시는지는 아직 잘 모르겠어요. 물어보면 얼굴이 빨개질 것 같아서 못 물어봤어요.');
    if (least.sure < 0.35 && least.a !== know.x.a) L.push(`${topic(A[least.a].name)} 아직 짐작이에요. 다음에 가르쳐 주세요.`);
    L.push(
      strong > 0.6
        ? type === 'ice'
          ? '힘 빼는 법은 안 배웠어요. 얼리면 웃으셨잖아요. 저도 그 웃음이 좋아서요.'
          : '힘 빼는 법은 아직 몰라요. 그래서 아직도 자주 얼어요. 저 말고 부엌이요.'
        : strong < 0.25
          ? '이제 손에서 냉기가 잘 안 새요. 가끔은 일부러 조금 새게 해요. 잊어버리면 안 되니까요.'
          : '힘 빼는 건 반쯤 됐어요. 나머지 반은 바닥 조심하시면 돼요.'
    );
    L.push(
      taught
        ? `그동안 ${taught}번 말을 걸어 주셨어요. 사고 사진은 ${photos}장이고요. 저는 둘 다 좋아요.`
        : `그동안 한 번도 말을 안 거셨어요. 사고 사진은 ${photos}장인데요. 혹시 화나신 건 아니죠?`
    );
    L.push(`제가 본 주인님은 ‘${O[0]}’이에요. ${O[1]}.`);
    L.push('그래서 말인데요. 계약, 조금만 더 연장해도 될까요. 조금은… 겨울이 끝날 때까지요. 겨울은 제가 정할 수 있어요.');
    return { d: T.day, type, title: O[0], L, sign: '서린 드림', ps: g.cat ? `추신. ${O[2]} 나비` : '' };
  };
})(typeof self !== 'undefined' ? self : globalThis);
