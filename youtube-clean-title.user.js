// ==UserScript==
// @name         YouTube – Clean Title Copy
// @namespace    kevin.userscripts
// @version      2.2.0
// @description  Copia il titolo del video con feedback e supporto alla navigazione SPA.
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        GM_setClipboard
// @grant        GM_addStyle
// @noframes
// ==/UserScript==
(() => {
  'use strict';
  const ID = 'kv-clean-title-copy';
  const NS = 'http://www.w3.org/2000/svg';
  const icons = {
    ready: 'M8 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3 M11 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z',
    ok: 'm5 12 4 4L19 6', error: 'm6 6 12 12M18 6 6 18', busy: 'M12 3v9l5 3'
  };
  GM_addStyle(`
    #${ID} { display:inline-flex; vertical-align:middle; align-items:center; justify-content:center; width:32px; height:32px; margin-inline-start:8px; padding:0; border:0; border-radius:50%; background:transparent; color:var(--yt-spec-text-secondary,#606060); cursor:pointer; box-sizing:border-box; transition:background .15s,color .15s; user-select:none; }
    #${ID}:hover { background:var(--yt-spec-badge-chip-background,rgba(128,128,128,.18)); color:var(--yt-spec-text-primary,#111); }
    #${ID}:focus-visible { outline:2px solid currentColor; outline-offset:2px; }
    #${ID} svg { width:19px;height:19px;pointer-events:none; }
    #${ID}[data-state=ok] { color:#2eaf65; }
    #${ID}[data-state=error] { color:#e05252; }
    #${ID}[aria-disabled=true] { opacity:.5; cursor:wait; }
  `);
  let button, path, timer, scheduled = false, navigating = false, lastURL = location.href, epoch = 0, busy = false;
  const videoId = () => location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;
  function cleanTitle(title) {
    const pattern = /\s*[\[(]\s*(?:(?:official|oficial|officiel|offizielle[rs]?)\s+)?(?:(?:music|musical|lyric|lyrics|live|performance)\s+)?(?:video|vídeo|movie|film|audio|visualizer|visualiser|videoclip|clip)(?:\s+(?:official|oficial|officiel|musical|offiziell))?(?:\s+(?:hd|4k|8k|1080p|720p))?|/i;

    const suffix = /\s*(?:\(([^()]*)\)|\[([^\[\]]*)\])\s*$/;
    const tags = /^(?:(?:official|oficial|officiel|offizielle[rs]?)\s+)?(?:(?:music|musical|lyric|lyrics|live|performance)\s+)?(?:video|vídeo|movie|film|audio|visualizer|visualiser|videoclip|clip)(?:\s+(?:official|oficial|officiel|musical|offiziell))?(?:\s+(?:hd|4k|8k|1080p|720p))?$|^(?:official|oficial|lyrics|hd|4k|8k|1080p|720p)$/i;

    title = title.trim();

    let match;
    while ((match = title.match(suffix))) {
      if (!tags.test((match[1] ?? match[2]).trim())) break;
      title = title.slice(0, match.index).trim();
    }

    return title;
  }
  function target() {
    const id = videoId();
    if (!id || navigating) return null;
    for (const root of document.querySelectorAll('ytd-watch-flexy')) {
      if (root.hidden || !root.getClientRects().length || root.getAttribute('video-id') !== id) continue;
      for (const h of root.querySelectorAll('ytd-watch-metadata #title h1, ytd-watch-metadata h1')) {
        if (!h.getClientRects().length) continue;
        const node = h.querySelector('yt-formatted-string') || h;
        const clone = node.cloneNode(true);
        clone.querySelectorAll('button,svg,[hidden],[aria-hidden=true]').forEach(n => n.remove());
        const title = cleanTitle(clone.textContent);
        if (title) return {h, title, id};
      }
    }
    return null;
  }
  function state(s, message) {
    if (!button) return;
    clearTimeout(timer);
    button.dataset.state = s;
    button.title = message;
    button.setAttribute('aria-label', message);
    path.setAttribute('d', icons[s]);
    if (s === 'ok' || s === 'error') timer = setTimeout(() => state('ready','Copia titolo'), 2200);
  }
  function gmCopy(text) {
    return new Promise((resolve,reject) => {
      let timeout = setTimeout(() => reject(new Error('Clipboard non confermata')), 1800);
      const done = () => { clearTimeout(timeout); resolve(); };
      try {
        const result = GM_setClipboard(text, 'text', done);
        if (result && typeof result.then === 'function') result.then(done, e => { clearTimeout(timeout); reject(e); });
      } catch(e) { clearTimeout(timeout); reject(e); }
    });
  }
  async function copy(text) {
    // Start the native API while the click still has user activation.
    if (navigator.clipboard?.writeText) {
      try { await navigator.clipboard.writeText(text); return; } catch (_) { /* privileged fallback */ }
    }
    await gmCopy(text);
  }
  function create() {
    button = document.createElement('button'); button.id = ID; button.type = 'button';
    const svg = document.createElementNS(NS,'svg');
    svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('fill','none'); svg.setAttribute('stroke','currentColor'); svg.setAttribute('stroke-width','1.8'); svg.setAttribute('stroke-linecap','round'); svg.setAttribute('stroke-linejoin','round'); svg.setAttribute('aria-hidden','true');
    path = document.createElementNS(NS,'path'); svg.append(path); button.append(svg);
    state('ready','Copia titolo');
    button.addEventListener('click', async e => {
      e.preventDefault(); e.stopPropagation();
      if (busy) return;
      const current = target();
      if (!current) { state('error','Titolo non ancora disponibile. Riprova.'); return; }
      const token = epoch;
      busy = true; button.setAttribute('aria-disabled','true'); state('busy','Copia in corso');
      try { await copy(current.title); if (token === epoch) state('ok','Titolo copiato'); }
      catch(e) { console.warn('[Clean Title Copy]',e); if (token === epoch) state('error','Copia non confermata. Riprova.'); }
      finally { busy = false; button.removeAttribute('aria-disabled'); schedule(); }
    });
  }
  function reconcile() {
    scheduled = false;
    if (lastURL !== location.href) { lastURL = location.href; epoch++; if (!busy) state('ready','Copia titolo'); }
    const t = target();
    if (!t) { button?.remove(); return; }
    if (!button) create();
    // Inline button outside the formatted title, without changing YouTube's layout styles.
    if (button.parentElement !== t.h) t.h.append(button);
  }
  function schedule() { if (!scheduled) { scheduled = true; requestAnimationFrame(reconcile); } }
  document.addEventListener('yt-navigate-start', () => { navigating = true; epoch++; button?.remove(); }, true);
  document.addEventListener('yt-navigate-finish', () => { navigating = false; epoch++; if (!busy) state('ready','Copia titolo'); schedule(); }, true);
  document.addEventListener('yt-page-data-updated', schedule, true);
  window.addEventListener('popstate', schedule);
  new MutationObserver(schedule).observe(document, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['video-id','hidden']});
  // Recovery path for missed SPA events and delayed rendering.
  setInterval(() => { if (navigating && videoId() && [...document.querySelectorAll('ytd-watch-flexy')].some(r => r.getAttribute('video-id') === videoId() && !r.hidden && r.getClientRects().length)) navigating = false; schedule(); }, 1200);
  schedule();
})();
