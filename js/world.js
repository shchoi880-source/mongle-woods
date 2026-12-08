// 월드: 결정적 생성(112×96), 타일 질의, 충돌, 오브젝트, 일일 갱신 — r2-기술 T8, 월1b
(function (G) {
  'use strict';
  const u = G.u, TILE = G.C.TILE;
  // 지형 코드
  const T = G.TERR = { GRASS: 0, PATH: 1, SAND: 2, WATER: 3, SEA: 4, HIGH: 5, CLIFF: 6, BRIDGE: 7, PLAZA: 8, STONE: 9 };
  const WALK = new Set([T.GRASS, T.PATH, T.SAND, T.BRIDGE, T.PLAZA, T.STONE]);
  const HIGH_ROWS = 26; // 북쪽 고지대(베타 잠금)

  // 값 노이즈
  function noise2(seed, x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const s = (a, b) => u.hashf(seed, a, b);
    const sx = u.smooth(xf), sy = u.smooth(yf);
    return u.lerp(u.lerp(s(xi, yi), s(xi + 1, yi), sx), u.lerp(s(xi, yi + 1), s(xi + 1, yi + 1), sx), sy);
  }
  function fbm(seed, x, y) { return noise2(seed, x, y) * 0.6 + noise2(seed + 7, x * 2.1, y * 2.1) * 0.3 + noise2(seed + 13, x * 4.3, y * 4.3) * 0.1; }

  // ---------- 생성 ----------
  // 13차 회의(4계절 지역): 지도 하나에 네 지역 — 북서 겨울 산 · 북동 가을 숲 · 남서 봄 마을 · 남동 여름 바닷가.
  // 가운데 큰 강이 동·서를, 구불구불한 경계선(midY)이 남·북을 나눈다. 광장·내 집은 봄 지역 안, 지도 한가운데 가까이.
  const SEASON_OF_REGION = { nw: 'winter', ne: 'autumn', sw: 'spring', se: 'summer' };
  function generate(seed) {
    const W = G.C.MAP_W, H = G.C.MAP_H;
    const terr = new Uint8Array(W * H);
    const R = G.rng.make(u.hash32(seed, 1));
    const at = (x, y) => terr[y * W + x];
    const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) terr[y * W + x] = v; };
    const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

    // 1) 바다·해변 (남쪽 가장자리, 굽이치는 해안선) + 좌우 끝 바다
    const coast = [];
    for (let x = 0; x < W; x++) coast[x] = Math.round(H - 12 + (fbm(seed + 3, x / 17, 0.5) - 0.5) * 9);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = coast[x];
      const edgeX = Math.min(x, W - 1 - x);
      const sideSea = edgeX < 2 + Math.round(fbm(seed + 5, 0.3, y / 9) * 2) && y > HIGH_ROWS;
      if (y >= c + 4 || sideSea) set(x, y, T.SEA);
      else if (y >= c || (edgeX < 4 + Math.round(fbm(seed + 5, 0.3, y / 9) * 2) && y > HIGH_ROWS + 2)) set(x, y, T.SAND);
      else set(x, y, T.GRASS);
    }
    // 2) 북쪽 고지대 + 절벽
    const cliffY = [];
    for (let x = 0; x < W; x++) cliffY[x] = HIGH_ROWS + Math.round((fbm(seed + 9, x / 10, 3.3) - 0.5) * 4);
    for (let x = 0; x < W; x++) { for (let y = 0; y < cliffY[x]; y++) set(x, y, T.HIGH); set(x, cliffY[x], T.CLIFF); }

    // 3) 큰 강: 절벽(폭포)에서 시작해 지도 가운데를 따라 바다까지. 동·서 지역의 경계
    const rx0 = Math.round(W * (0.47 + R() * 0.06));
    const river = [], riverX = new Int16Array(H).fill(rx0);
    let rx = rx0;
    const fall = { x: rx0, y: cliffY[rx0] };
    for (let y = cliffY[rx0]; y < H; y++) {
      rx += Math.round((noise2(seed + 21, y / 7, 1) - 0.5) * 2.2);
      rx = u.clamp(rx, Math.round(W * 0.4), Math.round(W * 0.6));
      river.push([rx, y]); riverX[y] = rx;
      const w = y < cliffY[rx] + 3 ? 2 : 3;
      for (let k = -1; k < w - 1; k++) {
        const x = rx + k;
        if (at(x, y) === T.SEA) continue;
        if (y <= cliffY[x]) continue;
        set(x, y, T.WATER);
      }
      if (at(rx, y) === T.SEA) { for (let yy = y + 1; yy < H; yy++) riverX[yy] = rx; break; }
    }
    for (let y = 0; y <= cliffY[rx0]; y++) set(rx0, y, y === cliffY[rx0] ? T.CLIFF : T.WATER); // 폭포 위 물길(그림용)
    // 남·북 경계선 (지역 나누기용, 지형은 그대로)
    const coastAvg = coast.reduce((a, b) => a + b, 0) / W;
    const midBase = Math.round((HIGH_ROWS + coastAvg) / 2) - 4;
    const midY = new Int16Array(W);
    for (let x = 0; x < W; x++) midY[x] = midBase + Math.round((fbm(seed + 61, x / 22, 7.7) - 0.5) * 14);
    const regionOf = (x, y) => (y < midY[u.clamp(x, 0, W - 1)] ? 'n' : 's') + (x < riverX[u.clamp(y, 0, H - 1)] ? 'w' : 'e');

    // 4) 광장: 봄 지역(남서)의 강 쪽, 지도 한가운데 가까이
    let ply = Math.round(midBase + 14 + R() * 6);
    let plx = Math.round(riverX[ply] - 24 - R() * 6);
    function rectHas(x0, y0, w, h, v) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (inb(x, y) && at(x, y) === v) return true; return false; }
    for (let tries = 0; tries < 20 && rectHas(plx - 6, ply - 5, 13, 11, T.WATER); tries++) plx -= 2;
    for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) {
      if (Math.abs(x) === 5 && Math.abs(y) === 4) continue;
      if (at(plx + x, ply + y) === T.GRASS) set(plx + x, ply + y, T.PLAZA);
    }
    // 내 집 자리 (광장 남서쪽) — 둘레는 텃밭·목장·마당 자리로 비워 둔다
    const home = { x: plx - 17, y: ply + 11 };

    // 5) 연못: 지역마다 하나
    const ponds = [];
    const pondAt = [[0.2, 0.42], [0.8, 0.42], [0.2, 0.78], [0.8, 0.78]];
    for (const [fx, fy] of pondAt) {
      let pcx = Math.round(W * fx + (R() - 0.5) * 18), pcy = Math.round(HIGH_ROWS + (coastAvg - HIGH_ROWS) * (fy - 0.18) * 1.15 + (R() - 0.5) * 10);
      // 광장·내 집과 겹치면 바깥쪽으로 민다
      for (let k = 0; k < 12 && (Math.hypot(pcx - plx, pcy - ply) < 16 || Math.hypot(pcx - home.x, pcy - home.y) < 18); k++) pcx += fx < 0.5 ? -3 : 3;
      const prx = 4 + R() * 1.8, pry = 3 + R() * 1.3;
      for (let y = -7; y <= 7; y++) for (let x = -8; x <= 8; x++) {
        const d = (x * x) / (prx * prx) + (y * y) / (pry * pry) + (noise2(seed + 31 + ponds.length, x / 2, y / 2) - 0.5) * 0.5;
        if (d < 1 && at(pcx + x, pcy + y) === T.GRASS) set(pcx + x, pcy + y, T.WATER);
      }
      ponds.push({ x: pcx, y: pcy });
    }
    const pond = ponds[2];

    // 6) 다리: 큰 강 위 4곳 (첫째·셋째는 징검다리)
    const bridges = [];
    const riverRows = river.filter(([x, y]) => y > cliffY[x] + 4 && y < coast[x] - 2);
    for (const [i, f] of [0.16, 0.4, 0.62, 0.86].entries()) {
      const b = riverRows[Math.floor(riverRows.length * f)]; if (!b) continue;
      const [bx, by] = b; const kind = i % 2 === 0 ? T.STONE : T.BRIDGE;
      for (let x = bx - 3; x <= bx + 3; x++) if (at(x, by) === T.WATER) set(x, by, kind);
      if (kind === T.BRIDGE) for (let x = bx - 3; x <= bx + 3; x++) if (at(x, by + 1) === T.WATER) set(x, by + 1, kind);
      bridges.push({ x: bx, y: by, kind: kind === T.STONE ? 'stone' : 'bridge' });
    }
    // 광장 쪽 다리 순서: [0] 징검다리, [1] 나무 다리 (예전 코드가 기대하는 순서)
    bridges.sort((a, b) => (a.kind === b.kind ? Math.abs(a.y - ply) - Math.abs(b.y - ply) : a.kind === 'stone' ? -1 : 1));
    const ordered = [bridges.find((b) => b.kind === 'stone'), bridges.find((b) => b.kind === 'bridge')].filter(Boolean);
    for (const b of bridges) if (!ordered.includes(b)) ordered.push(b);
    bridges.length = 0; bridges.push(...ordered);

    // 7) 건물 부지
    const objs = [];
    const occ = new Uint8Array(W * H); // 오브젝트 점유
    const noBuild = new Uint8Array(W * H); // 내 집 마당: 다른 건물 금지
    const free = (x, y, w, h, pad = 1, build) => {
      for (let yy = y - pad; yy < y + h + pad; yy++) for (let xx = x - pad; xx < x + w + pad; xx++) {
        if (!inb(xx, yy)) return false;
        const t = at(xx, yy); if (t !== T.GRASS && t !== T.PLAZA && t !== T.PATH) return false;
        if (occ[yy * W + xx]) return false;
        if (build && noBuild[yy * W + xx]) return false;
      }
      return true;
    };
    const occupy = (x, y, w, h) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) occ[yy * W + xx] = 1; };
    // 건물 주변 여유 공간(나무·꽃·바위 금지): 사방 2칸 + 문 앞 3칸
    const reserve = new Uint8Array(W * H);
    const reserveRect = (x0, y0, x1, y1) => { for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) if (inb(xx, yy)) reserve[yy * W + xx] = 1; };
    const reserveAround = (o) => reserveRect(o.tx - 2, o.ty - 2, o.tx + o.w + 2, o.ty + o.h + 4);
    // 건물끼리는 최소 4칸 (오너: 집이 너무 가깝다)
    function place(kind, w, h, cx, cy, extra, pad) {
      const big = w * h >= 4, pd = pad !== undefined ? pad : big ? 4 : 1;
      for (let r = 0; r < 22; r++) for (let a = 0; a < Math.max(1, r * 8); a++) {
        const ang = (a / Math.max(1, r * 8)) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(ang) * r - w / 2), y = Math.round(cy + Math.sin(ang) * r - h / 2);
        if (free(x, y, w, h, pd, big && kind !== 'tent')) {
          occupy(x, y, w, h);
          const o = Object.assign({ kind, tx: x, ty: y, w, h }, extra || {});
          objs.push(o); if (big) reserveAround(o); return o;
        }
      }
      return null;
    }
    const sites = {};
    const doorOf = (o) => ({ x: o.tx + Math.floor(o.w / 2), y: o.ty + o.h });
    let skipHome = false; // 나중에 지은 집·가판대의 길은 내 집 마당(텃밭·목장 자리)을 지나지 않는다
    function carvePath(x0, y0, x1, y1) {
      let x = x0, y = y0; let guard = 0;
      while ((x !== x1 || y !== y1) && guard++ < 900) {
        if (at(x, y) === T.GRASS && !occ[y * W + x] && !(skipHome && noBuild[y * W + x])) set(x, y, T.PATH);
        const dx = x1 - x, dy = y1 - y;
        if (Math.abs(dx) > Math.abs(dy) || (Math.abs(dx) === Math.abs(dy) && guard % 2)) x += Math.sign(dx); else y += Math.sign(dy);
        if (at(x, y) === T.PLAZA) break;
      }
    }
    // 강 건너 건물은 가장 가까운 다리를 지나 광장으로
    function road(o) {
      const d = o.door; if (!d) return;
      const west = d.x < riverX[u.clamp(d.y, 0, H - 1)];
      if (west) { carvePath(d.x, d.y, plx, ply); return; }
      const br = bridges.slice().sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
      if (!br) { carvePath(d.x, d.y, plx, ply); return; }
      carvePath(d.x, d.y, br.x + 4, br.y); carvePath(br.x - 4, br.y, plx, ply);
    }
    sites.oak = place('bigoak', 2, 2, plx, ply - 1, { solid: true }, 1); // 할아버지 참나무 (광장 중앙)
    sites.shop = place('stall', 4, 3, plx - 10, ply - 4, { solid: true });
    sites.post = place('post', 4, 3, plx + 10, ply - 5, { solid: true });
    sites.tent = place('tent', 3, 2, home.x, home.y, { solid: true }, 2);
    if (sites.tent) { const t = sites.tent; for (let yy = t.ty - 4; yy < t.ty + 20; yy++) for (let xx = t.tx - 16; xx < t.tx + t.w + 16; xx++) if (inb(xx, yy)) noBuild[yy * W + xx] = 1; reserveRect(t.tx - 16, t.ty - 2, t.tx + t.w + 16, t.ty + 18); }
    sites.museum = place('signboard', 1, 1, plx + 4, ply + 6, { solid: true, text: 'museum' });
    for (const key of ['shop', 'post', 'tent']) { const o = sites[key]; if (!o) continue; o.door = doorOf(o); road(o); }
    // 주민 집: 지역마다 둘 (봄 — 딸랑·라임 / 여름 — 소금·호떡 / 가을 — 쫑알·뭉치 / 겨울 — 단추·몽실)
    const rxAt = (y) => riverX[u.clamp(Math.round(y), 0, H - 1)];
    const nY = HIGH_ROWS + (midBase - HIGH_ROWS) * 0.55, sY = midBase + (coastAvg - midBase) * 0.5;
    const HOUSES = [
      ['house1', 'ddalang', plx - 10, ply - 15], ['house3', 'lime', plx - 26, ply - 8],
      ['house2', 'sogeum', rxAt(sY) + 30, coastAvg - 18], ['house6', 'hotteok', rxAt(sY) + 48, coastAvg - 24],
      ['house4', 'jjongal', rxAt(nY) + 28, nY + 4], ['house7', 'mungchi', rxAt(nY) + 46, nY - 4],
      ['house5', 'danchu', rxAt(nY) - 30, nY + 4], ['house8', 'mongsil', rxAt(nY) - 48, nY - 4],
    ];
    for (const [key, owner, cx, cy] of HOUSES) {
      const o = place('house', 4, 3, cx, cy, { solid: true, owner });
      if (o) { sites[key] = o; o.door = doorOf(o); road(o); }
    }
    // 조약돌 박물관: 여름 지역, 다리 건너 바로
    { const o = place('museum', 4, 3, rxAt(ply) + 18, ply + 6, { solid: true }); if (o) { sites.museum2 = o; o.door = doorOf(o); road(o); } }

    // 8) 랜드마크·소품
    const lamp = (x, y) => place('lamp', 1, 1, x, y, { solid: true });
    lamp(plx - 6, ply + 4); lamp(plx + 6, ply - 4); lamp(plx + 6, ply + 4);
    for (const b of bridges) lamp(b.x + 4, b.y - 1);
    place('bench', 2, 1, plx - 3, ply + 3, { solid: true }, 1);
    place('mailbox', 1, 1, (sites.tent ? sites.tent.tx + 4 : plx), sites.tent ? sites.tent.ty + 1 : ply, { solid: true }, 0);
    place('board', 2, 1, plx + 3, ply + 3, { solid: true }, 1);
    // 등불 기둥 10개 (L3) — 1번은 광장 옆, 나머지는 네 지역에 고루
    const lanternAt = [[0, 0], [0.24, 0.34], [0.76, 0.3], [0.3, 0.6], [0.7, 0.62], [0.12, 0.86], [0.88, 0.84], [0.56, 0.9], [0.18, 0.5], [0.84, 0.52]];
    for (let n = 1; n <= 10; n++) {
      let o = null;
      if (n === 1) { for (let k = 0; k < 8 && !o; k++) { const a = -Math.PI / 2 + k * 0.6, r = 6 + k; o = place('lantern', 1, 1, plx + Math.cos(a) * r * 1.2, ply + Math.sin(a) * r * 0.8, { solid: true, n }); } continue; }
      const [fx, fy] = lanternAt[n - 1];
      o = place('lantern', 1, 1, W * fx, HIGH_ROWS + 4 + (coastAvg - HIGH_ROWS - 8) * fy, { solid: true, n });
    }

    // 9) 나무: 노이즈 숲 + 띄엄띄엄 (겨울 산은 전나무가 많다)
    const KINDS = { winter: ['pine', 'pine', 'pine', 'tree'], autumn: ['tree', 'tree', 'tree', 'fruit'], spring: ['tree', 'tree', 'tree', 'pine', 'fruit'], summer: ['tree', 'tree', 'fruit', 'pine'] };
    for (let y = HIGH_ROWS + 2; y < H - 4; y++) for (let x = 2; x < W - 2; x++) {
      if (at(x, y) !== T.GRASS || occ[y * W + x] || reserve[y * W + x]) continue;
      const f = fbm(seed + 41, x / 9, y / 9);
      const near = dist2(x, y, plx, ply) < 196; // 광장 반경 14칸은 듬성듬성
      const p = (f > 0.62 ? 0.26 : f > 0.5 ? 0.07 : 0.02) * (near ? 0.25 : 1);
      if (u.hashf(seed, x, y, 77) < p && free(x, y, 1, 1, 1) && dist2(x, y, plx, ply) > 64) {
        const list = KINDS[SEASON_OF_REGION[regionOf(x, y)]];
        const k = list[Math.floor(u.hashf(seed, x, y, 78) * list.length)];
        occupy(x, y, 1, 1);
        objs.push({ kind: k, tx: x, ty: y, w: 1, h: 1, solid: true });
      }
    }
    // 고지대 나무 (장식)
    for (let y = 1; y < HIGH_ROWS - 2; y++) for (let x = 1; x < W - 1; x++) {
      if (at(x, y) !== T.HIGH) continue;
      if (u.hashf(seed, x, y, 79) < 0.1 && at(x, y + 1) === T.HIGH && at(x, y + 2) === T.HIGH && x !== rx0) {
        objs.push({ kind: u.hashf(seed, x, y, 80) < 0.5 ? 'pine' : 'tree', tx: x, ty: y, w: 1, h: 1, solid: true, deco: true });
      }
    }
    // 10) 꽃밭·바위
    for (let y = HIGH_ROWS + 2; y < H - 4; y++) for (let x = 2; x < W - 2; x++) {
      if (at(x, y) !== T.GRASS || occ[y * W + x] || reserve[y * W + x]) continue;
      const f = noise2(seed + 51, x / 5, y / 5);
      if (f > 0.72 && u.hashf(seed, x, y, 81) < 0.55) {
        occupy(x, y, 1, 1);
        objs.push({ kind: 'flower', tx: x, ty: y, w: 1, h: 1, solid: false, var: Math.floor(u.hashf(seed, x, y, 82) * 4) });
      } else if (u.hashf(seed, x, y, 83) < 0.006 && free(x, y, 1, 1, 1)) {
        occupy(x, y, 1, 1);
        objs.push({ kind: 'rock', tx: x, ty: y, w: 1, h: 1, solid: true });
      }
    }
    objs.push({ kind: 'falls', tx: fall.x, ty: fall.y, w: 1, h: 1, solid: true, deco: true });
    // 숲 한가운데면 그 자리 나무·꽃·바위를 치우고 짓는다 (맨 끝에 덧붙여 다른 물체 자리는 그대로)
    const NAT = new Set(['tree', 'pine', 'fruit', 'flower', 'rock']);
    function placeClear(kind, w, h, cx, cy, extra) {
      const natAt = new Map(); for (const ob of objs) if (NAT.has(ob.kind)) natAt.set(ob.ty * W + ob.tx, ob);
      for (let r = 0; r < 26; r++) for (let a = 0; a < Math.max(1, r * 8); a++) {
        const ang = (a / Math.max(1, r * 8)) * Math.PI * 2, x = Math.round(cx + Math.cos(ang) * r - w / 2), y = Math.round(cy + Math.sin(ang) * r - h / 2);
        let ok = true;
        for (let yy = y - 3; yy < y + h + 3 && ok; yy++) for (let xx = x - 3; xx < x + w + 3 && ok; xx++) {
          if (!inb(xx, yy)) { ok = false; break; }
          const t = at(xx, yy), i = yy * W + xx;
          if (t !== T.GRASS && t !== T.PATH) ok = false; else if (noBuild[i]) ok = false; else if (occ[i] && !natAt.has(i)) ok = false;
        }
        if (!ok || (kind === 'lamp' && at(x, y) !== T.GRASS)) continue;
        for (let yy = y - 1; yy < y + h + 2; yy++) for (let xx = x - 1; xx < x + w + 1; xx++) { const i = yy * W + xx, ob = natAt.get(i); if (ob) { objs.splice(objs.indexOf(ob), 1); natAt.delete(i); occ[i] = 0; } }
        occupy(x, y, w, h); const o = Object.assign({ kind, tx: x, ty: y, w, h, solid: true }, extra || {}); objs.push(o); return o;
      }
      return null;
    }
    // 13차 회의 3단계: 새 이웃 집 넷 (지역마다 하나)
    skipHome = true;
    for (const [key, owner, cx, cy] of [['house9', 'bongbong', plx - 46, ply - 2], ['house10', 'bogeul', rxAt(sY) + 66, coastAvg - 14], ['house11', 'dodam', rxAt(nY) + 66, nY + 12], ['house12', 'sobok', rxAt(nY) - 66, nY + 12]]) {
      const o = placeClear('house', 4, 3, cx, cy, { owner });
      if (o) { sites[key] = o; o.door = doorOf(o); road(o); }
    }
    // 13차 회의 5단계: 지역마다 이웃 둘 더 (그림이 올라오면 이사)
    for (const [key, owner, cx, cy] of [['house13', 'sappun', plx - 58, ply + 16], ['house14', 'boksul', plx + 12, ply + 28],
      ['house15', 'mongdol', rxAt(sY) + 28, sY - 4], ['house16', 'allok', rxAt(sY) + 90, coastAvg - 26],
      ['house17', 'totol', rxAt(nY) + 92, nY - 8], ['house18', 'bamtol', rxAt(nY) + 18, nY - 14],
      ['house19', 'pogeun', rxAt(nY) - 92, nY - 8], ['house20', 'hayang', rxAt(nY) - 18, nY - 14]]) {
      const o = placeClear('house', 4, 3, cx, cy, { owner });
      if (o) { sites[key] = o; o.door = doorOf(o); road(o); }
    }
    // 13차 회의 4단계: 지역 가판대 셋 (무인) — 그 지역 씨앗·요리법·가구, 특산물은 비싸게 산다
    for (const [key, shop, cx, cy] of [['stall_summer', 'summer', rxAt(sY) + 40, coastAvg - 34], ['stall_autumn', 'autumn', rxAt(nY) + 38, nY + 16], ['stall_winter', 'winter', rxAt(nY) - 38, nY + 16]]) {
      const o = placeClear('stall', 4, 3, cx, cy, { shop });
      if (o) { sites[key] = o; o.door = doorOf(o); road(o); }
    }
    // 가로등 (오너: 벌레 나오는 가로등도 있어?) — 밤 나방은 가로등 근처에만 나오는데, 겨울 산에는 하나도 없어서
    // 겨울 지역 나방(밤나무산누에나방)을 만날 수 없었다. 지역마다 마을 쪽에 둘씩 (맨 끝에 덧붙여 다른 물체 자리는 그대로)
    for (const [cx, cy] of [[rxAt(nY) - 40, nY + 6], [rxAt(nY) - 70, nY + 2], [rxAt(nY) + 40, nY + 6], [rxAt(nY) + 72, nY + 2],
      [rxAt(sY) + 44, coastAvg - 28], [rxAt(sY) + 76, coastAvg - 20], [plx - 34, ply - 4], [plx - 50, ply + 10]]) {
      placeClear('lamp', 1, 1, cx, cy, { streetlamp: true });
    }
    const plots = Object.fromEntries(Object.entries(sites).filter(([, o]) => o).map(([k, o]) => [k, { x: o.tx, y: o.ty, w: o.w, h: o.h, door: o.door }]));
    return { seed, gen: 2, w: W, h: H, terr, objs, plaza: { x: plx, y: ply }, pond, ponds, fall, bridges, plots, cliffY, coast, riverX, midY };
  }
  function dist2(ax, ay, bx, by) { return (ax - bx) * (ax - bx) + (ay - by) * (ay - by); }

  // BFS 검증: 광장에서 모든 문·해변·다리 양쪽에 걸어서 갈 수 있는가
  function validate(m) {
    const W = m.w, H = m.h;
    const block = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) block[i] = WALK.has(m.terr[i]) ? 0 : 1;
    for (const o of m.objs) if (o.solid) for (let y = o.ty; y < o.ty + o.h; y++) for (let x = o.tx; x < o.tx + o.w; x++) block[y * W + x] = 1;
    const seen = new Uint8Array(W * H);
    const sx = m.plaza.x, sy = m.plaza.y + 2;
    const q = [sy * W + sx]; seen[q[0]] = 1;
    // 시작점이 막혀 있으면 주변에서 찾는다
    if (block[q[0]]) { for (let d = 1; d < 5 && block[q[0]]; d++) q[0] = (sy + d) * W + sx; seen[q[0]] = 1; }
    while (q.length) {
      const i = q.pop(); const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (seen[j] || block[j]) continue; seen[j] = 1; q.push(j);
      }
    }
    const errs = [];
    for (const [k, p] of Object.entries(m.plots)) if (p.door && !seen[p.door.y * W + p.door.x]) errs.push('door:' + k);
    let sand = 0, sandReach = 0, grass = 0, grassReach = 0;
    for (let i = 0; i < W * H; i++) {
      if (m.terr[i] === T.SAND && !block[i]) { sand++; if (seen[i]) sandReach++; }
      if (m.terr[i] === T.GRASS && !block[i]) { grass++; if (seen[i]) grassReach++; }
    }
    if (sandReach < sand * 0.85) errs.push('beach ' + sandReach + '/' + sand);
    if (grassReach < grass * 0.9) errs.push('grass ' + grassReach + '/' + grass);
    if (m.bridges.length < 2) errs.push('bridges');
    for (const k of ['shop', 'post', 'tent', 'house1', 'oak']) if (!m.plots[k]) errs.push('plot:' + k);
    return { ok: errs.length === 0, errs };
  }

  // 유효한 맵이 나올 때까지 시드를 바꿔 시도
  function generateValid(seed) {
    for (let k = 0; k < 30; k++) {
      const s = (seed + k * 7919) >>> 0;
      const m = generate(s); const v = validate(m);
      if (v.ok) return m;
    }
    return generate(seed);
  }

  // ---------- 런타임 월드 ----------
  const state = { gen: 2, seed: 0, taken: {}, dailyDay: -1, listsDay: -1, digs: [], shells: [], drops: [], shakes: {}, firstBalloon: false };
  const W = {
    map: null, objGrid: null,
    T, generate, generateValid, validate, HIGH_ROWS,
    state,
    build(seed) {
      const m = generateValid(seed);
      W.map = m; state.seed = m.seed;
      W.index();
      W.highland(m);
      return m;
    },
    // 고지대 준비 (지도 생성 뒤, 결정적): 절벽 계단 3곳 + 고지대 꽃밭·바위 (물체 목록 끝에 붙여 기존 번호는 그대로)
    highland(m) {
      if (m.stairs) return;
      const at = (x, y) => W.tile(x, y), seed = m.seed;
      m.stairs = [];
      for (const fx of [0.12, 0.3, 0.5, 0.7, 0.88]) {
        let best = null;
        for (let d = 0; d < 20 && !best; d++) for (const s of [1, -1]) {
          const x = Math.round(m.w * fx) + d * s; if (x < 3 || x > m.w - 4) continue;
          for (let y = HIGH_ROWS - 4; y < HIGH_ROWS + 5; y++) if (at(x, y) === T.CLIFF && at(x, y - 1) === T.HIGH && (at(x, y + 1) === T.GRASS || at(x, y + 1) === T.PATH) && !W.objAtTile(x, y + 1) && !(m.fall && m.fall.x === x)) { best = { x, y }; break; }
          if (best) break;
        }
        if (best) m.stairs.push(best);
      }
      const used = new Set(m.objs.filter((o) => o.ty < HIGH_ROWS + 2).map((o) => o.tx + ',' + o.ty));
      for (let y = 2; y < HIGH_ROWS - 1; y++) for (let x = 2; x < m.w - 2; x++) {
        if (at(x, y) !== T.HIGH || used.has(x + ',' + y) || m.stairs.some((s) => Math.abs(s.x - x) < 2 && Math.abs(s.y - y) < 3)) continue;
        const f = u.hashf(seed, x, y, 91), n = (Math.sin(x * 0.35 + seed % 7) + Math.cos(y * 0.42 + seed % 5)) * 0.5;
        if (n > 0.55 && f < 0.5) m.objs.push({ kind: 'flower', tx: x, ty: y, w: 1, h: 1, solid: false, var: Math.floor(u.hashf(seed, x, y, 92) * 4), high: true });
        else if (f > 0.993) m.objs.push({ kind: 'rock', tx: x, ty: y, w: 1, h: 1, solid: true, high: true });
      }
      W.index();
    },
    index() {
      const m = W.map;
      W.objGrid = new Int32Array(m.w * m.h).fill(-1);
      m.objs.forEach((o, i) => { o.i = i; if (o.gone) return; for (let y = o.ty; y < o.ty + o.h; y++) for (let x = o.tx; x < o.tx + o.w; x++) W.objGrid[y * m.w + x] = i; });
    },
    tile(tx, ty) { const m = W.map; if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return T.SEA; return m.terr[ty * m.w + tx]; },
    tileAt(x, y) { return W.tile(Math.floor(x / TILE), Math.floor(y / TILE)); },
    objAtTile(tx, ty) { const m = W.map; if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return null; const i = W.objGrid[ty * m.w + tx]; return i >= 0 ? m.objs[i] : null; },
    isWater(t) { return t === T.WATER || t === T.SEA; },
    // 이 칸의 계절 (13차 회의: 지역마다 계절이 정해져 있다)
    SEASON_OF_REGION,
    regionAt(tx, ty) {
      const m = W.map; if (!m || !m.riverX) return null;
      const x = u.clamp(Math.floor(tx), 0, m.w - 1), y = u.clamp(Math.floor(ty), 0, m.h - 1);
      return (y < m.midY[x] ? 'n' : 's') + (x < m.riverX[y] ? 'w' : 'e');
    },
    seasonAt(tx, ty) { const r = W.regionAt(tx, ty); return r ? SEASON_OF_REGION[r] : (G.time ? G.time.season() : 'spring'); },
    seasonHere() { const p = G.player; return p && W.map ? W.seasonAt(p.x / TILE, p.y / TILE) : 'spring'; },
    // 북쪽 고지대 (2026-11 열기): 열리면 고지대 땅과 절벽 계단으로 걸어 다닌다
    highOpen: () => !!state.high,
    isStair: (tx, ty) => !!(W.map && W.map.stairs && W.map.stairs.some((s) => s.x === tx && s.y === ty)),
    walkableTile(tx, ty) {
      const t = W.tile(tx, ty);
      if (state.high && (t === T.HIGH || (t === T.CLIFF && W.isStair(tx, ty)))) { const o = W.objAtTile(tx, ty); return !(o && o.solid); }
      if (!WALK.has(t)) return false;
      const o = W.objAtTile(tx, ty); if (o && o.solid) return false;
      return !(G.yard && G.yard.blocked(tx, ty)); // 마당에 놓은 가구
    },
    // 자연물(나무·꽃·바위) 치우기 — 밭 구역 등. 지도는 그대로 두고 그 물체만 없는 것으로 (매번 같은 자리라 결정적)
    clearNatural(x0, y0, w, h) {
      const m = W.map; if (!m) return 0; let n = 0;
      for (const o of m.objs) {
        if (o.gone || !['tree', 'pine', 'fruit', 'flower', 'rock'].includes(o.kind)) continue;
        if (o.tx < x0 + w && o.tx + o.w > x0 && o.ty < y0 + h && o.ty + o.h > y0) { o.gone = true; n++; }
      }
      if (n) W.index();
      return n;
    },
    // 길 찾기 (타일 BFS, 4방향): 픽셀 (x,y) → 목표 (tx,ty) 근처 설 수 있는 칸까지. 타일 가운데 점 목록 또는 null
    // 울타리 안(내 목장·텃밭): 이웃과 곤충은 들어오지 않는다 (오너: 밭·목장 안에 막 들어온다)
    fenced(tx, ty) {
      if (G.net && G.net.guest) return false;
      const p = G.ranch && G.ranch.st.pen;
      if (p && tx >= p.x - 1 && tx <= p.x + p.w && ty >= p.y && ty <= p.y + p.h) return true;
      const f = G.farm && G.farm.st.field;
      return !!f && tx >= f.x - 1 && tx <= f.x + f.w && ty >= f.y - 1 && ty <= f.y + f.h;
    },
    fencedAt(x, y) { return W.fenced(Math.floor(x / TILE), Math.floor(y / TILE)); },
    findPath(x, y, tx, ty, max = 9000, avoidFence) {
      const m = W.map; if (!m) return null; const w = m.w, h = m.h;
      const sx = Math.floor(x / TILE), sy = Math.floor(y / TILE), gx = Math.floor(tx / TILE), gy = Math.floor(ty / TILE);
      if (sx === gx && sy === gy) return [];
      const goal = (cx, cy) => Math.abs(cx - gx) + Math.abs(cy - gy) <= 1 && W.walkableTile(cx, cy) && !(avoidFence && W.fenced(cx, cy));
      const prev = new Map(), start = sy * w + sx; prev.set(start, start);
      const q = [start]; let end = -1;
      for (let qi = 0; qi < q.length && qi < max; qi++) {
        const c = q[qi], cx = c % w, cy = (c / w) | 0;
        if (c !== start && goal(cx, cy)) { end = c; break; }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const ni = ny * w + nx; if (prev.has(ni) || !W.walkableTile(nx, ny) || (avoidFence && W.fenced(nx, ny) && !W.fenced(cx, cy))) continue;
          prev.set(ni, c); q.push(ni);
        }
      }
      if (end < 0) return null;
      const path = []; for (let c = end; c !== start; c = prev.get(c)) path.push({ x: (c % w) * TILE + 16, y: ((c / w) | 0) * TILE + 18 });
      path.reverse(); if (path.length) { path[path.length - 1] = { x: tx, y: ty }; }
      return path;
    },
    // 원(반경 r)이 (x,y)에 있을 수 있는가 — 4방향 샘플
    canStand(x, y, r) {
      const pts = [[0, 0], [r, 0], [-r, 0], [0, r * 0.6], [0, -r * 0.6]];
      for (const [dx, dy] of pts) if (!W.walkableTile(Math.floor((x + dx) / TILE), Math.floor((y + dy) / TILE))) return false;
      return true;
    },
    // 축 분리 이동 (벽 미끄러짐)
    move(e, dx, dy) {
      if (dx && W.canStand(e.x + dx, e.y, e.r)) e.x += dx;
      else if (dx) { // 모서리 미끄러짐
        for (const s of [4, -4]) if (W.canStand(e.x + dx, e.y + s, e.r)) { e.y += s * 0.5; break; }
      }
      if (dy && W.canStand(e.x, e.y + dy, e.r)) e.y += dy;
      else if (dy) {
        for (const s of [4, -4]) if (W.canStand(e.x + s, e.y + dy, e.r)) { e.x += s * 0.5; break; }
      }
    },
    // 물 종류: river / pond / sea
    waterKind(tx, ty) {
      const t = W.tile(tx, ty); if (t === T.SEA) return 'sea'; if (t !== T.WATER) return null;
      return (W.map.ponds || [W.map.pond]).some((p) => Math.abs(tx - p.x) < 10 && Math.abs(ty - p.y) < 8) ? 'pond' : 'river';
    },
    // ---------- 일일 갱신: 화석 자리 4, 조개 4~7, 나무 흔들기 초기화 ----------
    refresh(day) {
      if (state.dailyDay !== day) { state.dailyDay = day; state.taken = {}; state.shakes = {}; }
      if (state.listsDay === day) return;
      state.listsDay = day;
      const m = W.map; const R = G.rng.stream(G.rng.KEYS.DAY, day, 1);
      const grassFree = (tx, ty) => (W.tile(tx, ty) === T.GRASS || (state.high && W.tile(tx, ty) === T.HIGH)) && !W.objAtTile(tx, ty);
      // 화석 자리 (오너: 잘 안 나오고 하루 4개 고정이라 별로) — 넓어진 지도에 맞게 마을마다 4곳 + 열린 고지대 4곳,
      // 하나 파면 몇 분 뒤 다른 곳에 새 자리가 생긴다(하루 12번까지)
      state.digs = [];
      const top = state.high ? 3 : HIGH_ROWS + 3;
      const quota = { nw: 4, ne: 4, sw: 4, se: 4, high: state.high ? 4 : 0 }, got = { nw: 0, ne: 0, sw: 0, se: 0, high: 0 };
      for (let k = 0, guard = 0; guard < 6000 && Object.keys(quota).some((q) => got[q] < quota[q]); guard++) {
        const tx = 3 + Math.floor(R() * (m.w - 6)), ty = top + Math.floor(R() * (m.h - top - 7));
        if (!grassFree(tx, ty) || state.digs.some((d) => Math.abs(d.tx - tx) + Math.abs(d.ty - ty) < 6)) continue;
        const q = ty < HIGH_ROWS ? 'high' : W.regionAt(tx, ty); if (!q || got[q] >= quota[q]) continue;
        got[q]++; state.digs.push({ tx, ty, id: 'dig' + k }); k++;
      }
      if (!state.xdigs || state.xdigs.day !== day) state.xdigs = { day, list: [], n: 0 };
      for (const d of state.xdigs.list) state.digs.push(d);
      state.shells = [];
      const nShell = 10 + Math.floor(R() * 6); // 넓어진 해변 (예전 4~7)
      const shellRows = G.data.all('shells');
      for (let k = 0, guard = 0; k < nShell && guard < 800; guard++) {
        const tx = 2 + Math.floor(R() * (m.w - 4)), ty = Math.floor(m.h * 0.7 + R() * m.h * 0.3);
        if (W.tile(tx, ty) !== T.SAND || W.objAtTile(tx, ty)) continue;
        const sh = u.pickW(shellRows, R());
        state.shells.push({ tx, ty, id: 'sh' + k, item: 'shell:' + sh.id }); k++;
      }
    },
    isTaken: (id) => !!state.taken[id],
    take(id) {
      state.taken[id] = 1; G.save.mark('take');
      if (String(id).startsWith('dig') || String(id).startsWith('dx')) setTimeout(() => W.respawnDig(), 4 * 60e3);
    },
    // 판 자리 대신 다른 곳에 새 화석 자리 (내 근처는 피해서 — 돌아다니며 찾게)
    respawnDig() {
      const m = W.map, x = state.xdigs; if (!m || !x || x.day !== state.dailyDay || x.n >= 12) return;
      const p = G.player, ptx = p ? p.x / TILE : 0, pty = p ? p.y / TILE : 0, top = state.high ? 3 : HIGH_ROWS + 3;
      for (let g = 0; g < 400; g++) {
        const tx = 3 + Math.floor(Math.random() * (m.w - 6)), ty = top + Math.floor(Math.random() * (m.h - top - 7));
        if (Math.hypot(tx - ptx, ty - pty) < 18) continue;
        if (!((W.tile(tx, ty) === T.GRASS || (state.high && W.tile(tx, ty) === T.HIGH)) && !W.objAtTile(tx, ty))) continue;
        if (state.digs.some((d) => Math.abs(d.tx - tx) + Math.abs(d.ty - ty) < 6)) continue;
        const d = { tx, ty, id: 'dx' + x.day + '_' + (x.n++) }; x.list.push(d); state.digs.push(d); G.save.mark('dig'); return;
      }
    },
  };
  G.world = W;

  G.save.section('world', {
    v: 1,
    def: () => ({ seed: 0, dailyDay: -1, taken: {}, shakes: {}, drops: [], firstBalloon: false }),
    get: () => ({ gen: state.gen || 1, xdigs: state.xdigs || null, seed: state.seed, dailyDay: state.dailyDay, taken: state.taken, shakes: state.shakes, drops: state.drops, firstBalloon: state.firstBalloon, high: !!state.high }),
    set: (d) => {
      state.gen = d.gen || 1; state.xdigs = d.xdigs || null; state.seed = d.seed; state.taken = d.taken || {}; state.shakes = d.shakes || {}; state.drops = d.drops || []; state.firstBalloon = !!d.firstBalloon; state.high = !!d.high;
      // 일일 목록(화석 자리·조개)은 시드·날짜에서 재생성하므로 저장하지 않는다
      state.dailyDay = d.dailyDay; state.listsDay = -1;
    },
  });

  G.modules.add('world');
})(globalThis.G);
