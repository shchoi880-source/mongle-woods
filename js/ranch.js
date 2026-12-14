// 묶음 4: 목장 — 닭·소·양·돼지·조랑말. 쓰다듬으면 몇 분 뒤 생산물(거두면 또 쓰다듬기). 여물통 먹이 = 두 배. 조랑말은 탈 수 있다
// 시간(2026-11 개편): hrs = 마을 시간(= 실제 분). 아기는 마을 하루(24분)면 어른
// 원칙: 벌 없음 — 돌보지 않아도 아프거나 떠나지 않고, 그날 생산물만 없다
(function (G) {
  'use strict';
  const u = G.u, TILE = G.C.TILE, D = G.data;
  const KINDS = {
    chicken: { name: '닭', baby: '병아리', price: 800, prod: 'egg', hrs: 2, col: ['#ffffff', '#ff6b5a'] },
    cow: { name: '소', baby: '송아지', price: 3000, prod: 'milk', hrs: 3, col: ['#ffffff', '#4a3f3a'] },
    sheep: { name: '양', baby: '아기 양', price: 2000, prod: 'wool', hrs: 5, col: ['#fbf8f2', '#5a4a4a'] },
    pig: { name: '돼지', baby: '아기 돼지', price: 2500, prod: 'truffle', hrs: 4, col: ['#ffb8c6', '#e8889c'] },
    rabbit: { name: '토끼', baby: '아기 토끼', price: 1500, prod: 'fur', hrs: 3, col: ['#fbf4ea', '#f4a9b8'] },
    // 조랑말은 상점에서 팔지 않는다 — 누구나 한 마리, 집 옆에 풀어 둠 (오너: 목장이면 뭘 생산하는 놈을 넣어야지)
    pony: { name: '조랑말', baby: '아기 조랑말', price: 5000, prod: null, hrs: 1, col: ['#c98e5a', '#7a4f2e'], free: true },
  };
  const NAMES = { chicken: ['꼬꼬', '삐약', '노른', '깃털'], cow: ['얼룩', '우유', '음매', '구름'], sheep: ['보들', '복슬', '털뭉', '솜솜'], pig: ['꿀꿀', '분홍', '토실토실', '코코'], pony: ['바람', '달리', '갈기', '방울말', '초롱', '밤톨', '구름', '별똥'], rabbit: ['보송', '깡총', '솜이', '당근'] };
  D.add('items', [
    { id: 'egg', name: '달걀', cat: 'ranch', val: 120, stack: 10 },
    { id: 'gold_egg', name: '황금 달걀', cat: 'ranch', val: 1500, stack: 10 },
    { id: 'milk', name: '우유', cat: 'ranch', val: 220, stack: 10 },
    { id: 'wool', name: '양털', cat: 'ranch', val: 480, stack: 10 },
    { id: 'truffle', name: '송로버섯', cat: 'ranch', val: 900, stack: 10 },
    { id: 'fur', name: '보들 토끼털', cat: 'ranch', val: 320, stack: 10 },
    { id: 'dish:pancake', name: '팬케이크', cat: 'dish', val: 1600, stack: 10 },
    { id: 'dish:omelet', name: '시금치 오믈렛', cat: 'dish', val: 1100, stack: 10 },
    { id: 'dish:truffle_soup', name: '송로버섯 수프', cat: 'dish', val: 2400, stack: 10 },
  ]);
  G.TRENDS.push({ id: 'ranch', name: '목장 생산물', test: (it) => it.cat === 'ranch' });
  if (G.craft) G.craft.RECIPES.push(
    { id: 'cook_pancake', out: 'dish:pancake', need: [['egg', 1], ['milk', 1], ['crop:wheat', 1]], name: '팬케이크', cook: true },
    { id: 'cook_omelet', out: 'dish:omelet', need: [['egg', 2], ['crop:spinach', 1]], name: '시금치 오믈렛', cook: true },
    { id: 'cook_truffle_soup', out: 'dish:truffle_soup', need: [['truffle', 1], ['milk', 1]], name: '송로버섯 수프', cook: true },
  );

  // ---------- 상태 ----------
  // pen: {x,y,w,h} 타일 / animals: [{id, kind, name, x, y, born, love, pet, fed, ready, gold}]
  const st = { pen: null, animals: [], trough: -1, seq: 0, lastTick: -1, collected: 0, riding: null };
  const RC = G.ranch = { st, KINDS };
  const PEN_W = 6, PEN_H = 4;
  // 오너: 목장도 돈 주고 키우자 — 울타리 넓히기 4단계, 단계마다 +3마리
  RC.EXT_MAX = 4;
  RC.penAnimals = () => st.animals.filter((a) => !KINDS[a.kind].free);
  RC.capacity = () => 4 + (G.nest ? G.nest.st.stage : 0) * 2 + (st.ext || 0) * 3;
  RC.expandPrice = () => [8000, 20000, 45000, 90000][st.ext || 0] || 0;
  RC.canExpand = () => !!st.pen && (st.ext || 0) < RC.EXT_MAX;
  RC.adult = (a) => G.time.day() - a.born >= 1;
  RC.TROUGH_MIN = 720;
  // 쓰다듬을 수 있나: 생산물을 기다리는 중이 아니고, 거둘 것도 없을 때
  RC.canPet = (a) => !(KINDS[a.kind] && KINDS[a.kind].free) && !a.ready && !(a.petAt > 0);
  RC.minsLeft = (a) => a.petAt > 0 ? Math.max(1, Math.ceil((a.petAt + KINDS[a.kind].hrs * 60 - G.time.pmin()) / G.time.SPEED)) : 0;
  RC.troughFull = () => (st.troughUntil || 0) > G.time.pmin();

  // 울타리 자리: 집 근처 6×4 풀밭(나무·텃밭·길 피함)
  // 울타리 안 칸: 풀밭이고, 건물·가구·텃밭이 없어야 한다. 나무·꽃·바위는 치우고 쓴다(밭과 같은 방식). 길은 막지 않는다
  const NATURAL = new Set(['tree', 'pine', 'fruit', 'flower', 'rock']);
  function penFree(x, y) {
    const W = G.world, t = W.tile(x, y), o = W.objAtTile(x, y);
    if (t !== G.TERR.GRASS || (o && !NATURAL.has(o.kind)) || (G.yard && G.yard.at(x, y))) return false;
    if (G.farm && (G.farm.st.plots.some((p) => p.tx === x && p.ty === y) || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => G.farm.inField(x + a, y + b)))) return false;
    return true;
  }
  // 오너: 집 몇 칸 아래 좌우로 — 밭 반대쪽, 집 문 아래 2칸 띄운 자리
  function penAnchor(w, h) {
    const door = G.world.map.plots.tent.door, s = -(G.farm && G.farm.homeSide ? G.farm.homeSide() : 1);
    return { x: door.x + s * (2.5 + w / 2), y: door.y + 3 + h / 2 };
  }
  function movePen(spot, w, h) {
    const p = st.pen, ox = p ? (spot[0] - p.x) * TILE : 0, oy = p ? (spot[1] - p.y) * TILE : 0;
    st.pen = { x: spot[0], y: spot[1], w, h };
    for (const a of st.animals) {
      if (a.id === st.riding) continue; a.x += ox; a.y += oy; a.tx = 0; a.ty = 0;
      // 그래도 울타리 밖이면 안으로 (지도가 통째로 바뀐 예전 저장)
      if (a.x < (spot[0] + 0.5) * TILE || a.x > (spot[0] + w - 0.5) * TILE || a.y < (spot[1] + 0.8) * TILE || a.y > (spot[1] + h - 0.3) * TILE) { a.x = (spot[0] + 1 + Math.random() * (w - 2)) * TILE; a.y = (spot[1] + 1 + Math.random() * (h - 2)) * TILE; }
    }
    G.world.clearNatural(spot[0] - 1, spot[1] - 1, w + 2, h + 2); G.save.mark('pen');
  }
  RC.LAYOUT = 2; RC._findPen = (w, h) => findPen(w, h, false); RC._anchor = (w, h) => penAnchor(w, h);
  RC.ensurePen = () => {
    if (!G.world.map) return !!st.pen;
    if (st.pen && st.lay === RC.LAYOUT) { G.world.clearNatural(st.pen.x - 1, st.pen.y - 1, st.pen.w + 2, st.pen.h + 2); return true; }
    // 새로 세우거나, 예전 배치(집 옆 아무 데나)였던 목장을 새 자리로 옮긴다
    const w = st.pen ? st.pen.w : PEN_W, h = st.pen ? st.pen.h : PEN_H;
    const spot = findPen(w, h, false) || (st.pen ? null : findPen(PEN_W, PEN_H, false));
    if (spot) movePen(spot, w, h);
    st.lay = RC.LAYOUT;
    return !!st.pen;
  };
  // 울타리를 한 단계 넓힌다: 오른쪽 2칸 → 아래 1칸 → 왼쪽 2칸 → 위 1칸 순서로 자리가 되는 쪽
  RC.expand = () => {
    if (!RC.canExpand()) return { ok: false, why: '목장을 더는 넓힐 수 없어요.' };
    const W = G.world, p = st.pen, door = G.world.map.plots.tent.door;
    const tries = [[0, 0, 2, 0], [0, 0, 0, 1], [-2, 0, 2, 0], [0, -1, 0, 1], [0, 0, 1, 1], [-1, -1, 1, 1], [0, 0, 1, 0], [-1, 0, 1, 0]];
    const okArea = (x0, y0, w, h) => {
      if (x0 < 2 || y0 < W.HIGH_ROWS + 2 || x0 + w > W.map.w - 2 || y0 + h > W.map.h - 2) return false;
      if (door.x >= x0 - 1 && door.x <= x0 + w && door.y >= y0 - 1 && door.y <= y0 + h) return false;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) continue; if (!penFree(x, y)) return false; }
      return true;
    };
    for (const [dx, dy, dw, dh] of tries) {
      const n = { x: p.x + dx, y: p.y + dy, w: p.w + dw, h: p.h + dh };
      if (okArea(n.x, n.y, n.w, n.h)) { st.pen = n; st.ext = (st.ext || 0) + 1; G.world.clearNatural(n.x - 1, n.y - 1, n.w + 2, n.h + 2); G.save.mark('pen'); return { ok: true, cap: RC.capacity() }; }
    }
    // 옆에 자리가 없으면 마을에서 더 큰 빈 땅을 찾아 목장을 통째로 옮긴다 (동물도 함께) — 오너: 넓힐 땅이 없다는 말만 나왔다
    const grow = [[2, 1], [2, 0], [0, 1], [1, 1], [1, 0]];
    for (const [dw, dh] of grow) {
      const nw = p.w + dw, nh = p.h + dh, spot = findPen(nw, nh, true);
      if (!spot) continue;
      movePen(spot, nw, nh);
      st.ext = (st.ext || 0) + 1; G.save.mark('pen');
      return { ok: true, cap: RC.capacity(), moved: true };
    }
    // 그래도 없으면 울타리는 그대로 두고 자리 수만 늘린다
    st.ext = (st.ext || 0) + 1; G.save.mark('pen');
    return { ok: true, cap: RC.capacity(), crowded: true };
  };
  // w×h 울타리를 세울 집 근처 빈 땅 (이웃 집 문 앞·텃밭·나무 피함). 지금 목장 자리는 비어 있는 걸로 본다
  function findPen(w, h, selfOk) {
    const W = G.world, m = W.map, door = m.plots.tent.door, p = st.pen;
    const inPen = (x, y) => selfOk && p && x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h;
    const ok = (x0, y0) => {
      if (door.x >= x0 - 2 && door.x <= x0 + w + 1 && door.y >= y0 - 2 && door.y <= y0 + h + 1) return false;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (!inPen(x, y) && !penFree(x, y)) return false;
      for (let y = y0 - 1; y <= y0 + h; y++) for (const x of [x0 - 1, x0 + w]) if (!W.walkableTile(x, y) && W.tile(x, y) !== G.TERR.GRASS && !inPen(x, y)) return false;
      return true;
    };
    const an = penAnchor(w, h);
    let best = null, bd = 1e9;
    for (let y0 = W.HIGH_ROWS + 2; y0 < m.h - h - 2; y0++) for (let x0 = 2; x0 < m.w - w - 2; x0++) {
      const d = (x0 + w / 2 - an.x) ** 2 + (y0 + h / 2 - an.y) ** 2 * 1.5;
      if (d < bd && ok(x0, y0)) { bd = d; best = [x0, y0]; }
    }
    return best;
  }
  RC.buy = (kind) => {
    const k = KINDS[kind];
    if (k.free) return { ok: false, why: '조랑말은 집 둘레에 풀어 놓고 키워요.' };
    if (RC.penAnimals().length >= RC.capacity()) return { ok: false, why: `목장이 꽉 찼어요. (${RC.capacity()}마리 · 땅굴상점에서 목장을 넓히거나 집을 넓히면 늘어나요)` };
    if (!RC.ensurePen()) return { ok: false, why: '집 근처에 울타리를 세울 자리가 없어요.' };
    if (!G.wallet.spend(k.price, 'animal')) return { ok: false, why: '몽이 조금 모자라요.' };
    const first = !st.animals.length;
    const used = st.animals.map((a) => a.name), pool = NAMES[kind].filter((n) => !used.includes(n));
    const p = st.pen;
    st.animals.push({ id: ++st.seq, kind, name: pool[0] || NAMES[kind][0] + st.seq, x: (p.x + 1 + Math.random() * (p.w - 2)) * TILE, y: (p.y + 1 + Math.random() * (p.h - 2)) * TILE, born: G.time.day(), love: 0, pet: -1, petAt: 0, fed: -1, ready: false, gold: false, tx: 0, ty: 0, wait: 0 });
    G.save.mark('animal'); G.emit('ranch:buy', { kind });
    return { ok: true, first };
  };

  // 매 마을 분: 쓰다듬고 시간이 지난 동물은 생산물 준비 (아기·조랑말은 다시 쓰다듬을 수 있게만)
  RC.tick = () => {
    const now = G.time.pmin(); let changed = false;
    for (const a of st.animals) {
      if (!(a.petAt > 0) || a.ready) continue;
      const k = KINDS[a.kind];
      if (now < a.petAt + k.hrs * 60) continue;
      if (k.prod && RC.adult(a)) {
        a.ready = true; a.double = (st.troughUntil || 0) > a.petAt;
        a.gold = a.kind === 'chicken' && a.love >= 5 && u.hashf(G.rng.seed, now, a.id) < 0.06;
      }
      a.petAt = 0; changed = true;
    }
    if (changed) G.save.mark('ranch');
  };

  // ---------- 상호작용 ----------
  RC.near = (x, y, r) => { let best = null, bd = r; for (const a of st.animals) { if (a.id === st.riding) continue; const d = u.dist(a.x, a.y, x, y); if (d < bd) { bd = d; best = a; } } return best; };
  RC.troughPos = () => st.pen ? { x: (st.pen.x + st.pen.w - 0.5) * TILE, y: (st.pen.y + 0.6) * TILE } : null;
  RC.target = (fx, fy, px, py) => {
    const tp = RC.troughPos();
    if (tp && u.dist(tp.x, tp.y, fx, fy) < 26) return { kind: 'ranch', act: 'trough', icon: '🌾', label: '먹이 주기', name: '여물통' };
    const a = RC.near(fx, fy, 26) || RC.near(px, py, 22);
    if (!a) return null;
    const k = KINDS[a.kind], nm = `${a.name} (${RC.adult(a) ? k.name : k.baby})`;
    if (k.free) return { kind: 'ranch', act: 'ride', ref: a, icon: '🐴', label: '타기', name: a.name };
    if (a.ready) return { kind: 'ranch', act: 'collect', ref: a, icon: '🧺', label: '거두기', name: nm };
    if (RC.canPet(a)) return { kind: 'ranch', act: 'pet', ref: a, icon: '🤲', label: '쓰다듬기', name: nm };
    if (a.kind === 'pony' && RC.adult(a)) return { kind: 'ranch', act: 'ride', ref: a, icon: '🐴', label: '타기', name: nm };
    return { kind: 'ranch', act: 'look', ref: a, icon: '💗', label: '보기', name: nm };
  };
  RC.act = async (tg) => {
    const a = tg.ref, pl = G.player;
    if (tg.act === 'trough') {
      const food = G.inv.slots.findIndex((s) => s.id.startsWith('crop:'));
      if (food < 0) { await G.ui.say([{ who: 'sys', text: '여물통이 비어 있어요. 텃밭 작물을 하나 넣으면 12분 동안 먹이가 돼요. (그동안 쓰다듬은 동물은 생산물이 2개!)' }]); return; }
      if (RC.troughFull()) { await G.ui.say([{ who: 'sys', text: `먹이가 아직 넉넉해요. (약 ${Math.ceil((st.troughUntil - G.time.pmin()) / G.time.SPEED)}분 남음)` }]); return; }
      const nm = G.items.name(G.inv.slots[food].id); G.inv.removeAt(food, 1);
      st.troughUntil = G.time.pmin() + RC.TROUGH_MIN;
      G.audio.sfx('drop'); G.ui.toast(`여물통에 ${nm}${G.josa(nm, '을/를').slice(-1)} 넣었어요. 동물들이 좋아해요!`, { icon: '🌾' });
      G.save.mark('ranch'); return;
    }
    if (tg.act === 'pet') {
      a.petAt = G.time.pmin(); a.love = Math.min(10, a.love + 1); a.hop = 0.35;
      pl.squash = 0.12; G.audio.sfx(a.kind === 'chicken' ? 'kongal' : 'pop');
      G.game.sparkle(a.x, a.y - 20, 6, '#ff9fbf');
      const say = { chicken: '꼬꼬댁!', cow: '음머~', sheep: '메에~', pig: '꿀꿀!', pony: '히힝!' }[a.kind];
      G.ui.toast(`${a.name}: ${say} (애정 ${'♥'.repeat(Math.ceil(a.love / 2))})`, { icon: '💗', ms: 1600 });
      G.emit('ranch:pet', { kind: a.kind });
      G.events.tip('pet', '쓰다듬으면 몇 분 뒤 머리 위에 생산물이 떠요. 거두고 또 쓰다듬어요! 여물통에 작물을 넣으면 2개씩.');
      G.save.mark('ranch'); return;
    }
    if (tg.act === 'collect') {
      const k = KINDS[a.kind], id = a.gold ? 'gold_egg' : k.prod, n = a.double ? 2 : 1;
      if (!G.inv.canFit(id)) { G.audio.sfx('error'); G.ui.toast('가방이 꽉 찼어요!', { icon: '🎒' }); return; }
      if (G.game.gain(id, n, null, { msg: `${a.name}에게서 ${G.items.get(id).name}${n > 1 ? ' 2개' : ''}${a.gold ? '?!' : '를 얻었다!'}`, src: 'ranch' })) {
        a.ready = false; a.gold = false; a.double = false; st.collected += n; G.emit('ranch:collect', { id, n }); G.save.mark('ranch');
      }
      return;
    }
    if (tg.act === 'ride') { RC.mount(a); return; }
    const k = KINDS[a.kind], wait = a.petAt > 0 ? (k.prod && RC.adult(a) ? ` 약 ${RC.minsLeft(a)}분 뒤면 ${G.items.get(k.prod).name}${G.josa(G.items.get(k.prod).name, '이/가').slice(-1)} 나와요.` : ` 약 ${RC.minsLeft(a)}분 뒤에 또 쓰다듬을 수 있어요.`) : '';
    if (k.free) { G.ui.toast(`${a.name}가 기분 좋아 보여요. (애정 ${'♥'.repeat(Math.ceil(a.love / 2)) || '–'})`, { icon: '🐴' }); return; }
    const r = await G.ui.choose({ who: 'sys', text: `${a.name}가 기분 좋아 보여요.${wait} (애정 ${'♥'.repeat(Math.ceil(a.love / 2)) || '–'})` }, ['좋아요', '👋 다른 목장으로 보내기']);
    if (r === 1) await RC.askRelease(a);
  };
  // 조랑말 타기: 이동 1.6배. 행동 버튼(대상 없음)이나 집 안에 들어가면 내린다
  RC.mount = (a) => { st.riding = a.id; G.audio.sfx('chime'); G.ui.toast(`${a.name}에 탔어요! 빨라졌어요. 내릴 땐 빈 곳에서 행동 버튼.`, { icon: '🐴', ms: 2600 }); G.save.mark('ride'); };
  RC.dismount = () => { if (!st.riding) return false; const a = st.animals.find((x) => x.id === st.riding); st.riding = null; if (a) { a.x = G.player.x + 20; a.y = G.player.y; a.outside = true; } G.audio.sfx('pop'); G.save.mark('ride'); return true; };
  RC.speedMul = () => (st.riding ? 1.6 : 1);
  RC.ridingAnimal = () => st.riding && st.animals.find((x) => x.id === st.riding);

  // 오너: 목장을 종류별로 나눠서 예쁘게 — 있는 동물 종류마다 칸(마릿수만큼 넓게)
  const ORDER = ['chicken', 'rabbit', 'sheep', 'cow', 'pig'];
  let secKey = '', secs = [];
  RC.sections = () => {
    const p = st.pen; if (!p) return [];
    const cnt = {}; for (const a of st.animals) cnt[a.kind] = (cnt[a.kind] || 0) + 1;
    const kinds = ORDER.filter((k) => cnt[k]), key = p.x + ',' + p.y + ',' + p.w + ':' + kinds.map((k) => k + cnt[k]).join(',');
    if (key === secKey) return secs;
    secKey = key; secs = [];
    if (kinds.length <= 1) { secs = [{ kind: kinds[0] || null, x0: p.x, x1: p.x + p.w }]; return secs; }
    const minW = Math.min(1.6, p.w / kinds.length), tot = kinds.reduce((t, k) => t + cnt[k] + 1, 0);
    let x = p.x;
    const ws = kinds.map((k) => Math.max(minW, p.w * (cnt[k] + 1) / tot)), sc = p.w / ws.reduce((a, b) => a + b, 0);
    kinds.forEach((k, i) => { const w = ws[i] * sc; secs.push({ kind: k, x0: x, x1: i === kinds.length - 1 ? p.x + p.w : x + w }); x += w; });
    return secs;
  };
  RC.sectionOf = (kind) => RC.sections().find((q) => q.kind === kind) || { x0: st.pen.x, x1: st.pen.x + st.pen.w };
  // 동물 보내기: 다른 마을 목장으로 입양 (산 값의 절반을 돌려받음)
  RC.releaseRefund = (a) => Math.floor(KINDS[a.kind].price / 2);
  RC.release = (id) => {
    const i = st.animals.findIndex((a) => a.id === id); if (i < 0) return { ok: false, why: '그 동물이 없어요.' };
    if (KINDS[st.animals[i].kind].free) return { ok: false, why: '조랑말은 우리 집 말이에요.' };
    const a = st.animals[i]; if (st.riding === id) return { ok: false, why: '타고 있는 동안엔 보낼 수 없어요. 먼저 내려요.' };
    st.animals.splice(i, 1); const got = RC.releaseRefund(a); G.wallet.add(got, 'animal'); G.save.mark('animal'); G.emit('ranch:release', { kind: a.kind });
    return { ok: true, got, name: a.name };
  };
  RC.askRelease = async (a) => {
    const k = KINDS[a.kind];
    const r = await G.ui.choose({ who: 'sys', text: `${a.name}(${RC.adult(a) ? k.name : k.baby})를 이웃 마을 목장으로 보낼까요? 거기서도 잘 지낼 거예요. (${G.fmt.money(RC.releaseRefund(a))}을 받아요)` }, ['그대로 둘래요', '👋 보내기']);
    if (r !== 1) return false;
    const res = RC.release(a.id);
    if (!res.ok) { G.ui.toast(res.why, { icon: '🐾' }); return false; }
    G.audio.sfx('coin'); G.ui.toast(`${res.name}가 새 목장으로 떠났어요. 고마웠어! (+${G.fmt.money(res.got)})`, { icon: '👋', ms: 3200 }); return true;
  };

  // 배회 (울타리 안, 내린 조랑말은 천천히 집으로)
  RC.update = (dt, t) => {
    const p = st.pen;
    for (const a of st.animals) {
      if (a.id === st.riding) { a.x = G.player.x; a.y = G.player.y; continue; }
      if (a.hop > 0) a.hop -= dt;
      if (a.wait > 0) { a.wait -= dt; a.moving = false; continue; }
      if (KINDS[a.kind].free) { roamFree(a, dt); continue; }
      if (!p) continue;
      const sec = RC.sectionOf(a.kind);
      if (a.outside) { a.tx = (sec.x0 + sec.x1) / 2 * TILE; a.ty = (p.y + p.h / 2) * TILE; }
      else if (!a.tx || u.dist(a.x, a.y, a.tx, a.ty) < 4) { const m = Math.min(0.55, (sec.x1 - sec.x0) / 2 - 0.05); a.tx = (sec.x0 + m + Math.random() * (sec.x1 - sec.x0 - m * 2)) * TILE; a.ty = (p.y + 0.9 + Math.random() * (p.h - 1.5)) * TILE; a.wait = 1 + Math.random() * 3; continue; }
      const dx = a.tx - a.x, dy = a.ty - a.y, len = Math.hypot(dx, dy) || 1, sp = (a.outside ? 50 : 22) * dt;
      a.x += dx / len * Math.min(sp, len); a.y += dy / len * Math.min(sp, len); a.face = dx < 0 ? -1 : 1; a.moving = true;
      if (a.outside && len < 20) a.outside = false;
    }
  };

  // 풀어 둔 조랑말: 집(목장) 옆 자리 둘레를 천천히 거닒. 멀리 있으면(내린 자리) 걸어서 돌아옴
  // 오너: 말을 왜 한곳에 모아 놔 / 여러 마리는 좋은데 8마리쯤, 적당히 — 집(목장) 둘레 풀밭에 서로 4칸 넘게 떨어진 자리 8곳
  RC.PONIES = 8;
  let homeKey = '', homes = [];
  RC.ponySpots = () => {
    const W = G.world, m = W.map; if (!m) return [];
    const p = st.pen, door = m.plots.tent.door, key = p ? p.x + ',' + p.y + ',' + p.w + ',' + p.h : 'd' + door.x + ',' + door.y;
    if (key === homeKey && homes.length) return homes;
    const inPen = (x, y) => p && x >= p.x - 2 && x <= p.x + p.w + 1 && y >= p.y - 2 && y <= p.y + p.h + 1;
    const nearDoor = (x, y) => Math.abs(x - door.x) <= 3 && y >= door.y - 4 && y <= door.y + 3;
    const open = (cx, cy) => { for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 2; x <= cx + 2; x++) if (!W.walkableTile(x, y) || W.tile(x, y) !== G.TERR.GRASS || inPen(x, y) || nearDoor(x, y) || (G.farm && G.farm.inField(x, y))) return false; return true; };
    const s = -(G.farm && G.farm.homeSide ? G.farm.homeSide() : 1);
    const an = p ? [p.x + (s > 0 ? p.w + 5 : -6), p.y + p.h / 2] : [door.x + s * 5, door.y + 3];
    const cand = [];
    for (let y = Math.round(an[1]) - 12; y <= an[1] + 12; y++) for (let x = Math.round(an[0]) - 16; x <= an[0] + 16; x++) if (open(x, y)) cand.push([x, y, (x - an[0]) ** 2 + (y - an[1]) ** 2 * 1.4]);
    cand.sort((a, b) => a[2] - b[2]);
    // 오너: 한곳에 8마리 다 풀지 말고 여기저기 한 마리씩 — 집 옆에 1마리(바로 타기), 나머지는 마을 곳곳 풀밭에 멀리 떨어뜨려 둔다
    const pick = [cand[0] || [door.x, door.y + 3]];
    const far = [];
    for (let y = Math.max(6, (W.HIGH_ROWS || 0) + 3); y < m.h - 6; y += 2) for (let x = 6; x < m.w - 6; x += 2) if (open(x, y)) far.push([x, y]);
    while (pick.length < RC.PONIES && far.length) {
      let best = null, bd = -1;
      for (const c of far) { let d = Infinity; for (const q of pick) d = Math.min(d, Math.hypot(q[0] - c[0], q[1] - c[1])); if (d > bd) { bd = d; best = c; } }
      if (bd < 14) break;
      pick.push(best);
    }
    homeKey = key; homes = pick.map(([x, y]) => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }));
    return homes;
  };
  // 오너: 돌아다니게 하자 — 저마다 자리 둘레를 거닐다가, 가끔 길이 트인 다른 자리로 천천히 걸어감 (건물·물·나무는 넘지 않게)
  const clearLine = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12); for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; if (!G.world.walkableTile(Math.floor(x / TILE), Math.floor(y / TILE)) || G.world.fenced(Math.floor(x / TILE), Math.floor(y / TILE))) return false; } return true; };
  RC.ponyHome = (a) => {
    const hs = RC.ponySpots(); if (!hs.length) return null;
    if (!a) return hs[0];
    if (a.hi === undefined || a.hi >= hs.length) a.hi = Math.max(0, st.animals.filter((x) => x.kind === 'pony').indexOf(a)) % hs.length;
    return hs[a.hi];
  };
  function roamFree(a, dt) {
    const h = RC.ponyHome(a); if (!h) return;
    const far = u.dist(a.x, a.y, h.x, h.y) > TILE * 3.5;
    if (far && !a.trip) { a.tx = h.x; a.ty = h.y; }
    else if (!a.tx || u.dist(a.x, a.y, a.tx, a.ty) < 4) {
      a.trip = false;
      const hs = RC.ponySpots(), taken = new Set(st.animals.filter((x) => x.kind === 'pony' && x !== a).map((x) => x.hi)), free = hs.filter((q, i) => !taken.has(i)), o = free[Math.floor(Math.random() * free.length)] || h;
      if (Math.random() < 0.3 && o !== h && u.dist(o.x, o.y, h.x, h.y) < TILE * 12 && clearLine(a.x, a.y, o.x, o.y)) { a.hi = hs.indexOf(o); a.tx = o.x; a.ty = o.y; a.trip = true; a.wait = 1 + Math.random() * 2; return; }
      const tx = h.x + (Math.random() * 2 - 1) * TILE * 2, ty = h.y + (Math.random() * 2 - 1) * TILE * 1.2;
      if (clearLine(a.x, a.y, tx, ty)) { a.tx = tx; a.ty = ty; }
      a.wait = 1.5 + Math.random() * 4; return;
    }
    const dx = a.tx - a.x, dy = a.ty - a.y, len = Math.hypot(dx, dy) || 1, sp = (far && !a.trip ? 55 : 20) * dt;
    a.x += dx / len * Math.min(sp, len); a.y += dy / len * Math.min(sp, len); a.face = dx < 0 ? -1 : 1; a.moving = true;
  }
  // 누구나 조랑말 8마리 (예전에 산 조랑말도 그대로 — 모두 다 큰 말로, 밖에 풀어 둠)
  RC.ensurePony = () => {
    const d = G.time.day();
    for (const a of st.animals) if (KINDS[a.kind].free) { if (d - a.born < 1) a.born = d - 1; a.outside = false; }
    const hs = RC.ponySpots(); if (!hs.length) return;
    // 예전처럼 집 옆에 몰려 있던 말은 저마다 자리로 바로 옮겨 둔다 (멀리 걸어가며 물·건물을 지나지 않게)
    st.animals.filter((a) => a.kind === 'pony').forEach((a, i) => { if (a.hi === undefined || a.hi >= hs.length) a.hi = i % hs.length; const h = hs[a.hi]; if (u.dist(a.x, a.y, h.x, h.y) > TILE * 6 && !(RC.ridingAnimal && RC.ridingAnimal() === a)) { a.x = h.x; a.y = h.y; a.tx = 0; a.trip = false; } });
    let n = st.animals.filter((a) => a.kind === 'pony').length;
    const used = st.animals.map((a) => a.name), pool = NAMES.pony.filter((x) => !used.includes(x));
    for (; n < RC.PONIES; n++) {
      const h = hs[n % hs.length];
      st.animals.push({ id: ++st.seq, kind: 'pony', name: pool.shift() || '조랑말' + (n + 1), x: h.x, y: h.y, born: d - 1, love: 0, pet: -1, petAt: 0, fed: -1, ready: false, gold: false, tx: 0, ty: 0, wait: 1 + Math.random() * 3 });
      G.save.mark('animal');
    }
  };

  // ---------- 그리기 ----------
  const GROUND = { chicken: '#f2dc8c', sheep: '#cfe8a4', cow: '#b4d98a', pig: '#e8c7a4', pony: '#c6dd96' };
  RC.drawPen = (ctx, rect, t) => {
    const p = st.pen; if (!p) return;
    const x0 = p.x * TILE, y0 = p.y * TILE, w = p.w * TILE, h = p.h * TILE;
    if (x0 > rect.x + rect.w + 40 || x0 + w < rect.x - 40 || y0 > rect.y + rect.h + 40 || y0 + h < rect.y - 40) return;
    const P = G.art.paint, wood = '#c98e5a', L = '#5b4636', secs = RC.sections();
    // 칸마다 바닥색과 소품 (닭: 짚더미·닭장, 양·소·조랑말: 건초 더미, 돼지: 진흙 웅덩이)
    for (const q of secs) {
      const sx = q.x0 * TILE, sw = (q.x1 - q.x0) * TILE;
      ctx.fillStyle = q.kind ? GROUND[q.kind] : 'rgba(160,190,90,0.25)'; ctx.globalAlpha = q.kind ? 0.55 : 1;
      P.rrect(ctx, sx + 4, y0 + 12, sw - 8, h - 16, 8, ctx.fillStyle); ctx.globalAlpha = 1;
      if (!q.kind) continue;
      const cx = sx + sw / 2, by = y0 + h - 14;
      if (q.kind === 'pig') { ctx.fillStyle = '#a8826a'; ctx.beginPath(); ctx.ellipse(cx, by - 4, Math.min(22, sw / 2 - 8), 7, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(cx - 6, by - 6, 5, 2, 0, 0, 6.3); ctx.fill(); }
      else if (q.kind === 'chicken') {
        const hx = sx + 10, hy = y0 + 18; // 작은 닭장
        P.rrect(ctx, hx, hy + 8, 22, 16, 3, '#e9a46a', L, 1.2);
        ctx.fillStyle = '#c0573f'; ctx.beginPath(); ctx.moveTo(hx - 3, hy + 9); ctx.lineTo(hx + 11, hy - 1); ctx.lineTo(hx + 25, hy + 9); ctx.closePath(); ctx.fill(); ctx.strokeStyle = L; ctx.lineWidth = 1.2; ctx.stroke();
        P.rrect(ctx, hx + 7, hy + 14, 8, 10, 3, '#5b4636');
        ctx.fillStyle = '#d9b44a'; for (let k = 0; k < 7; k++) { const rx = sx + 12 + ((k * 37) % Math.max(10, sw - 24)), ry = by - 2 - ((k * 13) % 14); ctx.fillRect(rx, ry, 6, 1.6); }
      } else {
        const hx = cx - 11, hy = by - 14; // 건초 더미
        P.rrect(ctx, hx, hy, 22, 14, 4, '#e8c45a', L, 1.2);
        ctx.strokeStyle = '#b8902e'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx + 7, hy + 2); ctx.lineTo(hx + 7, hy + 12); ctx.moveTo(hx + 15, hy + 2); ctx.lineTo(hx + 15, hy + 12); ctx.stroke();
      }
    }
    // 나무 울타리 (아래쪽 가운데는 문)
    ctx.strokeStyle = wood; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const gate = x0 + w / 2;
    ctx.beginPath(); ctx.moveTo(x0, y0 + 10); ctx.lineTo(x0 + w, y0 + 10); ctx.moveTo(x0, y0 + 10); ctx.lineTo(x0, y0 + h); ctx.moveTo(x0 + w, y0 + 10); ctx.lineTo(x0 + w, y0 + h);
    ctx.moveTo(x0, y0 + h); ctx.lineTo(gate - 20, y0 + h); ctx.moveTo(gate + 20, y0 + h); ctx.lineTo(x0 + w, y0 + h); ctx.stroke();
    // 칸 사이 낮은 울타리
    ctx.lineWidth = 2;
    for (const q of secs.slice(1)) { const xx = q.x0 * TILE; ctx.beginPath(); ctx.moveTo(xx, y0 + 10); ctx.lineTo(xx, y0 + h - 8); ctx.stroke(); for (let y = y0 + 34; y < y0 + h - 8; y += 28) P.rrect(ctx, xx - 2.5, y - 9, 5, 11, 2, wood, L, 1); }
    for (let x = x0; x <= x0 + w + 1; x += 32) for (const yy of [y0 + 10, y0 + h]) { if (yy === y0 + h && Math.abs(x - gate) < 20) continue; P.rrect(ctx, x - 3, yy - 12, 6, 14, 2, wood, L, 1); }
    for (let y = y0 + 42; y < y0 + h; y += 32) for (const xx of [x0, x0 + w]) P.rrect(ctx, xx - 3, y - 12, 6, 14, 2, wood, L, 1);
    // 칸마다 이름표 (동물 그림)
    for (const q of secs) {
      if (!q.kind || secs.length < 2) continue;
      const cx = (q.x0 + q.x1) / 2 * TILE;
      P.rrect(ctx, cx - 1.5, y0 - 2, 3, 12, 1, '#8a6040');
      P.rrect(ctx, cx - 12, y0 - 18, 24, 17, 4, '#f6e4c4', L, 1.2);
      ctx.save(); ctx.translate(cx - 8, y0 - 17.5); ctx.scale(0.5, 0.5); G.art.drawIcon(ctx, 'animal:' + q.kind); ctx.restore();
    }
    // 여물통
    const tp = RC.troughPos();
    P.rrect(ctx, tp.x - 14, tp.y - 6, 28, 12, 4, '#a7724a', L, 1.3);
    if (RC.troughFull()) P.rrect(ctx, tp.x - 11, tp.y - 6, 22, 5, 2, '#e8c45a');
  };
  RC.collect = (R, rect, t) => {
    for (const a of st.animals) {
      if (a.id === st.riding) continue;
      if (a.x < rect.x - 40 || a.x > rect.x + rect.w + 40 || a.y < rect.y - 40 || a.y > rect.y + rect.h + 60) continue;
      R.push({ sy: a.y, draw: (ctx) => RC.drawAnimal(ctx, a, t) });
    }
  };
  const PONY = typeof Image === 'undefined' ? {} : Object.assign(new Image(), { src: 'assets/scenery/items/pony-walk.webp' });
  // 보는 방향별 안장 높이(발에서, 1.85배 기준)
  // 오너: 조랑말 너무 큰 거 아냐 → 1.85 → 1.5배. 안장 높이·등자는 같은 비율로
  RC.BIG = 1.5; const SK = RC.BIG / 1.85;
  RC.SEAT = { side: 38 * SK, front: 49 * SK, back: 37 * SK };
  RC.drawAnimal = (ctx, a, t, riding) => {
    const P = G.art.paint, L = '#5b4636', k = KINDS[a.kind], c = k.col, young = !RC.adult(a), s = young ? 0.65 : 1;
    const bob = a.moving ? Math.abs(Math.sin(t * 9 + a.id)) * -1.5 : Math.sin(t * 2 + a.id) * 0.5;
    const hop = a.hop > 0 ? Math.sin((1 - a.hop / 0.35) * Math.PI) * 5 : 0;
    const big = riding ? a.big || 1 : a.kind === 'pony' && !young ? RC.BIG : 1; ctx.save(); ctx.translate(a.x, a.y); P.shadow(ctx, 0, 0, 22 * s * big, 0.2); ctx.translate(0, bob - hop); ctx.scale((a.face || 1) * s * big, s * big);
    const blink = Math.sin(t * 0.7 + a.id * 3) > 0.97 ? 0.2 : 1;
    // 다 큰 조랑말: 앞·옆·뒤 걷기 그림 (오너: 위아래로 가는 게 없네)
    if (a.kind === 'pony' && !young && PONY.complete && PONY.naturalWidth) {
      const view = riding ? a.view || 'side' : 'side', row = view === 'front' ? 0 : view === 'back' ? 2 : 1;
      const col = a.moving ? [0, 1, 0, 2][Math.floor(t * 7 + a.id) % 4] : 0, S = 144 * 0.29;
      if (view !== 'side') ctx.scale(a.face || 1, 1);
      ctx.drawImage(PONY, col * 144, row * 144, 144, 144, -S / 2, -S * 136 / 144, S, S);
      ctx.restore(); return;
    }
    const painted = G.itemArt?.ranch(ctx, a.kind, young);
    if (!painted && a.kind === 'chicken') {
      P.blob(ctx, 0, -9, 8, 7, c[0], L, 1.4); P.blob(ctx, 6, -16, 4.5, 4.5, c[0], L, 1.3); P.blob(ctx, 7, -21, 2.4, 2, c[1]); P.blob(ctx, 10.5, -15.5, 2, 1.2, '#ffb04a');
      P.blob(ctx, -7, -11, 3, 4, c[0], L, 1); P.blob(ctx, 7.5, -16.5, 0.9, 0.9 * blink, '#2d2430');
      ctx.strokeStyle = '#ffb04a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(-2, 1); ctx.moveTo(2, -2); ctx.lineTo(2, 1); ctx.stroke();
    } else if (!painted && a.kind === 'rabbit') {
      // 토끼 (GPT 그림 오기 전 임시): 앉은 몸·긴 귀·솜꼬리
      P.blob(ctx, -7, -7, 3.2, 3, '#ffffff', L, 1);
      P.blob(ctx, -1, -7, 7.5, 6.5, c[0], L, 1.4);
      P.blob(ctx, 4, -2, 3, 1.6, c[0], L, 1);
      const ear = a.moving ? Math.sin(t * 9 + a.id) * 0.15 : 0;
      for (const [ex, r] of [[2.5, -0.25 + ear], [6, 0.12 - ear]]) { ctx.save(); ctx.translate(ex, -16); ctx.rotate(r); P.blob(ctx, 0, -6, 2.3, 6, c[0], L, 1.1); P.blob(ctx, 0, -6, 1.1, 4.2, c[1]); ctx.restore(); }
      P.blob(ctx, 5, -13, 5.6, 5, c[0], L, 1.3);
      P.blob(ctx, 6.5, -13.5, 0.95, 1.2 * blink, '#2d2430'); P.blob(ctx, 10, -12, 1, 0.8, c[1]);
      ctx.globalAlpha = 0.5; P.blob(ctx, 5, -11, 1.5, 0.9, '#ff9fb4'); ctx.globalAlpha = 1;
    } else if (!painted) {
      // 네발 동물 공통: 몸통·다리·머리
      const big = a.kind === 'cow' || a.kind === 'pony';
      const bw = big ? 13 : 11, bh = big ? 8.5 : 8;
      for (const lx of [-bw + 4, -bw + 8, bw - 8, bw - 4]) P.rrect(ctx, lx - 1.6, -6, 3.2, 7, 1.5, a.kind === 'pig' ? c[1] : a.kind === 'pony' ? c[1] : '#5a4a4a');
      P.blob(ctx, 0, -11, bw, bh, a.kind === 'sheep' ? c[0] : c[0], L, 1.5);
      if (a.kind === 'sheep') for (let i = 0; i < 6; i++) P.blob(ctx, -9 + i * 3.6, -17 + Math.sin(i) * 1.5, 3.4, 3.4, c[0], L, 0.9);
      if (a.kind === 'cow') { P.blob(ctx, -4, -13, 4, 3, c[1]); P.blob(ctx, 5, -9, 3, 2.4, c[1]); }
      if (a.kind === 'pony') { ctx.strokeStyle = c[1]; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-bw, -13); ctx.quadraticCurveTo(-bw - 5, -8, -bw - 3, -3); ctx.stroke(); }
      if (a.kind === 'pig') { ctx.strokeStyle = c[1]; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(-bw - 1, -12, 2, 0, 5); ctx.stroke(); }
      // 머리
      const hx = bw - 1, hy = big ? -19 : -16;
      if (a.kind === 'pony') { ctx.strokeStyle = c[1]; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx - 4, hy - 3); ctx.lineTo(hx - 6, hy + 6); ctx.stroke(); }
      P.blob(ctx, hx, hy, 7, 6.5, a.kind === 'sheep' ? '#f3e2d0' : c[0], L, 1.4);
      if (a.kind === 'sheep') P.blob(ctx, hx - 1, hy - 5, 5, 3, c[0], L, 0.9);
      // 귀
      for (const ex of [-4, 3]) P.blob(ctx, hx + ex, hy - 6, 2, 3, a.kind === 'pig' ? c[1] : a.kind === 'cow' ? c[1] : c[0], L, 1);
      if (a.kind === 'cow') { P.blob(ctx, hx - 4.5, hy - 8, 1.4, 2, '#f3e2b4', L, 0.8); P.blob(ctx, hx + 3.5, hy - 8, 1.4, 2, '#f3e2b4', L, 0.8); }
      // 코
      if (a.kind === 'pig' || a.kind === 'cow') { P.blob(ctx, hx + 4, hy + 2, 3.5, 2.6, a.kind === 'pig' ? c[1] : '#ffc2c8', L, 1); P.blob(ctx, hx + 3, hy + 2, 0.6, 0.8, L); P.blob(ctx, hx + 5, hy + 2, 0.6, 0.8, L); }
      P.blob(ctx, hx + 1, hy - 1, 1, 1.3 * blink, '#2d2430');
      ctx.globalAlpha = 0.5; P.blob(ctx, hx - 2, hy + 2, 1.6, 1, '#ff9fb4'); ctx.globalAlpha = 1;
    }
    ctx.restore();
    // 생산물 준비 표시
    if (a.ready && !riding) { const k2 = (t * 1.2 + a.id) % 1; ctx.save(); ctx.translate(a.x, a.y - 34 * s - Math.sin(t * 3) * 2); ctx.scale(0.5, 0.5); ctx.translate(-16, -16); G.art.drawIcon(ctx, a.gold ? 'gold_egg' : KINDS[a.kind].prod); ctx.restore(); ctx.strokeStyle = `rgba(255,240,150,${1 - k2})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(a.x, a.y - 34 * s, 8 + k2 * 6, 0, 6.3); ctx.stroke(); }
  };
  // 탄 조랑말의 안장·등자 (오너: 말 타는 자세 모름?) — 사람 허리가 안장에 앉고 다리는 말 옆구리로
  RC.bob = (a, t) => (a.moving ? Math.abs(Math.sin(t * 9 + a.id)) * -1.5 : Math.sin(t * 2 + a.id) * 0.5);
  RC.drawSaddle = (ctx, a, t, boot) => {
    const P = G.art.paint, f = a.face || 1, y = a.y + RC.bob(a, t);
    ctx.save(); ctx.translate(a.x, y); ctx.scale(f * SK, SK);
    ctx.strokeStyle = '#4e2e20'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-5, -32); ctx.lineTo(-4, -17); ctx.stroke();
    // 등자에 건 발 (다리는 말 옆구리를 타고 내려온다)
    ctx.lineCap = 'round'; ctx.strokeStyle = '#4e2e20'; ctx.lineWidth = 5.4; ctx.beginPath(); ctx.moveTo(-6, -35); ctx.quadraticCurveTo(1, -29, -2, -17); ctx.stroke();
    ctx.strokeStyle = boot || '#7d8aa3'; ctx.lineWidth = 3.8; ctx.stroke();
    P.rrect(ctx, -5, -19, 7.5, 4.6, [2, 3, 1.5, 1.5], '#8b5a36', '#4e2e20', 1);
    ctx.restore();
  };
  // 아이콘
  if (G.art) {
    const base = G.art.drawIcon;
    G.art.drawIcon = (g, id, t) => {
      const P = G.art.paint, L = '#5b4636';
      if (G.itemArt?.icon(g, id)) return;
      if (id.startsWith('animal:') && G.itemArt?.ranchIcon(g, id.slice(7).replace('~baby', ''), id.endsWith('~baby'))) return;
      if (id.startsWith('animal:')) { const kind = id.slice(7).replace('~baby', ''); g.save(); g.translate(16, 27); g.scale(1.05, 1.05); RC.drawAnimal(g, { id: 1, kind, x: 0, y: 0, born: -99, face: 1 }, 0, true); g.restore(); return; }
      if (id === 'egg' || id === 'gold_egg') { P.blob(g, 16, 18, 8, 10, id === 'egg' ? '#fff8ec' : '#ffd24d', L, 1.4); P.blob(g, 13, 13, 2.5, 3.5, 'rgba(255,255,255,0.7)'); return; }
      if (id === 'milk') { P.rrect(g, 10, 8, 12, 20, 3, '#ffffff', L, 1.4); P.rrect(g, 10, 14, 12, 8, 1, '#8fd3ff'); P.rrect(g, 12, 4, 8, 5, 2, '#8fd3ff', L, 1); return; }
      if (id === 'wool') { for (const [x, y] of [[11, 18], [21, 18], [16, 12], [16, 22]]) P.blob(g, x, y, 7, 6, '#fbf8f2', L, 1.2); return; }
      if (id === 'fur') { for (const [x, y, r] of [[12, 19, 6.5], [20, 18, 6.5], [16, 13, 6]]) P.blob(g, x, y, r, r * 0.8, '#fbf4ea', L, 1.2); P.blob(g, 16, 22, 3, 2, '#f4a9b8', L, 0.9); P.blob(g, 12.5, 23.5, 2.4, 1.4, '#f4a9b8'); P.blob(g, 19.5, 23.5, 2.4, 1.4, '#f4a9b8'); return; }
      if (id === 'truffle') { P.blob(g, 16, 19, 10, 8, '#6b4a3a', L, 1.4); for (const [x, y] of [[12, 17], [19, 20], [16, 15]]) P.blob(g, x, y, 1.4, 1, '#8a6a5a'); return; }
      if (id.startsWith('dish:pancake') || id.startsWith('dish:omelet') || id.startsWith('dish:truffle')) {
        P.blob(g, 16, 22, 13, 5, '#ffffff', L, 1.4);
        if (id.startsWith('dish:pancake')) { for (let k = 0; k < 3; k++) P.blob(g, 16, 19 - k * 3, 9, 3.5, '#e8b46a', L, 1); P.blob(g, 16, 11, 3, 1.6, '#ffe28a'); }
        else if (id.startsWith('dish:omelet')) { P.blob(g, 16, 18, 10, 5, '#ffd24d', L, 1.2); P.blob(g, 14, 17, 3, 1.4, '#5aa548'); }
        else { P.blob(g, 16, 18, 10, 6, '#c9a888', L, 1.2); P.blob(g, 13, 17, 2, 1.4, '#6b4a3a'); }
        return;
      }
      return base(g, id, t);
    };
  }

  G.on('time:minute', () => { if (G.game && G.game.started && !(G.net && G.net.guest)) RC.tick(); });
  // 자리 비운 동안: 쓰다듬어 둔 동물은 그만큼 시간이 지난 것으로
  RC.away = (mins) => {
    let n = 0;
    for (const a of st.animals) if (a.petAt > 0 && !a.ready) { a.petAt -= mins; n++; }
    if (st.troughUntil) st.troughUntil -= mins;
    RC.tick(); return n;
  };
  G.save.section('ranch', {
    v: 1, def: () => ({ pen: null, ext: 0, animals: [], trough: -1, troughUntil: 0, seq: 0, lastTick: -1, collected: 0, riding: null }),
    get: () => ({ pen: st.pen, lay: st.lay || 0, ext: st.ext || 0, animals: st.animals.map((a) => ({ id: a.id, kind: a.kind, name: a.name, x: Math.round(a.x), y: Math.round(a.y), born: a.born, love: a.love, pet: a.pet, petAt: a.petAt || 0, fed: a.fed, ready: a.ready, gold: a.gold, double: a.double })), trough: st.trough, troughUntil: st.troughUntil || 0, seq: st.seq, lastTick: st.lastTick, collected: st.collected, riding: st.riding }),
    set: (d) => { Object.assign(st, { lay: 0 }, d); st.animals = (d.animals || []).map((a) => Object.assign({ tx: 0, ty: 0, wait: 0 }, a)); },
  });
  G.modules.add('ranch');
})(globalThis.G);
