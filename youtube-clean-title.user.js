// ==UserScript==
// @name         YouTube - Copia titolo pulito
// @namespace    kevin.userscripts
// @version      1.1
// @description  Aggiunge un'icona accanto al titolo del video che copia solo il titolo, senza la barra in alto
// @match        https://www.youtube.com/*
// @grant        GM_setClipboard
// @grant        GM_addStyle
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  // true = icona + scritta "Copia", false = solo icona (tooltip al passaggio)
  const SHOW_LABEL = false;

  const BTN_ID = 'kv-copy-title-btn';
  const TITLE_SEL = 'ytd-watch-metadata h1, #above-the-fold #title h1';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const ICON_COPY = 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z';
  const ICON_OK = 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z';

  GM_addStyle(`
    #${BTN_ID} {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      box-sizing: border-box;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 0;
      border-radius: 16px;
      background: transparent;
      color: var(--yt-spec-text-secondary, #aaa);
      font: 500 14px/1 Roboto, Arial, sans-serif;
      cursor: pointer;
      user-select: none;
      transition: background-color .15s, color .15s, transform .1s;
    }
    #${BTN_ID}.kv-label { width: auto; padding: 0 12px 0 10px; }
    #${BTN_ID}:hover {
      background: var(--yt-spec-button-chip-background-hover, rgba(255,255,255,.12));
      color: var(--yt-spec-text-primary, #fff);
    }
    #${BTN_ID}:active { transform: scale(.92); }
    #${BTN_ID} svg { width: 18px; height: 18px; fill: currentColor; pointer-events: none; }
    #${BTN_ID}.kv-done,
    #${BTN_ID}.kv-done:hover { color: #3fb950; }
  `);

  // Titolo dall'h1 della pagina; fallback su document.title ripulito
  function getTitle() {
    const h1 = document.querySelector(TITLE_SEL);
    const t = h1 && h1.textContent ? h1.textContent.replace(/\s+/g, ' ').trim() : '';
    if (t) return t;
    return document.title
      .replace(/^\(\d+\)\s*/, '')   // contatore notifiche "(3) "
      .replace(/\s*-\s*YouTube$/, '')
      .trim();
  }

  function copy(text) {
    try {
      GM_setClipboard(text, 'text');
    } catch (e) {
      if (navigator.clipboard) navigator.clipboard.writeText(text);
    }
  }

  function makeButton() {
    const b = document.createElement('button');
    b.id = BTN_ID;
    b.type = 'button';
    b.title = 'Copia titolo';
    b.setAttribute('aria-label', 'Copia titolo');
    if (SHOW_LABEL) b.classList.add('kv-label');

    // SVG costruito a mano (niente innerHTML, YouTube non lo ama)
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', ICON_COPY);
    svg.appendChild(path);
    b.appendChild(svg);

    let label = null;
    if (SHOW_LABEL) {
      label = document.createElement('span');
      label.textContent = 'Copia';
      b.appendChild(label);
    }

    let timer;
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      copy(getTitle());
      path.setAttribute('d', ICON_OK);
      if (label) label.textContent = 'Copiato';
      b.classList.add('kv-done');
      clearTimeout(timer);
      timer = setTimeout(() => {
        path.setAttribute('d', ICON_COPY);
        if (label) label.textContent = 'Copia';
        b.classList.remove('kv-done');
      }, 1200);
    });
    return b;
  }

  function ensure() {
    queued = false;

    if (location.pathname !== '/watch') {
      const stale = document.getElementById(BTN_ID);
      if (stale) stale.remove();
      return;
    }

    const h1 = document.querySelector(TITLE_SEL);
    if (!h1 || !h1.parentElement) return;

    const existing = document.getElementById(BTN_ID);
    if (existing && existing.previousElementSibling === h1) return;
    if (existing) existing.remove();

    const host = h1.parentElement;
    host.style.display = 'flex';
    host.style.alignItems = 'center';
    host.style.gap = '8px';
    h1.after(makeButton());
  }

  // YouTube è una SPA e ridisegna spesso: riprova quando il DOM cambia
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    setTimeout(ensure, 300);
  }).observe(document.body, { childList: true, subtree: true });

  window.addEventListener('yt-navigate-finish', ensure);
  ensure();
})();
