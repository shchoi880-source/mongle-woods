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
  function generate(seed) {
    const W = G.C.MAP_W, H = G.C.MAP_H;
    const terr = new Uint8Array(W * H);
    const R = G.rng.make(u.hash32(seed, 1));
    const at = (x, y) => terr[y * W + x];
    const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) terr[y * W + x] = v; };
    const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

    // 1) 바다·해변 (남쪽 가장자리, 굽이치는 해안선) + 좌우 끝 바다
    const coast = [];
    for (let x = 0; x < W; x++) coast[x] = Math.round(H - 11 + (fbm(seed + 3, x / 14, 0.5) - 0.5) * 8);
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

    // 3) 강: 절벽(폭포)에서 시작해 바다까지 굽이침
    const rx0 = Math.round(W * (0.3 + R() * 0.4));
    const river = [];
    let rx = rx0;
    const fall = { x: rx0, y: cliffY[rx0] };
    for (let y = cliffY[rx0]; y < H; y++) {
      rx += Math.round((noise2(seed + 21, y / 7, 1) - 0.5) * 2.2);
      rx = u.clamp(rx, 18, W - 19);
      river.push([rx, y]);
      const w = y < cliffY[rx] + 3 ? 2 : 3;
      for (let k = -1; k < w - 1; k++) {
        const x = rx + k;
        if (at(x, y) === T.SEA) continue;
        if (y <= cliffY[x]) continue;
        set(x, y, at(x, y) === T.SAND ? T.WATER : T.WATER);
      }
      if (at(rx, y) === T.SEA) break;
    }
    // 폭포 위 고지대 물길(그림용)
    for (let y = 0; y <= cliffY[rx0]; y++) set(rx0, y, y === cliffY[rx0] ? T.CLIFF : T.WATER);

    // 4) 연못: 강 반대쪽 풀밭에 타원
    const pondSide = rx0 < W / 2 ? 1 : -1;
    const pcx = Math.round(rx0 + pondSide * (18 + R() * 12)), pcy = Math.round(HIGH_ROWS + 14 + R() * 18);
    const prx = 4 + R() * 1.5, pry = 3 + R() * 1.2;
    for (let y = -6; y <= 6; y++) for (let x = -7; x <= 7; x++) {
      const d = (x * x) / (prx * prx) + (y * y) / (pry * pry) + (noise2(seed + 31, x / 2, y / 2) - 0.5) * 0.5;
      if (d < 1 && at(pcx + x, pcy + y) === T.GRASS) set(pcx + x, pcy + y, T.WATER);
    }
    const pond = { x: pcx, y: pcy };

    // 5) 광장: 강 반대편 중앙부 (연못과 같은 쪽은 피함)
    const plSide = -pondSide;
    let plx = u.clamp(Math.round(rx0 + plSide * (16 + R() * 6)), 14, W - 15);
    let ply = Math.round(HIGH_ROWS + 22 + R() * 10);
    // 강과 겹치면 밀어낸다
    for (let tries = 0; tries < 20 && rectHas(plx - 5, ply - 4, 11, 9, T.WATER); tries++) plx += plSide * 2;
    for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) {
      if (Math.abs(x) === 5 && Math.abs(y) === 4) continue;
      if (at(plx + x, ply + y) === T.GRASS) set(plx + x, ply + y, T.PLAZA);
    }
    function rectHas(x0, y0, w, h, v) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (inb(x, y) && at(x, y) === v) return true; return false; }

    // 6) 다리: 강 위 2곳(하나는 징검다리 L8)
    const bridges = [];
    const riverRows = river.filter(([x, y]) => y > cliffY[x] + 4 && y < coast[x] - 2);
    const b1 = riverRows[Math.floor(riverRows.length * 0.3)], b2 = riverRows[Math.floor(riverRows.length * 0.72)];
    for (const [i, b] of [b1, b2].entries()) {
      if (!b) continue;
      const [bx, by] = b; const kind = i === 0 ? T.STONE : T.BRIDGE;
      for (let x = bx - 3; x <= bx + 3; x++) if (at(x, by) === T.WATER) set(x, by, kind);
      if (kind === T.BRIDGE) for (let x = bx - 3; x <= bx + 3; x++) if (at(x, by + 1) === T.WATER) set(x, by + 1, kind);
      bridges.push({ x: bx, y: by, kind: i === 0 ? 'stone' : 'bridge' });
    }

    // 7) 건물 부지 (광장 주변): 상점 가판대, 우체국, 텐트, 딸랑의 집, 박물관 자리(예고)
    const objs = [];
    const occ = new Uint8Array(W * H); // 오브젝트 점유
    const free = (x, y, w, h, pad = 1) => {
      for (let yy = y - pad; yy < y + h + pad; yy++) for (let xx = x - pad; xx < x + w + pad; xx++) {
        if (!inb(xx, yy)) return false;
        const t = at(xx, yy); if (t !== T.GRASS && t !== T.PLAZA && t !== T.PATH) return false;
        if (occ[yy * W + xx]) return false;
      }
      return true;
    };
    const occupy = (x, y, w, h) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) occ[yy * W + xx] = 1; };
    // 건물 주변 여유 공간(나무·꽃·바위 금지): 사방 2칸 + 문 앞 3칸
    const reserve = new Uint8Array(W * H);
    const reserveAround = (o) => {
      for (let yy = o.ty - 2; yy < o.ty + o.h + 4; yy++) for (let xx = o.tx - 2; xx < o.tx + o.w + 2; xx++) if (inb(xx, yy)) reserve[yy * W + xx] = 1;
    };
    function place(kind, w, h, cx, cy, extra) {
      // 원하는 위치 주변 나선 탐색
      for (let r = 0; r < 18; r++) for (let a = 0; a < Math.max(1, r * 8); a++) {
        const ang = (a / Math.max(1, r * 8)) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(ang) * r - w / 2), y = Math.round(cy + Math.sin(ang) * r - h / 2);
        if (free(x, y, w, h)) {
          occupy(x, y, w, h);
          const o = Object.assign({ kind, tx: x, ty: y, w, h }, extra || {});
          objs.push(o); if (w * h >= 4) reserveAround(o); return o;
        }
      }
      return null;
    }
    const sites = {};
    sites.oak = place('bigoak', 2, 2, plx, ply - 1, { solid: true }); // L1 할아버지 참나무 (광장 중앙)
    sites.shop = place('stall', 4, 3, plx + plSide * -9, ply - 4, { solid: true });
    sites.post = place('post', 4, 3, plx + plSide * 9, ply - 5, { solid: true });
    sites.tent = place('tent', 3, 2, plx + plSide * 2, ply + 9, { solid: true });
    sites.house1 = place('house', 4, 3, plx + plSide * 12, ply + 5, { solid: true, owner: 'ddalang' });
    sites.museum = place('signboard', 1, 1, plx - 1, ply + 6, { solid: true, text: 'museum' });
    // 길: 광장 → 각 건물 문
    const doorOf = (o) => ({ x: o.tx + Math.floor(o.w / 2), y: o.ty + o.h });
    const paths = [];
    for (const key of ['shop', 'post', 'tent', 'house1']) {
      const o = sites[key]; if (!o) continue;
      o.door = doorOf(o);
      paths.push([o.door.x, o.door.y, plx, ply]);
    }
    // 다리로 가는 길
    for (const b of bridges) paths.push([b.x + (plSide > 0 ? 4 : -4), b.y, plx, ply]);
    for (const [x0, y0, x1, y1] of paths) carvePath(x0, y0, x1, y1);
    function carvePath(x0, y0, x1, y1) {
      let x = x0, y = y0; let guard = 0;
      while ((x !== x1 || y !== y1) && guard++ < 400) {
        if (at(x, y) === T.GRASS && !occ[y * W + x]) set(x, y, T.PATH);
        const dx = x1 - x, dy = y1 - y;
        if (Math.abs(dx) > Math.abs(dy) || (Math.abs(dx) === Math.abs(dy) && guard % 2)) x += Math.sign(dx); else y += Math.sign(dy);
        if (at(x, y) === T.PLAZA) break;
      }
    }

    // 8) 랜드마크·소품
    const lamp = (x, y) => place('lamp', 1, 1, x, y, { solid: true });
    lamp(plx - 6, ply + 4); lamp(plx + 6, ply - 4); lamp(plx + 6, ply + 4);
    if (bridges[1]) lamp(bridges[1].x + 4, bridges[1].y - 1);
    place('bench', 2, 1, plx - 3, ply + 3, { solid: true });
    place('mailbox', 1, 1, (sites.tent ? sites.tent.tx + 4 : plx), sites.tent ? sites.tent.ty + 1 : ply, { solid: true });
    place('board', 2, 1, plx + 3, ply + 3, { solid: true });

    // 9) 나무: 노이즈 숲 + 띄엄띄엄
    const treeKinds = ['tree', 'tree', 'tree', 'pine', 'fruit'];
    for (let y = HIGH_ROWS + 2; y < H - 4; y++) for (let x = 2; x < W - 2; x++) {
      if (at(x, y) !== T.GRASS || occ[y * W + x] || reserve[y * W + x]) continue;
      const f = fbm(seed + 41, x / 9, y / 9);
      const near = dist2(x, y, plx, ply) < 196; // 광장 반경 14칸은 듬성듬성
      const p = (f > 0.62 ? 0.26 : f > 0.5 ? 0.07 : 0.02) * (near ? 0.25 : 1);
      if (u.hashf(seed, x, y, 77) < p && free(x, y, 1, 1, 1) && dist2(x, y, plx, ply) > 64) {
        const k = treeKinds[Math.floor(u.hashf(seed, x, y, 78) * treeKinds.length)];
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
    // 연못가·폭포 장식
    objs.push({ kind: 'falls', tx: fall.x, ty: fall.y, w: 1, h: 1, solid: true, deco: true });

    // 11) 추가 주민 집(소금·라임) — 기존 맵을 바꾸지 않도록 맨 마지막에 빈 자리에만 덧붙인다
    for (const [key, owner, ang] of [['house2', 'sogeum', 0.9], ['house3', 'lime', 2.3]]) {
      const o = place('house', 4, 3, plx + Math.cos(ang) * 13 * plSide, ply + Math.sin(ang) * 9, { solid: true, owner });
      if (o) { sites[key] = o; o.door = doorOf(o); carvePath(o.door.x, o.door.y, plx, ply); }
    }
    // 12) 예전 박물관 자리(내 집 바로 옆)는 비워 두기만 한다 — 다른 집들이 예전 자리 그대로 있게. 집 앞 빈 풀밭이 된다
    if (sites.museum) {
      const ghost = place('museum', 4, 3, sites.museum.tx + 1, sites.museum.ty + 3, { solid: true }) || place('museum', 4, 3, plx - plSide * 12, ply - 8, { solid: true });
      if (ghost) objs.splice(objs.indexOf(ghost), 1);
    }
    // 13) 주민 집 4·5(쫑알·단추) — 맨 끝에 덧붙인다
    for (const [key, owner, ang] of [['house4', 'jjongal', 3.6], ['house5', 'danchu', 5.2], ['house6', 'hotteok', 0.3], ['house7', 'mungchi', 2.9], ['house8', 'mongsil', 4.4]]) {
      let o = null;
      for (let k = 0; k < 6 && !o; k++) { const a2 = ang + k * 1.05; o = place('house', 4, 3, plx + Math.cos(a2) * (14 + k), ply + Math.sin(a2) * (10 + k), { solid: true, owner }); }
      if (o) { sites[key] = o; o.door = doorOf(o); carvePath(o.door.x, o.door.y, plx, ply); }
    }
    // 12) 조약돌 박물관 — 오너: 내 집에 너무 붙어 있다 → 광장 건너편(집 반대쪽)으로. 다른 집 자리가 바뀌지 않게 주민 집 다음에 놓는다
    if (sites.museum) {
      // 내 집 둘레(텃밭·목장 자리 포함)는 잠시 막아 두고 찾는다
      const tn = sites.tent, keep = [];
      if (tn) for (let yy = tn.ty - 5; yy < tn.ty + tn.h + 9; yy++) for (let xx = tn.tx - 10; xx < tn.tx + tn.w + 10; xx++) if (inb(xx, yy) && !occ[yy * W + xx]) { occ[yy * W + xx] = 1; keep.push(yy * W + xx); }
      let o = null;
      for (let k = 0; k < 6 && !o; k++) o = place('museum', 4, 3, plx - plSide * (11 + k), ply + 5 - k * 3, { solid: true });
      o = o || place('museum', 4, 3, plx - plSide * 12, ply - 8, { solid: true });
      for (const i of keep) occ[i] = 0;
      if (o) { sites.museum2 = o; o.door = doorOf(o); carvePath(o.door.x, o.door.y, plx, ply); }
    }
    // 14) 등불 기둥 10개 (L3) — 1번은 광장 옆, 나머지는 마을 곳곳. 맨 끝에 덧붙인다
    for (let n = 1; n <= 10; n++) {
      let o = null;
      for (let k = 0; k < 8 && !o; k++) {
        const a = n === 1 ? -Math.PI / 2 + k * 0.6 : (n - 2) * (Math.PI * 2 / 9) + k * 0.35;
        const r = n === 1 ? 6 + k : 18 + ((n * 7) % 13) + k * 2;
        o = place('lantern', 1, 1, plx + Math.cos(a) * r * 1.2, ply + Math.sin(a) * r * 0.8, { solid: true, n });
      }
    }
    const plots = Object.fromEntries(Object.entries(sites).filter(([, o]) => o).map(([k, o]) => [k, { x: o.tx, y: o.ty, w: o.w, h: o.h, door: o.door }]));
    return { seed, w: W, h: H, terr, objs, plaza: { x: plx, y: ply }, pond, fall, bridges, plots, cliffY, coast };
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
  const state = { seed: 0, taken: {}, dailyDay: -1, listsDay: -1, digs: [], shells: [], drops: [], shakes: {}, firstBalloon: false };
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
      for (const fx of [0.22, 0.5, 0.78]) {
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
      const p = W.map.pond; return (Math.abs(tx - p.x) < 9 && Math.abs(ty - p.y) < 7) ? 'pond' : 'river';
    },
    // ---------- 일일 갱신: 화석 자리 4, 조개 4~7, 나무 흔들기 초기화 ----------
    refresh(day) {
      if (state.dailyDay !== day) { state.dailyDay = day; state.taken = {}; state.shakes = {}; }
      if (state.listsDay === day) return;
      state.listsDay = day;
      const m = W.map; const R = G.rng.stream(G.rng.KEYS.DAY, day, 1);
      const grassFree = (tx, ty) => (W.tile(tx, ty) === T.GRASS || (state.high && W.tile(tx, ty) === T.HIGH)) && !W.objAtTile(tx, ty);
      state.digs = [];
      const top = state.high ? 3 : HIGH_ROWS + 3;
      for (let k = 0, guard = 0; k < (state.high ? 6 : 4) && guard < 800; guard++) {
        const tx = 3 + Math.floor(R() * (m.w - 6)), ty = top + Math.floor(R() * (m.h - top - 7));
        if (!grassFree(tx, ty) || state.digs.some((d) => d.tx === tx && d.ty === ty)) continue;
        state.digs.push({ tx, ty, id: 'dig' + k }); k++;
      }
      state.shells = [];
      const nShell = 4 + Math.floor(R() * 4);
      const shellRows = G.data.all('shells');
      for (let k = 0, guard = 0; k < nShell && guard < 800; guard++) {
        const tx = 2 + Math.floor(R() * (m.w - 4)), ty = Math.floor(m.h * 0.7 + R() * m.h * 0.3);
        if (W.tile(tx, ty) !== T.SAND || W.objAtTile(tx, ty)) continue;
        const sh = u.pickW(shellRows, R());
        state.shells.push({ tx, ty, id: 'sh' + k, item: 'shell:' + sh.id }); k++;
      }
    },
    isTaken: (id) => !!state.taken[id],
    take(id) { state.taken[id] = 1; G.save.mark('take'); },
  };
  G.world = W;

  G.save.section('world', {
    v: 1,
    def: () => ({ seed: 0, dailyDay: -1, taken: {}, shakes: {}, drops: [], firstBalloon: false }),
    get: () => ({ seed: state.seed, dailyDay: state.dailyDay, taken: state.taken, shakes: state.shakes, drops: state.drops, firstBalloon: state.firstBalloon, high: !!state.high }),
    set: (d) => {
      state.seed = d.seed; state.taken = d.taken || {}; state.shakes = d.shakes || {}; state.drops = d.drops || []; state.firstBalloon = !!d.firstBalloon; state.high = !!d.high;
      // 일일 목록(화석 자리·조개)은 시드·날짜에서 재생성하므로 저장하지 않는다
      state.dailyDay = d.dailyDay; state.listsDay = -1;
    },
  });

  G.modules.add('world');
})(globalThis.G);
