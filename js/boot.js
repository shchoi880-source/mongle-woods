// 부팅 진입점 (마지막에 로드)
(function (G) {
  'use strict';
  if (typeof document === 'undefined') return;
  // 오너: 예전 캐시가 남아 옛날 게 나오고 저장도 써진다 → 켤 때 서버의 최신 버전(version.json)과 비교해서
  // 다르면 서비스 워커·캐시를 다 지우고 파일을 새로 받아 다시 연다. 같은 버전으로 두 번 연속 실패하면 그냥 켠다(무한 새로고침 방지)
  const PKEY = 'mg.purge';
  G.purgeOld = async (why, v) => {
    if (G._purging) return; G._purging = true;
    try { sessionStorage.setItem(PKEY, JSON.stringify({ v: v || '', n: (JSON.parse(sessionStorage.getItem(PKEY) || '{}').n || 0) + 1, why })); } catch (e) { /* 무시 */ }
    try { document.body.insertAdjacentHTML('beforeend', '<div class="fatal" style="background:#f5ecda">✨ 새 버전으로 바꾸는 중이에요…</div>'); } catch (e) { /* 무시 */ }
    try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) { /* 무시 */ }
    try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) { /* 무시 */ }
    // 브라우저 HTTP 캐시에 남은 예전 스크립트·스타일도 새로 받아 둔다
    const urls = ['./', 'index.html', 'sw.js'].concat([...document.scripts].map((x) => x.src).filter(Boolean), [...document.querySelectorAll('link[rel=stylesheet]')].map((x) => x.href));
    await Promise.all(urls.filter((x) => !/gstatic|googleapis/.test(x)).map((x) => fetch(x, { cache: 'reload' }).catch(() => {})));
    location.reload();
  };
  const fresh = async () => {
    if (location.protocol === 'file:' || /[?&]dev=1/.test(location.search) || navigator.onLine === false || !window.fetch) return true;
    let prev = {}; try { prev = JSON.parse(sessionStorage.getItem(PKEY) || '{}'); } catch (e) { /* 무시 */ }
    try {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 2500);
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store', signal: ctl.signal }); clearTimeout(to);
      if (!r.ok) return true;
      const v = String((await r.json()).v || '');
      if (!v || v === G.VERSION) { try { sessionStorage.removeItem(PKEY); } catch (e) { /* 무시 */ } return true; }
      if (G.u.verCmp(v, G.VERSION) < 0) return true; // 서버가 오히려 옛것(배포 도중) → 그냥 켠다
      if (prev.v === v && prev.n >= 2) return true; // 두 번 지워도 안 바뀌면 (배포 반영 중) 일단 켠다
      await G.purgeOld('boot', v); return false;
    } catch (e) { return true; }
  };
  const start = () => { try { G.boot(); } catch (e) { G.log.err('boot', e); document.body.insertAdjacentHTML('beforeend', '<div class="fatal">앗, 시작하지 못했어요. 새로고침해 주세요.<br><small>' + String(e).replace(/</g, '&lt;') + '</small></div>'); } };
  const go = () => fresh().then((ok) => { if (ok) start(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})(globalThis.G);
