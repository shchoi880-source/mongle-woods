// 14차 회의: 마을 이야기 — 네 마을마다 5단계 (들러 보기 · 이웃과 인사 · 도감 · 부탁 · 별미)
// 길은 처음부터 다 열려 있고, 이야기만 차례로 열린다(봄 → 여름 → 가을 → 겨울). 보상은 손에 남는 것(가구·씨앗·요리법·명예 주민·단골 할인)
// 저장 기본값에 「처리됨」 표시를 두지 않는다 (불러올 때 기본값이 예전 저장을 덮어 옮기기를 건너뛴 버그가 있었다)
(function (G) {
  'use strict';
  const TILE = G.C.TILE;
  const ORDER = ['spring', 'summer', 'autumn', 'winter'];
  const NAME = { spring: '봄 마을', summer: '여름 바닷가', autumn: '가을 숲', winter: '겨울 산' };
  const SHORT = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
  const ICON = { spring: '🌸', summer: '☀️', autumn: '🍁', winter: '❄️' };
  const STALL = { spring: 'shop', summer: 'stall_summer', autumn: 'stall_autumn', winter: 'stall_winter' };
  const OPEN_DAY = { summer: 3, autumn: 5, winter: 7 };
  const GIFT = { spring: 'flower_can', summer: 'melon_cushion', autumn: 'apple_basket', winter: 'yarn_basket' };
  const KEEPSAKE = { spring: 'garden_swing', summer: 'hammock', autumn: 'rocking_chair', winter: 'star_tree' };
  const DEX_NEED = 8, REQ_NEED = 2, COOK_NEED = 1;

  const st = { n: {}, visited: {}, got: {}, opened: {}, honor: {} };
  const RQ = G.rq = { st, ORDER, NAME, SHORT, ICON };

  // 이웃이 사는 마을 = 그 집 문 자리의 계절 (지도마다 한 번 계산)
  let homeCache = null, homeMap = null;
  RQ.homeOf = (id) => {
    const m = G.world.map; if (!m) return null;
    if (homeMap !== m) { homeMap = m; homeCache = {}; for (const [vid, v] of Object.entries(G.npc.VILLAGERS)) { const p = m.plots[v.plot]; homeCache[vid] = p && p.door ? G.world.seasonAt(p.door.x, p.door.y) : null; } }
    return homeCache[id] || null;
  };
  RQ.villagers = (q) => Object.keys(G.npc.VILLAGERS).filter((id) => RQ.homeOf(id) === q && G.npc.isResident(id));
  // 마을 대표 자리 (안내용): 가판대 문 앞, 봄은 광장
  RQ.anchor = (q) => {
    const m = G.world.map; if (!m) return null;
    if (q === 'spring') return { x: m.plaza.x * TILE + 16, y: (m.plaza.y + 2) * TILE + 16 };
    const p = m.plots[STALL[q]]; return p && p.door ? { x: (p.door.x + 0.5) * TILE, y: (p.door.y + 1.5) * TILE } : null;
  };
  const cnt = (k) => st.n[k] | 0;
  const dexCount = (q) => {
    let n = 0;
    for (const [tb, kind] of [['bugs', 'bug'], ['fish', 'fish']]) for (const r of G.data.all(tb)) if (!r.cloud && !r.high && G.eco.regionsOf(r).includes(q) && G.collect.has(kind, r.ix)) n++;
    return n;
  };
  // 단계: [{id, text, cur, need, ok}]
  RQ.steps = (q) => {
    const vs = RQ.villagers(q), met = vs.filter((id) => G.npc.st[id] && G.npc.st[id].met).length;
    return [
      { id: 'visit', text: `${NAME[q]} 들러 보기`, cur: st.visited[q] ? 1 : 0, need: 1 },
      { id: 'greet', text: vs.length >= 5 ? '이웃 다섯과 인사하기' : '이웃들과 인사하기', cur: met, need: Math.max(1, vs.length) },
      { id: 'dex', text: `${SHORT[q]} 도감 채우기`, cur: dexCount(q), need: DEX_NEED },
      { id: 'req', text: `${SHORT[q]} 이웃 부탁 들어주기`, cur: cnt('req:' + q), need: REQ_NEED },
      { id: 'cook', text: `${SHORT[q]} 별미 만들기`, cur: cnt('cook:' + q), need: COOK_NEED },
    ].map((s) => Object.assign(s, { ok: s.cur >= s.need }));
  };
  RQ.done = (q) => RQ.steps(q).filter((s) => s.ok).length;
  RQ.current = (q) => RQ.steps(q).find((s) => !s.ok) || null;
  RQ.isOpen = (q) => {
    if (q === 'spring' || st.opened[q]) return true;
    const prev = ORDER[ORDER.indexOf(q) - 1], days = (G.time && G.time.st.playDays) || 0;
    return days >= OPEN_DAY[q] || RQ.done(prev) >= 3;
  };
  RQ.honorCount = () => ORDER.filter((q) => st.honor[q]).length;
  RQ.discount = (q) => (st.honor[q] ? 0.9 : 1);
  RQ.openTowns = () => ORDER.filter((q) => RQ.isOpen(q));
  // 지금 할 만한 마을: 내가 서 있는 마을(열렸고 덜 했으면) → 순서대로 첫 번째
  RQ.focus = () => {
    const here = G.world.map ? G.world.seasonHere() : 'spring';
    if (RQ.isOpen(here) && !st.honor[here] && RQ.current(here)) return here;
    return ORDER.find((q) => RQ.isOpen(q) && !st.honor[q] && RQ.current(q)) || null;
  };

  // ---------- 보상 ----------
  const giveItem = (id, n, x) => { if (G.inv.canFit(id, x)) G.inv.add(id, n, x); else { G.storage.slots.push({ id, n, x: x || null }); } };
  function reward(q, stepId, out) {
    const f = (id) => G.items.name('furn:' + id, { c: 0 });
    if (stepId === 'greet') { giveItem('furn:' + GIFT[q], 1, { c: 0 }); out.push(`🛋️ ${f(GIFT[q])}`); }
    if (stepId === 'dex') {
      const crops = G.data.all('crops').filter((c) => c.season === q).slice(0, 3);
      for (const c of crops) giveItem('seed:' + c.id, 3); out.push(`🌱 ${SHORT[q]} 씨앗 ${crops.length}종`);
    }
    if (stepId === 'req') {
      const rid = (G.craft.RECIPE_REGION[q] || []).find((id) => !G.craft.knows(id));
      if (rid) { G.craft.learn(rid); out.push(`📖 ${G.items.name('dish:' + rid)} 요리법`); } else { G.wallet.add(1500, 'quest'); out.push('🪙 1,500몽'); }
    }
  }
  function finish(q) {
    st.honor[q] = 1;
    giveItem('furn:' + KEEPSAKE[q], 1, { c: 0 });
    for (const id of RQ.villagers(q)) G.npc.addFs(id, 3, 'town');
    G.save.mark('rquest'); G.emit('rq:honor', { q });
    const say = RQ.villagers(q)[0];
    const lines = [{ who: say || 'sys', text: `${NAME[q]} 이야기를 모두 들어 줬구나! 이제 너도 ${NAME[q]} 사람이야. 🎖️` },
      { who: 'sys', text: `🎖️ ${NAME[q]} 명예 주민이 됐어요! 기념 가구 「${G.items.name('furn:' + KEEPSAKE[q], { c: 0 })}」를 받았고, ${q === 'spring' ? '땅굴상점 씨앗·요리법' : NAME[q] + ' 가판대 물건'}이 10% 싸져요.` }];
    const go = () => { if (G.game && G.game.celebrate) G.game.celebrate(G.player.x, G.player.y - 40, true); G.audio.sfx('rare'); G.ui.say(lines); };
    if (G.ui.dialogOpen && G.ui.dialogOpen()) setTimeout(go, 2500); else go();
  }
  // 새로 끝난 단계를 찾아 보상 (불러온 직후엔 이미 한 것을 한 번에 모아 알림)
  let first = true;
  RQ.check = () => {
    if (!G.game || !G.game.started || !G.world.map || (G.net && G.net.guest)) return;
    const notes = [];
    for (const q of ORDER) {
      if (!RQ.isOpen(q)) continue;
      if (!st.opened[q]) {
        st.opened[q] = 1; G.save.mark('rquest');
        if (q !== 'spring' && !first) { const v = RQ.villagers(q)[0]; G.ui.say([{ who: v || 'sys', text: `${ICON[q]} 안녕! 여기 ${NAME[q]}에도 놀러 와. 이웃들이 기다리고 있어!` }, { who: 'sys', text: `📜 ${NAME[q]} 이야기가 열렸어요. 잎첩 ✅ 할 일에서 볼 수 있어요.` }]); }
      }
      const got = st.got[q] || (st.got[q] = {});
      const steps = RQ.steps(q);
      for (const s of steps) {
        if (!s.ok || got[s.id]) continue;
        got[s.id] = 1; G.save.mark('rquest');
        const out = []; reward(q, s.id, out);
        if (s.id !== 'cook' || !steps.every((x) => x.ok)) notes.push({ q, s, out });
      }
      if (!st.honor[q] && steps.every((x) => x.ok)) finish(q);
    }
    if (!notes.length) { first = false; return; }
    if (first || notes.length > 2) {
      const gifts = notes.flatMap((n) => n.out);
      if (first && !gifts.length) { first = false; return; } // 새로 시작한 마을의 「들러 보기」 같은 건 조용히
      G.ui.toast(`📜 마을 이야기 ${notes.length}단계를 이미 해 두었어요!${gifts.length ? ' 선물: ' + gifts.join(', ') : ''}`, { icon: '🎁', ms: 5200 });
    } else for (const n of notes) {
      G.ui.toast(`${ICON[n.q]} ${NAME[n.q]} ${RQ.done(n.q)}/5 · ${n.s.text} 완료!${n.out.length ? ' ' + n.out.join(', ') : ''}`, { icon: ICON[n.q], ms: 3400 });
      G.audio.sfx('stamp'); if (G.game.celebrate) G.game.celebrate(G.player.x, G.player.y - 40, false);
    }
    first = false;
    if (G.map && G.map.dirty) G.map.dirty();
  };

  // ---------- 기록 ----------
  G.on('region:change', (p) => { const q = p.season; if (q && !st.visited[q]) { st.visited[q] = 1; G.save.mark('rquest'); } setTimeout(RQ.check, 300); });
  G.on('request:done', (p) => { const q = G.npc.isResident(p.who) ? RQ.homeOf(p.who) : null; if (q) { st.n['req:' + q] = cnt('req:' + q) + 1; G.save.mark('rquest'); } setTimeout(RQ.check, 600); });
  G.on('craft:make', (p) => { if (p.rid && p.rid.startsWith('cook_')) { const q = G.craft.regionOfDish(p.rid.slice(5)); st.n['cook:' + q] = cnt('cook:' + q) + 1; G.save.mark('rquest'); } setTimeout(RQ.check, 600); });
  G.on('npc:talk', () => setTimeout(RQ.check, 1500));
  G.on('dex:new', () => setTimeout(RQ.check, 1200));
  setInterval(() => { try { RQ.check(); } catch (e) { G.log && G.log.err && G.log.err('rq', e); } }, 4000);

  G.save.section('rquest', {
    v: 1, def: () => ({ n: {}, visited: {}, got: {}, opened: {}, honor: {} }),
    get: () => ({ n: st.n, visited: st.visited, got: st.got, opened: st.opened, honor: st.honor }),
    set: (d) => {
      const obj = (o) => (o && typeof o === 'object' ? o : {});
      st.n = {}; for (const [k, v] of Object.entries(obj(d.n))) st.n[k] = v | 0;
      st.visited = obj(d.visited); st.got = obj(d.got); st.opened = obj(d.opened); st.honor = obj(d.honor); first = true;
    },
  });
  G.modules.add('regionq');
})(globalThis.G);
