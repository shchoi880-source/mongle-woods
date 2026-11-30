// 집 옆 바깥 작업대·화덕 (오너: 요리·작업이 집 안에만 있는 게 별로 → 집 옆에 만들자)
// 지도는 불러올 때마다 다시 만들어지므로 저장하지 않고, 매번 집 옆 빈 풀밭에 놓는다
(function (G) {
  'use strict';
  const NATURAL = new Set(['tree', 'pine', 'fruit', 'flower', 'rock']);
  const WS = G.workshop = { spot: null };
  function free(x, y) {
    const W = G.world, t = W.tile(x, y), o = W.objAtTile(x, y);
    if (t !== G.TERR.GRASS) return false; // 길은 막지 않는다
    for (const q of Object.values(G.world.map.plots)) if (q.door && q.door !== G.world.map.plots.tent.door && Math.abs(q.door.x - x) <= 2 && y >= q.door.y - 1 && y <= q.door.y + 2) return false; // 다른 집 문 앞
    if (o && !NATURAL.has(o.kind)) return false;
    if (W.fenced(x, y) || (G.yard && G.yard.at(x, y))) return false;
    return true;
  }
  WS.ensure = () => {
    const W = G.world, m = W.map; if (!m || (G.net && G.net.guest)) return;
    m.objs = m.objs.filter((o) => o.kind !== 'workbench_out' && o.kind !== 'stove_out');
    W.index();
    const t = m.plots.tent, door = t.door;
    // 집 왼쪽 옆(문 줄) → 오른쪽 옆 → 조금 떨어진 곳 순서로, 3칸(작업대 2 + 화덕 1)과 앞 1칸이 비어 있는 자리
    const wantX = t.x - 4, wantY = t.y + t.h - 1;
    let best = null, bd = 1e9;
    for (let y = door.y - 4; y <= door.y + 1; y++) for (let x = t.x - 10; x <= t.x + t.w + 7; x++) {
      if (Math.abs(x + 1.5 - door.x) < 3 && y >= door.y - 1) continue; // 문 앞은 비워 둔다
      let ok = true;
      for (let k = 0; k < 3 && ok; k++) ok = free(x + k, y) && free(x + k, y + 1);
      if (!ok) continue;
      const d = (x - wantX) ** 2 + (y - wantY) ** 2 * 2;
      if (d < bd) { bd = d; best = [x, y]; }
    }
    if (!best) { WS.spot = null; return; }
    const [x, y] = best;
    W.clearNatural(x, y, 3, 2);
    m.objs.push({ kind: 'workbench_out', tx: x, ty: y, w: 2, h: 1, solid: true }, { kind: 'stove_out', tx: x + 2, ty: y, w: 1, h: 1, solid: true });
    W.index(); WS.spot = { x, y };
  };
  WS.draw = (c, o, bx, foot) => {
    c.save();
    if (o.kind === 'workbench_out') { c.translate(bx - 4, foot - 62); c.scale(2.25, 2.25); G.art.drawIcon(c, 'furn:workbench#0'); }
    else { c.translate(bx - 10, foot - 50); c.scale(1.6, 1.6); G.art.drawIcon(c, 'furn:stove#0'); }
    c.restore();
  };
  G.modules.add('workshop');
})(globalThis.G);
