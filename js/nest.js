// 둥지 약정(집 단계·대출) + 재료 채집(도끼·바위) + 제작(작업대 레시피) — r2-제작범위 §5-2
(function (G) {
  'use strict';
  const u = G.u;

  // ---------- 재료·도구 ----------
  G.data.add('items', [
    { id: 'wood', name: '목재', cat: 'mat', val: 60, stack: 30 },
    { id: 'stone', name: '돌', cat: 'mat', val: 40, stack: 30 },
    { id: 'clay', name: '점토', cat: 'mat', val: 100, stack: 30 },
    { id: 'iron', name: '철광석', cat: 'mat', val: 300, stack: 30 },
  ]);
  G.TOOLS.axe = { name: '도끼', icon: '🪓', price: 500 };

  // ---------- 둥지 단계 ----------
  // 베타 조정(오너 확인 대기): 작은 집 '기증 30' → '기증 15' (현재 콘텐츠 수량 기준). 오두막은 원안(주민 4명)
  const STAGES = [
    { id: 'tent', name: '텐트', cost: 5000, room: { w: 9, h: 7 } },
    { id: 'cabin', name: '오두막', cost: 28000, room: { w: 11, h: 8 }, days: 5, active: 3, cond: () => Object.keys(G.npc.VILLAGERS).filter((id) => G.npc.isResident(id)).length >= 4, prog: () => [Object.keys(G.npc.VILLAGERS).filter((id) => G.npc.isResident(id)).length, 4, '명'], condText: '주민 4명 입주', progText: '입주한 주민' },
    { id: 'house', name: '작은 집', cost: 98000, room: { w: 13, h: 9 }, days: 14, active: 9, cond: () => G.museum.total() >= 15, prog: () => [G.museum.total(), 15, '점'], condText: '박물관 기증 15점', progText: '박물관 기증' },
    // 2차 확장(2026-11): 돈 쓸 곳 + 긴 목표
    { id: 'bighouse', name: '큰 집', cost: 240000, room: { w: 15, h: 10 }, days: 20, active: 14, cond: () => G.museum.total() >= 40, prog: () => [G.museum.total(), 40, '점'], condText: '박물관 기증 40점', progText: '박물관 기증' },
    { id: 'dreamhouse', name: '꿈의 집', cost: 520000, room: { w: 17, h: 11 }, days: 30, active: 20, cond: () => G.museum.total() >= 70, prog: () => [G.museum.total(), 70, '점'], condText: '박물관 기증 70점', progText: '박물관 기증' },
  ];
  const st = { stage: 0, debt: 5000, paidTotal: 0, building: -1, badges: 0 };

  const NS = G.nest = {
    STAGES, st,
    cur: () => STAGES[st.stage],
    next: () => STAGES[st.stage + 1] || null,
    room: () => STAGES[st.stage].room,
    // 다음 단계 조건 확인
    check() {
      const nx = NS.next(); if (!nx) return { ok: false, why: '지금은 여기가 가장 큰 집이에요.' };
      if (st.debt > 0) return { ok: false, why: `먼저 ${NS.cur().name} 약정 ${G.fmt.money(st.debt)}을 다 갚아야 한단다.` };
      if (st.building >= 0) return { ok: false, why: `공사가 이미 시작됐단다. 다음 아침(약 ${G.time.minsToMorning()}분 뒤)을 기다리렴.` };
      const created = (G.save.sections.get('meta').get() || {}).created || 0;
      const days = G.time.day() - created, active = G.time.st.playDays;
      const miss = [];
      if (days < nx.days) miss.push(`이사 후 ${nx.days}일(지금 ${days}일)`);
      if (active < nx.active) miss.push(`마을에 온 날 ${nx.active}일(지금 ${active}일)`);
      if (nx.cond && !nx.cond()) { const [c, n, u] = nx.prog(); miss.push(`${nx.progText} ${n}${u}(지금 ${c}${u} · ${n - c}${u} 더)`); }
      return miss.length ? { ok: false, why: '아직 조금 이르구나. ' + miss.join(', ') + '이 필요하단다.' } : { ok: true };
    },
    pay(n) {
      n = Math.min(n, st.debt, G.wallet.get()); if (n <= 0) return 0;
      G.wallet.spend(n, 'loan'); st.debt -= n; st.paidTotal += n;
      G.save.mark('loan');
      if (st.debt === 0) { st.badges++; G.emit('nest:paid', { stage: st.stage }); }
      return n;
    },
    startBuild() { const nx = NS.next(); st.debt = nx.cost; st.building = G.time.day(); G.save.mark('build'); },
    // 05시가 지나면 완공
    tick(day) {
      if (st.building >= 0 && day > st.building) {
        st.stage++; st.building = -1; G.save.mark('built');
        G.emit('house:stage', { stage: st.stage });
        return true;
      }
      return false;
    },
    // 보리 할멈 상담
    async talk() {
      const say = (text) => ({ who: 'bori', text });
      const c = NS.cur(), nx = NS.next();
      const lines = [];
      if (st.building >= 0) { await G.ui.say([say(`${nx.name} 공사는 오늘 밤에 끝난단다. 다음 아침(약 ${G.time.minsToMorning()}분 뒤)에 보러 가렴. 콕!`)]); return; }
      if (st.debt > 0) {
        const opts = [`전부 갚기 (${G.fmt.money(Math.min(st.debt, G.wallet.get()))})`, st.debt > 20000 ? '10,000몽 갚기' : '1,000몽 갚기', '다음에요'];
        const i = await G.ui.choose(say(`${c.name} 약정이 ${G.fmt.money(st.debt)} 남았구나. 이자도 기한도 없단다. 갚고 싶은 만큼만 갚으렴.`), opts);
        if (i === 2) return;
        const paid = NS.pay(i === 0 ? st.debt : st.debt > 20000 ? 10000 : 1000);
        if (!paid) { await G.ui.say([say('몽이 없구나. 괜찮다, 천천히 하렴.')]); return; }
        G.audio.sfx('coin');
        if (st.debt === 0) {
          G.audio.sfx('stamp');
          lines.push(say(`다 갚았구나! 둥지 배지를 주마. 콕콕!`));
          if (nx) lines.push(say(`다음엔 ${nx.name}${G.josa(nx.name, '이/가').slice(-1)} 어떠냐? 준비가 되면 다시 말하렴.`));
          await G.ui.say(lines); return;
        }
        await G.ui.say([say(`${G.fmt.money(paid)} 잘 받았다. 남은 건 ${G.fmt.money(st.debt)}이란다.`)]); return;
      }
      if (!nx) { await G.ui.say([say('이제 마을에서 제일 아늑한 집이구나. 더 큰 집은… 나중에 이야기하자꾸나.')]); return; }
      const ck = NS.check();
      if (!ck.ok) { await G.ui.say([say(ck.why)]); return; }
      const i = await G.ui.choose(say(`${nx.name}으로 넓혀 볼까? 약정은 ${G.fmt.money(nx.cost)}, 이자도 기한도 없단다. 공사는 하룻밤이면 끝나지.`), ['좋아요!', '조금 더 생각할게요']);
      if (i !== 0) return;
      NS.startBuild(); G.audio.sfx('stamp');
      await G.ui.say([say('약속했다! 오늘 밤에 비버 일꾼들이 뚝딱뚝딱 지어 줄 게다. 가구는 그대로 옮겨 주마. 콕!')]);
    },
  };
  G.on('time:day', (p) => { if (NS.tick(p.day) && G.game && G.game.started) setTimeout(() => { G.ui.toast(`${NS.cur().name} 공사가 끝났어요! 집이 넓어졌어요.`, { icon: '🏡', ms: 4000 }); G.audio.sfx('stamp'); }, 2500); });

  G.save.section('nest', {
    v: 1, def: () => ({ stage: 0, debt: 5000, paidTotal: 0, building: -1, badges: 0 }),
    get: () => Object.assign({}, st), set: (d) => Object.assign(st, d),
  });

  // ---------- 채집: 도끼로 나무, 삽으로 바위 (하루 3번씩) ----------
  NS.gather = (o, tool) => {
    const W = G.world, key = (tool === 'axe' ? 'c' : 'r') + o.i, s = W.state.shakes;
    const n = s[key] || 0;
    if (n >= 3) return { none: true };
    s[key] = n + 1; G.save.mark('gather');
    if (tool === 'axe') return { id: 'wood', n: G.toolTier('axe').wood[n] };
    const r = u.hashf(W.map.seed, G.time.day(), o.i, n);
    return { id: r < 0.12 ? 'iron' : r < 0.3 ? 'clay' : 'stone' };
  };

  // ---------- 제작 ----------
  // need: [[아이템, 수]], out: 가구면 'furn:<id>' / 도구면 'tool:<id>'
  const RECIPES = [
    { id: 'axe', out: 'tool:axe', need: [['branch', 5], ['stone', 1]], name: '도끼' },
    { id: 'chair', out: 'furn:chair', need: [['wood', 4]] },
    { id: 'table', out: 'furn:table', need: [['wood', 5]] },
    { id: 'crate', out: 'furn:crate', need: [['wood', 6]] },
    { id: 'shelf', out: 'furn:shelf', need: [['wood', 8], ['branch', 4]] },
    { id: 'plant', out: 'furn:plant', need: [['stone', 2], ['clay', 2]] },
    { id: 'lamp', out: 'furn:lamp', need: [['wood', 2], ['iron', 1]] },
    { id: 'clock', out: 'furn:clock', need: [['wood', 3], ['iron', 2]] },
    { id: 'radio', out: 'furn:radio', need: [['wood', 2], ['iron', 3]] },
    { id: 'bed', out: 'furn:bed', need: [['wood', 10], ['branch', 6]] },
    // 가구 얻기 쉽게 (텐트 피드백): 재료로 만드는 가구 추가
    { id: 'cushion', out: 'furn:cushion', need: [['branch', 3]] },
    { id: 'bench', out: 'furn:bench', need: [['wood', 6], ['branch', 2]] },
    { id: 'tree_pot', out: 'furn:tree_pot', need: [['clay', 3], ['branch', 4]] },
    { id: 'floorlamp', out: 'furn:floorlamp', need: [['wood', 3], ['iron', 2]] },
    { id: 'desk', out: 'furn:desk', need: [['wood', 10], ['iron', 1]] },
    { id: 'sofa', out: 'furn:sofa', need: [['wood', 8], ['branch', 8], ['clay', 2]] },
    { id: 'wardrobe', out: 'furn:wardrobe', need: [['wood', 14], ['iron', 2]] },
    { id: 'stove', out: 'furn:stove', need: [['stone', 8], ['iron', 3], ['clay', 3]] },
    { id: 'fridge', out: 'furn:fridge', need: [['iron', 6], ['stone', 2]] },
  ];
  // 13차 회의 4단계: 요리법도 지역마다 — 그 지역 가판대에서 배운다 (봄 마을 기본 넷은 처음부터 안다)
  const RECIPE_REGION = {
    spring: ['jam', 'carrot_soup', 'lettuce_salad', 'potato_pancake', 'pea_soup', 'bibimbap', 'pancake'],
    summer: ['hwachae', 'grilled_corn', 'gochujang', 'eggplant_bake', 'sunflower_seeds', 'onion_rings'],
    autumn: ['pumpkin_pie', 'matang', 'peanut_butter', 'broccoli_soup', 'pumpkin_porridge', 'truffle_soup'],
    winter: ['radish_soup', 'cabbage_stew', 'cucumber_kimchi', 'garlic_bread', 'pajeon', 'omelet'],
  };
  const STARTER = ['jam', 'carrot_soup', 'lettuce_salad', 'potato_pancake'];
  const rk = { known: STARTER.slice(), v: 0 };
  G.craft = {
    RECIPES, RECIPE_REGION, rk,
    regionOfDish: (id) => Object.keys(RECIPE_REGION).find((q) => RECIPE_REGION[q].includes(id)) || 'spring',
    knows: (dishId) => {
      if (rk.legacy) { rk.legacy = false; for (const sl of G.inv.slots.concat(G.storage.slots)) if (sl.id.startsWith('dish:') && !rk.known.includes(sl.id.slice(5))) rk.known.push(sl.id.slice(5)); G.save.mark('recipe'); }
      return rk.known.includes(dishId);
    },
    learn(dishId) { if (rk.known.includes(dishId)) return false; rk.known.push(dishId); G.save.mark('recipe'); return true; },
    can: (r) => r.need.every(([id, n]) => G.inv.count(id) >= n) && !(r.out.startsWith('tool:') && G.player.hasTool(r.out.slice(5))) && !(r.cook && !G.craft.knows(r.out.slice(5))),
    make(r, c = 0) {
      if (!G.craft.can(r)) return { ok: false, why: '재료가 모자라요.' };
      const isTool = r.out.startsWith('tool:');
      if (!isTool && !G.inv.canFit(r.out, r.out.startsWith('furn:') ? { c } : null)) return { ok: false, why: '가방이 꽉 찼어요.' };
      for (const [id, n] of r.need) G.inv.removeId(id, n);
      if (isTool) G.player.giveTool(r.out.slice(5)); else if (r.out.startsWith('furn:')) G.inv.add(r.out, 1, { c }); else G.inv.add(r.out, 1);
      G.emit('craft:make', { rid: r.id });
      return { ok: true };
    },
    name: (r) => r.name || (G.items.get(r.out) || {}).name,
    // 작업대·화덕 화면: 만들기 / 요리 탭 (집 안 작업대·화덕, 집 옆 바깥 작업대 공통)
    fill(body, mode, tabs) {
      let cook = mode === 'cook';
      const colPick = {};
      const render = () => {
        body.innerHTML = '';
        if (tabs) {
          const t = document.createElement('div'); t.className = 'subtabs';
          for (const [k, nm] of [['make', '🔨 만들기'], ['cook', '🍳 요리']]) {
            const b = document.createElement('button'); b.className = 'tab' + ((k === 'cook') === cook ? ' on' : ''); b.textContent = nm;
            b.onclick = () => { cook = k === 'cook'; G.audio.sfx('tap'); render(); }; t.append(b);
          }
          body.append(t);
        }
        const head = document.createElement('div'); head.className = 'pane-head';
        head.innerHTML = cook ? '<span>텃밭 작물·목장 생산물로 요리하면 훨씬 비싸게 팔려요</span>' : '<span>재료: 나뭇가지(나무 흔들기) · 목재(도끼로 나무) · 돌·점토·철광석(삽으로 바위)</span>';
        body.append(head);
        const list = document.createElement('div'); list.className = 'recipes';
        const kn = (r) => (r.cook && !G.craft.knows(r.out.slice(5)) ? 1 : 0); // 아는 요리부터
        for (const r of RECIPES.filter((x) => cook ? x.cook : !x.cook).sort((a, b) => kn(a) - kn(b))) {
          const f = r.out.startsWith('furn:') ? G.data.get('furn', r.out.slice(5)) : null;
          const c = colPick[r.id] || 0;
          const can = G.craft.can(r);
          const owned = r.out.startsWith('tool:') && G.player.hasTool(r.out.slice(5));
          const row = document.createElement('div'); row.className = 'recipe' + (can ? ' can' : '');
          const ico = r.out.startsWith('tool:') ? `<img src="${G.art.iconURL(r.out, 64)}" alt="">` : `<img src="${G.art.iconURL(r.out + '#' + c, 64)}" alt="">`;
          const need = r.need.map(([id, n]) => { const have = G.inv.count(id); return `<span class="${have >= n ? 'ok' : 'no'}">${G.items.get(id).name} ${have}/${n}</span>`; }).join(' ');
          const lock = r.cook && !G.craft.knows(r.out.slice(5));
          const RN = { spring: '🌸 봄 마을 땅굴상점', summer: '☀️ 여름 바닷가 가판대', autumn: '🍁 가을 숲 가판대', winter: '❄️ 겨울 산 가판대' };
          row.innerHTML = `${ico}<div class="rinfo"><b>${lock ? '🔒 ' : ''}${G.craft.name(r)}</b><div class="small">${lock ? `요리법은 ${RN[G.craft.regionOfDish(r.out.slice(5))]}에서 배워요` : need}</div></div>`;
          if (lock) row.classList.add('locked');
          if (f && f.col) {
            const pal = document.createElement('div'); pal.className = 'palette';
            G.house.COLS.forEach((hex, k) => { const d = document.createElement('button'); d.className = 'dot' + (k === c ? ' on' : ''); d.style.background = hex; d.title = (G.house.COLN || [])[k] || ''; d.onclick = () => { colPick[r.id] = k; G.audio.sfx('tap'); render(); }; pal.append(d); });
            row.querySelector('.rinfo').append(pal);
          }
          const b = document.createElement('button'); b.className = 'btn small' + (can ? '' : ' off'); b.textContent = owned ? '있음' : lock ? '모름' : '만들기';
          b.onclick = async () => {
            // 요리는 만드는 장면을 보여 준다 (건너뛰기·다음부터 바로 완성 가능)
            if (r.cook && G.cook && G.craft.can(r) && G.inv.canFit(r.out)) {
              await G.cook.play(r);
              const res2 = G.craft.make(r, c);
              if (!res2.ok) { G.audio.sfx('error'); G.ui.toast(res2.why, { icon: '🍳' }); return; }
              G.audio.sfx('catch'); G.ui.toast(`${G.craft.name(r)}${G.josa(G.craft.name(r), '을/를').slice(-1)} 만들었어요! 가방에 넣었어요.`, { icon: '🍳', ms: 2400 });
              render(); return;
            }
            if (lock) { G.audio.sfx('error'); G.ui.toast('아직 모르는 요리법이에요. 그 지역 가판대에서 배워요.', { icon: '📖' }); return; }
            const res = G.craft.make(r, c);
            if (!res.ok) { G.audio.sfx('error'); G.ui.toast(owned ? '이미 가지고 있어요.' : res.why, { icon: '🔨' }); return; }
            G.audio.sfx('dug'); G.ui.itemPop(r.out.startsWith('tool:') ? r.out : r.out + '', r.out.startsWith('furn:') ? { c } : null, `${G.craft.name(r)}${G.josa(G.craft.name(r), '을/를').slice(-1)} 만들었다!`);
            render();
          };
          row.append(b); list.append(row);
        }
        body.append(list);
      };
      render();
    },
    open(mode) {
      return G.ui.modal('작업대 · 화덕', (body) => G.craft.fill(body, mode, true), { wide: true });
    },
  };

  G.save.section('recipes', {
    v: 1, def: () => ({ known: STARTER.slice(), v: 0 }),
    get: () => ({ known: rk.known.slice(), v: 1 }),
    set: (d) => {
      rk.known = Array.from(new Set((d.known || STARTER).concat(STARTER)));
      // 예전 저장(요리법 제도 전): 이미 가지고 있는 요리는 아는 것으로
      rk.legacy = !d.v;
    },
  });
  G.modules.add('nest');
})(globalThis.G);
// 집 단계 보상 (v0.23.32, 오너: 업그레이드할 때마다 뭔가 달라지면 좋겠다) — 완공 아침에 보리 할멈 소포 + 새로 생긴 것 안내
(function (G) {
  'use strict';
  const GIFTS = {
    1: { furn: ['rocking_chair'], text: '오두막 완공을 축하한다! 마을 목수들이 만든 흔들의자를 보낸다. 창가에 두면 낮잠이 솔솔 온단다.', news: '방이 넓어졌어요 · 마당에 장작더미 · 목장 +2칸' },
    2: { furn: ['fireplace'], text: '작은 집이라니, 제법이구나! 겨울을 위해 벽난로를 보낸다. 그리고 마당에 가로등을 하나 세워 두었단다. 밤이면 곤충들이 불빛에 모여들 게다.', news: '방이 넓어졌어요 · 마당 꽃밭 · 🏮 마당 가로등(밤에 곤충이 모여요) · 목장 +2칸' },
    3: { furn: ['aquarium'], text: '큰 집이구나! 낚시 좋아하는 우리 우편지기를 위해 물방울 어항을 보낸다. 거실에 두면 아주 근사할 거란다.', news: '방이 넓어졌어요 · 생울타리·꽃밭 · 목장 +2칸' },
    4: { furn: ['piano', 'garden_swing'], text: '꿈의 집! 마을 모두가 기뻐한단다. 꼬마 피아노와 정원 그네를 보낸다. 오래오래 행복하게 살거라. 콕!', news: '방이 가장 넓어졌어요 · 분수와 꽃나무 마당 · 목장 +2칸' },
  };
  G.on('house:stage', (p) => {
    const g = GIFTS[p.stage]; if (!g || !G.mail || (G.net && G.net.guest)) return;
    const box = G.mail.st.box, day = G.time.day();
    g.furn.forEach((id, i) => {
      box.unshift({ n: ++G.mail.st.seq, from: 'bori', day, body: i === 0 ? g.text : '하나 더 있단다. 콕콕!', ps: i === 0 ? '추신. 새 집에서도 편지 자주 확인하렴.' : '', gift: { id: 'furn:' + id, x: { c: 0 } }, read: false, house: p.stage });
    });
    G.save.mark('mail');
    const nm = G.nest.STAGES[p.stage] && G.nest.STAGES[p.stage].name;
    setTimeout(() => { G.ui.toast(`🏡 ${nm} 완공! ${g.news}`, { icon: '🎉', ms: 6000 }); setTimeout(() => G.ui.toast('보리 할멈이 축하 소포를 보냈어요. 우편함을 열어 보세요!', { icon: '💌', ms: 4500 }), 6200); }, 1500);
  });
  G.nest.GIFTS = GIFTS;
})(globalThis.G);
