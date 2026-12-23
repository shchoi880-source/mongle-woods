// UI (DOM): HUD, 버튼, 대화창(타자기 32자/초 + 옹알이), 토스트, 획득 팝업, 잎첩(가방·도감·할 일·설정), 상점
(function (G) {
  'use strict';
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NAMES = { ddalang: '딸랑', bori: '보리 할멈', todak: '토닥', tosil: '토실', kongal: '콩알', sogeum: '소금', lime: '라임', slowpoke: '느림보 박사', jjongal: '쫑알', danchu: '단추', hotteok: '호떡', mungchi: '뭉치', mongsil: '몽실', danpung: '단풍', bongbong: '봉봉', bogeul: '보글', dodam: '도담', sobok: '소복', sappun: '사뿐', boksul: '복슬', mongdol: '몽돌', allok: '알록', totol: '토톨', bamtol: '밤톨', pogeun: '포근', hayang: '하양', kkiruk: '끼룩', dotori: '도토리', nunsong: '눈송', sys: '' };
  const NAMECOL = { ddalang: '#ff8fb1', bori: '#c98e5a', todak: '#8a7366', tosil: '#b48aa6', kongal: '#8fb4ff', sogeum: '#6fa8c9', lime: '#9bc94a', slowpoke: '#7fae7a', jjongal: '#e09a56', danchu: '#46546a', hotteok: '#b07a4e', mungchi: '#e8a868', mongsil: '#a68ee0', danpung: '#d0702c', bongbong: '#e0a020', bogeul: '#e8604a', dodam: '#8a6a4a', sobok: '#6a7a9c', sappun: '#a08050', boksul: '#c09a5a', mongdol: '#6a7a8a', allok: '#2e9a60', totol: '#8a5a3a', bamtol: '#7a5aa0', pogeun: '#b0946c', hayang: '#5a6aa8', kkiruk: '#4a8ab8', dotori: '#a0643a', nunsong: '#7a90b8' };

  const UI = G.ui = { root: null, open: null };
  let hud = {}, toastBox, dialogEl, popEl, modalEl;

  UI.init = () => {
    const root = UI.root = document.getElementById('ui');
    // HUD
    // 오너 시안(v0.23.27): 잎첩 한 겹을 없애고 있어야 할 곳에 — 왼쪽 위 이름표(누르면 내 정보), 오른쪽 위 돈·⚙️, 오른쪽 줄 바로가기
    const top = $('div', 'hud-top');
    hud.prof = $('button', 'hud-prof'); hud.prof.title = '내 정보 (Tab)';
    hud.av = $('span', 'hp-av'); hud.time = $('small', 'hp-time');
    hud.pname = $('b', 'hp-name');
    const pw = $('span', 'hp-who'); pw.append(hud.pname, hud.time);
    hud.prof.append(hud.av, pw);
    hud.prof.onclick = () => { press(hud.prof); UI.profileMenu(); };
    hud.money = $('div', 'hud-money');
    hud.chat = $('button', 'btn-round btn-chat hidden', '💬'); hud.chat.title = '채팅 (Enter)';
    hud.chat.onclick = () => { press(hud.chat); UI.chat(); };
    hud.gear = $('button', 'btn-round btn-gear', '⚙️'); hud.gear.title = '설정';
    hud.gear.onclick = () => { press(hud.gear); UI.notebook('set'); };
    const right = $('div', 'hud-right'), row = $('div', 'hud-row'), side = $('div', 'hud-side');
    row.append(hud.chat, hud.money, hud.gear);
    hud.side = {};
    for (const [k, ic, nm, key] of [['bag', '🎒', '가방', 'I'], ['dex', '📖', '도감', 'K'], ['todo', '✅', '할 일', 'J'], ['folk', '🐾', '이웃', 'N'], ['map', '🗺️', '지도', 'M']]) {
      const b = $('button', 'btn-round btn-side btn-' + k, ic); b.title = `${nm} (${key})`;
      b.onclick = () => { press(b); if (k === 'map') G.input.emit('map'); else UI.notebook(k); };
      b.append($('kbd', 'hud-key mini', key)); side.append(b); hud.side[k] = b;
    }
    hud.bag = hud.side.bag; hud.map = hud.side.map;
    right.append(row, side);
    top.append(hud.prof, right);
    hud.log = $('div', 'chatlog'); hud.log.title = '눌러서 대화 전체 보기'; hud.log.onclick = () => UI.chat(); root.append(hud.log);
    chatResize();
    G.on('net:change', () => UI.refreshNet());
    G.on('net:chat', () => showLog());
    // 지금 할 일 (누르면 지도)
    const gl = $('div', 'hud-goals'); root.append(gl);
    hud.goal = $('button', 'hud-goal'); hud.goal.onclick = () => { press(hud.goal); G.input.emit('map'); };
    // 큰 목표 막대 (10차 회의 B) — 누르면 전체 목표
    hud.big = $('button', 'hud-big'); hud.big.title = '큰 목표'; hud.big.onclick = () => { press(hud.big); G.goals && G.goals.open(); };
    gl.append(hud.goal, hud.big);
    setInterval(() => UI.refreshGoal(), 1000);
    root.append(top);
    // 오른쪽 아래: 액션·도구
    const br = $('div', 'hud-br');
    hud.tool = $('button', 'btn-round btn-tool'); hud.tool.title = '도구 바꾸기 (Q)';
    hud.tool.onclick = () => { press(hud.tool); G.input.emit('tool'); };
    hud.act = $('button', 'btn-act', '<span class="act-ico">✋</span><span class="act-lbl"></span>'); hud.act.title = '행동 (Space)';
    hud.act.addEventListener('pointerdown', (e) => { e.preventDefault(); press(hud.act); G.input.emit('act'); });
    const toolKey = $('div', 'hud-control'); toolKey.append(hud.tool, $('kbd', 'hud-key', 'Q'));
    const actKey = $('div', 'hud-control'); actKey.append(hud.act, $('kbd', 'hud-key', 'Space'));
    // 달리기·살금 버튼 (누르면 고정, 다시 누르면 보통 걸음)
    const modes = $('div', 'hud-modes');
    hud.run = $('button', 'btn-round btn-mode', '🏃'); hud.run.title = '달리기 고정 (R · Shift 누르는 동안)';
    hud.sneak = $('button', 'btn-round btn-mode', '🐾'); hud.sneak.title = '살금살금 고정 (C)';
    hud.run.onclick = () => { press(hud.run); G.input.toggleMode('run'); };
    hud.sneak.onclick = () => { press(hud.sneak); G.input.toggleMode('sneak'); };
    const runKey = $('div', 'hud-control'); runKey.append(hud.run, $('kbd', 'hud-key', 'R'));
    const sneakKey = $('div', 'hud-control'); sneakKey.append(hud.sneak, $('kbd', 'hud-key', 'C'));
    modes.append(runKey, sneakKey);
    const syncMode = () => { const l = G.input.modeLock; hud.run.classList.toggle('on', l === 'run'); hud.sneak.classList.toggle('on', l === 'sneak'); };
    G.on('input:mode', (p) => { syncMode(); UI.toast(p.lock === 'run' ? '달리기 모드! 다시 누르면 보통 걸음' : p.lock === 'sneak' ? '살금살금 모드! 곤충·물고기가 덜 놀라요' : '보통 걸음', { icon: p.lock === 'run' ? '🏃' : p.lock === 'sneak' ? '🐾' : '🚶', ms: 1400 }); });
    br.append(toolKey, actKey, modes); // 오너 그림: 달리기·살금은 행동 버튼 오른쪽에 작게
    root.append(br);
    hud.target = $('div', 'hud-target'); root.append(hud.target);
    hud.stick = $('div', 'stick', '<div class="nub"></div>'); root.append(hud.stick);
    hud.hint = $('div', 'hud-hint'); root.append(hud.hint);
    toastBox = $('div', 'toasts'); root.append(toastBox);
    popEl = $('div', 'itempop hidden'); root.append(popEl);
    dialogEl = $('div', 'dialog hidden', '<img class="dlg-pic" alt=""><div class="dlg-name"></div><div class="dlg-text"></div><div class="dlg-next">▼</div><div class="dlg-choices"></div>');
    root.append(dialogEl); bindDialogTap();
    modalEl = $('div', 'modal hidden'); root.append(modalEl);
    UI.hud(false);
    G.on('wallet:change', (p) => { UI.refreshHud(); if (p.delta) bump(hud.money); });
    G.on('time:minute', () => UI.refreshHud());
    G.on('save:fail', () => UI.toast('이 기기 저장 공간이 부족해요. 계정에 연결해 두면 서버에 안전하게 저장돼요.', { icon: '⚠️' }));
    G.on('save:future', () => UI.toast('더 새로운 버전의 세이브예요. 새로고침해 주세요. (읽기 전용)', { icon: '⚠️' }));
    G.on('cloud:state', () => {
      const pane = UI.open && UI.open.body.querySelector('.pane[data-settings="1"]');
      if (pane) setPane(pane);
    });
    G.on('cloud:error', (p) => UI.toast(p.message || '계정 연결을 확인해 주세요.', { icon: '☁️', ms: 4500 }));
    // 로그인했는데 이 기기 마을과 서버 마을이 다르면: 설정에 숨겨 두지 말고 바로 고르게 한다 (오너 제보: 폰에서 로그인이 안 되는 것처럼 보임)
    G.on('cloud:state', (s) => {
      if (s.phase !== 'synced' || !G.cloud.isAdmin || !G.cloud.isAdmin() || !G.game || !G.game.started) return;
      const econ = G.save.sections.get('econ').get();
      if (econ.adminGift) return;
      G.admin.all();
      UI.toast('👑 관리자 선물: 1,000만 몽 + 도구 전부 + 보관함에 가구·재료·씨앗!', { icon: '🎁', ms: 5000 });
    });
    let askedConflict = false;
    G.on('cloud:state', (s) => {
      if (s.phase !== 'conflict' || !s.conflict) { if (s.phase === 'synced') askedConflict = false; return; }
      if (askedConflict) return; askedConflict = true;
      setTimeout(() => UI.conflictPick(), 300);
    });
    // 다른 기기에서 로그인 → 이 기기는 로그아웃 (닫을 수 없는 안내)
    G.on('cloud:kicked', () => {
      if (UI.open) UI.open.close();
      G.input.lock('kicked');
      const box = $('div', 'kicked', '<div class="kbox"><div class="kico">📱💻</div><b>다른 기기에서 접속했어요</b><p>이 기기는 마지막 진행을 서버에 저장하고 로그아웃했어요.<br>여기서 계속하려면 다시 로그인해 주세요. 다른 기기가 로그아웃돼요.</p></div>');
      const again = $('button', 'btn big', '이 기기에서 다시 로그인');
      again.onclick = () => { UI.account('login', () => { box.remove(); G.input.unlock('kicked'); }); };
      box.firstChild.append(again);
      UI.root.append(box);
    });
  };
  function press(el) { el.classList.remove('pressed'); void el.offsetWidth; el.classList.add('pressed'); G.audio.sfx('tap'); }
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  // 도구 아이콘 HTML (맨손만 이모지)
  UI.toolIcon = (t, cls = 'ti-img') => t === 'hand' ? '✋' : `<img class="${cls}" src="${G.art.iconURL('tool:' + t, 64)}" alt="">`;
  const toolName = (t) => G.toolTier(t)?.name || G.TOOLS[t].name;
  UI.hud = (on) => { UI.root.classList.toggle('hud-on', !!on); };
  let lastGoal = '';
  UI.refreshGoal = () => {
    if (!hud.goal) return;
    if (hud.side) { let d = false; try { d = !!(G.quests && G.quests.readySoon && G.quests.readySoon()); } catch (e) { } const t = hud.side.todo; if (!!t.querySelector('.dot') !== d) { if (d) t.append($('span', 'dot')); else t.querySelector('.dot').remove(); } }
    const o = G.map && G.map.objective && G.map.objective();
    const txt = o ? o.text : '';
    refreshBig();
    if (txt === lastGoal) return; lastGoal = txt;
    hud.goal.innerHTML = txt ? `<span>📌</span>${esc(txt)}` : '';
    hud.goal.classList.toggle('on', !!txt);
  };
  let lastBig = '';
  function refreshBig() {
    if (!hud.big || !G.goals || !G.game || !G.game.started || (G.net && G.net.guest)) { if (hud.big) hud.big.classList.remove('on'); lastBig = ''; return; }
    const list = G.goals.list(); G.goals.check(list);
    const g = G.goals.featured(list);
    const key = g ? `${g.icon}|${g.name}|${(g.pct * 100).toFixed(1)}|${g.ready ? 1 : 0}` : '';
    if (key === lastBig) return;
    const grew = g && lastBig.startsWith(`${g.icon}|${g.name}|`) && parseFloat(lastBig.split('|')[2]) < g.pct * 100;
    lastBig = key;
    hud.big.classList.toggle('on', !!g); if (!g) return;
    hud.big.classList.toggle('ready', !!g.ready);
    hud.big.innerHTML = `<span class="hb-ico">${g.icon}</span><span class="hb-main"><span class="hb-name"></span><span class="gbar"><i style="width:${(g.pct * 100).toFixed(1)}%"></i></span></span><span class="hb-pct">${g.ready ? '✨' : Math.floor(g.pct * 100) + '%'}</span>`;
    hud.big.querySelector('.hb-name').textContent = g.name;
    if (grew) bump(hud.big);
  }
  UI.refreshHud = () => {
    if (!G.time || !hud.time) return;
    const l = G.time.label(), w = G.weather.now();
    const ico = w.fx && G.weather.FX_ICON[w.fx] ? G.weather.FX_ICON[w.fx] : w.type === 'clear' && G.time.isNight() ? '🌙' : G.weather.ICON[w.type];
    hud.time.textContent = `${ico} ${l.date} ${l.clock}`;
    const pl = G.player; if (pl) { hud.pname.textContent = pl.name || '나'; const lk = JSON.stringify(pl.look || {}); if (lk !== hud.lk && UI.lookPreview) { hud.lk = lk; try { const pv = UI.lookPreview(pl.look, 40); pv.stop(); hud.av.innerHTML = ''; hud.av.append(pv.el); } catch (e) { hud.lk = ''; } } }
    hud.time.title = `마을 하루 = 실제 24분 · 다음 아침까지 약 ${G.time.minsToMorning()}분`;
    hud.money.innerHTML = `<i class="coin"></i>${G.fmt.num(G.wallet.get())}`;
    const tool = G.player ? G.player.tool : 'hand';
    if (G.house && G.house.inside) hud.tool.innerHTML = '<span>🛋️</span><small>꾸미기</small>';
    else hud.tool.innerHTML = `<span>${UI.toolIcon(tool, 'tool-img')}</span><small>${toolName(tool)}</small>`;
  };
  // 액션 버튼 라벨 (대상 미리보기)
  let lastAct = '';
  UI.setAction = (icon, label, target) => {
    const k = icon + label + (target || '');
    if (k === lastAct) return; lastAct = k;
    const ai = hud.act.querySelector('.act-ico');
    if (icon.startsWith('tool:')) ai.innerHTML = UI.toolIcon(icon.slice(5), 'act-img'); else ai.textContent = icon;
    hud.act.querySelector('.act-lbl').textContent = label;
    hud.target.textContent = target || ''; hud.target.classList.toggle('on', !!target);
  };
  UI.drawStick = (s) => {
    if (!s) { hud.stick.style.display = 'none'; return; }
    hud.stick.style.display = 'block';
    hud.stick.style.left = s.ox + 'px'; hud.stick.style.top = s.oy + 'px';
    hud.stick.firstChild.style.transform = `translate(${s.x - s.ox}px, ${s.y - s.oy}px)`;
  };
  UI.hint = (text) => { hud.hint.textContent = text || ''; hud.hint.classList.toggle('on', !!text); };

  // ---------- 토스트 ----------
  UI.toast = (text, o = {}) => {
    // 같은 알림이 이미 떠 있으면 또 쌓지 않는다
    for (const c of toastBox.children) if (c.dataset.text === text && !c.classList.contains('out')) return;
    const t = $('div', 'toast', (o.icon ? `<span class="ti">${o.icon}</span>` : '') + esc(text));
    t.dataset.text = text; toastBox.append(t);
    while (toastBox.children.length > 3) toastBox.firstChild.remove();
    setTimeout(() => t.classList.add('out'), o.ms || 2200);
    setTimeout(() => t.remove(), (o.ms || 2200) + 400);
  };

  // ---------- 획득 팝업 ----------
  let popTimer = 0;
  UI.itemPop = (id, x, msg, short) => {
    clearTimeout(popTimer);
    const it = G.items.get(id) || { name: id };
    const nm = G.items.name(id, x);
    popEl.innerHTML = `<div class="pop-ico"><img src="${G.art.iconURL(G.items.icon(id, x), 96)}" alt=""></div><div class="pop-txt"><b>${esc(msg || G.josa(nm, '을/를') + ' 얻었다!')}</b>${x && x.size ? `<span>${x.size}cm${x.v ? ' · ' + (x.v === 5 ? '계절빛' : G.VARIANTS[x.v].name) + '!' : ''}</span>` : ''}${x && x.newSp ? '<em>도감에 새로 등록!</em>' : ''}</div>`;
    popEl.className = 'itempop' + (x && x.v ? ' is-giant' : '') + (it.ref && it.ref.tier >= 3 ? ' rare' : '');
    popTimer = setTimeout(() => popEl.classList.add('hidden'), short ? 900 : 2000);
  };

  // ---------- 대화창 ----------
  let dlg = null;
  UI.say = (lines) => new Promise((resolve) => {
    G.input.lock('dialog');
    dlg = { lines, i: 0, resolve, shown: 0, full: false, t: 0 };
    dialogEl.classList.remove('hidden');
    G.audio.sfx('open');
    showLine();
  });
  UI.choose = (line, options) => new Promise((resolve) => {
    G.input.lock('dialog');
    dlg = { lines: [line], i: 0, resolve: () => {}, shown: 0, full: false, t: 0, choices: options, pick: resolve };
    dialogEl.classList.remove('hidden');
    showLine();
  });
  UI.dialogOpen = () => !!dlg;
  function showLine() {
    const l = dlg.lines[dlg.i];
    const who = l.who || 'sys';
    const nm = l.name !== undefined ? l.name : NAMES[who] || '';
    const ne = dialogEl.querySelector('.dlg-name');
    ne.textContent = nm; ne.style.background = NAMECOL[who] || '#9aa'; ne.style.display = nm ? '' : 'none';
    dlg.text = l.text; dlg.shown = 0; dlg.full = false; dlg.who = who;
    // 이웃 일러스트 (말하는 사람이 바뀌면 통 튀어나온다). 놀람·기쁨 그림이 있으면 대사에 맞춰
    const pic = dialogEl.querySelector('.dlg-pic'), A = G.art;
    if (A.ILLU && A.ILLU.includes(who) && !(G.settings.get('illu') === false)) {
      const tx = String(l.text || '');
      const alt = who === 'ddalang' && /\?!|!\?|헉|어\?|깜짝|에엣|뭐야/.test(tx) ? 'ddalang-surprised' : who === 'sogeum' && /고맙|감동|좋|기쁘|최고|적중|퐁당!/.test(tx) ? 'sogeum-happy' : who;
      const src = A.illuURL(alt, true);
      if (pic.dataset.src !== src) { pic.dataset.src = src; pic.src = src; pic.classList.remove('pop'); void pic.offsetWidth; pic.classList.add('pop'); }
      pic.style.display = '';
      dialogEl.classList.add('haspic');
    } else { pic.style.display = 'none'; pic.dataset.src = ''; dialogEl.classList.remove('haspic'); }
    dialogEl.querySelector('.dlg-text').textContent = '';
    dialogEl.querySelector('.dlg-choices').innerHTML = '';
    dialogEl.querySelector('.dlg-next').style.visibility = 'hidden';
  }
  UI.updateDialog = (dt) => {
    if (!dlg || dlg.full) return;
    const speed = (G.settings.get('textSpeed') || 32) * (dlg.who === 'slowpoke' ? 0.6 : 1); // 박사는 느리게
    const before = Math.floor(dlg.shown);
    dlg.shown = speed >= 999 ? dlg.text.length : dlg.shown + speed * dt;
    const n = Math.min(dlg.text.length, Math.floor(dlg.shown));
    for (let i = before; i < n; i++) G.audio.voice(dlg.who, dlg.text[i], i);
    dialogEl.querySelector('.dlg-text').textContent = dlg.text.slice(0, n);
    if (n >= dlg.text.length) finishLine();
  };
  function finishLine() {
    dlg.full = true;
    dialogEl.querySelector('.dlg-text').textContent = dlg.text;
    if (dlg.choices) {
      const box = dialogEl.querySelector('.dlg-choices');
      dlg.choices.forEach((c, i) => { const b = $('button', 'choice', esc(c)); b.onclick = (e) => { e.stopPropagation(); const d = dlg; closeDialog(); G.audio.sfx('tap'); d.pick(i); }; box.append(b); });
    } else dialogEl.querySelector('.dlg-next').style.visibility = 'visible';
  }
  function advance() {
    if (!dlg) return;
    if (!dlg.full) { finishLine(); return; }
    if (dlg.choices) return;
    dlg.i++;
    if (dlg.i >= dlg.lines.length) { const d = dlg; closeDialog(); d.resolve(); return; }
    G.audio.sfx('tap'); showLine();
  }
  function closeDialog() { dlg = null; dialogEl.classList.add('hidden'); G.input.unlock('dialog'); G.audio.sfx('close'); }
  UI.dialogInput = (ev) => {
    if (!dlg) return false;
    if (ev.type === 'act' || ev.type === 'tapWorld' || ev.type === 'back') advance();
    return true;
  };
  function bindDialogTap() {
    dialogEl.addEventListener('pointerdown', (e) => { e.preventDefault(); UI._dlgTapAt = performance.now(); advance(); });
    // 대화창을 눌러 닫으면 같은 손가락의 click이 아래 버튼(🏃·도구)에 떨어지던 문제 막기
    addEventListener('click', (e) => { if (performance.now() - (UI._dlgTapAt || -1e9) < 500 && !(e.target.closest && e.target.closest('.dialog'))) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  // ---------- 모달 (잎첩·상점·설정) ----------
  UI.modal = (title, build, o = {}) => new Promise((resolve) => {
    G.input.lock('modal');
    modalEl.innerHTML = '';
    const card = $('div', 'sheet' + (o.wide ? ' wide' : '') + (o.cls ? ' ' + o.cls : ''));
    const head = $('div', 'sheet-head', `<h2>${esc(title)}</h2>`);
    const x = $('button', 'btn-x', '✕'); x.onclick = () => close();
    head.append(x); card.append(head);
    const body = $('div', 'sheet-body'); card.append(body);
    modalEl.append(card); modalEl.classList.remove('hidden');
    G.audio.sfx('open');
    const close = (r) => { if (UI._previewStop) { UI._previewStop(); UI._previewStop = null; } modalEl.classList.add('hidden'); modalEl.innerHTML = ''; G.input.unlock('modal'); UI.open = null; G.audio.sfx('close'); resolve(r); };
    UI.open = { close, body, card, head };
    // 배경을 '직접 눌렀다 뗄 때'만 닫는다 (창을 연 탭의 뒤따르는 클릭이 배경에 떨어져 바로 닫히던 문제)
    const openedAt = performance.now(); let downOnBg = false;
    modalEl.onpointerdown = (e) => { downOnBg = e.target === modalEl && performance.now() - openedAt > 250; };
    modalEl.onclick = (e) => { if (e.target === modalEl && downOnBg) close(); downOnBg = false; };
    build(body, close, card);
  });
  // 이름표를 누르면 내려오는 내 정보 (오너: 좌측 위 캐릭터 이름 누르면 옷 입히기 같은 게 나오게)
  UI.profileMenu = () => {
    if (UI.open) { const was = UI.open.prof; UI.open.close(); if (was) return; }
    const bg = $('div', 'profbg'), pop = $('div', 'profpop');
    const pl = G.player || {};
    pop.append($('div', 'pp-head', `<b>${esc(pl.name || '나')}</b><small>🏡 ${esc(pl.town || '몽글숲')} 마을</small>`));
    const safe = (f, d = '') => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
    const rows = [['me', '👕', '옷·머리·이름', '나 꾸미기'], ['friends', '👫', '친구', safe(() => (G.net && G.net.active ? '같이 노는 중!' : '같이 놀기'))],
      ['grow', '⭐', '성장', `숙련도 ${safe(() => G.skills.totalLv(), 0)}`], ['goals', '🎯', '큰 목표', '마을 키우기'], ['cat', '🛋️', '가구 카탈로그', `${safe(() => G.house.catalog().length, 0)}종`]];
    const close = () => { bg.remove(); pop.remove(); G.input.unlock('modal'); if (UI.open && UI.open.prof) UI.open = null; };
    for (const [k, ic, nm, sub] of rows) {
      const b = $('button', 'pp-row', `<span>${ic}</span><b>${nm}</b><small>${esc(String(sub))}</small>`);
      b.onclick = () => { G.audio.sfx('tap'); close(); if (k === 'goals') { if (G.goals) G.goals.open(); } else UI.notebook(k); };
      pop.append(b);
    }
    bg.onpointerdown = (e) => { e.preventDefault(); close(); G.audio.sfx('close'); };
    G.input.lock('modal'); UI.open = { close, prof: true, body: pop, card: pop, head: pop };
    UI.root.append(bg, pop); G.audio.sfx('open');
  };
  UI.modalInput = (ev) => {
    if (!UI.open) return false;
    if (ev.type === 'back' || ev.type === 'menu' || ev.type === 'map' || (ev.type === 'act' && UI.open.closeOnAct)) UI.open.close();
    return true;
  };
  UI.chooseSeed = (seeds, bed, rowSize) => UI.modal(`${bed} · 한 줄 심기`, (body, close) => {
    const grid = $('div', 'buyrow');
    for (const { id, n } of seeds) {
      const name = G.items.get(id).name;
      const card = $('button', 'buycard', `<img src="${G.art.iconURL(id, 64)}" alt=""><b>${esc(name)}</b><small>${Math.min(rowSize, n)}칸 심기 · 보유 ${G.fmt.num(n)}개</small>`);
      card.onclick = () => close(id);
      grid.append(card);
    }
    body.append(grid);
  });
  UI.confirm = (msg, yes = '네', no = '아니요') => new Promise((resolve) => {
    const box = $('div', 'confirm', `<p>${esc(msg)}</p>`);
    const row = $('div', 'row');
    const by = $('button', 'btn', esc(yes)), bn = $('button', 'btn ghost', esc(no));
    by.onclick = () => { box.remove(); resolve(true); }; bn.onclick = () => { box.remove(); resolve(false); };
    row.append(bn, by); box.append(row);
    (UI.open ? UI.open.card : UI.root).append(box);
  });

  function accountForm(initialMode, close, onSuccess) {
    const wrap = $('div', 'accountbox'); let mode = initialMode === 'signup' ? 'signup' : 'login';
    const input = (placeholder, type, max) => {
      const el = $('input'); el.placeholder = placeholder; el.type = type || 'text'; if (max) el.maxLength = max;
      el.autocomplete = type === 'password' ? (mode === 'signup' ? 'new-password' : 'current-password') : 'username';
      el.autocapitalize = 'none'; el.spellcheck = false; return el;
    };
    const render = () => {
      wrap.innerHTML = '';
      const tabs = $('div', 'accounttabs');
      const loginTab = $('button', 'btn small' + (mode === 'login' ? '' : ' ghost'), '로그인');
      const signupTab = $('button', 'btn small' + (mode === 'signup' ? '' : ' ghost'), '회원가입');
      loginTab.onclick = () => { mode = 'login'; render(); }; signupTab.onclick = () => { mode = 'signup'; render(); };
      tabs.append(loginTab, signupTab); wrap.append(tabs);
      const note = $('div', 'muted small', mode === 'signup'
        ? '실제 이메일은 받지 않아요. 아이디와 비밀번호를 잊으면 자동 복구할 수 없으니 꼭 따로 적어 두세요.'
        : '가입할 때 만든 아이디와 비밀번호를 입력해 주세요.');
      const form = $('form', 'accountform');
      const id = input('아이디 (영문·숫자·밑줄 4~20자)', 'text', 20);
      const pw = input('비밀번호 (8자 이상)', 'password', 72);
      const eye = $('button', 'btn small ghost pweye', '👁 비밀번호 보기'); eye.type = 'button';
      eye.onclick = () => { const show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; if (pw2) pw2.type = pw.type; eye.textContent = show ? '🙈 가리기' : '👁 비밀번호 보기'; };
      form.append(id, pw, eye);
      let pw2 = null, character = null;
      if (mode === 'signup') {
        pw2 = input('비밀번호 확인', 'password', 72);
        character = input('캐릭터 이름 (최대 8자)', 'text', 8); character.value = G.player.name || '';
        if (G.player.name && G.player.town) {
          character.readOnly = true; character.title = '기존 마을의 캐릭터 이름을 그대로 연결해요.';
        }
        character.autocapitalize = 'sentences'; form.append(pw2, character);
        if (character.readOnly) form.append($('div', 'muted small', `현재 마을의 「${esc(G.player.name)}」 이름을 그대로 연결해요.`));
      }
      const error = $('div', 'cloud-error small');
      const submit = $('button', 'btn big', mode === 'signup' ? '계정 만들기' : '로그인'); submit.type = 'submit';
      form.append(error, submit); wrap.append(note, form);
      form.onsubmit = async (e) => {
        e.preventDefault(); error.textContent = '';
        if (mode === 'signup' && pw.value !== pw2.value) { error.textContent = '비밀번호 확인이 맞지 않아요.'; pw2.focus(); return; }
        submit.disabled = true; submit.textContent = mode === 'signup' ? '계정 만드는 중…' : '로그인 중…';
        const result = mode === 'signup'
          ? await G.cloud.register(id.value, pw.value, character.value)
          : await G.cloud.login(id.value, pw.value);
        if (result) { close(result); if (onSuccess) onSuccess(mode, result); return; }
        error.textContent = G.cloud.view().error || '계정 연결을 확인해 주세요.';
        submit.disabled = false; submit.textContent = mode === 'signup' ? '계정 만들기' : '로그인';
      };
      if (mode === 'login') {
        const google = $('button', 'btn ghost', 'Google로 로그인 (연결한 계정)');
        google.onclick = async () => {
          error.textContent = ''; google.disabled = true;
          const result = await G.cloud.signInGoogle();
          if (result) { close(result); if (onSuccess) onSuccess('google', result); return; }
          error.textContent = G.cloud.view().error || 'Google 로그인을 확인해 주세요.'; google.disabled = false;
        };
        wrap.append(google);
      }
      setTimeout(() => id.focus(), 0);
    };
    render(); return wrap;
  }
  UI.conflictPick = () => {
    const s = G.cloud.view(); if (s.phase !== 'conflict' || !s.conflict) return;
    if (UI.open) UI.open.close();
    UI.modal('어느 마을로 할까요?', (body, close) => {
      body.append($('div', 'slot-info', '로그인됐어요! 그런데 <b>이 기기에서 하던 마을</b>과 <b>계정(서버)에 저장된 마을</b>이 달라요. 계속할 마을을 하나 골라 주세요.<br>다른 기기(PC 등)에서 하던 계정 마을이면 <b>「서버 마을 불러오기」</b>, 이 기기 마을이 진짜 내 마을이면 <b>「이 기기 마을로」</b>를 고르세요.'));
      const choices = $('div', 'cloudchoices'); choices.append(cloudSummary(s.conflict.remote, '서버(계정) 마을'), cloudSummary(s.conflict.local, '이 기기 마을'));
      const remote = $('button', 'btn big', '서버 마을 불러오기 (추천)'); remote.onclick = () => { close(); G.cloud.resolve('remote'); };
      const local = $('button', 'btn ghost', '이 기기 마을로 (계정 마을을 이걸로 바꿔요)');
      local.onclick = async () => { if (await UI.confirm('계정에 저장된 마을을 이 기기 마을로 바꿀까요? (기존 서버 저장은 이 기기에 복구용으로 남겨요)', '바꿀래요', '취소')) { close(); G.cloud.resolve('local'); } };
      body.append(choices, remote, local, $('div', 'muted small', '어느 쪽을 골라도 다른 쪽은 이 기기에 복구용으로 남아요. (설정 → 이전 저장 복구)'));
    });
  };
  UI.account = (mode = 'login', onSuccess) => UI.modal('계정 연결', (body, close) => {
    body.append(accountForm(mode, close, onSuccess));
  });

  // 가방 칸 그리드
  function slotGrid(onTap, sel, filledOnly, opts) {
    const grid = $('div', 'grid');
    const slots = G.inv.slots;
    if (opts) { // 정렬해서 보여 주기 (팔기·선물): opts.mode, opts.keep(칸) → 보여 줄지, opts.dim(칸) → 흐리게
      const idx = slots.flatMap((sl, i) => !opts.keep || opts.keep(sl) ? [i] : []);
      sortedInto(grid, slots, orderSlots(slots, opts.mode, idx), opts.mode, (i) => {
        const c = slotBtn(slots[i], sel && sel.has(i)); if (opts.dim && opts.dim(slots[i])) c.classList.add('dim');
        c.onclick = () => onTap(i, slots[i], c); return c;
      });
      if (!idx.length) grid.append($('div', 'gridsec muted', '여기엔 아무것도 없어요'));
      return grid;
    }
    for (let i = 0; i < (filledOnly ? slots.length : G.inv.size); i++) {
      const s = slots[i];
      const c = $('button', 'slot' + (s ? '' : ' empty') + (sel && sel.has(i) ? ' sel' : ''));
      if (s) {
        c.innerHTML = `<img src="${G.art.iconURL(G.items.icon(s.id, s.x), 64)}" alt="">${s.n > 1 ? `<b>${s.n}</b>` : ''}${s.x && s.x.v ? `<i class="giant v${s.x.v}">${G.VARIANTS[s.x.v].name}</i>` : ''}`;
        c.onclick = () => onTap(i, s, c);
      }
      grid.append(c);
    }
    return grid;
  }

  const isValuable = (slot) => G.items.get(slot.id)?.cat === 'valuable';
  function itemGroupTabs(group, onChange) {
    const tabs = $('div', 'subtabs');
    for (const [id, name] of [['all', '전체'], ['valuable', '귀중품']]) {
      const active = id === group;
      const b = $('button', 'tab' + (active ? ' on' : ''), name);
      b.setAttribute('aria-pressed', String(active));
      b.onclick = () => { if (!active) { G.audio.sfx('tap'); onChange(id); } };
      tabs.append(b);
    }
    return tabs;
  }
  function valuableCards(items, onTap, selected) {
    if (!items.length) {
      const hint = G.storage.slots.some(isValuable) ? '보관함에 있는 귀중품을 가방으로 옮겨 주세요.' : '금은 땅굴상점의 사기 → 귀중품에서 살 수 있어요.';
      return $('p', 'muted small', '가방에 귀중품이 없어요. ' + hint);
    }
    const row = $('div', 'buyrow');
    for (const s of items) {
      const active = selected?.has(s);
      const name = G.items.name(s.id, s.x) + (s.n > 1 ? ` × ${s.n}` : '');
      const price = G.fmt.money(G.items.sellPrice(s.id, s.x) * (selected ? s.n : 1));
      const card = $('button', 'buycard' + (active ? ' sel' : ''), `<img src="${G.art.iconURL(G.items.icon(s.id, s.x), 64)}" alt=""><b>${esc(name)}</b><small>${price}</small>`);
      if (selected) card.setAttribute('aria-pressed', String(active));
      card.onclick = () => onTap(s);
      row.append(card);
    }
    return row;
  }

  // 잎첩: 탭 4개
  // 잎첩 = 폰 메뉴 (12차 회의: 탭 8개가 한 줄에 붙어 있어 뭐가 어디 있는지 모른다 → 큰 아이콘 메뉴, 고르면 그 화면만)
  // 오너: PC는 가방 버튼이 따로 있는데 잎첩에도 또 있다 → 중복 제거. 가방은 🎒(I)로만, 잎첩(Tab)은 늘 수첩 첫 화면
  const BAG = ['bag', '🎒', '가방', '물건·도구'];
  const APPS = [['me', '👕', '나 꾸미기', '이름·옷·머리'], ['dex', '📖', '도감', '모은 생물'],
    ['folk', '🐾', '이웃', '친한 정도·선물'], ['friends', '👫', '친구', '같이 놀기'], ['todo', '✅', '할 일', '오늘 할 일'],
    ['grow', '⭐', '성장', '숙련도·별'], ['cat', '🛋️', '카탈로그', '가구 주문'], ['set', '⚙️', '설정', '소리·계정']];
  // 넓은 화면(PC·태블릿 가로): 왼쪽에 늘 보이는 메뉴 + 오른쪽 내용 / 폰: 아이콘 메뉴 → 고르면 그 화면
  const wideNb = () => innerWidth >= 760;
  UI.notebook = (tab) => { tab = tab || (G.input && G.input.menuTo); if (G.input) G.input.menuTo = null; if (!tab || tab === 'menu') return UI.profileMenu(); return UI.modal('잎첩', (body, close, card) => {
    const h2 = card.querySelector('.sheet-head h2'), side = $('nav', 'nbside'), main = $('div', 'nbmain'), pane = $('div', 'pane');
    const sideBtns = {};
    for (const [k, ic, nm] of [['menu', '🍃', '첫 화면'], ...APPS]) { const b = $('button', 'nbs', `<span>${ic}</span><b>${nm}</b>`); b.onclick = () => { G.audio.sfx('tap'); show(k); }; side.append(b); sideBtns[k] = b; }
    const show = (id) => {
      if (UI._previewStop) { UI._previewStop(); UI._previewStop = null; }
      pane.innerHTML = ''; main.scrollTop = 0; body.scrollTop = 0;
      for (const [k, b] of Object.entries(sideBtns)) b.classList.toggle('on', k === id || (id === 'storage' && k === 'bag'));
      const wide = wideNb();
      // 첫 화면·가방·보관함은 혼자 보는 화면(왼쪽 메뉴 숨김) — 첫 화면이 곧 메뉴, 가방은 🎒 따로
      body.classList.add('solo'); // v0.23.27: 잎첩 메뉴 없이 저마다 한 창
      if (id === 'menu') {
        h2.textContent = '🍃 잎첩';
        // 3차(오너: 이거 최선이야?) — 흰 버튼 9개 → 수첩: 위에 내 카드, 칸마다 색·지금 상태·알림 점
        const safe = (f, d = '') => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
        const pl = G.player, dd = safe(() => G.time.date(), new Date());
        const card0 = $('div', 'nbcard');
        const prev = safe(() => UI.lookPreview(pl.look, 64), null);
        const av = $('div', 'nbav'); if (prev) { av.append(prev.el); UI._previewStop = prev.stop; } card0.append(av);
        const wk = '일월화수목금토'[dd.getDay()];
        card0.append($('div', 'nbwho', `<b>${esc(pl.name || '나')}</b><small>🏡 ${esc(pl.town || '몽글숲')} 마을</small><small>📅 ${dd.getMonth() + 1}월 ${dd.getDate()}일 (${wk}) · ${G.fmt.clock(dd.getHours(), dd.getMinutes())}</small>`));
        card0.append($('div', 'nbmoney', `💧 <b>${G.fmt.num(safe(() => G.wallet.get(), 0))}</b>`));
        card0.onclick = () => { G.audio.sfx('tap'); show('me'); };
        const dexAll = safe(() => [['bug', 'bugs'], ['fish', 'fish'], ['sea', 'sea'], ['fossil', 'fossils']].reduce((a, [id, tb]) => { const all = G.data.all(tb); return [a[0] + all.filter((r) => G.collect.has(id, r.ix)).length, a[1] + all.length]; }, [0, 0]), [0, 0]);
        const SUB = {
          me: () => '옷·머리·이름',
          dex: () => `${dexAll[0]}/${dexAll[1]} 모음`,
          folk: () => `주민 ${Object.keys(G.npc.VILLAGERS).filter((id) => G.npc.isResident(id)).length}명`,
          friends: () => (G.net && G.net.active ? '같이 노는 중!' : '같이 놀기'),
          todo: () => `등불 ${G.lantern.count()}/10`,
          grow: () => `숙련도 ${G.skills.totalLv()}`,
          cat: () => `가구 ${G.house.catalog().length}종`,
          set: () => '소리·계정',
        };
        const DOT = { todo: () => G.quests && G.quests.readySoon && G.quests.readySoon() };
        const grid = $('div', 'appgrid nbgrid');
        for (const [k, ic, nm] of APPS) {
          const dot = safe(() => DOT[k] && DOT[k](), false);
          const b = $('button', 'app app-' + k, `<span class="ai">${ic}</span><b>${nm}</b><small>${esc(String(safe(SUB[k], '')))}</small>${dot ? '<i class="appdot"></i>' : ''}`);
          b.onclick = () => { G.audio.sfx('tap'); show(k); }; grid.append(b);
        }
        pane.append(card0, grid); return;
      }
      const app = id === 'bag' ? BAG : APPS.find((x) => x[0] === id) || ['storage', '📦', '보관함'];
      h2.textContent = `${app[1]} ${app[2]}`;
      if (id === 'storage') { const back = $('button', 'nbback', '◀'); back.title = '가방으로'; back.onclick = () => { G.audio.sfx('tap'); show('bag'); }; h2.prepend(back); }
      else if (false) { const back = $('button', 'nbback', '◀'); back.title = '메뉴로'; back.onclick = () => { G.audio.sfx('tap'); show('menu'); }; h2.prepend(back); }
      if (id === 'storage') { storagePane(pane, show); return; }
      ({ bag: bagPane, me: mePane, friends: friendsPane, dex: dexPane, folk: folkPane, todo: todoPane, grow: growPane, set: setPane, cat: catalogPane })[id](pane, close, show);
    };
    UI._nbShow = show;
    main.append(pane); body.classList.add('nbbody'); body.append(side, main); show(tab);
  }, { wide: true, cls: 'nb' }); };

  // ---------- 꾸미기 (오너 요청: 이름·모습 언제든, 스타일 다양하게) ----------
  // 움직이는 미리보기 캔버스. stop()으로 멈춘다
  UI.lookPreview = (look, size = 180) => {
    const cv = $('canvas', 'cpreview'); cv.width = size * 1.1; cv.height = size * 1.1; cv.style.width = size + 'px'; cv.style.height = size + 'px';
    const g = cv.getContext('2d'), W = cv.width, actor = { species: 'human', look, x: 0, y: 0, dir: 0, tool: 'hand', seed: 0 };
    let raf = 0, walkStart = -Infinity; const t0 = performance.now();
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W);
      g.fillStyle = '#fff6e6'; g.beginPath(); g.arc(W / 2, W * 0.55, W * 0.44, 0, 6.3); g.fill();
      const elapsed = t - walkStart;
      actor.moving = elapsed < 3.2;
      actor.walk = actor.moving ? (elapsed * 2.2) % 1 : 0;
      actor.dir = actor.moving ? [0, 3, 2, 1][Math.floor(elapsed / 0.8)] : 0;
      const k = W / 82; g.setTransform(k, 0, 0, k, W / 2, W * 0.91);
      G.art.actor.draw(g, actor, t);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return { el: cv, walk() { walkStart = (performance.now() - t0) / 1000; }, stop() { cancelAnimationFrame(raf); } };
  };
  UI.postkeeperPicker = (look, preview) => {
    const wrap = $('div', 'pkpick');
    const picker = $('div', 'subtabs');
    const A = G.art, PK = A.PK;
    // 오너: "남·녀를 나눠 시켰는데 한데 섞여 이상하다" → 먼저 여·남을 고르고, 그쪽 머리·옷만 보여 준다
    if (!look.pk) look.pk = A.pkDefault(look.illu === 'postkeeper-male' ? 'male' : 'female');
    A.pkFix(look.pk);
    const gender = () => A.pkGender(look.pk);
    const sync = () => { look.illu = gender() === 'male' ? 'postkeeper-male' : 'postkeeper'; };
    const builder = $('div', 'lookparts pkbuild');
    const buttons = new Map();
    const update = () => { for (const [g, b] of buttons) { const on = gender() === g; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } drawBuilder(); };
    const row = (title, items, key, pal) => {
      const r = $('div', 'lookpart'); r.append($('b', null, title)); const cs = $('div', 'chips');
      items.forEach((it, i) => {
        const v = pal ? i : it[0], on = (look.pk[key] === undefined ? (pal ? 0 : items[0][0]) : look.pk[key]) === v;
        const opt = pal ? null : Object.assign({ name: it[0] }, it[2] || {}), locked = A.pkLocked(opt);
        const c = $('button', 'chip' + (pal ? ' sw' : '') + (on ? ' on' : '') + (locked ? ' locked' : ''), pal ? '' : (locked ? '🔒 ' : '') + esc(it[1]));
        if (pal) { c.style.background = it[4] || '#fff'; c.title = it[0]; if (!it[4]) c.textContent = '원래'; c.style.fontSize = '10px'; }
        c.onclick = () => {
          if (locked) {
            const f = opt.lock !== 'shop' && G.fest && G.fest.FESTS.find((x) => 'hat' + x.hat === opt.lock);
            UI.toast(opt.lock === 'shop' ? `「${it[1]}」은 땅굴상점 사기 탭에서 살 수 있어요!` : f ? `「${it[1]}」은 ${f.name}에서 ${f.tname}을 모아 받아요!` : `「${it[1]}」은 축제 모자 4개를 모두 모으면 받아요!`, { icon: '🔒' }); G.audio.sfx('error'); return;
          }
          look.pk[key] = v; sync(); G.audio.sfx('pop'); preload(); drawBuilder();
        };
        cs.append(c);
      });
      r.append(cs); return r;
    };
    const preload = () => { A.pkLayers(look.pk); setTimeout(() => A.pkLayers(look.pk), 200); };
    function drawBuilder() {
      builder.innerHTML = '';
      const g = gender(), mine = (it) => !(it[2] && it[2].only && it[2].only !== g);
      builder.append(row('머리 모양', PK.heads.filter((h) => h[0].startsWith(g + '-')), 'head'));
      if (!A.pkInfo('head', look.pk.head).fixed) builder.append(row('머리 색', PK.hair, 'hc', true));
      builder.append(row('옷', PK.bodies.filter(mine), 'body'));
      if (A.pkColorable(look.pk.body || 'overalls')) builder.append(row('옷 색', PK.cloth, 'bc', true));
      // 부위마다 하나씩 (모자 + 안경 같이 쓰기). 아직 부품이 없는 부위는 감춘다
      for (const s of PK.slots.slice().reverse()) {
        if (!s.items.length) continue;
        if (look.pk[s.k] === undefined) look.pk[s.k] = '';
        builder.append(row(s.name, [['', '없음']].concat(s.items.filter(mine)), s.k));
        if (look.pk[s.k] && A.pkColorable(look.pk[s.k])) builder.append(row(s.cname, PK.cloth, s.k + 'C', true));
      }
      const reset = $('button', 'btn ghost small', '↺ 처음 모습으로');
      reset.onclick = () => { look.pk = A.pkDefault(g); sync(); G.audio.sfx('tap'); preload(); update(); };
      builder.append(reset);
    }
    for (const [g, label] of [['female', '👧 여자 우편지기'], ['male', '👦 남자 우편지기']]) {
      const b = $('button', 'tab', label);
      b.onclick = () => {
        if (gender() !== g) {
          // 머리는 그쪽 첫 머리로, 그쪽에 없는 옷은 멜빵바지로 (색·모자는 그대로)
          const pk = look.pk, h = PK.heads.find((x) => x[0].startsWith(g + '-'));
          pk.head = h[0]; const bo = PK.bodies.find((x) => x[0] === pk.body); if (bo && bo[2] && bo[2].only && bo[2].only !== g) pk.body = 'overalls';
          sync(); preload();
        }
        G.audio.sfx('tap'); update();
      };
      buttons.set(g, b); picker.append(b);
    }
    const walk = $('button', 'btn ghost small', '걷는 모습 보기');
    walk.onclick = () => { G.audio.sfx('tap'); preview.walk(); };
    picker.append(walk);
    wrap.append(picker, builder);
    sync(); preload(); update();
    return wrap;
  };
  // 잎첩 '나' 탭: 이름·마을 이름·모습을 언제든 무료로 바꾼다
  function mePane(pane) {
    const pl = G.player, look = Object.assign(G.art.LOOK.def(), pl.look || {});
    const pv = UI.lookPreview(look, 150); UI._previewStop = pv.stop;
    const top = $('div', 'mebox'), info = $('div', 'meinfo');
    const nameIn = $('input'); nameIn.maxLength = 8; nameIn.value = pl.name || ''; nameIn.placeholder = '이름 (최대 8자)';
    const townIn = $('input'); townIn.maxLength = 8; townIn.value = pl.town || ''; townIn.placeholder = '마을 이름 (최대 8자)';
    info.append($('label', 'muted small', '내 이름'), nameIn, $('label', 'muted small', '마을 이름'), townIn);
    top.append(pv.el, info);
    const pk = UI.postkeeperPicker(look, pv); info.append(pk.firstChild); // 고르기 탭은 오른쪽, 직접 꾸미기 칸은 아래 넓게
    const save = $('button', 'btn', '저장 ✨');
    save.onclick = () => {
      const name = nameIn.value.trim(), town = townIn.value.trim();
      if (!name) { nameIn.focus(); nameIn.classList.add('shake'); setTimeout(() => nameIn.classList.remove('shake'), 400); G.audio.sfx('error'); return; }
      const renamed = name !== pl.name;
      pl.look = Object.assign({}, look, look.pk ? { pk: Object.assign({}, look.pk) } : {}); pl.name = name; pl.town = town || pl.town || '몽글숲';
      G.save.mark('look'); G.save.now('look'); G.emit('player:look', {});
      G.audio.sfx('chime'); UI.toast(renamed ? `이제 「${name}」(이)라고 불러 줄게요!` : '새 모습 멋져요!', { icon: '👕' });
      if (G.game && G.game.pl) G.game.pl.squash = 0.12;
    };
    info.append(save);
    pane.append(top, pk);
  }

  // ---------- 멀티플레이 UI (친구 탭 · 채팅 · 선물) ----------
  UI.refreshNet = () => {
    if (!hud.chat) return;
    const on = G.net && G.net.active;
    hud.chat.classList.toggle('hidden', !on);
    if (!on) { closeChat(); hud.log.querySelectorAll('.chatline').forEach((x) => x.remove()); hud.log.classList.remove('has'); }
    const pane = UI.open && UI.open.body.querySelector('.pane[data-friends="1"]');
    if (pane) friendsPane(pane);
  };
  // PC 채팅창: 오른쪽 위 모서리를 끌어 크기 조절, 가−/가+ 로 글자 크기 (오너: 채팅창은 조절할 수 있게)
  function chatResize() {
    const log = hud.log, tools = $('div', 'chattools');
    const grip = $('button', 'chatgrip', '⤡'); grip.title = '끌어서 크기 조절';
    const fs = (d) => { const v = Math.max(12, Math.min(24, (G.settings.get('chatFs') || 16) + d)); G.settings.set('chatFs', v); log.style.setProperty('--chatfs', v + 'px'); };
    const minus = $('button', 'chatfs', '가−'), plus = $('button', 'chatfs', '가+');
    minus.onclick = (e) => { e.stopPropagation(); fs(-1); }; plus.onclick = (e) => { e.stopPropagation(); fs(1); };
    tools.append(minus, plus, grip); log.append(tools);
    const apply = () => { const w = G.settings.get('chatW'), h = G.settings.get('chatH'); if (w) log.style.width = w + 'px'; if (h) log.style.height = h + 'px'; fs(0); };
    try { apply(); } catch (e) { /* 설정이 아직 없으면 기본 크기 */ }
    grip.onclick = (e) => e.stopPropagation();
    grip.onpointerdown = (e) => {
      e.preventDefault(); e.stopPropagation();
      const r = log.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
      const mv = (ev) => { const w = Math.max(240, Math.min(innerWidth - 24, r.width + ev.clientX - sx)), h = Math.max(80, Math.min(innerHeight * 0.8, r.height - (ev.clientY - sy))); log.style.width = w + 'px'; log.style.height = h + 'px'; };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); G.settings.set('chatW', Math.round(log.offsetWidth)); G.settings.set('chatH', Math.round(log.offsetHeight)); log.scrollTop = log.scrollHeight; };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    };
  }
  let logSeen = new Set();
  function showLog() {
    const N = G.net; if (!N) return;
    for (const m of N.chat.slice(-4)) {
      if (logSeen.has(m.id)) continue; logSeen.add(m.id);
      // 대화는 사라지지 않고 화면에 남는다(최근 5줄). 시간이 지나면 살짝 흐려질 뿐. 누르면 전체 기록
      const me = G.cloud._fb() && m.uid === G.cloud._fb().uid;
      const row = $('div', 'chatline' + (me ? ' me' : ''), `<b>${esc(m.name)}</b> ${esc(m.text)}`);
      // PC(키보드)는 게임 채팅창처럼 8줄, 폰은 5줄
      const kbd = document.documentElement.classList.contains('kb'), keep = kbd ? 40 : 5;
      hud.log.append(row); hud.log.classList.add('has');
      for (let lines = hud.log.querySelectorAll('.chatline'); lines.length > keep; lines = hud.log.querySelectorAll('.chatline')) lines[0].remove();
      hud.log.scrollTop = hud.log.scrollHeight;
      setTimeout(() => row.classList.add('fade'), 12000);
    }
    if (chatEl) renderChatLog();
  }
  let chatEl = null;
  function renderChatLog() {
    const box = chatEl && chatEl.querySelector('.chatfull'); if (!box) return;
    box.innerHTML = G.net.chat.slice(-30).map((m) => `<div class="chatline${G.cloud._fb() && m.uid === G.cloud._fb().uid ? ' me' : ''}"><b>${esc(m.name)}</b> ${esc(m.text)}</div>`).join('') || '<div class="muted small">아직 대화가 없어요. 인사해 볼까요? 👋</div>';
    box.scrollTop = box.scrollHeight;
  }
  function closeChat() { if (chatEl) { const i = chatEl.querySelector('input'); if (i) i.blur(); chatEl.remove(); chatEl = null; G.input.unlock('chat'); hud.log.classList.remove('open'); } }
  // 폰 키보드가 올라오면 채팅창이 키보드 바로 위에 붙도록 (visualViewport)
  if (globalThis.visualViewport) {
    const vv = visualViewport, upd = () => { const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty('--kbh', kb + 'px'); };
    vv.addEventListener('resize', upd); vv.addEventListener('scroll', upd);
  }
  UI.chat = (fromKey) => {
    if (!G.net || !G.net.active) return;
    if (chatEl) { if (fromKey) { const i = chatEl.querySelector('input'); if (i) i.focus(); } else closeChat(); return; }
    chatEl = $('div', 'chatbar');
    const row = $('div', 'chatrow');
    const inp = $('input'); inp.maxLength = 60; inp.placeholder = G.input.isTouch() ? '말하기 (60자)' : '말하기 (60자) · Enter 보내기 · Esc 닫기'; inp.enterKeyHint = 'send';
    const send = $('button', 'btn small', '보내기');
    const x = $('button', 'btn small ghost', '✕');
    // PC: Enter로 열고 → 쓰고 → Enter로 보내면 닫혀서 바로 다시 걸을 수 있다. 빈 칸에서 Enter = 닫기
    const go = async (fromKey) => { const v = inp.value; if (!v.trim()) { if (fromKey) closeChat(); return; } if (await G.net.say(v)) { inp.value = ''; if (fromKey && !G.input.isTouch()) closeChat(); } };
    send.onclick = () => go(false); x.onclick = closeChat;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!e.isComposing) go(true); } else if (e.key === 'Escape') { e.preventDefault(); closeChat(); } e.stopPropagation(); });
    row.append(inp, send, x); chatEl.append(row);
    // 오너: 입력칸만 있어도 충분 — 지난 대화는 화면의 대화 줄(최근 5개)로 본다
    inp.onfocus = () => G.input.lock('chat'); inp.onblur = () => G.input.unlock('chat');
    UI.root.append(chatEl); hud.log.classList.add('open');
    if (document.documentElement.classList.contains('kb') && hud.log.offsetWidth) chatEl.style.width = hud.log.offsetWidth + 'px'; // 입력칸도 채팅창 폭에 맞춘다
    renderChatLog();
    if (!G.input.isTouch()) setTimeout(() => inp.focus(), 50);
  };
  // 친구에게 선물: 가방에서 하나 골라 보낸다
  // 개수 고르기: [－] [입력칸] [＋] [1개 남기기] [전부] — 팔기·선물 공통
  function qtyControl(max, value, onChange, opts = {}) {
    // 오너: 입력할 때마다 위로 튄다 → 화면을 다시 그리지 않고 이 칸의 숫자만 바꾼다
    const wrap = $('div', 'qtyctl'); let v = Math.max(1, Math.min(max, value | 0 || 1));
    const inp = $('input'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = 1; inp.max = max; inp.value = v; inp.className = 'qtyin';
    const set = (n) => { v = Math.max(1, Math.min(max, n | 0 || 1)); inp.value = v; onChange(v); };
    const b = (t, fn) => { const x = $('button', 'btn small ghost', t); x.onclick = (e) => { e.preventDefault(); G.audio.sfx('tap'); fn(); }; return x; };
    inp.oninput = () => { if (inp.value !== '' && +inp.value >= 1) { v = Math.min(max, +inp.value | 0); onChange(v); } };
    inp.onchange = () => set(+inp.value); inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); set(+inp.value); inp.blur(); } e.stopPropagation(); };
    inp.onfocus = () => { G.input.lock('qty'); inp.select(); }; inp.onblur = () => { G.input.unlock('qty'); set(+inp.value); };
    wrap.append(b('－', () => set(v - 1)), inp, $('span', 'muted small', `/ ${max}`), b('＋', () => set(v + 1)));
    if (opts.keepOne && max > 1) wrap.append(b('1개 남기기', () => set(max - 1)));
    wrap.append(b('전부', () => set(max)));
    return wrap;
  }
  UI.giftTo = (o) => UI.modal(`${o.name}에게 선물하기`, (body, close) => {
    let sending = false, group = 'all', pick = null, qty = 1;
    const send = async () => {
      const slot = G.inv.slots.indexOf(pick);
      if (sending || slot < 0) return;
      sending = true;
      try { if (await G.net.gift(o.uid, slot, qty)) close(); else { pick = null; render(); } }
      finally { sending = false; }
    };
    const render = () => {
      body.innerHTML = '';
      body.append(itemGroupTabs(group, (id) => { group = id; render(); body.scrollTop = 0; }));
      const gh = $('div', 'pane-head', '<span>줄 물건을 고르고, 몇 개 줄지 정해요</span>');
      if (group !== 'valuable') gh.append(sortSelect(G.settings.get('bagSort') || 'cat', () => render()));
      body.append(gh);
      const choose = (s) => { pick = pick === s ? null : s; qty = 1; G.audio.sfx('tap'); render(); };
      const selSet = new Set(G.inv.slots.flatMap((s, i) => s === pick ? [i] : []));
      body.append(group === 'valuable' ? valuableCards(G.inv.slots.filter(isValuable), choose, new Set(pick ? [pick] : [])) : slotGrid((_, s) => choose(s), selSet, true, { mode: G.settings.get('bagSort') || 'cat' }));
      if (pick && G.inv.slots.includes(pick)) {
        const one = (G.items.get(pick.id) || {}).cat === 'valuable';
        const foot = $('div', 'giftfoot');
        foot.append($('div', 'qn', `${esc(G.items.name(pick.id, pick.x))}${pick.n > 1 ? ` · 가진 것 ${pick.n}개` : ''}`));
        const go = $('button', 'btn', `🎁 ${one ? 1 : qty}개 보내기`); go.onclick = send;
        if (pick.n > 1 && !one) foot.append(qtyControl(pick.n, qty, (n) => { qty = n; go.textContent = `🎁 ${n}개 보내기`; }));
        foot.append(go);
        body.append(foot);
      }
    };
    render();
  });
  // 친구 기능 오류를 한국어로 (Firebase 영어 원문 대신)
  UI.netErr = (e) => {
    const raw = String((e && (e.code || e.message)) || e || '');
    let msg = e && e.message && !/^[\x00-\x7F]*$/.test(e.message) ? e.message : '';
    if (/PERMISSION/i.test(raw)) msg = e && e.knock ? '「놀러 가도 돼?」는 서버 규칙을 다시 게시해야 쓸 수 있어요. 지금은 친구에게 「내 마을 열기」를 부탁해 주세요!' : '친구 기능 서버 설정이 아직 안 됐어요. (Firebase 규칙 게시가 필요해요)';
    else if (/network|offline|disconnect/i.test(raw)) msg = '인터넷 연결을 확인해 주세요.';
    else if (!msg) msg = '잠시 문제가 생겼어요. 조금 뒤 다시 해 주세요.';
    G.log.err('net', e); UI.toast(msg, { icon: '⚠️', ms: 4000 });
  };
  async function friendsPane(pane) {
    pane.dataset.friends = '1'; pane.innerHTML = '';
    const N = G.net;
    if (!N || !N.ready()) {
      pane.append($('div', 'slot-info', '친구와 함께 놀려면 먼저 <b>계정 연결(로그인)</b>이 필요해요.<br>로그인하면 가입한 친구들 목록이 보이고, 서로 마을에 놀러 갈 수 있어요.'));
      const b = $('button', 'btn', '로그인 / 회원가입'); b.onclick = () => UI.account('login', () => setTimeout(() => UI.notebook('friends'), 1200)); pane.append(b);
      return;
    }
    const top = $('div', 'netbox');
    // 상태: 내 마을 열기 / 친구 마을에 있음
    if (N.mode === 'guest') {
      top.append($('div', 'netstate', `🧳 지금 <b>${esc(N.hostName)}</b>의 마을에 놀러 와 있어요 · 함께 ${N.count() + 1}명`));
      const home = $('button', 'btn', '🏡 집으로 돌아가기'); home.onclick = async () => { await N.home(); UI.open && UI.open.close(); }; top.append(home);
    } else if (N.mode === 'host') {
      top.append($('div', 'netstate', `🟢 내 마을 문이 열려 있어요 · 손님 ${N.count()}명`));
      const cl = $('button', 'btn ghost', '🚪 마을 문 닫기'); cl.onclick = async () => { await N.setVisits(false); friendsPane(pane); }; top.append(cl);
      for (const o of Object.values(N.others)) { const r = $('div', 'personrow', `<span>🧑 <b>${esc(o.name)}</b></span>`); const k = $('button', 'btn small ghost', '내보내기'); k.onclick = async () => { if (await UI.confirm(`${o.name}${G.josa(o.name, '을/를').slice(-1)} 집으로 돌려보낼까요?`, '돌려보내기', '아니요')) { await N.kick(o.uid); friendsPane(pane); } }; r.append(k); top.append(r); }
    } else {
      const op = $('button', 'btn', '🚪 내 마을 열기 (친구가 놀러 올 수 있게)');
      op.onclick = async () => { try { await N.setVisits(true); friendsPane(pane); } catch (e) { UI.netErr(e); } };
      top.append(op);
    }
    pane.append(top);
    // 친구 목록
    const list = $('div', 'netlist');
    const head = $('div', 'pane-head', '<span>👫 친구 목록 · 가입한 사람들 — ⭐는 내 친구</span>');
    const rf = $('button', 'btn small ghost', '새로고침'); rf.onclick = () => friendsPane(pane); head.append(rf);
    const tools = $('div', 'row wrap nettools');
    const q = $('input', 'codein'); q.placeholder = '🔍 이름 찾기'; q.maxLength = 8; q.value = UI._netQ || '';
    const only = $('button', 'tab' + (UI._netOnly ? ' on' : ''), '친구만');
    tools.append(q, only);
    pane.append(head, tools, list);
    list.innerHTML = '<div class="muted small">불러오는 중…</div>';
    let people = [];
    // 친구 탭을 열 때마다 내 이름을 목록에 올린다(예전에 등록이 실패했어도 여기서 다시)
    try { await N.publish(); } catch (e) { G.log.err('net.publish', e); }
    try { people = await N.people(); } catch (e) { list.innerHTML = '<div class="muted small">목록을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.</div>'; }
    if (people.length || !list.querySelector('.muted')) list.innerHTML = '';
    // 저장해 둔 친구 중 목록(최근 60명)에 없는 사람도 보여 준다
    for (const f of N.st.friends) if (!people.some((p) => p.code === f.code)) people.push({ uid: f.uid || '', name: f.name || '친구', town: f.town || '', code: f.code, open: false, at: 0, friend: true });
    const all = people;
    const draw = () => {
      list.innerHTML = '';
      const qq = (UI._netQ || '').trim();
      const shown = all.filter((p) => (!UI._netOnly || p.friend) && (!qq || p.name.includes(qq)));
      if (!shown.length) list.append($('div', 'slot-info', all.length ? '찾는 사람이 없어요.' : '친구가 게임에 로그인하면 목록에서 찾을 수 있어요.'));
      for (const p of shown) row(p);
    };
    q.oninput = () => { UI._netQ = q.value; draw(); };
    only.onclick = () => { UI._netOnly = !UI._netOnly; only.classList.toggle('on', UI._netOnly); draw(); };
    const row = (p) => {
      const r = $('div', 'personrow' + (p.friend ? ' friend' : ''), `<span>${p.open ? '🟢' : '⚪'} ${p.friend ? '⭐' : ''}<b>${esc(p.name)}</b> <small class="muted">${p.open ? '마을 열림' : '마을 닫힘'}</small></span>`);
      const btns = $('div', 'row');
      if (!p.friend) { const a = $('button', 'btn small', '＋ 친구'); a.onclick = () => { N.addFriend(p); p.friend = true; draw(); }; btns.append(a); }
      if (!(N.guest && N.room === p.uid)) {
        const v = $('button', 'btn small' + (p.open ? '' : ' ghost'), '놀러 가기');
        v.onclick = async () => {
          const panel = UI.open;
          v.disabled = true;
          try {
            const result = await N.visit(p);
            if (result.joined) { if (UI.open === panel) panel?.close(); return; }
            p.friend = true; v.textContent = '요청 보냄 ✓';
          } catch (e) { v.disabled = false; UI.netErr(e); }
        };
        btns.append(v);
      }
      if (p.friend) { const d = $('button', 'btn small ghost', '－'); d.title = '친구 빼기'; d.onclick = () => { N.removeFriend(p.code); p.friend = false; draw(); }; btns.append(d); }
      r.append(btns); list.append(r);
    };
    if (!list.querySelector('.muted') || all.length) draw();
    pane.append($('div', 'muted small', '🟢 마을이 열려 있으면 바로 방문해요. 문이 닫혀 있으면 방문 요청을 보내요.'));
  }

  // 📦 보관함: 집 안이거나 집(텐트) 문 근처일 때만, 손님일 땐 안 됨
  // 12차 회의: 보관함은 어디서나 (친구 마을 손님일 때만 안 됨)
  UI.storageOk = () => !(G.net && G.net.guest);
  // 가방 (12차 회의): 종류 탭 + 아래 고정 상세 칸(넣기·놓기·버리기)
  const BAGCATS = [['all', '전체'], ['life', '🦋 생물', ['bug', 'fish', 'sea']], ['mat', '🌿 재료', ['mat', 'shell', 'fossil', 'valuable']], ['food', '🥕 작물·요리', ['crop', 'seed', 'dish', 'ranch']], ['furn', '🛋️ 가구', ['furn']]];
  const catOf = (id) => { const c = (G.items.get(id) || {}).cat; const hit = BAGCATS.find((x) => x[2] && x[2].includes(c)); return hit ? hit[0] : 'etc'; };
  const catChips = (cur, slots, onPick) => {
    const row = $('div', 'catrow');
    for (const [k, nm] of BAGCATS.concat([['etc', '📦 기타']])) {
      const n = k === 'all' ? slots.length : slots.filter((x) => catOf(x.id) === k).length;
      if (k !== 'all' && !n) continue;
      const b = $('button', 'chip' + (cur === k ? ' on' : ''), `${nm} <small>${n}</small>`); b.onclick = () => { G.audio.sfx('tap'); onPick(k); }; row.append(b);
    }
    return row;
  };
  const slotBtn = (s, sel) => $('button', 'slot' + (sel ? ' sel' : ''), `<img src="${G.art.iconURL(G.items.icon(s.id, s.x), 64)}" alt="">${s.n > 1 ? `<b>${s.n}</b>` : ''}${s.x && s.x.v ? `<i class="giant v${s.x.v}">${G.VARIANTS[s.x.v].name}</i>` : ''}`);
  const SORTS = [['cat', '종류별로 보기'], ['new', '최근 얻은 순'], ['price', '비싼 순'], ['count', '많은 순'], ['name', '이름순']];
  const CATNM = { life: '🦋 생물', mat: '🌿 재료', food: '🥕 작물·요리', furn: '🛋️ 가구', etc: '📦 기타' };
  // 보여 주는 순서 (가방·팔기·선물 공통). idx = 보여 줄 칸 번호들
  function orderSlots(slots, mode, idx) {
    const order = idx ? idx.slice() : slots.map((_, i) => i);
    const nm = (i) => G.items.name(slots[i].id, slots[i].x), worth = (i) => G.items.sellPrice(slots[i].id, slots[i].x) * slots[i].n;
    const CATORD = { life: 0, mat: 1, food: 2, furn: 3, etc: 4 };
    if (mode === 'cat') order.sort((a, b) => CATORD[catOf(slots[a].id)] - CATORD[catOf(slots[b].id)] || slots[a].id.localeCompare(slots[b].id) || ((slots[a].x && slots[a].x.v) || 0) - ((slots[b].x && slots[b].x.v) || 0));
    else if (mode === 'price') order.sort((a, b) => worth(b) - worth(a));
    else if (mode === 'name') order.sort((a, b) => nm(a).localeCompare(nm(b), 'ko'));
    else if (mode === 'count') order.sort((a, b) => slots[b].n - slots[a].n);
    else if (mode === 'new') order.reverse();
    return order;
  }
  // 순서대로 칸을 넣고, 「종류별로」면 종류 제목을 단다
  function sortedInto(grid, slots, order, mode, make) {
    let last = null;
    for (const i of order) {
      if (mode === 'cat') { const c = catOf(slots[i].id); if (c !== last) { last = c; grid.append($('div', 'gridsec', `${CATNM[c]} <small>${order.filter((j) => catOf(slots[j].id) === c).length}</small>`)); } }
      grid.append(make(i));
    }
  }
  function sortSelect(mode, onChange) {
    const sortB = $('select', 'sortsel'); sortB.title = '보는 순서';
    for (const [k, nm] of SORTS) { const o = $('option', null, nm); o.value = k; if (k === mode) o.selected = true; sortB.append(o); }
    sortB.onchange = () => { try { G.settings.set('bagSort', sortB.value); } catch (e) { /* 무시 */ } G.audio.sfx('tap'); onChange(sortB.value); };
    return sortB;
  }
  function bagPane(pane, close, show) {
    let sel = -1, mode = (G.settings.get('bagSort') || 'cat');
    const render = () => {
      pane.innerHTML = '';
      const slots = G.inv.slots;
      if (typeof sel === 'number' && sel >= slots.length) sel = -1;
      const head = $('div', 'pane-head baghead', `<span class="cap"><i style="width:${Math.round(slots.length / G.inv.size * 100)}%"></i><b>${slots.length} / ${G.inv.size}칸</b></span>`);
      const hb = $('div', 'row'); hb.style.gap = '6px';
      const sortB = sortSelect(mode, (m) => { mode = m; sel = -1; render(); });
      const boxB = $('button', 'btn small', `📦 보관함 ${G.storage.slots.length}/${G.storage.size}`);
      boxB.onclick = () => { if (!UI.storageOk()) { UI.toast('친구 마을에서는 보관함을 열 수 없어요.', { icon: '📦' }); return; } G.audio.sfx('open'); show ? show('storage') : storagePane(pane); };
      hb.append(sortB, boxB); head.append(hb);
      // 도구도 가방 칸 안에 (오너: 도구 줄·종류 줄을 굳이 나눌 필요 없다) — 누르면 아래에서 「손에 들기」
      const grid = $('div', 'grid baggrid');
      const tsel = typeof sel === 'string' ? sel : null;
      for (const t of G.player.tools) {
        if (t === 'hand') continue;
        const c = $('button', 'slot tool' + (tsel === t ? ' sel' : '') + (G.player.tool === t ? ' held' : ''), `${UI.toolIcon(t, 'slot-tool')}${G.player.tool === t ? '<i class="heldmark">✋</i>' : ''}`);
        c.title = toolName(t); c.onclick = () => { sel = sel === t ? -1 : t; G.audio.sfx('tap'); render(); }; grid.append(c);
      }
      // 보는 순서 (오너: 소지품 정렬·항목 나누기) — 칸 번호는 그대로 두고 보여 주는 순서만 바꾼다
      sortedInto(grid, slots, orderSlots(slots, mode), mode, (i) => { const c = slotBtn(slots[i], i === sel); c.onclick = () => { sel = sel === i ? -1 : i; G.audio.sfx('tap'); render(); }; return c; });
      if (mode !== 'cat') for (let i = slots.length; i < G.inv.size; i++) grid.append($('div', 'slot empty'));
      else if (slots.length < G.inv.size) grid.append($('div', 'gridsec muted', `빈 칸 ${G.inv.size - slots.length}칸`));
      // 아래 고정 상세 칸
      const info = $('div', 'iteminfo');
      if (tsel) {
        info.innerHTML = `<span class="ti">${UI.toolIcon(tsel, 'slot-tool')}</span><div class="ii"><b></b><span class="muted small"></span></div>`;
        info.querySelector('b').textContent = toolName(tsel);
        info.querySelector('.ii span').textContent = G.player.tool === tsel ? '지금 손에 들고 있어요.' : '도구예요. 팔거나 버릴 수 없어요.';
        const acts = $('div', 'iiacts');
        const hold = $('button', 'btn small', G.player.tool === tsel ? '✋ 내려놓기 (맨손)' : '✋ 손에 들기');
        hold.onclick = () => { G.player.setTool(G.player.tool === tsel ? 'hand' : tsel); G.audio.sfx('tap'); render(); };
        acts.append(hold); info.append(acts);
        pane.append(head, grid, info); return;
      }
      const s0 = slots[sel];
      if (!s0) info.innerHTML = '<span class="muted small">칸을 누르면 여기에 자세히 나와요. 도구를 누르면 손에 들 수 있어요.</span>';
      else {
        const it = G.items.get(s0.id) || {}, p = G.items.sellPrice(s0.id, s0.x);
        const unit = it.cat === 'bug' ? 'mm' : 'cm';
        info.innerHTML = `<img src="${G.art.iconURL(G.items.icon(s0.id, s0.x), 64)}" alt=""><div class="ii"><b></b><span class="muted small"></span></div>`;
        info.querySelector('b').textContent = G.items.name(s0.id, s0.x) + (s0.n > 1 ? ` × ${s0.n}` : '');
        info.querySelector('.ii span').textContent = [s0.x && s0.x.size ? `가장 큰 것 ${s0.x.size}${unit}` : '', it.nosell ? '팔 수 없는 물건' : `가판대에서 ${G.fmt.money(p)}${s0.n > 1 ? ' (1개)' : ''}`].filter(Boolean).join(' · ');
        const acts = $('div', 'iiacts');
        if (UI.storageOk() && it.cat !== 'letter') { const b = $('button', 'btn small', '📦 보관함에 넣기'); b.onclick = () => { if (!G.storage.put(sel)) { UI.toast('보관함이 꽉 찼어요.', { icon: '📦' }); G.audio.sfx('error'); return; } G.audio.sfx('pop'); sel = -1; render(); }; acts.append(b); }
        if (s0.id.startsWith('furn:') && G.yard && !(G.house && G.house.inside) && !(G.net && G.net.guest)) { const b = $('button', 'btn small', '🏡 내 앞에 놓기'); const i0 = sel; b.onclick = () => { const c = UI.open && UI.open.close; if (c) c(); setTimeout(() => G.yard.placeFromBag(i0), 50); }; acts.append(b); }
        if (it.cat !== 'letter') { const b = $('button', 'btn small ghost danger', '🗑 버리기'); b.onclick = async () => { if (!(await UI.confirm(`${G.items.name(s0.id, s0.x)}${s0.n > 1 ? ` ${s0.n}개` : ''}를 버릴까요? 되돌릴 수 없어요.`, '버리기', '그만두기'))) return; G.inv.removeAt(sel, s0.n); G.audio.sfx('drop'); sel = -1; render(); }; acts.append(b); }
        info.append(acts);
      }
      pane.append(head, grid, info);
    };
    render();
  }

  // 보관함 (12차 회의): 어디서나, 가방·보관함 두 칸(넓은 화면은 나란히), 한 번에 정리 버튼
  function storagePane(pane, show) {
    let side = UI._stoSide || 'bag', cat = 'all';
    const render = () => {
      pane.innerHTML = '';
      const tabs = $('div', 'stotabs');
      for (const [k, nm] of [['bag', `🎒 가방 ${G.inv.slots.length}/${G.inv.size}`], ['box', `📦 보관함 ${G.storage.slots.length}/${G.storage.size}`]]) { const b = $('button', 'tab' + (side === k ? ' on' : ''), nm); b.onclick = () => { side = UI._stoSide = k; cat = 'all'; G.audio.sfx('tap'); render(); }; tabs.append(b); }
      const quick = $('div', 'row wrap quick');
      const moveAll = (test, msg) => { let n = 0; for (let i = G.inv.slots.length - 1; i >= 0; i--) { const sl = G.inv.slots[i], it = G.items.get(sl.id); if (it && it.cat !== 'letter' && test(sl, it) && G.storage.put(i)) n++; } G.audio.sfx(n ? 'pop' : 'error'); UI.toast(n ? `${msg} ${n}칸을 보관함에 넣었어요.` : '넣을 게 없어요.', { icon: '📦' }); render(); };
      const q = (label, test, msg) => { const b = $('button', 'btn small', label); b.onclick = () => moveAll(test, msg); quick.append(b); };
      // 넣기 (가방 → 보관함)
      quick.append($('span', 'qlabel', '넣기'));
      q('🔁 보관함에 이미 있는 것만', (sl) => G.storage.slots.some((b) => b.id === sl.id), '보관함에 있던 종류');
      q('🌿 재료', (sl) => catOf(sl.id) === 'mat', '재료');
      q('🦋 생물', (sl) => catOf(sl.id) === 'life', '생물');
      q('🥕 작물·요리', (sl) => catOf(sl.id) === 'food', '작물·요리');
      q('🛋️ 가구', (sl) => catOf(sl.id) === 'furn', '가구');
      q('⬇ 전부', () => true, '');
      // 꺼내기 (보관함 → 가방) — 오너: 한 번에 다 빼는 게 없다
      const out = $('div', 'row wrap quick');
      out.append($('span', 'qlabel', '꺼내기'));
      const takeAll = (test, msg) => {
        let n = 0, full = false;
        for (let i = G.storage.slots.length - 1; i >= 0; i--) { const b = G.storage.slots[i]; if (!test(b)) continue; if (G.storage.take(i)) n++; else full = true; }
        G.audio.sfx(n ? 'pop' : 'error');
        UI.toast(n ? `${msg} ${n}칸을 가방으로 꺼냈어요.${full ? ' 가방이 꽉 차서 일부는 남았어요.' : ''}` : full ? '가방이 꽉 찼어요.' : '꺼낼 게 없어요.', { icon: '🎒' }); render();
      };
      const o = (label, test, msg) => { const b = $('button', 'btn small ghost', label); b.onclick = () => takeAll(test, msg); out.append(b); };
      o('🔁 가방에 이미 있는 것만', (b) => G.inv.slots.some((sl) => sl.id === b.id), '가방에 있던 종류');
      o('🌿 재료', (b) => catOf(b.id) === 'mat', '재료');
      o('🦋 생물', (b) => catOf(b.id) === 'life', '생물');
      o('🥕 작물·요리', (b) => catOf(b.id) === 'food', '작물·요리');
      o('🛋️ 가구', (b) => catOf(b.id) === 'furn', '가구');
      o('⬆ 전부', () => true, '');
      const col = (which) => {
        const list = which === 'bag' ? G.inv.slots : G.storage.slots, wrap = $('div', 'stocol ' + which + (side === which ? ' on' : ''));
        wrap.append($('div', 'stohead', which === 'bag' ? `🎒 가방 ${list.length}/${G.inv.size} — 누르면 보관함으로` : `📦 보관함 ${list.length}/${G.storage.size} — 누르면 가방으로`));
        wrap.append(catChips(cat, list, (k) => { cat = k; render(); }));
        const grid = $('div', 'grid stogrid');
        list.forEach((sl, i) => {
          if (cat !== 'all' && catOf(sl.id) !== cat) return;
          const c = slotBtn(sl, false); c.title = G.items.name(sl.id, sl.x);
          c.onclick = () => {
            const ok = which === 'bag' ? G.storage.put(i) : G.storage.take(i);
            if (!ok) { UI.toast(which === 'bag' ? (G.items.get(sl.id).cat === 'letter' ? '편지는 가방에 두고 배달해요.' : '보관함이 꽉 찼어요.') : '가방이 꽉 찼어요.', { icon: '📦' }); G.audio.sfx('error'); return; }
            G.audio.sfx('pop'); render();
          };
          grid.append(c);
        });
        if (!grid.children.length) grid.append($('div', 'muted small', which === 'bag' ? '가방이 비었어요.' : '보관함이 비었어요.'));
        wrap.append(grid); return wrap;
      };
      const two = $('div', 'sto2'); two.append(col('bag'), col('box'));
      pane.append(tabs, quick, out, two);
    };
    render();
  }

  // 카탈로그 (12차 회의: 가판대에만 있어 못 찾았다 → 잎첩에서 어디서나, 색은 점을 늘어놓고 고르기)
  function catalogPane(pane) {
    const render = () => { pane.innerHTML = ''; catalogInto(pane, render); };
    render();
  }
  function catalogInto(body, render, shop) {
    // 13차 회의 4단계: 가구도 지역마다 — 지역 가판대에선 그 지역 가구, 카탈로그는 한 번 구경한 가구만 주문 (봄 마을 가구는 처음부터)
    const reg = (f) => (G.shop.furnRegion ? G.shop.furnRegion(f.id) : 'spring');
    const local = shop && shop !== 'spring';
    const list = local ? G.house.SHOP_FORMS.filter((f) => reg(f) === shop) : G.house.SHOP_FORMS;
    const open = (f) => local || reg(f) === 'spring' || G.house.st.seen.includes(f.id);
    const RN = { spring: '🌸 봄 마을', summer: '☀️ 여름 바닷가', autumn: '🍁 가을 숲', winter: '❄️ 겨울 산' };
    body.append($('div', 'pane-head', local ? `<span>🛋️ ${RN[shop]} 가구 ${list.length}종 · 여기서 본 가구는 땅굴상점 카탈로그로도 주문할 수 있어요 · 내 돈 ${G.fmt.money(G.wallet.get())}</span>` : `<span>🛋️ 가구 ${list.filter(open).length}/${list.length}종 · 지역 가판대에서 구경한 가구도 여기서 주문해요 · 내 돈 ${G.fmt.money(G.wallet.get())}</span>`));
    const row = $('div', 'buyrow');
    UI._catCol = UI._catCol || {};
    for (const f of list) {
      const c = UI._catCol[f.id] || 0, price = f.val;
      const card = $('div', 'buycard', `<img src="${G.art.iconURL('furn:' + f.id + '#' + c, 64)}" alt=""><b>${esc(G.items.name('furn:' + f.id, { c }))}</b><small>${G.fmt.money(price)}</small>`);
      if (f.col) {
        const pal = $('div', 'palette');
        G.house.COLS.forEach((hex, k) => { const d = $('button', 'dot' + (k === c ? ' on' : '')); d.style.background = hex; d.title = G.house.COLN[k] || ''; d.onclick = () => { UI._catCol[f.id] = k; G.audio.sfx('tap'); render(); }; pal.append(d); });
        card.append(pal);
      }
      if (!open(f)) { card.classList.add('off'); card.append($('div', 'muted small', `${RN[reg(f)]} 가판대에서 팔아요`)); row.append(card); continue; }
      const b = $('button', 'btn small', '주문');
      b.onclick = () => {
        if (!G.inv.canFit('furn:' + f.id, { c })) { UI.toast('가방이 꽉 찼어요.', { icon: '🎒' }); G.audio.sfx('error'); return; }
        if (!G.wallet.spend(price, 'buy')) { UI.toast('몽이 조금 모자라요.', { icon: '🪙' }); G.audio.sfx('error'); return; }
        G.inv.add('furn:' + f.id, 1, { c }); G.emit('shop:buy', { id: f.id, price }); G.audio.sfx('coin');
        UI.toast(`${G.items.name('furn:' + f.id, { c })}을(를) 주문했어요! 가방에 넣었어요.`, { icon: '📦', ms: 2600 }); render();
      };
      card.append(b); row.append(card);
    }
    body.append(row);
  }
  function dexPane(pane) {
    const kinds = [['bug', '곤충', 'bugs'], ['fish', '물고기', 'fish'], ['sea', '바다', 'sea'], ['fossil', '화석', 'fossils']];
    let k = 'bug';
    const render = () => {
      pane.innerHTML = '';
      const sub = $('div', 'subtabs');
      for (const [id, nm, tb] of kinds) {
        const got = G.data.all(tb).filter((r) => G.collect.has(id, r.ix)).length;
        const b = $('button', 'chip' + (k === id ? ' on' : ''), `${nm} ${got}/${G.data.all(tb).length}`); b.onclick = () => { k = id; G.audio.sfx('tap'); render(); }; sub.append(b);
      }
      pane.append(sub);
      const grid = $('div', 'dex');
      const tb = kinds.find((x) => x[0] === k)[2];
      const info = $('div', 'slot-info', '<span class="muted">지금 있는 지역에서 만날 수 있는 친구는 테두리가 반짝여요.</span>');
      const SM = { spring: [3, 4, 5], summer: [6, 7, 8], autumn: [9, 10, 11], winter: [12, 1, 2] }, SN = { spring: '🌸 봄 마을', summer: '☀️ 여름 바닷가', autumn: '🍁 가을 숲', winter: '❄️ 겨울 산' };
      const live = (r) => (r.cloud ? [] : k === 'bug' || k === 'fish' ? G.eco.regionsOf(r) : k === 'sea' ? G.tide.regionsOf(r) : []);
      const regs = (r) => (r.cloud ? '☁️ 구름섬' : r.high ? '⛰️ 고지대' : live(r).length === 4 ? '어느 마을이나' : live(r).map((q) => SN[q]).join(' · '));
      for (const r of G.data.all(tb)) {
        const has = G.collect.has(k, r.ix);
        const now = live(r).includes(G.world.seasonHere());
        const c = $('button', 'dexcell' + (has ? '' : ' unknown') + (now ? ' now' : ''));
        const id = (k === 'fossil' ? 'fossil:' : k + ':') + r.id;
        const dots = k === 'fossil' || !has ? '' : '<i class="vdots">' + G.VARIANTS.filter((vr) => vr.v !== 3 && vr.v !== 5).map((vr) => `<b class="${G.collect.has(k, r.ix, vr.v) ? 'on' : ''}" title="${vr.name || '일반'}"></b>`).join('') + '</i>';
        c.innerHTML = `<img src="${G.art.iconURL(id, 64)}" alt=""><span>${has ? esc(r.name) : '???'}</span>${dots}`;
        c.onclick = () => {
          G.audio.sfx('tap');
          if (!has) { info.innerHTML = `<b>???</b><br><span class="muted">${k === 'sea' ? '힌트: 썰물 때 해변의 조수 웅덩이' : r.loc ? '힌트: ' + ({ flower: '꽃 근처', air: '풀밭 하늘', ground: '땅 위', rock: '돌 옆', tree: '나무 줄기', water: '물가', lamp: '밤의 가로등', surface: '연못·강 물 위', river: '강', pond: '연못', sea: '바다' })[r.loc] : '땅속 어딘가'}${r.hours ? ' · ' + hoursText(r.hours) : ''}${regs(r) ? '<br>사는 곳: ' + regs(r) : ''}</span>`; return; }
          const best = G.collect.best(k, r.ix);
          const vlist = k === 'fossil' ? '' : '<br><span class="muted small">변이: ' + G.VARIANTS.filter((vr) => vr.v !== 3 && vr.v !== 5).map((vr) => (G.collect.has(k, r.ix, vr.v) ? '●' : '○') + (vr.name || '일반')).join(' ') + '</span>';
          info.innerHTML = `<b>${esc(r.name)}</b>${r.tier ? ' ' + '★'.repeat(r.tier) : ''}<br><span class="muted">${k === 'sea' ? regs(r) + ' · 썰물 때' : r.hours ? regs(r) + ' · ' + hoursText(r.hours) : '화석'}${best ? ' · 최고 기록 ' + best + 'cm' : ''}</span>${vlist}`;
        };
        grid.append(c);
      }
      pane.append(grid, info);
    };
    render();
  }
  function monthsText(ms) { if (ms.length === 12) return '일 년 내내'; return ms.join('·') + '월'; }
  function hoursText(hs) { if (hs.length === 1 && hs[0][0] === 0 && hs[0][1] === 24) return '하루 종일'; return hs.map(([a, b]) => `${a}~${b}시`).join(', ').replace('24~', '').replace(/, 0~/, '~'); }

  function folkPane(pane) {
    pane.append($('div', 'pane-head', '<span>몽글숲 이웃들 — 매일 말을 걸면 조금씩 친해져요</span>'));
    const list = $('div', 'folk');
    for (const [id, v] of Object.entries(G.npc.VILLAGERS)) {
      const s = G.npc.st[id] || {}, met = !!s.met, lv = G.npc.level(id);
      const card = $('div', 'folkcard' + (met ? '' : ' unknown'));
      let pic;
      if (G.art.ILLU.includes(id) && G.settings.get('illu') !== false) { pic = document.createElement('img'); pic.className = 'folkpic illu'; pic.src = G.art.illuURL(id, true); pic.alt = v.name; }
      else {
        pic = document.createElement('canvas'); pic.width = pic.height = 120; pic.className = 'folkpic';
        const g = pic.getContext('2d'); g.setTransform(2.2, 0, 0, 2.2, 60, 112);
        G.art.actor.draw(g, { species: v.species, look: v.look, x: 0, y: 0, dir: 0, seed: 1, blinkAt: 1e9, id: 'none' }, 1);
      }
      const hearts = met ? '<span class="hearts">' + '♥'.repeat(lv) + '<i>' + '♥'.repeat(4 - lv) + '</i></span>' : '';
      const info = $('div', 'folkinfo', met
        ? `<b>${esc(v.name)}</b> ${hearts}<br><span class="muted small">${v.pers} · 입버릇 「${v.catch}」 · 생일 ${+v.bday.slice(0, 2)}월 ${+v.bday.slice(3)}일${G.story ? ` · 이야기 ${G.story.progress(id)}/4` : ''}</span><br><span class="muted small">좋아하는 것: ${(s.favKnown || []).length ? s.favKnown.map((f) => esc(G.items.name(f))).join(', ') : (lv >= 2 ? esc(G.npc.FAV[id].filter((f) => !f.startsWith('cat:')).map((f) => G.items.name(f))[0] || '?') + '…?' : '선물해 보면 알 수 있어요')}</span><br><span class="muted small">지금: ${({ home: '집 근처', plaza: '광장', oak: '할아버지 참나무', pond: '연못가', river: '강가', beach: '바닷가', garden: '꽃밭', sleep: '쿨쿨 자는 중' })[(G.npc.get(id) && G.npc.activity(G.npc.get(id)) || {}).act] || '?'}</span>`
        : `<b>???</b><br><span class="muted small">아직 인사하지 못한 이웃이에요.</span>`);
      card.append(pic, info); list.append(card);
    }
    pane.append(list);
  }

  // ⭐ 성장: 숙련도 다섯 갈래 + 몽글 별
  function growPane(pane, close) {
    const S = G.skills; if (!S) return;
    pane.append($('div', 'muted small', `하면 할수록 손이 익어요. 5레벨마다 축하 선물! (레벨 합 ${S.totalLv()}/${S.DEF.length * S.MAX})`));
    for (const d of S.DEF) {
      const lv = S.lv(d.id), max = lv >= S.MAX, need = S.need(lv), xp = S.xp(d.id);
      const row = $('div', 'goalrow skrow');
      row.innerHTML = `<div class="gr-top"><b></b><span>Lv.${lv}${max ? ' MAX' : ''}</span></div><div class="gbar"><i style="width:${max ? 100 : Math.min(100, xp / need * 100).toFixed(1)}%"></i></div><div class="gr-sub muted small"></div>`;
      row.querySelector('b').textContent = `${d.icon} ${d.name} · ${S.title(d.id)}`;
      row.querySelector('.gr-sub').textContent = `${S.perk(d.id)}${max ? '' : ` · 다음 레벨까지 ${G.fmt.num(need - xp)}`}`;
      pane.append(row);
    }
    if (G.quests) {
      const q = $('div', 'goalrow'); q.innerHTML = `<div class="gr-top"><b>⭐ 몽글 별</b><span>${G.quests.stars()}개</span></div><div class="muted small">광장 의뢰판에서 이웃 부탁을 들어주면 받아요. 별 가게에서 미끼·꿀 향수·행운·비료·옷으로 바꿀 수 있어요.</div>`;
      pane.append(q);
    }
  }
  // 14차 회의: 마을 이야기 — 2×2 마을 카드(아이콘·n/5·점·지금 단계), 누르면 5단계 상세 + 여기로 가기
  let rqOpen = null;
  function townCards(pane) {
    const R = G.rq; if (!R || !G.world.map) return;
    pane.append($('div', 'pane-head', `<span>🗺️ 마을 이야기 · 🎖️ 명예 주민 ${R.honorCount()}/4</span>`));
    const grid = $('div', 'towngrid');
    for (const q of R.ORDER) {
      const open = R.isOpen(q), n = R.done(q), cur = R.current(q), honor = !!R.st.honor[q], here = G.world.seasonHere() === q;
      const prev = R.ORDER[R.ORDER.indexOf(q) - 1];
      const line = honor ? '🎖️ 명예 주민' : !open ? `🔒 ${R.SHORT[prev]} 3단계·${({ summer: 3, autumn: 5, winter: 7 })[q]}일째에 열려요` : cur ? cur.text : '';
      const c = $('button', 'towncard' + (honor ? ' done' : '') + (!open ? ' locked' : '') + (rqOpen === q ? ' sel' : '') + (here && open && !honor ? ' here' : ''),
        `<span class="ti">${R.ICON[q]}</span><b>${R.NAME[q]}</b><span class="tn">${open ? n + '/5' : ''}</span><span class="dots">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span><small></small>`);
      c.querySelector('small').textContent = line;
      c.onclick = () => { G.audio.sfx('tap'); rqOpen = rqOpen === q ? null : q; const sc = pane.scrollTop; todoPane(pane); pane.scrollTop = sc; };
      grid.append(c);
    }
    pane.append(grid);
    if (rqOpen && R.isOpen(rqOpen)) {
      const q = rqOpen, box = $('div', 'todo');
      for (const s of R.steps(q)) box.append($('div', 'card' + (s.ok ? ' done' : ''), `<span class="chk">${s.ok ? '✔' : ''}</span>${esc(s.text)} <small class="muted">(${Math.min(s.cur, s.need)}/${s.need})</small>`));
      const go = $('button', 'btn small', '🚶 여기로 가기'); go.onclick = () => { const a = R.anchor(q), T = G.C.TILE; if (a && G.game.autoGo(a.x / T, a.y / T, R.NAME[q])) { G.ui.open.close(); } else UI.toast('거기로 가는 길을 찾지 못했어요.', { icon: '🚧' }); };
      box.append(go); pane.append(box);
    }
  }
  function todoPane(pane) {
    pane.innerHTML = '';
    if (G.goals) { const gb = $('button', 'btn small', '🎯 큰 목표 한눈에 보기'); gb.onclick = () => { G.ui.open.close(); setTimeout(() => G.goals.open(), 50); }; pane.append(gb); }
    townCards(pane);
    // 등불 (메타 목표)
    const lit = G.lantern.count(), next = lit + 1;
    pane.append($('div', 'pane-head', lit >= 10 ? '<span>🏮 등불 10/10 — 큰솜이가 깨어났어요!</span>' : `<span>🏮 등불 ${lit}/10 — 다음: ${next}번 기둥</span>`));
    const lb = $('div', 'todo');
    for (const c of G.lantern.conds(next)) lb.append($('div', 'card' + (c.ok ? ' done' : ''), `<span class="chk">${c.ok ? '✔' : ''}</span>${esc(c.text)} <small class="muted">(${G.fmt.num(Math.min(c.cur, c.need))}/${G.fmt.num(c.need)})</small>`));
    pane.append(lb);
    if (G.lantern.st.pages) { const bb = $('button', 'btn small ghost', '📖 큰솜이 그림책 보기'); bb.onclick = () => { G.ui.open.close(); setTimeout(() => G.lantern.book(), 50); }; pane.append(bb); }
    const rq = G.requests.st;
    if (rq.day === G.time.day() && rq.list.length) {
      pane.append($('div', 'pane-head', `<span>오늘의 부탁 (${rq.list.filter((r) => r.state === 'done').length}/${rq.list.length}) — 머리 위 「!」인 이웃에게 말을 걸어요</span>`));
      const box = $('div', 'todo');
      for (const r of rq.list) {
        const nm = G.npc.VILLAGERS[r.who].name, done = r.state === 'done';
        const txt = r.state === 'new' ? `${nm}에게 무슨 부탁이 있대요` : `${nm}: ${G.requests.whatText(r)}`;
        box.append($('div', 'card' + (done ? ' done' : ''), `<span class="chk">${done ? '✔' : ''}</span>${esc(txt)} <small class="muted">· ${G.fmt.money(r.reward)}</small>`));
      }
      pane.append(box);
    }
    pane.append($('div', 'pane-head', `<span>첫날 할 일 — 순서는 자유! (${G.quest.doneCount()}/${G.quest.CARDS.length})</span>`));
    const list = $('div', 'todo');
    for (const c of G.quest.CARDS) {
      const done = G.quest.isDone(c.id);
      const pr = c.count && !done ? ` (${G.quest.st.prog[c.id] || 0}/${c.count})` : '';
      list.append($('div', 'card' + (done ? ' done' : ''), `<span class="chk">${done ? '✔' : ''}</span>${esc(c.text)}${pr}`));
    }
    pane.append(list);
    if (G.quest.st.stamped) pane.append($('div', 'stamp', '🌟 반짝 도장 — 콩알: "오늘 멋졌어!"'));
    const tr = G.market.trend();
    pane.append($('div', 'muted small', `오늘의 유행 바람: 「${tr.name}」 (가판대에서 조금 더 쳐 줘요)`));
  }

  // ---------- 앱 설치 (PWA) ----------
  let installEvt = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
  addEventListener('appinstalled', () => { installEvt = null; UI.toast('홈 화면에 설치됐어요! 이제 앱처럼 열 수 있어요.', { icon: '📱' }); });
  UI.installed = () => (typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  UI.install = async () => {
    if (installEvt) { const e = installEvt; installEvt = null; e.prompt(); try { await e.userChoice; } catch (_) { /* 닫음 */ } return; }
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const steps = ios
      ? ['사파리에서 이 게임을 열어 주세요. (카카오톡·네이버 앱 안에서 열었다면 오른쪽 아래 ⋯ → 「Safari로 열기」)', '화면 아래 <b>공유 버튼</b> <span class="ibox">□↑</span> 을 눌러요.', '목록을 내려서 <b>「홈 화면에 추가」</b>를 눌러요.', '오른쪽 위 <b>「추가」</b>를 누르면 끝! 홈 화면의 몽글숲 아이콘으로 열어요.']
      : /Android/.test(ua)
        ? ['크롬에서 이 게임을 열어 주세요. (카카오톡 안이라면 ⋮ → 「다른 브라우저로 열기」)', '오른쪽 위 <b>⋮</b> 메뉴를 눌러요.', '<b>「앱 설치」</b> 또는 <b>「홈 화면에 추가」</b>를 눌러요.', '「설치」를 누르면 끝! 앱 목록의 몽글숲 아이콘으로 열어요.']
        : ['크롬이나 엣지에서 이 게임을 열어 주세요.', '주소창 오른쪽의 <b>설치 아이콘</b>(모니터에 ↓)을 누르거나, ⋮ 메뉴 → <b>「앱 설치」</b>를 눌러요.', '「설치」를 누르면 바탕화면·시작 메뉴에서 열 수 있어요.'];
    UI.modal('홈 화면에 설치하기', (body) => {
      const ol = $('ol', 'installsteps'); for (const t of steps) ol.append($('li', null, t)); body.append(ol);
      body.append($('div', 'muted small', '설치해도 새 버전은 열 때마다 자동으로 받아요.' + (ios ? ' 아이폰은 홈 화면 앱과 사파리가 저장 공간을 따로 써요. 앱에서 <b>로그인</b>하면 내 마을을 그대로 불러와요.' : '')));
    });
  };
  function setPane(pane) {
    pane.dataset.settings = '1'; pane.innerHTML = '';
    const row = (label, el) => { const r = $('label', 'setrow', `<span>${label}</span>`); r.append(el); return r; };
    const slider = (key) => { const s = $('input'); s.type = 'range'; s.min = 0; s.max = 1; s.step = 0.05; s.value = G.settings.get(key); s.oninput = () => G.settings.set(key, +s.value); return s; };
    const me = $('button', 'btn', '👕 내 이름·모습 바꾸기'); me.onclick = () => { G.audio.sfx('tap'); UI._nbShow && UI._nbShow('me'); };
    pane.append(me);
    // 📱 홈 화면에 설치 (이미 앱으로 열었으면 숨김)
    if (!UI.installed()) { const ib = $('button', 'btn', '📱 홈 화면에 설치하기'); ib.style.marginTop = '8px'; ib.onclick = () => { G.audio.sfx('tap'); UI.install(); }; pane.append(ib); }
    pane.append(row('배경 음악', slider('bgm')), row('효과음', slider('sfx')), row('목소리', slider('voice')));
    const sp = $('select'); [['느리게', 22], ['보통', 32], ['빠르게', 50], ['즉시', 999]].forEach(([n, v]) => { const o = $('option', null, n); o.value = v; if (G.settings.get('textSpeed') === v) o.selected = true; sp.append(o); });
    sp.onchange = () => G.settings.set('textSpeed', +sp.value);
    pane.append(row('글자 속도', sp));
    const ck = $('input'); ck.type = 'checkbox'; ck.checked = G.settings.get('cookSkip') !== true; ck.onchange = () => G.settings.set('cookSkip', !ck.checked);
    pane.append(row('요리하는 장면 보기', ck));
    const vw = $('select'); [['가까이', 0.87], ['보통', 1], ['멀리', 1.15]].forEach(([n, v]) => { const o = $('option', null, n); o.value = v; if (G.settings.get('view') === v) o.selected = true; vw.append(o); });
    vw.onchange = () => { G.settings.set('view', +vw.value); G.game.resize(); };
    pane.append(row('시야', vw));
    const vb = $('input'); vb.type = 'checkbox'; vb.checked = !!G.settings.get('vibrate'); vb.onchange = () => G.settings.set('vibrate', vb.checked);
    pane.append(row('진동', vb));

    // 저장은 자동 (오너: 이게 있어야 돼? → 안내 한 줄만, 백업·초기화는 「고급」 안에 접어 둔다)
    const box = $('div', 'savebox');
    box.append($('div', 'muted small', G.cloud.view().configured ? '☁️ 자동으로 저장되고, 계정에 연결하면 서버에도 저절로 올라가요.' : '💾 자동으로 저장돼요.'));
    const adv = $('details', 'advsave'); adv.append($('summary', null, '🛠 고급'));
    const b4 = $('button', 'btn small ghost danger', '🗑 캐릭터 삭제하기'); b4.onclick = async () => {
      const online = G.cloud.view().user;
      if (!(await UI.confirm(`「${G.player.name}」 캐릭터와 「${G.player.town}」 마을을 지우고 새 캐릭터를 만들까요?${online ? ' 계정(서버)에 저장된 마을도 함께 지워져요.' : ''}`, '지울래요', '아니요'))) return;
      if (!(await UI.confirm('정말요? 지운 캐릭터는 되돌릴 수 없어요.', '정말 지울래요', '그만둘래요'))) return;
      try { await G.cloud.deleteVillage(); } catch (e) { UI.toast('서버 마을을 지우지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.', { icon: '⚠️' }); return; }
      G.save.wipe(); location.reload();
    };
    const r1 = $('div', 'row wrap'); r1.append(b4); adv.append(r1);
    box.append(adv);
    pane.append(box);
    pane.append(cloudBox());
    if (G.cloud.isAdmin && G.cloud.isAdmin()) {
      const ab = $('div', 'savebox'); ab.append($('div', 'pane-head', '<span>👑 관리자</span>'));
      const r = $('div', 'row wrap');
      const b1 = $('button', 'btn small', '💰 1,000만 몽'); b1.onclick = () => { G.admin.money(); G.audio.sfx('coin'); UI.toast('1,000만 몽을 넣었어요!', { icon: '👑' }); };
      const b2 = $('button', 'btn small', '🧰 도구·업그레이드 전부'); b2.onclick = () => { G.admin.tools(); G.save.now('admin'); UI.toast('도구를 전부 챙겼어요!', { icon: '👑' }); };
      const b3 = $('button', 'btn small', '📦 보관함에 물건 가득'); b3.onclick = () => { G.admin.items(); G.save.now('admin'); UI.toast('집 보관함에 가구·재료·씨앗을 넣었어요!', { icon: '👑' }); };
      const b4 = $('button', 'btn small', '🦴 화석 전부 기증'); b4.onclick = () => { G.admin.fossils(); G.save.now('admin'); UI.toast('화석 48종을 박물관에 전부 기증했어요! 박사님께 골격 복원을 부탁해 보세요.', { icon: '👑' }); };
      const b5 = $('button', 'btn small', '🧹 화석 전부 비우기'); b5.onclick = async () => { if (await UI.choose({ who: 'sys', text: '박물관·도감의 화석 48종과 공룡 골격 복원을 모두 비울까요? (테스트용)' }, ['그만둘래요', '🧹 비우기']) !== 1) return; G.admin.fossilsReset(); G.save.now('admin'); UI.toast('화석을 전부 비웠어요. 처음부터 다시 모아 보세요!', { icon: '👑' }); };
      const b6 = $('button', 'btn small', '🎒 공룡 화석 가방에'); b6.onclick = () => { const left = G.admin.dinoParts(); G.save.now('admin'); UI.toast(left ? `공룡 화석을 가방에 넣었어요. 가방이 차서 ${left}개는 못 넣었어요.` : '공룡 화석 24조각을 가방에 넣었어요! 박사님께 기증해 보세요.', { icon: '👑' }); };
      r.append(b1, b2, b3, b4, b5, b6); ab.append(r); pane.append(ab);
    }
    pane.append($('div', 'muted small', `몽글숲 이야기 ${G.VERSION} · 키보드: 방향키/WASD 이동, Shift 달리기, C 살금, Space 행동, Q 도구, Tab 내 정보, I 가방, K 도감, J 할 일, N 이웃, M 지도`));
  }

  function cloudSummary(s, title) {
    const d = $('div', 'cloudsave');
    const when = s.savedAt ? new Date(s.savedAt).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' }) : '시간 정보 없음';
    d.innerHTML = `<b>${esc(title)}</b><span>「${esc(s.town || '?')}」 ${esc(s.name || '?')}</span><small>${G.fmt.money(s.money || 0)} · 도감 ${s.dex || 0}종 · ${s.playDays || 0}일 플레이</small><small>${esc(when)}</small>`;
    return d;
  }
  function cloudBox() {
    const s = G.cloud.view(), box = $('div', 'savebox cloudbox');
    box.append($('div', 'cloudhead', '<b>☁️ 계정 연결</b><span class="freebadge">무료</span>'));
    if (!s.configured) {
      box.append($('div', 'muted small', 'Firebase 무료 설정을 마치면 PC와 폰에서 같은 마을을 이어 할 수 있어요. 지금 세이브는 기존처럼 이 기기에 안전하게 저장돼요.'));
      return box;
    }
    if (s.phase === 'offline') {
      box.append($('div', 'muted small', '지금은 인터넷에 연결되지 않아 계정 기능을 쉬고 있어요. 게임과 저장은 이 기기에서 그대로 돼요.'));
      const b = $('button', 'btn small ghost', '다시 연결해 보기'); b.onclick = () => G.cloud.retry(); box.append(b); return box;
    }
    if (s.phase === 'signed-out' || s.phase === 'kicked') {
      if (s.phase === 'kicked') box.append($('div', 'cloudwarn', '<b>다른 기기에서 접속해서 로그아웃됐어요</b><span>여기서 이어 하려면 다시 로그인해 주세요.</span>'));
      box.append($('div', 'muted small', '아이디 계정을 만들거나 로그인하면 현재 마을을 서버에 보관하고 PC와 폰에서 이어 할 수 있어요. 실제 이메일은 받지 않아요.'));
      if (s.error) box.append($('div', 'cloud-error small', esc(s.error)));
      const login = $('button', 'btn', '로그인'); login.onclick = () => UI.account('login');
      const signup = $('button', 'btn ghost', '회원가입'); signup.onclick = () => UI.account('signup');
      const r = $('div', 'row wrap'); r.append(login, signup); box.append(r); return box;
    }
    if (s.phase === 'error') {
      box.append($('div', 'cloud-error small', esc(s.error || '계정 연결을 확인해 주세요.')));
      if (!s.user) {
        const login = $('button', 'btn', '로그인 다시 하기'); login.onclick = () => UI.account('login'); box.append(login); return box;
      }
      const b = $('button', 'btn ghost', '다시 확인'); b.onclick = () => G.cloud.retry(); box.append(b);
    }
    const busy = { loading: '클라우드 기능을 준비하는 중…', checking: '서버 마을을 확인하는 중…', registering: '계정을 만드는 중…', 'signing-in': '로그인 중…', 'linking-google': 'Google 계정을 연결하는 중…', redirecting: '로그인 화면으로 이동하는 중…', syncing: '마을을 안전하게 동기화하는 중…', reloading: '서버 마을을 적용하는 중…', ready: '동기화를 준비하는 중…' };
    if (busy[s.phase]) box.append($('div', 'cloudstatus', `<span class="cloudspin">☁️</span>${busy[s.phase]}`));
    if (s.user) box.append($('div', 'clouduser', `<b>${esc(G.player.name || '우편지기')}</b><small>계정 연결됨 · 다른 사람에게는 캐릭터 이름만 보여요</small>`));
    if (s.phase === 'waiting-local') box.append($('div', 'muted small', '계정이 연결됐어요. 마을 만들기를 마치면 첫 세이브를 자동으로 서버에 올려요.'));
    if (s.phase === 'synced') {
      const when = s.lastSyncAt ? new Date(s.lastSyncAt).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' }) : '방금';
      box.append($('div', 'cloud-ok small', `✓ 동기화됨 · ${esc(when)}`));
    }
    if (s.user && !s.user.hasGoogle && !['linking-google', 'redirecting'].includes(s.phase)) {
      const google = $('button', 'btn small ghost', 'Google 계정 연결 (선택)'); google.onclick = () => G.cloud.linkGoogle(); box.append(google);
      box.append($('div', 'muted small', '연결하면 다음부터 Google로도 로그인할 수 있어요. Google 정보는 다른 이용자에게 보이지 않아요.'));
    } else if (s.user && s.user.hasGoogle) box.append($('div', 'cloud-ok small', '✓ Google 계정도 연결됨'));
    if (s.phase === 'conflict' && s.conflict) {
      box.append($('div', 'cloudwarn', '<b>두 기기에서 마을이 달라졌어요</b><span>자동으로 덮어쓰지 않았어요. 계속 사용할 저장을 골라 주세요.</span>'));
      const choices = $('div', 'cloudchoices'); choices.append(cloudSummary(s.conflict.local, '이 기기'), cloudSummary(s.conflict.remote, '서버'));
      const local = $('button', 'btn', '이 기기 마을 유지'); local.onclick = async () => {
        if (await UI.confirm('서버 저장을 이 기기의 마을로 바꿀까요? 기존 서버 저장은 이 기기에 복구용으로 남겨 둘게요.', '이 기기로 바꿀래요', '취소')) G.cloud.resolve('local');
      };
      const remote = $('button', 'btn ghost', '서버 마을 불러오기'); remote.onclick = async () => {
        if (await UI.confirm('서버 마을을 이 기기에 불러올까요? 현재 마을은 이 기기에 복구용으로 남겨 둘게요.', '서버 마을 불러오기', '취소')) G.cloud.resolve('remote');
      };
      const actions = $('div', 'row wrap'); actions.append(local, remote); box.append(choices, actions);
    }
    if (s.backup) {
      const restore = $('button', 'btn small ghost', '이전 저장 복구'); restore.onclick = async () => {
        const x = s.backup.summary;
        if (await UI.confirm(`복구용으로 남겨 둔 「${x.town || '?'}」 ${x.name || '?'} 저장을 불러올까요?`, '복구할래요', '취소')) G.cloud.restoreBackup();
      }; box.append(restore);
    }
    if (s.user && !['signing-in', 'redirecting'].includes(s.phase)) {
      // 로그아웃 = 서버에 마지막 저장 → 이 기기의 마을은 지운다(오너 요청: 로그아웃해도 데이터가 남아 있으면 이상하다)
      const out = $('button', 'btn small ghost', '로그아웃'); out.onclick = async () => {
        if (!(await UI.confirm('로그아웃할까요? 마을을 계정(서버)에 저장한 뒤, 이 기기에서는 지워요. 다시 로그인하면 그대로 돌아와요.', '로그아웃', '취소'))) return;
        out.disabled = true; out.textContent = '저장하는 중…';
        const r = await G.cloud.logoutClear(false);
        if (!r.ok) {
          if (await UI.confirm('서버에 마지막 저장을 하지 못했어요(인터넷 확인). 그래도 이 기기에서 지우고 로그아웃할까요? 마지막 진행 일부가 사라질 수 있어요.', '그래도 로그아웃', '취소')) await G.cloud.logoutClear(true);
          else { out.disabled = false; out.textContent = '로그아웃'; }
        }
      }; box.append(out);
    }
    return box;
  }

  function exportSave() {
    const str = G.save.exportString();
    G.settings.set('lastExport', Date.now());
    const m = G.player.name || '우편지기', town = G.player.town || '몽글숲';
    const d = new Date(); const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const fname = `몽글숲_${town}_${ds}.mgsave`;
    const pane = UI.open.body.querySelector('.pane');
    const box = $('div', 'exportbox');
    const ta = $('textarea'); ta.value = str; ta.readOnly = true; ta.rows = 4;
    const row = $('div', 'row wrap');
    const cp = $('button', 'btn', '복사'); cp.onclick = async () => { try { await navigator.clipboard.writeText(str); UI.toast('복사했어요!', { icon: '📋' }); } catch (e) { ta.select(); document.execCommand && document.execCommand('copy'); UI.toast('복사했어요!', { icon: '📋' }); } };
    const dl = $('button', 'btn', '파일로 저장'); dl.onclick = async () => {
      const blob = new Blob([str], { type: 'text/plain' });
      try { if (navigator.canShare && navigator.canShare({ files: [new File([blob], fname)] }) && /iPhone|iPad/.test(navigator.userAgent)) { await navigator.share({ files: [new File([blob], fname)] }); return; } } catch (e) { /* 공유 취소 */ }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    row.append(cp, dl); box.append($('div', 'muted small', `${m} · ${town} 세이브 문자열`), ta, row);
    pane.append(box); ta.scrollIntoView({ block: 'nearest' });
  }
  function importSave() {
    const pane = UI.open.body.querySelector('.pane');
    const box = $('div', 'exportbox');
    const ta = $('textarea'); ta.placeholder = 'MG1:로 시작하는 문자열을 붙여 넣거나 파일을 고르세요'; ta.rows = 4;
    const file = $('input'); file.type = 'file'; file.accept = '.mgsave,.txt';
    file.onchange = async () => { if (file.files[0]) ta.value = (await file.files[0].text()).trim(); };
    const go = $('button', 'btn', '불러오기');
    go.onclick = async () => {
      const r = G.save.parseImport(ta.value);
      if (!r.ok) { UI.toast(r.err, { icon: '⚠️' }); G.audio.sfx('error'); return; }
      const s = r.summary;
      if (!(await UI.confirm(`「${s.town || '?'}」 마을의 ${s.name || '?'} · ${G.fmt.money(s.money)} · 도감 ${s.dex}종. 지금 마을 대신 불러올까요?`, '불러올래요', '아니요'))) return;
      if (!(await UI.confirm('지금 마을은 덮어써져요. 먼저 내보내기를 해 둘까요?', '그냥 불러오기', '취소'))) return;
      const res = G.save.importEnv(r.env);
      if (res.ok) location.reload();
    };
    const row = $('div', 'row wrap'); row.append(file, go);
    box.append(ta, row); pane.append(box);
  }

  // ---------- 상점 (가판대) ----------
  // 13차 회의 4단계: 가판대마다 다른 물건 (봄 마을 땅굴상점 + 여름·가을·겨울 무인 가판대)
  const SHOP_TITLE = { spring: '땅굴상점 가판대', summer: '☀️ 여름 바닷가 가판대', autumn: '🍁 가을 숲 가판대', winter: '❄️ 겨울 산 가판대' };
  UI.shop = (shop = 'spring') => {
    G.market.region = shop === 'spring' ? null : shop;
    if (shop !== 'spring' && G.shop.FURN_REGION) for (const id of G.shop.FURN_REGION[shop]) G.house.see(id); // 구경하면 카탈로그로도 주문
    const pr = UI._shopModal(shop); pr.then(() => { G.market.region = null; }); return pr;
  };
  UI._shopModal = (shop) => UI.modal(SHOP_TITLE[shop] || SHOP_TITLE.spring, (body, close) => {
    let updTotal = () => {};
    const sel = new Map(); // 칸 → 팔 개수 (오너: 겹친 칸을 누르면 전부 팔려서 곤란 → 개수 고르기)
    const tr = G.market.trend();
    const groups = { tool: '도구·확장', seed: '씨앗', recipe: '📖 요리법', animal: '목장', valuable: '귀중품', ...G.shop.WARDROBE }; // 가구는 카탈로그로 합침 (오너: 둘이 뭐가 달라?)
    const groupOf = (e) => {
      if (e.kind === 'pk' || e.kind === 'look') return e.part;
      if (e.kind === 'pen') return 'animal';
      return ['up', 'own', 'plot', 'bag'].includes(e.kind) ? 'tool' : e.kind;
    };
    let buyGroup = shop === 'spring' ? 'tool' : 'seed', sellGroup = 'all';
    const render = () => {
      body.innerHTML = '';
      // 사기/팔기 탭 (7차 회의: 폰에서 사는 칸이 한참 아래에 있어 안 보였다)
      const tabs = $('div', 'subtabs shoptabs');
      const sellable = G.inv.slots.filter((x) => G.items.sellPrice(x.id, x.x)).length;
      const tab = UI._shopTab || (sellable ? 'sell' : 'buy');
      for (const [id, nm] of [['sell', `💰 팔기 (${sellable})`], ['buy', '🛒 사기'], ['cat', shop === 'spring' ? '📖 카탈로그' : '🛋️ 가구']]) {
        const b = $('button', 'tab' + (tab === id ? ' on' : ''), nm); b.onclick = () => { UI._shopTab = id; G.audio.sfx('tap'); render(); body.scrollTop = 0; }; tabs.append(b);
      }
      body.append(tabs);
      const stock = G.shop.stock(undefined, shop);
      if (!stock.some((e) => groupOf(e) === buyGroup)) { const g0 = Object.keys(groups).find((g) => stock.some((e) => groupOf(e) === g)); if (g0) buyGroup = g0; }
      if (tab === 'sell') {
        // 오너: 팔기도 정렬이 안 돼서 보기 힘들다 → 사기처럼 종류 칩 + 보는 순서(가방과 같은 설정)
        const valuables = G.inv.slots.filter((s) => isValuable(s) && G.items.sellPrice(s.id, s.x));
        const inGroup = (s) => sellGroup === 'all' || (sellGroup === 'valuable' ? isValuable(s) : catOf(s.id) === sellGroup && !isValuable(s));
        const items = sellGroup === 'valuable' ? valuables : G.inv.slots.filter(inGroup);
        const chips = catChips(sellGroup, G.inv.slots.filter((s) => !isValuable(s)), (k) => { sellGroup = k; render(); body.scrollTop = 0; });
        if (valuables.length) { const vb = $('button', 'chip' + (sellGroup === 'valuable' ? ' on' : ''), `💎 귀중품 <small>${valuables.length}</small>`); vb.onclick = () => { G.audio.sfx('tap'); sellGroup = 'valuable'; render(); body.scrollTop = 0; }; chips.append(vb); }
        body.append(chips);
        const heading = sellGroup === 'valuable' ? '귀중품은 산 값 그대로 팔 수 있어요.' : `유행 바람: 「${tr.name}」 +20%` + (shop !== 'spring' ? ` · ${({ summer: '☀️ 여름', autumn: '🍁 가을', winter: '❄️ 겨울' })[shop]} 특산물 +30%` : '');
        const head = $('div', 'pane-head', `<span>${heading}</span>`);
        const hb = $('div', 'row'); hb.style.gap = '6px';
        if (sellGroup !== 'valuable') hb.append(sortSelect(G.settings.get('bagSort') || 'cat', () => render()));
        if (items.some((s) => G.items.sellPrice(s.id, s.x))) {
          const all = $('button', 'btn small ghost', '모두 고르기');
          all.onclick = () => { for (const s of items) if (G.items.sellPrice(s.id, s.x)) sel.set(s, s.n); render(); };
          hb.append(all);
        }
        head.append(hb);
        body.append(head);
        const toggle = (s) => {
          if (!G.items.sellPrice(s.id, s.x)) { UI.toast('그건 팔 수 없어요.', { icon: '✉️' }); return; }
          if (sel.has(s)) sel.delete(s); else sel.set(s, s.n);
          G.audio.sfx('tap'); render();
        };
        if (sellGroup === 'valuable') {
          body.append(valuableCards(valuables, toggle, sel));
        } else {
          const selectedSlots = new Set(G.inv.slots.flatMap((s, i) => sel.has(s) ? [i] : []));
          body.append(slotGrid((_, s) => toggle(s), selectedSlots, true, { mode: G.settings.get('bagSort') || 'cat', keep: inGroup, dim: (s) => !G.items.sellPrice(s.id, s.x) }));
        }
        const total = G.inv.slots.reduce((sum, s) => sel.has(s) ? sum + G.items.sellPrice(s.id, s.x) * Math.min(s.n, sel.get(s)) : sum, 0);
        // 여러 개 겹친 칸은 몇 개 팔지 고른다 (박물관에 낼 하나는 남기기 등)
        const multi = [...sel.keys()].filter((s) => s.n > 1 && G.inv.slots.includes(s));
        if (multi.length) {
          const qbox = $('div', 'qtybox');
          for (const s of multi) {
            const k = Math.min(s.n, sel.get(s)), row = $('div', 'qtyrow');
            row.innerHTML = `<img src="${G.art.iconURL(G.items.icon(s.id, s.x), 64)}" alt=""><span class="qn"></span>`;
            row.querySelector('.qn').textContent = G.items.name(s.id, s.x);
            row.append(qtyControl(s.n, k, (n) => { sel.set(s, n); updTotal(); }, { keepOne: true }));
            qbox.append(row);
          }
          body.append(qbox); qbox.classList.add('dockq');
        }
        const foot = $('div', 'shopfoot');
        const sb = $('button', 'btn big' + (total ? '' : ' off'), total ? `${G.fmt.money(total)}에 팔기` : '팔 물건을 골라요');
        sb.disabled = !total;
        updTotal = () => { const t = G.inv.slots.reduce((sum, s) => sel.has(s) ? sum + G.items.sellPrice(s.id, s.x) * Math.min(s.n, sel.get(s)) : sum, 0); sb.textContent = t ? `${G.fmt.money(t)}에 팔기` : '팔 물건을 골라요'; sb.disabled = !t; sb.classList.toggle('off', !t); };
        sb.onclick = () => {
          const selectedSlots = G.inv.slots.flatMap((s, i) => sel.has(s) ? [[i, Math.min(s.n, sel.get(s))]] : []);
          const got = G.market.sell(selectedSlots);
          sel.clear();
          if (got) {
            G.audio.sfx('coin');
            const t2 = G.lines('tosil', 'sold');
            UI.toast('토실: ' + G.str(G.u.pick(t2, Math.random()).text, { total: G.fmt.money(got) }), { icon: '🪙', ms: 3200 });
          }
          render();
        };
        foot.append(sb); body.append(foot);
        return;
      }
      // 구매
      const buy = $('div', 'buyrow');
      const categories = $('div', 'subtabs');
      if (tab === 'buy') for (const [id, name] of Object.entries(groups)) {
        if (!stock.some((e) => groupOf(e) === id)) continue;
        const active = id === buyGroup;
        const b = $('button', 'tab' + (active ? ' on' : ''), name);
        b.setAttribute('aria-pressed', String(active));
        b.onclick = () => { buyGroup = id; G.audio.sfx('tap'); render(); body.scrollTop = 0; };
        categories.append(b);
      }
      for (const e of tab === 'buy' ? stock.filter((item) => groupOf(item) === buyGroup) : []) {
        const own = e.kind === 'own' ? true : e.kind === 'recipe' ? G.craft.knows(e.id) : e.kind === 'tool' ? G.player.hasTool(e.id) : e.kind === 'look' || e.kind === 'pk' ? !!(G.player.unlocks || {})[e.key] : G.shop.soldOut(e);
        const ico = e.kind === 'recipe' ? `<img src="${G.art.iconURL('dish:' + e.id, 64)}" alt=""><i class="upmark">📖</i>` : e.kind === 'valuable' ? `<img src="${G.art.iconURL(e.id, 64)}" alt="">` :
          e.kind === 'pk' ? `<span class="lookico">${e.part === 'hat' ? '🎩' : e.part === 'head' ? '💇' : '👕'}</span>` : e.kind === 'look' ? `<span class="lookico">${e.part === 'hat' ? '👒' : '👕'}</span>` : e.kind === 'pen' ? `<span class="lookico">🐑</span><i class="upmark">＋</i>` : e.kind === 'plot' ? `<img src="${G.art.iconURL('seed:carrot', 64)}" alt=""><i class="upmark">＋</i>` : e.kind === 'bag' ? '<span class="lookico">🎒</span><i class="upmark">＋</i>' : e.kind === 'tool' || e.kind === 'up' || e.kind === 'own' ? `<img src="${G.art.iconURL('tool:' + e.id, 64)}" alt="">${e.kind === 'up' ? '<i class="upmark">⬆</i>' : ''}` : e.kind === 'seed' ? `<img src="${G.art.iconURL('seed:' + e.id, 64)}" alt="">` : e.kind === 'animal' ? `<img src="${G.art.iconURL('animal:' + e.id + '~baby', 64)}" alt="">` : `<img src="${G.art.iconURL('furn:' + e.id + '#' + e.c, 64)}" alt="">`;
        const status = !own ? G.fmt.money(e.price) : e.kind === 'furn' ? '다 팔림' : e.kind === 'recipe' ? '배웠어요' : '가지고 있음';
        const detail = e.detail ? `<small>${esc(e.detail)}</small>` : '';
        const b = $('button', 'buycard' + (own ? ' off' : ''), `${ico}<b>${esc(e.name)}</b><small>${status}</small>${detail}`);
        b.disabled = !!own;
        b.onclick = async () => {
          if (own) return;
          const r = G.shop.buy(e);
          if (!r.ok) { G.audio.sfx('error'); UI.toast(r.why, { icon: '🪙' }); return; }
          G.audio.sfx('coin');
          // 사고 나서도 창은 그대로 (계속 살 수 있게). 설명은 알림으로
          const tip = (t, ic, ms) => UI.toast(t, { icon: ic, ms: ms || 3200 });
          if (e.kind === 'animal') { tip(r.first ? `${e.name}가 집 옆 목장에 왔어요! 쓰다듬으면 몇 분 뒤 선물을 줘요.` : `${e.name}가 목장에 도착했어요!`, '🐣', 4000); }
          else if (r.gift) { tip('씨앗 첫 손님 덤으로 물뿌리개를 받았어요! 텃밭은 집 옆에 있어요.', '🚿', 4000); }
          else if (e.kind === 'tool') { G.player.setTool(e.id); tip(e.id === 'axe' ? '도끼를 샀어요! 나무를 찍으면 목재가 나와요.' : e.id === 'can' ? '물뿌리개를 샀어요! 텃밭에 물을 줘요.' : '삽을 샀어요! 땅의 금(✕)을 파 보세요.', '🧰'); }
          else if (e.kind === 'pk') tip(`「${e.name}」을 샀어요! 왼쪽 위 이름표 → 👕에서 꾸며 봐요.`, '👕', 3800);
          else if (e.kind === 'look') tip(`「${e.name}」을 샀어요! 왼쪽 위 이름표 → 👕에서 입어 봐요.`, '👕', 3600);
          else if (e.kind === 'bag') tip(`가방이 ${G.inv.size}칸이 됐어요!`, '🎒');
          else if (e.kind === 'pen') tip(r.moved ? `더 넓은 땅으로 목장을 옮겼어요! 이제 ${r.cap}마리까지 키울 수 있어요. 🗺️ 지도에서 위치를 확인해요.` : r.crowded ? `목장 자리가 늘었어요! 이제 ${r.cap}마리까지 키울 수 있어요. (울타리 둘레가 막혀 크기는 그대로예요)` : `목장이 넓어졌어요! 이제 ${r.cap}마리까지 키울 수 있어요.`, '🐑', 4200);
          else if (e.kind === 'plot') tip(`텃밭이 ${r.n}칸 넓어졌어요! (모두 ${G.farm.st.plots.length}칸)`, '🥕');
          else if (e.kind === 'up' && e.level) { UI.refreshHud(); tip(`${e.name} ${e.level + 1}단계 · ${e.detail}`, '⬆️', 3600); }
          else if (e.kind === 'up') tip('큰 물뿌리개! 주변 5×3 칸에 한 번에 물을 줘요.', '🚿', 3600);
          else if (e.kind === 'seed') tip(`${e.name}를 샀어요! 집 옆 텃밭에 심어요.`, '🌱');
          else if (e.kind === 'recipe') tip(`「${e.name}」을 배웠어요! 작업대·화덕에서 만들 수 있어요.`, '📖', 3600);
          else if (e.kind === 'valuable') tip(`${e.name} 1개를 가방에 넣었어요.`, '✨');
          else tip(`${e.name}을(를) 샀어요! 집에서 꾸미기로 놓아 보세요.`, '🛋️');
          const scroll = body.scrollTop;
          render(); body.scrollTop = scroll;
        };
        buy.append(b);
      }
      if (tab === 'cat') catalogInto(body, render, shop);
      else {
        const heading = '';
        body.append(categories, $('div', 'pane-head', `<span>${heading}내 돈 ${G.fmt.money(G.wallet.get())}</span>`), buy);
        // 오너: 동물 치우려면? → 목장 칸 아래에 내 동물 목록 + 보내기
        if (buyGroup === 'animal' && G.ranch.penAnimals().length) {
          const R = G.ranch, box = $('div', 'myanimals');
          box.append($('div', 'pane-head', `<span>🐾 내 동물 ${R.penAnimals().length} / ${R.capacity()}마리 · 보내면 산 값의 절반을 받아요</span>`));
          for (const a of R.penAnimals()) {
            const k = R.KINDS[a.kind], row = $('div', 'qtyrow');
            row.innerHTML = `<img src="${G.art.iconURL('animal:' + a.kind, 64)}" alt=""><span class="qn"></span>`;
            row.querySelector('.qn').textContent = `${a.name} · ${R.adult(a) ? k.name : k.baby} ${'♥'.repeat(Math.ceil((a.love || 0) / 2))}`;
            const go = $('button', 'btn small ghost', `👋 보내기 (+${G.fmt.money(R.releaseRefund(a))})`);
            go.onclick = async () => {
              if (!(await UI.confirm(`${a.name}를 이웃 마을 목장으로 보낼까요? 되돌릴 수 없어요.`, '보낼래요', '그대로 둘래요'))) return;
              const r = R.release(a.id);
              if (!r.ok) { UI.toast(r.why, { icon: '🐾' }); return; }
              G.audio.sfx('coin'); UI.toast(`${r.name}가 새 목장으로 떠났어요. 고마웠어! (+${G.fmt.money(r.got)})`, { icon: '👋' });
              const sc = body.scrollTop; render(); body.scrollTop = sc;
            };
            row.append(go); box.append(row);
          }
          body.append(box);
        }
      }
    };
    render();
  }, { wide: true, cls: 'shop-sheet' });

  G.modules.add('ui');
})(globalThis.G);
