// 오늘의 부탁 (r3 회의 판정 B): 하루 최대 3건, 만난 주민에게서만. 종류 4: 아무 생물·특정 종·재료·배달
(function (G) {
  'use strict';
  const u = G.u;
  const st = { day: -1, list: [], stamps: 0, doneDays: 0 };
  G.data.add('items', [{ id: 'parcel', name: '소포', cat: 'letter', val: 0, stack: 1, nosell: true }]);

  // 재료 부탁 후보 (가진 도구로 구할 수 있는 것만)
  const MATS = [
    { id: 'branch', n: 5, need: null }, { id: 'shell:clam_shell', n: 2, need: null, any: 'shell' },
    { id: 'wood', n: 3, need: 'axe' }, { id: 'stone', n: 3, need: 'shovel' }, { id: 'fruit_acorn', n: 2, need: null },
  ];
  const SAY = {
    ddalang: { ask: '있잖아, 부탁이 있어! {what} 구해 줄 수 있어? 랄랄!', thanks: '우와아, 고마워! 방울이 기뻐서 딸랑딸랑 해!', wait: '{what}, 아직이야? 괜찮아! 나는 기다리는 거 잘해. 숨바꼭질 덕분에!' },
    sogeum: { ask: '연구에 {what} 필요하다. 협조 바란다. 퐁당.', thanks: '협조 감사. 연구 진척도 1% 상승. 퐁당.', wait: '{what}. 급하지 않다. 물고기들도 기다려 준다.' },
    lime: { ask: '…혹시 {what} 있으면 줘. 꼭 필요한 건 아니야. 흥칫.', thanks: '…고마워. 진짜로. 다시 말 안 해.', wait: '{what}? 아직이면 됐어. …기다리는 거 아니야.' },
    jjongal: { ask: '특종이야, 특종! 취재에 {what} 필요해! 도토독!', thanks: '고마워! 내일 신문 3면에 실어 줄게! 이름은 크게!', wait: '{what} 구하는 중이지? 그것도 기사감이야!' },
    hotteok: { ask: '{what}! 운동하다 생각났어! 구해 줄 수 있어? 후끈!', thanks: '최고야! 하이파이브! …살살 칠게!', wait: '{what} 찾는 중이지? 걸으면서 찾으면 운동도 돼!' },
    mungchi: { ask: '저기… {what}… 있으면… 줄래…? 말랑….', thanks: '고마워…. 오늘 할 일 다 했다…. 누워야지….', wait: '{what}…? 천천히 해…. 나도 천천히 기다릴게….' },
    mongsil: { ask: '구름 예보에 {what}가 나왔어! 구해 줄 수 있어? 포슬.', thanks: '예보 적중! …처음이야! 고마워!', wait: '{what}… 구름이 아직 모른대. 괜찮아!' },
    danchu: { ask: '실례지만 {what} 부탁드려도 될까요? 기록에 필요해서요. 단정.', thanks: '감사합니다. 「오늘의 고마운 일」 칸에 적어 두겠습니다.', wait: '{what}는 아직이시군요. 기록은 기다릴 수 있답니다.' },
    bongbong: { ask: '있잖아, {what} 구해 줄 수 있어? 꽃밭에 꼭 필요하거든. 뽀짝.', thanks: '고마워! 꼭 안아 줄게! 뽀짝!', wait: '{what}? 천천히 해도 돼. 꽃은 기다려 주니까.' },
    bogeul: { ask: '저, 저기… {what} 있으면… 줄 수 있어? 보글.', thanks: '고, 고마워. 집게로 하이파이브… 살살.', wait: '{what}… 아직이어도 괜찮아. 파도는 또 오니까.' },
    dodam: { ask: '헤헷, 부탁 하나! {what} 구해 줘! 장난 아니고 진짜야!', thanks: '최고야! 내 보물 굴에 이름 새겨 둘게!', wait: '{what} 찾는 중이지? 혹시 내가 숨긴 거 아니지? 헤헷.' },
    sobok: { ask: '연구에 {what}이 필요합니다. 도와주시겠습니까? 부엉.', thanks: '감사합니다. 관측 일지에 당신의 이름을 남기겠습니다.', wait: '{what}은 서두를 필요 없습니다. 별도 천천히 움직이지요.' },
    sappun: { ask: '저기… {what} 구해 주실 수 있을까요? 사뿐.', thanks: '고마워요. 발끝까지 행복해요.', wait: '{what}는 천천히 구해 주세요. 기다리는 것도 좋아요.' },
    boksul: { ask: '멍멍! {what} 구해 줘! 부탁이야! 꼬리 흔들어 줄게!', thanks: '최고야! 고마워! 멍멍멍!', wait: '{what} 아직이야? 기다릴게! 꼬리 흔들면서!' },
    mongdol: { ask: '푸우…. {what}… 있으면… 줄래…?', thanks: '고마워…. 이제 편하게 잘 수 있겠다…. 푸우.', wait: '{what}…? 급하지 않아…. 나도 자고 있을게….' },
    allok: { ask: '짹짹! {what}이 필요해! 노래 재료야! 구해 줄래?', thanks: '고마워! 감사의 노래 한 곡! 짹짹짹!', wait: '{what} 찾는 중이지? 응원가 불러 줄게! 짹!' },
    totol: { ask: '뿌잉! {what} 구해 줘! 숲 탐험에 꼭 필요해!', thanks: '고마워! 힘이 불끈! 뿌잉!', wait: '{what}? 내 코로도 못 찾았어. 같이 찾자!' },
    bamtol: { ask: '…파닥. {what} 있으면… 나한테 줄래?', thanks: '고마워…. 밤새 날아다닐 만큼 기뻐. 파닥.', wait: '{what}… 괜찮아, 밤은 길거든.' },
    pogeun: { ask: '혹시 {what} 있으면 줄래? 겨울 준비에 필요해. 폭신.', thanks: '고마워. 마음이 포근해졌어.', wait: '{what}는 천천히 해도 돼. 봄까진 아직 머니까.' },
    hayang: { ask: '쌩! {what} 빨리 구해 줄 수 있어? 아니 천천히도 돼!', thanks: '고마워! 기념으로 한 바퀴 돌고 올게! 쌩!', wait: '{what}? 아직? 괜찮아, 내가 대신 달리고 있을게!' },
  };

  function whatText(r) {
    if (r.type === 'any') return r.cat === 'bug' ? '곤충 아무거나 한 마리' : '물고기 아무거나 한 마리';
    if (r.type === 'species') return G.items.get(r.item).name + ' 한 마리';
    if (r.type === 'mat') return r.any === 'shell' ? `조개 ${r.n}개` : `${G.items.get(r.item).name} ${r.n}개`;
    if (r.type === 'deliver') return `${G.npc.VILLAGERS[r.to].name}에게 소포 배달`;
    return '';
  }
  const RQ = G.requests = {
    st, whatText,
    // 오늘 부탁 만들기 (결정적)
    daily(day) {
      if (st.day !== day) { st.day = day; st.list = []; }
      if (!G.quest.st.intro || st.list.length >= 3) return;
      const met = Object.keys(G.npc.VILLAGERS).filter((id) => G.npc.st[id] && G.npc.st[id].met && G.npc.isResident(id));
      // 날마다 주민 순서를 섞고, 앞에서부터 3명까지 (첫날처럼 이웃을 나중에 만나도 그때 채워진다)
      const order = met.slice().sort((a, b) => u.hash32(G.rng.seed, day, u.strHash(a)) - u.hash32(G.rng.seed, day, u.strHash(b)));
      // 14차 회의: 첫 부탁은 지금 있는 마을 이웃 먼저 (먼 마을까지 걷기만 하지 않게)
      const here = G.world && G.world.map ? G.world.seasonHere() : null, homeOf = (id) => (G.rq ? G.rq.homeOf(id) : null);
      if (here && !st.list.length) { const i = order.findIndex((id) => homeOf(id) === here); if (i > 0) order.unshift(order.splice(i, 1)[0]); }
      const month = G.time.dayDate(day).m;
      for (const id of order) {
        if (st.list.length >= 3) break;
        if (st.list.some((r) => r.who === id)) continue;
        const R = G.rng.stream(G.rng.KEYS.TALK, day, u.strHash(id));
        const roll = R(); let r;
        const others = met.filter((x) => x !== id);
        if (roll < 0.25 && others.length) r = { type: 'deliver', to: others[Math.floor(R() * others.length)] };
        else if (roll < 0.5) r = { type: 'any', cat: R() < 0.5 && G.player.hasTool('net') ? 'bug' : 'fish' };
        else if (roll < 0.75) {
          // 그 이웃이 사는 마을에 사는 생물로 (예전엔 달력 달 기준이라 다른 마을 생물을 부탁했다)
          const hq = homeOf(id), lives = (sp) => (hq && G.eco && G.eco.regionsOf ? G.eco.regionsOf(sp).includes(hq) : sp.months.includes(month));
          const pool = [...G.data.all('bugs').map((x) => ['bug', x]), ...G.data.all('fish').map((x) => ['fish', x])].filter(([, sp]) => !sp.cloud && !sp.high && lives(sp) && sp.tier <= 2);
          const [k, sp] = pool[Math.floor(R() * pool.length)] || ['fish', G.data.all('fish')[0]];
          r = { type: 'species', item: k + ':' + sp.id };
        } else {
          const ok = MATS.filter((m) => !m.need || G.player.hasTool(m.need));
          if (G.farm && G.player.hasTool('can')) { const sc = G.data.all('crops').filter((c) => c.season === (homeOf(id) || G.farm.SEASON_OF(month))); const c = sc[Math.floor(R() * sc.length)]; if (c) ok.push({ id: 'crop:' + c.id, n: 2, need: 'can' }); }
          const m = ok[Math.floor(R() * ok.length)];
          r = { type: 'mat', item: m.id, n: m.n, any: m.any };
        }
        r.who = id; r.reward = 300 + Math.floor(R() * 7) * 100; r.state = 'new'; // new → asked → done
        st.list.push(r);
      }
      G.save.mark('req');
    },
    pending(id) { return st.day === G.time.day() && st.list.some((r) => r.who === id && r.state !== 'done'); },
    fresh(id) { return st.day === G.time.day() && st.list.some((r) => r.who === id && r.state === 'new'); },
    // 가방에서 충족 가능한가 → 충족에 쓸 칸 목록
    match(r) {
      const sl = G.inv.slots;
      if (r.type === 'any') { const i = sl.findIndex((s) => s.id.startsWith(r.cat + ':')); return i >= 0 ? [[i, 1]] : null; }
      if (r.type === 'species') { const i = sl.findIndex((s) => s.id === r.item); return i >= 0 ? [[i, 1]] : null; }
      if (r.type === 'mat') {
        const test = r.any === 'shell' ? (s) => s.id.startsWith('shell:') : (s) => s.id === r.item;
        let need = r.n; const use = [];
        sl.forEach((s, i) => { if (need > 0 && test(s)) { const k = Math.min(need, s.n); use.push([i, k]); need -= k; } });
        return need === 0 ? use : null;
      }
      return null;
    },
    // 주민과 대화할 때 먼저 호출. 처리했으면 true
    async onTalk(n) {
      if (st.day !== G.time.day()) return false;
      const id = n.id, say = (t) => ({ who: id, text: t });
      // 1) 이 주민에게 가는 소포
      const pi = G.inv.slots.findIndex((s) => s.id === 'parcel' && s.x && s.x.to === id);
      if (pi >= 0) {
        const r = st.list.find((x) => x.type === 'deliver' && x.to === id && x.state === 'asked');
        G.inv.removeAt(pi, 1);
        const from = r ? G.npc.VILLAGERS[r.who].name : '이웃';
        await G.ui.say([say(`소포? ${from}${G.josa(from, '이/가').slice(-1)} 보냈다고? …고마워, 우편지기!`)]);
        G.npc.addFs(id, 2, 'parcel');
        if (r) await RQ.complete(r, true);
        return true;
      }
      const r = st.list.find((x) => x.who === id && x.state !== 'done');
      if (!r) return false;
      const S = SAY[id] || SAY.ddalang, what = whatText(r);
      if (r.state === 'new') {
        r.state = 'asked'; G.save.mark('req');
        await G.ui.say([say(G.str(S.ask, { what }))]);
        if (r.type === 'deliver') {
          if (G.inv.add('parcel', 1, { to: r.to }) === 0) { G.ui.itemPop('parcel', null, `${G.npc.VILLAGERS[r.to].name}에게 갈 소포를 받았다!`); G.audio.sfx('pickup'); }
          else { G.ui.toast('가방이 꽉 차서 소포를 못 받았어요. 칸을 비우고 다시 말을 걸어요.', { icon: '🎒' }); r.state = 'new'; }
        } else G.ui.toast(`오늘의 부탁: ${what}`, { icon: '📝', ms: 2600 });
        return true;
      }
      if (r.type === 'deliver') {
        if (!G.inv.slots.some((s) => s.id === 'parcel' && s.x && s.x.to === r.to)) {
          if (G.inv.add('parcel', 1, { to: r.to }) === 0) { await G.ui.say([say('소포 잃어버렸어? 여기, 하나 더 싸 뒀어.')]); return true; }
        }
        return false; // 배달 중엔 평소 대화
      }
      const use = RQ.match(r);
      if (!use) { await G.ui.say([say(G.str(S.wait, { what }))]); return true; }
      const c = await G.ui.choose(say(G.str(S.ask, { what })), ['건네주기', '아직이요']);
      if (c !== 0) return true;
      for (const [i, k] of use.sort((a, b) => b[0] - a[0])) G.inv.removeAt(i, k);
      await G.ui.say([say(S.thanks)]);
      await RQ.complete(r);
      return true;
    },
    async complete(r, quiet) {
      r.state = 'done'; st.doneCount = (st.doneCount || 0) + 1;
      G.wallet.add(r.reward, 'request'); G.audio.sfx('coin');
      G.npc.addFs(r.who, 3, 'request');
      G.ui.toast(`부탁 완료! +${G.fmt.money(r.reward)}`, { icon: '📝' });
      // 가구 얻기 쉽게: 세 번 중 한 번쯤 이웃이 가구를 덤으로 (가방이 차면 보관함으로)
      if (G.house && Math.random() < 0.35) {
        const pool = G.house.SHOP_FORMS.filter((f) => f.val <= 1800), f = pool[Math.floor(Math.random() * pool.length)];
        if (f) {
          const x = { c: f.col ? Math.floor(Math.random() * G.house.COLS.length) : 0 }, id = 'furn:' + f.id;
          let ok = false; if (G.inv.canFit(id, x)) { G.inv.add(id, 1, x); ok = true; } else if (G.storage && G.storage.slots.length < G.storage.size) { G.storage.slots.push({ id, n: 1, x }); G.save.mark('storage'); ok = true; }
          if (ok) { G.house.see(f.id); setTimeout(() => G.ui.toast(`${G.npc.VILLAGERS[r.who].name}: "이것도 가져가!" — ${G.items.name(id, x)}${G.inv.slots.some((s) => s.id === id) ? '' : ' (보관함)'}`, { icon: '🎁', ms: 3200 }), 900); }
        }
      }
      G.emit('request:done', { who: r.who });
      if (st.list.length && st.list.every((x) => x.state === 'done')) {
        st.stamps++; st.doneDays++;
        G.emit('stamp:earn', { id: 'daily' });
      }
      G.save.mark('req');
    },
  };
  G.on('time:day', (p) => { if (G.game && G.game.started) RQ.daily(p.day); });
  G.on('npc:met', () => RQ.daily(G.time.day()));

  G.save.section('requests', {
    v: 1, def: () => ({ day: -1, list: [], stamps: 0, doneDays: 0 }),
    get: () => JSON.parse(JSON.stringify(st)), set: (d) => Object.assign(st, d),
  });
  G.modules.add('requests');
})(globalThis.G);
