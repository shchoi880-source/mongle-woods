// 이웃 집 구경 (11차 회의 결정 2): 이웃 집 문을 두드리면 들어가 볼 수 있다. 이웃마다 성격에 맞게 꾸민 방
// 집에 있으면(집에 있는 시간·잠자는 시간) 안에서 만나 이야기할 수 있고, 자고 있으면 쌔근쌔근
(function (G) {
  'use strict';
  const TILE = G.C.TILE, A = G.art;
  const VH = G.villaHome = { inside: false, id: null };
  const W = 9, H = 7, WALL = 2;
  // [가구, x, y, 색, 회전]
  const ROOMS = {
    ddalang: { wall: '#ffe6ee', wall2: '#ffd1e0', floor: ['#f6dcc0', '#efd0b0'], items: [['bed', 0, 2, 0], ['rug', 3, 4, 0], ['teddy', 2, 2, 0], ['floorlamp', 8, 2, 0], ['radio', 7, 2, 0], ['cake', 5, 2, 0], ['plant', 0, 6, 0], ['cushion', 4, 4, 0]] },
    sogeum: { wall: '#dfeef8', wall2: '#c8e2f2', floor: ['#cfe0e8', '#c2d6e0'], items: [['bed', 0, 3, 1], ['aquarium', 0, 2, 0], ['desk', 6, 2, 0], ['globe', 8, 4, 0], ['shelf', 3, 2, 0], ['clock', 5, 2, 0], ['crate', 0, 6, 0], ['chair', 6, 3, 2]] },
    lime: { wall: '#eef8e4', wall2: '#dff0d0', floor: ['#e8dcc8', '#e0d2bc'], items: [['bed', 0, 3, 2], ['sofa', 3, 2, 2], ['plant', 0, 2, 0], ['tree_pot', 8, 2, 0], ['starlamp', 2, 2, 2], ['rug', 3, 4, 2], ['wardrobe', 6, 2, 2], ['plant', 8, 6, 0]] },
    jjongal: { wall: '#fff2d8', wall2: '#ffe6b8', floor: ['#e8c494', '#dfb888'], items: [['bed', 8, 3, 0], ['desk', 0, 2, 0], ['chair', 1, 3, 0], ['radio', 3, 2, 3], ['tv', 4, 2, 3], ['shelf', 6, 2, 0], ['globe', 8, 2, 0], ['crate', 8, 6, 0]] },
    hotteok: { wall: '#f8e0d0', wall2: '#f0ccb8', floor: ['#d9a877', '#cf9c6a'], items: [['bed', 8, 3, 1], ['fireplace', 3, 2, 0], ['fridge', 0, 2, 2], ['stove', 1, 2, 0], ['table', 4, 4, 0], ['chair', 3, 4, 0], ['chair', 5, 4, 0], ['bench', 7, 2, 0]] },
    mungchi: { wall: '#fff6dc', wall2: '#ffecc0', floor: ['#f2dcb8', '#ead2aa'], items: [['bed', 0, 2, 3], ['cushion', 3, 3, 3], ['cushion', 5, 4, 1], ['rug', 3, 4, 3], ['teddy', 8, 2, 3], ['lamp', 2, 2, 3], ['plant', 8, 6, 0]] },
    mongsil: { wall: '#e8e0ff', wall2: '#d8ccff', floor: ['#e6def4', '#ddd4ee'], items: [['bed', 8, 2, 4], ['starlamp', 7, 2, 4], ['piano', 0, 2, 0], ['rug', 3, 4, 4], ['cushion', 4, 4, 4], ['floorlamp', 3, 2, 4], ['globe', 0, 6, 0]] },
    danchu: { wall: '#e4ecf4', wall2: '#d2dce8', floor: ['#c8d2dc', '#bec8d4'], items: [['bed', 8, 3, 1], ['desk', 0, 2, 0], ['chair', 1, 3, 0], ['clock', 3, 2, 0], ['shelf', 4, 2, 0], ['wardrobe', 7, 2, 1], ['bathtub', 7, 5, 1], ['plant', 0, 6, 0]] },
    bongbong: { wall: '#fff6d6', wall2: '#ffecb0', floor: ['#e8d8b0', '#e0cea4'], items: [['bed', 0, 2, 3], ['plant', 3, 2, 0], ['tree_pot', 8, 2, 0], ['table', 4, 4, 0], ['chair', 3, 4, 0], ['rug', 5, 5, 2], ['fridge', 7, 2, 0]] },
    bogeul: { wall: '#e0f2f6', wall2: '#cbe8ee', floor: ['#f0e2c0', '#e8d8b4'], items: [['bed', 8, 3, 0], ['aquarium', 0, 2, 0], ['globe', 2, 2, 0], ['rug', 3, 4, 1], ['shelf', 5, 2, 0], ['lamp', 7, 2, 0]] },
    dodam: { wall: '#f6e2cc', wall2: '#ecd2b4', floor: ['#c89a6a', '#bf905e'], items: [['bed', 8, 3, 3], ['fireplace', 3, 2, 0], ['cushion', 4, 4, 1], ['cushion', 5, 4, 3], ['tv', 0, 2, 0], ['teddy', 7, 2, 0]] },
    sobok: { wall: '#e4e8f4', wall2: '#d4daec', floor: ['#b8aa98', '#ae9f8c'], items: [['bed', 8, 3, 4], ['shelf', 0, 2, 0], ['shelf', 1, 2, 0], ['desk', 3, 2, 0], ['starlamp', 5, 2, 4], ['globe', 6, 2, 0], ['clock', 7, 2, 0]] },
    sappun: { wall: '#eef6e0', wall2: '#e0eccc', floor: ['#d8c8a8', '#cfbe9c'], items: [['bed', 0, 2, 2], ['plant', 3, 2, 0], ['tree_pot', 8, 2, 0], ['flower_can', 6, 2, 0], ['rug', 4, 4, 2], ['sakura_pot', 2, 5, 0]] },
    boksul: { wall: '#f8ecd8', wall2: '#f0dcbc', floor: ['#d9b48a', '#cfa97e'], items: [['bed', 8, 3, 1], ['cushion', 3, 4, 1], ['cushion', 5, 4, 3], ['teddy', 0, 2, 1], ['crate', 2, 2, 0], ['table', 4, 2, 0]] },
    mongdol: { wall: '#e4f0f4', wall2: '#d0e6ee', floor: ['#ece0c4', '#e4d6b8'], items: [['bed', 8, 3, 1], ['melon_cushion', 3, 4, 0], ['aquarium', 0, 2, 0], ['parasol', 6, 2, 0], ['hammock', 2, 2, 0]] },
    allok: { wall: '#fff4d0', wall2: '#ffe8a8', floor: ['#e8d4a8', '#e0c89c'], items: [['bed', 0, 2, 3], ['radio', 3, 2, 3], ['desk_fan', 5, 2, 0], ['surfboard', 8, 2, 0], ['rug', 4, 4, 3], ['shell_lamp', 7, 2, 0]] },
    totol: { wall: '#f4e2c8', wall2: '#e8d0ac', floor: ['#b88a5e', '#ae8054'], items: [['bed', 8, 3, 3], ['acorn_chair', 3, 3, 0], ['apple_basket', 0, 2, 0], ['maple_pot', 5, 2, 0], ['crate', 1, 2, 0], ['table', 4, 4, 0]] },
    bamtol: { wall: '#e0d8ec', wall2: '#cfc4e0', floor: ['#a8987e', '#9e8e74'], items: [['bed', 8, 3, 4], ['pumpkin_lamp', 2, 2, 0], ['book_stack', 4, 2, 0], ['rocking_chair', 6, 3, 0], ['starlamp', 0, 2, 4], ['rug', 3, 4, 4]] },
    pogeun: { wall: '#f6ece0', wall2: '#ecdcc8', floor: ['#c8b8a0', '#bead94'], items: [['bed', 8, 3, 0], ['fireplace', 3, 2, 0], ['yarn_basket', 1, 2, 0], ['cocoa_table', 6, 4, 0], ['rug', 4, 4, 5], ['woodpile', 0, 5, 0]] },
    hayang: { wall: '#e8eef8', wall2: '#d6e0f0', floor: ['#c0c8d4', '#b6bfcc'], items: [['bed', 8, 3, 1], ['sled', 0, 2, 0], ['snowman_doll', 3, 2, 0], ['star_tree', 5, 2, 0], ['cocoa_table', 6, 4, 0]] },
  };
  let RW = W * TILE, RH = H * TILE, ox = 0, oy = 0, PXr = 2, saved = null, guest = null;
  const form = (id) => G.house.FORMS.find((f) => f.id === id);
  const fpOf = (it) => { const f = form(it[0]); return { w: f.w, h: f.h }; };
  function layout() { const cv = G.game.canvas(); PXr = Math.min(G.cam.PX * 1.25, cv.width / (RW + 40), cv.height / (RH + 150)); ox = (cv.width / PXr - RW) / 2; oy = (cv.height / PXr - RH) / 2 - 10; }

  VH.enter = async (id) => {
    const N = G.npc, n = N.get(id), v = N.VILLAGERS[id]; if (!ROOMS[id] || !v) return;
    const act = N.activity(n) || {}, home = act.act === 'home' || act.act === 'sleep';
    if (!N.st[id].met) { await G.ui.say([{ who: 'sys', text: `${v.name}의 집이에요. 아직 인사하지 못한 이웃이라 문을 두드리기 조심스러워요.` }]); return; }
    G.audio.sfx('tap'); await G.ui.say([{ who: 'sys', text: home ? (act.act === 'sleep' ? `똑똑… 안에서 쌔근쌔근 소리가 나요. 살금살금 들어가 볼까요?` : `똑똑! 「들어와~!」 ${v.name}의 목소리예요.`) : `똑똑… ${v.name}은 밖에 나가 있어요. 문이 열려 있네요. 살짝 구경해 볼까요?` }]);
    const pl = G.player; saved = { x: pl.x, y: pl.y }; if (G.ranch) G.ranch.dismount(); G.fishing.cancel(true);
    VH.inside = true; VH.id = id;
    // 집에 있으면 안에서 만난다 (자는 중이면 침대 옆)
    guest = home ? { id, kind: 'npc', species: v.species, look: v.look, x: 4.5 * TILE, y: 5 * TILE, dir: 0, seed: 1, sleep: act.act === 'sleep', walk: 0, moving: false, villager: true, name: v.name } : null;
    // 자는 중이면 침대(없으면 깔개)에 눕는다 (오너: 서서 자면서 나를 쳐다본다 ㅋㅋ)
    if (guest && guest.sleep) { const bed = ROOMS[id].items.find((it) => it[0] === 'bed') || ROOMS[id].items.find((it) => it[0] === 'rug'); if (bed) { const f = form(bed[0]); guest.bed = bed; guest.x = (bed[1] + f.w / 2) * TILE; guest.y = (bed[2] + f.h / 2) * TILE; } }
    pl.x = (W / 2) * TILE; pl.y = RH - 8; pl.dir = 2;
    G.game.mover = move; G.scene.push('vhome'); G.audio.sfx('open');
    G.emit('npc:visit', { id });
  };
  VH.exit = () => { const pl = G.player; VH.inside = false; G.game.mover = null; if (saved) { pl.x = saved.x; pl.y = saved.y + 8; } pl.dir = 0; if (G.game.unstick) G.game.unstick(); G.scene.pop(); G.audio.sfx('close'); G.ui.refreshHud(); };
  function blocked(x, y) {
    for (const it of ROOMS[VH.id].items) { const f = form(it[0]); if (!f || f.layer === 'rug') continue; const b = fpOf(it); if (x > it[1] * TILE - 4 && x < (it[1] + b.w) * TILE + 4 && y > it[2] * TILE + 2 && y < (it[2] + b.h) * TILE + 6) return true; }
    if (guest && !guest.bed && Math.hypot(x - guest.x, y - guest.y) < 14) return true;
    return false;
  }
  function move(e, dx, dy) {
    const free = (x, y) => !(x < e.r || x > RW - e.r || y < WALL * TILE + 6 || y > RH + 14 || (y > RH - 2 && Math.abs(x - (W / 2) * TILE) > 14) || blocked(x, y));
    if (free(e.x + dx, e.y)) e.x += dx;
    if (free(e.x, e.y + dy)) e.y += dy;
  }
  function target() {
    const pl = G.player, D4 = [[0, 1], [-1, 0], [0, -1], [1, 0]], [dx, dy] = D4[pl.dir], fx = pl.x + dx * 24, fy = pl.y + dy * 24 - 4;
    if (guest && Math.hypot(fx - guest.x, fy - guest.y) < (guest.bed ? 30 : 22)) return { guest };
    for (const it of ROOMS[VH.id].items) { const f = form(it[0]); if (!f || f.layer === 'rug') continue; const b = fpOf(it); if (fx > it[1] * TILE - 4 && fx < (it[1] + b.w) * TILE + 4 && fy > it[2] * TILE - 6 && fy < (it[2] + b.h) * TILE + 10) return { it, f }; }
    return null;
  }
  const LOOKS = { sappun: '창가에 들꽃이 한 다발 꽂혀 있어요. 방 안이 숲처럼 조용해요.', boksul: '바닥에 막대기 수집품이 크기순으로 줄 서 있어요. 제일 긴 건 「보물 1호」래요.', mongdol: '어디에 앉아도 푹신해요. 해먹에는 몽돌 모양으로 눌린 자국이 있어요.', allok: '벽에 노래 가사 종이가 잔뜩 붙어 있어요. 「짹짹」이 백 번쯤 적혀 있어요.', totol: '탐험대 지도가 벽에 붙어 있어요. 엑스 표시마다 「버섯?」이라고 적혀 있어요.', bamtol: '천장에 거꾸로 매달리는 봉이 있어요. 창가엔 별자리 그림이 놓여 있어요.', pogeun: '털실 뭉치가 바구니 가득해요. 벽난로 앞이 세상에서 제일 따뜻한 자리예요.', hayang: '현관에 달리기 기록표가 붙어 있어요. 기록이 매일 조금씩 빨라져요.', bongbong: '창가마다 꽃 화분이 놓여 있어요. 식탁 위엔 상추가 한 바구니 있어요.', bogeul: '어항 옆에 크기별로 줄 세운 조개껍데기가 있어요. 제일 큰 건 「보물 1호」래요.', dodam: '방구석마다 도토리가 숨겨져 있어요. 아마 도담도 다 기억하지는 못할 거예요.', sobok: '천장까지 닿는 책장에 별자리 책이 빼곡해요. 책상 위엔 관측 일지가 펼쳐져 있어요.', ddalang: '방울이 잔뜩 달린 분홍 방이에요. 곰돌이 인형 귀에도 방울이 달려 있어요.', sogeum: '어항 옆 책상 위에 「강물 연구 일지 제37권」이 펼쳐져 있어요.', lime: '화분마다 이름표가 붙어 있어요. 「코코」「봄이」「흥칫이」….', jjongal: '책상 위에 쓰다 만 쫑알 일보 원고가 수북해요.', hotteok: '벽난로 옆에 아령 대신 고구마 두 개가 놓여 있어요.', mungchi: '방석이 여기저기… 어디든 누울 수 있는 방이에요.', mongsil: '천장에 구름 모빌이 빙글빙글 돌아요.', danchu: '모든 물건이 자로 잰 듯 반듯하게 놓여 있어요.' };
  async function act() {
    const tg = target(), pl = G.player;
    if (!tg) { if (pl.y > RH - 30) VH.exit(); else { pl.squash = 0.12; G.audio.sfx('bump'); } return; }
    if (tg.guest) {
      if (guest.sleep) { await G.ui.say([{ who: 'sys', text: `${guest.name}이(가) 새근새근 자고 있어요. 깨우지 말고 살짝 나가요.` }]); return; }
      const n = G.npc.get(VH.id); n.talking = true; try { await G.npc.villagerTalk(n); } finally { n.talking = false; } return;
    }
    G.audio.sfx('tap');
    await G.ui.say([{ who: 'sys', text: tg.it === ROOMS[VH.id].items[0] && LOOKS[VH.id] ? LOOKS[VH.id] : `${tg.f.name}이에요. ${G.npc.VILLAGERS[VH.id].name}이(가) 아끼는 것 같아요.` }]);
  }

  G.scene.define('vhome', {
    world: false, opaque: true,
    enter() { layout(); G.ui.refreshHud(); },
    resume() { layout(); },
    update(dt) {
      const t = G.game.t;
      G.game.updatePlayer(dt); G.game.updateKongal(dt, t); G.game.updateFx(dt);
      G.ui.updateDialog(dt); G.ui.drawStick(G.input.stick);
      if (G.audio.music) G.audio.music.update();
      if (G.player.y > RH + 8) { VH.exit(); return; }
      if (guest && !guest.sleep) guest.dir = G.npc.faceDir(G.player.x - guest.x, G.player.y - guest.y);
      const tg = target();
      if (G.ui.dialogOpen() || G.ui.open) G.ui.setAction('✋', '', '');
      else if (tg && tg.guest) G.ui.setAction(guest.sleep ? '💤' : '💬', guest.sleep ? '쉿' : '말 걸기', guest.name);
      else if (tg) G.ui.setAction('🔍', '보기', tg.f.name);
      else G.ui.setAction('🚪', G.player.y > RH - 30 ? '나가기' : '', '');
    },
    draw(ctx) { draw(ctx, G.game.t); },
    input(ev) {
      if (G.ui.modalInput(ev)) return true;
      if (G.ui.dialogInput(ev)) return true;
      if (ev.type === 'menu') { G.ui.notebook(); return true; }
      if (ev.type === 'act') { act(); return true; }
      if (ev.type === 'back') { VH.exit(); return true; }
      return false;
    },
  });
  function draw(ctx, t) {
    const cv = G.game.canvas(), R0 = ROOMS[VH.id], P = A.paint, L = '#5b4636', wallH = WALL * TILE;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#2e2838'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(PXr, 0, 0, PXr, ox * PXr, oy * PXr);
    P.rrect(ctx, -8, -12, RW + 16, wallH + 12, [14, 14, 0, 0], R0.wall, L, 2);
    for (let x = 0; x < RW; x += 24) { ctx.fillStyle = R0.wall2; ctx.fillRect(x + 4, -6, 12, wallH - 4); }
    G.scenery?.material(ctx, 'paper', [0, -6, RW, wallH + 6], 0.45, 'multiply');
    P.rrect(ctx, RW / 2 - 26, 6, 52, 30, 6, '#bfe6f5', L, 1.6); ctx.fillStyle = L; ctx.fillRect(RW / 2 - 1, 6, 2, 30); ctx.fillRect(RW / 2 - 26, 20, 52, 2);
    ctx.save(); ctx.beginPath(); ctx.rect(-8, wallH, RW + 16, RH - wallH + 8); ctx.clip();
    for (let y = wallH; y < RH + 8; y += 16) { ctx.fillStyle = ((y - wallH) / 16) % 2 ? R0.floor[0] : R0.floor[1]; ctx.fillRect(-8, y, RW + 16, 16); }
    G.scenery?.material(ctx, 'paper', [-8, wallH, RW + 16, RH - wallH + 8], 0.48, 'multiply');
    ctx.restore(); ctx.strokeStyle = L; ctx.lineWidth = 2; ctx.strokeRect(-8, wallH, RW + 16, RH - wallH + 8);
    P.rrect(ctx, (W / 2) * TILE - 16, RH - 4, 32, 14, 5, '#9fd0a8', L, 1.3);
    // 가구 (러그 먼저) + 이웃 + 나 y정렬
    const draws = [];
    for (const it of R0.items) { const f = form(it[0]); if (!f) continue; const d = () => { ctx.save(); ctx.translate(it[1] * TILE, it[2] * TILE); G.house.drawFurn(ctx, { f: it[0], c: it[3] || 0, r: 0 }, f.w, f.h); ctx.restore(); }; if (f.layer === 'rug') d(); else draws.push({ sy: (it[2] + f.h) * TILE - 2, d }); }
    if (guest && guest.bed) {
      // 누워서 자기: 침대 위에 옆으로 눕히고 이불을 덮는다. 숨 쉴 때마다 살짝 들썩
      draws.push({ sy: (guest.bed[2] + form(guest.bed[0]).h) * TILE, d: () => {
        // 세로 침대: 머리는 베개 위, 몸은 이불 속. 이불이 숨 쉴 때마다 살짝 들썩
        const f = form(guest.bed[0]), bx = guest.bed[1] * TILE, by = guest.bed[2] * TILE, bw = f.w * TILE, bh = f.h * TILE;
        const breath = Math.sin(t * 1.6);
        ctx.save(); ctx.beginPath(); ctx.rect(bx - 6, by - 30, bw + 12, bh * 0.5 + 30); ctx.clip();
        ctx.translate(bx + bw / 2, by + bh * 0.62); ctx.scale(0.62, 0.62);
        A.actor.draw(ctx, Object.assign({}, guest, { x: 0, y: 0, dir: 0, moving: false }), 0);
        ctx.restore();
        const top = by + bh * 0.36 - breath * 0.8;
        A.paint.rrect(ctx, bx + 2, top, bw - 4, by + bh - top - 3, 6, guest.bed[0] === 'bed' ? G.house.COLS[guest.bed[3] || 0] : 'rgba(255,240,220,0.95)', '#5b4636', 1.2);
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(bx + 5, top + 3, bw - 10, 3);
        guest.zl = bx > RW / 2; guest.zx = guest.zl ? bx - 6 : bx + bw - 2; guest.zy = by + 4;
        const k = (t * 0.5) % 1; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#8a7aa8'; ctx.font = G.fontPx(9 + k * 5); ctx.fillText('Z', guest.zx + (guest.zl ? -6 - k * 10 : 4 + k * 10), guest.zy - 6 - k * 18); ctx.font = G.fontPx(8); ctx.fillText('z', guest.zx, guest.zy + 2); ctx.globalAlpha = 1;
      } });
    } else if (guest) draws.push({ sy: guest.y, d: () => { A.actor.draw(ctx, guest, t); } });
    draws.push({ sy: G.player.y, d: () => G.game.drawPlayer(ctx, t) });
    draws.sort((a, b) => a.sy - b.sy); for (const r of draws) r.d();
    // 이름표
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const v = G.npc.VILLAGERS[VH.id], label = `🏠 ${v.name}의 집`, s = Math.min(2, G.cam.PX);
    ctx.font = G.fontPx(14 * s); const tw = ctx.measureText(label).width + 26 * s, by = Math.max(8, (oy - 12) * PXr - 34 * s);
    ctx.fillStyle = 'rgba(255,250,241,0.94)'; ctx.beginPath(); ctx.roundRect(cv.width / 2 - tw / 2, by, tw, 26 * s, 12); ctx.fill();
    ctx.fillStyle = '#5b4636'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, cv.width / 2, by + 13 * s);
  }
  G.modules.add('villahome');
})(globalThis.G);
