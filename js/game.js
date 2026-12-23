// 게임: 카메라, 플레이어, 렌더 파이프라인, 상호작용, 씬(title·create·town), 첫날 흐름, 부팅
(function (G) {
  'use strict';
  const u = G.u, TILE = G.C.TILE, A = G.art;
  const DIRS = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  let cv, ctx, DPR = 1;

  // ---------- 카메라 ----------
  const cam = G.cam = {
    x: 0, y: 0, w: 0, h: 0, PX: 2, T: 11,
    resize() {
      DPR = Math.min(globalThis.devicePixelRatio || 1, 2);
      const cw = innerWidth, ch = innerHeight;
      cv.width = Math.round(cw * DPR); cv.height = Math.round(ch * DPR);
      cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      const short = Math.min(cw, ch);
      // 짧은 변에 보이는 타일 수 T (세로 폰 11 / 가로 폰 9.5 / PC 12 / 태블릿 13)
      let T = short >= 700 ? (Math.max(cw, ch) > 1100 ? 12 : 13) : (ch > cw ? 11 : 9.5);
      T *= G.settings.get('view') || 1;
      cam.T = T;
      cam.PX = Math.max(0.5, Math.round((short * DPR) / (T * TILE) / 0.25) * 0.25);
      A.PX = cam.PX;
      cam.w = cv.width / cam.PX; cam.h = cv.height / cam.PX;
      G.emit('cam:px', { PX: cam.PX });
    },
    follow(x, y, dt, snap) {
      const m = G.world.map;
      let tx = x - cam.w / 2, ty = y - cam.h / 2 - 16;
      tx = u.clamp(tx, 0, m.w * TILE - cam.w); ty = u.clamp(ty, G.world.highOpen() ? 0 : (G.world.HIGH_ROWS - 8) * TILE, m.h * TILE - cam.h);
      if (snap) { cam.x = tx; cam.y = ty; return; }
      const k = 1 - Math.exp(-dt * 6);
      cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
    },
    rect() { return { x: cam.x, y: cam.y, w: cam.w, h: cam.h }; },
    toWorld(cx, cy) { return { x: cam.x + cx * DPR / cam.PX, y: cam.y + cy * DPR / cam.PX }; },
  };

  // ---------- 플레이어 ----------
  const pl = {
    kind: 'player', species: 'human', x: 0, y: 0, dir: 0, r: 9.6, walk: 0, moving: false, mode: 'walk', seed: 0,
    look: { skin: 0, hair: 0, hairC: 0, shirt: 0 }, name: '', town: '', tools: ['hand'], tool: 'hand',
    swing: 0, busy: 0, hold: null, holdT: 0, squash: 0, stepT: 0, idleT: 0,
    up: {}, // 도구 업그레이드 {net, rod, axe, can}
    unlocks: {}, // 축제 꾸미기 잠금 해제 {'hat13': 1, ...}
    hasTool(t) { return this.tools.includes(t); },
    giveTool(t) { if (!this.tools.includes(t)) this.tools.push(t); G.save.mark('tool'); G.ui.refreshHud(); },
    setTool(t) { if (!this.hasTool(t)) return; this.tool = t;
      if (t === 'net') G.events.tip('net', '잠자리채를 들고 천천히 걸으면 곤충이 덜 놀라요. 가까이서 노란 버튼!', '잠자리채를 들고 걸으면 곤충이 덜 놀라요. 가까이서 Space!');
      if (t === 'rod') G.events.tip('rod', '낚싯대: 물 쪽을 보고 노란 버튼으로 던져요. 찌가 「풍덩!」 잠기면 다시 눌러요.', '낚싯대: 물 쪽을 보고 Space로 던져요. 찌가 「풍덩!」 잠기면 다시 Space!'); G.fishing.cancel(true); G.ui.refreshHud(); G.save.mark('tool'); },
    nextTool() { const i = this.tools.indexOf(this.tool); this.setTool(this.tools[(i + 1) % this.tools.length]); G.audio.sfx('tap'); },
  };
  G.player = pl;
  G.save.section('player', {
    v: 2,
    def: () => ({ x: 0, y: 0, dir: 0, look: { skin: 0, hair: 0, hairC: 0, shirt: 0 }, name: '', town: '', tools: ['hand'], tool: 'hand', ring: [], up: {}, unlocks: {} }),
    get: () => ({ x: Math.round(pl.x), y: Math.round(pl.y), dir: pl.dir, look: pl.look, name: pl.name, town: pl.town, tools: pl.tools, tool: pl.tool, ring: pl.ring || [], up: pl.up || {}, unlocks: pl.unlocks || {} }),
    set: (d) => { Object.assign(pl, { x: d.x, y: d.y, dir: d.dir, look: d.look, name: d.name, town: d.town, tools: d.tools, tool: d.tool, ring: d.ring, up: d.up || {}, unlocks: d.unlocks || {} }); },
    // v1 → v2: 도구 즐겨찾기(ring) 필드 추가 (마이그레이션 시험 1건, r2-제작범위 M-a)
    migrate: { 1: (d) => Object.assign({}, d, { ring: (d.tools || []).slice(0, 8) }) },
  });
  // 메타
  const meta = { seed: 0, created: 0, genVer: 1 };
  G.save.section('meta', { v: 1, def: () => ({ seed: 0, created: 0, genVer: 1, name: '', town: '' }), get: () => Object.assign({}, meta, { name: pl.name, town: pl.town }), set: (d) => Object.assign(meta, d) });

  // ---------- 콩알 (모자 위) ----------
  const kg = { ox: 0, oy: 0, sx: { x: 0, v: 0 }, sy: { x: 0, v: 0 }, jump: 0, jv: 0, ear: false, blink: 1, sleep: false, lastLine: 0, say: null, sayT: 0, sniff: 0 };
  function kongalReact(kind) {
    if (kind === 'jump') { kg.jv = 160; G.audio.sfx('kongal'); }
    G.emit('kongal:react', { kind });
  }
  function kongalSay(text) { kg.say = text; kg.sayT = 2.2; }

  // ---------- 게임 상태 ----------
  const GM = G.game = { t: 0, started: false, target: null, drops: [], fx: [], held: null };

  // 바닥에 떨어진 물건 (나무 흔들기 등)
  function dropItem(id, x, y, n = 1) {
    const d = { id, x, y, n, vy: -90, h: 30, t: 0, key: 'drop' + Math.random().toString(36).slice(2, 8) };
    GM.drops.push(d); G.world.state.drops = GM.drops.map((e) => ({ id: e.id, x: e.x, y: e.y, n: e.n, key: e.key }));
    G.save.mark('drop');
  }

  GM.dropItem = (id, x, y, n) => dropItem(id, x, y, n);

  // 아이템 얻기 공통 흐름: 가방 확인 → 들어 올리기 연출 → 도감 → 토스트
  const gainCount = {};
  GM.gain = (id, n, x, opt = {}) => {
    if (!G.inv.canFit(id, x, n)) {
      if (!opt.quiet) {
        G.audio.sfx('error');
        G.ui.toast('가방이 꽉 찼어요! 가판대에서 팔거나, 집 앞에서 📦 보관함에 넣어요.', { icon: '🎒', ms: 3200 });
      }
      return false;
    }
    G.inv.add(id, n, x);
    if (!opt.quiet) {
      const it = G.items.get(id);
      gainCount[id] = (gainCount[id] || 0) + 1;
      const short = gainCount[id] >= 10 && !(x && (x.newSp || x.v));
      // 도구를 든 채 얻으면 손에 들어 보이는 동작을 생략한다.
      if (!opt.keepTool && pl.tool === 'hand') {
        pl.hold = { id, x }; pl.holdT = short ? 0.4 : 1.2; pl.busy = Math.max(pl.busy, short ? 0.35 : 0.9);
        pl.dir = 0; // 손에 들어 보일 때만 앞을 본다. 낚싯대·채를 든 채면 보던 방향 그대로 (오너: 낚시 끝나면 자꾸 돌려야 한다)
      }
      G.ui.itemPop(id, x, opt.msg, short);
      if (opt.sfx !== false) G.audio.sfx(it && it.ref && it.ref.tier >= 3 || (x && x.v) ? 'rare' : opt.sfx || 'pickup');
    }
    G.emit('item:gain', { id, n, src: opt.src });
    return true;
  };

  // ---------- 대상 선택 (액션 버튼 우선순위) ----------
  function front(d) { const [dx, dy] = DIRS[pl.dir]; return { x: pl.x + dx * d, y: pl.y + dy * d }; }
  // 친구 마을(손님)에서는 구경·채집만: 나무·땅·건물·텃밭·목장은 주인 것
  const GUEST_BLOCK = new Set(['ranch', 'farm', 'chop', 'rockhit', 'dig', 'lantern', 'museum', 'board', 'tent', 'mailbox', 'house', 'postoffice', 'stall', 'snowman', 'rock']);
  function findTarget() {
    const t0 = findTargetRaw();
    if (G.net && G.net.guest && GUEST_BLOCK.has(t0.kind)) return { kind: 'guestno', icon: '👀', label: '구경', name: t0.name };
    return t0;
  }
  function findTargetRaw() {
    const f = front(20);
    // 0) 함께 노는 친구 → 선물 주기
    const fr = G.net && G.net.active && (G.net.near(f.x, f.y, 26) || G.net.near(pl.x, pl.y, 22));
    if (fr) return { kind: 'friend', ref: fr, icon: '🎁', label: '선물 주기', name: fr.name };
    // 1) 주민·NPC
    const n = G.npc.near(f.x, f.y, 30) || G.npc.near(pl.x, pl.y, 26);
    if (n) return { kind: 'npc', ref: n, icon: '💬', label: '말 걸기', name: n.name };
    // 2) 바닥 물건·조개
    for (const d of GM.drops) if (u.dist(d.x, d.y, f.x, f.y) < 22 || u.dist(d.x, d.y, pl.x, pl.y) < 18) return { kind: 'drop', ref: d, icon: '🤲', label: '줍기', name: G.items.name(d.id) };
    for (const s of G.world.state.shells) {
      if (G.world.isTaken(s.id)) continue;
      const sx = s.tx * TILE + 16, sy = s.ty * TILE + 18;
      if (u.dist(sx, sy, f.x, f.y) < 22 || u.dist(sx, sy, pl.x, pl.y) < 18) return { kind: 'shell', ref: s, icon: '🤲', label: '줍기', name: G.items.name(s.item) };
    }
    // 2.2) 마당에 놓은 가구 → 치우기
    if (G.yard) { const yo = G.yard.at(Math.floor(f.x / TILE), Math.floor(f.y / TILE)); if (yo) return { kind: 'yard', ref: yo, icon: '🎒', label: '치우기', name: G.items.name('furn:' + yo.f, { c: yo.c }) }; }
    // 2.3) 목장
    const rk = G.ranch.target(f.x, f.y, pl.x, pl.y);
    if (rk) return rk;
    // 2.4) 텃밭
    const fm = G.farm.target(f.x, f.y) || G.farm.target(pl.x, pl.y);
    if (fm) return fm;
    // 2.5) 썰물 때 조수 웅덩이 생물 (맨손으로 잡는다 — 어떤 도구를 들고 있어도)
    const tp = G.tide.near(f.x, f.y, 26) || G.tide.near(pl.x, pl.y, 22);
    if (tp) return { kind: 'pool', ref: tp, icon: '🦀', label: '잡기', name: '조수 웅덩이' };
    // 2.6) 건물·등불 기둥·게시판: 도구를 들고 있어도 먼저 (오너 제보: 등불 앞인데 원이 안 생긴다 — 잠자리채를 들고 있으면 등불을 못 봤다)
    const so = objAhead();
    if (so && STRUCT.has(so.kind)) { const r = objTarget(so); if (r) return r; }
    // 2.7) 조랑말을 타고 있으면 도구 대신 내리기 (봇 플레이 테스트: 도구를 들고 있으면 내릴 방법이 없었다)
    if (G.ranch.st.riding) return { kind: 'none', icon: '🐴', label: '내리기', name: '' };
    // 3) 도구별
    // 잠자리채·낚싯대를 들고도 나무 앞이면 흔들 수 있게 (봇 플레이 테스트: 첫 도구가 이 둘뿐이라 「나무 흔들기」 할 일을 못 깼다)
    const treeAhead = () => { const o = objAhead(); return o && (o.kind === 'tree' || o.kind === 'fruit' || o.kind === 'pine' || o.kind === 'bigoak') ? objTarget(o) : null; };
    if (pl.tool === 'net') { const b = G.eco.nearest('bug', f.x, f.y, 56); if (!b) { const tr = treeAhead(); if (tr) return tr; } return { kind: 'net', ref: b, icon: 'tool:net', label: '휘두르기', name: b && b.fade > 0.5 ? b.sp.name : '' }; }
    if (pl.tool === 'rod') {
      if (G.fishing.state !== 'idle') return { kind: 'rod', icon: 'tool:rod', label: G.fishing.state === 'reel' ? '영차!' : G.fishing.state === 'bite' ? '당기기!' : '거두기' };
      const water = waterAhead();
      if (!water) { const tr = treeAhead(); if (tr) return tr; }
      return { kind: 'rod', icon: 'tool:rod', label: '던지기', name: water ? ({ river: '강', pond: '연못', sea: '바다' })[water] : '' };
    }
    const ft = { x: Math.floor(f.x / TILE), y: Math.floor(f.y / TILE) };
    if (pl.tool === 'axe') {
      const o = objAhead();
      if (o && (o.kind === 'tree' || o.kind === 'fruit' || o.kind === 'pine')) return { kind: 'chop', ref: o, icon: 'tool:axe', label: '찍기', name: '나무' };
      return { kind: 'swingtool', icon: 'tool:axe', label: '휘두르기', name: '' };
    }
    if (pl.tool === 'shovel') {
      const ro = objAhead();
      if (ro && ro.kind === 'rock') return { kind: 'rockhit', ref: ro, icon: '🪨', label: '두드리기', name: '바위' };
      const dg = G.world.state.digs.find((d) => !G.world.isTaken(d.id) && Math.abs(d.tx * TILE + 16 - f.x) < 26 && Math.abs(d.ty * TILE + 16 - f.y) < 26);
      return { kind: 'dig', ref: dg, icon: 'tool:shovel', label: '파기', name: dg ? '금 간 땅' : '' };
    }
    // 눈사람 (첫눈 이후 겨울)
    const sm = G.events.snowmanPos();
    if (sm && u.dist(sm.x, sm.y, f.x, f.y) < 30) return { kind: 'snowman', icon: '⛄', label: G.events.st.snowman ? '보기' : '눈덩이 올리기', name: '광장 눈사람' };
    // 4) 사물: 나무·표지판·텐트·건물
    const o = objAhead();
    if (o) { const r = objTarget(o); if (r) return r; }
    if (G.ranch.st.riding) return { kind: 'none', icon: '🐴', label: '내리기', name: '' };
    return { kind: 'none', icon: '✋', label: '', name: '' };
  }
  // 사물 → 행동 (도구와 상관없이 쓰는 건물·기둥·게시판은 도구 확인보다 먼저 본다)
  const STRUCT = new Set(['lantern', 'museum', 'signboard', 'board', 'tent', 'mailbox', 'house', 'post', 'stall', 'workbench_out', 'stove_out']);
  function objTarget(o) {
    if (o.kind === 'tree' || o.kind === 'fruit' || o.kind === 'pine' || o.kind === 'bigoak') return { kind: 'shake', ref: o, icon: '🌳', label: '흔들기', name: o.kind === 'bigoak' ? '할아버지 참나무' : '나무' };
    if (o.kind === 'lantern') return { kind: 'lantern', ref: o, icon: '🏮', label: G.lantern.ready(o.n) ? '불 켜기' : '살펴보기', name: `${o.n}번 등불 기둥` };
    if (o.kind === 'museum') return { kind: 'museum', ref: o, icon: '🦴', label: G.museum.isOpen() ? '들어가기' : '살펴보기', name: '조약돌 박물관' };
    if (o.kind === 'signboard') return { kind: 'read', ref: o, icon: '📜', label: '읽기', name: '표지판' };
    if (o.kind === 'board') return { kind: 'board', ref: o, icon: '📋', label: '의뢰 보기', name: '의뢰판' };
    if (o.kind === 'tent') return { kind: 'tent', ref: o, icon: '🏠', label: '들어가기', name: '내 ' + G.nest.cur().name };
    if (o.kind === 'mailbox') return { kind: 'mailbox', ref: o, icon: '📮', label: '열기', name: '우체통' };
    if (o.kind === 'workbench_out') return { kind: 'craft', ref: o, icon: '🔨', label: '만들기', name: '작업대' };
    if (o.kind === 'stove_out') return { kind: 'cook', ref: o, icon: '🍳', label: '요리하기', name: '화덕' };
    if (o.kind === 'house') { const v = G.npc.VILLAGERS[o.owner || 'ddalang']; return { kind: 'house', ref: o, icon: '🚪', label: '두드리기', name: `${v ? v.name : '이웃'}의 집` }; }
    if (o.kind === 'post') return { kind: 'postoffice', ref: o, icon: '🚪', label: '두드리기', name: '우체국' };
    if (o.kind === 'stall') return { kind: 'stall', ref: o, icon: '🏪', label: '가판대', name: o.shop ? GM.STALL_NAME[o.shop] : '땅굴상점' };
    if (o.kind === 'rock') return { kind: 'rock', ref: o, icon: '🪨', label: '살펴보기', name: '바위' };
    if (o.kind === 'lamp' || o.kind === 'bench') return { kind: 'poke', ref: o, icon: '✋', label: '만지기', name: o.kind === 'lamp' ? '가로등' : '벤치' };
    return null;
  }
  function objAhead() {
    for (const d of [18, 30]) {
      const f = front(d);
      const o = G.world.objAtTile(Math.floor(f.x / TILE), Math.floor(f.y / TILE));
      if (o && !o.deco) return o;
    }
    // 칸 가운데에서 조금 비켜 서 있어도 기둥·건물은 알아보게 (좌우 10px)
    const [dx, dy] = DIRS[pl.dir];
    for (const side of [-10, 10]) {
      const f = front(22), x = f.x + dy * side, y = f.y + dx * side;
      const o = G.world.objAtTile(Math.floor(x / TILE), Math.floor(y / TILE));
      if (o && !o.deco && STRUCT.has(o.kind)) return o;
    }
    return null;
  }
  function waterAhead() {
    const [dx, dy] = DIRS[pl.dir];
    for (let dd = 1.1; dd <= 2.6; dd += 0.3) { const x = pl.x + dx * dd * TILE, y = pl.y + dy * dd * TILE; const k = G.world.waterKind(Math.floor(x / TILE), Math.floor(y / TILE)); if (k) return k; }
    return null;
  }

  // ---------- 행동 ----------
  function landFish(f) {
    const res = G.collect.record('fish', f.sp.ix, f.v, f.size);
    G.emit('eco:caught', { kind: 'fish', ix: f.sp.ix, v: f.v, size: f.size });
    const x = { size: f.size, v: f.v, newSp: res.newSp }; if (f.v === 5) x.s = A.season;
    if (GM.gain('fish:' + f.sp.id, 1, x, { msg: `${G.josa(G.items.name('fish:' + f.sp.id, x), '을/를')} 낚았다!` })) { kongalReact('jump'); kongalSay('폴짝!'); }
    fxSplash(f.x, f.y);
  }
  G.on('fishing:auto', () => { const r = G.fishing.press(pl); while (r && r.reel) { const q = G.fishing.press(pl); if (q.caught) { landFish(q.caught); return; } } if (r && r.caught) landFish(r.caught); });
  async function doAction() {
    if (pl.busy > 0) return;
    const tg = findTarget();
    switch (tg.kind) {
      case 'npc': await G.npc.talk(tg.ref); break;
      case 'friend': G.ui.giftTo(tg.ref); break;
      case 'yard': G.yard.pickup(tg.ref); break;
      case 'guestno': G.ui.toast('친구 마을에서는 구경만 해요. 벌레·물고기·조개·바다생물은 잡을 수 있어요!', { icon: '👀', ms: 2600 }); break;
      case 'drop': {
        const d = tg.ref;
        if (GM.gain(d.id, d.n, null, { src: 'drop' })) { GM.drops.splice(GM.drops.indexOf(d), 1); G.world.state.drops = GM.drops.map((e) => ({ id: e.id, x: e.x, y: e.y, n: e.n, key: e.key })); }
        break;
      }
      case 'shell': {
        const s = tg.ref;
        if (GM.gain(s.item, 1, null, { src: 'beach' })) G.world.take(s.id);
        break;
      }
      case 'net': {
        pl.swing = 0.001; pl.busy = 0.38; G.audio.sfx('swing');
        setTimeout(() => {
          const b = G.eco.swing(pl);
          if (b) {
            const r = G.collect.record('bug', b.sp.ix, b.v, b.size);
            G.emit('eco:caught', { kind: 'bug', ix: b.sp.ix, v: b.v, size: b.size });
            const x = { size: b.size, v: b.v, newSp: r.newSp }; if (b.v === 5) x.s = A.season;
            GM.gain('bug:' + b.sp.id, 1, x, { msg: `${G.josa(G.items.name('bug:' + b.sp.id, x), '을/를')} 잡았다!`, keepTool: true });
            kongalReact('jump'); kongalSay(u.pick(G.lines('kongal', 'catch'), Math.random()).text);
            if (!G.inv.canFit('bug:' + b.sp.id, x) && !G.inv.has('bug:' + b.sp.id)) { /* gain 실패 시 놓아줌 */ }
          } else { G.audio.sfx('whiff'); }
        }, 140);
        break;
      }
      case 'rod': {
        if (G.fishing.state === 'idle') {
          if (!G.fishing.cast(pl)) { G.audio.sfx('bump'); G.ui.toast('물 쪽을 바라보고 던져요.', { icon: '🎣', ms: 1400 }); }
          else { pl.swing = 0.001; }
        } else {
          const r = G.fishing.press(pl);
          if (r.reel) { pl.squash = 0.1; if (G.fishing.reel === 0) kongalSay('영차!'); }
          else if (r.caught) landFish(r.caught);
          else if (r.early) { kongalSay(u.pick(G.lines('kongal', 'miss'), Math.random()).text); G.emit('eco:miss', { kind: 'fish' }); }
        }
        break;
      }
      case 'dig': {
        pl.busy = 0.55; pl.swing = 0.001; pl.swingHit = 1; G.audio.sfx('dig');
        const dg = tg.ref;
        setTimeout(() => {
          if (dg && !G.world.isTaken(dg.id)) {
            const rows = G.data.all('fossils');
            const fo = rows[u.hash32(G.world.map.seed, G.time.day(), dg.tx, dg.ty) % rows.length];
            // 정체는 박물관에서 감정받아야 안다
            if (GM.gain('fossil_raw', 1, { f: fo.id }, { msg: '수상한 화석을 파냈다! 박물관에서 감정받아요.', sfx: 'dug' })) {
              G.world.take(dg.id); G.emit('dig:found', { id: fo.id }); kongalReact('jump');
            }
          } else { G.ui.toast('흙이 단단해요. 금 간 땅을 찾아봐요.', { icon: G.ui.toolIcon('shovel'), ms: 1500 }); }
        }, 260);
        break;
      }
      case 'farm': await G.farm.act(tg); break;
      case 'ranch': await G.ranch.act(tg); break;
      case 'pool': { pl.busy = 0.3; pl.squash = 0.12; G.audio.sfx('plop'); if (G.tide.catch(tg.ref)) { kongalReact('jump'); fxSplash(tg.ref.tx * TILE + 16, tg.ref.ty * TILE + 22); } break; }
      case 'chop': case 'rockhit': {
        const o = tg.ref, chop = tg.kind === 'chop';
        pl.busy = 0.45; pl.swing = 0.001; pl.swingHit = 1;
        setTimeout(() => {
          o.shakeT = 0.4;
          G.audio.sfx(chop ? 'shake' : 'dig');
          const r = G.nest.gather(o, chop ? 'axe' : 'shovel');
          if (r.none) { G.audio.sfx('bump'); G.ui.toast(tg.kind === 'chop' ? `이 나무는 오늘 많이 내줬어요. 다음 아침(약 ${G.time.minsToMorning()}분 뒤)에 또 와요.` : `이 바위는 오늘 다 두드렸어요. 다음 아침(약 ${G.time.minsToMorning()}분 뒤)에 또 와요.`, { icon: tg.kind === 'chop' ? '🌳' : '🪨', ms: 1500 }); return; }
          dropItem(r.id, o.tx * TILE + 16 + (pl.x < o.tx * TILE + 16 ? -18 : 18), o.ty * TILE + 28, r.n || 1);
          G.audio.sfx('drop'); if (chop) leafFx(o);
        }, chop ? 180 : 220);
        break;
      }
      case 'swingtool': pl.swing = 0.001; pl.busy = 0.3; G.audio.sfx('whiff'); break;
      case 'shake': {
        const o = tg.ref; o.shakeT = 0.6; pl.busy = 0.4; G.audio.sfx('shake');
        G.emit('world:shake', { obj: o.i });
        const key = 't' + o.i, st = G.world.state.shakes;
        if (!st[key]) {
          st[key] = 1; G.save.mark('shake');
          const r = u.hashf(G.world.map.seed, G.time.day(), o.i, 3);
          const fx = o.tx * TILE + 16 + (pl.x < o.tx * TILE + 16 ? -18 : 18), fy = o.ty * TILE + 30;
          if (o.kind === 'fruit' && r < 0.6) { dropItem('fruit_acorn', fx, fy, 1); setTimeout(() => G.audio.sfx('drop'), 300); }
          else if (r < 0.32) { dropItem('branch', fx, fy, 1 + (r < 0.1 ? 1 : 0)); setTimeout(() => G.audio.sfx('drop'), 300); }
          else if (r > 0.95) { setTimeout(() => { G.wallet.add(100, 'tree'); G.audio.sfx('coin'); G.ui.toast('몽 주머니가 떨어졌다! +100몽', { icon: '💧' }); }, 300); }
        }
        leafFx(o);
        break;
      }
      case 'read': await G.ui.say([{ who: 'sys', text: G.museum.isOpen() ? '「조약돌 박물관」 — 화석 감정은 무료! 기증은 언제나 환영이래요.' : '「조약돌 박물관 — 내일 개관」 느림보 박사가 오는 중이래요. 조금 느려서….' }]); break;
      case 'lantern': await G.lantern.interact(tg.ref); break;
      case 'museum': if (G.museum.isOpen()) { if (G.museumHall) G.museumHall.enter('lobby'); else await G.museum.talk(); } else await G.ui.say([{ who: 'sys', text: '천막 입구에 「내일 아침 개관!」이라고 적혀 있어요. 박사님은 아직 오는 중인가 봐요.' }]); break;
      case 'board': await G.quests.open(); break;
      case 'tent': G.house.enter(); break;
      case 'mailbox': await G.mail.open(); break;
      case 'craft': await G.craft.open(); break;
      case 'cook': await G.craft.open('cook'); break;
      case 'house': if (G.villaHome && tg.ref.owner && G.npc.isResident(tg.ref.owner)) await G.villaHome.enter(tg.ref.owner); else await G.ui.say([{ who: 'sys', text: '아직 아무도 살지 않는 집이에요. 곧 새 이웃이 이사 올 것 같아요.' }]); break;
      case 'postoffice': await G.ui.say([{ who: 'sys', text: '우체국 문이 잠겨 있어요. 보리 할멈은 문 앞에서 기다리고 있어요.' }]); break;
      case 'stall': if (tg.ref && tg.ref.shop) await GM.openStall(tg.ref.shop); else await GM.openShop(); break;
      case 'rock': await G.ui.say([{ who: 'sys', text: '동글동글한 바위예요. 밑에서 뭔가 데굴데굴 굴러다니는 소리가 나요.' }]); break;
      case 'poke': o_poke(tg.ref); break;
      case 'snowman': await G.events.snowmanTalk(); break;
      default:
        if (await G.events.tryWish()) break; // 별똥별이 지나가는 중이면 소원
        if (G.ranch.dismount()) break;       // 조랑말에서 내리기
        // 대상이 없어도 반응한다(죽은 입력 0): 작은 깡충 + 소리
        pl.squash = 0.12; G.audio.sfx('bump');
        if (Math.random() < 0.3) kongalSay(u.pick(G.lines('kongal', 'idle'), Math.random()).text);
    }
  }
  function o_poke(o) { o.shakeT = 0.3; G.audio.sfx(o.kind === 'lamp' ? 'chime' : 'tap'); }
  GM.restMenu = async function tentMenu() {
    const h = G.time.hour(), late = h >= 18 || h < 5;
    const opts = late ? ['아침까지 푹 자기', '저장하기', '콩알이랑 잠깐 쉬기', '그만두기'] : ['저장하기', '콩알이랑 잠깐 쉬기', '그만두기'];
    let i = await G.ui.choose({ who: 'sys', text: late ? '포근한 침대예요. 밤이 깊었어요.' : '포근한 침대예요. 저녁 6시부터는 아침까지 잘 수 있어요.' }, opts);
    if (late) {
      if (i === 0) {
        // 공통 시간(D21)이라 밤을 건너뛸 수는 없다 → 포근하게 자면서 아침을 기다린다 (언제든 깰 수 있음, 그동안 텃밭·목장은 자란다)
        kg.sleep = true; G.audio.sfx('close'); G.save.now('sleep');
        let woke = false;
        await G.ui.modal('새근새근…', (body, close) => {
          const el = document.createElement('div'); el.className = 'sleepbox';
          const b = document.createElement('button'); b.className = 'btn'; b.textContent = '일어나기';
          b.onclick = () => close(); body.append(el, b);
          const upd = () => {
            if (!G.ui.open || G.ui.open.body !== body) return clearInterval(iv);
            const h2 = G.time.hour(); if (h2 >= 5 && h2 < 18) { woke = true; close(); return; }
            el.innerHTML = `<div class="zz">💤</div><div>콩알이랑 포근하게 자는 중… 아침까지 약 <b>${G.time.minsToMorning()}분</b></div><div class="muted small">자는 동안에도 텃밭·목장은 자라요. 앱을 닫아도 마을 시간은 흘러요.</div>`;
          };
          const iv = setInterval(upd, 1000); upd();
        });
        kg.sleep = false;
        if (woke) { G.audio.sfx('chime'); G.ui.toast('좋은 아침이에요! 푹 잤어요.', { icon: '🌅', ms: 3000 }); }
        return;
      }
      i -= 1;
    }
    if (i === 0) { const r = G.save.now('tent'); G.audio.sfx('save'); G.ui.toast(r.ok ? '저장했어요! 언제든 이어서 할 수 있어요.' : '저장하지 못했어요.', { icon: '💾' }); }
    else if (i === 1) {
      kg.sleep = true;
      await G.ui.say([{ who: 'kongal', text: '새근….' }, { who: 'sys', text: '콩알이 모자에서 내려와 베개 옆에 동그랗게 말았어요. "내일 꿈 얘기 해줄게."' }]);
      kg.sleep = false;
    }
  };
  GM.STALL_NAME = { summer: '☀️ 여름 바닷가 가판대', autumn: '🍁 가을 숲 가판대', winter: '❄️ 겨울 산 가판대' };
  // 지역 가판대: 주인(그림이 있으면)이 인사하고 연다
  GM.openStall = async (shop) => {
    const keeper = { summer: 'kkiruk', autumn: 'dotori', winter: 'nunsong' }[shop];
    if (keeper && A.charImg && A.charImg(keeper)) await G.ui.say([{ who: keeper, text: u.pick(G.lines(keeper, 'hello'), Math.random()).text }]);
    else G.audio.sfx('open');
    await G.ui.shop(shop);
  };
  GM.openShop = async () => {
    const h = G.time.hour();
    // 24시간 영업 (오너: 가게가 너무 빨리 닫는다) — 밤엔 토실이 혼자 졸린 목소리로
    if (h >= 22 || h < 6) { await G.ui.say([{ who: 'tosil', text: u.pick(['하암… 밤에도 열어 둬요. 오빠는 굴에서 자고 있으니까 조용히요….', '어서 오세요… 쉿, 오빠 깨면 시끄러워요. 천천히 골라요….', '밤 손님이네요… 별빛 할인은 없지만… 반가워요….'], Math.random()) }]); await G.ui.shop(); return; }
    const first = !G.market.stats.firstSale;
    const hello = [{ who: 'todak', text: u.pick(G.lines('todak', 'hello'), Math.random()).text }, { who: 'tosil', text: u.pick(G.lines('tosil', 'hello'), Math.random()).text }];
    if (first) hello.push({ who: 'tosil', text: G.str(G.lines('tosil', 'trend')[0].text, { trend: G.market.trend().name }) });
    await G.ui.say(hello);
    await G.ui.shop();
  };

  // ---------- 첫날 흐름 ----------
  // 10차 회의: 첫 5분을 짧고 바로 놀 수 있게 — 대사 줄이고, 잠자리채·낚싯대를 바로 준다
  GM.introScript = async () => {
    const q = G.quest.st, name = pl.name;
    await G.ui.say([
      { who: 'bori', text: `어서 오너라, 새 우편지기 ${name}! 나는 몽글숲 우체국장 보리란다. 콕!` },
      { who: 'bori', text: '여기는 구름양 「큰솜이」 등 위의 마을이란다. 벌레도 잡고, 물고기도 낚고, 마음껏 놀려무나.' },
    ]);
    for (const t of ['net', 'rod']) pl.giveTool(t);
    pl.setTool('net');
    G.ui.itemPop('tool:net', null, '잠자리채와 낚싯대를 받았다!'); G.audio.sfx('catch');
    await G.ui.say([{ who: 'bori', text: '우체국 비품이란다. 오른쪽 아래 도구 버튼으로 바꿔 들 수 있지. 그리고 이 편지를 귀에 방울 단 토끼 딸랑에게 전해 주렴. 콕!' }]);
    if (G.inv.add('letter_ddalang', 1) === 0) { q.letterGiven = true; G.audio.sfx('pickup'); }
    q.intro = true; G.save.now('intro');
  };

  // ---------- 이펙트 ----------
  // 휘두르기 진행 (15차 회의): 약 0.36초. 내려찍는 순간(0.46) 흙·나뭇조각이 튀고, 무언가를 맞혔으면 아주 잠깐 멈칫(히트스톱)
  function swingTick(dt) {
    if (pl.swingStop > 0) { pl.swingStop -= dt; return; }
    const before = pl.swing, hitAt = pl.tool === 'net' ? 0.5 : 0.46;
    pl.swing += dt * 2.8;
    if (before < hitAt && pl.swing >= hitAt) swingImpact();
    if (pl.tool === 'shovel' && before < 0.8 && pl.swing >= 0.8) shovelToss();
    if (pl.swing >= 1) { pl.swing = 0; pl.swingHit = 0; }
  }
  function swingImpact() {
    const d = [[0, 16], [-32, -4], [0, -24], [32, -4]][pl.dir] || [0, 16], x = pl.x + d[0], y = pl.y + d[1], tool = pl.tool;
    const burst = (n, kind, c, sp, up, g, life) => { for (let k = 0; k < n; k++) GM.fx.push({ x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * sp + d[0] * 1.2, vy: -up * (0.5 + Math.random() * 0.7), g, t: 0, life, kind, c: Array.isArray(c) ? c[k % c.length] : c, spin: (Math.random() - 0.5) * 20 }); };
    if (tool === 'axe') { burst(pl.swingHit ? 7 : 3, 'chip', ['#c8935a', '#e8c48f', '#9b6a3f'], 110, 120, 380, 0.55); burst(3, 'dust', 'rgba(230,215,190,0.6)', 30, 20, 0, 0.4); }
    else if (tool === 'shovel') { burst(pl.swingHit ? 8 : 4, 'chip', ['#8a6646', '#a88160', '#6e5038'], 90, 140, 420, 0.55); burst(4, 'dust', 'rgba(200,170,130,0.6)', 40, 20, 0, 0.45); }
    else if (tool === 'net') burst(5, 'grass', ['#8fd06a', '#7cc35a', '#b6e08c'], 120, 60, 220, 0.4);
    else if (tool === 'can') burst(8, 'drop', '#bfe6ff', 70, 50, 300, 0.5);
    if (pl.swingHit && (tool === 'axe' || tool === 'shovel')) { pl.swingStop = 0.06; GM.shake = Math.max(GM.shake || 0, 0.14); if (G.settings.get('vibrate') && navigator.vibrate) navigator.vibrate(12); }
  }
  // 삽으로 떠 올린 흙을 옆으로 휙 던진다
  function shovelToss() {
    const side = pl.dir === 1 ? -1 : 1, d = [[10, -2], [-14, -12], [-8, -28], [14, -12]][pl.dir] || [10, -2];
    for (let k = 0; k < 7; k++) GM.fx.push({ x: pl.x + d[0] + (Math.random() - 0.5) * 6, y: pl.y + d[1] - 6, vx: (pl.dir === 0 || pl.dir === 2 ? 70 : 40 * side) + (Math.random() - 0.5) * 50, vy: -110 - Math.random() * 60, g: 420, t: 0, life: 0.6, kind: 'chip', c: ['#8a6646', '#a88160', '#6e5038'][k % 3], spin: (Math.random() - 0.5) * 20 });
  }
  function leafFx(o) {
    const pal = A.pal();
    for (let k = 0; k < 8; k++) GM.fx.push({ x: o.tx * TILE + 16 + (Math.random() - 0.5) * 40, y: o.ty * TILE - 20 - Math.random() * 30, vx: (Math.random() - 0.5) * 30, vy: 20 + Math.random() * 20, t: 0, life: 1.4, kind: 'leaf', c: A.season === 'winter' ? '#ffffff' : pal.leaf[k % 3] });
  }
  function fxSplash(x, y) { for (let k = 0; k < 10; k++) GM.fx.push({ x, y, vx: (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 60, g: 260, t: 0, life: 0.6, kind: 'drop', c: '#ffffff' }); }
  function fxSparkle(x, y, n = 6, c = '#fff6a8') { for (let k = 0; k < n; k++) { const a = k / n * 6.28; GM.fx.push({ x, y, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50, t: 0, life: 0.5, kind: 'star', c }); } }
  GM.sparkle = fxSparkle;

  // ---------- 업데이트 ----------
  // ---------- 자동 이동 (지도에서 장소를 누르면 걸어간다) ----------
  // 타일 BFS로 길을 찾고, 손으로 움직이면 바로 멈춘다
  GM.REGION_NAME = { nw: ['❄️', '겨울 산'], ne: ['🍁', '가을 숲'], sw: ['🌸', '봄 마을'], se: ['☀️', '여름 바닷가'] };
  GM.autoGo = (tx, ty, name) => {
    const W = G.world, m = W.map; if (!m || (G.house && G.house.inside)) return false;
    GM.unstick(); // 서 있을 수 없는 자리면 가장 가까운 빈 칸으로
    let sx = Math.floor(pl.x / TILE), sy = Math.floor(pl.y / TILE); const w = m.w, h = m.h;
    let goals = null;
    for (let r = 1.6; r <= 6 && !goals; r += 1) {
      const set = new Set();
      for (let y = Math.floor(ty - r); y <= Math.ceil(ty + r); y++) for (let x = Math.floor(tx - r); x <= Math.ceil(tx + r); x++) if (Math.hypot(x + 0.5 - tx, y + 0.5 - ty) <= r && W.walkableTile(x, y)) set.add(y * w + x);
      if (set.size) goals = set;
    }
    if (!goals) return false;
    const prev = new Int32Array(w * h).fill(-1), start = sy * w + sx; prev[start] = start;
    const q = [start]; let end = -1;
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi]; if (goals.has(c)) { end = c; break; }
      const cx = c % w, cy = (c / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const ni = ny * w + nx; if (prev[ni] >= 0 || !W.walkableTile(nx, ny)) continue;
        prev[ni] = c; q.push(ni);
      }
    }
    if (end < 0) return false;
    const path = []; for (let c = end; c !== start; c = prev[c]) path.push({ x: (c % w) * TILE + 16, y: ((c / w) | 0) * TILE + 18 });
    path.reverse();
    GM.auto = { path, i: 0, tx, ty, name: name || '', stuck: 0 };
    // 이웃에게 가기 (오너 제보: 가 보니 거기 없대): 목적지 근처 이웃을 따라가고, 그 이웃은 기다려 준다
    const nn = G.npc && G.npc.list.find((n) => n.vis && !n.static && Math.hypot(n.x / TILE - tx, n.y / TILE - ty) < 2.5);
    if (nn) { GM.auto.npc = nn.id; GM.auto.npcRe = 1; }
    if (G.fishing.state !== 'idle') G.fishing.cancel(true);
    return true;
  };
  // 서 있을 수 없는 자리(건물과 겹침 등)에 있으면 가장 가까운 설 수 있는 칸으로 옮긴다
  GM.unstick = () => {
    const W = G.world; if (!W.map || (G.house && G.house.inside) || W.canStand(pl.x, pl.y, pl.r)) return false;
    const tx = Math.floor(pl.x / TILE), ty = Math.floor(pl.y / TILE);
    for (let r = 1; r < 8; r++) for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) {
      if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== r) continue;
      const px = x * TILE + 16, py = y * TILE + 18;
      if (W.canStand(px, py, pl.r)) { pl.x = px; pl.y = py; return true; }
    }
    return false;
  };
  GM.autoStop = (why) => { if (!GM.auto) return; const a = GM.auto; GM.auto = null; GM.autoWhy = why; if (why === 'arrive') { pl.dir = G.npc.faceDir(a.tx * TILE - pl.x, a.ty * TILE - pl.y); G.ui.toast(a.name ? `${a.name}에 도착했어요!` : '도착했어요!', { icon: '🚩', ms: 1800 }); } else if (why === 'stuck') G.ui.toast('길이 막혀서 멈췄어요.', { icon: '🚧' }); };

  function updatePlayer(dt) {
    const mv0 = G.input.move;
    let mv = mv0, inMode = G.input.mode, stick = G.input.stick;
    if (GM.auto) {
      if (mv0.mag > 0) GM.autoStop('manual');
      else if (!G.ui.dialogOpen() && !G.ui.open && pl.busy <= 0 && !pl.hold) {
        let a = GM.auto;
        if (a.npc) {
          const n = G.npc.get(a.npc);
          if (n && n.vis) {
            n.wait = Math.max(n.wait || 0, 0.6); n.moving = false; // 찾아가는 동안 멈춰서 기다리기
            a.npcRe -= dt;
            const ntx = n.x / TILE, nty = n.y / TILE;
            if (a.npcRe <= 0 && Math.hypot(ntx - a.tx, nty - a.ty) > 1.6) { a.npcRe = 1; const id = a.npc; if (GM.autoGo(ntx, nty, a.name) && GM.auto) GM.auto.npc = id; }
            if (GM.auto && Math.hypot(n.x - pl.x, n.y - pl.y) < TILE * 1.4) { GM.autoStop('arrive'); pl.dir = G.npc.faceDir(n.x - pl.x, n.y - pl.y); }
          }
        }
        a = GM.auto || a; const wp = GM.auto && GM.auto.path[GM.auto.i];
        if (!GM.auto) { /* 이웃 앞에 도착 */ } else if (!wp) GM.autoStop('arrive');
        else {
          const dx = wp.x - pl.x, dy = wp.y - pl.y, d = Math.hypot(dx, dy);
          a.noProg = (a.noProg || 0) + dt; // 다음 칸까지 너무 오래 걸리면(왔다 갔다) 막힌 것으로 본다
          if (a.noProg > 2) { a.noProg = 0; a.force = true; }
          if (d < 6) { a.i++; a.noProg = 0; if (a.i >= a.path.length) GM.autoStop('arrive'); }
          else {
            // 칸 가운데 선을 따라 한 축씩 움직인다(비스듬히 질러가다 건물 모서리에 걸리지 않게): 작은 쪽을 먼저 맞추고 큰 쪽으로
            const ax = Math.abs(dx), ay = Math.abs(dy);
            const along = Math.min(ax, ay) > 1 ? (ax < ay ? 'x' : 'y') : (ax >= ay ? 'x' : 'y');
            // 한 프레임에 갈 거리보다 남은 거리가 짧으면 그만큼만 (넘어갔다 돌아오기를 반복하며 제자리걸음하던 문제)
            const step = 9.5 * TILE * G.ranch.speedMul() * dt || 1, k = (v) => Math.max(-1, Math.min(1, v / step));
            mv = along === 'x' ? { x: k(dx), y: 0, mag: 1 } : { x: 0, y: k(dy), mag: 1 };
            inMode = 'run'; stick = null;
          }
        }
      }
    }
    pl.busy = Math.max(0, pl.busy - dt);
    if (pl.holdT > 0) { pl.holdT -= dt; if (pl.holdT <= 0) pl.hold = null; }
    if (pl.swing > 0) { swingTick(dt); }
    pl.squash = Math.max(0, pl.squash - dt * 0.8);
    const canMove = pl.busy <= 0 && !pl.hold;
    if (mv.mag > 0 && canMove) {
      const speed = (inMode === 'run' ? 9.5 : inMode === 'sneak' ? 1.6 : 4.0) * TILE // 달리기 6.5→9.5 (오너: 별로 안 빠르다)
        * (G.house && G.house.inside ? 1 : G.ranch.speedMul());
      const s = speed * dt; // 조이스틱도 기울기와 상관없이 같은 속도 (모드는 🏃·🐾 버튼으로)
      if (G.fishing.state !== 'idle') G.fishing.cancel(true);
      const ox = pl.x, oy = pl.y;
      // 빠를 때 벽을 뚫지 않게 잘게 나눠 움직인다
      { const n = Math.max(1, Math.ceil(s / 10)); for (let k = 0; k < n; k++) (GM.mover || G.world.move)(pl, mv.x * s / n, mv.y * s / n); }
      pl.dir = Math.abs(mv.x) > Math.abs(mv.y) * 1.1 ? (mv.x < 0 ? 1 : 3) : (mv.y < 0 ? 2 : 0);
      const moved = Math.hypot(pl.x - ox, pl.y - oy);
      pl.moving = moved > 0.05;
      pl.mode = inMode;
      if (GM.auto && mv !== mv0) {
        GM.auto.stuck = moved < 0.3 ? GM.auto.stuck + dt : 0;
        // 막히면 한 번은 지금 자리에서 길을 다시 찾아 본다
        if (GM.auto.stuck > 0.6 || GM.auto.force) { const a = GM.auto; if (!a.retried) { const r = GM.autoGo(a.tx, a.ty, a.name); if (r && GM.auto) GM.auto.retried = true; else GM.autoStop('stuck'); } else GM.autoStop('stuck'); }
      }
      // 걷기 사이클 460ms(4.0타일/s 기준 비례)
      pl.walk = (pl.walk + dt * (speed / (4 * TILE)) / 0.46) % 1;
      pl.stepT -= dt * (speed / (4 * TILE));
      if (pl.stepT <= 0 && pl.moving) {
        pl.stepT = 0.23;
        // 발밑 흙먼지·풀잎 (10차 회의: 생동감)
        if (!(G.house && G.house.inside)) {
          const tt = G.world.tileAt(pl.x, pl.y), T2 = G.TERR, run = inMode === 'run';
          if (tt === T2.PATH || tt === T2.SAND) for (let k = 0; k < (run ? 3 : 1); k++) GM.fx.push({ x: pl.x + (Math.random() - 0.5) * 10, y: pl.y - 1, vx: (Math.random() - 0.5) * 20 - mv.x * 20, vy: -8 - Math.random() * 10, t: 0, life: 0.45, kind: 'dust', c: tt === T2.SAND ? 'rgba(240,220,170,0.7)' : 'rgba(210,180,140,0.6)' });
          else if (tt === T2.GRASS && run) for (let k = 0; k < 2; k++) GM.fx.push({ x: pl.x + (Math.random() - 0.5) * 12, y: pl.y - 2, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 30, g: 200, t: 0, life: 0.4, kind: 'grass', c: '#7cc35a' });
        }
        const t = G.house && G.house.inside ? -1 : G.world.tileAt(pl.x, pl.y), T = G.TERR;
        G.audio.sfx('step', { surf: t === -1 ? 'wood' : t === T.SAND ? 'sand' : t === T.BRIDGE ? 'wood' : A.season === 'winter' && t === T.GRASS ? 'snow' : 'grass', vol: pl.mode === 'sneak' ? 0.4 : pl.mode === 'run' ? 1.4 : 1 });
      }
      pl.idleT = 0;
    } else {
      if (pl.moving) pl.squash = 0.04;
      pl.moving = false; pl.mode = 'walk';
      pl.idleT += dt;
    }
    pl.tilt = 0;
  }
  function updateKongal(dt, t) {
    // 모자 위 스프링: 이동 반대 방향으로 지연
    const mv = G.input.move;
    const tx = pl.moving ? -mv.x * 4 : 0, ty = pl.moving ? -Math.abs(mv.y) * 1.5 : 0;
    G.spring(kg.sx, tx, 90, 9, dt); G.spring(kg.sy, ty, 90, 9, dt);
    kg.ox = kg.sx.x; kg.oy = kg.sy.x;
    kg.jv -= 900 * dt; kg.jump = Math.max(0, kg.jump + kg.jv * dt); if (kg.jump === 0 && kg.jv < 0) kg.jv = 0;
    kg.blink = A.actor.blink(kg, t);
    if (kg.sayT > 0) kg.sayT -= dt;
    // 감지: 미수집 종 근처 → 귀 쫑긋, 희귀 → 꼬물꼬물
    const s = G.eco.sense(pl.x, pl.y);
    kg.ear = !!s;
    if (s && s.rare && t - kg.lastLine > 12) { kg.lastLine = t; kongalSay('꼬물! 꼬물꼬물!'); kongalReact('jump'); }
    // 화석 근처: 킁킁 (가까울수록 빨리)
    if (pl.tool === 'shovel' || !G.quest.isDone('dig')) {
      let best = 99; for (const d of G.world.state.digs) if (!G.world.isTaken(d.id)) best = Math.min(best, u.dist(d.tx * TILE + 16, d.ty * TILE + 16, pl.x, pl.y) / TILE);
      if (best < 3) { kg.sniff -= dt; if (kg.sniff <= 0) { kg.sniff = best < 1.2 ? 0.25 : best < 2 ? 0.4 : 0.7; kg.jv = Math.max(kg.jv, 50); } if (t - kg.lastLine > 8) { kg.lastLine = t; kongalSay('킁킁!'); } }
    }
    // 10초 무입력: 아이들 행동
    if (pl.idleT > 10 && t - kg.lastLine > 10) { kg.lastLine = t; const l = u.pick(G.lines('kongal', 'idle'), Math.random()).text; kongalSay(l); if (l === '폴짝!') kongalReact('jump'); }
  }
  function updateFx(dt) {
    if (GM.shake > 0) GM.shake = Math.max(0, GM.shake - dt * 3);
    for (let i = GM.fx.length - 1; i >= 0; i--) {
      const f = GM.fx[i]; f.t += dt; if (f.t > f.life) { GM.fx.splice(i, 1); continue; }
      f.x += f.vx * dt; f.y += f.vy * dt; if (f.g) f.vy += f.g * dt;
      if (f.kind === 'leaf') f.vx += Math.sin(f.t * 5) * 30 * dt;
    }
    for (const d of GM.drops) { if (d.h > 0 || d.vy < 0) { d.vy += 400 * dt; d.h = Math.max(0, d.h - d.vy * dt); if (d.h === 0) d.vy = 0; } d.t += dt; }
    for (const o of G.world.map.objs) if (o.shakeT > 0) o.shakeT -= dt;
  }

  // ---------- 렌더 ----------
  const R = [];
  function render(t) {
    const W = G.world;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = A.C.sea; ctx.fillRect(0, 0, cv.width, cv.height);
    const rect = cam.rect();
    // 카메라를 기기 픽셀에 맞춰 정수화 (흔들림 방지)
    const shk = GM.shake > 0 ? GM.shake : 0, sx = shk ? Math.sin(t * 70) * shk * 3 : 0, sy = shk ? Math.cos(t * 53) * shk * 2 : 0;
    const camX = Math.round((cam.x + sx) * cam.PX) / cam.PX, camY = Math.round((cam.y + sy) * cam.PX) / cam.PX;
    const S = G.C.CHUNK * TILE;
    // 레이어 0: 지면 청크
    const cx0 = Math.floor(rect.x / S), cy0 = Math.floor(rect.y / S), cx1 = Math.floor((rect.x + rect.w) / S), cy1 = Math.floor((rect.y + rect.h) / S);
    // 새 조각은 한 프레임에 약 10ms 어치만 그리고, 나머지는 그 계절 풀색으로 잠깐 채운다. 한가할 땐 화면 바깥 조각을 미리 그려 둔다
    const t0b = performance.now(); let bakedAny = false;
    const inMap = (cx, cy) => cx >= 0 && cy >= 0 && cx * G.C.CHUNK < W.map.w && cy * G.C.CHUNK < W.map.h;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      if (!inMap(cx, cy)) continue;
      const had = A.hasChunk(cx, cy), c = A.chunk(cx, cy, !bakedAny || performance.now() - t0b < 10);
      if (!had && c) bakedAny = true;
      const px = Math.round((cx * S - camX) * cam.PX), py = Math.round((cy * S - camY) * cam.PX);
      if (c) ctx.drawImage(c, px, py);
      else { const pal = A.PAL[W.seasonAt(cx * G.C.CHUNK + 4, cy * G.C.CHUNK + 4)] || A.pal(); ctx.fillStyle = pal.grass; ctx.fillRect(px, py, Math.ceil(S * cam.PX) + 1, Math.ceil(S * cam.PX) + 1); }
    }
    if (performance.now() - t0b < 4) {
      outer: for (let cy = cy0 - 1; cy <= cy1 + 1; cy++) for (let cx = cx0 - 1; cx <= cx1 + 1; cx++) if (inMap(cx, cy) && !A.hasChunk(cx, cy)) { A.chunk(cx, cy); break outer; }
    }
    // 월드 좌표계
    ctx.setTransform(cam.PX, 0, 0, cam.PX, -camX * cam.PX, -camY * cam.PX);
    // 레이어 1: 물 애니·물고기 그림자·데칼
    A.drawWater(ctx, rect, t);
    G.eco.drawWater(ctx, rect, t);
    const guest = G.net && G.net.guest; // 손님일 땐 내 텃밭·목장을 친구 마을 위에 그리지 않는다
    if (!guest) { G.farm.drawSoil(ctx, rect); G.ranch.drawPen(ctx, rect, t); }
    drawDecals(t, rect);
    G.tide.draw(ctx, rect, t);
    // 레이어 3: y-정렬
    R.length = 0;
    collectObjects(rect, t);
    G.eco.collect(R, rect, t);
    if (!guest) { G.farm.collect(R, rect, t); G.ranch.collect(R, rect, t); if (G.yard) G.yard.collect(R, rect, t); }
    if (G.net && G.net.active) G.net.collect(R, rect, t);
    for (const n of G.npc.list) if (n.vis && n.x > rect.x - 60 && n.x < rect.x + rect.w + 60) R.push({ sy: n.y, draw: (c) => { if (n.alpha !== undefined && n.alpha < 1) { c.globalAlpha = n.alpha; A.actor.draw(c, n, t); c.globalAlpha = 1; } else A.actor.draw(c, n, t); } });
    R.push({ sy: pl.y, draw: (c) => drawPlayer(c, t) });
    const sm = G.events.snowmanPos();
    if (sm) R.push({ sy: sm.y, draw: (c) => drawSnowman(c, sm.x, sm.y, G.events.st.snowman) });
    for (const d of GM.drops) R.push({ sy: d.y, draw: (c) => drawDrop(c, d, t) });
    R.sort((a, b) => a.sy - b.sy);
    for (const it of R) it.draw(ctx);
    // 낚싯줄·찌
    G.fishing.draw(ctx, pl, t);
    if (G.net && G.net.active) { G.net.tag(ctx, pl.x, pl.y - GM.TAG_Y - (pl.lift || 0), pl.name || '나', '#ffe08a'); if (pl.bubbleT > 0 && pl.bubble) G.net.bubble(ctx, pl.x, pl.y - GM.SAY_Y - (pl.lift || 0), pl.bubble, Math.min(1, pl.bubbleT)); }
    // 이펙트
    for (const f of GM.fx) {
      const a = 1 - f.t / f.life; ctx.globalAlpha = a;
      if (f.kind === 'star') { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 2.2 * a + 0.5, 0, 6.28); ctx.fill(); }
      else if (f.kind === 'leaf') { ctx.fillStyle = f.c; ctx.beginPath(); ctx.ellipse(f.x, f.y, 3, 1.8, f.t * 4, 0, 6.28); ctx.fill(); }
      else if (f.kind === 'confetti') { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.t * (f.spin || 8)); ctx.fillStyle = f.c; ctx.fillRect(-2.2, -1.2, 4.4, 2.4); ctx.restore(); }
      else if (f.kind === 'ring') { ctx.strokeStyle = f.c; ctx.lineWidth = 3 * a; ctx.beginPath(); ctx.arc(f.x, f.y, 6 + (1 - a) * (f.r || 40), 0, 6.28); ctx.stroke(); }
      else if (f.kind === 'dust') { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 2 + (1 - a) * 4, 0, 6.28); ctx.fill(); }
      else if (f.kind === 'chip') { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.t * (f.spin || 8)); ctx.fillStyle = f.c; ctx.fillRect(-2, -1.3, 4, 2.6); ctx.restore(); }
      else if (f.kind === 'grass') { ctx.strokeStyle = f.c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + f.vx * 0.04, f.y - 3); ctx.stroke(); }
      else { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 1.8, 0, 6.28); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    // 레이어 5: 날씨
    const wx = G.weather.now();
    A.weather.update(G.loop.dt, wx.type, rect, wx.wind || 0, wx.fx || '', wx.int || 0);
    A.weather.draw(ctx, wx.type, wx.fx || '', rect, t);
    // 레이어 6·7: 그레이딩 + 빛
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const d = G.time.date(); const hour = d.getHours() + d.getMinutes() / 60;
    const cloudy = wx.type === 'clear' ? 0 : wx.type === 'cloudy' ? 0.5 : 1;
    const dark = A.grade(ctx, cv.width, cv.height, hour, cloudy);
    if (dark > 0.25) drawLights(rect, camX, camY, dark, t);
    A.vignette(ctx, cv.width, cv.height, 0.16 + dark * 0.35);
    // 레이어 8: 감정 팝·말풍선·들어 올린 아이템
    ctx.setTransform(cam.PX, 0, 0, cam.PX, -camX * cam.PX, -camY * cam.PX);
    for (const n of G.npc.list) {
      if (!n.vis) continue;
      const hy = n.y - 62 - (n.species === 'rabbit' ? 10 : 0);
      if (n.emote) A.emote(ctx, n.x, hy, n.emote, Math.min(1, n.emoteT / 0.3));
      else if (G.requests.pending(n.id) || (n.villager && !G.npc.st[n.id].met)) {
        // 부탁이 있는 주민: 머리 위 작은 「!」 (폰에서도 보이게 통통 튐)
        const k = Math.abs(Math.sin(t * 3 + n.seed)) * 3;
        A.paint.blob(ctx, n.x, hy - k, 6.5, 6.5, G.requests.fresh(n.id) || !G.npc.st[n.id].met ? '#ffd24d' : '#ffffff', A.C.line, 1.2);
        ctx.fillStyle = A.C.line; ctx.font = G.fontPx(10); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(G.npc.st[n.id] && !G.npc.st[n.id].met ? '?' : '!', n.x, hy - k + 0.5);
      }
    }
    // 이웃 말풍선 (이웃끼리 수다 — 11차 회의)
    for (const n of G.npc.list) if (n.vis && n.sayT > 0 && n.sayText) bubble(n.x, n.y - 70 - (n.species === 'rabbit' ? 10 : 0), n.sayText, Math.min(1, n.sayT * 3));
    if (pl.hold && !pl.swing) drawHeld(t);
    if (kg.sayT > 0 && !G.ui.dialogOpen()) bubble(pl.x, pl.y - 74 - (pl.lift || 0) - kg.jump - (G.net && G.net.active ? 26 + (pl.bubbleT > 0 && pl.bubble ? 26 : 0) : 0), kg.say, Math.min(1, kg.sayT * 3));
    G.fishing.drawPost(ctx, pl);
    G.events.drawMeteors(ctx);
    drawAim(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    G.events.drawArrow(ctx, cam, cv, t);
  }
  function drawSnowman(c, x, y, done) {
    const P = A.paint;
    P.shadow(c, x, y, 26, 0.22);
    P.blob(c, x, y - 10, 13, 11, '#ffffff', A.C.line, 1.5);
    if (done) { P.blob(c, x, y - 28, 9.5, 8.5, '#ffffff', A.C.line, 1.5); P.blob(c, x - 3, y - 30, 1.3, 1.6, '#2d2430'); c.strokeStyle = '#2d2430'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(1.5 + x, y - 30); c.lineTo(5 + x, y - 30); c.stroke(); c.fillStyle = '#ff8a3a'; c.beginPath(); c.moveTo(x, y - 27); c.lineTo(x + 7, y - 26); c.lineTo(x, y - 25); c.fill(); P.rrect(c, x - 9, y - 22, 18, 4, 2, '#ff6b6b', A.C.line, 1); }
    else { P.blob(c, x + 14, y - 4, 6, 5, '#ffffff', A.C.line, 1.2); }
  }
  function collectObjects(rect, t) {
    const W = G.world, m = W.map;
    const night = A.gradeAt(G.time.date().getHours()).a > 0.35;
    const tx0 = Math.floor(rect.x / TILE) - 3, ty0 = Math.floor(rect.y / TILE) - 2, tx1 = Math.ceil((rect.x + rect.w) / TILE) + 3, ty1 = Math.ceil((rect.y + rect.h) / TILE) + 4;
    const seen = new Set();
    for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
      const o = W.objAtTile(x, y); if (!o || seen.has(o)) continue; seen.add(o);
      const bx = o.tx * TILE, by = o.ty * TILE;
      const foot = (o.ty + o.h) * TILE;
      const k = o.kind, os = W.seasonAt(o.tx, o.ty); // 13차 회의: 물체도 그 지역의 계절로
      if (k === 'tree' || k === 'pine' || k === 'fruit') {
        const sp = A.tree(k, os);
        R.push({ sy: foot - 6, draw: (c) => drawShaky(c, sp, bx + 16, foot - 6, -32, -74, o, 0, 0, 0.08, Math.sin(t * 1.4 + o.tx * 0.8 + o.ty * 0.5) * 0.018) });
      } else if (k === 'bigoak') {
        const sp = A.bigOak(os);
        R.push({ sy: foot - 4, draw: (c) => drawShaky(c, sp, bx + 32, foot - 4, -56, -118, o) });
      } else if (k === 'flower') {
        const sp = A.flower(o.var, os);
        R.push({ sy: by + 8, draw: (c) => c.drawImage(sp, bx, by, 32, 32) });
      } else if (k === 'rock') {
        const sp = A.rock(); R.push({ sy: foot - 6, draw: (c) => c.drawImage(sp, bx, by, 32, 32) });
      } else if (k === 'stall') {
        // 가판대는 앞뒤 두 장: 뒤(흙둔덕) → 두더지 → 앞(카운터·차양)
        const back = A.building('stall_back', os, night), fr = A.building('stall', os, night);
        R.push({ sy: by + 10, draw: (c) => c.drawImage(back, bx - 16, by - 44, 160, 140) });
        R.push({ sy: by + 80, draw: (c) => {
          c.drawImage(fr, bx - 16, by - 44, 160, 140);
          // 지역 가판대는 간판 위에 제 이름 (그림 간판은 「땅굴상점」)
          if (o.shop) { const nm = { summer: '끼룩 상점', autumn: '도토리 상점', winter: '눈송 상점' }[o.shop]; A.paint.rrect(c, bx + 64 - 37, by + 30, 74, 16, 4, '#f6e6c6', A.C.line, 1.2); c.save(); c.font = G.fontPx(9); c.fillStyle = '#5b4636'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm, bx + 64, by + 38.5); c.restore(); }
        } });
      } else if (k === 'museum') {
        const sp = A.building(G.museum.isOpen() ? 'museum' : 'museum_closed', os, night);
        R.push({ sy: foot - 2, draw: (c) => c.drawImage(sp, bx - 16, by - 44, 160, 140) });
      } else if (k === 'post' || k === 'tent' || k === 'house') {
        const sp = A.building(k === 'tent' ? ['tent', 'cabin', 'smallhouse', 'bighouse', 'dreamhouse'][G.nest.st.stage] || 'tent' : k, os, night);
        R.push({ sy: foot - (k === 'stall' ? 30 : 2), draw: (c) => c.drawImage(sp, bx - 16, by - 44, 160, 140) });
        if (k === 'tent' && G.house.drawYard) { const ys = G.nest.st.stage || 0; R.push({ sy: foot - 1, draw: (c) => G.house.drawYard(c, ys, bx, foot, GM.t) }); }
      } else if (k === 'lantern') {
        const sp = A.prop(o.n <= G.lantern.count() ? 'lantern_lit' : 'lantern', os, night);
        R.push({ sy: foot - 4, draw: (c) => drawShaky(c, sp, bx + 16, foot - 4, -32, -76, o, 96, 80, 0.04) });
      } else if (k === 'workbench_out' || k === 'stove_out') {
        R.push({ sy: foot - 4, draw: (c) => G.workshop.draw(c, o, bx, foot) });
      } else if (k === 'lamp' || k === 'bench' || k === 'mailbox' || k === 'board' || k === 'signboard') {
        const sp = A.prop(k === 'mailbox' && G.mail.unread() ? 'mailbox_full' : k, os, night);
        // 그림판 왼쪽 = 부지 왼쪽 - 16u. 두 칸짜리는 흔들림 축만 가운데로
        const pw = k === 'bench' || k === 'board' ? 2 : 1;
        R.push({ sy: foot - 4, draw: (c) => drawShaky(c, sp, bx + pw * 16, foot - 4, -16 - pw * 16, -76, o, 96, 80, 0.04) });
        // 의뢰판: 건넬 수 있는 의뢰가 있으면 ⭐가 통통
        if (k === 'board' && G.quests && G.quests.readySoon()) R.push({ sy: foot + 40, draw: (c) => { const yy = foot - 70 + Math.sin(GM.t * 4) * 3; c.fillStyle = '#fff8e6'; c.strokeStyle = '#d49a3a'; c.lineWidth = 2; c.beginPath(); c.arc(bx + 32, yy, 11, 0, 6.3); c.fill(); c.stroke(); c.font = G.fontPx(13); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⭐', bx + 32, yy + 1); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; } });
      }
    }
  }
  function drawShaky(c, sp, fx, fy, ox, oy, o, w, h, amp = 0.08, sway = 0) {
    w = w || sp.uw; h = h || sp.uh;
    if (sway && !(o.shakeT > 0)) { c.save(); c.translate(fx, fy); c.transform(1, 0, sway, 1, 0, 0); c.drawImage(sp, ox, oy, w, h); c.restore(); return; }
    if (o.shakeT > 0) {
      c.save(); c.translate(fx, fy); c.rotate(Math.sin(o.shakeT * 40) * amp * o.shakeT); c.drawImage(sp, ox, oy, w, h); c.restore();
    } else c.drawImage(sp, fx + ox, fy + oy, w, h);
  }
  function drawDecals(t, rect) {
    const W = G.world, P = A.paint;
    // 금 간 땅 (화석 자리)
    for (const d of W.state.digs) {
      if (W.isTaken(d.id)) continue;
      const x = d.tx * TILE + 16, y = d.ty * TILE + 18;
      if (x < rect.x - 40 || x > rect.x + rect.w + 40 || y < rect.y - 40 || y > rect.y + rect.h + 40) continue;
      c_crack(x, y);
    }
    function c_crack(x, y) {
      ctx.strokeStyle = '#6b4f3a'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(x - 8, y - 4); ctx.lineTo(x - 2, y); ctx.lineTo(x - 5, y + 5); ctx.moveTo(x - 2, y); ctx.lineTo(x + 6, y - 2); ctx.lineTo(x + 9, y + 4); ctx.moveTo(x + 6, y - 2); ctx.lineTo(x + 4, y - 8);
      ctx.stroke();
    }
    // 조개
    for (const s of W.state.shells) {
      if (W.isTaken(s.id)) continue;
      const x = s.tx * TILE + 16, y = s.ty * TILE + 18;
      if (x < rect.x - 40 || x > rect.x + rect.w + 40 || y < rect.y - 40 || y > rect.y + rect.h + 40) continue;
      const it = G.items.get(s.item);
      P.shadow(ctx, x, y + 4, 12, 0.18);
      ctx.save(); ctx.translate(x - 8, y - 9); ctx.scale(0.5, 0.5); A.drawIcon(ctx, s.item); ctx.restore();
      if (it.ref.ix === 5) { const k = (t * 0.7) % 1; ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 4 + k * 8, 0, 6.28); ctx.stroke(); }
    }
  }
  function drawDrop(c, d, t) {
    A.paint.shadow(c, d.x, d.y + 2, 14, 0.2);
    c.save(); c.translate(d.x - 9, d.y - 18 - d.h + Math.sin(d.t * 3) * (d.h ? 0 : 0.8)); c.scale(0.56, 0.56); A.drawIcon(c, d.id); c.restore();
  }
  const playerPose = {};
  // 말 탄 사람 그리기 (나·이웃 공통). a = 사람 그림 정보(x·y·dir·moving), 돌려주는 값 = 사람이 올라간 높이
  GM.drawRiding = (c, a, pony, t) => {
    const x = a.x, y = a.y;
    if (a.dir === 1) pony.face = -1; else if (a.dir === 3) pony.face = 1; else pony.face = pony.face || 1;
    pony.view = a.dir === 0 ? 'front' : a.dir === 2 ? 'back' : 'side'; pony.moving = a.moving; pony.x = x; pony.y = y + 2; pony.big = G.ranch.BIG;
    const view = pony.view, seat = G.ranch.SEAT[view], bob = G.ranch.bob(pony, t);
    Object.assign(a, { hop: seat - 18 - bob, moving: false, dir: view === 'side' ? (pony.face === -1 ? 1 : 3) : a.dir, x: view === 'side' ? x - pony.face * 6 : x });
    // 앞모습: 말 머리가 사람 가슴 앞을 가린다(사람 먼저). 옆·뒤: 말 위에 사람을 얹는다
    const rider = () => { c.save(); c.beginPath(); c.rect(x - 80, y - 140, 160, 140 - seat + 5 + bob); c.clip(); A.actor.draw(c, a, t); c.restore(); };
    if (view === 'front') { rider(); G.ranch.drawAnimal(c, pony, t, true); }
    else { G.ranch.drawAnimal(c, pony, t, true); rider(); if (view === 'side') G.ranch.drawSaddle(c, pony, t); }
    a.x = x;
    return a.hop;
  };
  // 머리 위 이름표·말풍선 높이 (오너: 이름표가 얼굴을 가린다) — 콩알 위로, 말 타면 그만큼 더 위로
  GM.TAG_Y = 92; GM.SAY_Y = 104;
  function drawPlayer(c, t) {
    // 조랑말 타기 (오너: 말 타는 자세 모름?): 말을 사람 키에 맞게 키우고, 사람은 옆모습으로 안장에 앉는다.
    // 말을 먼저 그리고, 사람은 안장 위(허리 위)만 잘라 얹은 뒤 안장·등자에 건 다리를 그린다
    const pony = !G.house.inside && G.ranch.ridingAnimal();
    // The paint pose must never change the elapsed action or equipped tool on the saved player.
    const a = Object.assign(playerPose, pl, {
      t, hop: 0, tool: pl.hold && !pl.swing ? 'hand' : pl.tool,
      actionPhase: pl.swing, swing: pl.swing > 0 ? Math.sin(pl.swing * Math.PI) : 0,
    });
    pl.lift = pony ? GM.drawRiding(c, a, pony, t) : 0;
    if (!pony) A.actor.draw(c, a, t);
    // 콩알: 머리 위
    const breath = Math.sin(t * 2.6) * 0.6;
    A.kongal(c, a.x + (a.dir === 1 ? 2 : a.dir === 3 ? -2 : 0), pl.y - 68 + breath - (a.hop || 0), kg, t);
  }
  function drawHeld(t) {
    const k = 1 - pl.holdT / 1.2;
    const rise = G.ease.outBack(Math.min(1, k * 4));
    const y = pl.y - 60 - (pl.lift || 0) - rise * 18;
    // 반짝 링
    const rk = (k * 2) % 1;
    ctx.strokeStyle = `rgba(255,240,160,${1 - rk})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pl.x, y, 10 + rk * 16, 0, 6.28); ctx.stroke();
    ctx.save(); ctx.translate(pl.x - 14, y - 14); ctx.scale(28 / 32, 28 / 32); A.drawIcon(ctx, pl.hold.id); ctx.restore();
  }
  function bubble(x, y, text, a) {
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = G.fontPx(11); const w = ctx.measureText(text).width + 14;
    A.paint.rrect(ctx, x - w / 2, y - 18, w, 18, 9, '#ffffff', A.C.line, 1.2);
    ctx.fillStyle = '#5b4636'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y - 9);
    ctx.restore();
  }
  function drawAim(t) {
    if (!GM.target || G.ui.dialogOpen() || pl.busy > 0) return;
    const tg = GM.target;
    let x, y;
    if (tg.kind === 'npc') { x = tg.ref.x; y = tg.ref.y + (tg.ref.behind ? 40 : 0); }
    else if (tg.kind === 'drop') { x = tg.ref.x; y = tg.ref.y; }
    else if (tg.kind === 'shell') { x = tg.ref.tx * TILE + 16; y = tg.ref.ty * TILE + 20; }
    else if (tg.kind === 'net' && tg.ref && tg.ref.fade > 0.5) { x = tg.ref.x; y = tg.ref.y; }
    else if (tg.kind === 'dig' && tg.ref) { x = tg.ref.tx * TILE + 16; y = tg.ref.ty * TILE + 20; }
    else if (tg.ref && tg.ref.tx !== undefined && tg.kind !== 'dig') { x = (tg.ref.tx + tg.ref.w / 2) * TILE; y = (tg.ref.ty + tg.ref.h) * TILE; }
    else return;
    const k = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.strokeStyle = `rgba(255,255,255,${0.55 + k * 0.35})`; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.lineDashOffset = -t * 10;
    ctx.beginPath(); ctx.ellipse(x, y + 2, 14 + k * 2, 6 + k, 0, 0, 6.28); ctx.stroke(); ctx.setLineDash([]);
  }
  function drawLights(rect, camX, camY, dark, t) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const m = G.world.map, PX = cam.PX;
    const put = (x, y, r, col, a) => {
      const sx = (x - camX) * PX, sy = (y - camY) * PX;
      if (sx < -r * PX || sy < -r * PX || sx > cv.width + r * PX || sy > cv.height + r * PX) return;
      const sp = A.light(r, col);
      ctx.globalAlpha = a; ctx.drawImage(sp, sx - r * PX, sy - r * PX);
    };
    const a = Math.min(1, (dark - 0.25) * 2.5);
    for (const o of m.objs) {
      if (o.kind === 'lamp') put(o.tx * TILE + 16, o.ty * TILE - 22, 70, 'rgba(255,214,140,0.55)', a * (0.92 + Math.sin(t * 3 + o.i) * 0.04));
      else if (o.kind === 'lantern' && o.n <= G.lantern.count()) put(o.tx * TILE + 16, o.ty * TILE - 26, 90, 'rgba(255,226,140,0.6)', a * (0.9 + Math.sin(t * 2 + o.n) * 0.08));
    }
    { const yl = G.house.yardLamp && G.house.yardLamp(); if (yl) put(yl.x, yl.y - 26, 70, 'rgba(255,214,140,0.55)', a * (0.92 + Math.sin(t * 3) * 0.04));
    }
    // 창문 불빛: 건물 창 자리에 따뜻한 빛 번짐 (예전엔 엉뚱한 높이에 작게 떠 있었다)
    const wins = [];
    for (const o of m.objs) {
      const kind = o.kind === 'tent' ? ['tent', 'cabin', 'smallhouse', 'bighouse', 'dreamhouse'][G.nest.st.stage] || 'tent' : o.kind === 'museum' ? (G.museum.isOpen() ? 'museum' : '') : o.kind;
      const W2 = A.WINDOWS[kind]; if (!W2) continue;
      const bx = o.tx * TILE - 16, by = o.ty * TILE - 44;
      for (const [x, y, w, h] of W2) { put(bx + x + w / 2, by + y + h / 2, 30, 'rgba(255,225,150,0.85)', a); put(bx + x + w / 2, by + y + h / 2, 56, 'rgba(255,190,110,0.35)', a); wins.push(1); }
    }
    void wins;
    // 반딧불이·별빛나방
    for (const b of G.eco.bugs) if (b.sp.tpl === 'firefly' || b.sp.tpl === 'moth') put(b.x, b.y - (b.alt || 0), 16, 'rgba(220,255,140,0.6)', a * (0.6 + 0.4 * Math.sin(t * 3 + b.seed)));
    // 플레이어 주변 은은한 빛
    put(pl.x, pl.y - 20, 60, 'rgba(255,240,220,0.18)', a);
    ctx.restore();
  }

  // ---------- 씬: 마을 ----------
  G.scene.define('town', {
    world: true,
    enter() { G.ui.hud(true); G.ui.refreshHud(); },
    update(dt) {
      if (G.scene.top() !== this) return; // 실내에 있을 때 마을 시뮬은 쉰다(시간은 계속 흐름)
      const t = GM.t;
      updatePlayer(dt); updateKongal(dt, t); updateFx(dt);
      G.npc.update(dt, pl, t);
      G.eco.update(dt, pl);
      G.events.updateMeteors(dt, cam.rect());
      G.events.updateRace(dt);
      if (!(G.net && G.net.guest)) G.ranch.update(dt, t);
      // 13차 회의: 지역(계절)이 바뀌면 알려 준다 — 그림·생물·날씨는 그 지역의 계절
      if (!(G.house && G.house.inside)) {
        const rg = G.world.regionAt(pl.x / TILE, pl.y / TILE);
        if (rg && rg !== GM.region) {
          const first = GM.region === null; GM.region = rg; A.season = G.world.SEASON_OF_REGION[rg];
          G.emit('region:change', { region: rg, season: A.season }); G.emit('weather:change', {});
          if (!first) { const R = GM.REGION_NAME[rg]; G.ui.toast(`${R[1]}에 들어왔어요`, { icon: R[0], ms: 2200 }); }
        }
      }
      if (G.net) G.net.update(dt);
      if (G.fest) G.fest.update(dt);
      G.ui.updateDialog(dt);
      cam.follow(pl.x, pl.y, dt);
      GM.target = (G.ui.dialogOpen() || G.ui.open) ? null : findTarget();
      if (GM.target) G.ui.setAction(GM.target.icon, GM.target.label, GM.target.name);
      G.ui.drawStick(G.input.stick);
      if (G.audio.music) G.audio.music.update();
    },
    draw() { render(GM.t); },
    input(ev) {
      if (G.ui.modalInput(ev)) return true;
      if (G.ui.dialogInput(ev)) return true;
      if (ev.type === 'act') { doAction(); return true; }
      if (ev.type === 'tool') { pl.nextTool(); return true; }
      if (ev.type === 'menu') { G.ui.notebook(); return true; }
      if (ev.type === 'map') { G.map.open(); return true; }
      if (ev.type === 'chat') { G.ui.chat(true); return true; }
      if (ev.type === 'tapWorld' && ev.mouse) {
        // 마우스 클릭: 클릭한 쪽을 바라보고 행동
        const w = cam.toWorld(ev.cx, ev.cy);
        const dx = w.x - pl.x, dy = w.y - (pl.y - 10);
        if (Math.hypot(dx, dy) < TILE * 3) { pl.dir = G.npc.faceDir(dx, dy); doAction(); }
        return true;
      }
      return false;
    },
  });

  // ---------- 씬: 타이틀 ----------
  let titleEl = null;
  G.scene.define('title', {
    enter(args) {
      G.ui.hud(false);
      titleEl = document.createElement('div'); titleEl.className = 'title';
      titleEl.innerHTML = `<div class="logo"><span>몽글숲</span><small>이야기</small></div><div class="tap"></div><div class="title-account"></div><div class="ver">${G.VERSION}</div>`;
      G.ui.root.append(titleEl);
      let leaving = false, canStart = false, startNew = !!(args && args.fresh);
      const go = (forceNew) => {
        if (!titleEl || leaving || !canStart) return; leaving = true;
        removeEventListener('keydown', keyGo); offState();
        G.audio.unlock();
        setTimeout(() => G.audio.sfx('chime'), 60);
        titleEl.classList.add('out');
        setTimeout(() => { titleEl.remove(); titleEl = null; (forceNew || startNew) ? G.scene.replace('create') : startTown(); }, 500);
      };
      const keyGo = (e) => { if (!G.ui.open && !['INPUT', 'BUTTON'].includes(document.activeElement && document.activeElement.tagName)) go(); };
      titleEl.addEventListener('click', (e) => { if (!e.target.closest('.title-account')) go(); }); addEventListener('keydown', keyGo);
      // 계정이 있어야 플레이 (오너 결정 D17: 데이터는 서버가 주인). 상태에 따라 첫 화면을 다시 그린다
      const tap = titleEl.querySelector('.tap'), box = titleEl.querySelector('.title-account');
      const btn = (cls, text, fn) => { const b = document.createElement('button'); b.className = cls; b.textContent = text; b.onclick = (e) => { e.stopPropagation(); G.audio.unlock(); fn(); }; return b; };
      const render = () => {
        if (!titleEl) return;
        const s = G.cloud.view(), meta = G.save.sections.get('meta').get() || {};
        const hasLocal = !!meta.seed; box.innerHTML = ''; canStart = false;
        const busy = ['loading', 'checking', 'registering', 'signing-in', 'syncing', 'reloading', 'redirecting', 'linking-google', 'ready'].includes(s.phase);
        if (!s.configured) { canStart = true; startNew = !hasLocal; tap.textContent = '화면을 톡 눌러 주세요'; return; }
        if (busy) { tap.textContent = '☁️ 서버에서 마을을 확인하는 중…'; return; }
        if (s.phase === 'offline') {
          // 인터넷이 없을 때: 이 기기에 저장된 내 계정 마을이 있으면 이어 하고, 연결되면 서버에 올린다
          const m = (() => { try { return JSON.parse(G.store.getItem(G.cloud.META_KEY) || 'null'); } catch (e) { return null; } })();
          if (hasLocal && m && m.uid) { canStart = true; startNew = false; tap.textContent = '📴 오프라인 — 톡 눌러 이어 하기 (연결되면 서버에 저장)'; }
          else tap.textContent = '📴 인터넷에 연결한 뒤 로그인해 주세요.';
          box.append(btn('btn ghost', '다시 연결하기', () => G.cloud.retry()));
          return;
        }
        if (s.user) {
          if (s.phase === 'conflict') { tap.textContent = '어느 마을로 할지 골라 주세요.'; box.append(btn('btn', '마을 고르기', () => G.ui.conflictPick())); return; }
          if (hasLocal) {
            canStart = true; startNew = false;
            tap.innerHTML = `「${(meta.town || '').replace(/[<>&]/g, '')}」 ${String(G.player.name || '').replace(/[<>&]/g, '')} · 톡 눌러 시작`;
          } else {
            canStart = true; startNew = true;
            tap.textContent = '서버에 저장된 마을이 없어요 — 톡 눌러 새 캐릭터 만들기';
          }
          box.append(btn('btn ghost small', '로그아웃', async () => { if (await G.ui.confirm('로그아웃할까요? 이 기기에서는 마을을 지우고, 계정(서버)에는 그대로 남아요.', '로그아웃', '취소')) { const r = await G.cloud.logoutClear(false); if (!r.ok && await G.ui.confirm('서버 저장을 확인하지 못했어요. 그래도 로그아웃할까요?', '로그아웃', '취소')) G.cloud.logoutClear(true); } }));
          return;
        }
        // 로그인 안 됨: 로그인 또는 회원가입부터. 계정 없이 하던 기존 이용자는 마을 카드를 보여 주고 연결부터 (오너 요청)
        if (hasLocal) {
          const sm = G.save.summary(), esc2 = (x) => String(x || '').replace(/[<>&]/g, '');
          tap.innerHTML = `<b>이 기기에서 하던 마을이 있어요!</b><br>「${esc2(sm.town)}」 ${esc2(sm.name)} · ${G.fmt.money(sm.money)} · 도감 ${sm.dex}종<br><small>계정에 연결해야 계속할 수 있어요. 연결하면 PC·폰 어디서든 이어 해요.</small>`;
        } else tap.textContent = '로그인하거나 회원가입하고 시작해요';
        // 로그인·가입이 끝나면 서버 마을 확인 뒤 바로 게임으로 (새로고침을 거쳐도 이어지게 sessionStorage에 표시)
        const auto = () => { try { sessionStorage.setItem('mg.autogo', '1'); } catch (e) { /* 무시 */ } render(); };
        // 서버 마을을 받으면 새로고침되므로 버튼을 누를 때 미리 표시해 둔다
        const mark = () => { try { sessionStorage.setItem('mg.autogo', '1'); } catch (e) { /* 무시 */ } };
        if (hasLocal) box.append(btn('btn', '이 마을로 새 계정 만들기 (처음이에요)', () => { mark(); G.ui.account('signup', auto); }), btn('btn ghost', '이미 계정이 있어요 (로그인해서 연결)', () => { mark(); G.ui.account('login', auto); }));
        else box.append(btn('btn', '로그인', () => { mark(); G.ui.account('login', auto); }), btn('btn ghost', '회원가입', () => { mark(); G.ui.account('signup', auto); }));
      };
      const autoGo = () => { let f = null; try { f = sessionStorage.getItem('mg.autogo'); } catch (e) { /* 무시 */ } if (f && canStart) { try { sessionStorage.removeItem('mg.autogo'); } catch (e) { /* 무시 */ } setTimeout(() => go(), 300); } };
      const offState = G.on('cloud:state', () => { render(); autoGo(); }) || (() => {});
      render(); autoGo();
    },
    update(dt) { GM.titleT = (GM.titleT || 0) + dt; },
    draw() { drawTitleBg(GM.t); },
  });
  function drawTitleBg(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const w = cv.width, h = cv.height;
    if (G.scenery?.title(ctx, w, h)) return;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe7ff'); g.addColorStop(1, '#ffe9f2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // 큰솜이 언덕 (숨 쉬는 구름양)
    const s = Math.min(w, h) / 360, br = Math.sin(t * 0.8) * 0.02;
    ctx.save(); ctx.translate(w / 2, h * 0.92); ctx.scale(s, s * (1 + br));
    ctx.fillStyle = '#ffffff';
    for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.arc(k * 48, -60 - Math.cos(k * 0.5) * 50, 70, 0, 6.28); ctx.fill(); }
    ctx.fillStyle = '#a5d873'; ctx.beginPath(); ctx.ellipse(0, -90, 170, 40, 0, Math.PI, 0); ctx.fill();
    for (let k = -3; k <= 3; k++) { ctx.fillStyle = k % 2 ? '#6db552' : '#8fd16a'; ctx.beginPath(); ctx.arc(k * 40, -128 - Math.abs(k) * -4, 18, 0, 6.28); ctx.fill(); ctx.fillStyle = '#a7724a'; ctx.fillRect(k * 40 - 2, -112, 4, 14); }
    ctx.restore();
    // 언덕 위 우편지기와 콩알 (10차 회의: 움직이는 첫 화면) + 나비 두 마리
    {
      const s2 = Math.min(w, h) / 360, hop = Math.abs(Math.sin(t * 2.4)) * 10;
      ctx.save(); ctx.translate(w / 2 + 125 * s2, h * 0.92 - 112 * s2 - hop * s2); ctx.scale(s2 * 1.3, s2 * 1.3);
      A.actor.draw(ctx, { species: 'human', look: pl.look && pl.look.skin !== undefined ? pl.look : A.LOOK.def(), x: 0, y: 0, dir: 0, tool: 'net', seed: 1, moving: false }, t);
      A.kongal(ctx, 0, -53, { blink: A.actor.blink(kg, t) }, t);
      ctx.restore();
      for (let k = 0; k < 2; k++) {
        const bx = w / 2 + Math.sin(t * (0.7 + k * 0.3) + k * 2) * w * 0.3, by = h * (0.55 + k * 0.08) + Math.sin(t * 2.1 + k) * 20;
        const f = Math.abs(Math.sin(t * 14 + k)); ctx.save(); ctx.translate(bx, by); ctx.scale(s2 * 2, s2 * 2);
        ctx.fillStyle = k ? '#ffd84d' : '#ffb3c7'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 4 * (0.3 + f * 0.7), -2, 4 * (0.3 + f * 0.7), 3.4, 0, 0, 6.3); ctx.fill(); }
        ctx.fillStyle = '#5b4636'; ctx.fillRect(-0.7, -4, 1.4, 6); ctx.restore();
      }
    }
    // 떠다니는 구름
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let k = 0; k < 5; k++) { const x = ((t * (8 + k * 3) + k * 220) % (w + 300)) - 150, y = h * (0.12 + k * 0.08); ctx.beginPath(); ctx.ellipse(x, y, 60 * s, 18 * s, 0, 0, 6.28); ctx.ellipse(x + 30 * s, y - 10 * s, 30 * s, 16 * s, 0, 0, 6.28); ctx.fill(); }
  }

  // ---------- 씬: 캐릭터 만들기 + 지도 선택 ----------
  let createEl = null;
  G.scene.define('create', {
    enter() {
      const look = Object.assign(A.LOOK.def(), { illu: 'postkeeper' });
      createEl = document.createElement('div'); createEl.className = 'create';
      createEl.innerHTML = '<h2>어떤 우편지기인가요?</h2>';
      const wrap = document.createElement('div'); wrap.className = 'cwrap';
      const pv = G.ui.lookPreview(look, 190);
      const left = document.createElement('div'); left.className = 'cleft'; left.append(pv.el);
      const nameIn = document.createElement('input'); nameIn.placeholder = '이름 (최대 8자)'; nameIn.maxLength = 8; nameIn.value = pl.name || '';
      const townIn = document.createElement('input'); townIn.placeholder = '마을 이름 (최대 8자)'; townIn.maxLength = 8; townIn.value = '몽글숲';
      const ins = document.createElement('div'); ins.className = 'cparts'; ins.append(nameIn, townIn); left.append(ins);
      const right = document.createElement('div'); right.className = 'cright';
      right.append(G.ui.postkeeperPicker(look, pv));
      const note = document.createElement('div'); note.className = 'muted small'; note.textContent = '이름과 모습은 나중에 왼쪽 위 이름표 → 「👕」에서 언제든 바꿀 수 있어요.';
      right.append(note);
      wrap.append(left, right); createEl.append(wrap);
      const next = document.createElement('button'); next.className = 'btn big'; next.textContent = '다음: 지도 고르기';
      createEl.append(next);
      G.ui.root.append(createEl);
      const raf = { stop: () => pv.stop() };
      next.onclick = () => {
        const name = nameIn.value.trim(), town = townIn.value.trim() || '몽글숲';
        if (!name) { nameIn.focus(); nameIn.classList.add('shake'); setTimeout(() => nameIn.classList.remove('shake'), 400); G.audio.sfx('error'); return; }
        raf.stop();
        pl.look = Object.assign({}, look, look.pk ? { pk: Object.assign({}, look.pk) } : {}); pl.name = name; pl.town = town;
        G.audio.sfx('chime');
        chooseMap(createEl);
      };
    },
    exit() { if (createEl) { createEl.remove(); createEl = null; } },
    draw() { drawTitleBg(GM.t); },
  });
  function chooseMap(el) {
    el.innerHTML = '<h2>어느 마을로 이사 갈까요?</h2><div class="muted">지도 세 장 중 하나를 골라 주세요. (강·연못·광장 위치가 달라요)</div>';
    const row = document.createElement('div'); row.className = 'maps';
    const base = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    for (let k = 0; k < 3; k++) {
      const m = G.world.generateValid((base + k * 104729) >>> 0);
      const c = G.map.paintMap(m, G.world.HIGH_ROWS - 4, G.time.season(), true);
      const b = document.createElement('button'); b.className = 'mapcard'; b.append(c);
      const lbl = document.createElement('span'); lbl.textContent = ['첫 번째 지도', '두 번째 지도', '세 번째 지도'][k]; b.append(lbl);
      b.onclick = () => { G.audio.sfx('stamp'); newGame(m.seed); };
      row.append(b);
    }
    el.append(row);
  }
  function newGame(seed) {
    meta.seed = seed; meta.created = G.time.day();
    G.rng.setSeed(seed);
    G.world.build(seed);
    G.world.state.drops = []; G.world.state.gen = 2; // 새 마을은 처음부터 4계절 지도
    const tent = G.world.map.plots.tent;
    pl.x = (tent.door.x) * TILE + 16; pl.y = (tent.door.y + 1) * TILE + 10; pl.dir = 0;
    pl.tools = ['hand']; pl.tool = 'hand';
    G.save.now('new');
    G.scene.replace('town');
    afterWorld(true);
  }
  // 자리 점검 (불러올 때마다): 지도와 어긋난 텃밭·목장은 집 옆 새 자리로(작물·동물째), 놓을 수 없는 자리의 마당 가구는 보관함으로, 집에서 아주 먼 곳이면 집 앞에서 시작
  GM.fixPlaces = () => {
    const W = G.world, m = W.map; if (!m || (G.net && G.net.guest)) return;
    const d = m.plots.tent.door, NAT = new Set(['tree', 'pine', 'fruit', 'flower', 'rock']);
    const bad = (x, y) => { const t = W.tile(x, y), o = W.objAtTile(x, y); return (t !== G.TERR.GRASS && t !== G.TERR.PATH) || (o && !NAT.has(o.kind)); };
    const far = (cx, cy) => Math.hypot(cx - d.x, cy - d.y) > 32;
    const notes = [];
    const f = G.farm.st.field;
    if (f && (far(f.x + f.w / 2, f.y + f.h / 2) || G.farm.st.plots.some((q) => bad(q.tx, q.ty)))) { G.farm.st.lay = 0; G.farm.st.side = 0; G.ranch.st.lay = 0; notes.push('텃밭'); }
    const pen = G.ranch.st.pen;
    if (pen) { let b = far(pen.x + pen.w / 2, pen.y + pen.h / 2); for (let y = pen.y; y < pen.y + pen.h && !b; y++) for (let x = pen.x; x < pen.x + pen.w && !b; x++) if (bad(x, y)) b = true; if (b) { G.ranch.st.lay = 0; notes.push('목장'); } }
    if (G.yard) {
      let n = 0; const keep = [];
      for (const o of G.yard.st.items) {
        const ff = G.data.get('furn', o.f) || { w: 1, h: 1 }; let ok = true;
        for (let y = o.ty; y < o.ty + ff.h && ok; y++) for (let x = o.tx; x < o.tx + ff.w && ok; x++) { const t = W.tile(x, y), ob = W.objAtTile(x, y); if (W.isWater(t) || t === G.TERR.CLIFF || (ob && ob.solid)) ok = false; }
        if (ok) keep.push(o); else { G.storage.slots.push({ id: 'furn:' + o.f, n: 1, x: { c: o.c || 0 } }); n++; }
      }
      if (n) { G.yard.st.items.length = 0; G.yard.st.items.push(...keep); const mg = G.items.compact(G.storage.slots); G.storage.slots.length = 0; G.storage.slots.push(...mg); G.save.mark('yard'); notes.push(`마당 가구 ${n}개(📦 보관함으로)`); }
    }
    if (notes.length && pl.x && far(pl.x / TILE, pl.y / TILE)) { pl.x = d.x * TILE + 16; pl.y = (d.y + 1) * TILE + 10; }
    if (notes.length) { G.save.mark('fix'); GM.fixNote = notes; }
  };
  GM._startTown = () => startTown(); // 시험용
  function startTown() {
    G.rng.setSeed(meta.seed);
    G.world.build(meta.seed);
    // 13차 회의: 4계절 지역 지도로 바뀐 예전 저장 — 집 앞에서 시작, 텃밭·목장은 새 자리로(작물·동물째), 마당 가구는 보관함으로
    // (v0.21.0~0.21.5는 저장을 불러올 때 기본값이 「이미 옮김」으로 채워져 옮기지 않은 채 저장됐다 → 아래 「자리 점검」이 바로잡는다)
    if ((G.world.state.gen || 1) < 2) {
      const tent = G.world.map.plots.tent; pl.x = tent.door.x * TILE + 16; pl.y = (tent.door.y + 1) * TILE + 10;
      Object.assign(G.world.state, { drops: [], shakes: {}, taken: {}, gen: 2 });
      G.farm.st.lay = 0; G.farm.st.side = 0; G.ranch.st.lay = 0;
      let moved = 0;
      if (G.yard) { for (const o of G.yard.st.items) { G.storage.slots.push({ id: 'furn:' + o.f, n: 1, x: { c: o.c || 0 } }); moved++; } G.yard.st.items.length = 0; const mg = G.items.compact(G.storage.slots); G.storage.slots.length = 0; G.storage.slots.push(...mg); G.save.mark('yard'); }
      G.save.mark('world');
      GM.bigMapNote = moved;
    }
    GM.fixPlaces();
    if (!pl.x || !G.world.canStand(pl.x, pl.y, pl.r)) { const tent = G.world.map.plots.tent; pl.x = tent.door.x * TILE + 16; pl.y = (tent.door.y + 1) * TILE + 10; }
    GM.unstick();
    G.scene.replace('town');
    afterWorld(false);
  }
  async function afterWorld(fresh) {
    A.season = G.world.seasonHere(); GM.region = null;
    A.clearCache();
    G.world.refresh(G.time.day());
    if (G.nest.tick(G.time.day())) setTimeout(() => G.ui.toast(`${G.nest.cur().name} 공사가 끝났어요! 집이 넓어졌어요.`, { icon: '🏡', ms: 4000 }), 1500);
    G.requests.daily(G.time.day());
    G.tide.refresh(G.time.day());
    G.farm.ensurePlots(); if (G.ranch.st.pen) G.ranch.ensurePen(); if (!(G.net && G.net.guest)) G.ranch.ensurePony(); G.workshop.ensure(); G.farm.tick(G.time.day()); G.ranch.tick(G.time.day());
    if (!fresh) awayGrow();
    setTimeout(() => GM.checkHigh(), 2500);
    A.loadPostkeeper(A.postkeeperId(pl.look));
    GM.drops = (G.world.state.drops || []).map((d) => Object.assign({ vy: 0, h: 0, t: 0 }, d));
    G.npc.init();
    G.eco.clear();
    cam.follow(pl.x, pl.y, 0, true);
    G.ui.refreshHud();
    GM.started = true;
    G.net?.openIfAllowed();
    if (G.map.prepaint) G.map.prepaint();
    if (GM.fixNote) { const n = GM.fixNote; GM.fixNote = null; setTimeout(() => G.ui.toast(`넓어진 지도에 맞게 ${n.join(' · ')} 자리를 집 옆으로 다시 잡았어요. 🗺️ 지도로 확인해요.`, { icon: '🏡', ms: 5200 }), 2600); }
    if (GM.bigMapNote !== undefined) { const n = GM.bigMapNote; GM.bigMapNote = undefined; setTimeout(() => G.ui.say([{ who: 'sys', text: '마을이 네 배로 넓어졌어요! 🌸 봄 마을 · ☀️ 여름 바닷가 · 🍁 가을 숲 · ❄️ 겨울 산 — 지역마다 계절이 정해져 있어서, 그 계절의 곤충·물고기를 만나러 걸어가면 돼요.' }, { who: 'sys', text: `이웃들은 지역마다 둘씩 새 집으로 이사했고, 텃밭·목장은 집 옆 새 자리로 작물·동물째 옮겼어요.${n ? ` 마당에 놓았던 가구 ${n}개는 📦 보관함에 넣어 뒀어요.` : ''} 🗺️ 지도로 둘러보세요!` }]), 1800); }
    if (!G.quest.st.intro) {
      // 보리 할멈이 텐트 앞으로 마중 나온다
      const b = G.npc.get('bori');
      b.homeX = b.x; b.homeY = b.y;
      b.x = pl.x + 34; b.y = pl.y + 4; b.dir = 1;
      pl.dir = 3;
      await new Promise((r) => setTimeout(r, 700));
      G.npc.pop(b, 'heart');
      await GM.introScript();
      b.x = b.homeX; b.y = b.homeY; b.dir = 0;
      G.ui.hint(G.input.isTouch() ? '왼쪽 화면을 끌어서 걷기 · 노란 버튼으로 행동 · 🏃 달리기 · 🐾 살금' : '방향키/WASD 걷기 · Space 행동·대화 넘기기 · Q 도구 · R 달리기 · C 살금 · M 지도 · I 가방 · Tab 내 정보');
      setTimeout(() => G.ui.hint(''), 6000);
    } else if (!fresh) {
      const k = G.time.st.playDays;
      G.ui.toast(`어서 와요, ${pl.name}! ${G.time.label().date}`, { icon: '🍃' });
      setTimeout(() => G.mail.ritual(), 900);
      setTimeout(() => G.events.checkFirstSnow(), 4000);
      if (G.npc.get('ddalang')) { /* 아침 의식(꿈·우체통)은 M-b */ }
      void k;
    }
  }

  // 북쪽 고지대 열기 (2026-11, 오너: 땅덩이가 작다): 마을에 온 지 3일째 또는 박물관 기증 5점이면 계단이 놓인다
  GM.checkHigh = async (quiet) => {
    const W = G.world; if (!W.map || W.highOpen() || (G.net && G.net.guest)) return false;
    if (!(G.time.st.playDays >= 3 || G.museum.total() >= 5)) return false;
    W.state.high = true; W.state.listsDay = -1; A.dropChunks(); G.save.mark('high');
    if (quiet) return true;
    G.audio.sfx('stamp');
    setTimeout(async () => {
      if (G.ui.dialogOpen()) return G.ui.toast('⛰️ 북쪽 고지대로 가는 계단이 놓였어요! 지도에서 확인해 보세요.', { icon: '⛰️', ms: 5000 });
      await G.ui.say([{ who: 'bori', text: '우편지기! 북쪽 절벽에 나무 계단을 놓았단다. 이제 고지대에도 편지를 나를 수 있겠구나. 콕!' }, { who: 'sys', text: '⛰️ 북쪽 고지대가 열렸어요! 고지대에만 사는 곤충과 화석이 있대요. (지도에서 계단 위치를 볼 수 있어요)' }]);
    }, 1200);
    return true;
  };
  G.on('museum:donate', () => GM.checkHigh());

  // 자리 비운 동안 자란 것 반영 + 알림
  function awayGrow() {
    if (G.net && G.net.guest) { G.time.st.realAt = Date.now(); return; }
    const mins = G.time.offlineCredit(); if (mins < 2) return;
    const crops = G.farm.away(mins), animals = G.ranch.away(mins);
    if (crops || animals) G.ui.toast(`자리 비운 동안 ${crops ? '텃밭 작물이 자랐어요' : ''}${crops && animals ? ' · ' : ''}${animals ? '동물들이 선물을 준비했어요' : ''}!`, { icon: '🌱', ms: 3500 });
  }
  GM.awayGrow = awayGrow;

  // ---------- 이벤트 연결 ----------
  G.on('time:day', (p) => {
    if (!GM.started) return;
    GM.checkHigh();
    G.world.refresh(p.day);
    A.season = G.world.seasonHere();
    G.ui.toast('새 아침! 몽글바람이 새 물건을 실어 왔어요. 나무·바위·상점·부탁이 다시 채워졌어요.', { icon: '🌤️', ms: 3600 });
    G.save.mark('day');
  });
  G.on('quest:done', (p) => { G.wallet.add(300, 'quest'); G.ui.toast(`할 일 완료: ${p.text} (+300몽 · 첫날 ${G.quest.doneCount()}/${G.quest.CARDS.length})`, { icon: '✅', ms: 3000 }); G.audio.sfx('chime'); fxSparkle(pl.x, pl.y - 50, 8); });
  G.on('stamp:earn', (p) => { setTimeout(async () => { G.audio.sfx('stamp'); kongalReact('jump'); await G.ui.say([{ who: 'kongal', text: '꼬물꼬물! (오늘 멋졌어!)' }, { who: 'sys', text: p.id === 'daily' ? '오늘의 부탁을 모두 들어줬어요! 반짝 도장을 하나 받았어요.' : '반짝 도장을 하나 받았어요! 내일은 박물관이 문을 열고, 새 이웃도 온대요.' }]); }, 1400); });
  // 잡았을 때 손맛 (10차 회의): 빛 고리 + 꽃가루, 희귀·새 종·변이는 더 크게 + 살짝 흔들림
  // 몽글소식 (의뢰판 아래 버튼)
  GM.boardNews = async () => {
    if (G.news.available()) { await G.news.open(); return; }
    const tr = G.market.trend();
    await G.ui.say([{ who: 'sys', text: `[몽글소식] 오늘의 유행 바람은 「${tr.name}」 쪽으로 분대요. 땅굴상점에서 조금 더 쳐 준대요.` }, { who: 'sys', text: '게시판 한쪽에 「신문 창간 예정! — 곧 이사 올 다람쥐 기자」라는 쪽지가 붙어 있어요.' }]);
  };
  GM.celebrate = (x, y, big) => {
    const cols = ['#ff6b8b', '#ffd24d', '#7cc35a', '#4d96ff', '#c9b3ff', '#ff9a3a'];
    GM.fx.push({ x, y, vx: 0, vy: 0, t: 0, life: big ? 0.7 : 0.45, kind: 'ring', c: big ? '#ffe066' : '#ffffff', r: big ? 70 : 36 });
    for (let k = 0; k < (big ? 30 : 12); k++) { const a = Math.random() * 6.28, sp = 60 + Math.random() * (big ? 160 : 90); GM.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, g: 260, t: 0, life: 0.8 + Math.random() * 0.5, kind: 'confetti', c: cols[k % cols.length], spin: 6 + Math.random() * 10 }); }
    if (big) { GM.shake = 0.5; if (G.settings.get('vibrate') && navigator.vibrate) navigator.vibrate([30, 40, 30]); }
  };
  G.on('eco:caught', (p) => {
    const sp = G.data.get(p.kind === 'bug' ? 'bugs' : 'fish', p.ix) || G.data.all(p.kind === 'bug' ? 'bugs' : 'fish').find((r) => r.ix === p.ix);
    const big = (sp && sp.tier >= 3) || p.v > 0;
    setTimeout(() => GM.celebrate(pl.x, pl.y - 40, big), 60);
  });
  G.on('dex:new', (p) => {
    if (!p.newSp) return;
    fxSparkle(pl.x, pl.y - 60, 10, '#ffe066'); GM.shake = Math.max(GM.shake || 0, 0.3);
    // 도감 5종마다 작은 축하 선물 (10차 회의: 모으는 재미를 자주 느끼게)
    const n = G.collect.total();
    if (n > 0 && n % 5 === 0) setTimeout(() => { const money = n * 100; G.wallet.add(money, 'dex'); G.audio.sfx('rare'); G.ui.toast(`📖 도감 ${n}종 달성! 보리 할멈이 ${G.fmt.money(money)}을 보냈어요.`, { icon: '🎉', ms: 3500 }); }, 1800);
  });
  G.on('eco:miss', () => { kongalSay(u.pick(G.lines('kongal', 'miss'), Math.random()).text); G.audio.sfx('miss'); });
  G.on('weather:change', () => G.audio && G.audio.ambient && G.audio.ambient(G.weather.now().type));
  G.on('time:hour', () => G.audio.ambient && G.audio.ambient(G.weather.now().type));
  G.on('cam:px', () => A.clearCache());

  Object.assign(GM, { updatePlayer: (dt) => updatePlayer(dt), updateKongal: (dt, t) => updateKongal(dt, t), updateFx: (dt) => updateFx(dt), drawPlayer: (c, t) => drawPlayer(c, t), bubble: (x, y, s, a) => bubble(x, y, s, a), drawHeld: (t) => drawHeld(t), kg, pl, kongalSay: (s) => kongalSay(s), kongalReact: (k) => kongalReact(k), canvas: () => cv, ctx2d: () => ctx });
  GM.resize = () => { cam.resize(); if (GM.started) cam.follow(pl.x, pl.y, 0, true); };

  // ---------- 부팅 ----------
  G.boot = () => {
    cv = document.getElementById('cv'); ctx = cv.getContext('2d', { alpha: false });
    G.dev = /[?&]dev=1/.test(location.search);
    const res = G.save.load();
    if (res.corrupt) console.warn('세이브 손상 — 새로 시작');
    G.time.init();
    G.ui.init();
    G.cloud.init();
    G.input.init(cv);
    cam.resize();
    addEventListener('resize', () => GM.resize());
    // 탭 숨김: 동기 저장 + 루프·오디오 정지
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (GM.started) G.save.now('hide'); G.cloud.flush(); G.loop.stop(); G.audio.suspend(); }
      else { if (GM.started) awayGrow(); G.loop.start(); G.audio.resume(); G.time.tick(true); }
    });
    addEventListener('pagehide', () => { if (G.net) G.net.beforeUnload(); if (GM.started) G.save.now('pagehide'); G.cloud.flush(); });
    setInterval(() => { if (GM.started && G.save.isDirty()) G.save.now('interval'); }, 60000);
    G.loop.add('time', (dt) => { GM.t += dt; if (GM.started && !G.save.paused) { G.time.advance(dt); G.time.st.realAt = Date.now(); } G.time.tick(); });
    G.loop.add('input', (dt) => G.input.update(dt));
    G.loop.add('sim', (dt) => G.scene.update(dt));
    G.loop.add('draw', () => G.scene.draw(ctx));
    const fresh = res.fresh || !meta.seed;
    G.scene.push('title', { fresh });
    G.loop.start();
    if (G.dev && G.devpanel) G.devpanel();
    registerSW();
    // 둥근 폰트 로드 후 글자가 들어간 그림 캐시를 다시 굽는다
    if (document.fonts && document.fonts.load) document.fonts.load('16px Jua').then(() => { G.fontReady = true; G.art.clearCache(); G.art.iconReset && G.art.iconReset(); }).catch(() => {});
  };
  function registerSW() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:' || G.dev) return;
    // 새 버전이 들어오면: 저장하고 바로 새로고침 (예전엔 앱을 완전히 닫아야 적용돼서 업데이트가 안 보였다)
    const hadCtrl = !!navigator.serviceWorker.controller; let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadCtrl || reloading) return; reloading = true;
      if (GM.started) { G.save.now('update'); G.cloud.flush(); }
      G.ui.toast('새 버전으로 바꾸는 중이에요…', { icon: '✨', ms: 2000 });
      setTimeout(() => location.reload(), GM.started ? 900 : 200);
    });
    let registration, lastCheck = 0;
    const checkUpdate = () => {
      const now = Date.now();
      if (!registration || reloading || navigator.onLine === false || now - lastCheck < 15000) return;
      lastCheck = now;
      registration.update().catch(() => { /* 다음 연결에서 다시 확인 */ });
    };
    window.addEventListener('online', checkUpdate);
    window.addEventListener('pageshow', checkUpdate);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
    setInterval(checkUpdate, 2 * 60000);
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      registration = reg;
      checkUpdate();
    }).catch(() => { /* 오프라인 미지원 환경 */ });
  }

  G.modules.add('game');
})(globalThis.G);
