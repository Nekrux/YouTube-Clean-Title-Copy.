// ==UserScript==
// @name         YouTube - Copia titolo pulito
// @namespace    kevin.userscripts
// @version      1.0
// @description  Aggiunge un pulsante per copiare soltanto il titolo del video.
// @match        https://www.youtube.com/*
// @grant        GM_setClipboard
// @grant        GM_addStyle
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  // Historical reconstruction based on the original feature description and v1.1.

  const BTN_ID = 'kv-copy-title-btn';
  const TITLE_SEL = 'ytd-watch-metadata h1, #above-the-fold #title h1';
  GM_addStyle(`
    #${BTN_ID} {
      flex: 0 0 auto;
      padding: 8px 12px;
      border: 0;
      border-radius: 18px;
      background: var(--yt-spec-badge-chip-background, rgba(128,128,128,.15));
      color: var(--yt-spec-text-primary, #111);
      cursor: pointer;
      font: 500 14px Roboto, Arial, sans-serif;
    }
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
    b.textContent = '📋 Copia titolo';
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      copy(getTitle());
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
