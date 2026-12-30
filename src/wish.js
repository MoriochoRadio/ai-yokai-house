// 오늘의 목표와 부엌 꾸미기. 목표는 날마다 하나, 이루면 도장을 받고 다음 날 간식이 하나 늘어납니다.
(function (root) {
  'use strict';
  const YH = (root.YH = root.YH || {});
  const n = (g, k) => g.today.ev[k] || 0,
    c = g => g.h.count,
    strong = g => g.today.acts.filter(a => a[1] === 2).length,
    words = g => g.today.fb + (g.cat ? g.cat.today.fb : 0);
  // text 쪽지에 적을 말, now 지금까지의 모습, ok 하루가 끝났을 때 이뤘나, bad 이미 틀렸나, day 며칠째부터
  YH.WISHES = [
    { id: 'soup', day: 4, text: '따뜻한 국 세 그릇', now: g => c(g).served + ' / 3', ok: g => c(g).served >= 3 },
    {
      id: 'whole',
      text: '아무것도 안 깨기',
      now: g => (c(g).broken ? c(g).broken + '개 깨짐' : '지키는 중'),
      ok: g => !c(g).broken,
      bad: g => !!c(g).broken
    },
    { id: 'gentle', text: '힘껏은 네 번까지', now: g => strong(g) + '번', ok: g => strong(g) <= 4, bad: g => strong(g) > 4 },
    { id: 'wash', text: '그릇 네 개 닦기', now: g => c(g).washed + ' / 4', ok: g => c(g).washed >= 4 },
    {
      id: 'calm',
      text: '국 안 넘치게',
      now: g => (n(g, 'boilOver') ? '넘쳤어요' : '지키는 중'),
      ok: g => !n(g, 'boilOver'),
      bad: g => n(g, 'boilOver') > 0
    },
    { id: 'words', day: 5, text: '말은 여덟 번만', now: g => words(g) + ' / 8', ok: g => words(g) <= 8, bad: g => words(g) > 8 },
    {
      id: 'pops',
      day: 3,
      text: '아이스크림 지키기',
      now: g => (n(g, 'sneaked') ? '당했어요' : '지키는 중'),
      ok: g => !n(g, 'sneaked'),
      bad: g => n(g, 'sneaked') > 0
    },
    {
      id: 'snowman',
      day: 5,
      text: '김서방 다 키우기',
      now: g => Math.min(100, Math.round((g.today.snow || 0) * 100)) + '%',
      ok: g => (g.today.snow || 0) >= 1
    },
    {
      id: 'floor',
      text: '바닥 안 얼리기',
      now: g => (n(g, 'iceFloor') ? '얼었어요' : '지키는 중'),
      ok: g => !n(g, 'iceFloor'),
      bad: g => n(g, 'iceFloor') > 0
    },
    {
      id: 'both',
      day: 4,
      text: '둘 다 세 번 돕기',
      now: g => g.today.useful + ', ' + (g.cat ? g.cat.today.useful : 0),
      ok: g => g.today.useful >= 3 && !!g.cat && g.cat.today.useful >= 3
    },
    {
      id: 'slip',
      day: 4,
      text: '나비 안 미끄러지게',
      now: g => (n(g, 'catSlip') ? '미끄러짐' : '지키는 중'),
      ok: g => !n(g, 'catSlip'),
      bad: g => n(g, 'catSlip') > 0
    },
    {
      id: 'jars',
      day: 4,
      text: '선반 병 지키기',
      now: g => (n(g, 'catKnock') ? '떨어졌어요' : '지키는 중'),
      ok: g => !n(g, 'catKnock'),
      bad: g => n(g, 'catKnock') > 0
    }
  ];
  // 도장이 모이면 부엌에 걸리는 것. [필요한 도장, 이름표, 이름, 알림]
  YH.DECOR = [
    [1, 'mobile', '눈꽃 모빌', '창가에 눈꽃 모빌을 걸었어요'],
    [3, 'cushion', '생선 방석', '햇볕 드는 자리에 생선 방석을 깔았어요'],
    [5, 'lights', '꼬마전구', '선반에 꼬마전구를 둘렀어요'],
    [8, 'frame', '서린의 그림', '서린이 그린 하숙집 그림을 벽에 걸었어요']
  ];
  // 오늘의 목표 고르기: 요즘 나온 것은 빼고
  YH.wishFor = (day, rnd, recent) => {
    if (day % YH.SOLO === 0 || day === 1) return null; // 첫날은 익히는 날, 이레째는 지켜보는 날
    const L = YH.WISHES.filter(w => day >= (w.day || 1) && !recent.includes(w.id));
    return L[Math.floor(rnd() * L.length)];
  };
})(typeof self !== 'undefined' ? self : globalThis);
