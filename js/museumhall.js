// 걸어 다니는 박물관 (11차 회의 결정 1): 박물관 천막에 들어가면 로비(화석관) · 왼쪽 문 곤충 온실 · 오른쪽 문 수족관
// 기증한 생물이 유리 상자·어항 속에서 움직이고, 아직 없는 자리는 검은 실루엣과 「?」. 앞에 서서 행동 = 이름·사는 곳·때
(function (G) {
  'use strict';
  const TILE = G.C.TILE, A = G.art;
  const MH = G.museumHall = { inside: false, hall: 'lobby' };
  const HALLS = {
    lobby: { w: 18, h: 20, name: '🦴 화석관', wall: '#e9dfcf', wall2: '#d9ccb6', floor: ['#cfc6b8', '#c2b8a8'] },
    bug: { w: 16, h: 21, name: '🦋 곤충 온실', wall: '#d6efd0', wall2: '#bfe3b6', floor: ['#bcd9a0', '#aecd92'] },
    fish: { w: 16, h: 29, name: '🐟 수족관', wall: '#2f5f86', wall2: '#27507a', floor: ['#8fb4cc', '#82a8c2'] },
  };
  const LOC = { flower: '꽃 근처', air: '하늘', tree: '나무', ground: '땅 위', lamp: '밤 가로등 근처', rock: '바위', river: '강', pond: '연못', sea: '바다', surface: '물 위', water: '물가' };
  const KIND = { bug: ['bug', 'bugs'], fish: ['fish', 'fish'], sea: ['sea', 'sea'], fossil: ['fossil', 'fossils'] };
  let RW = 0, RH = 0, ox = 0, oy = 0, PXr = 2, saved = null, slots = [];

  // ---------- 전시 칸 만들기 ----------
  function buildSlots(hall) {
    const out = [];
    const grid = (list, kind, rows, xs) => { let i = 0; for (const y of rows) for (const x of xs) { if (i >= list.length) return; out.push({ x, y, kind, r: list[i++] }); } };
    const xs14 = []; for (let x = 1; x <= 14; x++) xs14.push(x);
    // 2026-12 생물 300종: 곤충 118 · 물고기+바다 179 · 화석 48 → 관을 길게 늘리고 화면이 플레이어를 따라간다
    if (hall === 'bug') grid(G.data.all('bugs'), 'bug', [3, 5, 7, 9, 11, 13, 15, 17, 19], xs14);
    else if (hall === 'fish') grid(G.data.all('fish').map((r) => ({ r, k: 'fish' })).concat(G.data.all('sea').map((r) => ({ r, k: 'sea' }))), 'mix', [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27], xs14);
    else {
      // 화석관: 공룡 뼈대 8대(머리·몸통·꼬리 3칸 한 받침) + 낱개 화석 24점 (가운데는 통로)
      const all = G.data.all('fossils'), dinos = [...new Set(all.filter((f) => f.dino).map((f) => f.dino))];
      dinos.forEach((d, k) => { const x0 = [1, 5, 10, 14][k % 4], y = k < 4 ? 8 : 11; all.filter((f) => f.dino === d).sort((a, b) => a.part - b.part).forEach((f) => out.push({ x: x0 + f.part, y, kind: 'fossil', r: f })); });
      grid(all.filter((f) => !f.dino), 'fossil', [14, 17], [1, 2, 3, 4, 5, 6, 11, 12, 13, 14, 15, 16]);
    }
    for (const s of out) if (s.kind === 'mix') { s.kind = s.r.k; s.r = s.r.r; }
    return out;
  }
  const donated = (s) => G.museum.donated(s.kind, s.r.ix);
  const iconId = (s) => `${KIND[s.kind][0]}:${s.r.id}`;
  const icon = (s) => A.sprite('mhi:' + iconId(s), 32, 32, (g) => A.drawIcon(g, iconId(s), 0));
  const shadow = (s) => A.sprite('mhs:' + iconId(s), 32, 32, (g) => { A.drawIcon(g, iconId(s), 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#3a3048'; g.fillRect(0, 0, 32, 32); });

  // ---------- 들어가기·나가기·문 ----------
  MH.enter = (hall = 'lobby', from) => {
    const pl = G.player;
    if (!MH.inside) { saved = { x: pl.x, y: pl.y }; if (G.ranch) G.ranch.dismount(); G.fishing.cancel(true); }
    MH.inside = true; MH.hall = hall; slots = buildSlots(hall); if (A.charImg) A.charImg('slowpoke');
    const H = HALLS[hall]; RW = H.w * TILE; RH = H.h * TILE;
    if (hall === 'lobby') { if (from === 'bug') { pl.x = TILE * 1.2; pl.y = TILE * 5.6; pl.dir = 3; } else if (from === 'fish') { pl.x = RW - TILE * 1.2; pl.y = TILE * 5.6; pl.dir = 1; } else { pl.x = RW / 2; pl.y = RH - 10; pl.dir = 2; } }
    else { pl.x = RW / 2; pl.y = RH - 10; pl.dir = 2; }
    G.game.mover = move;
    if (!G.scene.is('museum_in')) G.scene.push('museum_in'); else layout();
    G.audio.sfx('open');
    if (!G.museum.st.greetedHall && !(G.settings && G.settings.get('museumHallSeen'))) { G.museum.st.greetedHall = true; G.settings.set('museumHallSeen', true); setTimeout(() => G.ui.say([{ who: 'slowpoke', text: '어서… 오게나…. 여기는… 화석관이고…. 왼쪽 문은… 곤충 온실…, 오른쪽 문은… 수족관이라네….' }, { who: 'slowpoke', text: '기증해 준… 친구들이… 저마다… 자리를… 잡았다네…. 빈 자리는… 자네가… 채워 주게나….' }]), 300); }
  };
  MH.exit = () => {
    const pl = G.player; MH.inside = false; G.game.mover = null;
    if (saved) { pl.x = saved.x; pl.y = saved.y + 8; } pl.dir = 0;
    if (G.game.unstick) G.game.unstick();
    G.scene.pop(); G.audio.sfx('close'); G.ui.refreshHud();
  };
  function layout() {
    const cv = G.game.canvas();
    PXr = Math.min(G.cam.PX * 1.15, cv.width / (RW + 30));
    ox = (cv.width / PXr - RW) / 2; follow();
  }
  // 관이 화면보다 길면 플레이어를 따라 위아래로
  function follow() {
    const vh = G.game.canvas().height / PXr;
    if (RH + 140 <= vh) { oy = (vh - RH) / 2 - 4; return; }
    oy = Math.max(vh - RH - 34, Math.min(64, vh / 2 - G.player.y));
  }
  // 문: 로비 아래(밖) · 로비 왼쪽(온실) · 로비 오른쪽(수족관) · 각 관 아래(로비)
  const DOOR_Y = 5.6;
  function move(e, dx, dy) {
    const H = HALLS[MH.hall];
    const free = (x, y) => {
      const sideDoor = MH.hall === 'lobby' && Math.abs(y - DOOR_Y * TILE) < 18;
      if ((x < e.r && !sideDoor) || (x > RW - e.r && !sideDoor)) return false;
      if (y < 2 * TILE + 8) return false;
      if (y > RH - 4 && Math.abs(x - RW / 2) > 22) return false;
      for (const s of slots) if (x > s.x * TILE - 4 && x < (s.x + 1) * TILE + 4 && y > s.y * TILE + 4 && y < (s.y + 1) * TILE + 8) return false;
      if (MH.hall === 'lobby' && x > (H.w / 2 - 1.5) * TILE && x < (H.w / 2 + 1.5) * TILE && y < 3 * TILE + 10) return false; // 박사님 책상
      return true;
    };
    if (free(e.x + dx, e.y)) e.x += dx;
    if (free(e.x, e.y + dy)) e.y += dy;
  }
  function checkDoors() {
    const pl = G.player;
    if (pl.y > RH + 12) { if (MH.hall === 'lobby') MH.exit(); else MH.enter('lobby', MH.hall); return true; }
    if (MH.hall === 'lobby' && pl.x < -6) { MH.enter('bug'); return true; }
    if (MH.hall === 'lobby' && pl.x > RW + 6) { MH.enter('fish'); return true; }
    return false;
  }
  // 앞에 있는 전시 칸 / 박사님
  function target() {
    const pl = G.player, D4 = [[0, 1], [-1, 0], [0, -1], [1, 0]], [dx, dy] = D4[pl.dir];
    const fx = pl.x + dx * 24, fy = pl.y + dy * 24 - 6;
    for (const s of slots) if (fx > s.x * TILE - 4 && fx < (s.x + 1) * TILE + 4 && fy > s.y * TILE - 6 && fy < (s.y + 1) * TILE + 10) return { s };
    if (MH.hall === 'lobby' && Math.abs(pl.x - RW / 2) < TILE * 1.6 && pl.y < 4.2 * TILE) return { doc: true };
    if ((MH.hall === 'fish' || MH.hall === 'bug') && pl.y < 3 * TILE + 4 && pl.dir === 2) return { view: true };
    return null;
  }
  // 도감 카드 (오너: 눌러도 볼 게 없다 — 큰 그림·희귀도·계절·장소·크기 기록·값)
  const TIER = ['', '흔해요', '조금 드물어요', '드물어요', '아주 드물어요', '전설이에요'];
  const hours = (h) => !h || (h.length === 1 && h[0][0] === 0 && h[0][1] === 24) ? '하루 종일' : h.map(([a, b]) => `${a}~${b}시`).join(', ');
  const dinoParts = (d) => G.data.all('fossils').filter((f) => f.dino === d).sort((a, b) => a.part - b.part);
  // 카드용 조립 뼈대 그림 (전시실과 같은 자리 맞춤). 기증 안 한 조각은 흐릿하게
  function dinoCanvas(r) {
    const L = DINO_FIT[r.dino]; if (!L) return null;
    const K = 2.4, W = 140, H = 84, cv = document.createElement('canvas'); cv.width = W * K * 2; cv.height = H * K * 2; cv.style.width = W * K + 'px'; cv.style.maxWidth = '100%';
    const g = cv.getContext('2d'); g.scale(K * 2, K * 2);
    const ps = dinoParts(r.dino), bx = W / 2 + L.bx, yb = H - 8;
    const put = (f, cx, cy, w, h, rot = 0) => {
      const own = G.museum.st.fossil.has(f.ix); g.save(); if (!own) g.globalAlpha = 0.18; g.translate(cx, cy); if (rot) g.rotate(rot);
      if (f.ix === r.ix) { g.shadowColor = 'rgba(255,200,60,0.95)'; g.shadowBlur = 6; }
      G.itemArt.own(g, f.own, 0, w, h); g.restore();
      if (!own) { g.fillStyle = 'rgba(90,70,50,0.7)'; g.font = G.fontPx(10); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', cx, cy); }
    };
    g.save(); g.globalAlpha = 0.15; A.paint.blob(g, W / 2, yb + 1, 52, 4, '#3a2a1a', null); g.restore();
    put(ps[2], bx + L.t[0], yb + L.t[1], L.t[2], L.t[3], L.t[4]);
    put(ps[1], bx, yb - L.b[1] / 2, L.b[0], L.b[1]);
    put(ps[0], bx + L.h[0], yb + L.h[1], L.h[2], L.h[3], L.h[4]);
    return cv;
  }
  // 사는 지역 (달력 달 대신 — 마을이 계절 지역으로 나뉜 뒤로 달은 쓰지 않는다)
  const SN = { spring: '🌸 봄 마을', summer: '☀️ 여름 바닷가', autumn: '🍁 가을 숲', winter: '❄️ 겨울 산' };
  function regionText(s) {
    const r = s.r; if (s.kind === 'fossil') return '';
    if (r.high) return '⛰️ 고지대';
    const qs = s.kind === 'sea' ? G.tide.regionsOf(r) : G.eco.regionsOf(r);
    return qs.length >= 4 ? '어느 마을이나' : qs.map((q) => SN[q]).join(' · ');
  }
  function showCard(s, where, when) {
    const r = s.r, has = donated(s), id = iconId(s), fossil = s.kind === 'fossil';
    const caught = fossil ? has : G.collect.has(s.kind, r.ix);
    const best = !fossil && G.collect.best(s.kind, r.ix), unit = s.kind === 'bug' ? 'mm' : 'cm';
    G.audio.sfx(has ? 'chime' : 'tap');
    const dinoTitle = fossil && r.dino && G.museum.dinoBuilt(r.dino) ? `🦖 ${r.dinoName} 골격` : null;
    return G.ui.modal(dinoTitle || (has ? r.name : caught ? `${r.name} (기증 전)` : '빈 자리'), (body) => {
      const card = document.createElement('div'); card.className = 'dexcard' + (has ? '' : ' empty');
      const big = document.createElement('div'); big.className = 'dexart';
      // 공룡 조각 (오너: 다 모았는데 보기를 누르면 부위가 1개만 나온다): 조립된 뼈대 전체를 크게, 이 조각은 금빛 테두리
      const dino = fossil && r.dino && G.museum.dinoBuilt(r.dino) && dinoCanvas(r);
      if (dino) { big.classList.add('dexdino'); big.append(dino); }
      else { const im = new Image(); im.src = A.iconURL(id, 160); im.alt = ''; big.append(im); }
      if (!has && !dino) big.append(Object.assign(document.createElement('span'), { className: 'dexq', textContent: '?' }));
      const info = document.createElement('div'); info.className = 'dexinfo';
      const row = (k, v) => { const d = document.createElement('div'); d.className = 'dexrow'; d.innerHTML = `<b></b><span></span>`; d.querySelector('b').textContent = k; d.querySelector('span').textContent = v; info.append(d); };
      if (!fossil) {
        row('희귀도', '★'.repeat(r.tier || 1) + '☆'.repeat(Math.max(0, 5 - (r.tier || 1))) + ' ' + (TIER[r.tier] || ''));
        row('만나는 곳', r.cloud ? '☁️ 구름섬에서만' : `${when}${r.hours ? ' · ' + hours(r.hours) : ''}`);
        row('만나는 곳', r.cloud ? '☁️ 구름섬' : r.high ? `북쪽 고지대 ${where}` : where);
        if (has || caught) row('크기 기록', best ? `${best}${unit}` : '아직 재 보지 않았어요');
      } else {
        if (r.dino) { const ps = dinoParts(r.dino), n = ps.filter((f) => G.museum.st.fossil.has(f.ix)).length; row('공룡', `${r.dinoName} (${n === ps.length ? (G.museum.dinoBuilt(r.dino) ? '골격 복원 완료!' : '화석 다 모음 · 복원 전') : `${n}/${ps.length} 조각`})`); row('조각', ps.map((f) => `${G.museum.st.fossil.has(f.ix) ? '✅' : '❔'} ${f.name.replace(r.dinoName, '').trim() || f.name}`).join(' · ')); }
        row('찾는 곳', '삽으로 땅의 금 간 자국을 파요');
      }
      if (has || caught) row('팔면', G.fmt.money(r.val));
      const say = document.createElement('div'); say.className = 'dexsay';
      say.textContent = has ? (fossil ? '🐢 「아주… 오래전… 몽글숲에… 살던… 친구라네….」' : `🐢 「${r.name}…. ${TIER[r.tier] === '전설이에요' ? '이걸… 보게 될 줄이야…!' : '고맙네…. 손님들이… 아주… 좋아한다네….'}」`)
        : caught ? '🐢 「오오…, 잡았구먼…! 로비에서… 나에게… 기증해 주게나….」' : `🐢 「아직… 비어 있는… 자리라네…. ${fossil ? '삽으로… 파 보게나….' : '그림자를… 잘 보게나….'}」`;
      card.append(big, info); body.append(card, say);
      // 오너: 다시 누르면 닫히고 — 행동 버튼(Space)을 한 번 더 누르거나 그림을 누르면 닫힌다
      if (G.ui.open) G.ui.open.closeOnAct = true;
      big.style.cursor = 'pointer'; big.onclick = () => G.ui.open && G.ui.open.close();
    });
  }
  async function act() {
    const tg = target(), pl = G.player;
    if (!tg) { if (pl.y > RH - 30) { if (MH.hall === 'lobby') MH.exit(); else MH.enter('lobby', MH.hall); } else { pl.squash = 0.12; G.audio.sfx('bump'); } return; }
    if (tg.doc) { await G.museum.talk(); slots = buildSlots(MH.hall); return; }
    if (tg.view) { G.museumView.open(MH.hall); return; }
    const s = tg.s, r = s.r, say = (text) => ({ who: 'slowpoke', text });
    const where = LOC[r.loc] || (s.kind === 'sea' ? '썰물 때 바닷가 웅덩이' : s.kind === 'fossil' ? '땅의 금 간 자국' : '');
    // 조립 전엔 조각 하나씩 카드로 보고(오너), 다 모았는데 아직 안 맞췄으면 카드를 닫은 뒤 박사님이 맞출지 물어본다
    await showCard(s, where, regionText(s));
    if (s.kind === 'fossil' && r.dino && G.museum.dinoDone(r.dino) && !G.museum.dinoBuilt(r.dino)) await G.museum.askBuild(r.dino);
  }

  // ---------- 장면 ----------
  G.scene.define('museum_in', {
    world: false, opaque: true,
    enter() { layout(); G.ui.refreshHud(); },
    resume() { layout(); },
    update(dt) {
      const t = G.game.t;
      G.game.updatePlayer(dt); G.game.updateKongal(dt, t); G.game.updateFx(dt);
      G.ui.updateDialog(dt); G.ui.drawStick(G.input.stick);
      if (G.audio.music) G.audio.music.update();
      if (checkDoors()) return;
      const tg = target();
      if (G.ui.dialogOpen() || G.ui.open) G.ui.setAction('✋', '', '');
      else if (tg && tg.doc) G.ui.setAction('🐢', '말 걸기', '느림보 박사');
      else if (tg && tg.view) G.ui.setAction('👀', '크게 보기', MH.hall === 'fish' ? '큰 수족관' : '곤충 정원');
      else if (tg) G.ui.setAction('🔍', '보기', donated(tg.s) ? tg.s.r.name : '빈 자리');
      else G.ui.setAction('🚪', G.player.y > RH - 30 ? '나가기' : '', '');
    },
    draw(ctx) { draw(ctx, G.game.t); },
    input(ev) {
      if (G.museumView && G.museumView.el) { if (ev.type === 'back' || ev.type === 'act') G.museumView.close && G.museumView.close(); return true; } // 관람창이 열려 있으면 닫기만
      if (G.ui.modalInput(ev)) return true;
      if (G.ui.dialogInput(ev)) return true;
      if (ev.type === 'menu') { G.ui.notebook(); return true; }
      if (ev.type === 'map') { G.map.open(); return true; }
      if (ev.type === 'act') { act(); return true; }
      if (ev.type === 'tapWorld') { // 전시칸을 손가락·마우스로 톡
        const dpr = Math.min(globalThis.devicePixelRatio || 1, 2), x = ev.cx * dpr / PXr - ox, y = ev.cy * dpr / PXr - oy;
        const s = slots.find((q) => x > q.x * TILE - 2 && x < (q.x + 1) * TILE + 2 && y > q.y * TILE - 8 && y < (q.y + 1) * TILE + 6);
        if ((MH.hall === 'fish' || MH.hall === 'bug') && y < 2 * TILE && y > -10 && x > 0 && x < RW) { G.museumView.open(MH.hall); return true; }
        if (s) { const r = s.r; showCard(s, LOC[r.loc] || (s.kind === 'sea' ? '썰물 때 바닷가 웅덩이' : ''), regionText(s)); return true; }
        return false;
      }
      if (ev.type === 'back') { MH.exit(); return true; }
      return false;
    },
  });

  // ---------- 그리기 ----------
  function draw(ctx, t) {
    const cv = G.game.canvas(), H = HALLS[MH.hall], P = A.paint, L = '#5b4636';
    follow();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2e2838'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(PXr, 0, 0, PXr, ox * PXr, oy * PXr);
    const wallH = 2 * TILE;
    // 벽
    P.rrect(ctx, -10, -14, RW + 20, wallH + 14, [14, 14, 0, 0], H.wall, L, 2);
    for (let x = 0; x < RW; x += 32) { ctx.fillStyle = H.wall2; ctx.fillRect(x + 4, -8, 24, wallH - 4); }
    G.scenery?.material(ctx, 'paper', [0, -8, RW, wallH + 8], 0.44, 'multiply');
    if (MH.hall === 'fish') { // 큰 벽 수조
      const gr = ctx.createLinearGradient(0, -8, 0, wallH); gr.addColorStop(0, '#5ab4e0'); gr.addColorStop(1, '#2a6f9a'); P.rrect(ctx, 20, -6, RW - 40, wallH - 6, 10, gr, '#1f4a6a', 2);
      for (let k = 0; k < 7; k++) { const x = 30 + ((t * 18 + k * 73) % (RW - 60)), y = 10 + (k * 13) % 34; ctx.globalAlpha = 0.5; P.blob(ctx, x, y, 7, 3, '#cfe8ff'); ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x - 12, y - 3); ctx.lineTo(x - 12, y + 3); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
      for (let k = 0; k < 10; k++) { const ph = (t * 0.4 + k / 10) % 1; ctx.strokeStyle = `rgba(255,255,255,${1 - ph})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(40 + k * 45, wallH - 10 - ph * 50, 2 + k % 2, 0, 6.3); ctx.stroke(); }
    }
    if (MH.hall === 'bug') for (let k = 0; k < 6; k++) { const x = 30 + k * 85; P.rrect(ctx, x, 6, 60, 46, 8, 'rgba(255,255,255,0.45)', '#7aa86a', 1.5); ctx.fillStyle = 'rgba(120,170,100,0.5)'; ctx.fillRect(x + 29, 6, 2, 46); ctx.fillRect(x, 28, 60, 2); }
    if (MH.hall === 'lobby') { P.rrect(ctx, RW / 2 - 70, 4, 140, 26, 10, '#fff8ea', L, 1.6); ctx.fillStyle = '#5d6f68'; ctx.font = G.fontPx(13); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`조약돌 박물관 · ${G.museum.total()}점`, RW / 2, 17.5); }
    // 바닥
    ctx.save(); ctx.beginPath(); ctx.rect(-10, wallH, RW + 20, RH - wallH + 10); ctx.clip();
    for (let y = wallH; y < RH + 10; y += 32) for (let x = -32; x < RW + 32; x += 32) { ctx.fillStyle = ((x + y) / 32) % 2 ? H.floor[0] : H.floor[1]; ctx.fillRect(x, y, 32, 32); }
    G.scenery?.material(ctx, 'stone', [-10, wallH, RW + 20, RH - wallH + 10], 0.43, 'soft-light');
    ctx.restore();
    ctx.fillStyle = 'rgba(40,30,50,0.15)'; ctx.fillRect(-10, wallH, RW + 20, 8);
    // 문
    const door = (x, y, w, h) => P.rrect(ctx, x, y, w, h, 6, '#9fd0a8', L, 1.3);
    door(RW / 2 - 20, RH - 4, 40, 12);
    if (MH.hall === 'lobby') {
      P.rrect(ctx, -10, DOOR_Y * TILE - 22, 12, 40, 4, '#3a3048', null); P.rrect(ctx, RW - 2, DOOR_Y * TILE - 22, 12, 40, 4, '#3a3048', null);
      P.rrect(ctx, 6, DOOR_Y * TILE - 46, 66, 18, 8, '#e3f3d8', L, 1); P.rrect(ctx, RW - 72, DOOR_Y * TILE - 46, 66, 18, 8, '#d8ecf8', L, 1);
      ctx.font = G.fontPx(11); ctx.fillStyle = '#5b4636'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('← 곤충 온실', 39, DOOR_Y * TILE - 36.5); ctx.fillText('수족관 →', RW - 39, DOOR_Y * TILE - 36.5);
      // 박사님 책상 + 박사님
      P.rrect(ctx, RW / 2 - 44, 2 * TILE + 4, 88, 26, 6, '#c98e5a', L, 1.5);
      const doc = A.charImg && A.charImg('slowpoke');
      if (doc) ctx.drawImage(doc, RW / 2 - 18, 2 * TILE - 34, 36 * doc.naturalWidth / doc.naturalHeight, 40);
    } else {
      P.rrect(ctx, RW / 2 - 34, RH - 30, 68, 16, 8, '#fff8ea', L, 1); ctx.font = G.fontPx(11); ctx.fillStyle = '#5b4636'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('↓ 로비', RW / 2, RH - 21.5);
    }
    // 전시물 + 플레이어 y정렬
    const R = [];
    for (const s of slots) R.push({ sy: (s.y + 1) * TILE, draw: () => drawSlot(ctx, s, t) });
    R.push({ sy: G.player.y, draw: () => G.game.drawPlayer(ctx, t) });
    R.sort((a, b) => a.sy - b.sy); for (const r of R) r.draw();
    // 관 이름 + 채운 수
    const n = slots.filter(donated).length;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(255,250,241,0.92)'; const label = `${H.name}  ${n}/${slots.length}`;
    ctx.font = G.fontPx(15 * Math.min(2, G.cam.PX)); const tw = ctx.measureText(label).width + 28 * Math.min(2, G.cam.PX);
    const bx = cv.width / 2 - tw / 2, by = (oy - 6) * PXr - 40 * Math.min(2, G.cam.PX) * 0.5;
    ctx.beginPath(); ctx.roundRect(bx, Math.max(8, by), tw, 30 * Math.min(2, G.cam.PX) * 0.8, 14); ctx.fill();
    ctx.fillStyle = '#5b4636'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, cv.width / 2, Math.max(8, by) + 12 * Math.min(2, G.cam.PX));
  }
  function drawSlot(ctx, s, t) {
    const P = A.paint, x = s.x * TILE, y = s.y * TILE, has = donated(s), seed = s.r.ix * 1.7;
    if (s.kind === 'bug') {
      P.rrect(ctx, x + 2, y + 22, 28, 10, 3, '#a8784a', '#5b4636', 1.2);
      P.rrect(ctx, x + 3, y - 4, 26, 27, 5, 'rgba(220,245,255,0.35)', '#7a9aa8', 1.2);
      P.blob(ctx, x + 16, y + 20, 11, 3, '#7cb84e', null);
      if (has) { const bob = Math.sin(t * 2.4 + seed) * 2.2, sx = Math.sin(t * 1.1 + seed) * 3; ctx.drawImage(icon(s), x + 5 + sx, y + 1 + bob, 22, 22); }
      else { ctx.globalAlpha = 0.35; ctx.drawImage(shadow(s), x + 6, y + 2, 20, 20); ctx.globalAlpha = 1; qmark(ctx, x + 16, y + 10); }
      P.blob(ctx, x + 8, y + 2, 2, 5, 'rgba(255,255,255,0.5)', null);
    } else if (s.kind === 'fish' || s.kind === 'sea') {
      P.rrect(ctx, x + 2, y + 24, 28, 8, 3, '#6a7a8a', '#3a4a5a', 1.2);
      const gr = ctx.createLinearGradient(0, y - 4, 0, y + 24); gr.addColorStop(0, '#9fdcf5'); gr.addColorStop(1, '#4e9ec8');
      P.rrect(ctx, x + 2, y - 4, 28, 28, 6, gr, '#2f6a8a', 1.3);
      P.blob(ctx, x + 16, y + 21, 12, 2.6, '#e8d8a8', null);
      ctx.strokeStyle = '#5aa548'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x + 7, y + 21); ctx.quadraticCurveTo(x + 4 + Math.sin(t * 2 + seed) * 2, y + 12, x + 7, y + 6); ctx.stroke();
      if (has) {
        const sw = Math.sin(t * 0.9 + seed), dir = Math.cos(t * 0.9 + seed) > 0 ? 1 : -1;
        ctx.save(); ctx.translate(x + 16 + sw * 5, y + 9 + Math.sin(t * 1.7 + seed) * 2); ctx.scale(s.kind === 'fish' ? dir : 1, 1); ctx.drawImage(icon(s), -10, -10, 20, 20); ctx.restore();
        const ph = (t * 0.6 + seed) % 1; ctx.strokeStyle = `rgba(255,255,255,${1 - ph})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x + 24, y + 18 - ph * 18, 1.5, 0, 6.3); ctx.stroke();
      } else { ctx.globalAlpha = 0.35; ctx.drawImage(shadow(s), x + 7, y, 18, 18); ctx.globalAlpha = 1; qmark(ctx, x + 16, y + 9); }
      P.blob(ctx, x + 7, y + 2, 1.6, 5, 'rgba(255,255,255,0.45)', null);
    } else if (s.r.dino && G.museum.dinoBuilt(s.r.dino)) {
      // 공룡 뼈대: 세 칸짜리 큰 받침 위에 꼬리·몸통·머리를 이어 세운다 (몸통 칸에서 한 번에 그림).
      // 오너: 다 모으기 전엔 기존처럼 따로 놓고, 다 모아서 박사님께 맞춰 달라고 하면 합쳐서 세운다
      if (s.r.part !== 1) return;
      const parts = G.data.all('fossils').filter((f) => f.dino === s.r.dino).sort((a, b) => a.part - b.part);
      const x0 = x - TILE + 2, w = TILE * 3 - 4;
      P.rrect(ctx, x0, y + 10, w, 22, 4, '#d8d0c4', '#7a6a5a', 1.3); P.rrect(ctx, x0 - 3, y + 6, w + 6, 7, 3, '#efe6d6', '#7a6a5a', 1.3);
      // 오너: 조각을 조립하면 어떤 모습? — 그림은 모두 머리가 오른쪽. 꼬리(뒤)·몸통·머리(앞)를 이어 붙여 한 마리로 세운다
      const L = DINO_FIT[s.r.dino] || DINO_FIT.trex, bx = x + 16 + L.bx, yb = y + 7, bob = Math.sin(t * 1.2 + seed) * 0.5;
      const own = parts.map((f) => G.museum.st.fossil.has(f.ix)), n = own.filter(Boolean).length, done = n === parts.length;
      const put = (f, cx, cy, w, h, rot = 0) => { const k = parts.indexOf(f); ctx.save(); if (!own[k]) ctx.globalAlpha *= 0.2; ctx.translate(cx, cy); if (rot) ctx.rotate(rot); if (!G.itemArt.own(ctx, f.own, 0, w, h)) { const id = 'fossil:' + f.id; ctx.drawImage(A.sprite('mhi:' + id, 32, 32, (g) => A.drawIcon(g, id, 0)), -w / 2, -h / 2, w, w); } ctx.restore(); if (!own[k]) qmark(ctx, cx, cy); };
      ctx.save(); ctx.globalAlpha = 0.18; P.blob(ctx, x + 16, yb + 1, 46, 4, '#3a2a1a', null); ctx.restore();
      put(parts[2], bx + L.t[0], yb + L.t[1], L.t[2], L.t[3], L.t[4]);
      put(parts[1], bx, yb - L.b[1] / 2 + bob, L.b[0], L.b[1]);
      put(parts[0], bx + L.h[0], yb + L.h[1] + bob, L.h[2], L.h[3], L.h[4]);
      const label = done ? '🦴 ' + s.r.dinoName : n ? `${s.r.dinoName} ${n}/${parts.length}` : `공룡 뼈대 0/${parts.length}`;
      ctx.font = G.fontPx(8); const pw = Math.min(w - 6, ctx.measureText(label).width + 14);
      P.rrect(ctx, x + 16 - pw / 2, y + 17, pw, 12, 5, done ? '#fff3c8' : '#f1ebe0', done ? '#b08a3a' : '#9a8a78', 1);
      ctx.fillStyle = '#6a4a20'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + 16, y + 23.5);
    } else {
      P.rrect(ctx, x + 4, y + 8, 24, 24, 3, '#d8d0c4', '#7a6a5a', 1.3); P.rrect(ctx, x + 1, y + 4, 30, 7, 3, '#e8e0d4', '#7a6a5a', 1.3);
      if (has) { ctx.drawImage(icon(s), x + 3, y - 22, 26, 26); }
      else { ctx.globalAlpha = 0.3; ctx.drawImage(shadow(s), x + 4, y - 20, 24, 24); ctx.globalAlpha = 1; qmark(ctx, x + 16, y - 8); }
    }
  }
  // 공룡 뼈대 조립 자리 (몸통 가운데 기준): b=[몸통 너비, 높이], h/t=[x, 바닥에서 y, 너비, 높이, 기울기]
  const DINO_FIT = {
    trex: { bx: 2, b: [54, 46], h: [30, -44, 30, 24], t: [-40, -32, 40, 16, 0.12] },
    triceratops: { bx: 2, b: [56, 38], h: [31, -24, 30, 28], t: [-40, -26, 36, 14, 0.15] },
    stegosaurus: { bx: 2, b: [56, 44], h: [30, -19, 26, 14], t: [-40, -22, 40, 16, 0.1] },
    brachiosaurus: { bx: -2, b: [52, 42], h: [30, -50, 30, 44], t: [-40, -30, 40, 12, 0.1] },
    ankylosaurus: { bx: 2, b: [54, 36], h: [32, -18, 26, 18], t: [-40, -20, 38, 16, 0] },
    pachycephalosaurus: { bx: 2, b: [48, 44], h: [30, -42, 26, 26], t: [-38, -34, 40, 12, 0.1] },
    pteranodon: { bx: -2, b: [56, 44], h: [22, -36, 32, 20, 0.15], t: [-32, -26, 22, 8, 0] },
    plesiosaurus: { bx: -2, b: [50, 34], h: [32, -34, 34, 28], t: [-38, -18, 30, 12, 0] },
  };
  function qmark(ctx, x, y) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = G.fontPx(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x, y); }

  G.modules.add('museumhall');
})(globalThis.G);
