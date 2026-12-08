// 시스템: 가방(30칸, 상점에서 80칸까지)·지갑(몽)·판매/구매·유행 바람·도감·첫날 할 일
(function (G) {
  'use strict';
  const u = G.u;

  // ---------- 아이템 ----------
  G.items = {
    get: (id) => G.data.get('items', id),
    name(id, x) {
      const it = G.items.get(id); if (!it) return '잃어버린 물건';
      if (it.cat === 'furn' && it.ref.col && G.house) return G.house.COLN[(x && x.c) || 0] + ' ' + it.name;
      const vn = x && x.v ? G.VARIANTS[x.v].name : '';
      if (vn === '계절빛') return ({ spring: '봄빛', summer: '여름빛', autumn: '가을빛', winter: '겨울빛' })[x.s || 'autumn'] + ' ' + it.name;
      return (vn ? vn + ' ' : '') + it.name;
    },
    // 아이콘 id (가구는 색을 붙인다)
    icon(id, x) { if (id.startsWith('furn:')) return id + '#' + ((x && x.c) || 0); if (x && x.v > 1 && (id.startsWith('bug:') || id.startsWith('fish:'))) return id + '#' + x.v + (x.s ? '.' + x.s : ''); return id; },
    // 판매가: val × 변이 배율 × 유행 바람
    sellPrice(id, x) {
      const it = G.items.get(id); if (!it || it.nosell) return 0;
      if (it.cat === 'valuable') return it.val;
      let p = it.val;
      if (x && x.v) p *= G.VARIANTS[x.v].mul;
      const tr = G.market.trend();
      if (tr && tr.test(it)) p *= 1.2;
      if (it.cat === 'dish' && G.skills) p *= G.skills.cookMul();
      if (G.market.isSpecial && G.market.isSpecial(it)) p *= 1.3; // 지역 가판대 특산물
      return Math.round(p);
    },
  };

  // ---------- 가방 ----------
  // 12차 회의(가방·보관함): 많이 쌓기 — 재료·작물·씨앗·조개 99, 요리 30, 생물은 같은 종·같은 변이끼리 겹친다
  const CREATURE = new Set(['bug', 'fish', 'sea']);
  // 오너: 같은 물건은 개수만 보여 주고 최대 수량은 무제한
  const NOLIMIT = 1e9;
  G.items.stack = (id) => {
    const it = G.items.get(id); if (!it) return 1;
    const c = it.cat;
    if (c === 'letter' || c === 'tool') return 1;
    if (c === 'mat' || c === 'crop' || c === 'seed' || c === 'shell' || c === 'ranch' || c === 'dish' || c === 'fossil' || c === 'valuable' || c === 'furn' || CREATURE.has(c) || (it.stack || 1) > 1) return NOLIMIT;
    return it.stack || 1;
  };
  // 같은 칸에 겹칠 수 있나: 부가 정보가 없거나, 생물이면 같은 변이(·계절빛)끼리
  // 오너: 거대 작물 등도 다 겹쳐서 — 같은 물건·같은 변이(거대·알비노…·계절빛)면 어느 종류든 한 칸. 크기는 가장 큰 것만 남긴다
  // 색이 있는 가구(c)·감정 전 화석(f)처럼 물건마다 다른 정보가 있으면 따로
  G.items.mergeable = (id, x, s) => {
    if (s.id !== id) return false;
    if (G.items.stack(id) <= 1) return false;
    const a = x || {}, b = s.x || {};
    if (a.c !== undefined || b.c !== undefined || a.f !== undefined || b.f !== undefined) return (a.c ?? 0) === (b.c ?? 0) && a.f === b.f && !!x === !!s.x && (a.v || 0) === (b.v || 0);
    return (a.v || 0) === (b.v || 0) && (a.s || '') === (b.s || '');
  };
  // 이미 따로 놓인 칸들을 합친다 (예전 저장 불러올 때 한 번)
  const compact = (slots) => {
    const out = [];
    for (const sl of slots) { const t = out.find((o) => G.items.mergeable(sl.id, sl.x, o)); if (t) { t.n += sl.n; mergeInto(t, sl.x); } else out.push(sl); }
    return out;
  };
  G.items.compact = compact;
  const mergeInto = (s, x) => { if (x && x.size && (!s.x || !(s.x.size >= x.size))) s.x = Object.assign({}, s.x || {}, { size: x.size }); };
  const inv = { size: 40, slots: [] };
  G.inv = {
    get size() { return inv.size; },
    MAX: 120,
    growPrice: () => [3000, 6000, 10000, 16000, 25000, 40000, 60000, 80000][Math.max(0, Math.floor((inv.size - 40) / 10))] || 80000,
    grow() { inv.size = Math.min(G.inv.MAX, inv.size + 10); G.save.mark('bag'); },
    get slots() { return inv.slots; },
    free() { return inv.size - inv.slots.length; },
    // 같은 종류(부가 정보 없는 것)는 쌓는다. 남은 수량 반환
    add(id, n = 1, x = null) {
      const it = G.items.get(id); if (!it) return n;
      const max = G.items.stack(id);
      const keep = x ? Object.assign({}, x) : null; if (keep) delete keep.newSp;
      if (max > 1) for (const s of inv.slots) { if (G.items.mergeable(id, keep, s) && s.n < max) { const k = Math.min(n, max - s.n); s.n += k; n -= k; mergeInto(s, keep); if (!n) break; } }
      while (n > 0 && inv.slots.length < inv.size) { const k = Math.min(n, max); inv.slots.push({ id, n: k, x: keep ? Object.assign({}, keep) : null }); n -= k; }
      G.emit('inv:change', {}); G.save.mark('inv');
      return n;
    },
    removeAt(i, n = 1) {
      const s = inv.slots[i]; if (!s) return 0;
      const k = Math.min(n, s.n); s.n -= k; if (s.n <= 0) inv.slots.splice(i, 1);
      G.emit('inv:change', {}); G.save.mark('inv'); return k;
    },
    has(id) { return inv.slots.some((s) => s.id === id); },
    count(id) { return inv.slots.reduce((a, s) => a + (s.id === id ? s.n : 0), 0); },
    removeId(id, n = 1) { for (let i = inv.slots.length - 1; i >= 0 && n > 0; i--) if (inv.slots[i].id === id) n -= G.inv.removeAt(i, n); },
    canFit(id, x, n = 1) {
      const it = G.items.get(id); if (!it) return false;
      const max = G.items.stack(id);
      let room = Math.max(0, inv.size - inv.slots.length) * max;
      if (max > 1) for (const s of inv.slots) {
        if (G.items.mergeable(id, x, s)) room += Math.max(0, max - s.n);
      }
      return room >= n;
    },
    sort() {
      const merged = compact(inv.slots); inv.slots.length = 0; inv.slots.push(...merged);
      const ord = { tool: 0, letter: 1, bug: 2, fish: 3, fossil: 4, shell: 5, mat: 6, sea: 7, crop: 8, seed: 9, dish: 10, ranch: 11, furn: 12, fest: 13, valuable: 14 };
      inv.slots.sort((a, b) => ((ord[G.items.get(a.id).cat] ?? 20) - (ord[G.items.get(b.id).cat] ?? 20)) || a.id.localeCompare(b.id) || ((b.x && b.x.size || 0) - (a.x && a.x.size || 0)));
      G.emit('inv:change', {});
    },
  };
  // 2026-12 정리: 예전에 잡은 줄무늬·계절빛은 보통 생물로 (거대·새하얀·황금은 그대로)
  const plain = (x) => { if (x && (x.v === 3 || x.v === 5)) { x = Object.assign({}, x); delete x.v; delete x.s; } return x; };
  G.save.section('inv', {
    v: 2, def: () => ({ size: 40, slots: [] }),
    migrate: { 1: (d) => Object.assign({}, d, { size: Math.min(120, Math.max(d.size || 30, 30) + 10) }) }, // 12차 회의: 지금 가방 +10칸
    get: () => ({ size: inv.size, slots: inv.slots.map((s) => [s.id, s.n, s.x]) }),
    set: (d) => { inv.size = Math.min(120, Math.max(d.size || 20, 40)); // 6차 회의 30칸 → 12차 회의 40칸
      inv.slots = compact((d.slots || []).filter((s) => G.items.get(s[0])).map((s) => ({ id: s[0], n: s[1], x: plain(s[2]) || null }))); },
  });
  // ---------- 📦 집 보관함 100칸 (6차 회의) ----------
  const box = { size: 300, slots: [] }; // 12차 회의: 100 → 300칸
  G.storage = {
    get slots() { return box.slots; }, get size() { return box.size; },
    // 가방 i번 칸 → 보관함 (같은 물건은 쌓는다)
    put(i) {
      const s = G.inv.slots[i]; if (!s) return false;
      const it = G.items.get(s.id), max = G.items.stack(s.id);
      if (it && it.cat === 'letter') return false; // 배달할 편지는 가방에
      let n = s.n;
      if (max > 1) for (const b of box.slots) { if (G.items.mergeable(s.id, s.x, b) && b.n < max) { const k = Math.min(max - b.n, n); b.n += k; n -= k; mergeInto(b, s.x); if (!n) break; } }
      if (n > 0) { if (box.slots.length >= box.size) { if (n === s.n) return false; } else { box.slots.push({ id: s.id, n, x: s.x ? Object.assign({}, s.x) : null }); n = 0; } }
      G.inv.removeAt(i, s.n - n); G.save.mark('storage'); return true;
    },
    take(i) {
      const b = box.slots[i]; if (!b) return false;
      if (!G.inv.canFit(b.id, b.x)) return false;
      const left = G.inv.add(b.id, b.n, b.x);
      if (left) b.n = left; else box.slots.splice(i, 1);
      G.save.mark('storage'); return true;
    },
  };
  G.save.section('storage', { v: 1, def: () => ({ slots: [] }), get: () => ({ slots: box.slots.map((s) => [s.id, s.n, s.x]) }), set: (d) => { box.slots = compact((d.slots || []).filter((s) => G.items.get(s[0])).map((s) => ({ id: s[0], n: s[1], x: plain(s[2]) || null }))); } });


  // ---------- 지갑·상점·유행 바람 ----------
  const econ = { money: 1000, salesTotal: 0, soldDays: 0, firstSale: false, bought: {} };
  G.wallet = {
    get: () => econ.money,
    add(n, why) { econ.money += n; G.emit('wallet:change', { delta: n, why }); G.save.mark('wallet'); },
    spend(n, why) { if (econ.money < n) return false; econ.money -= n; G.emit('wallet:change', { delta: -n, why }); G.save.mark('wallet'); return true; },
  };
  G.market = {
    // 지역 가판대에서 파는 동안: 그 지역 특산물(그 지역 요리·그 계절 작물·그 지역에 사는 곤충·물고기) +30%
    region: null,
    isSpecial(it) {
      const q = G.market.region; if (!q || !it) return false;
      if (it.cat === 'dish') return G.craft && G.craft.regionOfDish(it.id.slice(5)) === q;
      if (it.cat === 'crop') return !!(it.ref && it.ref.season === q) || (G.data.get('crops', it.id.slice(5)) || {}).season === q;
      if ((it.cat === 'bug' || it.cat === 'fish') && G.eco && G.eco.regionsOf && it.ref) return G.eco.regionsOf(it.ref).includes(q);
      return false;
    },
    trend(day) {
      const d = day === undefined ? G.time.day() : day;
      const r = G.rng.stream(G.rng.KEYS.SHOP, d, 1)();
      return G.TRENDS[Math.floor(r * G.TRENDS.length)];
    },
    sell(indices) {
      // indices: 가방 칸 번호 배열 (내림차순으로 제거)
      let total = 0, earnedSales = 0; const sold = [];
      // indices: 칸 번호 또는 [칸 번호, 개수] (개수 없으면 전부)
      const list = indices.map((e) => Array.isArray(e) ? e : [e, Infinity]).sort((a, b) => b[0] - a[0]);
      for (const [i, want] of list) {
        const s = inv.slots[i]; if (!s) continue;
        const p = G.items.sellPrice(s.id, s.x); if (!p) continue;
        const cnt = Math.max(1, Math.min(s.n, want));
        const amount = p * cnt;
        total += amount;
        // 귀중품을 되팔면 구매에 쓴 몽을 돌려받는다. 판매 목표는 일반 판매로 채운다.
        if (G.items.get(s.id).cat !== 'valuable') { earnedSales += amount; sold.push(s.id); }
        G.inv.removeAt(i, cnt);
      }
      if (total > 0) {
        if (earnedSales > 0) { econ.salesTotal += earnedSales; econ.firstSale = true; }
        G.wallet.add(total, 'sell');
        if (earnedSales > 0) G.emit('market:sell', { items: sold, total: earnedSales });
      }
      return total;
    },
    stats: econ,
  };
  G.shop = {
    WARDROBE: { body: '옷', head: '헤어', hat: '머리 장식', face: '얼굴 장식', neck: '목 장식', mouth: '입 장식' },
    wardrobeStock() {
      const pk = G.art?.PK;
      if (!pk) return [];
      const parts = [['body', pk.bodies], ['head', pk.heads], ...pk.slots.map((slot) => [slot.k, slot.items])];
      const stock = [];
      for (const [part, items] of parts) for (const [id, name, info] of items) {
        if (info?.lock === 'shop') stock.push({ kind: 'pk', id, part, name, price: info.price, key: 'pk_' + id });
      }
      return stock;
    },
    // 오늘의 진열 (가판대 단계: 도구만)
    // 오늘의 진열: 도구 + 가구 6점(날마다 결정적으로 바뀜, 하루 한 번씩만 판매)
    // 13차 회의 4단계: 가판대마다 다른 물건 — 봄 마을 땅굴상점(도구·가방·목장·옷·봄 씨앗·봄 요리법) / 여름·가을·겨울 가판대(그 계절 씨앗·요리법)
    stock(day, shop = 'spring') {
      const d = day === undefined ? G.time.day() : day, main = shop === 'spring';
      const list = [];
      if (G.craft && G.craft.RECIPE_REGION) for (const id of G.craft.RECIPE_REGION[shop] || []) {
        const it = G.items.get('dish:' + id); if (!it) continue;
        const r = G.craft.RECIPES.find((x) => x.out === 'dish:' + id); if (!r) continue;
        list.push({ kind: 'recipe', id, name: it.name + ' 요리법', price: Math.round(it.val * 0.8 / 50) * 50, key: 'rc_' + id, detail: r.need.map(([n, k]) => G.items.get(n).name + (k > 1 ? ' ' + k : '')).join(' + ') });
      }
      if (!main) { this._seeds(list, shop); return G.shop._honor(list, shop); }
      list.push({ kind: 'tool', id: 'shovel', name: G.TOOLS.shovel.name, price: G.TOOLS.shovel.price, key: 'shovel' });
      for (const it of G.data.all('items')) {
        if (it.cat === 'valuable') list.push({ kind: 'valuable', id: it.id, name: it.name, price: it.val, key: 'valuable_' + it.id, detail: '구매가 그대로 되팔기' });
      }
      if (G.TOOLS.axe) list.push({ kind: 'tool', id: 'axe', name: G.TOOLS.axe.name, price: G.TOOLS.axe.price, key: 'axe' });
      // 계절 씨앗 (3개 묶음) + 물뿌리개
      if (G.farm) {
        const season = G.farm.SEASON_OF(G.time.dayDate(d).m);
        // 오너: 씨앗 사려는데 다 안 보인다 — 계절 씨앗만 팔던 것 → 전부 팔고, 제철 것을 앞에 (제철이 아니면 천천히 자란다)
        const SN = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
        const SO = { spring: 0, summer: 1, autumn: 2, winter: 3 }; void season; // 13차 회의: 계절은 지역으로 — 내 텃밭에선 무엇이든 잘 자란다
        void SO; this._seeds(list, 'spring');
        if (false) for (const c of []) list.push({ kind: 'seed', id: c.id, name: c.name + ' 씨앗 3개', price: c.seed * 3, key: 'seed_' + c.id, detail: `${({ spring: '🌸', summer: '☀️', autumn: '🍁', winter: '❄️' })[c.season]} ${SN[c.season]} 작물 · 다 자라는 데 ${c.grow}일` });
        if (G.TOOLS.can && !G.player.hasTool('can')) list.push({ kind: 'tool', id: 'can', name: G.TOOLS.can.name, price: G.TOOLS.can.price, key: 'can' });
        if (G.farm.canExpand()) list.push({ kind: 'plot', id: 'plot', name: `텃밭 3칸 넓히기 (지금 ${G.farm.st.plots.length}칸)`, price: G.farm.expandPrice(), key: 'plot' });
      }
      // 가방 늘리기 (오너 요청: 30칸은 좁다) 30 → 80칸, 10칸씩
      if (G.inv.size < G.inv.MAX) list.push({ kind: 'bag', id: 'bag', name: `가방 10칸 늘리기 (지금 ${G.inv.size}칸)`, price: G.inv.growPrice(), key: 'bag' });
      // 오너: 가지고 있는 도구도 보여 줘야지 — 다 올렸으면 「가지고 있음 · 최고 단계」 카드로
      if (G.player.hasTool('can')) list.push(G.player.up?.can ? { kind: 'own', id: 'can', name: '큰 물뿌리개', detail: '최고 단계', key: 'own_can' } : { kind: 'up', id: 'can', name: '큰 물뿌리개', price: 2500, key: 'up_can', detail: `지금: ${G.TOOLS.can.name}` });
      for (const id of ['net', 'rod', 'axe']) {
        if (!G.player.hasTool(id)) continue;
        const cur = G.toolTiers(id)?.[G.toolLevel(id)], level = G.toolLevel(id) + 1, tier = G.toolTiers(id)?.[level];
        if (!tier) { list.push({ kind: 'own', id, name: (cur && cur.name) || G.TOOLS[id].name, detail: '최고 단계', key: 'own_' + id }); continue; }
        const detail = id === 'axe' ? `나무당 목재 ${tier.wood.reduce((sum, n) => sum + n, 0)}개` :
          id === 'net' ? `포획 범위 +${Math.round((tier.reach - 1) * 100)}% · 희귀 출현↑` : '희귀 물고기 확률 증가';
        list.push({ kind: 'up', id, name: tier.name, price: tier.price, key: `up_${id}_${level}`, level, detail: (cur ? `지금: ${cur.name} · ` : '') + detail });
      }
      list.push(...G.shop.wardrobeStock());
      if (G.ranch) {
        if (G.ranch.canExpand()) list.push({ kind: 'pen', id: 'pen', name: `목장 넓히기 (지금 ${G.ranch.capacity()}마리)`, price: G.ranch.expandPrice(), key: 'pen_' + (G.ranch.st.ext || 0), detail: '울타리가 커지고 3마리 더' });
        for (const [k, v] of Object.entries(G.ranch.KINDS)) if (!v.free) list.push({ kind: 'animal', id: k, name: v.baby, price: v.price, key: 'an_' + k });
      }
      return G.shop._honor(list, shop);
    },
    // 명예 주민 단골 할인 (14차 회의): 그 마을 가판대 씨앗·요리법 10%
    _honor(list, shop) { const k = G.rq ? G.rq.discount(shop) : 1; if (k < 1) for (const e of list) if (e.kind === 'seed' || e.kind === 'recipe') { e.price = Math.round(e.price * k); e.detail = (e.detail ? e.detail + ' · ' : '') + '🎖️ 단골 10%'; } return list; },
    _seeds(list, season) {
      const SN = { spring: '🌸 봄', summer: '☀️ 여름', autumn: '🍁 가을', winter: '❄️ 겨울' };
      for (const c of G.data.all('crops').filter((x) => x.season === season).sort((a, b) => a.seed - b.seed)) list.push({ kind: 'seed', id: c.id, name: c.name + ' 씨앗 3개', price: c.seed * 3, key: 'seed_' + c.id, detail: `${SN[c.season]} 작물 · 다 자라는 데 ${c.grow}일` });
    },
    soldOut(e) { return econ.boughtDay === G.time.day() && !!(econ.bought || {})[e.key]; },
    buy(entry) {
      if (entry.kind === 'tool') {
        if (G.player.hasTool(entry.id)) return { ok: false, why: '이미 가지고 있어요.' };
        if (!G.wallet.spend(entry.price, 'buy')) return { ok: false, why: '몽이 조금 모자라요.' };
        G.player.giveTool(entry.id);
        G.emit('shop:buy', { id: entry.id, price: entry.price });
        return { ok: true };
      }
      if (entry.kind === 'look') {
        return { ok: false, why: '새 우편지기 옷을 준비 중이에요.' };
      }
      if (entry.kind === 'pk') {
        if ((G.player.unlocks || {})[entry.key]) return { ok: false, why: '이미 가지고 있어요.' };
        if (!G.wallet.spend(entry.price, 'buy')) return { ok: false, why: '몽이 조금 모자라요.' };
        G.player.unlocks = Object.assign({}, G.player.unlocks, { [entry.key]: 1 }); G.save.mark('unlock');
        G.emit('shop:buy', { id: entry.key, price: entry.price }); return { ok: true };
      }
      if (entry.kind === 'pen') {
        if (G.wallet.get() < entry.price) return { ok: false, why: '몽이 조금 모자라요.' };
        const r = G.ranch.expand(); if (!r.ok) return r;
        G.wallet.spend(entry.price, 'buy'); G.emit('shop:buy', { id: 'pen', price: entry.price }); return { ok: true, cap: r.cap };
      }
      if (entry.kind === 'plot') {
        if (G.wallet.get() < entry.price) return { ok: false, why: '몽이 조금 모자라요.' };
        const r = G.farm.expand(); if (!r.ok) return r;
        G.wallet.spend(entry.price, 'buy'); G.emit('shop:buy', { id: 'plot', price: entry.price }); return { ok: true, n: r.n };
      }
      if (entry.kind === 'bag') {
        if (G.inv.size >= G.inv.MAX) return { ok: false, why: '가방이 이미 가장 커요.' };
        if (!G.wallet.spend(G.inv.growPrice(), 'buy')) return { ok: false, why: '몽이 조금 모자라요.' };
        G.inv.grow(); G.emit('shop:buy', { id: 'bag', price: entry.price }); return { ok: true };
      }
      if (entry.kind === 'up') {
        let level = 1, price = entry.price;
        const tiers = G.toolTiers(entry.id);
        if (tiers) {
          level = G.toolLevel(entry.id) + 1;
          const tier = tiers[level];
          if (!tier || entry.level !== level || !G.player.hasTool(entry.id)) return { ok: false, why: '상점에서 다음 단계 도구를 골라 주세요.' };
          price = tier.price;
        } else if (G.player.up && G.player.up[entry.id]) return { ok: false, why: '이미 좋은 걸 가지고 있어요.' };
        if (!G.wallet.spend(price, 'buy')) return { ok: false, why: '몽이 조금 모자라요.' };
        G.player.up = Object.assign({}, G.player.up, { [entry.id]: level }); G.save.mark('up');
        G.emit('shop:buy', { id: 'up_' + entry.id, price }); return { ok: true };
      }
      if (entry.kind === 'animal') { const r = G.ranch.buy(entry.id); if (r.ok) G.emit('shop:buy', { id: entry.id, price: entry.price }); return r; }
      if (entry.kind === 'valuable') {
        const it = G.items.get(entry.id);
        if (it?.cat !== 'valuable') return { ok: false, why: '상점에서 귀중품을 골라 주세요.' };
        if (!G.inv.canFit(it.id)) return { ok: false, why: '가방이 꽉 찼어요.' };
        if (!G.wallet.spend(it.val, 'buy')) return { ok: false, why: '몽이 조금 모자라요.' };
        G.inv.add(it.id);
        G.emit('shop:buy', { id: it.id, price: it.val });
        return { ok: true };
      }
      if (entry.kind === 'recipe') {
        if (G.craft.knows(entry.id)) return { ok: false, why: '이미 아는 요리법이에요.' };
        if (!G.wallet.spend(entry.price, 'buy')) return { ok: false, why: '몽이 조금 모자라요.' };
        G.craft.learn(entry.id); G.emit('shop:buy', { id: 'recipe_' + entry.id, price: entry.price }); return { ok: true };
      }
      if (entry.kind === 'seed') {
        if (!G.inv.canFit('seed:' + entry.id)) return { ok: false, why: '가방이 꽉 찼어요.' };
        if (!G.wallet.spend(entry.price, 'buy')) return { ok: false, why: '몽이 조금 모자라요.' };
        G.inv.add('seed:' + entry.id, 3);
        G.emit('shop:buy', { id: entry.id, price: entry.price });
        // 첫 씨앗 손님에게 토실이 물뿌리개를 덤으로
        if (G.farm && !G.farm.st.seedGift && !G.player.hasTool('can')) { G.farm.st.seedGift = true; G.player.giveTool('can'); return { ok: true, gift: true }; }
        return { ok: true };
      }
      if (entry.kind === 'furn') {
        if (G.shop.soldOut(entry)) return { ok: false, why: '오늘은 다 팔렸어요.' };
        if (!G.inv.canFit('furn:' + entry.id, { c: entry.c })) return { ok: false, why: '가방이 꽉 찼어요.' };
        if (!G.wallet.spend(entry.price, 'buy')) return { ok: false, why: '몽이 조금 모자라요.' };
        G.inv.add('furn:' + entry.id, 1, { c: entry.c });
        if (econ.boughtDay !== G.time.day()) { econ.boughtDay = G.time.day(); econ.bought = {}; }
        econ.bought[entry.key] = 1;
        G.emit('shop:buy', { id: entry.id, price: entry.price });
        return { ok: true };
      }
      return { ok: false };
    },
  };
  // 가구도 지역마다 (지역 가판대에서 구경하면 카탈로그로 주문할 수 있다)
  G.shop.FURN_REGION = {
    spring: ['bed', 'lamp', 'chair', 'table', 'plant', 'floorlamp', 'tree_pot', 'sakura_pot', 'flower_arch', 'birdcage', 'garden_swing', 'tea_set', 'flower_can'],
    summer: ['aquarium', 'bathtub', 'rug', 'radio', 'bench', 'globe', 'crate', 'parasol', 'hammock', 'surfboard', 'melon_cushion', 'shell_lamp', 'desk_fan'],
    autumn: ['sofa', 'cushion', 'teddy', 'piano', 'wardrobe', 'clock', 'cake', 'maple_pot', 'rocking_chair', 'pumpkin_lamp', 'acorn_chair', 'book_stack', 'apple_basket'],
    winter: ['fireplace', 'starlamp', 'desk', 'tv', 'fridge', 'stove', 'shelf', 'snowman_doll', 'woodpile', 'yarn_basket', 'sled', 'cocoa_table', 'star_tree'],
  };
  G.shop.furnRegion = (id) => Object.keys(G.shop.FURN_REGION).find((q) => G.shop.FURN_REGION[q].includes(id)) || 'spring';
  // ---------- 관리자 선물 (오너 계정) ----------
  G.admin = {
    money(n = 10000000) { G.wallet.add(n, 'admin'); },
    tools() {
      for (const t of ['net', 'rod', 'shovel', 'axe', 'can']) if (G.TOOLS[t]) G.player.giveTool(t);
      G.player.up = Object.assign({}, G.player.up, { net: Math.max(1, G.toolLevel('net')), rod: Math.max(1, G.toolLevel('rod')), can: 1 });
    },
    // 보관함(100칸)에 가구 전부 1개씩 + 재료·씨앗
    items() {
      const put = (id, n, x) => { const s = G.storage.slots; const it = G.items.get(id); if (!it) return; const ex = !x && s.find((b) => b.id === id && !b.x); if (ex) { ex.n = Math.min((it.stack || 1) * 1, ex.n + n); return; } if (s.length < G.storage.size) s.push({ id, n, x: x || null }); };
      if (G.house) for (const f of G.house.SHOP_FORMS) put('furn:' + f.id, 1, { c: 0 });
      for (const m of ['wood', 'stone', 'clay', 'iron']) put(m, 30);
      if (G.farm) for (const c of G.data.all('crops')) put('seed:' + c.id, 30);
      G.save.mark('admin');
    },
    hats() { const u = { hat13: 1, hat14: 1, hat15: 1, hat16: 1, hat17: 1 }; for (let i = 18; i <= 23; i++) u['hat' + i] = 1; for (let i = 9; i <= 14; i++) u['outfit' + i] = 1; if (G.art && G.art.PK) for (const it of G.art.PK.bodies.concat(G.art.PK.heads, ...G.art.PK.slots.map((x) => x.items))) if (it[2] && it[2].lock === 'shop') u['pk_' + it[0]] = 1; G.player.unlocks = Object.assign({}, G.player.unlocks, u); },
    // 화석 48종을 도감에 올리고 박물관에 전부 기증 (공룡 뼈대 8마리 완성)
    fossils() { for (const f of G.data.all('fossils')) { G.collect.quiet('fossil', f.ix); G.museum.st.fossil.set(f.ix); } G.save.mark('museum'); G.save.mark('collect'); },
    // 테스트용 (오너: 다시 테스트하게 화석 제거 / 다시 추가해서 해 보게): 박물관·도감의 화석과 골격 복원을 비운다
    fossilsReset() { for (const f of G.data.all('fossils')) { G.collect.unquiet('fossil', f.ix); G.museum.st.fossil.set(f.ix, false); } G.museum.st.built.clear(); G.save.mark('museum'); G.save.mark('collect'); },
    // 공룡 조각 24개를 가방에 (모자라면 넣은 만큼만). 돌려주는 값 = 못 넣은 개수
    dinoParts() { let left = 0; for (const f of G.data.all('fossils')) if (f.dino) left += G.inv.add('fossil:' + f.id, 1) || 0; return left; },
    all() { G.admin.money(); G.admin.tools(); G.admin.items(); G.admin.hats(); econ.adminGift = true; G.save.now('admin'); },
  };
  G.save.section('econ', {
    v: 1, def: () => ({ money: 1000, salesTotal: 0, firstSale: false }),
    get: () => Object.assign({}, econ), set: (d) => Object.assign(econ, d),
  });

  // ---------- 도감 ----------
  // 종 × 변이 6 비트셋 (0 일반, 1 거대, 2 알비노, 3 희귀무늬, 4 황금, 5 계절색). M-a는 0·1만 사용
  const NV = 6;
  const col = { bug: new G.Bits(128 * NV), fish: new G.Bits(128 * NV), sea: new G.Bits(128 * NV), fossil: new G.Bits(64), best: {}, count: 0 }; // 2026-11 생물 늘리며 64 → 128 (예전 저장은 0 채움으로 그대로 읽힘)
  G.collect = {
    NV,
    // 관리자용: 알림 없이 도감에만 올림 (화석)
    quiet(kind, ix) { col[kind].set(ix); col.count = G.collect.total(); },
    unquiet(kind, ix) { col[kind].set(ix, false); col.count = G.collect.total(); },
    record(kind, ix, v, size) {
      const bits = col[kind]; const k = kind === 'fossil' ? ix : ix * NV + (v || 0);
      const newSp = kind === 'fossil' ? !bits.has(ix) : ![0, 1, 2, 3, 4, 5].some((vv) => bits.has(ix * NV + vv));
      const newV = !bits.has(k);
      bits.set(k);
      let best = false;
      if (size) { const key = kind + ix; if (!col.best[key] || size > col.best[key]) { best = !!col.best[key]; col.best[key] = size; } }
      col.count = G.collect.total();
      if (newV) G.emit('dex:new', { kind, ix, v, newSp });
      G.save.mark('dex');
      return { newSp, newV, best };
    },
    has(kind, ix, v) { return kind === 'fossil' ? col.fossil.has(ix) : v === undefined ? [0, 1, 2, 3, 4, 5].some((vv) => col[kind].has(ix * NV + vv)) : col[kind].has(ix * NV + v); },
    best: (kind, ix) => col.best[kind + ix] || 0,
    total() { let n = 0; for (const b of G.data.all('bugs')) if (G.collect.has('bug', b.ix)) n++; for (const f of G.data.all('fish')) if (G.collect.has('fish', f.ix)) n++; for (const f of G.data.all('fossils')) if (G.collect.has('fossil', f.ix)) n++; for (const f of G.data.all('sea')) if (G.collect.has('sea', f.ix)) n++; return n; },
  };
  G.save.section('collect', {
    v: 1, def: () => ({ bug: '', fish: '', fossil: '', best: {}, count: 0 }),
    get: () => ({ bug: col.bug.toStr(), fish: col.fish.toStr(), sea: col.sea.toStr(), fossil: col.fossil.toStr(), best: col.best, count: col.count }),
    set: (d) => { col.bug = G.Bits.from(d.bug, 128 * NV); col.fish = G.Bits.from(d.fish, 128 * NV); col.fossil = G.Bits.from(d.fossil, 64); col.sea = G.Bits.from(d.sea, 128 * NV); col.best = d.best || {}; col.count = d.count || 0; },
  });

  // ---------- 첫날 할 일 카드 (순서 자유) ----------
  const CARDS = [
    { id: 'sell', text: '땅굴상점에서 처음으로 팔아 보기', ev: 'market:sell' },
    { id: 'bug', text: '곤충 한 마리 잡기', ev: 'eco:caught', test: (p) => p.kind === 'bug' },
    { id: 'fish', text: '물고기 한 마리 낚기', ev: 'eco:caught', test: (p) => p.kind === 'fish' },
    { id: 'shake', text: '나무 흔들어 보기', ev: 'world:shake' },
    { id: 'meet', text: '이웃 셋(딸랑·소금·라임)과 인사하기', ev: 'npc:met', test: () => ['ddalang', 'sogeum', 'lime'].every((id) => G.npc.st[id] && G.npc.st[id].met) },
    { id: 'letter', text: '딸랑에게 편지 전해 주기', ev: 'quest:letter' },
    { id: 'shells', text: '해변에서 조개 3개 줍기', ev: 'item:gain', test: (p) => p.id.startsWith('shell:'), count: 3 },
    { id: 'dig', text: '삽을 사서 화석 파내기', ev: 'dig:found' },
    { id: 'furn', text: '텐트에 가구 3개 놓기', ev: 'house:change', test: (p) => p.count >= 3 },
  ];
  const q = { done: {}, prog: {}, stamped: false, intro: false, letterGiven: false, letterDone: false };
  G.quest = {
    CARDS, st: q,
    isDone: (id) => !!q.done[id],
    doneCount: () => CARDS.filter((c) => q.done[c.id]).length,
    complete(id) {
      if (q.done[id]) return; q.done[id] = 1;
      const c = CARDS.find((x) => x.id === id);
      G.emit('quest:done', { id, text: c ? c.text : id });
      G.save.mark('quest');
      if (!q.stamped && G.quest.doneCount() >= 4) { q.stamped = true; G.emit('stamp:earn', { id: 'day1' }); }
    },
  };
  for (const c of CARDS) {
    G.on(c.ev, (p) => {
      if (q.done[c.id] || (c.test && !c.test(p))) return;
      if (c.count) { q.prog[c.id] = (q.prog[c.id] || 0) + (p.n || 1); if (q.prog[c.id] < c.count) { G.save.mark('quest'); return; } }
      G.quest.complete(c.id);
    });
  }
  G.save.section('quest', {
    v: 1, def: () => ({ done: {}, prog: {}, stamped: false, intro: false, letterGiven: false, letterDone: false }),
    get: () => JSON.parse(JSON.stringify(q)), set: (d) => { for (const k of Object.keys(q)) delete q[k]; Object.assign(q, d); },
  });

  G.modules.add('sys');
})(globalThis.G);
