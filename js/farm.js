// 텃밭: 좌우 5칸씩 10줄과 가운데 통로, 계절 작물 23종, 물 주기, 수확·거대 작물과 요리
// 원칙: 벌 없음 — 물을 깜빡해도 시들지 않고 그동안 자라지 않을 뿐
// 시간(2026-11 개편): grow 1 = 마을 4시간(실제 4분). 물은 한 번 주면 마을 12시간(실제 12분) 촉촉. 비·눈이 오면 저절로 촉촉
(function (G) {
  'use strict';
  const u = G.u, TILE = G.C.TILE, D = G.data;
  const SEASON_OF = (m) => (m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter');
  D.table('crops', { key: 'id', ix: true, required: ['id', 'ix', 'name', 'season', 'grow', 'seed', 'val'] });
  D.add('crops', [
    { id: 'radish', ix: 0, name: '무', season: 'winter', grow: 3, seed: 80, val: 240, col: ['#ffffff', '#7cc35a'] },
    { id: 'spinach', ix: 1, name: '시금치', season: 'winter', grow: 2, seed: 60, val: 160, col: ['#4e9e4a', '#7cc35a'] },
    { id: 'cabbage', ix: 2, name: '배추', season: 'winter', grow: 5, seed: 150, val: 520, col: ['#e8f5c8', '#8fcf6a'] },
    { id: 'strawberry', ix: 3, name: '딸기', season: 'spring', grow: 4, seed: 120, val: 380, col: ['#ff5a6a', '#7cc35a'] },
    { id: 'carrot', ix: 4, name: '당근', season: 'spring', grow: 3, seed: 70, val: 220, col: ['#ff9a3a', '#7cc35a'] },
    { id: 'potato', ix: 5, name: '감자', season: 'spring', grow: 4, seed: 90, val: 280, col: ['#d9b07a', '#7cc35a'] },
    { id: 'tomato', ix: 6, name: '토마토', season: 'summer', grow: 4, seed: 100, val: 320, col: ['#ff5a4a', '#5aa548'] },
    { id: 'watermelon', ix: 7, name: '수박', season: 'summer', grow: 6, seed: 200, val: 760, col: ['#3f9a4a', '#7cc35a'] },
    { id: 'corn', ix: 8, name: '옥수수', season: 'summer', grow: 5, seed: 130, val: 420, col: ['#ffd24d', '#7cc35a'] },
    { id: 'pumpkin', ix: 9, name: '호박', season: 'autumn', grow: 5, seed: 160, val: 560, col: ['#ff9a3a', '#5aa548'] },
    { id: 'sweet_potato', ix: 10, name: '고구마', season: 'autumn', grow: 4, seed: 100, val: 320, col: ['#b0507a', '#7cc35a'] },
    { id: 'wheat', ix: 11, name: '밀', season: 'autumn', grow: 3, seed: 60, val: 180, col: ['#e8c45a', '#c9b45a'] },
    // 2026-11 오너: "씨앗 종류가 부족하다" → 11종 추가 (ix는 끝에만)
    { id: 'lettuce', ix: 12, name: '상추', season: 'spring', grow: 2, seed: 50, val: 150, col: ['#9ad66e', '#6cbf4e'] },
    { id: 'pea', ix: 13, name: '완두콩', season: 'spring', grow: 4, seed: 90, val: 300, col: ['#7cc35a', '#5aa548'] },
    { id: 'onion', ix: 14, name: '양파', season: 'spring', grow: 4, seed: 80, val: 270, col: ['#e8b86a', '#7cc35a'] },
    { id: 'pepper', ix: 15, name: '고추', season: 'summer', grow: 4, seed: 90, val: 300, col: ['#e8402c', '#5aa548'] },
    { id: 'eggplant', ix: 16, name: '가지', season: 'summer', grow: 5, seed: 120, val: 400, col: ['#6a3a8a', '#5aa548'] },
    { id: 'cucumber', ix: 17, name: '오이', season: 'summer', grow: 3, seed: 70, val: 230, col: ['#4e9e4a', '#7cc35a'] },
    { id: 'sunflower', ix: 18, name: '해바라기', season: 'summer', grow: 6, seed: 180, val: 700, col: ['#ffd23a', '#5aa548'] },
    { id: 'peanut', ix: 19, name: '땅콩', season: 'autumn', grow: 4, seed: 90, val: 290, col: ['#d9a868', '#7cc35a'] },
    { id: 'broccoli', ix: 20, name: '브로콜리', season: 'autumn', grow: 5, seed: 130, val: 460, col: ['#3f8a3a', '#7cc35a'] },
    { id: 'garlic', ix: 21, name: '마늘', season: 'winter', grow: 4, seed: 90, val: 300, col: ['#f6efe4', '#7cc35a'] },
    { id: 'green_onion', ix: 22, name: '대파', season: 'winter', grow: 3, seed: 60, val: 200, col: ['#f4f8ec', '#4e9e4a'] },
  ]);
  const items = [];
  for (const c of D.all('crops')) {
    items.push({ id: 'seed:' + c.id, name: c.name + ' 씨앗', cat: 'seed', val: Math.round(c.seed / 2), stack: 30, ref: c });
    items.push({ id: 'crop:' + c.id, name: c.name, cat: 'crop', val: c.val, stack: 10, ref: c });
  }
  const DISHES = [
    // tool: 요리 장면 도구 (pot 냄비 · pan 프라이팬 · oven 오븐 · jar 유리병 · bowl 그릇 · grill 석쇠), look: 아이콘 모양, col: 요리 색
    { id: 'radish_soup', name: '무 시금치국', val: 900, need: [['crop:radish', 1], ['crop:spinach', 1]], tool: 'pot', look: 'soup', col: '#efe2b8' },
    { id: 'cabbage_stew', name: '배추찜', val: 1300, need: [['crop:cabbage', 1], ['crop:radish', 1]], tool: 'pot', look: 'stew', col: '#c9e08a' },
    { id: 'jam', name: '딸기잼', val: 1000, need: [['crop:strawberry', 2]], tool: 'pot', look: 'jar', col: '#ff4a5a' },
    { id: 'carrot_soup', name: '당근 수프', val: 900, need: [['crop:carrot', 1], ['crop:potato', 1]], tool: 'pot', look: 'soup', col: '#ff9a3a' },
    { id: 'hwachae', name: '수박화채', val: 1500, need: [['crop:watermelon', 1], ['crop:tomato', 1]], tool: 'bowl', look: 'hwachae', col: '#ff8fa8' },
    { id: 'grilled_corn', name: '옥수수 구이', val: 1000, need: [['crop:corn', 2]], tool: 'grill', look: 'plate', col: '#ffc23a' },
    { id: 'pumpkin_pie', name: '호박 파이', val: 1400, need: [['crop:pumpkin', 1], ['crop:wheat', 2]], tool: 'oven', look: 'pie', col: '#e88a3a' },
    { id: 'matang', name: '고구마 맛탕', val: 900, need: [['crop:sweet_potato', 2]], tool: 'pan', look: 'plate', col: '#c97a3a' },
    // 2026-11 새 작물 요리 (오너: 요리도 좋을 듯)
    { id: 'lettuce_salad', name: '상추 샐러드', val: 850, need: [['crop:lettuce', 1], ['crop:tomato', 1]], tool: 'bowl', look: 'salad', col: '#9ad66e' },
    { id: 'pea_soup', name: '완두콩 수프', val: 900, need: [['crop:pea', 2]], tool: 'pot', look: 'soup', col: '#9ad66e' },
    { id: 'onion_rings', name: '양파링', val: 950, need: [['crop:onion', 1], ['crop:wheat', 1]], tool: 'pan', look: 'rings', col: '#e8b46a' },
    { id: 'gochujang', name: '고추장', val: 900, need: [['crop:pepper', 2]], tool: 'pot', look: 'jar', col: '#c8302a' },
    { id: 'eggplant_bake', name: '가지구이', val: 1150, need: [['crop:eggplant', 1], ['crop:garlic', 1]], tool: 'grill', look: 'plate', col: '#7a4a9a' },
    { id: 'cucumber_kimchi', name: '오이소박이', val: 900, need: [['crop:cucumber', 1], ['crop:green_onion', 1]], tool: 'bowl', look: 'plate', col: '#4e9e4a' },
    { id: 'sunflower_seeds', name: '볶은 해바라기씨', val: 1100, need: [['crop:sunflower', 1]], tool: 'pan', look: 'snack', col: '#8a6a48' },
    { id: 'peanut_butter', name: '땅콩버터', val: 950, need: [['crop:peanut', 2]], tool: 'pot', look: 'jar', col: '#c98a4a' },
    { id: 'broccoli_soup', name: '브로콜리 수프', val: 1150, need: [['crop:broccoli', 1], ['crop:potato', 1]], tool: 'pot', look: 'soup', col: '#8fc06a' },
    { id: 'garlic_bread', name: '마늘빵', val: 950, need: [['crop:garlic', 1], ['crop:wheat', 1]], tool: 'oven', look: 'bread', col: '#e8b46a' },
    { id: 'pajeon', name: '파전', val: 1000, need: [['crop:green_onion', 1], ['crop:wheat', 1]], tool: 'pan', look: 'pancake', col: '#f0c870' },
    { id: 'potato_pancake', name: '감자전', val: 750, need: [['crop:potato', 2]], tool: 'pan', look: 'pancake', col: '#f0d890' },
    { id: 'pumpkin_porridge', name: '호박죽', val: 1300, need: [['crop:pumpkin', 1], ['crop:sweet_potato', 1]], tool: 'pot', look: 'soup', col: '#ffb040' },
    { id: 'bibimbap', name: '몽글 비빔밥', val: 2200, need: [['crop:lettuce', 1], ['crop:carrot', 1], ['crop:spinach', 1], ['crop:pepper', 1]], tool: 'bowl', look: 'bibimbap', col: '#f6efe4' },
  ];
  for (const d of DISHES) items.push({ id: 'dish:' + d.id, name: d.name, cat: 'dish', val: d.val, stack: 10, ref: d });
  D.add('items', items);
  G.TOOLS.can = { name: '물뿌리개', icon: '🚿', price: 300 };
  G.TRENDS.push({ id: 'crop', name: '텃밭 작물', test: (it) => it.cat === 'crop' });
  // 요리는 작업대 레시피에 추가
  if (G.craft) for (const d of DISHES) G.craft.RECIPES.push({ id: 'cook_' + d.id, out: 'dish:' + d.id, need: d.need, name: d.name, cook: true });

  // ---------- 상태 ----------
  // plots: [{tx,ty, crop, prog, water(day), giant}]
  const st = { plots: [], lastTick: -1, lastMin: -1, harvested: 0, giants: 0, seedGift: false, dry: 0, field: null };
  const F = G.farm = { st, DISHES, SEASON_OF };

  const BED_WIDTH = 5, STARTING_ROWS = 10;
  const ROW_PLOTS = BED_WIDTH * 2, FIELD_WIDTH = ROW_PLOTS + 1;
  const aisle = (f) => f.x + BED_WIDTH;
  const capacity = (f) => (f.w - (f.split ? 1 : 0)) * f.h;
  const bedName = (p) => st.field?.split ? (p.tx < aisle(st.field) ? '왼쪽 밭' : '오른쪽 밭') : '텃밭';
  F.inField = (x, y) => { const f = st.field; return !!f && x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h; };
  const NATURAL = new Set(['tree', 'pine', 'fruit', 'flower', 'rock']);
  let ignorePen = false;
  function fieldGround(x, y, isAisle) {
    const W = G.world, t = W.tile(x, y);
    if (t !== G.TERR.GRASS && !(isAisle && t === G.TERR.PATH)) return false;
    const o = W.objAtTile(x, y);
    if ((o && !NATURAL.has(o.kind)) || (G.yard && G.yard.at(x, y))) return false;
    const pen = !ignorePen && G.ranch && G.ranch.st.pen;
    if (pen && x >= pen.x - 1 && x <= pen.x + pen.w && y >= pen.y - 1 && y <= pen.y + pen.h) return false;
    const door = W.map.plots.tent.door;
    return x < door.x - 2 || x > door.x + 2 || y < door.y - 3 || y > door.y + 2;
  }
  function fieldRowFits(x, y) {
    for (let i = 0; i < FIELD_WIDTH; i++) {
      if (!fieldGround(x + i, y, i === BED_WIDTH)) return false;
    }
    return true;
  }
  function hasEntrance(x, y, h) {
    const W = G.world, door = W.map.plots.tent.door;
    const gateY = door.y < y + h / 2 ? y - 1 : y + h;
    const t = W.tile(x + BED_WIDTH, gateY);
    const o = W.objAtTile(x + BED_WIDTH, gateY);
    return (t === G.TERR.GRASS || t === G.TERR.PATH || t === G.TERR.SAND || t === G.TERR.PLAZA) &&
      !o?.solid && !G.yard?.at(x + BED_WIDTH, gateY);
  }
  // 오너: 집 몇 칸 아래에 목장·밭을 좌우로. side = 밭이 놓이는 쪽(-1 왼쪽, 1 오른쪽)
  const fieldAnchor = (side, rows) => { const door = G.world.map.plots.tent.door; return { x: door.x + side * (2.5 + FIELD_WIDTH / 2), y: door.y + 3 + Math.min(rows, STARTING_ROWS) / 2 }; };
  F.LAYOUT = 2;
  F.homeSide = () => {
    if (st.side) return st.side;
    const rows = Math.ceil(want() / ROW_PLOTS);
    let best = 1, bs = Infinity;
    for (const side of [-1, 1]) { const r = pickField(rows, fieldAnchor(side, rows), true); if (r && r.score < bs) { bs = r.score; best = side; } }
    st.side = best; G.save.mark('farm'); return best;
  };
  function pickField(rows, anchor, scoreOnly) {
    const m = G.world.map, door = m.plots.tent.door;
    const old = st.field;
    const nearX = anchor ? anchor.x : old ? old.x + old.w / 2 : door.x;
    const nearY = anchor ? anchor.y : old ? old.y + old.h / 2 : door.y;
    // 같은 x에 필요한 높이만큼 빈 줄이 이어지는 곳 중 기존 밭이나 집에 가까운 곳을 고른다.
    let best = null, bestScore = Infinity;
    for (let x = 1; x < m.w - FIELD_WIDTH; x++) {
      let run = 0;
      for (let y = 1; y < m.h - 1; y++) {
        run = fieldRowFits(x, y) ? run + 1 : 0;
        if (run < STARTING_ROWS) continue;
        const h = Math.min(run, rows), top = y + 1 - h;
        const dist = Math.hypot(x + FIELD_WIDTH / 2 - nearX, (top + Math.min(h, STARTING_ROWS) / 2 - nearY) * 1.2);
        const score = dist + (rows - h) * 12;
        if (score < bestScore && hasEntrance(x, top, h)) {
          best = { x, y: top, w: FIELD_WIDTH, h, split: true };
          bestScore = score;
        }
      }
    }
    if (scoreOnly) return best && { score: bestScore };
    return best;
  }
  function nextFieldRow(f) {
    const door = G.world.map.plots.tent.door;
    const away = door.y < f.y + f.h / 2 ? [f.y + f.h, f.y - 1] : [f.y - 1, f.y + f.h];
    return away.find((y) => fieldRowFits(f.x, y) && hasEntrance(f.x, Math.min(y, f.y), f.h + 1));
  }
  // 밭 칸 순서: 텐트 쪽 줄부터, 왼쪽에서 오른쪽으로
  function fieldCells(f) {
    const door = G.world.map.plots.tent.door, rows = [];
    for (let k = 0; k < f.h; k++) rows.push(f.y + k);
    if (f.y + f.h / 2 < door.y) rows.reverse();
    const out = [];
    for (const y of rows) for (let x = f.x; x < f.x + f.w; x++) {
      if (!f.split || x !== aisle(f)) out.push([x, y]);
    }
    return out;
  }
  const emptyPlot = (tx, ty) => ({ tx, ty, crop: null, prog: 0, water: -1, giant: false });
  const plotKey = (x, y) => x + ',' + y;
  function migrateField(f, want) {
    const crops = new Map(st.plots.filter((p) => p.crop).map((p) => [plotKey(p.tx, p.ty), p]));
    const cells = fieldCells(f).slice(0, Math.max(want, crops.size));
    // 새 밭 안에 있는 작물의 좌표는 유지하고, 통로나 밭 밖의 작물만 빈 칸으로 옮긴다.
    const staying = cells.map(([x, y]) => {
      const key = plotKey(x, y), p = crops.get(key);
      crops.delete(key);
      return p;
    });
    const moving = crops.values();
    st.plots = cells.map(([x, y], i) => staying[i] || { ...emptyPlot(x, y), ...moving.next().value, tx: x, ty: y });
    st.field = f;
  }
  const want = () => STARTING_ROWS * ROW_PLOTS + (G.nest?.st.stage || 0) * 3 + (st.extra || 0) * 3;
  F.ensurePlots = () => {
    const W = G.world; if (!W.map || G.net?.guest) return;
    const want = STARTING_ROWS * ROW_PLOTS + (G.nest?.st.stage || 0) * 3 + (st.extra || 0) * 3;
    if (!st.field?.split || st.lay !== F.LAYOUT) {
      // 새 배치: 집 아래 한쪽에 밭(작물은 그대로 데리고 간다), 반대쪽은 목장
      const rows = Math.ceil(want / ROW_PLOTS);
      ignorePen = true;
      let next = null;
      try { next = pickField(rows, fieldAnchor(F.homeSide(), rows)); } finally { ignorePen = false; }
      if (next) { migrateField(next, want); st.lay = F.LAYOUT; if (G.ranch && G.ranch.st.pen) G.ranch.st.lay = 0; }
      else if (!st.field) return legacyPlots(want);
    }
    const f = st.field;
    while (f.split && capacity(f) < want) {
      const y = nextFieldRow(f);
      if (y === undefined) break;
      f.y = Math.min(y, f.y);
      f.h++;
    }
    W.clearNatural(f.x - 1, f.y - 1, f.w + 2, f.h + 2); // 울타리 줄의 나무도 치운다
    const cells = fieldCells(f), used = new Set(st.plots.map((p) => plotKey(p.tx, p.ty)));
    for (const [x, y] of cells) {
      if (st.plots.length >= Math.min(want, cells.length)) break;
      if (used.has(plotKey(x, y))) continue;
      st.plots.push(emptyPlot(x, y));
    }
    G.save.mark('farm');
  };
  // 밭 구역을 못 잡는 아주 드문 지도: 예전 방식(문 근처 3칸 줄)
  function legacyPlots(want) {
    const W = G.world, m = W.map, door = m.plots.tent.door;
    const used = new Set(st.plots.map((p) => p.tx + ',' + p.ty));
    const ok = (x, y) => W.tile(x, y) === G.TERR.GRASS && !W.objAtTile(x, y) && !(G.yard && G.yard.at(x, y)) && !used.has(x + ',' + y) && !(x === door.x && y >= door.y && y <= door.y + 2);
    for (let r = 1; r < 14 && st.plots.length < want; r++) for (const [dx, dy] of [[r + 1, 0], [-(r + 3), 0], [r + 1, 1], [-(r + 3), 1], [-1, r + 1], [-1, -(r + 1)]]) {
      if (st.plots.length >= want) break;
      const x0 = door.x + dx, y0 = door.y + dy;
      if ([0, 1, 2].every((k) => ok(x0 + k, y0))) for (let k = 0; k < 3; k++) { st.plots.push({ tx: x0 + k, ty: y0, crop: null, prog: 0, water: -1, giant: false }); used.add(x0 + k + ',' + y0); }
    }
    G.save.mark('farm');
  }
  const GROW_MIN = 240, WET_MIN = 720; // 놀이 시계 단위(실제 초): 4분·12분
  F.GROW_MIN = GROW_MIN; F.WET_MIN = WET_MIN;
  const raining = () => { const w = G.weather.now().type; return w === 'rain' || w === 'snow'; };
  // 매 마을 분: 촉촉한 작물은 자란다 (놀지 않는 동안엔 마을 시간이 멈추므로 따로 따라잡을 필요 없음)
  F.tick = () => {
    const now = G.time.pmin();
    if (st.lastMin === undefined || st.lastMin < 0 || now < st.lastMin) { st.lastMin = now; return; }
    const dt = Math.min(now - st.lastMin, 180); if (dt <= 0) return;
    const rain = raining(); let changed = false;
    for (const p of st.plots) {
      if (!p.crop) continue;
      const c = D.get('crops', p.crop);
      if (p.gp === undefined) p.gp = (p.prog || 0) * GROW_MIN;
      if (p.prog >= c.grow) continue;
      const wetFor = rain ? dt : Math.max(0, Math.min(dt, (p.wet || 0) - st.lastMin));
      if (wetFor <= 0) continue;
      p.gp += wetFor; const np = Math.min(c.grow, Math.floor(p.gp / GROW_MIN));
      if (np !== p.prog) { p.prog = np; changed = true; if (np >= c.grow) G.emit('farm:ripe', { crop: c.id }); }
    }
    st.lastMin = now; if (changed) G.save.mark('farm');
  };
  // 몽글 비료(별 가게): 심어 둔 작물이 반쯤 쑥 자란다
  F.boost = () => {
    let k = 0;
    for (const p of st.plots) {
      if (!p.crop) continue; const c = D.get('crops', p.crop); if (p.prog >= c.grow) continue;
      p.gp = (p.gp === undefined ? (p.prog || 0) * GROW_MIN : p.gp) + Math.ceil(c.grow / 2) * GROW_MIN;
      p.prog = Math.min(c.grow, Math.floor(p.gp / GROW_MIN)); if (p.prog >= c.grow) G.emit('farm:ripe', { crop: c.id }); k++;
    }
    if (k) G.save.mark('farm'); return k;
  };
  F.stage = (p) => { if (!p.crop) return -1; const c = D.get('crops', p.crop); return p.prog >= c.grow ? 3 : p.prog === 0 ? 0 : p.prog / c.grow < 0.5 ? 1 : 2; };
  F.watered = (p) => (p.wet || 0) > G.time.pmin() || raining();
  // 다 자라기까지 남은 실제 분(촉촉하다는 가정)
  F.minsLeft = (p) => { const c = D.get('crops', p.crop); return Math.max(0, Math.ceil((c.grow * GROW_MIN - (p.gp || 0)) / G.time.SPEED)); };
  // 밭 넓히기 (상점): 3칸씩, 최대 14번(= 42칸 더)
  F.EXTRA_MAX = 14;
  F.canExpand = () => (st.extra || 0) < F.EXTRA_MAX &&
    (!st.field || st.plots.length < capacity(st.field) || (st.field.split && nextFieldRow(st.field) !== undefined));
  F.expandPrice = () => 2000 * ((st.extra || 0) + 1);
  F.expand = () => {
    if (!F.canExpand()) return { ok: false, why: '더는 넓힐 수 없어요. 아주 넓은 밭이에요!' };
    const before = st.plots.length; st.extra = (st.extra || 0) + 1; F.ensurePlots();
    if (st.plots.length <= before) { st.extra--; return { ok: false, why: '집 근처에 밭을 늘릴 빈 풀밭이 없어요.' }; }
    G.save.mark('farm'); return { ok: true, n: st.plots.length - before };
  };
  F.at = (tx, ty) => st.plots.find((p) => p.tx === tx && p.ty === ty);
  F.seedsInBag = () => {
    const seeds = new Map();
    for (const { id, n } of G.inv.slots) {
      if (!id.startsWith('seed:') || n <= 0) continue;
      seeds.set(id, (seeds.get(id) || 0) + n);
    }
    return Array.from(seeds, ([id, n]) => ({ id, n }));
  };
  // 가운데 통로로 분리된 좌우 한 줄에서 누른 칸에 가까운 순서.
  function bedRow(p, select) {
    const f = st.field;
    const start = f?.split ? (p.tx < aisle(f) ? f.x : aisle(f) + 1) : p.tx - (BED_WIDTH - 1);
    const end = f?.split ? start + BED_WIDTH : p.tx + BED_WIDTH;
    return st.plots.filter(q => q.ty === p.ty && q.tx >= start && q.tx < end && select(q))
      .sort((a, b) => Math.abs(a.tx - p.tx) - Math.abs(b.tx - p.tx) || a.tx - b.tx)
      .slice(0, BED_WIDTH);
  }
  const plantingRow = (p) => bedRow(p, (q) => !q.crop);
  const ripeRow = (p) => bedRow(p, (q) => F.stage(q) === 3);

  function harvestPlot(p, quiet) {
    const c = D.get('crops', p.crop);
    // 거대 작물은 12%. 거대 작물이 8번 연속 나오지 않으면 다음 수확에서 보장한다.
    const giant = (st.dry || 0) >= 8 || u.hashf(G.rng.seed, G.time.pmin(), p.tx, p.ty, st.harvested) < 0.12;
    const n = giant ? 1 : 1 + (u.hashf(G.rng.seed, p.tx, p.ty, G.time.pmin(), st.harvested) < (G.skills ? G.skills.farmExtra() : 0.35) ? 1 : 0);
    const x = giant ? { v: 1, size: Math.round(c.val / 10) } : null;
    const msg = giant ? `거대 ${c.name}를 수확했다! 쫑알이 보면 1면감이야!` : `${c.name} ${n}개 수확!`;
    if (!G.game.gain('crop:' + c.id, n, x, { msg, src: 'farm', quiet })) return null;
    Object.assign(p, { crop: null, prog: 0, gp: 0, wet: 0, water: -1, giant: false });
    st.harvested += n;
    st.dry = giant ? 0 : (st.dry || 0) + 1;
    if (giant) st.giants++;
    G.emit('farm:harvest', { crop: c.id, n, giant });
    return { n, giant };
  }

  F.target = (fx, fy) => {
    const p = F.at(Math.floor(fx / TILE), Math.floor(fy / TILE)); if (!p) return null;
    const s = F.stage(p);
    // 이름 + 상태 (오너: 누가 봐도 뭔지 알아야) — 「옥수수 · 3분 남음」
    if (s === 3) {
      const n = ripeRow(p).length;
      return { kind: 'farm', ref: p, act: 'harvest', icon: '🧺', label: n > 1 ? '줄 수확' : '수확',
        name: n > 1 ? `${bedName(p)} · 다 자란 작물 ${n}칸` : D.get('crops', p.crop).name + ' · 다 자랐어요!' };
    }
    if (s >= 0) { const dryN = bedRow(p, (q) => !!q.crop && !F.watered(q)).length, w = !dryN; return { kind: 'farm', ref: p, act: w ? 'look' : 'water', icon: w ? '🌱' : 'tool:can', label: w ? '보기' : dryN > 1 ? '줄 물 주기' : '물 주기', name: D.get('crops', p.crop).name + (w ? ` · ${F.minsLeft(p)}분 남음` : ' · 목말라요 💧') }; }
    return { kind: 'farm', ref: p, act: 'plant', icon: '🌰', label: '심기', name: bedName(p) };
  };
  F.act = async (tg) => {
    const p = tg.ref, pl = G.player;
    if (tg.act === 'plant') {
      const seeds = F.seedsInBag();
      if (!seeds.length) { await G.ui.say([{ who: 'sys', text: '빈 텃밭이에요. 땅굴상점에서 계절 씨앗을 사 와서 심어요.' }]); return; }
      const rowSize = plantingRow(p).length;
      const seedId = await G.ui.chooseSeed(seeds, bedName(p), rowSize);
      if (!seedId || p.crop || F.at(p.tx, p.ty) !== p) return;
      const c = G.items.get(seedId).ref;
      let planted = 0;
      for (const q of plantingRow(p).slice(0, rowSize)) {
        const index = G.inv.slots.findIndex((s) => s.id === seedId && s.n > 0);
        if (!G.inv.removeAt(index, 1)) break;
        Object.assign(q, { crop: c.id, prog: 0, gp: 0, wet: 0, water: -1, giant: false });
        planted++;
      }
      if (!planted) return;
      G.ui.toast(`${c.name} 씨앗을 ${planted}칸 심었어요!`, { icon: '🌱' });
      pl.squash = 0.12; G.audio.sfx('dig'); G.emit('farm:plant', { crop: c.id });
      if (!pl.hasTool('can')) G.ui.toast('물뿌리개는 땅굴상점에서 팔아요.', { icon: '🚿' });
      else G.events.tip('water', '심었으면 물을 줘요! 한 번 주면 12분 동안 촉촉하고, 몇 분이면 다 자라요. 비 오면 저절로 자라요.');
      G.save.mark('farm'); return;
    }
    if (tg.act === 'water') {
      if (!pl.hasTool('can')) { await G.ui.say([{ who: 'sys', text: '물뿌리개가 없어요. 땅굴상점에서 팔아요.' }]); return; }
      p.wet = G.time.pmin() + WET_MIN; pl.swing = 0.001; pl.busy = 0.35; G.audio.sfx('plop');
      for (let k = 0; k < 8; k++) G.game.fx.push({ x: p.tx * TILE + 16 + (Math.random() - 0.5) * 16, y: p.ty * TILE + 10, vx: (Math.random() - 0.5) * 30, vy: 40 + Math.random() * 30, t: 0, life: 0.5, kind: 'drop', c: '#a7e3ff' });
      // 오너: 몇 번째 칸에서 하든 한 줄(5칸)을 다 — 심기·수확과 같게. 큰 물뿌리개는 위아래 줄까지 3줄
      const big = pl.up && pl.up.can, rows = big ? [-1, 0, 1] : [0];
      for (const dy of rows) { const r = F.at(p.tx, p.ty + dy) || { tx: p.tx, ty: p.ty + dy }; for (const q of bedRow(r, (x) => !!x.crop)) q.wet = G.time.pmin() + WET_MIN; }
      for (const q of bedRow(p, (x) => !!x.crop)) for (let k = 0; k < 3; k++) G.game.fx.push({ x: q.tx * TILE + 16 + (Math.random() - 0.5) * 16, y: q.ty * TILE + 10, vx: (Math.random() - 0.5) * 30, vy: 40 + Math.random() * 30, t: 0, life: 0.5, kind: 'drop', c: '#a7e3ff' });
      G.emit('farm:water', {}); G.save.mark('farm'); return;
    }
    if (tg.act === 'harvest') {
      const row = ripeRow(p), batch = row.length > 1;
      let count = 0, total = 0, giants = 0;
      for (const q of row) {
        const result = harvestPlot(q, batch);
        if (!result) continue;
        count++; total += result.n;
        if (result.giant) giants++;
      }
      if (count) G.save.mark('farm');
      if (batch) {
        if (!count) { G.audio.sfx('error'); G.ui.toast('가방이 꽉 찼어요!', { icon: '🎒' }); return; }
        pl.squash = 0.12;
        G.audio.sfx(giants ? 'rare' : 'pickup');
        const giantNote = giants ? ` (거대 ${giants}개)` : '';
        const left = count < row.length ? ` · 가방이 차서 ${row.length - count}칸 남았어요.` : '';
        G.ui.toast(`${count}칸에서 작물 ${total}개 수확!${giantNote}${left}`, { icon: '🧺' });
      }
      return;
    }
    const c = D.get('crops', p.crop);
    await G.ui.say([{ who: 'sys', text: `${c.name}가 자라고 있어요. (${Math.min(p.prog, c.grow)}/${c.grow}) 촉촉하니까 앞으로 약 ${F.minsLeft(p)}분이면 다 자라요.` }]);
  };

  // ---------- 그리기 ----------
  F.drawSoil = (ctx, rect) => {
    const P = G.art.paint, f = st.field;
    if (f) {
      const X = f.x * TILE, Y = f.y * TILE, Wd = f.w * TILE, Hd = f.h * TILE;
      if (!(X > rect.x + rect.w + 60 || X + Wd < rect.x - 60 || Y > rect.y + rect.h + 60 || Y + Hd < rect.y - 60)) {
        const P = G.art.paint;
        if (f.split) {
          const x = aisle(f) * TILE;
          P.rrect(ctx, x + 2, Y, TILE - 4, Hd, 8, '#d3bb96');
          ctx.save(); ctx.clip();
          G.scenery?.material(ctx, 'dirt', [x + 2, Y, TILE - 4, Hd], 0.5);
          ctx.restore();
        }
        // 아직 안 연 칸: 옅은 흙빛 + 점선 (상점에서 넓히면 열린다)
        const used = new Set(st.plots.map((p) => p.tx + ',' + p.ty));
        ctx.save(); ctx.setLineDash([3, 4]); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(140,100,60,0.35)'; ctx.fillStyle = 'rgba(185,138,94,0.13)';
        for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) if ((!f.split || x !== aisle(f)) && !used.has(x + ',' + y)) { ctx.beginPath(); ctx.roundRect(x * TILE + 3, y * TILE + 4, 26, 25, 6); ctx.fill(); ctx.stroke(); }
        ctx.restore();
        // 나무 울타리. 드나드는 문은 텐트 쪽(위 또는 아래) 가운데
        const post = (px, py) => { P.rrect(ctx, px - 2.5, py - 12, 5, 13, 2, '#c98e5a', '#7a5233', 1); };
        ctx.strokeStyle = '#a87448'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        const door = G.world.map.plots.tent.door, gateTop = door.y < f.y + f.h / 2;
        const gate = X + Math.floor(f.w / 2) * TILE, topY = Y - 4, botY = Y + Hd + 4;
        const hline = (y, withGate) => { if (withGate) { ctx.moveTo(X - 6, y); ctx.lineTo(gate - 4, y); ctx.moveTo(gate + TILE + 4, y); ctx.lineTo(X + Wd + 6, y); } else { ctx.moveTo(X - 6, y); ctx.lineTo(X + Wd + 6, y); } };
        ctx.beginPath();
        hline(topY, gateTop); hline(topY - 5, gateTop); hline(botY, !gateTop);
        for (const sx of [X - 6, X + Wd + 6]) { ctx.moveTo(sx, topY); ctx.lineTo(sx, botY); }
        ctx.stroke();
        for (let x = X - 6; x <= X + Wd + 7; x += TILE) if (!(gateTop && x > gate - 6 && x < gate + TILE + 6)) post(x, Y - 2);
        for (let y = Y + TILE - 2; y <= Y + Hd + 6; y += TILE) { post(X - 6, y); post(X + Wd + 6, y); }
        if (gateTop) { post(gate - 4, Y - 2); post(gate + TILE + 4, Y - 2); } else { post(gate - 4, Y + Hd + 6); post(gate + TILE + 4, Y + Hd + 6); }
      }
    }
    for (const p of st.plots) {
      const x = p.tx * TILE, y = p.ty * TILE;
      if (x < rect.x - 40 || x > rect.x + rect.w + 40 || y < rect.y - 40 || y > rect.y + rect.h + 40) continue;
      ctx.drawImage(G.art.soil(!!(p.crop && F.watered(p))), x, y, TILE, TILE);
    }
  };
  F.collect = (R, rect, t) => {
    const P = G.art.paint;
    for (const p of st.plots) {
      if (!p.crop) continue;
      const x = p.tx * TILE + 16, y = p.ty * TILE + 22;
      if (x < rect.x - 40 || x > rect.x + rect.w + 40 || y < rect.y - 40 || y > rect.y + rect.h + 60) continue;
      const s = F.stage(p), c = D.get('crops', p.crop), col = c.col, sway = Math.sin(t * 2 + p.tx) * 0.08;
      R.push({ sy: y, draw: (ctx) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(sway);
        if (s === 0) { P.blob(ctx, 0, -2, 2.4, 1.6, '#6a4a30'); }
        else if (s === 1) { for (const k of [-1, 1]) { ctx.save(); ctx.rotate(k * 0.5); P.blob(ctx, k * 2, -6, 2.4, 4.5, col[1], '#3f7a3a', 1); ctx.restore(); } }
        else if (s === 2) { for (const k of [-1, 0, 1]) { ctx.save(); ctx.rotate(k * 0.55); P.blob(ctx, 0, -9, 3.2, 7, col[1], '#3f7a3a', 1.1); ctx.restore(); } }
        else {
          for (const k of [-1, 1]) { ctx.save(); ctx.rotate(k * 0.6); P.blob(ctx, 0, -10, 3, 7, col[1], '#3f7a3a', 1.1); ctx.restore(); }
          P.blob(ctx, 0, -6, 6.5, 5.5, col[0], '#5b4636', 1.3); P.blob(ctx, -2, -8, 2, 1.2, 'rgba(255,255,255,0.6)');
          const k = (t * 0.8 + p.tx * 0.3) % 1; ctx.strokeStyle = `rgba(255,240,150,${1 - k})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, -6, 7 + k * 6, 0, 6.3); ctx.stroke();
        }
        ctx.restore();
        // 오너: 어떤 건 물 안 줘도 크고 어떤 건 안 큰다 → 물기가 마른 채 덜 자란 칸엔 물방울 표시 (오래 크는 작물은 중간에 한 번 더)
        if (s < 3 && !F.watered(p)) { const by = y - 24 + Math.sin(t * 3 + p.tx) * 1.5; ctx.globalAlpha = 0.9; P.blob(ctx, x, by, 4.6, 5.2, '#8fd3ff', '#3f7fae', 1.1); ctx.beginPath(); ctx.moveTo(x - 3, by - 3); ctx.lineTo(x, by - 9); ctx.lineTo(x + 3, by - 3); ctx.fillStyle = '#8fd3ff'; ctx.fill(); ctx.globalAlpha = 1; P.blob(ctx, x - 1.5, by - 0.5, 1.2, 1.6, 'rgba(255,255,255,0.8)'); }
      } });
    }
  };
  // 아이콘
  if (G.art) {
    const base = G.art.drawIcon;
    G.art.drawIcon = (g, id, t) => {
      const cat = id.split(':')[0];
      if (cat !== 'seed' && cat !== 'crop' && cat !== 'dish' && id !== 'tool:can') return base(g, id, t);
      const P = G.art.paint, L = '#5b4636', key = id.split(':')[1] && id.split(':')[1].split('#')[0];
      g.save();
      if (id === 'tool:can') { P.rrect(g, 6, 12, 16, 14, 4, '#8fd3ff', L, 1.4); g.strokeStyle = L; g.lineWidth = 1.4; g.beginPath(); g.moveTo(22, 16); g.lineTo(29, 9); g.stroke(); P.blob(g, 29, 9, 2.5, 2, '#8fd3ff', L, 1); g.beginPath(); g.arc(14, 12, 6, Math.PI, 0); g.stroke(); }
      else if (cat === 'seed') { const c = D.get('crops', key); P.rrect(g, 7, 6, 18, 22, 3, '#f3e2b4', L, 1.4); P.blob(g, 16, 15, 5, 5, c.col[0], L, 1); P.blob(g, 16, 22, 4, 1.5, '#b98a5e'); }
      else if (cat === 'crop') {
        const c = D.get('crops', key), col = c.col;
        if (key === 'radish' || key === 'carrot') { g.fillStyle = col[0]; g.strokeStyle = L; g.lineWidth = 1.4; g.beginPath(); g.moveTo(10, 12); g.quadraticCurveTo(16, 34, 22, 12); g.closePath(); g.fill(); g.stroke(); for (const k of [-4, 0, 4]) P.blob(g, 16 + k, 7, 2.4, 5, col[1], L, 1); }
        else if (key === 'wheat' || key === 'corn') { P.rrect(g, 12, 6, 8, 22, 4, col[0], L, 1.4); g.strokeStyle = 'rgba(150,110,40,0.5)'; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(12, 9 + k * 5); g.lineTo(20, 9 + k * 5); } g.stroke(); P.blob(g, 9, 22, 3, 7, col[1], L, 1); }
        else if (key === 'spinach' || key === 'cabbage') { for (const [x, y, r] of [[11, 18, 7], [21, 18, 7], [16, 13, 8]]) P.blob(g, x, y, r, r * 0.9, key === 'cabbage' ? col[0] : col[1], L, 1.2); P.blob(g, 16, 22, 6, 4, col[1]); }
        else { P.blob(g, 16, 18, 10, 9, col[0], L, 1.4); P.blob(g, 12, 14, 3, 2, 'rgba(255,255,255,0.5)'); P.blob(g, 16, 8, 4, 2.5, col[1], L, 1); if (key === 'watermelon') { g.strokeStyle = '#2a6a3a'; g.lineWidth = 1.4; g.beginPath(); for (const k of [-5, 0, 5]) { g.moveTo(16 + k, 10); g.quadraticCurveTo(16 + k * 1.4, 18, 16 + k, 26); } g.stroke(); } if (key === 'strawberry') for (const [x, y] of [[12, 17], [19, 15], [16, 22]]) P.blob(g, x, y, 0.8, 1, '#ffe28a'); }
      } else if (cat === 'dish') { P.blob(g, 16, 22, 13, 5, '#ffffff', L, 1.4); P.blob(g, 16, 18, 10, 6, ({ radish_soup: '#e8d8a8', cabbage_stew: '#c9e08a', jam: '#ff5a6a', carrot_soup: '#ff9a3a', hwachae: '#ff8fa8', grilled_corn: '#ffd24d', pumpkin_pie: '#e88a3a', matang: '#c97a3a' })[key] || '#ddd', L, 1.2); P.blob(g, 12, 16, 3, 1.4, 'rgba(255,255,255,0.6)'); for (const k of [-4, 0, 4]) { g.strokeStyle = 'rgba(200,200,220,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(16 + k, 10); g.quadraticCurveTo(18 + k, 6, 16 + k, 3); g.stroke(); } }
      g.restore();
    };
  }

  G.on('time:minute', () => { if (G.world.map && G.game && G.game.started && !(G.net && G.net.guest)) F.tick(); });
  G.on('time:day', () => { if (G.world.map) F.ensurePlots(); });
  // 자리 비운 동안: 촉촉했던 시간만큼 자란다(물기도 그만큼 마른다)
  F.away = (mins) => {
    const now = G.time.pmin(); let grew = 0;
    for (const p of st.plots) {
      if (!p.crop) continue;
      const c = D.get('crops', p.crop); if (!c || p.prog >= c.grow) continue;
      if (p.gp === undefined) p.gp = (p.prog || 0) * GROW_MIN;
      // 공통 시간(D21): 떠날 때 촉촉했던 작물은 자리 비운 내내 자란다 (콩알이 물을 챙겨 줘요). 안 준 작물은 그대로
      const use = (p.wet || 0) > now ? mins : 0; if (!use) continue;
      p.gp += use; p.wet -= use; const np = Math.min(c.grow, Math.floor(p.gp / GROW_MIN));
      if (np !== p.prog) { p.prog = np; grew++; }
    }
    if (grew) G.save.mark('farm');
    return grew;
  };
  G.on('house:stage', () => F.ensurePlots());
  G.save.section('farm', {
    v: 1, def: () => ({ plots: [], lastTick: -1, lastMin: -1, harvested: 0, giants: 0, seedGift: false, extra: 0, field: null }),
    get: () => JSON.parse(JSON.stringify(st)), set: (d) => Object.assign(st, { field: null, lay: 0, side: 0 }, d),
  });
  G.modules.add('farm');
})(globalThis.G);
