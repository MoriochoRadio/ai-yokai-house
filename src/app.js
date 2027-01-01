// 화면과 조작: 그리기, 버튼, 쪽지, 일기장, 머릿속, 앨범, 저장
(function (root) {
  'use strict';
  const YH = root.YH,
    CK = root.CK,
    $ = s => document.querySelector(s),
    $$ = s => [...document.querySelectorAll(s)],
    esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const KEY = 'yokai-house-1',
    SET = 'yokai-house-set',
    PIC = 'yokai-house-pics',
    BOND = 'yokai-house-bond',
    q = new URLSearchParams(location.search);
  const store = {
    get: k => {
      try {
        return JSON.parse(localStorage.getItem(k));
      } catch (e) {
        return null;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem(k, JSON.stringify(v));
        return true;
      } catch (e) {
        return false;
      }
    },
    del: k => {
      try {
        localStorage.removeItem(k);
      } catch (e) {
        /* 저장이 막힌 브라우저 */
      }
    }
  };
  const set = Object.assign({ vol: 0.6, music: true, speed: 1, style: 'wave' }, store.get(SET)),
    keepSet = () => store.set(SET, set),
    pics = store.get(PIC) || {};
  // 받침에 맞는 조사
  const josa = (w, a, b) => {
    const c = w.charCodeAt(w.length - 1) - 0xac00;
    return w + (c >= 0 && c < 11172 && c % 28 ? a : b);
  };
  const JOB = {
    cook: '국을 끓이는 중',
    stir: '국을 젓는 중',
    off: '불을 끄는 중',
    serve: '상을 차리는 중',
    wash: '설거지하는 중',
    mop: '바닥을 닦는 중',
    water: '화분에 물을 주는 중',
    tidy: '상을 치우는 중',
    cool: '냉장고 앞에서 쉬는 중',
    snack: '몰래 먹는 중',
    snowman: '눈사람을 만드는 중',
    owner: '옆에 와 있는 중',
    dust: '선반을 터는 중',
    knock: '병을 노려보는 중',
    sun: '햇볕에서 조는 중',
    bat: '앞발이 나가는 중'
  };
  const NAME = { seorin: '서린', nabi: '나비' },
    how = (who, p) => (who === 'nabi' ? YH.HOW_NABI : YH.HOW)[p];
  const TIPS = {
    start: '서린은 할 일을 먼저 생각해요. 머리 위 말풍선이 떠 있을 때 칭찬하면 그대로 하고, 꾸중하면 다른 일을 골라요.',
    wish: '쪽지 맨 아래가 오늘의 목표예요. 이루면 도장을 받고 다음 날 간식이 하나 늘어요. 도장이 모이면 부엌이 꾸며져요.',
    after: '일이 끝나고 몇 초 안에 하는 칭찬과 꾸중은 방금 한 일에 붙어요. 살살 했는지 힘껏 했는지까지 함께 배워요.',
    bad: '사고가 났네요. 지금 꾸중하면 힘껏 하는 버릇이 줄어요. 웃겨서 칭찬하면요? 그것도 배워요.',
    show: '말로 안 될 때는 시범이 빨라요. 고른 일을 힘을 빼고 하는 법을 보여 줍니다. 하루 세 번이에요.',
    shy: '너무 많이 칭찬하면 부끄러워서 주변이 얼어요. 진정할 틈을 주세요.',
    pat: '머리를 누르면 쓰다듬어요.',
    cat: '이제 둘이에요. 버튼 위 이름이나 사람을 눌러 누구에게 말할지 골라요. 나비는 변덕쟁이라 꼬리가 서 있을 때 한 말만 귀담아들어요.'
  };

  // 곁에 있는 시간(src/bond.js). 친밀도와 선물은 배우는 뇌와 따로 저장합니다
  const bond = new CK.Bond({
    key: BOND,
    store,
    cast: [Object.assign({ id: 'seorin' }, YH.BOND.seorin), Object.assign({ id: 'nabi', here: () => !!(G && G.cat) }, YH.BOND.nabi)]
  });
  let G,
    room,
    studio,
    K,
    S,
    renderer = null,
    cam,
    scene,
    last = 0,
    slow = 0,
    frames = 0,
    ratio = 1,
    shotAt = null,
    tipQ = [],
    tipNow = null,
    seenTips = (store.get(SET) || {}).tips || {},
    sayT = 0,
    playing = false;
  const W = () => innerWidth,
    H = () => innerHeight;

  const bub = who => $(who === 'nabi' ? '#think2' : '#think');
  function demoList() {
    const R = G ? G.picked : { who: 'seorin' };
    $('#demo-list').innerHTML = YH.ACTS.filter(a => YH.CAN[R.who].includes(a.id) && !/snack|snowman|cool|owner|knock|sun|bat/.test(a.id))
      .map(a => `<button data-act="${a.i}">${a.name}</button>`)
      .join('');
  }
  const ui = {
    speak(t, o) {
      const b = $('#say');
      b.hidden = false;
      b.dataset.who = o.who || 'seorin';
      b.querySelector('b').textContent = NAME[o.who] || '서린';
      b.querySelector('p').textContent = t;
      sayT = o.sec;
    },
    intent(i, who) {
      const b = bub(who),
        n = who === 'nabi';
      if (!i) {
        b.hidden = true;
        return;
      }
      b.hidden = false;
      b.classList.remove('doing');
      b.dataset.p = i.p;
      b.querySelector('b').textContent = i.demo ? '이렇게 하는 거구나' : YH.THINK[YH.ACTS[i.a].id] + (i.sure < 0.35 && !n ? '…?' : '');
      b.querySelector('span').textContent = how(who, i.demo ? 0 : i.p);
    },
    credit(hit, y, hint, R) {
      const box = $('#credit'),
        d = document.createElement('div'),
        h = (hit || [])
          .slice()
          .sort((a, b) => b.w - a.w)
          .slice(0, 2),
        w = R ? R.who : 'seorin';
      d.className = y > 0 ? 'good' : '';
      const ear = w === 'nabi' ? (R.s.keen > 0.62 ? ', 귀담아들었어요' : R.s.keen < 0.3 ? ', 흘려들었어요' : '') : '';
      d.textContent = h.length
        ? (y > 0 ? '칭찬' : '꾸중') +
          '이 ' +
          h.map(x => `‘${YH.ACTS[x.a].name}, ${how(w, x.p)}’`).join('와 ') +
          (hint ? ' 생각에 붙었어요' : '에 붙었어요') +
          ear
        : '방금 한 일이 없어서 붙을 데가 없어요';
      box.append(d);
      while (box.children.length > 2) box.firstChild.remove();
      setTimeout(() => d.remove(), 2800);
    },
    pick(who) {
      for (const b of $$('#who button')) b.setAttribute('aria-pressed', b.dataset.who === who);
      for (const w of ['seorin', 'nabi']) bub(w).classList.toggle('dim', !!G.cat && w !== who);
      demoList();
    },
    album(a) {
      toast(`앨범에 ‘${a[1]}’ 사진이 붙었어요`);
      if (S) S.play('album');
      shotAt = { k: a[0], t: 0.55 };
    },
    day(n) {
      $('#memo-day').textContent = n + '일째';
      $('#who').hidden = !G.cat;
      document.body.classList.toggle('solo', !!G.solo);
      $('#solo').hidden = !G.solo;
      $('#ff').setAttribute('aria-pressed', 'false');
      G.speed = +q.get('speed') || set.speed;
      ui.pick(G.sel);
      ui.left(G.left);
      ui.clock(0);
      mode('day');
    },
    clock(f) {
      $('#sun i').style.width = Math.round(f * 100) + '%';
      $('#sun').setAttribute('aria-valuenow', Math.round(f * 100));
      if (G.slot === 1) tip('after');
      if (G.slot === 1 && G.wish) tip('wish');
      if (G.slot === 4) tip('show');
      if (G.slot === 6) tip('pat');
    },
    left(l) {
      $('#n-show').textContent = l.show + '번 남음';
      $('#n-snack').textContent = l.snack + '개 남음';
      $('[data-t="show"]').classList.toggle('out', !l.show);
      $('[data-t="snack"]').classList.toggle('out', !l.snack);
    },
    eat() {},
    toast,
    tip,
    night
  };
  function toast(t) {
    const b = $('#toast');
    b.textContent = t;
    b.classList.add('on');
    clearTimeout(toast.h);
    toast.h = setTimeout(() => b.classList.remove('on'), 2300);
  }
  function tip(k) {
    if (!TIPS[k] || seenTips[k] || (!/cat|wish/.test(k) && G && G.h.day > 2)) return;
    seenTips[k] = 1; // 하루가 저장될 때 함께 남깁니다. 도중에 닫으면 다시 알려 줘야 하니까요
    tipQ.push(k);
    nextTip();
  }
  function shutTip() {
    $('#tip').hidden = true;
    tipNow = null;
    nextTip();
  }
  function freshTips() {
    seenTips = {};
    set.tips = {};
    keepSet();
  }
  function nextTip() {
    if (tipNow || !tipQ.length) return;
    tipNow = tipQ.shift();
    const b = $('#tip');
    b.hidden = false;
    b.querySelector('p').textContent = TIPS[tipNow];
  }
  function mode(m) {
    document.body.dataset.mode = m;
    $('#title').hidden = m !== 'title' && m !== 'load';
    $('#hud').hidden = $('#teach').hidden = m !== 'day';
    $('#night').hidden = m !== 'night';
    $('#studio').hidden = m !== 'photo';
    if (room) room.show();
    if (m !== 'day') {
      $('#solo').hidden = true;
      $('#think2').hidden = $('#think').hidden = $('#say').hidden = $('#tip').hidden = $('#demo').hidden = true;
    }
  }

  // 쪽지: 오늘 부엌이 굴러가려면 필요한 일
  let goalKey = '';
  function goals() {
    const h = G.h,
      c = h.count,
      a = [
        ['따뜻한 국', Math.min(2, c.served) + ' / 2', c.served >= 2],
        ['그릇 닦기', Math.min(3, c.washed) + ' / 3', c.washed >= 3],
        ['화분에 물', c.watered ? '줬어요' : '아직', !!c.watered],
        [
          '바닥',
          h.shards() ? '조각이 있어요' : h.iceSum() > 0.8 ? '얼었어요' : h.wetSum() > 0.6 ? '젖었어요' : '말끔해요',
          h.wetSum() <= 0.6 && h.iceSum() <= 0.8 && !h.shards()
        ]
      ];
    if (G.cat) a.push(['선반 먼지', h.dust > 0.4 ? '쌓였어요' : '말끔해요', h.dust <= 0.4]);
    if (G.wish) a.push([G.wish.text, G.wish.now(G), !G.wish.bad && G.wish.ok(G), 'wish' + (G.wish.bad && G.wish.bad(G) ? ' no' : '')]);
    const k = JSON.stringify(a);
    if (k === goalKey) return;
    goalKey = k;
    $('#goals').innerHTML = a.map(x => `<li class="${(x[3] || '') + (x[2] ? ' ok' : '')}"><span>${x[0]}</span><span>${x[1]}</span></li>`).join('');
  }

  // ---- 하루 끝 ----
  const pen = s => esc(s).replace(/[‘’]/g, "'"), // 손글씨 글꼴에서는 둥근 따옴표가 너무 벌어집니다
    page = d =>
      `<h2>${d.d}일째</h2>${d.L.map(x => `<p>${pen(x)}</p>`).join('')}${d.learnt.length ? '<p>오늘 알게 된 것.</p>' : ''}${d.learnt.map(x => `<p class="${x.up ? 'up' : 'down'}">${pen(x.text)}</p>`).join('')}${d.cat ? `<div class="cat"><p>나비의 메모</p>${d.cat.map(x => `<p>${pen(x)}</p>`).join('')}</div>` : ''}`;
  function night(T) {
    const D = G.diaries[G.diaries.length - 1];
    $('#night-day').textContent = '';
    $('#night-day').hidden = true;
    $('#night-lines').innerHTML = page(D);
    $('#night-learnt').innerHTML = '';
    const n = T.acts.length,
      h = G.hist[G.hist.length - 1];
    $('#night-score').innerHTML =
      `<em>${T.score}점</em>서린이 도운 일 ${T.useful}번, 사고 ${T.bad}번${T.cat ? `<br>나비가 도운 일 ${T.cat.useful}번, 사고 ${T.cat.bad}번` : ''}`;
    $('#night-chart').innerHTML = (T.wish ? wishCard(T.wish) : '') + (T.report ? report(T.report) : '') + chart(G.hist);
    $('#read').hidden = !T.letter;
    $('#next').textContent = T.letter ? '하숙 연장하기' : `${T.day + 1}일째 아침`;
    mode('night');
    $('#night').scrollTop = 0;
    if (S) S.play('night');
    if (h && n) document.title = `${T.day}일째, 초보 요괴 하숙집`;
  }
  function wishCard(w) {
    const dots = `도장 ${w.stamps}개`,
      next = YH.DECOR.find(d => d[0] > w.stamps);
    return `<div class="card${w.ok ? ' won' : ''}"><h3>${w.ok ? '오늘의 목표를 이뤘어요' : '오늘의 목표는 다음 기회에'}</h3><p>${esc(w.text)}. ${w.ok ? '내일은 간식이 하나 더 있어요.' : ''}</p><p>${w.gift ? esc(w.gift[3]) + '.' : next ? `${dots}. ${next[0]}개가 되면 부엌에 ${josa(next[2], '이', '가')} 걸려요.` : dots + '를 모았어요.'}</p></div>`;
  }
  function report(R) {
    const p = v => Math.round(v * 100) + '%';
    return `<div class="card"><h3>이레 통지표</h3><p>${R.word}.</p><p>도움 된 일은 첫날 ${p(R.first.u)}에서 오늘 ${p(R.last.u)}. 힘껏 하고 싶은 마음은 ${R.power.map(w => `${w[0]} ${p(w[1])}에서 ${p(w[2])}`).join(', ')}.</p><p>그동안 ${R.taught}번 말해 주셨어요.</p></div>`;
  }
  // 날마다 도움 된 일의 비율. 가로는 날짜
  function chart(H) {
    const a = H.slice(-12),
      w = 300,
      h = 96,
      n = a.length;
    if (n < 2) return '<p>내일부터는 어제와 견준 그림이 여기 그려져요.</p>';
    const x = i => 8 + (i * (w - 40)) / Math.max(1, n - 1),
      y = v => h - 8 - v * (h - 24),
      ln = k => a.map((d, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d[k]).toFixed(1)).join(' '),
      e = a[n - 1];
    return `<svg viewBox="0 0 ${w} ${h + 18}" role="img" aria-label="도움 된 일의 비율이 ${Math.round(a[0].u * 100)}%에서 ${Math.round(e.u * 100)}%로"><path d="M8 ${h - 8}H${w - 30}" stroke="rgba(255,255,255,.4)"/><path d="${ln('u')}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${a.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.u)}" r="${i === n - 1 ? 5 : 3}" fill="#f07a45"><title>${d.d}일째 ${Math.round(d.u * 100)}%</title></circle>`).join('')}<text x="${x(n - 1) + 9}" y="${y(e.u) + 5}" fill="#fff" font-size="14">${Math.round(e.u * 100)}%</text><text x="8" y="${h + 12}" fill="#fff" font-size="13">도움 된 일의 비율, ${a[0].d}일째부터 ${e.d}일째</text></svg>`;
  }

  // ---- 펼쳐 보는 종이 ----
  const SHEETS = {
    diary() {
      const d = G.diaries || [];
      if (!d.length)
        return [
          '일기장',
          '<p class="note">아직 빈 일기장이에요. 하루가 끝나면 서린이 직접 씁니다. 문장 틀은 미리 써 둔 것이고, 숫자와 배운 내용은 그날의 실제 기록에서 옵니다.</p>'
        ];
      const at = SHEETS.at == null ? d.length - 1 : Math.min(SHEETS.at, d.length - 1);
      return [
        '일기장',
        `<div class="pages">${(G.letters || []).length ? '<button data-sheet="letter">편지</button>' : ''}${d.map((x, i) => `<button data-page="${i}" aria-pressed="${i === at}">${x.d}일째</button>`).join('')}</div><article class="paper">${page(d[at])}</article>`
      ];
    },
    letter() {
      const L = G.letters[G.letters.length - 1];
      return [
        '서린의 편지',
        `<article class="paper letter">${L.L.map(x => `<p>${esc(x)}</p>`).join('')}<p class="sign">${esc(L.sign)}</p>${L.ps ? `<div class="cat"><p>${esc(L.ps)}</p></div>` : ''}</article><div class="row" style="margin-top:16px"><button class="big" data-keep>편지를 사진으로 저장</button></div>`
      ];
    },
    mind() {
      const R = SHEETS.whose === 'nabi' && G.cat ? G.cat : G,
        nb = R !== G,
        HW = p => how(R.who, p),
        can = i => YH.CAN[R.who].includes(YH.ACTS[i].id),
        M = R.mind,
        ctx = YH.context(G.h, R.s),
        c = M.chances(ctx, 400, can),
        pct = v => Math.round(v * 100) + '%';
      const top = YH.ACTS.filter(a => can(a.i))
          .map(a => [a.name, c.act[a.i]])
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5),
        pw = [...c.pow];
      const now = ctx.map((v, i) => (v && i ? YH.CTX[i][0] : 0)).filter(Boolean),
        B = R.belief(),
        rows = B.map((r, i) => {
          if (!i) return '';
          const s = r
              .filter(x => x.a !== YH.ACT.snack.i || 1)
              .slice()
              .sort((x, y) => y.mu + M.nature(y.a, y.p, []) - (x.mu + M.nature(x.a, x.p, []))),
            b = s[0],
            w = s.slice().sort((x, y) => x.mu - y.mu)[0];
          const k = b.sure > 0.5 ? '여러 번 겪어 봤어요' : b.sure > 0.25 ? '몇 번 겪어 봤어요' : '거의 짐작이에요';
          return `<div>${YH.CTX[i][0]}</div><div>${YH.ACTS[b.a].name}, ${HW(b.p)} <small>${k}</small>${w.mu < -0.25 ? `<small>혼날 것 같은 일: ${YH.ACTS[w.a].name}</small>` : ''}</div>`;
        }).join('');
      const PN = { food: '음식', fire: '불', water: '물', dish: '그릇', living: '화분', ...(nb ? { shelf: '선반' } : {}) },
        pow = Object.keys(PN)
          .filter(k => !nb || !/food|fire/.test(k))
          .map(k => {
            return [PN[k], R.power(k)];
          });
      const log = M.book
        .slice(-9)
        .reverse()
        .map(
          b =>
            `<li class="${b.y > 0 ? 'g' : ''}"><b>${b.shown ? '시범' : b.seen ? '구경' : b.own ? '헛수고' : b.y > 0 ? '칭찬' : '꾸중'}</b><span>${YH.ACTS[b.a].name}, ${HW(b.p)}${b.seen ? ' (어깨너머로 봄)' : b.own ? ' (혼자 깨달음)' : b.hint ? ' (하려던 생각)' : b.w < 0.95 ? ` (몫 ${pct(b.w)})` : ''}</span><span>${b.before.toFixed(2)} → ${b.after.toFixed(2)}</span></li>`
        )
        .join('');
      return [
        '머릿속',
        `${G.cat ? `<div class="pages">${['seorin', 'nabi'].map(w => `<button data-whose="${w}" aria-pressed="${w === R.who}">${NAME[w]}</button>`).join('')}</div>` : ''}<h3>지금 하고 싶은 일</h3><p class="note">${now.length ? '지금은 ' + now.join(', ') + '예요. ' : ''}같은 순간을 400번 상상해서 센 값이에요.</p><div class="bars">${top.map(t => `<span>${t[0]}</span><i style="--v:${pct(t[1])}"></i><span>${pct(t[1])}</span>`).join('')}</div><h3>${nb ? '우당탕 하고 싶은 마음' : '힘껏 얼리고 싶은 마음'}</h3><p class="note">무엇을 만지느냐에 따라 따로 배워요.${nb ? '' : ' 처음에는 전부 힘껏 하고 싶어 합니다.'}</p><div class="bars">${pow.map(t => `<span>${t[0]}</span><i style="--v:${pct(t[1])};--c:#7bb8ea"></i><span>${pct(t[1])}</span>`).join('')}</div><h3>이럴 때 먼저 떠오르는 일</h3><div class="when">${rows}</div><h3>최근에 배운 것</h3>${log ? `<p class="note">오른쪽 숫자는 ‘이러면 칭찬받겠지’ 하는 마음이 바뀐 크기예요. 1이면 꼭 칭찬, −1이면 꼭 꾸중.</p><ul class="log">${log}</ul>` : '<p class="note">아직 아무것도 배우지 않았어요.</p>'}`
      ];
    },
    album() {
      const A = G.album,
        n = YH.ALBUM.filter(a => A[a[0]]).length;
      return [
        '사고 앨범',
        `<p class="note">${YH.ALBUM.length}장 가운데 ${n}장을 모았어요. 사고는 정해진 장면이 아니라 온도, 물, 얼음이 겹쳐서 일어납니다.</p><div class="pics">${YH.ALBUM.map(a => (A[a[0]] ? `<figure><div class="img"${pics[a[0]] ? ` style="background-image:url(${pics[a[0]]})"` : ''}></div><figcaption><b>${a[1]}</b>${a[2]}<br>${A[a[0]].day}일째</figcaption></figure>` : '<figure><div class="img">?</div><figcaption><b>아직 비어 있어요</b></figcaption></figure>')).join('')}</div>`
      ];
    },
    set() {
      return [
        '설정',
        `<h3>옷장</h3><p class="note">하루 중에 고르면 다음 날 아침에 갈아입어요.</p><div class="pick">${CK.SEORIN_STYLES.map(s => `<button data-style="${s[0]}" aria-pressed="${set.style === s[0]}"${canWear(s) ? '' : ' disabled'}>${s[1]}</button>`).join('')}</div><p class="note">흐린 옷은 서린과 더 가까워지면 입을 수 있어요. 첫 화면과 밤에 ‘곁에 있기’를 눌러 보세요.</p><h3>빠르기</h3><div class="pick">${[
          [1, '보통'],
          [1.6, '빠르게'],
          [2.5, '아주 빠르게']
        ]
          .map(s => `<button data-speed="${s[0]}" aria-pressed="${set.speed === s[0]}">${s[1]}</button>`)
          .join(
            ''
          )}</div><h3>소리</h3><label>크기 <input type="range" id="vol" min="0" max="1" step=".05" value="${set.vol}"></label><div class="pick" style="margin-top:8px"><button data-music aria-pressed="${set.music}">오르골 배경음</button></div><h3>저장</h3><p class="note">하루가 끝날 때마다 이 브라우저에만 저장돼요. 다른 기기나 서버로는 가지 않습니다.</p><button class="danger" data-reset>서린의 기억을 지우고 처음부터</button>`
      ];
    }
  };
  let openName = null;
  function open(n) {
    openName = n;
    const [t, b] = SHEETS[n]();
    $('#sheet h2').textContent = t;
    $('#sheet-body').innerHTML = b;
    $('#sheet-body').scrollTop = 0;
    const d = $('#sheet');
    if (!d.open) d.showModal ? d.showModal() : d.setAttribute('open', '');
    if (G) G.hold = true;
  }
  function shut() {
    const d = $('#sheet');
    if (d.close) d.close();
    else d.removeAttribute('open');
    if (G) G.hold = false;
    openName = null;
  }

  // ---- 가르치기 ----
  function teach(k) {
    if (!playing || G.mode !== 'day' || $('#sheet').open) return;
    // 안내를 읽다가 바로 버튼을 누르면 안내를 덮고 그대로 이어 갑니다
    if (tipNow) {
      shutTip();
      if (k !== 'show' && !G.picked.intent && !G.picked.mind.recent.length) return;
    }
    if (S) S.wake();
    const b = $(`#teach [data-t="${k}"]`);
    if (b) {
      b.classList.remove('hit');
      void b.offsetWidth;
      b.classList.add('hit');
    }
    if (k === 'show') {
      if (G.left.show <= 0) return toast('오늘 시범은 다 보여 줬어요');
      const d = $('#demo');
      d.hidden = !d.hidden;
      if (!d.hidden) d.querySelector('button').focus();
      return;
    }
    $('#demo').hidden = true;
    const heard = G.picked.teach(k);
    if (heard && k === 'pat') room.touched(G.sel, 'pat');
    if (heard && k === 'praise' && G.sel === 'seorin' && G.s.shy > 0.6) tip('shy');
  }
  // 옷마다 필요한 사이가 있습니다
  const canWear = s => bond.rank('seorin') >= (s[2] || 0);
  const headPx = X => {
    const h = (X || G.A).head();
    h.y += 0.1;
    const v = h.clone().project(cam);
    return {
      x: ((v.x + 1) / 2) * W(),
      y: ((1 - v.y) / 2) * H(),
      r: (H() * 0.13) / (Math.tan((cam.fov * Math.PI) / 360) * Math.max(0.5, h.distanceTo(cam.position))),
      z: v.z
    };
  };
  const hitAt = e => {
    let best = null;
    for (const R of G.cat ? [G, G.cat] : [G]) {
      const p = headPx(R.A),
        dx = e.clientX - p.x,
        dy = e.clientY - p.y;
      if (p.z >= 1) continue;
      const head = Math.hypot(dx, dy) < Math.max(34, p.r),
        body = !head && Math.abs(dx) < p.r * 1.6 && dy > 0 && dy < p.r * 11;
      if ((head || body) && (!best || (head && !best.head))) best = { R, head, side: dx > 0 ? 1 : -1 };
    }
    return best;
  };

  function newGame(save) {
    if (G)
      for (const A of [G.A, ...G.guests]) {
        G.scene.remove(A.P.group);
        A.shadow.removeFromParent();
      }
    if (!CK.SEORIN_STYLES.some(s => s[0] === set.style && canWear(s))) set.style = 'wave';
    CK.SEORIN = CK.seorin(set.style);
    CK.NABI = CK.nabi(bond.data.who.nabi.fit);
    G = new YH.Game({
      K,
      cam,
      ui,
      save: s => {
        set.tips = seenTips;
        keepSet();
        if (!store.set(KEY, s)) toast('이 브라우저에는 저장할 수 없어요. 창을 닫으면 사라져요');
      },
      rnd: q.has('seed') ? CK.rand(+q.get('seed')) : Math.random
    });
    G.speed = +q.get('speed') || set.speed;
    G.sound = S;
    G.snap = true;
    if (save)
      try {
        G.unpack(save);
      } catch (e) {
        // 읽을 수 없는 저장은 옆에 치워 두고 새로 시작합니다
        console.warn(e);
        store.set(KEY + '-old', save);
        return newGame(null);
      }
    G.A.m.pose = 'clasp';
    G.A.m.mood = 'happy';
    YH.game = G;
    const d = +q.get('day');
    if (d > 0) {
      G.h.day = d;
      if (d > YH.CAT_DAY && !G.cat) G.addCat();
    }
    return G;
  }
  // 옷을 갈아입으면 몸을 새로 세웁니다
  function swap(R, spec) {
    const old = R.A,
      A = new YH.Actor(G, spec, R === G && G.mode !== 'photo' ? YH.SPOT.owner : old);
    A.m.pose = old.m.pose;
    A.m.mood = old.m.mood;
    G.scene.remove(old.P.group);
    old.shadow.removeFromParent();
    R.A = A;
    if (G.mode === 'photo') {
      studio.was.find(w => w.A === old).A = A;
      studio.lay();
    }
  }
  function dress() {
    CK.SEORIN = CK.seorin(set.style);
    swap(G, CK.SEORIN);
    G.worn = set.style;
  }
  // 곁에 있기: 사진관의 가까운 자리를 빌려 씁니다
  function makeRoom() {
    const actor = who => (who === 'nabi' ? G.cat && G.cat.A : G.A),
      shelf = {};
    room = new CK.BondRoom({
      bond,
      label: '곁에 있기',
      actor,
      head: who => (renderer ? headPx(actor(who)) : Object.assign({ r: 60 }, stillHead(who === 'nabi' ? G.cat : G))),
      free: () => !!G && !$('#sheet').open && (room && room.opened ? G.mode === 'photo' : /^(title|night)$/.test(document.body.dataset.mode)),
      tell: toast,
      sound: () => S.play('click'),
      enter: who => {
        S.wake();
        shelf.set = studio.set;
        shelf.back = G.mode;
        studio.set = { who, turn: who, night: G.mode === 'night', fx: 'none', name: true, seorin: ['clasp', 'happy'], nabi: ['behind', 'smug'] };
        studio.open(G.mode);
        // 작은 화면에서는 아래 절반을 대화 상자가 쓰므로 조금 물러서서 머리끝까지 담습니다
        if (W() <= 820) Object.assign(G.photo, { d: 2.5, y: 1.34 });
        else G.photo.d = 1.9;
        mode('bond');
      },
      leave: () => {
        studio.close();
        studio.set = shelf.set;
      },
      look: who => {
        studio.set.who = who;
        studio.lay();
        G.snap = true;
      },
      fits: who => (who === 'nabi' ? CK.NABI_STYLES : CK.SEORIN_STYLES).map(s => [s[0], s[1], s[2] || 0]),
      fitNow: who => (who === 'nabi' ? CK.NABI.style : set.style),
      dress: (who, id) => {
        if (who === 'nabi') {
          CK.NABI = CK.nabi(id);
          return swap(G.cat, CK.NABI);
        }
        set.style = id;
        keepSet();
        dress();
      }
    });
  }

  function size() {
    const w = W(),
      h = H();
    if (renderer) {
      ratio = Math.min(q.has('dpr') ? +q.get('dpr') : 2, devicePixelRatio || 1) * (slow ? 0.7 : 1);
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      CK.light.res.value.set(w * ratio, h * ratio);
      CK.light.px.value = Math.max(1, h / 620) * ratio * 1.05;
      K.pm.uniforms.h.value = h * ratio * 1.9;
    }
  }
  function snap(k) {
    // 사고 사진 한 장
    if (!renderer) return;
    try {
      const c = document.createElement('canvas'),
        w = (c.width = 320),
        h = (c.height = 200),
        s = renderer.domElement,
        a = Math.max(w / s.width, h / s.height);
      c.getContext('2d').drawImage(s, (w - s.width * a) / 2, (h - s.height * a) * 0.42, s.width * a, s.height * a);
      pics[k] = c.toDataURL('image/jpeg', 0.72);
      store.set(PIC, pics);
    } catch (e) {
      /* 사진 없이 */
    }
  }
  // 휴대폰에서는 왼쪽 위 쪽지가 얼굴을 가리지 않게 그림을 그만큼 아래로 내립니다
  let drop = 0;
  function clearFace(dt) {
    if (G.mode !== 'day' || W() > 820 || H() < W()) {
      if (drop && G.mode !== 'photo') cam.clearViewOffset();
      drop = 0;
      return;
    }
    const m = $('#memo'),
      p = headPx(G.picked.A),
      want = CK.clamp(m.offsetTop + m.offsetHeight + p.r * 0.95 - (p.y - drop), 0, H() * 0.17);
    drop += (want - drop) * (1 - Math.exp(-dt * 4));
    cam.setViewOffset(W(), H(), 0, -drop, W(), H());
  }
  // 3D가 없을 때 쓰는 사진(1200 x 675)에서 두 사람의 정수리 자리. 좁은 화면에서는 고른 사람 쪽으로 사진을 밉니다
  const STILL = { w: 1200, h: 675, seorin: [588, 158], nabi: [847, 156] };
  function stillHead(R) {
    const k = Math.max(W() / STILL.w, H() / STILL.h),
      sx = Math.min(0, Math.max(W() - STILL.w * k, W() / 2 - STILL[G.sel][0] * k)),
      left = STILL.w * k > W() * 1.25 ? sx : (W() - STILL.w * k) / 2;
    return { x: left + STILL[R.who][0] * k, y: STILL[R.who][1] * k + stillY(k), left };
  }
  function stillY(k) {
    const y = (H() - STILL.h * k) * 0.2,
      m = $('#memo');
    return G.mode === 'day' && W() <= 820 && H() > W() ? Math.max(y, m.offsetTop + m.offsetHeight + 8 - STILL.nabi[1] * k) : y;
  }
  function stillFit() {
    const b = $('#still');
    b.classList.toggle('alone', !!G && G.mode === 'day' && !G.cat);
    b.style.backgroundPosition = G ? `${Math.round(stillHead(G).left)}px ${Math.round(stillY(Math.max(W() / STILL.w, H() / STILL.h)))}px` : '';
  }
  function place() {
    for (const R of G.cat ? [G, G.cat] : [G]) {
      const b = bub(R.who);
      if (b.hidden) continue;
      if (R.now && !b.classList.contains('doing')) {
        b.classList.add('doing');
        b.querySelector('b').textContent = JOB[R.now.id];
        b.querySelector('span').textContent = how(R.who, R.now.p);
      }
      const w = b.offsetWidth || 160,
        h = b.offsetHeight || 56;
      let x, y;
      if (renderer) {
        const p = headPx(R.A);
        if (p.z >= 1) {
          x = -999;
          y = 0;
        } else {
          x = p.x + 6;
          y = p.y - p.r - h - 26;
        }
      } else {
        const p = stillHead(R);
        x = p.x - 24;
        y = p.y - h - 24;
      }
      const small = W() <= 820,
        memo = $('#memo'),
        top = small ? memo.offsetHeight + 34 : 14,
        side = memo.offsetLeft + memo.offsetWidth + 12;
      if (x > -900) {
        // 좁은 화면에서 쪽지에 밀려 얼굴을 덮게 되면 쪽지 옆, 메뉴 아래 빈자리로
        if (small && y < top && W() - w - 10 >= side) {
          x = CK.clamp(x, side, W() - w - 10);
          y = Math.max(y, $('#menu').offsetHeight + 20);
        } else y = Math.max(y, top);
        x = CK.clamp(x, 10, W() - w - 10);
        y = Math.min(y, H() * 0.6);
      }
      if (R !== G) {
        const a = place.a;
        if (a && Math.abs(x - a[0]) < Math.max(w, a[2]) && Math.abs(y - a[1]) < h + 8) y = a[1] + h + 14;
      } else place.a = b.hidden ? null : [x, y, w];
      b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
    if ($('#think').hidden) place.a = null;
  }

  // 편지를 그림 한 장으로: 위에는 지금 부엌, 아래에는 글
  function keepLetter() {
    const L = G.letters[G.letters.length - 1],
      w = 1080,
      pad = 90,
      c = document.createElement('canvas'),
      g = c.getContext('2d'),
      pen = "42px 'Gaegu', sans-serif",
      out = [];
    g.font = pen;
    for (const t of [...L.L, L.sign, L.ps].filter(Boolean)) {
      let line = '';
      for (const x of t.split(' ')) {
        if (line && g.measureText(line + ' ' + x).width > w - pad * 2) {
          out.push(line);
          line = x;
        } else line = line ? line + ' ' + x : x;
      }
      out.push(line, '');
    }
    const top = 560,
      gap = 54;
    c.width = w;
    c.height = Math.round(top + 176 + out.reduce((n, t) => n + (t ? gap : gap * 0.45), 0) + 30);
    g.fillStyle = '#fffdf6';
    g.fillRect(0, 0, c.width, c.height);
    if (renderer) {
      framing(true);
      renderer.render(scene, cam);
      const s = renderer.domElement,
        a = Math.max(w / s.width, top / s.height);
      g.save();
      g.beginPath();
      g.rect(0, 0, w, top);
      g.clip();
      g.drawImage(s, (w - s.width * a) / 2, (top - s.height * a) * 0.3, s.width * a, s.height * a);
      g.restore();
    } else {
      g.fillStyle = '#b9cfee';
      g.fillRect(0, 0, w, top);
    }
    g.fillStyle = '#c2501f';
    g.font = "64px 'Do Hyeon', sans-serif";
    g.fillText(L.title, pad, top + 96);
    g.fillStyle = '#22305e';
    g.font = pen;
    let y = top + 176;
    for (const t of out) {
      g.fillText(t, pad, y);
      y += t ? gap : gap * 0.45;
    }
    c.toBlob(b => {
      if (!b) return toast('그림을 만들지 못했어요');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'yokai-house-letter.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('편지를 저장했어요');
    }, 'image/png');
  }
  // 사진관에서는 조작판에 가리지 않게 그림을 옆이나 위로 밉니다. 찍는 순간에는 가운데로
  function framing(clean) {
    if (clean || G.mode !== 'photo') return cam.clearViewOffset();
    const w = W(),
      h = H(),
      small = w <= 820;
    cam.setViewOffset(w, h, small ? 0 : 170, small ? h * 0.2 : 0, w, h);
  }
  function openStudio() {
    if (!renderer && !q.has('look')) return toast('사진관은 3D 그림이 켜지는 브라우저에서 열려요');
    if (G.mode !== 'night' && G.mode !== 'title') return;
    const back = G.mode;
    studio.open(back);
    mode('photo');
  }

  // 삼각형이 많은 외곽선(주로 머리카락)을 끕니다. 새로 온 사람에게도 걸리게 이따금 다시 부릅니다
  let liteT = 0;
  function lite() {
    scene.traverse(o => {
      if (o.userData.line && o.geometry.index && o.geometry.index.count > 18000) o.visible = false;
    });
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016);
    last = ms;
    if (document.hidden) return;
    if (!playing && G.mode !== 'photo') G.mode = 'title';
    G.hold = !!$('#sheet').open || !!tipNow;
    const photo = G.mode === 'photo';
    if (photo) {
      studio.tick(dt);
      if (studio.want) G.snap = true;
      framing(studio.want);
    }
    G.update(dt, W() / H());
    clearFace(dt);
    room.tick(dt);
    if (G.mode === 'day') {
      goals();
      place();
      if (!G.hold && (sayT -= dt * G.speed) <= 0) $('#say').hidden = true;
    }
    const dark = photo ? studio.set.night : G.mode === 'night';
    if (S) S.tick(dark);
    K.night = CK.mix(K.night || 0, dark ? 1 : 0, 1 - Math.exp(-dt * 2));
    const n = K.night;
    K.sunPatch.material.opacity = 1 - n;
    const d = G.mode === 'day' ? G.slot / YH.SLOTS : 0.2,
      e = Math.max(0, d - 0.7) * 1.6;
    CK.light.amb.value.setRGB(1 - 0.3 * n - 0.02 * e, 1 - 0.26 * n - 0.1 * e, 1 - 0.06 * n - 0.2 * e);
    if (!renderer) stillFit();
    if (renderer) {
      renderer.render(scene, cam);
      if (photo && studio.want) studio.shoot();
      if (shotAt && (shotAt.t -= dt) < 0) {
        snap(shotAt.k);
        shotAt = null;
      } // 느린 기기에서는 그림을 조금 작게
      // 1단계는 해상도, 그래도 느리면 2단계로 잔 외곽선을 뺍니다
      if (++frames > 40 && slow < 2 && !q.has('dpr')) {
        frame.avg = (frame.avg || 16) * 0.97 + dt * 1000 * 0.03;
        if (frames > 160 && frame.avg > 27) {
          slow++;
          frames = 0;
          frame.avg = 16;
          size();
        }
      }
      if (slow > 1 && ++liteT % 60 === 1) lite();
    }
  }

  async function boot() {
    mode('load');
    await new Promise(r => setTimeout(r, 30));
    await CK.load();
    if (document.fonts && document.fonts.ready) document.fonts.ready.catch(() => 0);
    const cv = $('#view');
    try {
      if (q.has('nogl')) throw 0;
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, stencil: true, powerPreference: 'high-performance' });
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    } catch (e) {
      renderer = null;
      cv.hidden = true;
      $('#still').hidden = false;
      toast('이 브라우저는 3D 그림을 못 켜서 사진과 글로 보여 드려요');
    }
    scene = new THREE.Scene();
    scene.background = CK.c3('#f3e3cd');
    cam = new THREE.PerspectiveCamera(30, W() / H(), 0.05, 50);
    K = new YH.Kitchen(scene);
    S = new YH.Sound(set);
    studio = new YH.Studio({
      el: $('#studio'),
      game: () => G,
      K,
      canvas: () => renderer.domElement,
      toast,
      leave: m => {
        framing(true);
        mode(m);
      }
    });
    const save = store.get(KEY);
    newGame(save);
    G.worn = set.style;
    makeRoom();
    size();
    const ok = save && G.hist.length,
      go = $('#go');
    go.disabled = false;
    go.textContent = ok ? `${G.h.day + 1}일째 아침으로` : '하숙생 맞이하기';
    $('#fresh').hidden = !ok;
    mode('title');
    requestAnimationFrame(frame);
    if (q.has('auto')) auto(q.get('auto'));
  }
  function start(fresh) {
    S.wake();
    if (fresh) {
      store.del(KEY);
      store.del(PIC);
      bond.wipe();
      for (const k in pics) delete pics[k];
      freshTips();
      newGame(null);
      G.worn = set.style;
    }
    playing = true;
    if (G.hist.length && !fresh) G.nextDay();
    else G.startDay();
  }
  function morning() {
    if (G.worn !== set.style) dress();
    G.speed = +q.get('speed') || set.speed;
    G.nextDay();
  }

  // 시험용 주인: ?auto=good 이면 알아서 가르칩니다 (tests와 사진 찍기에서 씀)
  function auto(kind) {
    start(true);
    let seen = null,
      seenC = null;
    setInterval(() => {
      if (tipNow) $('#tip button').click();
      if (G.mode === 'night') return kind !== 'stop' && $('#next').click();
      const L = G.h.last,
        C = G.h.lastCat,
        say = (r, w) => {
          G.pick(w);
          if (r.good > 0.5 && r.good > r.bad) teach('praise');
          else if (r.bad > 0.4) teach('scold');
        };
      if (L && L !== seen && !G.now) {
        seen = L;
        say(L, 'seorin');
      } else if (G.cat && C && C !== seenC && !G.cat.now) {
        seenC = C;
        say(C, 'nabi');
      }
    }, 400);
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) {
      if (e.target.id === 'view' && playing && G.mode === 'day') {
        if (!$('#demo').hidden) $('#demo').hidden = true;
        else {
          const t = hitAt(e);
          if (t && t.R.who !== G.sel) G.pick(t.R.who);
          else if (t && t.head) teach('pat');
          else if (t && G.picked.poke(t.side)) room.touched(G.sel, 'poke');
        }
      } else if (e.target.id === 'view' && room && room.opened && !moved) {
        const t = hitAt(e);
        if (t && t.R.A === (room.who === 'nabi' ? G.cat : G).A) room.pet(t.head ? 'pat' : 'poke');
      } else if (e.target.id === 'sheet') shut();
      return;
    }
    const d = t.dataset;
    if (d.t) teach(d.t);
    else if (d.sheet) {
      SHEETS.at = null;
      open(d.sheet);
    } else if (t.id === 'close') shut();
    else if (t.id === 'go') start(false);
    else if (t.id === 'fresh') {
      if (confirm('지금까지의 서린을 지우고 처음부터 시작할까요?')) start(true);
    } else if (t.id === 'next') morning();
    else if (t.id === 'ff') {
      const on = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', on);
      G.speed = on ? 4 : set.speed;
    } else if (d.keep != null) keepLetter();
    else if (d.photo != null) openStudio();
    else if (t.id === 'night-mind') open('mind');
    else if (d.whose) {
      SHEETS.whose = d.whose;
      open('mind');
    } else if (d.who) G.pick(d.who);
    else if (d.page) {
      SHEETS.at = +d.page;
      open('diary');
    } else if (d.act != null) {
      $('#demo').hidden = true;
      if (G.picked.demoAct(+d.act))
        toast(`${G.picked.now ? '지금 하는 일이 끝나면 ' : ''}${josa(YH.ACTS[+d.act].name, '을', '를')} ${how(G.sel, 0)} 하는 법을 보여 줄게요`);
    } else if (d.style) {
      set.style = d.style;
      keepSet();
      if (G.mode !== 'day') {
        dress();
      }
      open('set');
    } else if (d.speed) {
      set.speed = +d.speed;
      G.speed = set.speed;
      keepSet();
      open('set');
    } else if (d.music != null) {
      set.music = !set.music;
      S.setMusic(set.music);
      keepSet();
      open('set');
    } else if (d.reset != null) {
      if (confirm('서린의 기억, 일기, 앨범을 모두 지울까요? 되돌릴 수 없어요.')) {
        store.del(KEY);
        store.del(PIC);
        bond.wipe();
        freshTips();
        location.reload();
      }
    } else if (t.closest('#tip')) {
      shutTip();
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'vol') {
      set.vol = +e.target.value;
      S.setVol(set.vol);
      keepSet();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (
      e.key === 'Tab' &&
      G &&
      G.cat &&
      G.mode === 'day' &&
      !$('#sheet').open &&
      (document.activeElement === document.body || !document.activeElement)
    ) {
      e.preventDefault();
      return G.pick(G.sel === 'nabi' ? 'seorin' : 'nabi');
    }
    const k = { 1: 'praise', 2: 'scold', 3: 'show', 4: 'snack' }[e.key];
    if (k) teach(k);
    else if (tipNow && /^(Enter| |Escape)$/.test(e.key) && !$('#sheet').open && (e.key === 'Escape' || document.activeElement === document.body)) {
      e.preventDefault();
      shutTip();
    } else if (e.key === 'Escape') {
      $('#demo').hidden = true;
      if (openName) {
        e.preventDefault();
        shut();
      }
    }
  });
  $('#sheet').addEventListener('close', () => {
    if (G) G.hold = false;
    openName = null;
  });
  $('#view').addEventListener('pointermove', e => {
    $('#view').style.cursor = playing && G && G.mode === 'day' && hitAt(e) ? 'pointer' : '';
  });
  // 사진관: 끌면 돌고, 바퀴나 두 손가락으로 다가갑니다
  const fingers = new Map();
  let gap = 0,
    from = null,
    moved = 0; // 끌었다 놓은 것은 누른 것으로 치지 않습니다
  $('#view').addEventListener('pointerdown', e => {
    moved = 0;
    from = [e.clientX, e.clientY];
    if (G && G.mode === 'photo') fingers.set(e.pointerId, [e.clientX, e.clientY]);
    gap = 0;
  });
  addEventListener('pointermove', e => {
    const p = fingers.get(e.pointerId);
    if (!p || !G || G.mode !== 'photo') return;
    if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6) moved = 1;
    if (fingers.size === 1) studio.drag(e.clientX - p[0], e.clientY - p[1]);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap) studio.zoom(gap / d);
      gap = d;
    }
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => (fingers.delete(e.pointerId), (gap = 0)));
  $('#view').addEventListener(
    'wheel',
    e => {
      if (!G || G.mode !== 'photo') return;
      e.preventDefault();
      studio.zoom(Math.exp(e.deltaY * 0.001));
    },
    { passive: false }
  );
  addEventListener('resize', size);
  demoList();
  YH.app = {
    open,
    shut,
    teach,
    start,
    set,
    bond,
    get room() {
      return room;
    },
    get game() {
      return G;
    }
  };
  boot().catch(e => {
    console.error(e);
    const g = $('#go');
    g.textContent = '문이 안 열려요. 새로 고침해 주세요';
  });
})(self);
