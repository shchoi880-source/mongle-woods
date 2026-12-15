// 하우징: 가구 데이터, 텐트 실내, 꾸미기(배치·이동·회전·넣기·되돌리기 30), 아늑지수
// PC(마우스·키보드)와 폰(터치) 모두: 눌러서 고르기 → 끌거나 빈 칸을 눌러 옮기기 / 방향키로 한 칸씩
(function (G) {
  'use strict';
  const u = G.u, TILE = G.C.TILE;
  const COLS = ['#ff9fbf', '#8fd3ff', '#b8e68f', '#ffd98a', '#c9b3ff', '#ffffff'];
  const COLN = ['분홍', '하늘', '연두', '노랑', '보라', '하양'];
  // 가구 형태 (ix 추가만). layer: floor = 밟을 수 없음 / rug = 밟을 수 있고 다른 가구를 올릴 수 있음
  const FORMS = [
    { id: 'bed', ix: 0, name: '포근 침대', w: 1, h: 2, rot: true, val: 800, col: true },
    { id: 'lamp', ix: 1, name: '작은 등', w: 1, h: 1, val: 300, col: true, light: true },
    { id: 'rug', ix: 2, name: '동그란 깔개', w: 2, h: 2, val: 400, col: true, layer: 'rug' },
    { id: 'chair', ix: 3, name: '나무 의자', w: 1, h: 1, val: 250, rot4: true },
    { id: 'table', ix: 4, name: '동글 탁자', w: 1, h: 1, val: 350 },
    { id: 'shelf', ix: 5, name: '작은 책장', w: 2, h: 1, val: 600 },
    { id: 'plant', ix: 6, name: '몽글 화분', w: 1, h: 1, val: 200 },
    { id: 'crate', ix: 7, name: '나무 상자', w: 1, h: 1, val: 150 },
    { id: 'radio', ix: 8, name: '동그리 라디오', w: 1, h: 1, val: 500, col: true },
    { id: 'sofa', ix: 9, name: '솜사탕 소파', w: 2, h: 1, val: 900, col: true },
    { id: 'cushion', ix: 10, name: '방석', w: 1, h: 1, val: 120, col: true, layer: 'rug' },
    { id: 'clock', ix: 11, name: '탁상시계', w: 1, h: 1, val: 450 },
    { id: 'workbench', ix: 12, name: '작업대', w: 2, h: 1, val: 0, fixed: true, hidden: true },
    // 2차 확장 (2026-11) — ix는 이어서만
    { id: 'tv', ix: 13, name: '동글 텔레비전', w: 1, h: 1, val: 1400, col: true },
    { id: 'piano', ix: 14, name: '꼬마 피아노', w: 2, h: 1, val: 3800 },
    { id: 'fridge', ix: 15, name: '말랑 냉장고', w: 1, h: 1, val: 1600, col: true },
    { id: 'stove', ix: 16, name: '보글 화덕', w: 1, h: 1, val: 1800 },
    { id: 'aquarium', ix: 17, name: '물방울 어항', w: 2, h: 1, val: 2600 },
    { id: 'wardrobe', ix: 18, name: '구름 옷장', w: 2, h: 1, val: 2200, col: true },
    { id: 'bench', ix: 19, name: '정원 벤치', w: 2, h: 1, val: 900 },
    { id: 'floorlamp', ix: 20, name: '꽃 스탠드', w: 1, h: 1, val: 950, col: true, light: true },
    { id: 'teddy', ix: 21, name: '곰돌이 인형', w: 1, h: 1, val: 700, col: true },
    { id: 'tree_pot', ix: 22, name: '큰 화분 나무', w: 1, h: 1, val: 1100 },
    { id: 'desk', ix: 23, name: '공부 책상', w: 2, h: 1, val: 1300 },
    { id: 'fireplace', ix: 24, name: '벽난로', w: 2, h: 1, val: 6000, light: true },
    { id: 'starlamp', ix: 25, name: '별빛 조명', w: 1, h: 1, val: 2400, col: true, light: true },
    { id: 'bathtub', ix: 26, name: '거품 욕조', w: 2, h: 1, val: 4200, col: true },
    { id: 'cake', ix: 27, name: '케이크 장식', w: 1, h: 1, val: 800 },
    { id: 'globe', ix: 28, name: '지구본', w: 1, h: 1, val: 1500 },
    // 13차 회의 4단계: 지역 가구 24종 (GPT 그림 furn-<계절>.webp) — 지역 가판대에서 판다
    { id: 'sakura_pot', ix: 29, name: '벚꽃 화분', w: 1, h: 1, val: 1200 },
    { id: 'flower_arch', ix: 30, name: '꽃 아치', w: 2, h: 1, val: 2400 },
    { id: 'birdcage', ix: 31, name: '노래하는 새장', w: 1, h: 1, val: 1600 },
    { id: 'garden_swing', ix: 32, name: '정원 그네', w: 2, h: 1, val: 3200 },
    { id: 'tea_set', ix: 33, name: '티 테이블 세트', w: 2, h: 1, val: 2000 },
    { id: 'flower_can', ix: 34, name: '물뿌리개 꽃바구니', w: 1, h: 1, val: 900 },
    { id: 'parasol', ix: 35, name: '비치 파라솔', w: 1, h: 1, val: 1400 },
    { id: 'hammock', ix: 36, name: '해먹', w: 2, h: 1, val: 2600 },
    { id: 'surfboard', ix: 37, name: '서핑보드', w: 1, h: 1, val: 1800 },
    { id: 'melon_cushion', ix: 38, name: '수박 쿠션', w: 1, h: 1, val: 700 },
    { id: 'shell_lamp', ix: 39, name: '소라 램프', w: 1, h: 1, val: 1500, light: true },
    { id: 'desk_fan', ix: 40, name: '선풍기', w: 1, h: 1, val: 1100 },
    { id: 'maple_pot', ix: 41, name: '단풍 화분', w: 1, h: 1, val: 1200 },
    { id: 'rocking_chair', ix: 42, name: '흔들의자', w: 1, h: 1, val: 1900 },
    { id: 'pumpkin_lamp', ix: 43, name: '호박 등불', w: 1, h: 1, val: 1300, light: true },
    { id: 'acorn_chair', ix: 44, name: '도토리 의자', w: 1, h: 1, val: 1500 },
    { id: 'book_stack', ix: 45, name: '책 더미', w: 1, h: 1, val: 800 },
    { id: 'apple_basket', ix: 46, name: '사과 바구니', w: 1, h: 1, val: 900 },
    { id: 'snowman_doll', ix: 47, name: '눈사람 인형', w: 1, h: 1, val: 1300 },
    { id: 'woodpile', ix: 48, name: '장작 더미', w: 2, h: 1, val: 1600 },
    { id: 'yarn_basket', ix: 49, name: '털실 바구니', w: 1, h: 1, val: 900 },
    { id: 'sled', ix: 50, name: '썰매', w: 2, h: 1, val: 2000 },
    { id: 'cocoa_table', ix: 51, name: '핫초코 탁자', w: 1, h: 1, val: 1400 },
    { id: 'star_tree', ix: 52, name: '별 전나무', w: 1, h: 1, val: 2800, light: true },
  ];
  G.data.table('furn', { key: 'id', ix: true, required: ['id', 'ix', 'name', 'w', 'h', 'val'] });
  G.data.add('furn', FORMS);
  // 가방 아이템: 판매가 = 값의 1/4
  G.data.add('items', FORMS.filter((f) => !f.hidden).map((f) => ({ id: 'furn:' + f.id, name: f.name, cat: 'furn', val: Math.round(f.val / 4), stack: 1, ref: f, buy: f.val })));

  // ---------- 상태 ----------
  // 방: 텐트 9×7 타일(오너 피드백: 텐트가 너무 작다 → 7×6에서 넓힘), 위 2줄은 벽, 문은 아래 가운데
  const ROOM = { w: 9, h: 7, wall: 2, door: 4 };
  const st = { items: [], starter: false, rated: 0, wall: 0, floor: 0, seen: [], walls: {}, wmat: ['wood'], win: 0, cur: 0 }; // walls: 'x,y' → 재료 (칸막이 벽) // items: {f, x, y, r, c} · wall/floor: 0 = 집 기본, 1~ = 고른 무늬
  // 칸막이 벽 재료 (2026-12 오너: 벽 같은 거 세울 수 있게). 기본 나무는 무료, 나머지는 한 번 사면 무제한
  const WMAT = {
    wood: { name: '나무 판벽', price: 0, cap: '#f0d2a4', face: '#b07a4e', R: 38 },
    paper: { name: '벽지 벽', price: 2000, cap: '#fffaf0', face: '#ffe6ee', R: 38 },
    brick: { name: '붉은 벽돌', price: 3000, cap: '#d8cfc4', face: '#d98a6a', R: 38 },
    stone: { name: '돌담', price: 3500, cap: '#d2cbbf', face: '#b9b0a2', R: 34 },
    shoji: { name: '창호지 미닫이', price: 4000, cap: '#a5754c', face: '#fbf6ea', R: 38 },
    glass: { name: '유리 칸막이', price: 5000, cap: 'rgba(210,238,255,0.85)', face: 'rgba(190,228,250,0.45)', R: 38 },
    low: { name: '낮은 울타리', price: 1500, cap: '#ffffff', face: '#fffaf2', R: 18 },
  };
  // 벽지·바닥 (8차 회의: 꾸미기 강화). 번호는 끝에만 추가
  const WALLS = [null,
    { name: '크림 줄무늬', c1: '#fff3e0', c2: '#ffe0c2', pat: 'stripe' }, { name: '분홍 물방울', c1: '#ffe6ee', c2: '#ffc2d6', pat: 'dots' },
    { name: '하늘 체크', c1: '#e6f4ff', c2: '#c8e4fb', pat: 'check' }, { name: '민트 꽃무늬', c1: '#e3f7ee', c2: '#9fe0c0', pat: 'flower' },
    { name: '보라 별밤', c1: '#3f3a6b', c2: '#ffe28a', pat: 'stars' }, { name: '나무 판벽', c1: '#d9a877', c2: '#c4915f', pat: 'plank' },
    { name: '레몬 물결', c1: '#fff8c8', c2: '#ffe27a', pat: 'wave' }, { name: '구름 하늘', c1: '#bfe6ff', c2: '#ffffff', pat: 'cloud' },
    // 2026-12 꾸미기 확장(오너: 벽지·바닥·창문 엄청 늘려서 고를 수 있게)
    { name: '벽돌 벽', c1: '#f3dccb', c2: '#e2a184', pat: 'brick' }, { name: '하트 무늬', c1: '#fff0f4', c2: '#ff9fb8', pat: 'heart' },
    { name: '잎사귀', c1: '#eef8e6', c2: '#8cc878', pat: 'leaf' }, { name: '깅엄 체크', c1: '#fff6ea', c2: 'rgba(240,140,110,0.3)', pat: 'gingham' },
    { name: '다이아 무늬', c1: '#f3ecff', c2: '#d6c4fb', pat: 'diamond' }, { name: '조개 비늘', c1: '#e6f7ff', c2: '#a8d8f0', pat: 'scallop' },
    { name: '다마스크', c1: '#f6eedd', c2: '#dcc08a', pat: 'damask' }, { name: '가는 줄무늬', c1: '#fffaf0', c2: '#9fc8e0', pat: 'pin' },
    { name: '무지개 줄', c1: '#fffaf4', c2: '#ffffff', pat: 'rainbow' }, { name: '밤하늘 달', c1: '#2f346a', c2: '#ffe28a', pat: 'moon' },
    { name: '통나무 벽', c1: '#d6a676', c2: '#b8875a', pat: 'log' }, { name: '민트 물방울', c1: '#e3f7ee', c2: '#9fe0c0', pat: 'dots' },
    { name: '복숭아 단색', c1: '#ffdcc8', c2: '#ffdcc8', pat: 'plain' }, { name: '회색 타일', c1: '#eef0f2', c2: '#c4c9d0', pat: 'tile' },
    { name: '체리', c1: '#fff8f0', c2: '#e85a6a', pat: 'cherry' }, { name: '별 반짝', c1: '#fff9e0', c2: '#ffc93a', pat: 'star' },
    { name: '초록 판벽', c1: '#b4d8aa', c2: '#9ec694', pat: 'plank' }];
  const FLOORS = [null,
    { name: '진한 원목', c1: '#b9875a', c2: '#a8764a', pat: 'plank' }, { name: '하얀 타일', c1: '#f4f4f0', c2: '#dcdcd4', pat: 'tile' },
    { name: '분홍 카펫', c1: '#ffcfdc', c2: '#ffb8cb', pat: 'carpet' }, { name: '풀밭 매트', c1: '#a8d878', c2: '#94c864', pat: 'grass' },
    { name: '체스 바닥', c1: '#f3e2c4', c2: '#8a6a55', pat: 'check' }, { name: '하늘 카펫', c1: '#cfe8ff', c2: '#b8dcff', pat: 'carpet' },
    { name: '헤링본', c1: '#e6c08e', c2: '#b98a58', pat: 'herring' }, { name: '다다미', c1: '#dcd7a0', c2: '#9a9258', pat: 'tatami' },
    { name: '대리석', c1: '#f7f4ef', c2: '#cdc3d8', pat: 'marble' }, { name: '모자이크 타일', c1: '#e8f4ff', c2: '#7fb8e0', pat: 'mosaic' },
    { name: '테라초', c1: '#f2ece4', c2: '#e0a890', pat: 'terrazzo' }, { name: '돌바닥', c1: '#d2cbbf', c2: '#a8a094', pat: 'stone' },
    { name: '육각 타일', c1: '#fff6e8', c2: '#dcc39a', pat: 'hex' }, { name: '파켓', c1: '#dcab78', c2: '#b9875a', pat: 'parquet' },
    { name: '하얀 원목', c1: '#f4ebe0', c2: '#e2d3c0', pat: 'plank' }, { name: '민트 체크', c1: '#e8f8f0', c2: '#a8e0c8', pat: 'check' },
    { name: '노랑 카펫', c1: '#fff0b0', c2: '#ffe27a', pat: 'carpet' }, { name: '보라 카펫', c1: '#e8dcff', c2: '#d4c4f8', pat: 'carpet' },
    { name: '모래 바닥', c1: '#f3e2b8', c2: '#dcc28a', pat: 'sand' }, { name: '꽃밭 매트', c1: '#b5d58a', c2: '#ff9fb8', pat: 'flowers' },
    { name: '검정 체스', c1: '#f6f1ea', c2: '#4a4454', pat: 'check' }];
  // 무늬는 한 번 그려 두고 재사용(별밤만 반짝여서 매번) — 수천 개 점을 매 프레임 그리면 폰이 느려진다
  const patCache = new Map();
  function paintPattern(ctx, P, d, x0, y0, w, h, t) {
    if (d.pat === 'stars') return paintPatternRaw(ctx, P, d, x0, y0, w, h, t);
    const key = d.name + ':' + d.c1 + ':' + Math.round(w) + 'x' + Math.round(h);
    let c = patCache.get(key);
    if (!c) {
      c = G.art.mkCanvas(Math.ceil(w * 2), Math.ceil(h * 2)); const g = c.getContext('2d'); g.scale(2, 2);
      paintPatternRaw(g, P, d, 0, 0, w, h, 0);
      if (patCache.size > 8) patCache.delete(patCache.keys().next().value);
      patCache.set(key, c);
    }
    ctx.drawImage(c, x0, y0, w, h);
  }
  function paintPatternRaw(ctx, P, d, x0, y0, w, h, t) {
    const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; // 줄무늬 안 생기게 흩뿌리기
    ctx.fillStyle = d.c1; ctx.fillRect(x0, y0, w, h); ctx.fillStyle = d.c2;
    if (d.pat === 'stripe') for (let x = x0; x < x0 + w; x += 18) ctx.fillRect(x, y0, 8, h);
    else if (d.pat === 'dots') for (let y = y0 + 6; y < y0 + h; y += 14) for (let x = x0 + ((y / 14) % 2) * 9; x < x0 + w; x += 18) P.blob(ctx, x, y, 2.6, 2.6, d.c2);
    else if (d.pat === 'check' || d.pat === 'tile') { const g = d.pat === 'tile' ? 32 : 16; for (let y = y0; y < y0 + h; y += g) for (let x = x0; x < x0 + w; x += g) if (d.pat === 'tile' ? true : ((x - x0) / g + (y - y0) / g) % 2 === 0) { if (d.pat === 'tile') { ctx.strokeStyle = d.c2; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, g - 1, g - 1); } else ctx.fillRect(x, y, g, g); } }
    else if (d.pat === 'flower') for (let y = y0 + 10; y < y0 + h; y += 22) for (let x = x0 + ((y / 22) % 2) * 11; x < x0 + w; x += 22) { for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; P.blob(ctx, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2, 2, d.c2); } P.blob(ctx, x, y, 1.4, 1.4, '#fff6c8'); }
    else if (d.pat === 'stars') for (let i = 0; i < w * h / 300; i++) { const x = x0 + (i * 53.7 % w), y = y0 + (i * 31.3 % h), tw = 0.5 + 0.5 * Math.sin((t || 0) * 2 + i); ctx.globalAlpha = 0.4 + tw * 0.6; P.blob(ctx, x, y, 1.3, 1.3, d.c2); ctx.globalAlpha = 1; }
    else if (d.pat === 'plank') for (let y = y0; y < y0 + h; y += 12) { ctx.fillStyle = ((y - y0) / 12) % 2 ? d.c2 : d.c1; ctx.fillRect(x0, y, w, 11); }
    else if (d.pat === 'wave') { ctx.strokeStyle = d.c2; ctx.lineWidth = 3; for (let y = y0 + 8; y < y0 + h; y += 14) { ctx.beginPath(); for (let x = x0; x <= x0 + w; x += 4) ctx.lineTo(x, y + Math.sin(x * 0.15) * 3); ctx.stroke(); } }
    else if (d.pat === 'cloud') for (let i = 0; i < w / 50; i++) { const x = x0 + 20 + i * 50, y = y0 + 12 + (i % 2) * 18; P.blob(ctx, x, y, 12, 6, d.c2); P.blob(ctx, x + 8, y - 4, 8, 6, d.c2); }
    else if (d.pat === 'carpet') { ctx.strokeStyle = d.c2; ctx.lineWidth = 1; for (let y = y0; y < y0 + h; y += 4) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke(); } }
    else if (d.pat === 'grass') for (let i = 0; i < w * h / 120; i++) { const x = x0 + (i * 37.3 % w), y = y0 + (i * 23.7 % h); ctx.fillRect(x, y, 1.5, 4); }
    else if (d.pat === 'brick') { for (let y = y0, r = 0; y < y0 + h; y += 10, r++) for (let x = x0 - (r % 2) * 11; x < x0 + w; x += 22) { ctx.fillStyle = d.c2; ctx.fillRect(x + 1, y + 1, 20, 8); } }
    else if (d.pat === 'heart') for (let y = y0 + 10, r = 0; y < y0 + h; y += 20, r++) for (let x = x0 + 8 + (r % 2) * 12; x < x0 + w; x += 24) { P.blob(ctx, x - 2, y, 2.6, 2.6, d.c2); P.blob(ctx, x + 2, y, 2.6, 2.6, d.c2); ctx.beginPath(); ctx.moveTo(x - 4.4, y + 1); ctx.lineTo(x, y + 5.5); ctx.lineTo(x + 4.4, y + 1); ctx.fill(); }
    else if (d.pat === 'leaf') for (let y = y0 + 8, r = 0; y < y0 + h; y += 18, r++) for (let x = x0 + 6 + (r % 2) * 10; x < x0 + w; x += 20) { ctx.save(); ctx.translate(x, y); ctx.rotate(r % 2 ? 0.6 : -0.6); P.blob(ctx, 0, 0, 2.4, 5, d.c2); ctx.restore(); }
    else if (d.pat === 'gingham') { for (let x = x0; x < x0 + w; x += 16) ctx.fillRect(x, y0, 8, h); for (let y = y0; y < y0 + h; y += 16) ctx.fillRect(x0, y, w, 8); }
    else if (d.pat === 'diamond') { ctx.strokeStyle = d.c2; ctx.lineWidth = 2; for (let k = -h; k < w + h; k += 16) { ctx.beginPath(); ctx.moveTo(x0 + k, y0); ctx.lineTo(x0 + k + h, y0 + h); ctx.moveTo(x0 + k, y0); ctx.lineTo(x0 + k - h, y0 + h); ctx.stroke(); } }
    else if (d.pat === 'scallop') { ctx.strokeStyle = d.c2; ctx.lineWidth = 1.6; for (let y = y0, r = 0; y < y0 + h + 8; y += 7, r++) for (let x = x0 - (r % 2) * 7; x < x0 + w + 8; x += 14) { ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI); ctx.stroke(); } }
    else if (d.pat === 'damask') for (let y = y0 + 12, r = 0; y < y0 + h; y += 24, r++) for (let x = x0 + 12 + (r % 2) * 14; x < x0 + w; x += 28) { P.blob(ctx, x, y, 3, 6, d.c2); P.blob(ctx, x - 5, y + 2, 3, 2, d.c2); P.blob(ctx, x + 5, y + 2, 3, 2, d.c2); P.blob(ctx, x, y - 7, 1.6, 1.6, d.c2); }
    else if (d.pat === 'pin') for (let x = x0; x < x0 + w; x += 9) ctx.fillRect(x, y0, 1.5, h);
    else if (d.pat === 'rainbow') { const cs = ['#ffb3b3', '#ffd9a0', '#fff1a0', '#bfe8b0', '#b0dcf5', '#d4c0f5']; for (let x = x0, k = 0; x < x0 + w; x += 10, k++) { ctx.fillStyle = cs[k % 6]; ctx.fillRect(x, y0, 10, h); } }
    else if (d.pat === 'moon') { for (let i = 0; i < w * h / 500; i++) { const x = x0 + (i * 53.7 % w), y = y0 + (i * 31.3 % h); P.blob(ctx, x, y, 1.1, 1.1, '#fff6c8'); } for (let x = x0 + 30; x < x0 + w; x += 90) { P.blob(ctx, x, y0 + 16, 7, 7, d.c2); P.blob(ctx, x + 3, y0 + 14, 6, 6, d.c1); } }
    else if (d.pat === 'log') for (let y = y0; y < y0 + h; y += 12) { ctx.fillStyle = ((y - y0) / 12) % 2 ? d.c2 : d.c1; ctx.fillRect(x0, y, w, 11); ctx.fillStyle = 'rgba(120,80,50,0.35)'; ctx.fillRect(x0, y + 10, w, 1.5); }
    else if (d.pat === 'cherry') for (let y = y0 + 10, r = 0; y < y0 + h; y += 22, r++) for (let x = x0 + 8 + (r % 2) * 13; x < x0 + w; x += 26) { ctx.strokeStyle = '#6fae5a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x, y - 6); ctx.lineTo(x + 3, y); ctx.stroke(); P.blob(ctx, x - 3, y + 1, 2.4, 2.4, d.c2); P.blob(ctx, x + 3, y + 1, 2.4, 2.4, d.c2); }
    else if (d.pat === 'star') for (let y = y0 + 10, r = 0; y < y0 + h; y += 20, r++) for (let x = x0 + 8 + (r % 2) * 11; x < x0 + w; x += 22) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 - 1.571, rr = k % 2 ? 1.6 : 4; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); }
    else if (d.pat === 'herring') { ctx.strokeStyle = d.c2; ctx.lineWidth = 1.2; for (let c = 0, x = x0; x < x0 + w; x += 16, c++) for (let y = y0 - 16; y < y0 + h; y += 8) { ctx.beginPath(); if (c % 2) { ctx.moveTo(x, y); ctx.lineTo(x + 16, y + 8); } else { ctx.moveTo(x, y + 8); ctx.lineTo(x + 16, y); } ctx.stroke(); } }
    else if (d.pat === 'tatami') { ctx.strokeStyle = d.c2; ctx.lineWidth = 2; for (let y = y0, r = 0; y < y0 + h; y += 32, r++) for (let x = x0 - (r % 2) * 32; x < x0 + w; x += 64) { ctx.strokeRect(x + 1, y + 1, 62, 30); } ctx.fillStyle = 'rgba(150,140,80,0.18)'; for (let y = y0; y < y0 + h; y += 3) ctx.fillRect(x0, y, w, 1); }
    else if (d.pat === 'marble') { ctx.strokeStyle = d.c2; ctx.lineWidth = 1; for (let i = 0; i < w * h / 900; i++) { const x = x0 + rnd(i, 7) * w, y = y0 + rnd(i, 8) * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y + 6, x + 30, y - 4); ctx.stroke(); } ctx.strokeStyle = 'rgba(180,170,190,0.4)'; for (let y = y0; y < y0 + h; y += 40) for (let x = x0; x < x0 + w; x += 40) ctx.strokeRect(x + 0.5, y + 0.5, 40, 40); }
    else if (d.pat === 'mosaic') { const cs = [d.c1, d.c2, '#b8dcf5', '#ffffff']; for (let y = y0, r = 0; y < y0 + h; y += 8, r++) for (let x = x0, c = 0; x < x0 + w; x += 8, c++) { ctx.fillStyle = cs[(r * 7 + c * 3 + ((r * c) % 5)) % 4]; ctx.fillRect(x + 0.5, y + 0.5, 7, 7); } }
    else if (d.pat === 'terrazzo') { const cs = ['#e0a890', '#9fc8b0', '#e8c86a', '#b0a8c8']; for (let i = 0; i < w * h / 60; i++) { const x = x0 + rnd(i, 1) * w, y = y0 + rnd(i, 2) * h; P.blob(ctx, x, y, 1.6 + (i % 3) * 0.6, 1.2 + (i % 2), cs[i % 4]); } }
    else if (d.pat === 'stone') for (let y = y0, r = 0; y < y0 + h; y += 18, r++) for (let x = x0 - (r % 2) * 14; x < x0 + w; x += 28) { P.rrect(ctx, x + 2, y + 2, 24, 14, 6, (r + x) % 3 ? d.c1 : '#c4bcae', d.c2, 1.2); }
    else if (d.pat === 'hex') { ctx.strokeStyle = d.c2; ctx.lineWidth = 1.4; const R0 = 9, hw = R0 * 1.732; for (let y = y0, r = 0; y < y0 + h + R0; y += R0 * 1.5, r++) for (let x = x0 + (r % 2) * hw / 2; x < x0 + w + hw; x += hw) { ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.5236; ctx.lineTo(x + Math.cos(a) * R0, y + Math.sin(a) * R0); } ctx.closePath(); ctx.stroke(); } }
    else if (d.pat === 'parquet') for (let y = y0, r = 0; y < y0 + h; y += 32, r++) for (let x = x0, c = 0; x < x0 + w; x += 32, c++) { ctx.fillStyle = (r + c) % 2 ? d.c1 : '#e6b88a'; ctx.fillRect(x, y, 32, 32); ctx.fillStyle = d.c2; for (let k = 1; k < 4; k++) (r + c) % 2 ? ctx.fillRect(x + k * 8, y, 1, 32) : ctx.fillRect(x, y + k * 8, 32, 1); }
    else if (d.pat === 'sand') for (let i = 0; i < w * h / 40; i++) { const x = x0 + rnd(i, 9) * w, y = y0 + rnd(i, 10) * h; ctx.fillRect(x, y, 1.2, 1.2); }
    else if (d.pat === 'flowers') { ctx.fillStyle = '#9cc470'; for (let i = 0; i < w * h / 140; i++) { const x = x0 + rnd(i, 3) * w, y = y0 + rnd(i, 4) * h; ctx.fillRect(x, y, 1.5, 4); } const cs = [d.c2, '#ffe27a', '#ffffff', '#c8b0f0']; for (let i = 0; i < w * h / 500; i++) { const x = x0 + rnd(i, 5) * w, y = y0 + rnd(i, 6) * h; P.blob(ctx, x, y, 2.2, 2.2, cs[i % 4]); P.blob(ctx, x, y, 0.8, 0.8, '#fff6c8'); } }
  }
  const H = G.house = { inside: false, st, ROOM, FORMS, SHOP_FORMS: FORMS.filter((f) => !f.hidden), COLS, COLN, editing: false };
  H.WALLS = WALLS; H.FLOORS = FLOORS; H.WMAT = WMAT;
  // 방 크기는 둥지 단계에 따라 (텐트 7×6 → 오두막 9×7 → 작은 집 11×8). 오른쪽·아래로만 넓어져서 가구 위치는 그대로다
  function syncRoom() {
    const r = G.nest ? G.nest.room() : { w: 9, h: 7 }; ROOM.w = r.w; ROOM.h = r.h; ROOM.door = Math.floor(r.w / 2); RW = ROOM.w * TILE; RH = ROOM.h * TILE;
    // 방이 넓어지면 문 위치가 바뀐다 → 새 문 앞을 막은 가구·방 밖으로 나간 가구는 빈 자리로 옮긴다
    for (const o of st.items) {
      const f = form(o.f); if (!f) continue; const b = fp(o);
      const out = o.x < 0 || o.y < ROOM.wall || o.x + b.w > ROOM.w || o.y + b.h > ROOM.h;
      const door = f.layer !== 'rug' && o.x <= ROOM.door && ROOM.door < o.x + b.w && o.y + b.h === ROOM.h;
      // 겹침(v0.23.23 좌우 뒤집기로 저장된 r=1 가구가 이제 옆으로 돌아 자리가 바뀐 경우 등)도 빈 자리로, 없으면 앞모습으로
      if (out || door || !H.canPlace(o, o.x, o.y, o)) { const sp = H.findSpot(o); if (sp) { o.x = sp[0]; o.y = sp[1]; } else if (o.r) { o.r = 0; const s2 = H.canPlace(o, o.x, o.y, o) ? null : H.findSpot(o); if (s2) { o.x = s2[0]; o.y = s2[1]; } } }
    }
  }
  H.syncRoom = syncRoom;

  const form = (id) => G.data.get('furn', id);
  // 가구 카탈로그 (가구 얻기 쉽게): 상점에서 봤거나 가져 본 가구는 언제든 원하는 색으로 주문
  H.see = (id) => { const f = form(id); if (!f || f.hidden || st.seen.includes(id)) return false; st.seen.push(id); G.save.mark('seen'); return true; };
  H.catalog = () => {
    const own = [...G.inv.slots, ...((G.storage && G.storage.slots) || [])].filter((s) => s.id.startsWith('furn:')).map((s) => s.id.slice(5));
    for (const id of own.concat(st.items.map((o) => o.f), ((G.yard && G.yard.st.items) || []).map((o) => o.f))) H.see(id);
    return st.seen.map(form).filter((f) => f && !f.hidden);
  };
  // 돌릴 수 있나: 침대(rot)·의자(rot4) + 옆·뒷모습 그림이 있는 가구
  const turns = (f) => !!(f.rot || f.rot4 || G.itemArt?.rotates?.(f.id));
  function fp(it) { const f = form(it.f); const sw = it.r % 2 && turns(f) && f.w !== f.h ? 1 : 0; return { w: sw ? f.h : f.w, h: sw ? f.w : f.h }; }
  H.fp = fp;
  // 놓을 수 있나 (ignore = 옮기는 중인 자기 자신)
  H.canPlace = (it, x, y, ignore) => {
    const { w, h } = fp(it), f = form(it.f);
    if (x < 0 || y < ROOM.wall || x + w > ROOM.w || y + h > ROOM.h) return false;
    // 문 앞 칸은 비워 둔다(러그는 허용)
    if (f.layer !== 'rug' && x <= ROOM.door && ROOM.door < x + w && y + h === ROOM.h) return false;
    if (f.layer !== 'rug') for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (st.walls[xx + ',' + yy]) return false;
    for (const o of st.items) {
      if (o === ignore || o === it) continue;
      if ((form(o.f).layer === 'rug') !== (f.layer === 'rug')) continue; // 러그 층과 가구 층은 겹쳐도 된다
      const b = fp(o);
      if (x < o.x + b.w && o.x < x + w && y < o.y + b.h && o.y < y + h) return false;
    }
    return true;
  };
  H.findSpot = (it) => {
    const order = [];
    for (let y = ROOM.wall; y < ROOM.h; y++) for (let x = 0; x < ROOM.w; x++) order.push([x, y]);
    const cx = ROOM.w / 2 - 0.5, cy = (ROOM.wall + ROOM.h) / 2; order.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
    for (const [x, y] of order) if (H.canPlace(it, x, y)) return [x, y];
    return null;
  };
  // 아늑지수: 꽃잎 1~7장 (숫자는 숨김)
  H.rate = () => {
    const forms = new Set(st.items.map((o) => o.f));
    let s = forms.size * 9 + Math.min(st.items.length, 12) * 3;
    if (forms.has('bed')) s += 12; if (forms.has('rug')) s += 10; if (forms.has('lamp')) s += 8; if (forms.has('plant')) s += 6;
    const cols = new Set(st.items.filter((o) => form(o.f).col).map((o) => o.c));
    if (cols.size === 1 && st.items.filter((o) => form(o.f).col).length >= 3) s += 12; // 색 맞춤 보너스
    const petals = u.clamp(1 + Math.floor(s / 18), 1, 7);
    const hints = [];
    if (!forms.has('rug')) hints.push('바닥이 조금 차가워 보여요. 깔개는 어때요?');
    if (!forms.has('lamp')) hints.push('밤에 켤 등이 있으면 포근할 거예요.');
    if (!forms.has('plant')) hints.push('초록 화분 하나면 숨 쉬는 방이 돼요.');
    if (cols.size > 2) hints.push('색을 두세 가지로 맞추면 더 아늑해져요.');
    return { petals, hints };
  };

  G.save.section('house', {
    v: 1, def: () => ({ items: [], starter: false, rated: 0, wall: 0, floor: 0 }),
    get: () => ({ items: st.items.map((o) => [o.f, o.x, o.y, o.r, o.c]), starter: st.starter, rated: st.rated, wall: st.wall || 0, floor: st.floor || 0, seen: st.seen.slice(), walls: Object.entries(st.walls).map(([k, m]) => [...k.split(',').map(Number), m]), wmat: st.wmat.slice(), win: st.win || 0, cur: st.cur || 0 }),
    set: (d) => { st.items = (d.items || []).filter((a) => form(a[0])).map((a) => ({ f: a[0], x: a[1], y: a[2], r: a[3] || 0, c: a[4] || 0 })); st.starter = !!d.starter; st.rated = d.rated || 0; st.wall = d.wall || 0; st.floor = d.floor || 0; st.seen = (d.seen || []).filter((id) => form(id)); st.walls = {}; for (const [x, y, m] of d.walls || []) if (WMAT[m]) st.walls[x + ',' + y] = m; st.wmat = (d.wmat || ['wood']).filter((m) => WMAT[m]); if (!st.wmat.includes('wood')) st.wmat.unshift('wood'); st.win = d.win || 0; st.cur = d.cur || 0; },
  });

  // ---------- 가구 그림 (발자국 좌상단 기준, 위로 솟음) ----------
  const L = '#5b4636';
  function drawFurn(g, it, w, h) {
    const P = G.art.paint, f = form(it.f), c = COLS[it.c || 0], W = w * TILE, Hh = h * TILE, rot = it.r || 0;
    const wood = '#c98e5a', woodD = '#9c6a40', woodL = '#e0ae7c';
    if (f.layer !== 'rug') P.shadow(g, W / 2, Hh - 3, W * 0.8, 0.2);
    if (G.itemArt?.furniture(g, it, W, Hh)) return;
    switch (it.f) {
      case 'bed': {
        const vert = h > w;
        P.rrect(g, 2, 4 - 10, W - 4, Hh - 4, 6, woodD, L);
        P.rrect(g, 4, 2 - 10, W - 8, Hh - 10, 6, '#fffaf0', L);
        if (vert) { P.rrect(g, 6, 4 - 10, W - 12, 12, 5, '#ffffff', L, 1.2); P.rrect(g, 4, 20 - 10, W - 8, Hh - 26, 6, c, L, 1.4); }
        else { P.rrect(g, 4, 4 - 10, 14, Hh - 14, 5, '#ffffff', L, 1.2); P.rrect(g, 20, 2 - 10, W - 24, Hh - 10, 6, c, L, 1.4); }
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(vert ? 8 : 24, vert ? 16 : -4, vert ? W - 16 : W - 32, 3);
        break;
      }
      case 'lamp': P.rrect(g, 13, 2, 6, 24, 2, woodD, L, 1.2); P.blob(g, 16, 27, 8, 3, woodD, L, 1.2); g.fillStyle = c; g.strokeStyle = L; g.lineWidth = 1.5; g.beginPath(); g.moveTo(8, 4); g.lineTo(24, 4); g.lineTo(20, -12); g.lineTo(12, -12); g.closePath(); g.fill(); g.stroke(); break;
      case 'rug': { P.blob(g, W / 2, Hh / 2, W / 2 - 3, Hh / 2 - 5, c, L, 1.4); P.blob(g, W / 2, Hh / 2, W / 2 - 12, Hh / 2 - 13, 'rgba(255,255,255,0.45)'); P.blob(g, W / 2, Hh / 2, W / 2 - 20, Hh / 2 - 21, c); break; }
      case 'cushion': P.rrect(g, 4, 8, W - 8, Hh - 12, 9, c, L, 1.4); P.blob(g, W / 2, Hh / 2 + 2, 2, 2, 'rgba(91,70,54,0.4)'); break;
      case 'chair': {
        const back = rot === 0 ? 'top' : rot === 2 ? 'bottom' : rot === 1 ? 'right' : 'left';
        g.fillStyle = woodD; for (const [x, y] of [[7, 20], [23, 20], [7, 28], [23, 28]]) g.fillRect(x - 1.5, y - 4, 3, 6);
        P.rrect(g, 5, 12, 22, 12, 3, wood, L, 1.3);
        if (back === 'top') P.rrect(g, 5, -6, 22, 18, 4, woodL, L, 1.3);
        else if (back === 'bottom') P.rrect(g, 5, 18, 22, 8, 3, woodL, L, 1.3);
        else P.rrect(g, back === 'left' ? 3 : 23, -2, 6, 26, 3, woodL, L, 1.3);
        break;
      }
      case 'table': g.fillStyle = woodD; g.fillRect(14, 10, 4, 18); P.blob(g, 16, 28, 8, 3, woodD); P.blob(g, 16, 8, 14, 8, wood, L, 1.4); P.blob(g, 13, 6, 6, 2.5, woodL); break;
      case 'shelf': {
        P.rrect(g, 3, -22, W - 6, Hh + 18, 4, wood, L, 1.4);
        g.fillStyle = woodD; g.fillRect(6, -2, W - 12, 3); g.fillRect(6, 12, W - 12, 3);
        const bc = ['#ff8a7a', '#8fd3ff', '#ffd24d', '#b8e68f', '#c9b3ff'];
        for (let k = 0; k < 7; k++) { g.fillStyle = bc[k % 5]; g.fillRect(8 + k * 7, -16 + (k % 2) * 2, 5, 14 - (k % 2) * 2); }
        for (let k = 0; k < 4; k++) { g.fillStyle = bc[(k + 2) % 5]; g.fillRect(10 + k * 12, 3, 8, 9); }
        break;
      }
      case 'plant': P.rrect(g, 8, 14, 16, 14, [2, 2, 6, 6], '#e8946a', L, 1.3); for (const [x, y, rx] of [[16, 2, 9], [9, 8, 6], [23, 8, 6], [16, -6, 6]]) P.blob(g, x, y, rx, rx * 0.8, '#7cc35a', L, 1.2); P.blob(g, 13, 0, 3, 2, '#a2db7c'); break;
      case 'crate': P.rrect(g, 3, 2, 26, 26, 3, wood, L, 1.4); g.strokeStyle = woodD; g.lineWidth = 2; g.beginPath(); g.moveTo(5, 4); g.lineTo(27, 26); g.moveTo(27, 4); g.lineTo(5, 26); g.stroke(); g.fillStyle = woodL; g.fillRect(4, 3, 24, 3); break;
      case 'radio': P.rrect(g, 4, 6, 24, 20, 8, c, L, 1.4); P.blob(g, 12, 16, 5, 5, '#fffaf0', L, 1.1); P.blob(g, 12, 16, 2, 2, L); P.rrect(g, 19, 11, 6, 3, 1, L); P.rrect(g, 19, 17, 6, 3, 1, L); g.strokeStyle = L; g.lineWidth = 1.4; g.beginPath(); g.moveTo(22, 6); g.lineTo(27, -4); g.stroke(); break;
      case 'sofa': P.rrect(g, 2, -6, W - 4, 22, 9, c, L, 1.4); P.rrect(g, 2, 8, W - 4, 20, 8, c, L, 1.4); P.rrect(g, 0, 2, 9, 24, 5, c, L, 1.3); P.rrect(g, W - 9, 2, 9, 24, 5, c, L, 1.3); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(12, 10, W - 24, 3); g.strokeStyle = 'rgba(91,70,54,0.3)'; g.beginPath(); g.moveTo(W / 2, 10); g.lineTo(W / 2, 24); g.stroke(); break;
      case 'clock': { P.rrect(g, 8, 4, 16, 22, 6, '#fff3e2', L, 1.4); P.blob(g, 16, 12, 6, 6, '#ffffff', L, 1.1); const t = G.time.now() / 1000 / G.time.SPEED; g.strokeStyle = L; g.lineWidth = 1.2; g.beginPath(); g.moveTo(16, 12); g.lineTo(16 + Math.sin(t / 60) * 4, 12 - Math.cos(t / 60) * 4); g.moveTo(16, 12); g.lineTo(16 + Math.sin(t / 720) * 3, 12 - Math.cos(t / 720) * 3); g.stroke(); P.blob(g, 11, 27, 2.5, 1.5, woodD); P.blob(g, 21, 27, 2.5, 1.5, woodD); break; }
      case 'workbench': {
        P.rrect(g, 2, -8, W - 4, 22, 4, wood, L, 1.5); g.fillStyle = woodL; g.fillRect(4, -6, W - 8, 4);
        g.fillStyle = woodD; g.fillRect(6, 14, 4, 14); g.fillRect(W - 10, 14, 4, 14); g.fillRect(6, 22, W - 12, 3);
        // 망치와 톱
        g.save(); g.translate(18, -10); g.rotate(-0.5); P.rrect(g, -1.5, 0, 3, 14, 1, '#a7724a'); P.rrect(g, -5, -2, 10, 5, 1.5, '#9aa5b0', L, 1); g.restore();
        P.rrect(g, 34, -14, 20, 7, 2, '#c9d3da', L, 1); g.fillStyle = '#a7724a'; g.fillRect(50, -15, 8, 9);
        break;
      }
      case 'tv': P.rrect(g, 9, 22, 14, 6, 2, woodD, L, 1.2); P.rrect(g, 3, -2, 26, 24, 8, c, L, 1.4); P.rrect(g, 7, 2, 18, 15, 5, '#3f4a5a', L, 1.1); P.blob(g, 12, 6, 4, 1.6, 'rgba(255,255,255,0.4)'); g.strokeStyle = L; g.lineWidth = 1.2; g.beginPath(); g.moveTo(12, -2); g.lineTo(8, -9); g.moveTo(20, -2); g.lineTo(24, -9); g.stroke(); break;
      case 'piano': P.rrect(g, 2, -20, W - 4, 40, 5, '#3a2f3f', L, 1.5); P.rrect(g, 4, 6, W - 8, 9, 2, '#ffffff', L, 1.1); g.fillStyle = '#2d2430'; for (let k = 0; k < 9; k++) if (k % 7 !== 2 && k % 7 !== 6) g.fillRect(9 + k * 6, 6, 3, 5); g.fillStyle = woodD; g.fillRect(6, 20, 4, 8); g.fillRect(W - 10, 20, 4, 8); P.rrect(g, 20, -14, 24, 12, 2, '#fff8e6', L, 1); break;
      case 'fridge': P.rrect(g, 5, -22, 22, 50, 6, c, L, 1.4); g.strokeStyle = L; g.lineWidth = 1.2; g.beginPath(); g.moveTo(5, -2); g.lineTo(27, -2); g.stroke(); P.rrect(g, 21, -16, 3, 9, 1.5, '#ffffff', L, 0.8); P.rrect(g, 21, 3, 3, 11, 1.5, '#ffffff', L, 0.8); P.blob(g, 12, -14, 3, 3, '#ff8a7a'); break;
      case 'stove': P.rrect(g, 3, -4, 26, 32, 6, '#c9a888', L, 1.4); P.rrect(g, 8, 10, 16, 12, [8, 8, 2, 2], '#3a2f3f', L, 1.1); P.blob(g, 16, 18, 4, 3, '#ff9a3a'); P.blob(g, 16, 18, 2, 1.6, '#ffe28a'); P.blob(g, 16, -6, 9, 4, '#9aa5b0', L, 1.2); P.rrect(g, 14, -12, 4, 6, 2, '#9aa5b0', L, 1); break;
      case 'aquarium': { P.rrect(g, 4, 14, W - 8, 14, 3, woodD, L, 1.3); P.rrect(g, 4, -12, W - 8, 27, 5, 'rgba(143,211,255,0.75)', L, 1.4); P.rrect(g, 6, 6, W - 12, 8, 3, '#e8d2a0'); const tt = G.time.now() / 60000 / G.time.SPEED * 6; for (const [k, col] of [[0, '#ff9a3a'], [1, '#ffd24d']]) { const fx = 14 + ((tt * 8 + k * 20) % (W - 28)); P.blob(g, fx, -2 + k * 6, 3.4, 2.2, col, L, 0.8); } for (let k = 0; k < 3; k++) P.blob(g, 10 + k * 3, -6 - ((tt * 10 + k * 4) % 8), 1, 1, 'rgba(255,255,255,0.8)'); P.blob(g, W - 14, 4, 2, 6, '#7cc35a'); break; }
      case 'wardrobe': P.rrect(g, 3, -22, W - 6, 50, 6, c, L, 1.5); g.strokeStyle = L; g.lineWidth = 1.2; g.beginPath(); g.moveTo(W / 2, -18); g.lineTo(W / 2, 24); g.stroke(); P.blob(g, W / 2 - 4, 2, 1.6, 1.6, '#ffd24d', L, 0.8); P.blob(g, W / 2 + 4, 2, 1.6, 1.6, '#ffd24d', L, 0.8); for (const x of [12, W - 12]) P.blob(g, x, -14, 5, 3, 'rgba(255,255,255,0.6)'); break;
      case 'bench': g.fillStyle = woodD; for (const x of [8, W - 8]) g.fillRect(x - 2, 14, 4, 14); P.rrect(g, 3, 10, W - 6, 8, 3, wood, L, 1.3); P.rrect(g, 3, -6, W - 6, 7, 3, woodL, L, 1.2); P.rrect(g, 3, 3, W - 6, 6, 3, woodL, L, 1.2); break;
      case 'floorlamp': P.blob(g, 16, 27, 7, 2.6, woodD, L, 1.1); g.strokeStyle = woodD; g.lineWidth = 2.4; g.beginPath(); g.moveTo(16, 26); g.lineTo(16, -6); g.stroke(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; P.blob(g, 16 + Math.cos(a) * 6, -12 + Math.sin(a) * 6, 4.5, 4.5, c, L, 1.1); } P.blob(g, 16, -12, 4, 4, '#ffe28a', L, 1); break;
      case 'teddy': P.blob(g, 16, 20, 9, 8, c, L, 1.4); for (const x of [9, 23]) P.blob(g, x, 25, 3.4, 3, c, L, 1.1); P.blob(g, 16, 6, 8, 7.5, c, L, 1.4); for (const x of [9, 23]) P.blob(g, x, 0, 3, 3, c, L, 1.1); P.blob(g, 16, 9, 3, 2.2, '#fff3e0'); P.blob(g, 16, 8, 1.2, 0.9, L); P.blob(g, 13, 5, 0.9, 1.1, L); P.blob(g, 19, 5, 0.9, 1.1, L); P.blob(g, 16, 15, 3, 1.6, '#ff8fb1', L, 0.8); break;
      case 'tree_pot': P.rrect(g, 8, 16, 16, 12, [2, 2, 6, 6], '#c9d3da', L, 1.3); g.strokeStyle = woodD; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 17); g.lineTo(16, 0); g.stroke(); for (const [x, y, r] of [[16, -12, 11], [7, -4, 7], [25, -4, 7], [16, -22, 7]]) P.blob(g, x, y, r, r * 0.85, '#5aa548', L, 1.2); P.blob(g, 12, -16, 3, 2, '#8fd36a'); break;
      case 'desk': P.rrect(g, 2, -2, W - 4, 10, 3, wood, L, 1.4); g.fillStyle = woodD; g.fillRect(6, 8, 4, 20); P.rrect(g, W - 24, 8, 20, 20, 2, woodD, L, 1.2); P.blob(g, W - 14, 18, 1.6, 1.6, '#ffd24d'); P.rrect(g, 10, -10, 12, 8, 1, '#ffffff', L, 1); P.rrect(g, 30, -12, 4, 10, 1, '#ff8a7a'); P.rrect(g, 35, -10, 4, 8, 1, '#8fd3ff'); break;
      case 'fireplace': { P.rrect(g, 2, -20, W - 4, 48, 5, '#d0b8a8', L, 1.5); P.rrect(g, 0, -24, W, 7, 3, woodD, L, 1.3); P.rrect(g, 14, -4, W - 28, 28, [12, 12, 1, 1], '#3a2f3f', L, 1.3); const fl = Math.sin(G.time.now() / 400 / G.time.SPEED * 60) * 1.5; P.blob(g, W / 2, 16, 8, 6 + fl, '#ff9a3a'); P.blob(g, W / 2, 17, 4, 3.6 + fl * 0.5, '#ffe28a'); g.fillStyle = woodD; g.fillRect(W / 2 - 10, 21, 20, 3); break; }
      case 'starlamp': { P.blob(g, 16, 26, 6, 2.4, woodD, L, 1); g.strokeStyle = L; g.lineWidth = 1.4; g.beginPath(); g.moveTo(16, 25); g.lineTo(16, 10); g.stroke(); g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 11, a = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(16 + Math.cos(a) * r, 2 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); P.blob(g, 14, 0, 2.2, 1.4, 'rgba(255,255,255,0.7)'); break; }
      case 'bathtub': P.rrect(g, 2, 0, W - 4, 26, 12, '#ffffff', L, 1.5); P.rrect(g, 6, 2, W - 12, 8, 4, c); for (let k = 0; k < 6; k++) P.blob(g, 10 + k * 9, 1 - (k % 2) * 3, 5, 4.5, '#ffffff', L, 0.9); g.fillStyle = '#c9d3da'; g.fillRect(8, 24, 4, 4); g.fillRect(W - 12, 24, 4, 4); P.rrect(g, W - 12, -12, 3, 14, 1.5, '#c9d3da', L, 1); break;
      case 'cake': P.rrect(g, 5, 16, 22, 10, 3, '#ffffff', L, 1.2); P.rrect(g, 8, 4, 16, 14, 4, '#ffd1dc', L, 1.3); P.rrect(g, 8, 4, 16, 4, 2, '#ffffff'); for (const x of [11, 16, 21]) { P.rrect(g, x - 1, -3, 2, 7, 1, '#8fd3ff'); P.blob(g, x, -5, 1.4, 2, '#ffd24d'); } P.blob(g, 16, 11, 2, 2, '#ff5a6a'); break;
      case 'globe': P.blob(g, 16, 27, 7, 2.4, woodD, L, 1.1); g.strokeStyle = woodD; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 26); g.lineTo(16, 18); g.arc(16, 4, 13, Math.PI * 0.6, Math.PI * 1.4, false); g.stroke(); P.blob(g, 16, 4, 11, 11, '#8fd3ff', L, 1.3); P.blob(g, 12, 0, 5, 4, '#7cc35a'); P.blob(g, 20, 8, 4, 3, '#7cc35a'); P.blob(g, 18, -4, 2.5, 2, '#7cc35a'); break;
      default: P.rrect(g, 4, 4, W - 8, Hh - 8, 4, '#ddd', L);
    }
  }
  H.drawFurn = drawFurn;
  // 아이콘(32×32)
  H.drawIcon = (g, id, x) => {
    const f = form(id); if (!f) return;
    const it = { f: id, r: 0, c: (x && x.c) || 0 };
    const w = f.w, h = f.h, s = Math.min(26 / (w * TILE), 26 / (h * TILE + 18));
    if (G.itemArt?.furniture(g, it, w * TILE, h * TILE, true)) return;
    g.save(); g.translate(16 - w * TILE * s / 2, 30 - h * TILE * s); g.scale(s, s); drawFurn(g, it, w, h); g.restore();
  };

  // ---------- 실내 씬 ----------
  let RW = ROOM.w * TILE, RH = ROOM.h * TILE;
  let ox = 0, oy = 0, PXr = 2, savedPos = null, toolbar = null;
  const ed = { sel: null, drag: null, undo: [], moved: false, wall: null, stroke: false }; // wall: 칠할 재료 id 또는 'erase'

  function layout() {
    const cv = G.game.canvas();
    // 방이 화면에 들어오도록 배율을 정한다(PC·폰 공통)
    PXr = Math.min(G.cam.PX * 1.25, cv.width / (RW + 40), cv.height / (RH + 150));
    ox = (cv.width / PXr - RW) / 2; oy = (cv.height / PXr - RH) / 2 - 10;
  }
  H.move = (e, dx, dy) => {
    const free = (x, y) => {
      if (x < e.r || x > RW - e.r) return false;
      if (y < ROOM.wall * TILE + 6 || y > RH + 14) return false;
      if (y > RH - 2 && Math.abs(x - (ROOM.door + 0.5) * TILE) > 14) return false;
      if (wallHit(x, y, e.r)) return false;
      for (const o of st.items) {
        if (form(o.f).layer === 'rug') continue;
        const b = fp(o);
        if (x > o.x * TILE - 6 && x < (o.x + b.w) * TILE + 6 && y > o.y * TILE + 2 && y < (o.y + b.h) * TILE + 6) return false;
      }
      return true;
    };
    if (free(e.x + dx, e.y)) e.x += dx;
    if (free(e.x, e.y + dy)) e.y += dy;
  };

  H.enter = async () => {
    const pl = G.player;
    if (G.ranch) G.ranch.dismount();
    savedPos = { x: pl.x, y: pl.y };
    H.inside = true;
    syncRoom();
    // 붙박이 작업대
    if (!st.items.some((o) => o.f === 'workbench')) { const wb = { f: 'workbench', x: 0, y: ROOM.wall, r: 0, c: 0 }; const sp = H.canPlace(wb, 0, ROOM.wall) ? [0, ROOM.wall] : H.findSpot(wb); if (sp) { wb.x = sp[0]; wb.y = sp[1]; st.items.push(wb); } }
    G.fishing.cancel(true);
    pl.x = (ROOM.door + 0.5) * TILE; pl.y = RH - 6; pl.dir = 2;
    G.game.mover = H.move;
    G.audio.sfx('open');
    G.scene.push('interior');
    if (!st.starter) {
      st.starter = true;
      const box = ['bed', 'lamp', 'rug'];
      const lines = [{ who: 'sys', text: '텐트 안에 보리 할멈이 놓고 간 이삿짐 상자가 있어요.' }, { who: 'sys', text: '「포근 침대, 작은 등, 동그란 깔개를 넣어 두었단다. 마음대로 놓아 보렴. 콕!」' }];
      for (const id of box) { if (G.inv.add('furn:' + id, 1, { c: 0 }) !== 0) { const it = { f: id, x: 0, y: 0, r: 0, c: 0 }; const sp = H.findSpot(it); if (sp) { it.x = sp[0]; it.y = sp[1]; st.items.push(it); } } }
      G.save.mark('starter');
      await G.ui.say(lines);
      G.ui.toast((G.input.isTouch() ? '오른쪽 아래 「꾸미기」 버튼' : 'Q 키나 「꾸미기」 버튼') + '으로 가구를 놓아요!', { icon: '🛋️', ms: 4000 });
    }
  };
  H.exit = () => {
    if (ed.sel !== null || H.editing) endEdit();
    const pl = G.player; H.inside = false; G.game.mover = null;
    if (savedPos) { pl.x = savedPos.x; pl.y = savedPos.y + 6; } pl.dir = 0;
    if (G.game.unstick) G.game.unstick(); // 문 앞이 다른 건물과 겹치는 지도에서 갇히지 않게
    G.scene.pop(); G.audio.sfx('close'); G.ui.refreshHud(); G.save.mark('area');
  };

  // 가구마다 할 수 있는 것 (오너 피드백: 텐트 안에서 할 게 너무 없다)
  const ACTS = {
    bed: ['😴', '자기·쉬기'], workbench: ['🔨', '만들기'], stove: ['🍳', '요리하기'], fridge: ['📦', '보관함'], crate: ['📦', '보관함'],
    wardrobe: ['👕', '옷 갈아입기'], desk: ['🎯', '큰 목표'], shelf: ['📖', '책 보기'], globe: ['🗺️', '지도'], tv: ['📺', '소식 보기'],
    radio: ['🎵', '켜기'], clock: ['⏰', '시계 보기'], piano: ['🎹', '연주하기'], chair: ['🪑', '앉기'], sofa: ['🛋️', '앉기'], bench: ['🪑', '앉기'], cushion: ['🪑', '앉기'],
    aquarium: ['🐟', '구경하기'], bathtub: ['🫧', '목욕하기'], teddy: ['🧸', '안아 주기'], fireplace: ['🔥', '불 쬐기'], plant: ['💧', '물 주기'], tree_pot: ['💧', '물 주기'],
    lamp: ['💡', '켜기·끄기'], floorlamp: ['💡', '켜기·끄기'], starlamp: ['💡', '켜기·끄기'],
  };
  H.ACTS = ACTS;
  function targetIn() {
    const pl = G.player; const DIRS = [[0, 1], [-1, 0], [0, -1], [1, 0]]; const [dx, dy] = DIRS[pl.dir];
    const fx = pl.x + dx * 22, fy = pl.y + dy * 22 - 4;
    for (const o of st.items) {
      const b = fp(o); const f = form(o.f);
      if (f.layer === 'rug') continue;
      if (fx > o.x * TILE - 4 && fx < (o.x + b.w) * TILE + 4 && fy > o.y * TILE - 6 && fy < (o.y + b.h) * TILE + 10) return o;
    }
    return null;
  }

  G.scene.define('interior', {
    world: false, opaque: true,
    enter() { layout(); G.ui.refreshHud(); },
    resume() { layout(); },
    update(dt) {
      const t = G.game.t;
      if (!H.editing) G.game.updatePlayer(dt);
      G.game.updateKongal(dt, t); G.game.updateFx(dt);
      G.ui.updateDialog(dt);
      G.ui.drawStick(H.editing ? null : G.input.stick);
      if (G.audio.music) G.audio.music.update();
      if (!H.editing && G.player.y > RH + 8) { H.exit(); return; }
      if (!H.editing) {
        const o = targetIn();
        H.target = o;
        if (G.ui.dialogOpen() || G.ui.open) G.ui.setAction('✋', '', '');
        else if (o) { const a = ACTS[o.f] || ['✋', '만지기']; G.ui.setAction(a[0], a[1], form(o.f).name); }
        else G.ui.setAction('🚪', G.player.y > RH - 30 ? '나가기' : '', '');
      }
    },
    draw(ctx) { drawRoom(ctx, G.game.t); },
    input(ev) {
      if (G.ui.modalInput(ev)) return true;
      if (G.ui.dialogInput(ev)) return true;
      if (H.editing) return editInput(ev);
      if (ev.type === 'tool') { startEdit(); return true; }
      if (ev.type === 'menu') { G.ui.notebook(); return true; }
      if (ev.type === 'map') { G.map.open(); return true; }
      if (ev.type === 'act') { act(); return true; }
      if (ev.type === 'back') { H.exit(); return true; }
      if (ev.type === 'tapWorld' && ev.mouse) { const p = toRoom(ev.cx, ev.cy); const pl = G.player; pl.dir = G.npc.faceDir(p.x - pl.x, p.y - pl.y); act(); return true; }
      return false;
    },
    pointer(kind, e) { if (!H.editing) return false; editPointer(kind, e); return true; },
  });

  async function act() {
    const o = H.target, pl = G.player;
    if (!o) { if (pl.y > RH - 30) H.exit(); else { pl.squash = 0.12; G.audio.sfx('bump'); } return; }
    o.wob = 0.35;
    const K = G.game.kongalSay, say = (text, who = 'sys') => G.ui.say([{ who, text }]);
    switch (o.f) {
      case 'bed': await G.game.restMenu(); break;
      case 'workbench': await G.craft.open(); break;
      case 'stove': await G.craft.open('cook'); break;
      case 'fridge': case 'crate': G.audio.sfx('open'); G.ui.notebook('storage'); break;
      case 'wardrobe': G.audio.sfx('open'); G.ui.notebook('me'); break;
      case 'desk': G.audio.sfx('open'); G.goals ? G.goals.open() : G.ui.notebook('todo'); break;
      case 'shelf': if (G.lantern.st.pages) await G.lantern.book(); else { G.audio.sfx('tap'); await say('책장에 그림책 자리가 비어 있어요. 등불을 켜면 큰솜이 그림책이 한 장씩 생겨요.'); } break;
      case 'globe': G.map.open(); break;
      case 'tv': if (G.news && G.news.open) await G.news.open(); else K('지지직…'); break;
      case 'radio': G.audio.sfx('chime'); K('♪'); break;
      case 'clock': { const l = G.time.label(); await say(`똑딱똑딱. 지금은 ${l.clock}이에요. 다음 아침까지 약 ${G.time.minsToMorning()}분.`); break; }
      case 'piano': { const m = [[72, 74, 76, 72], [76, 77, 79], [79, 81, 79, 77, 76, 72], [67, 72, 76, 79]][Math.floor(Math.random() * 4)]; G.audio.melody ? G.audio.melody(m) : G.audio.sfx('chime'); K(['♪♫', '도레미!', '랄라~'][Math.floor(Math.random() * 3)]); break; }
      case 'chair': case 'sofa': case 'bench': case 'cushion': pl.squash = 0.15; G.audio.sfx('pop'); K(['아~ 편하다', '쉬어 가자!', '폭신폭신'][Math.floor(Math.random() * 3)]); break;
      case 'aquarium': G.audio.sfx('plop'); K('뽀글뽀글…'); break;
      case 'bathtub': G.audio.sfx('plop'); K('거품 목욕 최고!'); break;
      case 'teddy': G.audio.sfx('pickup'); K('꼬옥 ♥'); break;
      case 'fireplace': G.audio.sfx('chime'); K('따뜻해~'); break;
      case 'plant': case 'tree_pot': G.audio.sfx('pickup'); K('쑥쑥 자라라!'); break;
      case 'cake': K('냠… 아니, 장식이었지!'); break;
      case 'lamp': case 'floorlamp': case 'starlamp': G.audio.sfx('tap'); o.off = !o.off; break;
      default: G.audio.sfx('tap');
    }
  }

  function toRoom(cx, cy) { const dpr = Math.min(globalThis.devicePixelRatio || 1, 2); return { x: cx * dpr / PXr - ox, y: cy * dpr / PXr - oy }; }

  // ---------- 그리기 ----------
  function drawRoom(ctx, t) {
    const cv = G.game.canvas();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#3f3346'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(PXr, 0, 0, PXr, ox * PXr, oy * PXr);
    const P = G.art.paint;
    const wallH = ROOM.wall * TILE;
    // 단계별 고정 인테리어(오너 피드백: 집 내부가 다 똑같다) — 텐트 → 오두막 → 작은 집 → 큰 집 → 꿈의 집
    const stage = G.nest ? G.nest.st.stage : 0;
    const top = [10, -6, -6, -28, -44][stage] ?? -6;
    H.fixLights = [];
    ctx.save();
    ctx.beginPath();
    if (stage === 0) { ctx.moveTo(-8, wallH); ctx.lineTo(-8, 10); ctx.quadraticCurveTo(RW / 2, -40, RW + 8, 10); ctx.lineTo(RW + 8, wallH); }
    else { ctx.moveTo(-8, wallH); ctx.lineTo(-8, top); ctx.lineTo(RW + 8, top); ctx.lineTo(RW + 8, wallH); }
    ctx.closePath();
    ctx.fillStyle = ['#ffd08a', '#d9a877', '#ffe6ee', '#fff0d8', '#f3ecff'][stage] || '#ffe6ee'; ctx.fill(); ctx.clip();
    if (stage === 0) for (let k = 0; k < 20; k++) { ctx.fillStyle = '#ffb05a'; ctx.fillRect(k * 22 - 4, -50, 10, wallH + 60); }
    else if (stage === 1) for (let y = -6; y < wallH; y += 12) { ctx.fillStyle = (y / 12) % 2 ? '#c99868' : '#e2b88a'; ctx.fillRect(-8, y, RW + 16, 11); P.blob(ctx, -2, y + 5, 4, 5, '#b8875a'); P.blob(ctx, RW + 2, y + 5, 4, 5, '#b8875a'); }
    else if (stage >= 3) { const c = stage === 3 ? '#f0c8a8' : '#ddd0ff'; for (let x = -8; x < RW + 16; x += 20) { ctx.fillStyle = c; ctx.fillRect(x, top, 8, wallH - top); if (stage === 4) { ctx.fillStyle = '#e8c86a'; ctx.fillRect(x + 13, top, 1.5, wallH - top); } } }
    else for (let y = 0; y < wallH; y += 16) for (let x = (y / 16) % 2 * 16; x < RW + 16; x += 32) P.blob(ctx, x, y + 6, 3, 3, '#ffc2d6');
    if (st.wall && WALLS[st.wall]) paintPattern(ctx, P, WALLS[st.wall], -8, -50, RW + 16, wallH + 50, t); // 고른 벽지
    G.scenery?.material(ctx, 'paper', [-8, -48, RW + 16, wallH + 48], 0.5, 'multiply');
    drawFixtures(ctx, P, stage, top, wallH, t);
    ctx.fillStyle = 'rgba(91,70,54,0.12)'; ctx.fillRect(-8, wallH - 10, RW + 16, 10);
    ctx.restore();
    if (stage === 4) for (const x of [-8, RW - 8]) { P.rrect(ctx, x, top + 2, 16, wallH - top - 2, 3, '#fffaf0', L, 1.4); ctx.fillStyle = '#e8c86a'; ctx.fillRect(x + 1, top + 2, 14, 6); ctx.fillRect(x + 1, wallH - 8, 14, 6); ctx.fillStyle = 'rgba(200,180,230,0.5)'; for (let k = 0; k < 3; k++) ctx.fillRect(x + 4 + k * 3.5, top + 12, 1.5, wallH - top - 24); }
    // 바닥
    P.rrect(ctx, -8, wallH, RW + 16, RH - wallH + 8, [0, 0, 14, 14], '#e8c494', L, 2);
    ctx.save(); ctx.beginPath(); ctx.rect(-6, wallH, RW + 12, RH - wallH + 6); ctx.clip();
    drawFloor(ctx, P, stage, wallH);
    if (st.floor && FLOORS[st.floor]) paintPattern(ctx, P, FLOORS[st.floor], -8, wallH, RW + 16, RH - wallH + 8, t); // 고른 바닥
    G.scenery?.material(ctx, 'paper', [-8, wallH, RW + 16, RH - wallH + 8], 0.5, 'multiply');
    ctx.restore();
    // 문 깔판
    P.rrect(ctx, ROOM.door * TILE + 2, RH - 4, TILE - 4, 14, 5, '#9fd0a8', L, 1.3);
    // 편집 격자
    if (H.editing) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      for (let x = 0; x <= ROOM.w; x++) { ctx.beginPath(); ctx.moveTo(x * TILE, wallH); ctx.lineTo(x * TILE, RH); ctx.stroke(); }
      for (let y = ROOM.wall; y <= ROOM.h; y++) { ctx.beginPath(); ctx.moveTo(0, y * TILE); ctx.lineTo(RW, y * TILE); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    // 러그 층
    for (const o of st.items) if (form(o.f).layer === 'rug') drawItem(ctx, o, t);
    // 가구 + 플레이어 y-정렬
    const R = [];
    for (const o of st.items) if (form(o.f).layer !== 'rug') { const b = fp(o); R.push({ sy: (o.y + b.h) * TILE - 2, draw: () => drawItem(ctx, o, t) }); }
    for (const k in st.walls) { const [wx, wy] = k.split(',').map(Number); R.push({ sy: wy * TILE + 22, draw: () => drawWall(ctx, P, wx, wy, st.walls[k], t) }); }
    if (!H.editing) R.push({ sy: G.player.y, draw: () => G.game.drawPlayer(ctx, t) });
    R.sort((a, b) => a.sy - b.sy); for (const r of R) r.draw();
    // 이펙트
    for (const f of G.game.fx) { const a = 1 - f.t / f.life; ctx.globalAlpha = a; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 2, 0, 6.28); ctx.fill(); }
    ctx.globalAlpha = 1;
    // 밤: 살짝 어둡게 + 등 빛
    const d = G.time.date(); const g = G.art.gradeAt(d.getHours() + d.getMinutes() / 60);
    if (g.a > 0.2) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(40,30,70,${(g.a - 0.2) * 0.5})`; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.globalCompositeOperation = 'lighter';
      for (const [lx, ly, lr, lc] of H.fixLights || []) { const sp = G.art.light(lr, lc); ctx.drawImage(sp, (lx + ox - lr) * PXr, (ly + oy - lr) * PXr); }
      for (const o of st.items) if (form(o.f).light && !o.off) { const sp = G.art.light(60, 'rgba(255,210,140,0.5)'); const b = fp(o); ctx.drawImage(sp, ((o.x + b.w / 2) * TILE + ox - 60) * PXr, (o.y * TILE + oy - 60) * PXr); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.setTransform(PXr, 0, 0, PXr, ox * PXr, oy * PXr);
    }
    if (!H.editing && G.game.kg.sayT > 0) G.game.bubble(G.player.x, G.player.y - 74, G.game.kg.say, Math.min(1, G.game.kg.sayT * 3));
    if (G.player.hold) G.game.drawHeld(t);
  }
  // ---------- 단계별 고정 인테리어 ----------
  // 창밖 하늘은 마을 시간 따라(낮·노을·밤 별)
  function skyNow() {
    const d = G.time.date(), h = d.getHours() + d.getMinutes() / 60;
    if (h >= 7 && h < 17) return ['#9fd6f2', '#e3f5ff', 0];
    if (h >= 17 && h < 19.5) return ['#f7a98a', '#ffe0b0', 0];
    if (h >= 5 && h < 7) return ['#f2bcd4', '#ffe6c4', 0];
    return ['#2f346a', '#555891', 1];
  }
  function windowPane(ctx, P, x, y, w, h, arch, t) {
    const [c1, c2, night] = skyNow();
    ctx.save();
    ctx.beginPath();
    if (arch === 'round') ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 6.283);
    else if (arch === 'tri') { ctx.moveTo(x, y + h); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w, y + h); }
    else if (arch) { ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); }
    else ctx.rect(x, y, w, h);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    if (arch === 'stained') { // 스테인드글라스: 알록달록 조각 + 납선
      const cs = ['#ff9fb0', '#ffd86a', '#8fd0f0', '#a8e0a0', '#c8a8f0', '#ffb870'];
      for (let yy = y, r = 0; yy < y + h; yy += 7, r++) for (let xx = x, c = 0; xx < x + w; xx += 7, c++) { ctx.globalAlpha = night ? 0.55 : 0.85; ctx.fillStyle = cs[(r * 5 + c * 2 + ((r + c) % 3)) % 6]; ctx.fillRect(xx, yy, 7, 7); }
      ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(70,55,45,0.6)'; ctx.lineWidth = 0.8;
      for (let yy = y; yy < y + h; yy += 7) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
      for (let xx = x; xx < x + w; xx += 7) { ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx, y + h); ctx.stroke(); }
      P.blob(ctx, x + w / 2, y + w / 2, w * 0.18, w * 0.18, '#fff1a0');
    }
    if (arch === 'stained') { /* 무늬만 */ }
    else if (night) for (let i = 0; i < 2 + w * h / 300; i++) { ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2 + i * 1.7); P.blob(ctx, x + 3 + ((i * 37.3 + x) % (w - 6)), y + 3 + ((i * 19.1) % (h * 0.7)), 1.1, 1.1, '#fff6c8'); }
    else { ctx.globalAlpha = 0.9; const cx = x - 12 + ((t * 3 + x * 7) % (w + 24)); P.blob(ctx, cx, y + h * 0.32, 7, 3, '#ffffff'); P.blob(ctx, cx + 5, y + h * 0.32 - 2, 4, 3, '#ffffff'); P.blob(ctx, x + w * 0.5, y + h + 2, w * 0.7, 6, '#a8d888'); }
    ctx.globalAlpha = 1; ctx.restore();
    ctx.strokeStyle = L; ctx.lineWidth = 1.6; ctx.stroke();
    if (arch !== 'stained') { ctx.save(); ctx.clip(); ctx.fillStyle = L; ctx.fillRect(x + w / 2 - 1, y, 2, h); ctx.fillRect(x, y + h * 0.55, w, 2); ctx.restore(); }
    ctx.restore();
    if (arch !== 'round') P.rrect(ctx, x - 4, y + h - 1, w + 8, 5, 2, '#fff6ea', L, 1.2);
  }
  // 창문 모양·커튼 (꾸미기에서 고름, 0 = 집 기본)
  const WINS = ['집 기본', '창문 없음', '네모 창', '덧창 창', '둥근 창', '아치 창', '스테인드글라스', '큰 통창', '다락 삼각창'];
  const CURS = [['집 기본'], ['커튼 없음'], ['분홍', '#ffb8c8', '#c97a8a'], ['민트', '#9fd0a8', '#5f9a72'], ['하늘', '#b0dcf5', '#6a9ec0'], ['노랑', '#ffe08a', '#c9a040'], ['보라', '#c8b0f0', '#8a6ac8'], ['레이스', 'rgba(255,255,255,0.78)', '#d8cfc4'], ['빨강', '#f29a9a', '#b85a5a']];
  H.WINS = WINS; H.CURS = CURS;
  function drawWins(ctx, P, stage, top, t) {
    const slot = [[[0.22, 0.78], 18, 24, 22], [[0.2, 0.8], 12, 26, 22], [[0.25, 0.75], 4, 34, 28], [[0.18, 0.5, 0.82], top + 22, 36, 40], [[0.16, 0.36, 0.64, 0.84], top + 20, 36, 62]][stage] || [[0.5], 8, 30, 26];
    const type = st.win || [1, 3, 2, 2, 5][stage], cur = st.cur || [1, 1, 2, 3, 6][stage];
    if (type === 1) return;
    const [fxs, y0, w0, h0] = slot, cc = CURS[cur];
    for (const fx of fxs) {
      let w = w0, h = h0, y = y0;
      if (type === 4) { const d = Math.min(w, h) + 2; w = h = d; y = y0 + (h0 - d) / 2; }
      if (type === 5 || type === 6) h = Math.max(h, w / 2 + 10);
      if (type === 7) { w = Math.round(w0 * 1.6); h = Math.round(h0 * 1.12); y = y0 - 2; }
      if (type === 8) { h = Math.max(h0 - 2, w * 0.7); }
      const x = RW * fx - w / 2;
      if (type === 7) { windowPane(ctx, P, x, y, w / 2, h, false, t); windowPane(ctx, P, x + w / 2, y, w / 2, h, false, t); }
      else windowPane(ctx, P, x, y, w, h, type === 4 ? 'round' : type === 5 ? true : type === 6 ? 'stained' : type === 8 ? 'tri' : false, t);
      if (type === 3) for (const sx of [x - w * 0.5, x + w]) { P.rrect(ctx, sx, y - 2, w * 0.46, h + 4, 2, '#6fae8a', L, 1.2); ctx.fillStyle = 'rgba(40,80,60,0.35)'; for (let k = 0; k < Math.floor(h / 5); k++) ctx.fillRect(sx + 2, y + 2 + k * 5, w * 0.46 - 4, 1.5); }
      if (cc && cc[1] && type !== 8) curtains(ctx, x, y, w, h, cc[1], cc[2]);
    }
  }
  function curtains(ctx, x, y, w, h, col, dk) {
    ctx.fillStyle = dk; ctx.fillRect(x - 10, y - 8, w + 20, 3);
    for (const s of [0, 1]) {
      const e = s ? x + w + 7 : x - 7, i = s ? x + w - 7 : x + 7, tie = y + h * 0.55, mid = s ? x + w + 1 : x - 1;
      ctx.beginPath(); ctx.moveTo(e, y - 6); ctx.lineTo(i, y - 6);
      ctx.quadraticCurveTo(i, tie - 8, mid, tie); ctx.quadraticCurveTo(s ? e + 1 : e - 1, tie + 8, e, y + h + 6);
      ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = L; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = dk; ctx.fillRect(mid - 3, tie - 1, 6, 3);
    }
  }
  function drawFixtures(ctx, P, stage, top, wallH, t) {
    const sway = Math.sin(t * 1.3) * 2;
    if (stage === 0) {
      // 천막 기둥 + 꼬마전구 가랜드 + 랜턴
      ctx.fillStyle = '#b07a4a'; ctx.fillRect(RW / 2 - 3, -30, 6, wallH + 30);
      const cols = ['#ff8a8a', '#ffd86a', '#8ad8ff', '#9fe0a0', '#d8a8ff'];
      ctx.strokeStyle = '#7a5a40'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(10, 16); ctx.quadraticCurveTo(RW / 2, 40, RW - 10, 16); ctx.stroke();
      for (let k = 1; k < 12; k++) { const u2 = k / 12, x = (1 - u2) * (1 - u2) * 10 + 2 * u2 * (1 - u2) * RW / 2 + u2 * u2 * (RW - 10), y = (1 - u2) * (1 - u2) * 16 + 2 * u2 * (1 - u2) * 40 + u2 * u2 * 16; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3 + k); P.blob(ctx, x, y + 3, 2.6, 3.2, cols[k % 5]); ctx.globalAlpha = 1; H.fixLights.push([x, y + 3, 22, 'rgba(255,220,160,0.25)']); }
      const lx = RW - 34 + sway; ctx.fillStyle = '#7a5a40'; ctx.fillRect(lx - 0.5, 8, 1, 12);
      P.rrect(ctx, lx - 6, 20, 12, 15, 3, '#ffe9a8', L, 1.3); P.blob(ctx, lx, 28, 2.4, 3.4, '#ffb347'); ctx.fillStyle = L; ctx.fillRect(lx - 7, 19, 14, 2);
      H.fixLights.push([lx, 28, 60, 'rgba(255,210,140,0.5)']);
      drawWins(ctx, P, stage, top, t);
    } else if (stage === 1) {
      // 천장 들보 + 덧창 작은 창 2개 + 돌 벽난로
      ctx.fillStyle = '#8a5f3c'; ctx.fillRect(-8, -6, RW + 16, 9); ctx.fillStyle = '#a5754c'; ctx.fillRect(-8, -6, RW + 16, 3);
      for (const x of [0, RW - 8]) { ctx.fillStyle = '#8a5f3c'; ctx.fillRect(x, -6, 8, wallH + 6); }
      drawWins(ctx, P, stage, top, t);
      const cx = RW / 2, fw = 60, fh = 50, fy = wallH - fh + 6;
      P.rrect(ctx, cx - fw / 2, fy, fw, fh, [8, 8, 0, 0], '#b9aea2', L, 1.6);
      const stones = [[-20, 8], [0, 6], [20, 9], [-24, 24], [24, 26], [-22, 38], [22, 40]]; for (const [sx, sy] of stones) P.blob(ctx, cx + sx, fy + sy, 6, 4, '#a4978a');
      P.rrect(ctx, cx - fw / 2 - 4, fy - 4, fw + 8, 7, 2, '#8a5f3c', L, 1.3);
      P.rrect(ctx, cx - 16, fy + 16, 32, fh - 16, [14, 14, 0, 0], '#3a2a24', L, 1.3);
      ctx.fillStyle = '#7a4f30'; ctx.fillRect(cx - 12, fy + fh - 9, 24, 4);
      for (let k = 0; k < 3; k++) { const f = Math.sin(t * 9 + k * 2.1); P.blob(ctx, cx - 7 + k * 7, fy + fh - 14 - f, 4 + f * 0.6, 8 + f, k === 1 ? '#ffb347' : '#ff8a4a'); }
      P.blob(ctx, cx, fy + fh - 12, 3, 5, '#ffe58a');
      H.fixLights.push([cx, fy + fh - 12, 80, 'rgba(255,170,90,0.6)']);
    } else if (stage === 2) {
      // 징두리 판벽 + 커튼 창 2개 + 마을 시간 벽시계
      const wy = wallH - 26; P.rrect(ctx, -8, wy, RW + 16, 26, 0, '#d8a877', null, 0);
      ctx.fillStyle = '#b9875a'; ctx.fillRect(-8, wy, RW + 16, 4);
      for (let x = 6; x < RW - 10; x += 30) { ctx.strokeStyle = 'rgba(120,80,50,0.45)'; ctx.lineWidth = 1.2; ctx.strokeRect(x, wy + 8, 22, 12); }
      drawWins(ctx, P, stage, top, t);
      const d = G.time.date(), hh = d.getHours() % 12 + d.getMinutes() / 60, mm = d.getMinutes();
      const cx = RW / 2, cy = 18; P.blob(ctx, cx, cy, 11, 11, '#8a5f3c'); P.blob(ctx, cx, cy, 8.5, 8.5, '#fffaf0');
      ctx.strokeStyle = L; ctx.lineCap = 'round';
      ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(hh / 12 * 6.283) * 4.5, cy - Math.cos(hh / 12 * 6.283) * 4.5); ctx.stroke();
      ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(mm / 60 * 6.283) * 7, cy - Math.cos(mm / 60 * 6.283) * 7); ctx.stroke();
      ctx.lineCap = 'butt'; ctx.fillStyle = '#8a5f3c'; ctx.fillRect(cx - 0.75, cy + 10, 1.5, 8 + Math.sin(t * 3) * 0); P.blob(ctx, cx + Math.sin(t * 3) * 3, cy + 19, 2.5, 2.5, '#e8c86a');
    } else if (stage === 3) {
      // 높은 천장 몰딩 + 커튼 큰 창 3개 + 액자 + 벽등
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(-8, top, RW + 16, 9); ctx.fillStyle = '#e0c8a8'; for (let x = -6; x < RW + 8; x += 8) ctx.fillRect(x, top + 9, 4, 3);
      ctx.fillStyle = '#c98e5a'; ctx.fillRect(-8, wallH - 14, RW + 16, 14); ctx.fillStyle = '#e0a874'; ctx.fillRect(-8, wallH - 14, RW + 16, 3);
      drawWins(ctx, P, stage, top, t);
      const art = [['#bfe6f5', '#9fd07a'], ['#ffe0b0', '#f7a98a']];
      [0.34, 0.66].forEach((fx, i) => { const x = RW * fx - 12, y = top + 26; P.rrect(ctx, x, y, 24, 18, 2, '#e8c86a', L, 1.3); ctx.fillStyle = art[i][0]; ctx.fillRect(x + 3, y + 3, 18, 12); P.blob(ctx, x + 12, y + 15, 9, 4, art[i][1]); P.blob(ctx, x + 16, y + 7, 2.5, 2.5, '#fff6c8');
        const sy = y + 32; ctx.fillStyle = '#b08a50'; ctx.fillRect(x + 11, sy, 2, 7); P.rrect(ctx, x + 7, sy - 8, 10, 9, [5, 5, 1, 1], '#fff3d0', L, 1.1); H.fixLights.push([x + 12, sy - 4, 46, 'rgba(255,215,150,0.5)']); });
    } else if (stage === 4) {
      // 더 높은 천장 + 아치 창 4개 + 샹들리에
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(-8, top, RW + 16, 10); ctx.fillStyle = '#e8c86a'; ctx.fillRect(-8, top + 10, RW + 16, 2);
      ctx.fillStyle = '#b9a4e0'; ctx.fillRect(-8, wallH - 14, RW + 16, 14); ctx.fillStyle = '#e8c86a'; ctx.fillRect(-8, wallH - 14, RW + 16, 2);
      drawWins(ctx, P, stage, top, t);
      const cx = RW / 2 + sway * 0.4, cy = top + 40;
      ctx.fillStyle = '#c8a24a'; ctx.fillRect(cx - 0.75, top + 10, 1.5, 24);
      ctx.strokeStyle = '#c8a24a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(cx, cy, 24, 7, 0, 0, Math.PI); ctx.stroke();
      P.blob(ctx, cx, cy + 4, 5, 5, '#e8c86a');
      for (let k = 0; k < 5; k++) { const a = Math.PI * (k + 0.5) / 5, x = cx + Math.cos(a) * 24, y = cy + Math.sin(a) * 7 - 3;
        ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - 1.5, y - 6, 3, 6); P.blob(ctx, x, y - 8 + Math.sin(t * 8 + k) * 0.5, 1.8, 2.6, '#ffd86a');
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4 + k * 1.3); P.blob(ctx, x, y + 6, 1.6, 2.4, '#e8f4ff'); ctx.globalAlpha = 1; }
      H.fixLights.push([cx, cy, 110, 'rgba(255,225,160,0.55)']);
    }
  }
  function drawFloor(ctx, P, stage, wallH) {
    const x0 = -8, w = RW + 16, y0 = wallH, h = RH - wallH + 8;
    if (stage === 0) {
      // 풀밭 위 짚 돗자리
      ctx.fillStyle = '#b5d58a'; ctx.fillRect(x0, y0, w, h); ctx.fillStyle = '#9cc470';
      for (let i = 0; i < w * h / 140; i++) { const x = x0 + (i * 37.3 % w), y = y0 + (i * 23.7 % h); ctx.fillRect(x, y, 1.5, 4); }
      const mx = TILE * 0.5, my = y0 + 10, mw = RW - TILE, mh = RH - y0 - 22;
      P.rrect(ctx, mx, my, mw, mh, 6, '#efdca4', L, 1.4);
      ctx.fillStyle = '#e0c887'; for (let y = my + 2; y < my + mh - 2; y += 8) for (let x = mx + 2 + ((y - my) / 8 % 2) * 8; x < mx + mw - 4; x += 16) ctx.fillRect(x, y, 8, 6);
      ctx.strokeStyle = '#d8a86a'; ctx.lineWidth = 2; ctx.strokeRect(mx + 5, my + 5, mw - 10, mh - 10);
    } else if (stage === 1) {
      // 넓고 거친 원목 + 못
      for (let y = y0, r = 0; y < y0 + h; y += 22, r++) { ctx.fillStyle = r % 2 ? '#c99a66' : '#d6a874'; ctx.fillRect(x0, y, w, 21); ctx.fillStyle = 'rgba(110,70,40,0.4)';
        for (let x = x0 + ((r * 53) % 90); x < x0 + w; x += 90) { ctx.fillRect(x, y, 2, 21); ctx.fillRect(x + 5, y + 4, 1.6, 1.6); ctx.fillRect(x + 5, y + 15, 1.6, 1.6); }
        ctx.fillStyle = 'rgba(140,95,60,0.25)'; ctx.fillRect(x0, y + 9, w, 1); }
    } else if (stage === 2) {
      // 헤링본
      ctx.fillStyle = '#e6c08e'; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = 'rgba(160,110,64,0.55)'; ctx.lineWidth = 1.2;
      for (let c = 0, x = x0; x < x0 + w; x += 16, c++) { ctx.fillStyle = c % 2 ? 'rgba(255,240,210,0.35)' : 'rgba(200,150,100,0.12)'; ctx.fillRect(x, y0, 16, h);
        for (let y = y0 - 16; y < y0 + h; y += 8) { ctx.beginPath(); if (c % 2) { ctx.moveTo(x, y); ctx.lineTo(x + 16, y + 8); } else { ctx.moveTo(x, y + 8); ctx.lineTo(x + 16, y); } ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + h); ctx.stroke(); }
    } else if (stage === 3) {
      // 쪽모이(바구니 짜임) 파켓
      ctx.fillStyle = '#d8a874'; ctx.fillRect(x0, y0, w, h); ctx.fillStyle = 'rgba(150,100,60,0.45)';
      for (let y = y0, r = 0; y < y0 + h; y += 32, r++) for (let x = x0, c = 0; x < x0 + w; x += 32, c++) {
        ctx.fillStyle = (r + c) % 2 ? '#cf9d68' : '#e0b282'; ctx.fillRect(x, y, 32, 32); ctx.fillStyle = 'rgba(140,92,54,0.45)';
        for (let k = 1; k < 4; k++) (r + c) % 2 ? ctx.fillRect(x + k * 8, y, 1, 32) : ctx.fillRect(x, y + k * 8, 32, 1);
        ctx.fillRect(x, y, 32, 1); ctx.fillRect(x, y, 1, 32); }
    } else {
      // 대리석 체크 + 금테
      for (let y = y0, r = 0; y < y0 + h; y += 32, r++) for (let x = x0, c = 0; x < x0 + w; x += 32, c++) { ctx.fillStyle = (r + c) % 2 ? '#e4d8f4' : '#fbf7f0'; ctx.fillRect(x, y, 32, 32);
        ctx.strokeStyle = 'rgba(180,160,200,0.35)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x + 4, y + 8 + (c * 7) % 14); ctx.quadraticCurveTo(x + 16, y + 20, x + 28, y + 14 + (r * 5) % 12); ctx.stroke(); }
      ctx.strokeStyle = '#e8c86a'; ctx.lineWidth = 2; ctx.strokeRect(TILE * 0.5, y0 + 10, RW - TILE, RH - y0 - 20);
    }
  }
  // ---------- 마당 꾸밈(오너 아이디어: 업그레이드마다 집 밖도 달라지게) ----------
  // 집 부지 양옆 빈 칸(배치 여백)에만 그린다. 그림만 — 길막·충돌 없음
  // 마당 등불 (집 단계 보상, v0.23.32): 작은 집부터 마당 오른쪽에 가로등 — 밤엔 불이 켜지고 가로등 곤충이 모여든다
  H.yardLamp = () => {
    if (!G.nest || (G.nest.st.stage || 0) < 2 || (G.net && G.net.guest)) return null;
    const p = G.world.map && G.world.map.plots.tent; if (!p) return null;
    return { x: p.x * TILE + 184, y: (p.y + p.h) * TILE + 2 };
  };
  H.drawYard = (c, stage, bx, foot, t) => {
    const P = G.art.paint, Lx = bx - 22, Rx = bx + 112;
    const flower = (x, y, col) => { c.fillStyle = '#6fae5a'; c.fillRect(x - 0.6, y - 7, 1.2, 7); P.blob(c, x, y - 8, 2.6, 2.6, col); P.blob(c, x, y - 8, 1, 1, '#fff6c8'); };
    const bed = (x, y, w, cols) => { P.rrect(c, x - w / 2, y - 7, w, 9, 4, '#9a6a48', L, 1.2); P.blob(c, x, y - 4, w / 2 - 3, 3, '#7a5038'); for (let k = 0; k < cols.length; k++) flower(x - w / 2 + 6 + k * ((w - 12) / Math.max(1, cols.length - 1)), y - 5, cols[k]); };
    const pot = (x, y, col) => { P.rrect(c, x - 6, y - 10, 12, 10, [1, 1, 4, 4], '#d8845a', L, 1.2); P.blob(c, x, y - 14, 7, 6, '#7fbf6a'); P.blob(c, x - 3, y - 16, 2, 2, col); P.blob(c, x + 3, y - 14, 2, 2, col); };
    const bush = (x, y, s) => { P.blob(c, x, y - 9 * s, 11 * s, 9 * s, '#6fae5a'); P.blob(c, x - 4 * s, y - 13 * s, 6 * s, 5 * s, '#8fcf72'); };
    if (stage === 0) {
      // 텐트: 모닥불 돌 + 통나무 의자
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; P.blob(c, Lx + Math.cos(a) * 9, foot - 6 + Math.sin(a) * 4, 3, 2.4, '#b9aea2'); }
      c.fillStyle = '#8a5f3c'; c.fillRect(Lx - 6, foot - 8, 12, 3);
      const f = Math.sin(t * 9); P.blob(c, Lx, foot - 11 - f, 3.5, 5 + f, '#ff8a4a'); P.blob(c, Lx, foot - 10, 2, 3, '#ffe58a');
      P.rrect(c, Rx - 7, foot - 12, 14, 11, 4, '#b07a4a', L, 1.2); P.blob(c, Rx, foot - 12, 7, 2.5, '#e2b88a');
    } else if (stage === 1) {
      // 오두막: 장작더미 + 화분
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) { const x = Lx - 8 + k * 8 + r * 4, y = foot - 5 - r * 6; P.blob(c, x, y, 4, 3.4, '#a5754c'); P.blob(c, x, y, 2, 1.6, '#e2b88a'); }
      pot(Rx, foot - 2, '#ffb8c8');
    } else if (stage === 2) {
      // 작은 집: 꽃밭 + 화분 + 낮은 울타리
      bed(Lx, foot - 1, 30, ['#ff8a8a', '#ffd86a', '#d8a8ff']);
      pot(Rx - 2, foot - 2, '#ffd86a');
      c.fillStyle = '#fffaf0'; c.strokeStyle = L; c.lineWidth = 1; for (let k = 0; k < 3; k++) { c.fillRect(Lx - 14 + k * 12, foot - 20, 3, 10); c.strokeRect(Lx - 14 + k * 12, foot - 20, 3, 10); }
    } else if (stage === 3) {
      // 큰 집: 동글 생울타리 + 꽃밭 양쪽
      bush(Lx - 6, foot - 4, 0.9); bed(Lx + 6, foot, 22, ['#ff8a8a', '#ffb8c8']);
      bush(Rx + 6, foot - 4, 0.9); bed(Rx - 6, foot, 22, ['#ffd86a', '#8ad8ff']);
    } else {
      // 꿈의 집: 작은 분수 + 장미 아치 꽃밭 + 동그란 나무
      P.blob(c, Lx, foot - 5, 14, 5, '#d8d0e0'); P.blob(c, Lx, foot - 6, 11, 3.5, '#9fd6f2');
      P.rrect(c, Lx - 2, foot - 20, 4, 14, 1, '#f3ecff', L, 1);
      for (let k = 0; k < 3; k++) { const ph = (t * 1.6 + k / 3) % 1; c.globalAlpha = 1 - ph; P.blob(c, Lx + (k - 1) * 5 * ph, foot - 20 - Math.sin(ph * 3.14) * 6 + ph * 12, 1.4, 1.4, '#cfefff'); }
      c.globalAlpha = 1;
      c.fillStyle = '#8a5f3c'; c.fillRect(Rx - 1.5, foot - 16, 3, 14); P.blob(c, Rx, foot - 24, 10, 10, '#6fae5a'); P.blob(c, Rx - 3, foot - 28, 4, 4, '#8fcf72');
      for (const [dx, dy] of [[-5, -22], [4, -27], [5, -19]]) P.blob(c, Rx + dx, foot + dy, 1.8, 1.8, '#ff8aa8');
      bed(Rx + 2, foot + 2, 26, ['#ff8aa8', '#fff6c8', '#ff8aa8']);
    }
    const lp = stage >= 2 && H.yardLamp();
    if (lp) { const sp = G.art.prop('lamp', G.world.seasonAt(Math.floor(lp.x / TILE), Math.floor(lp.y / TILE)), G.art.gradeAt(G.time.date().getHours()).a > 0.35); if (sp) c.drawImage(sp, lp.x - 32, lp.y - 4 - 76, 96, 80); }
  };
  // ---------- 칸막이 벽 ----------
  // 한 칸에 가운데 굵기 12 기둥 + 이웃 벽 쪽으로 팔. 위에서 본 윗면(cap)을 R만큼 올려 그리고, 아래로 앞면(face)
  const hasW = (x, y) => !!st.walls[x + ',' + y];
  function wallParts(x, y) {
    const l = hasW(x - 1, y), r = hasW(x + 1, y), u = hasW(x, y - 1), d = hasW(x, y + 1);
    return { l, r, u, d, hx0: l ? 0 : 10, hx1: r ? 32 : 22, vy0: u ? 0 : 10, vy1: d ? 32 : 22 };
  }
  function wallHit(px, py, rad) {
    const cx = Math.floor(px / TILE), cy = Math.floor(py / TILE);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
      if (!hasW(x, y)) continue;
      const q = wallParts(x, y), bx = x * TILE, by = y * TILE;
      if (px > bx + q.hx0 - rad && px < bx + q.hx1 + rad && py > by + 10 - 3 && py < by + 22 + 5) return true;
      if (px > bx + 10 - rad && px < bx + 22 + rad && py > by + q.vy0 - 3 && py < by + q.vy1 + 5) return true;
    }
    return false;
  }
  function wallFace(ctx, P, m, x, y, w, h, t) {
    const M = WMAT[m] || WMAT.wood;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = M.face; ctx.fillRect(x, y, w, h);
    if (m === 'wood') { ctx.fillStyle = 'rgba(90,55,30,0.4)'; for (let xx = Math.ceil(x / 8) * 8; xx < x + w; xx += 8) ctx.fillRect(xx, y, 1.2, h); ctx.fillStyle = 'rgba(255,230,190,0.25)'; ctx.fillRect(x, y, w, 4); ctx.fillStyle = '#8a5f3c'; ctx.fillRect(x, y + h - 4, w, 4); }
    else if (m === 'paper') { const d = WALLS[st.wall]; if (!d) { ctx.fillStyle = ['#ffd08a', '#e2b88a', '#ffe6ee', '#fff0d8', '#f3ecff'][G.nest ? G.nest.st.stage : 0] || M.face; ctx.fillRect(x, y, w, h); } if (d) paintPatternRaw(ctx, P, d, x - (x % 64), y - 40, w + 64, h + 40, t); ctx.fillStyle = '#e0c8a8'; ctx.fillRect(x, y + h - 6, w, 6); }
    else if (m === 'brick') { ctx.fillStyle = '#e8d8c8'; for (let yy = y + 7, r = 0; yy < y + h; yy += 7, r++) { ctx.fillRect(x, yy, w, 1.2); for (let xx = Math.floor(x / 14) * 14 + (r % 2) * 7; xx < x + w; xx += 14) ctx.fillRect(xx, yy - 7, 1.2, 7); } }
    else if (m === 'stone') for (let yy = y, r = 0; yy < y + h; yy += 10, r++) for (let xx = Math.floor(x / 12) * 12 - (r % 2) * 6; xx < x + w; xx += 12) P.rrect(ctx, xx + 1, yy + 1, 10, 8, 3, (r + xx) % 3 ? '#c4bcae' : '#b0a898', 'rgba(110,100,90,0.6)', 0.8);
    else if (m === 'shoji') { ctx.fillStyle = '#a5754c'; ctx.fillRect(x, y, w, 2.5); ctx.fillRect(x, y + h - 4, w, 4); for (let yy = y + 9; yy < y + h - 4; yy += 9) ctx.fillRect(x, yy, w, 1); for (let xx = Math.ceil(x / 8) * 8; xx < x + w; xx += 8) ctx.fillRect(xx, y, 1, h); }
    else if (m === 'glass') { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(x + w * 0.2, y + h); ctx.lineTo(x + w * 0.5, y); ctx.lineTo(x + w * 0.62, y); ctx.lineTo(x + w * 0.32, y + h); ctx.fill(); ctx.fillStyle = '#a5754c'; ctx.fillRect(x, y + h - 3, w, 3); }
    else if (m === 'low') { ctx.fillStyle = 'rgba(180,160,140,0.5)'; for (let xx = Math.ceil(x / 7) * 7; xx < x + w; xx += 7) ctx.fillRect(xx, y + 3, 1, h - 3); ctx.fillStyle = '#e8ddd0'; ctx.fillRect(x, y + 6, w, 2); }
    ctx.restore();
    ctx.strokeStyle = L; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
  }
  function drawWall(ctx, P, x, y, m, t) {
    const M = WMAT[m] || WMAT.wood, R = M.R, q = wallParts(x, y), bx = x * TILE, by = y * TILE;
    // 캐릭터가 벽 뒤에 있으면 반투명
    const pl = G.player, behind = !H.editing && pl.x > bx - 6 && pl.x < bx + 38 && pl.y < by + 22 && pl.y > by + 22 - R - 30;
    ctx.save(); if (behind) ctx.globalAlpha = 0.45;
    // 앞면: 가로 팔(+가운데). 아래로 벽이 이어지면 가운데 앞면은 아래 칸 윗면에 가려진다
    const faces = q.d ? [[q.hx0, 10], [22, q.hx1]].filter(([a, b]) => b > a) : [[q.hx0, q.hx1]];
    ctx.fillStyle = 'rgba(70,50,40,0.16)'; for (const [a, b] of faces) ctx.fillRect(bx + a, by + 22, b - a, 5); // 바닥 그림자
    for (const [a, b] of faces) wallFace(ctx, P, m, bx + a, by + 22 - R, b - a, R, t);
    // 윗면
    ctx.fillStyle = M.cap; const cy = by - R;
    ctx.fillRect(bx + q.hx0, cy + 10, q.hx1 - q.hx0, 12); ctx.fillRect(bx + 10, cy + q.vy0, 12, q.vy1 - q.vy0);
    ctx.strokeStyle = L; ctx.lineWidth = 1.2; ctx.beginPath();
    const seg = (x1, y1, x2, y2) => { ctx.moveTo(bx + x1, cy + y1); ctx.lineTo(bx + x2, cy + y2); };
    if (q.hx0 < 10) seg(q.hx0, 10, 10, 10); if (q.hx1 > 22) seg(22, 10, q.hx1, 10); if (!q.u) seg(10, 10, 22, 10);
    if (!q.l) seg(10, q.vy0, 10, q.vy1); else { if (q.vy0 < 10) seg(10, q.vy0, 10, 10); if (q.vy1 > 22) seg(10, 22, 10, q.vy1); }
    if (!q.r) seg(22, q.vy0, 22, q.vy1); else { if (q.vy0 < 10) seg(22, q.vy0, 22, 10); if (q.vy1 > 22) seg(22, 22, 22, q.vy1); }
    for (const [a, b] of faces) { if (a > 0) seg(a, 22, a, 22 + R); if (b < 32) seg(b, 22, b, 22 + R); }
    ctx.stroke();
    ctx.restore();
  }
  // 지우개는 '보이는 벽'을 맞춘다 (친구 제보: 지우기가 안 됨 — 벽은 제 칸보다 위로 솟아 그려져서,
  // 눈에 보이는 벽을 누르면 실제로는 그 위 빈 칸을 누른 셈이었다). 앞(아래)에 있는 벽부터
  function wallAtVisual(px, py) {
    const cx = Math.floor(px / TILE), cy = Math.floor(py / TILE);
    for (let y = cy + 2; y >= cy - 1; y--) for (const x of [cx, cx - 1, cx + 1]) {
      const m = st.walls[x + ',' + y]; if (!m) continue;
      const R = (WMAT[m] || WMAT.wood).R, q = wallParts(x, y), bx = x * TILE, by = y * TILE;
      if (px >= bx + Math.min(q.hx0, 10) - 2 && px <= bx + Math.max(q.hx1, 22) + 2 && py >= by + q.vy0 - R - 2 && py <= by + Math.max(q.vy1, 22) + 6) return x + ',' + y;
    }
    return null;
  }
  // 벽을 칠할 수 있는 칸: 방 안, 문 앞 아님, 가구(러그 제외) 없음
  function wallOk(x, y) {
    if (x < 0 || y < ROOM.wall || x >= ROOM.w || y >= ROOM.h) return false;
    if (x === ROOM.door && y === ROOM.h - 1) return false;
    for (const o of st.items) { if (form(o.f).layer === 'rug') continue; const b = fp(o); if (x >= o.x && x < o.x + b.w && y >= o.y && y < o.y + b.h) return false; }
    return true;
  }
  function drawItem(ctx, o, t) {
    const b = fp(o);
    ctx.save();
    ctx.translate(o.x * TILE, o.y * TILE);
    const sel = H.editing && ed.sel === o;
    if (o.wob > 0) { o.wob -= G.loop.dt; ctx.translate(b.w * 16, b.h * TILE); ctx.scale(1 + Math.sin(o.wob * 30) * 0.04 * o.wob * 3, 1 - Math.sin(o.wob * 30) * 0.04 * o.wob * 3); ctx.translate(-b.w * 16, -b.h * TILE); }
    if (sel) {
      const ok = H.canPlace(o, o.x, o.y, o);
      ctx.fillStyle = ok ? 'rgba(127,211,184,0.35)' : 'rgba(255,107,107,0.35)'; ctx.fillRect(0, 0, b.w * TILE, b.h * TILE);
      ctx.translate(0, -4 - Math.abs(Math.sin(t * 5)) * 2);
    }
    const fm = form(o.f);
    if (!turns(fm) && (o.r & 1)) { ctx.translate(b.w * TILE, 0); ctx.scale(-1, 1); } // 좌우 뒤집기
    drawFurn(ctx, o, b.w, b.h);
    if (!turns(fm) && (o.r & 1)) { ctx.translate(b.w * TILE, 0); ctx.scale(-1, 1); }
    if (sel) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.lineDashOffset = -t * 12; ctx.strokeRect(1, 1, b.w * TILE - 2, b.h * TILE - 2); ctx.setLineDash([]); }
    ctx.restore();
  }

  // ---------- 꾸미기 ----------
  function snap() { return st.items.map((o) => Object.assign({}, o)); }
  function pushUndo() { ed.undo.push({ items: snap(), walls: Object.assign({}, st.walls), sel: ed.sel ? st.items.indexOf(ed.sel) : -1 }); if (ed.undo.length > 30) ed.undo.shift(); }
  function changed() { G.save.mark('house'); G.emit('house:change', { room: 'tent', count: st.items.length }); }

  function startEdit() {
    if (H.editing) return;
    H.editing = true; ed.sel = null; ed.undo = []; ed.drag = null;
    G.input.lock('edit'); G.ui.hud(false);
    G.audio.sfx('open');
    buildToolbar();
    addEventListener('keydown', onKey);
  }
  function endEdit() {
    if (ed.wall) setWall(null);
    H.editing = false; ed.sel = null; ed.drag = null;
    if (wallHit(G.player.x, G.player.y, G.player.r || 9)) { G.player.x = (ROOM.door + 0.5) * TILE; G.player.y = RH - 6; }
    G.input.unlock('edit'); G.ui.hud(true);
    if (toolbar) { toolbar.remove(); toolbar = null; }
    removeEventListener('keydown', onKey);
    G.audio.sfx('close'); G.save.now('house');
    const r = H.rate();
    if (r.petals !== st.rated) { st.rated = r.petals; G.emit('house:rated', { grade: r.petals }); }
    G.ui.toast(`아늑지수 ${'🌸'.repeat(r.petals)}${r.hints[0] ? ' — ' + r.hints[0] : ''}`, { icon: '🏡', ms: 3600 });
    if (st.items.some((o) => o.f === 'rug')) { G.game.kongalSay('새근~'); }
  }
  // 벽지·바닥 고르기 (무료, 언제든)
  function openWallpaper() {
    G.ui.modal('벽지·바닥·창문 꾸미기', (body) => {
      const render = () => {
        body.innerHTML = '';
        for (const [key, list, title] of [['wall', WALLS, '🧱 벽지'], ['floor', FLOORS, '🌿 바닥']]) {
          const h = document.createElement('div'); h.className = 'pane-head'; h.innerHTML = `<span>${title}</span>`; body.append(h);
          const row = document.createElement('div'); row.className = 'chips';
          list.forEach((d, i) => {
            const c = document.createElement('button'); c.className = 'chip' + ((st[key] || 0) === i ? ' on' : '');
            c.innerHTML = d ? `<i class="swatch" style="background:linear-gradient(135deg, ${d.c1} 50%, ${d.c2} 50%)"></i>${d.name}` : '집 기본';
            c.onclick = () => { st[key] = i; G.audio.sfx('pop'); changed(); render(); };
            row.append(c);
          });
          body.append(row);
        }
        for (const [key, list, title] of [['win', WINS, '🪟 창문'], ['cur', CURS, '🎀 커튼']]) {
          const h = document.createElement('div'); h.className = 'pane-head'; h.innerHTML = `<span>${title}</span>`; body.append(h);
          const row = document.createElement('div'); row.className = 'chips';
          list.forEach((d, i) => {
            const nm = typeof d === 'string' ? d : d[0];
            const c = document.createElement('button'); c.className = 'chip' + ((st[key] || 0) === i ? ' on' : '');
            c.innerHTML = (key === 'cur' && d[1] ? `<i class="swatch" style="background:${d[1]}"></i>` : '') + nm;
            c.onclick = () => { st[key] = i; G.audio.sfx('pop'); changed(); render(); };
            row.append(c);
          });
          body.append(row);
        }
        const n = document.createElement('div'); n.className = 'muted small'; n.textContent = '언제든 무료로 바꿀 수 있어요. 창을 닫으면 방에서 바로 보여요.'; body.append(n);
      };
      render();
    });
  }
  let wallBtn = null;
  function setWall(m) {
    ed.wall = m; ed.sel = null; ed.stroke = false;
    if (wallBtn) { wallBtn.classList.toggle('on', !!m); wallBtn.querySelector('small').textContent = m ? '벽 그리기 끝' : '벽 그리기'; }
    if (m) G.ui.toast(m === 'erase' ? '지울 벽을 누르거나 끌어요 · 🧱 다시 누르면 끝' : '바닥을 누른 채 끌면 벽이 생겨요 · 🧱 다시 누르면 끝', { icon: m === 'erase' ? '🧽' : '🧱', ms: 2600 });
  }
  function openWallPicker() {
    G.ui.modal('🧱 벽 그리기', (body, close) => {
      const render = () => {
        body.innerHTML = '';
        const row = document.createElement('div'); row.className = 'chips';
        const er = document.createElement('button'); er.className = 'chip'; er.innerHTML = '🧽 지우개'; er.onclick = () => { close(); setWall('erase'); }; row.append(er);
        for (const [id, M] of Object.entries(WMAT)) {
          const own = st.wmat.includes(id);
          const c = document.createElement('button'); c.className = 'chip';
          c.innerHTML = `<i class="swatch" style="background:linear-gradient(180deg, ${M.cap} 35%, ${M.face} 35%)"></i>${M.name}${own ? '' : ` · ${M.price.toLocaleString()}몽`}`;
          c.onclick = () => {
            if (!own) {
              if (!G.wallet.spend(M.price, 'buy')) { G.ui.toast('몽이 조금 모자라요.', { icon: '💧' }); G.audio.sfx('error'); return; }
              st.wmat.push(id); G.audio.sfx('coin'); G.save.mark('house'); G.ui.toast(`${M.name}을(를) 샀어요! 이제 마음껏 그릴 수 있어요.`, { icon: '🧱' });
            }
            close(); setWall(id);
          };
          row.append(c);
        }
        body.append(row);
        if (Object.keys(st.walls).length) {
          const all = document.createElement('button'); all.className = 'btn small'; all.textContent = '🗑️ 벽 전부 지우기';
          all.onclick = async () => { if (!(await G.ui.confirm('방에 그린 벽을 전부 지울까요? (되돌리기로 다시 살릴 수 있어요)'))) return; pushUndo(); st.walls = {}; changed(); G.audio.sfx('close'); close(); G.ui.toast('벽을 전부 지웠어요.', { icon: '🧽' }); };
          body.append(all);
        }
        const n = document.createElement('div'); n.className = 'muted small'; n.textContent = '재료를 고르고 바닥을 누른 채 끌면 지나간 칸에 벽이 서요. 모서리는 저절로 이어져요. 지우개로는 보이는 벽을 누르거나 문질러요. 나무 판벽은 무료, 다른 재료는 한 번 사면 무제한이에요. 문 앞 한 칸과 가구 자리는 비워 둬요.'; body.append(n);
      };
      render();
    });
  }
  function buildToolbar() {
    const $ = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
    toolbar = $('div', 'edit-bar');
    const tip = $('div', 'edit-tip', G.input.isTouch() ? '가구를 눌러 고르고, 끌거나 빈 칸을 눌러 옮겨요' : '가구를 클릭해 고르고 끌어서 옮겨요 · 방향키 이동 · R 돌리기 · Del 넣기 · Z 되돌리기 · 🧱 벽 그리기');
    const row = $('div', 'edit-row');
    const b = (ico, label, fn, cls) => { const x = $('button', 'edit-btn' + (cls ? ' ' + cls : ''), `<span>${ico}</span><small>${label}</small>`); x.onclick = (e) => { e.stopPropagation(); G.audio.sfx('tap'); fn(); }; row.append(x); return x; };
    b('📦', '꺼내기', openPicker);
    b('↻', '돌리기', rotateSel); // 침대·의자는 방향, 나머지는 좌우 뒤집기
    b('🎒', '넣기', storeSel);
    wallBtn = b('🧱', '벽 그리기', () => (ed.wall ? setWall(null) : openWallPicker()));
    b('🎨', '벽지·창문', openWallpaper);
    b('↶', '되돌리기', undo);
    b('✔', '다 했어요', endEdit, 'done');
    toolbar.append(tip, row);
    G.ui.root.append(toolbar);
  }
  function onKey(e) {
    if (!H.editing || G.ui.open) return;
    const k = e.code;
    const mv = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[k];
    if (mv && ed.sel) { e.preventDefault(); nudge(mv[0], mv[1]); }
    else if (k === 'Delete' || k === 'KeyX') storeSel();
    else if (k === 'KeyZ' && !e.repeat) undo();
    else if (k === 'KeyF') openPicker();
  }
  function editInput(ev) {
    if (ev.type === 'tool') { rotateSel(); return true; }          // Q·R
    if (ev.type === 'back') { if (ed.wall) setWall(null); else if (ed.sel) { ed.sel = null; } else endEdit(); return true; }
    if (ev.type === 'menu') { G.input.menuTo = null; openPicker(); return true; }
    if (ev.type === 'act') { if (ed.wall) setWall(null); else if (!ed.sel) endEdit(); else ed.sel = null; return true; }
    return true;
  }
  function itemAt(x, y) {
    // 위에 그려진 것부터: 가구 층 → 러그 층
    const cand = st.items.filter((o) => { if (form(o.f).fixed) return false; const b = fp(o); const f = form(o.f); const top = f.layer === 'rug' ? 0 : 14; return x >= o.x * TILE && x < (o.x + b.w) * TILE && y >= o.y * TILE - top && y < (o.y + b.h) * TILE; });
    cand.sort((a, b) => (form(a.f).layer === 'rug') - (form(b.f).layer === 'rug') || (b.y - a.y));
    return cand[0] || null;
  }
  function editPointer(kind, e) {
    const p = toRoom(e.clientX, e.clientY);
    if (ed.wall) { // 벽 그리기: 누른 채 끌면 지나간 칸마다
      if (kind === 'up') { if (ed.stroke) { changed(); } ed.stroke = false; return; }
      if (kind === 'move' && !ed.stroke) return;
      const x = Math.floor(p.x / TILE), y = Math.floor(p.y / TILE), k = x + ',' + y;
      if (kind === 'down') { pushUndo(); ed.stroke = true; }
      if (ed.wall === 'erase') { const hk = wallAtVisual(p.x, p.y); if (hk) { delete st.walls[hk]; G.audio.sfx('step', { surf: 'wood', vol: 1.5 }); } }
      else if (st.walls[k] !== ed.wall && wallOk(x, y)) { st.walls[k] = ed.wall; G.audio.sfx('step', { surf: 'wood', vol: 1.5 }); }
      return;
    }
    if (kind === 'down') {
      const o = itemAt(p.x, p.y);
      if (o) {
        if (ed.sel !== o) G.audio.sfx('pop');
        ed.sel = o; o.wob = 0.25;
        ed.drag = { dx: p.x - o.x * TILE, dy: p.y - o.y * TILE, start: [o.x, o.y], pushed: false };
      } else if (ed.sel) {
        // 빈 칸을 누르면 그쪽으로 옮긴다(폰에서 끌기 어려울 때)
        const b = fp(ed.sel);
        const tx = Math.floor(p.x / TILE - b.w / 2 + 0.5), ty = Math.floor(p.y / TILE - b.h / 2 + 0.5);
        tryMove(ed.sel, tx, ty, true);
      }
    } else if (kind === 'move' && ed.drag && ed.sel) {
      const tx = Math.round((p.x - ed.drag.dx) / TILE), ty = Math.round((p.y - ed.drag.dy) / TILE);
      if (tx !== ed.sel.x || ty !== ed.sel.y) {
        if (H.canPlace(ed.sel, tx, ty, ed.sel)) {
          if (!ed.drag.pushed) { pushUndo(); ed.drag.pushed = true; }
          ed.sel.x = tx; ed.sel.y = ty; G.audio.sfx('step', { surf: 'wood', vol: 1.5 });
        }
      }
    } else if (kind === 'up') {
      if (ed.drag && ed.drag.pushed) { ed.sel.wob = 0.3; G.audio.sfx('drop'); changed(); }
      ed.drag = null;
    }
  }
  function tryMove(o, tx, ty, snd) {
    if (!H.canPlace(o, tx, ty, o)) { if (snd) G.audio.sfx('error'); return false; }
    pushUndo(); o.x = tx; o.y = ty; o.wob = 0.3; if (snd) G.audio.sfx('drop'); changed(); return true;
  }
  function nudge(dx, dy) { tryMove(ed.sel, ed.sel.x + dx, ed.sel.y + dy, true); }
  function rotateSel() {
    const o = ed.sel; if (!o) { G.ui.toast('먼저 가구를 골라요.', { icon: '👆', ms: 1400 }); return; }
    const f = form(o.f);
    // 앞모습 그림뿐인 가구는 좌우 뒤집기(친구 제보: 돌리기가 안 된다 — 침대·의자 말고는 흔들리기만 했다)
    if (!turns(f)) { pushUndo(); o.r = o.r & 1 ? 0 : 1; o.wob = 0.35; G.audio.sfx('pop'); changed(); return; }
    pushUndo();
    const old = o.r; o.r = ((o.r || 0) + 1) % 4;
    if (!H.canPlace(o, o.x, o.y, o)) {
      const sp = H.findSpot(o); if (sp) { o.x = sp[0]; o.y = sp[1]; } else { o.r = old; ed.undo.pop(); G.audio.sfx('error'); return; }
    }
    o.wob = 0.35; G.audio.sfx('pop'); changed();
  }
  function storeSel() {
    const o = ed.sel; if (!o) { G.ui.toast('먼저 가구를 골라요.', { icon: '👆', ms: 1400 }); return; }
    if (!G.inv.canFit('furn:' + o.f, { c: o.c })) { G.ui.toast('가방이 꽉 찼어요.', { icon: '🎒' }); G.audio.sfx('error'); return; }
    pushUndo();
    st.items.splice(st.items.indexOf(o), 1); ed.sel = null;
    G.inv.add('furn:' + o.f, 1, { c: o.c });
    G.audio.sfx('pickup'); changed();
  }
  function undo() {
    const u0 = ed.undo.pop(); if (!u0) { G.audio.sfx('bump'); return; }
    // 가방과 방 사이 이동도 되돌린다: 차이를 가방에 반영
    const before = count(st.items), after = count(u0.items);
    for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const d = (after[k] || 0) - (before[k] || 0); const [f, c] = k.split('|');
      if (d > 0) for (let i = 0; i < d; i++) removeFurnFromBag(f, +c);
      if (d < 0) for (let i = 0; i < -d; i++) G.inv.add('furn:' + f, 1, { c: +c });
    }
    st.items = u0.items; if (u0.walls) st.walls = u0.walls; ed.sel = u0.sel >= 0 ? st.items[u0.sel] : null;
    G.audio.sfx('close'); changed();
  }
  function count(items) { const m = {}; for (const o of items) { const k = o.f + '|' + (o.c || 0); m[k] = (m[k] || 0) + 1; } return m; }
  function removeFurnFromBag(f, c) { const i = G.inv.slots.findIndex((s) => s.id === 'furn:' + f && ((s.x && s.x.c) || 0) === c); if (i >= 0) G.inv.removeAt(i, 1); }
  function openPicker() {
    const list = G.inv.slots.map((s, i) => ({ s, i })).filter((e) => e.s.id.startsWith('furn:'));
    G.ui.modal('가방 속 가구', (body, close) => {
      if (!list.length) { body.innerHTML = '<div class="slot-info">가방에 가구가 없어요. 땅굴상점 가판대에서 매일 다른 가구를 팔아요!</div>'; return; }
      const grid = document.createElement('div'); grid.className = 'grid';
      for (const { s, i } of list) {
        const c = document.createElement('button'); c.className = 'slot';
        c.innerHTML = `<img src="${G.art.iconURL(s.id + '#' + ((s.x && s.x.c) || 0), 64)}" alt="">`;
        c.title = G.items.name(s.id);
        c.onclick = () => {
          const f = s.id.slice(5), col = (s.x && s.x.c) || 0;
          const it = { f, x: 0, y: 0, r: 0, c: col };
          const sp = H.findSpot(it);
          if (!sp) { G.ui.toast('놓을 자리가 없어요. 다른 가구를 넣어 볼까요?', { icon: '📦' }); G.audio.sfx('error'); return; }
          pushUndo();
          it.x = sp[0]; it.y = sp[1]; it.wob = 0.4;
          G.inv.removeAt(i, 1); st.items.push(it); ed.sel = it;
          G.audio.sfx('pop'); changed(); close();
        };
        grid.append(c);
      }
      body.append(grid);
    });
  }

  G.on('house:stage', () => { syncRoom(); if (H.inside) layout(); });
  G.modules.add('house');
})(globalThis.G);
