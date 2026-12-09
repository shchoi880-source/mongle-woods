// 조수 웅덩이 + 바다생물 10종 (오너 결정 D7의 「조수 웅덩이 4」). 썰물(조수 < 0.42)일 때 해변에 웅덩이가 드러난다
(function (G) {
  'use strict';
  const u = G.u, TILE = G.C.TILE, D = G.data;
  D.table('sea', { key: 'id', ix: true, required: ['id', 'ix', 'name', 'months', 'tier', 'val', 'size'] });
  const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  D.add('sea', [
    { id: 'hermit_crab', art: 'hermit', ix: 0, name: '소라게', months: ALL, tier: 1, val: 200, size: [3, 6], w: 10, col: ['#ff8a6a', '#f6d4b0'] },
    { id: 'starfish', art: 'starfish', ix: 1, name: '불가사리', months: ALL, tier: 1, val: 260, size: [8, 15], w: 8, col: ['#ffa94d', '#ffd8a8'] },
    { id: 'anemone', ix: 2, name: '말미잘', months: [4, 5, 6, 7, 8, 9, 10, 11], tier: 2, val: 500, size: [4, 9], w: 5, col: ['#ff8fb1', '#ffd1e0'] },
    { id: 'baby_octopus', art: 'octo', tint: '#c97aa8', ix: 3, name: '꼬마 문어', months: ALL, tier: 3, val: 1500, size: [10, 18], w: 2, col: ['#c97aa8', '#f3c6de'] },
    // 2차 확장 (2026-11)
    { id: 'shore_crab', art: 'crab', tint: '#8a6a5a', ix: 4, name: '방게', months: ALL, tier: 1, val: 180, size: [2, 4], w: 10, col: ['#8a6a5a', '#c9a088'] },
    { id: 'shrimp', art: 'shrimp', ix: 5, name: '꼬마새우', months: [3, 4, 5, 6, 7, 8, 9, 10], tier: 1, val: 220, size: [2, 5], w: 9, col: ['#ffb8a8', '#ff8a7a'] },
    { id: 'sea_urchin', art: 'urchin', ix: 6, name: '보라성게', months: [10, 11, 12, 1, 2, 3, 4], tier: 2, val: 450, size: [4, 8], w: 6, col: ['#7a5aa8', '#c9b3ff'] },
    { id: 'sea_cucumber', art: 'seacuc', ix: 7, name: '해삼', months: [11, 12, 1, 2, 3], tier: 2, val: 600, size: [10, 20], w: 5, col: ['#8a5a4a', '#c98a6a'] },
    { id: 'sea_slug', art: 'nudi', ix: 8, name: '갯민숭달팽이', months: [4, 5, 6, 7, 8, 9], tier: 3, val: 1200, size: [2, 6], w: 3, col: ['#5a8aff', '#ffd24d'] },
    { id: 'seahorse', art: 'seahorse', ix: 9, name: '해마', months: [5, 6, 7, 8, 9, 10], tier: 4, val: 2800, size: [5, 12], w: 1.2, col: ['#ffb04a', '#ffe0a0'] },
    // 2026-11 새 그림 (water-life-b 등)
    { id: 'scallop_live', art: 'scallop', ix: 10, name: '비단가리비', months: ALL, tier: 1, val: 250, size: [6, 12], w: 9, col: ['#f0a070', '#ffe0c0'] },
    { id: 'red_starfish', art: 'starfish', tint: '#e05a4a', ix: 11, name: '빨강불가사리', months: ALL, tier: 1, val: 230, size: [8, 14], w: 7, col: ['#e05a4a', '#ffb0a0'] },
    { id: 'blue_starfish', art: 'starfish', tint: '#4a8ad8', ix: 12, name: '파랑불가사리', months: [5, 6, 7, 8, 9, 10], tier: 3, val: 1100, size: [10, 18], w: 3, col: ['#4a8ad8', '#b0d0ff'] },
    { id: 'big_hermit', art: 'hermit', tint: '#c87ad8', ix: 13, name: '큰소라게', months: [6, 7, 8, 9], tier: 3, val: 1300, size: [6, 10], w: 3, col: ['#c87ad8', '#f0d0ff'] },
    { id: 'moon_jelly', art: 'jelly', ix: 14, name: '보름달물해파리', months: [6, 7, 8, 9], tier: 2, val: 400, size: [10, 25], w: 6, col: ['#c8d8ff', '#ffffff'] },
    { id: 'pea_crab', art: 'crab', tint: '#e8b070', ix: 15, name: '엽낭게', months: ALL, tier: 1, val: 150, size: [1, 2], w: 9, col: ['#e8b070', '#ffe0b0'] },
    { id: 'spiny_lobster', art: 'lobster', tint: '#c86a3a', ix: 16, name: '닭새우', months: [10, 11, 12, 1, 2, 3], tier: 3, val: 1600, size: [15, 30], w: 3, col: ['#c86a3a', '#f0b080'] },
    { id: 'violet_slug', art: 'nudi', tint: '#a86ad8', ix: 17, name: '보라갯민숭이', months: [3, 4, 5, 6], tier: 3, val: 1200, size: [2, 5], w: 3, col: ['#a86ad8', '#ffd86b'] },
    { id: 'baby_turtle', art: 'turtle', ix: 18, name: '새끼바다거북', months: [7, 8, 9], tier: 5, val: 5000, size: [8, 15], w: 0.8, col: ['#6a9a5a', '#c8b070'] },
    { id: 'gold_urchin', art: 'urchin', tint: '#e0b040', ix: 19, name: '황금성게', months: [12, 1, 2], tier: 4, val: 2800, size: [5, 9], w: 1.2, col: ['#e0b040', '#fff0b0'] },
  ]);
  // 2026-12 바다 생물 3차: 새 39종 (마을마다 그 마을 바닷가 웅덩이에서만 · GPT 그림 water-life-c~h)
  D.add('sea', [
    { id: 'sea_hare', ix: 20, name: '군소', months: ALL, tier: 2, val: 500, size: [10, 30], w: 5, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-c', 8] },
    { id: 'sea_squirt', ix: 21, name: '멍게', months: ALL, tier: 1, val: 250, size: [8, 15], w: 8, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-d', 0] },
    { id: 'barnacle', ix: 22, name: '따개비', months: ALL, tier: 1, val: 120, size: [1, 3], w: 10, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-d', 1] },
    { id: 'gooseneck', ix: 23, name: '거북손', months: ALL, tier: 2, val: 450, size: [3, 6], w: 5, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-d', 2] },
    { id: 'mussel', ix: 24, name: '홍합', months: ALL, tier: 1, val: 200, size: [5, 10], w: 9, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-d', 3] },
    { id: 'manila_clam', ix: 25, name: '바지락', months: ALL, tier: 1, val: 150, size: [3, 5], w: 10, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-e', 2] },
    { id: 'cockle', ix: 26, name: '꼬막', months: ALL, tier: 1, val: 220, size: [3, 5], w: 8, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-e', 3] },
    { id: 'wakame', ix: 27, name: '미역', months: ALL, tier: 1, val: 100, size: [30, 100], w: 9, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-f', 2] },
    { id: 'periwinkle', ix: 28, name: '총알고둥', months: ALL, tier: 1, val: 120, size: [1, 2], w: 10, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-f', 4] },
    { id: 'grass_shrimp', ix: 29, name: '해초새우', months: ALL, tier: 2, val: 400, size: [2, 4], w: 5, col: ['#d8a878', '#f6e0c0'], region: 'spring', own: ['water-life-f', 8] },
    { id: 'abalone', ix: 30, name: '전복', months: ALL, tier: 3, val: 1500, size: [6, 12], w: 3, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-d', 4] },
    { id: 'turban', ix: 31, name: '소라', months: ALL, tier: 2, val: 500, size: [6, 10], w: 6, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-d', 5] },
    { id: 'sea_slater', ix: 32, name: '갯강구', months: ALL, tier: 1, val: 120, size: [2, 4], w: 10, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-d', 6] },
    { id: 'coral', ix: 33, name: '산호', months: ALL, tier: 3, val: 1200, size: [8, 20], w: 3, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-d', 8] },
    { id: 'mantis_shrimp', ix: 34, name: '갯가재', months: ALL, tier: 3, val: 1400, size: [10, 20], w: 3, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-e', 0] },
    { id: 'pen_shell', ix: 35, name: '키조개', months: ALL, tier: 2, val: 700, size: [15, 25], w: 4, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-e', 4] },
    { id: 'cowrie', ix: 36, name: '개오지', months: ALL, tier: 2, val: 600, size: [3, 6], w: 5, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-g', 3] },
    { id: 'nautilus', ix: 37, name: '앵무조개', months: ALL, tier: 4, val: 3500, size: [12, 20], w: 1, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-g', 4] },
    { id: 'horseshoe_crab', ix: 38, name: '투구게', months: ALL, tier: 4, val: 3000, size: [20, 50], w: 1.2, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-g', 5] },
    { id: 'sea_butterfly', ix: 39, name: '바다나비', months: ALL, tier: 3, val: 1300, size: [0.5, 1], w: 2.5, col: ['#d8a878', '#f6e0c0'], region: 'summer', own: ['water-life-g', 7] },
    { id: 'veined_rapa', ix: 40, name: '피뿔고둥', months: ALL, tier: 2, val: 550, size: [8, 14], w: 5, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-e', 5] },
    { id: 'oyster', ix: 41, name: '굴', months: ALL, tier: 1, val: 250, size: [5, 12], w: 8, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-e', 6] },
    { id: 'mud_shrimp', ix: 42, name: '쏙', months: ALL, tier: 2, val: 450, size: [6, 10], w: 5, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-e', 8] },
    { id: 'hard_clam', ix: 43, name: '백합', months: ALL, tier: 2, val: 400, size: [5, 9], w: 6, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-f', 0] },
    { id: 'moon_snail', ix: 44, name: '갯우렁이', months: ALL, tier: 1, val: 230, size: [3, 6], w: 8, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-f', 1] },
    { id: 'tiger_crab', ix: 45, name: '범게', months: ALL, tier: 3, val: 1200, size: [5, 9], w: 3, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-f', 6] },
    { id: 'rock_crab', ix: 46, name: '민꽃게', months: ALL, tier: 1, val: 260, size: [5, 9], w: 8, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-f', 7] },
    { id: 'flower_shrimp', ix: 47, name: '꽃새우', months: ALL, tier: 2, val: 550, size: [8, 15], w: 5, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-g', 1] },
    { id: 'codium', ix: 48, name: '청각', months: ALL, tier: 1, val: 120, size: [10, 30], w: 9, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-g', 0] },
    { id: 'black_coral', ix: 49, name: '해송', months: ALL, tier: 4, val: 3000, size: [20, 60], w: 1, col: ['#d8a878', '#f6e0c0'], region: 'autumn', own: ['water-life-g', 8] },
    { id: 'spoon_worm', ix: 50, name: '개불', months: ALL, tier: 2, val: 500, size: [10, 20], w: 5, col: ['#d8a878', '#f6e0c0'], region: 'winter', own: ['water-life-d', 7] },
    { id: 'snow_crab', ix: 51, name: '대게', months: ALL, tier: 4, val: 3200, size: [20, 40], w: 1.2, col: ['#d8a878', '#f6e0c0'], region: 'winter', own: ['water-life-e', 1] },
    { id: 'sea_lily', ix: 52, name: '바다나리', months: ALL, tier: 3, val: 1400, size: [10, 30], w: 2.5, col: ['#d8a878', '#f6e0c0'], region: 'winter', own: ['water-life-e', 7] },
    { id: 'agar_weed', ix: 53, name: '우뭇가사리', months: ALL, tier: 1, val: 120, size: [10, 20], w: 9, col: ['#d8a878', '#f6e0c0'], region: 'winter', own: ['water-life-f', 3] },
    { id: 'hairy_crab', ix: 54, name: '털게', months: ALL, tier: 2, val: 700, size: [8, 12], w: 5, col: ['#d8a878', '#f6e0c0'], region: 'winter', own: ['water-life-f', 5] },
    { id: 'sea_apple', ix: 55, name: '바다사과', months: ALL, tier: 3, val: 1300, size: [5, 10], w: 3, col: ['#d8a878', '#f6e0c0'], region: 'winter', own: ['water-life-g', 6] },
    { id: 'brittle_star', ix: 56, name: '거미불가사리', months: ALL, tier: 1, val: 250, size: [8, 15], w: 8, col: ['#d8a878', '#f6e0c0'], region: 'winter', own: ['water-life-h', 0] },
    { id: 'sponge', ix: 57, name: '해면', months: ALL, tier: 1, val: 200, size: [5, 15], w: 8, col: ['#d8a878', '#f6e0c0'], region: 'winter', own: ['water-life-h', 1] },
    { id: 'crystal_snail', ix: 58, name: '수정고둥', months: ALL, tier: 4, val: 3500, size: [2, 4], w: 1, col: ['#d8a878', '#f6e0c0'], region: 'winter', own: ['water-life-h', 2] },
  ]);
  // 기존 바다 생물 9종에 제 그림
  [['big_hermit', 'c', 0], ['red_starfish', 'c', 1], ['blue_starfish', 'c', 2], ['anemone', 'c', 3], ['shore_crab', 'c', 4], ['pea_crab', 'c', 5],
    ['gold_urchin', 'c', 6], ['violet_slug', 'c', 7], ['spiny_lobster', 'g', 2]].forEach(([id, sh, i]) => { const r = D.get('sea', id); if (r) r.own = ['water-life-' + sh, i]; });
  D.add('items', D.all('sea').map((s) => ({ id: 'sea:' + s.id, name: s.name, cat: 'sea', val: s.val, stack: 1, ref: s })));
  G.TRENDS.push({ id: 'sea', name: '바다생물', test: (it) => it.cat === 'sea' });

  const LOW = 0.42;
  // 예전 바다생물 20종도 달력 달 대신 지역 계절로 (오너: 봄여름가을겨울로 나눴잖아 / 왜 나오는 월이 있는 거지?)
  // 1년 내내 → 어느 바닷가나, 아니면 달이 두 달 이상 겹치는 계절의 바닷가(없으면 가장 많이 겹치는 곳)에서 1년 내내
  const SEA_SM = { spring: [3, 4, 5], summer: [6, 7, 8], autumn: [9, 10, 11], winter: [12, 1, 2] };
  const seaRegions = (s) => {
    if (s.region) return [s.region];
    if (!s.months || s.months.length >= 12) return Object.keys(SEA_SM);
    const sc = (q) => SEA_SM[q].filter((m) => s.months.includes(m)).length;
    const qs = Object.keys(SEA_SM).filter((q) => sc(q) >= 2);
    return qs.length ? qs : [Object.keys(SEA_SM).sort((a, b) => sc(b) - sc(a))[0]];
  };
  const T = G.tide = {
    regionsOf: seaRegions,
    pools: [], poolsDay: -1,
    low: () => G.time.tide() < LOW,
    // 다음 썰물까지 남은 시간(분) — 신문·안내용
    nextLowMin() { const now = G.time.now() / 60000; for (let m = 0; m < 760; m += 5) { const p = ((now + m) % 745) / 745; if (0.5 + 0.5 * Math.cos(p * Math.PI * 2) < LOW) return m; } return 0; },
    refresh(day) {
      if (T.poolsDay === day || !G.world.map) return;
      T.poolsDay = day; T.pools = [];
      const W = G.world, m = W.map, R = G.rng.stream(G.rng.KEYS.DAY, day, 41);
      // 바닷가 모래 (바다가 남·동·서 어느 쪽이든). 마을마다 3개씩 고르게 — 가을·겨울 바닷가는 옆으로 나 있다
      const T2 = G.TERR, byQ = {};
      for (let y = W.HIGH_ROWS; y < m.h - 1; y++) for (let x = 2; x < m.w - 2; x++) {
        if (W.tile(x, y) !== T2.SAND || W.objAtTile(x, y)) continue;
        if (W.tile(x, y + 1) !== T2.SEA && W.tile(x + 1, y) !== T2.SEA && W.tile(x - 1, y) !== T2.SEA) continue;
        const q = W.seasonAt(x, y); (byQ[q] || (byQ[q] = [])).push([x, y]);
      }
      let k = 0;
      for (const q of ['spring', 'summer', 'autumn', 'winter']) {
        const cand = byQ[q] || [];
        // 바다 생물은 사는 지역 바닷가에서 1년 내내
        const pool = D.all('sea').filter((s) => seaRegions(s).includes(q));
        for (let n = 0, tries = 0; n < 3 && cand.length && tries < 20; tries++) {
          const [x, y] = cand.splice(Math.floor(R() * cand.length), 1)[0];
          if (T.pools.some((p) => Math.abs(p.tx - x) < 4 && Math.abs(p.ty - y) < 4)) continue;
          const sp = R() < 0.8 ? u.pickW(pool, R()) : null; // 20%는 빈 웅덩이
          T.pools.push({ tx: x, ty: y, id: 'tp' + (k++), sp: sp && sp.id, v: R() < 0.06 ? 1 : 0, size: sp ? Math.round(u.lerp(sp.size[0], sp.size[1], R()) * 10) / 10 : 0 });
          n++;
        }
      }
    },
    near(x, y, r) {
      if (!T.low()) return null;
      for (const p of T.pools) { const px = p.tx * TILE + 16, py = p.ty * TILE + 22; if (u.dist(px, py, x, y) < r && p.sp && !G.world.isTaken(p.id)) return p; }
      return null;
    },
    catch(p) {
      const sp = D.get('sea', p.sp), giant = p.v === 1;
      const r = G.collect.record('sea', sp.ix, p.v, p.size);
      const x = { size: giant ? Math.round(p.size * 1.5 * 10) / 10 : p.size, v: p.v, newSp: r.newSp };
      if (G.game.gain('sea:' + sp.id, 1, x, { msg: `${G.josa(G.items.name('sea:' + sp.id, x), '을/를')} 잡았다!` })) {
        G.world.take(p.id); G.emit('eco:caught', { kind: 'sea', ix: sp.ix, v: p.v, size: x.size });
        return true;
      }
      return false;
    },
    // 웅덩이 그리기 (데칼 층)
    draw(ctx, rect, t) {
      const low = T.low(), P = G.art.paint;
      for (const p of T.pools) {
        const x = p.tx * TILE + 16, y = p.ty * TILE + 22;
        if (x < rect.x - 40 || x > rect.x + rect.w + 40 || y < rect.y - 40 || y > rect.y + rect.h + 40) continue;
        if (!low) continue; // 밀물엔 물에 잠겨 안 보인다
        P.blob(ctx, x, y + 2, 15, 7, '#c9a777');
        P.blob(ctx, x, y, 14, 6, '#7fd0e6');
        P.blob(ctx, x - 4, y - 2, 5, 1.6, 'rgba(255,255,255,0.7)');
        if (!p.sp || G.world.isTaken(p.id)) continue;
        const sp = D.get('sea', p.sp), c = sp.col, k = Math.sin(t * 3 + p.tx) * 1.2;
        ctx.save(); ctx.translate(x + k, y - 1);
        if (sp.own && G.itemArt && G.itemArt.own) { ctx.scale(0.5, 0.5); if (G.itemArt.own(ctx, sp.own, 0, 30, 26)) { ctx.restore(); continue; } ctx.scale(2, 2); }
        if (sp.art && G.itemArt && G.itemArt.cell) { ctx.scale(0.42, 0.42); if (G.itemArt.cell(ctx, sp.art, sp.tint || null, 0)) { ctx.restore(); continue; } ctx.setTransform(ctx.getTransform()); ctx.scale(1 / 0.42, 1 / 0.42); }
        if (p.sp === 'hermit_crab') { P.blob(ctx, 1, -2, 4, 3.5, c[1], A_LINE, 1); P.blob(ctx, -3, 0, 2.5, 2, c[0], A_LINE, 1); }
        else if (p.sp === 'starfish') { ctx.fillStyle = c[0]; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.8 : 4.6, a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); }
        else if (p.sp === 'anemone') { for (let i = 0; i < 6; i++) P.blob(ctx, Math.cos(i) * 2.5, Math.sin(i) * 1.5 - 1 + Math.sin(t * 4 + i) * 0.5, 1.2, 2, c[0]); P.blob(ctx, 0, -1, 1.5, 1.2, c[1]); }
        else { P.blob(ctx, 0, -2, 3.5, 3, c[0], A_LINE, 1); for (let i = -2; i <= 2; i++) P.blob(ctx, i * 1.6, 1 + Math.abs(Math.sin(t * 5 + i)), 0.8, 1.6, c[0]); P.blob(ctx, -1.2, -2.5, 0.6, 0.8, '#2d2430'); P.blob(ctx, 1.2, -2.5, 0.6, 0.8, '#2d2430'); }
        ctx.restore();
      }
    },
  };
  const A_LINE = '#5b4636';
  G.on('time:day', (p) => T.refresh(p.day));

  // 아이콘
  const drawIconBase = G.art && G.art.drawIcon;
  if (G.art) G.art.drawIcon = (g, id, t) => {
    if (!id.startsWith('sea:')) return drawIconBase(g, id, t);
    const key = id.slice(4).split('#')[0], sp = D.get('sea', key); if (!sp) return;
    // GPT 새 그림이 있으면 그걸로 (2026-11)
    if (sp.own && G.itemArt && G.itemArt.own) { g.save(); g.translate(16, 16); const ok = G.itemArt.own(g, sp.own, 0, 28, 27); g.restore(); if (ok) return; }
    if (sp.art && G.itemArt && G.itemArt.cell) { g.save(); g.translate(16, 17); const ok = G.itemArt.cell(g, sp.art, sp.tint || null, 0); g.restore(); if (ok) return; }
    const c = sp.col, P = G.art.paint;
    g.save(); g.translate(16, 17);
    if (key === 'hermit_crab') { P.blob(g, 3, -3, 9, 8, c[1], A_LINE, 1.4); g.strokeStyle = '#d9a87a'; g.lineWidth = 1.4; g.beginPath(); g.arc(3, -3, 4, 0, Math.PI * 1.5); g.stroke(); P.blob(g, -6, 3, 5, 4, c[0], A_LINE, 1.3); P.blob(g, -8, 0, 1, 1.4, '#2d2430'); P.blob(g, -5, 0, 1, 1.4, '#2d2430'); }
    else if (key === 'starfish') { g.fillStyle = c[0]; g.strokeStyle = A_LINE; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r + 1); } g.closePath(); g.fill(); g.stroke(); P.blob(g, 0, 1, 2, 2, c[1]); }
    else if (key === 'anemone') { P.rrect(g, -6, 2, 12, 8, 3, c[1], A_LINE, 1.3); for (let i = 0; i < 7; i++) { g.strokeStyle = c[0]; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6 + i * 2, 2); g.quadraticCurveTo(-8 + i * 2.6, -6, -9 + i * 3, -9); g.stroke(); } }
    else if (key === 'shore_crab') { g.strokeStyle = c[0]; g.lineWidth = 2; g.beginPath(); for (const s2 of [-1, 1]) for (let k = 0; k < 3; k++) { g.moveTo(s2 * 6, 2 + k * 2); g.lineTo(s2 * 12, 4 + k * 3); } g.stroke(); for (const s2 of [-1, 1]) P.blob(g, s2 * 9, -5, 3, 2.6, c[1], A_LINE, 1.1); P.blob(g, 0, 1, 8.5, 6, c[0], A_LINE, 1.4); P.blob(g, -2.5, -4.5, 1, 1.5, '#2d2430'); P.blob(g, 2.5, -4.5, 1, 1.5, '#2d2430'); }
    else if (key === 'shrimp') { g.strokeStyle = c[1]; g.lineWidth = 1; g.beginPath(); g.moveTo(9, -4); g.quadraticCurveTo(14, -12, 6, -13); g.moveTo(9, -3); g.quadraticCurveTo(16, -8, 13, -13); g.stroke(); for (let k = 0; k < 5; k++) P.blob(g, 7 - k * 3.2, -2 + k * 1.6, 4 - k * 0.4, 3.4 - k * 0.3, c[0], A_LINE, 1.1); g.fillStyle = c[1]; g.beginPath(); g.moveTo(-8, 5); g.lineTo(-13, 3); g.lineTo(-12, 9); g.closePath(); g.fill(); P.blob(g, 8, -4, 1, 1, '#2d2430'); }
    else if (key === 'sea_urchin') { g.strokeStyle = c[0]; g.lineWidth = 1.4; g.beginPath(); for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); } g.stroke(); P.blob(g, 0, 0, 8, 8, c[1], A_LINE, 1.3); }
    else if (key === 'sea_cucumber') { P.rrect(g, -13, -5, 26, 11, 5.5, c[0], A_LINE, 1.4); for (let k = 0; k < 6; k++) P.blob(g, -9 + k * 3.6, -4.5, 1.2, 1.6, c[1]); }
    else if (key === 'sea_slug') { P.blob(g, 0, 2, 12, 5, c[0], A_LINE, 1.4); P.blob(g, 0, 1, 8, 2, c[1]); for (const x of [8, 10.5]) { g.strokeStyle = c[1]; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, -2); g.lineTo(x + 1, -7); g.stroke(); } for (let k = 0; k < 4; k++) P.blob(g, -9 + k * 1.6, -3 - k * 0.6, 1.4, 2.4, c[1], A_LINE, 0.8); }
    else if (key === 'seahorse') { P.blob(g, 1, -2, 5, 8, c[0], A_LINE, 1.4); P.blob(g, 3, -10, 4.5, 3.5, c[0], A_LINE, 1.3); P.rrect(g, 6, -11, 6, 2.6, 1.3, c[0], A_LINE, 1.1); g.strokeStyle = c[0]; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-1, 5); g.quadraticCurveTo(-4, 13, 2, 12); g.stroke(); P.blob(g, 3, 0, 2.6, 4.5, c[1]); P.blob(g, 3.5, -11, 1, 1, '#2d2430'); }
    else { P.blob(g, 0, -4, 9, 8, c[0], A_LINE, 1.4); for (let i = -3; i <= 3; i++) { g.strokeStyle = c[0]; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(i * 2, 3); g.quadraticCurveTo(i * 3, 8, i * 3.4 + 1, 11); g.stroke(); } P.blob(g, -3, -4, 1.6, 2, '#2d2430'); P.blob(g, 3, -4, 1.6, 2, '#2d2430'); P.blob(g, 0, -9, 3, 1.4, c[1]); }
    g.restore();
  };

  G.modules.add('tide');
})(globalThis.G);
