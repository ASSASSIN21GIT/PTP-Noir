// ==UserScript==
// @name         PTP Noir Suite
// @namespace    https://github.com/ASSASSIN21GIT
// @version      1.10
// @author       ASSASSIN21
// @description  Companion to the Noir theme: smarter search, a richer torrent list, IMDb extras on movie pages and a Noir Suite panel.
// @match        https://passthepopcorn.me/*
// @match        https://*.passthepopcorn.me/*
// @icon         https://passthepopcorn.me/favicon.ico
// @homepageURL  https://github.com/ASSASSIN21GIT/PTP-Noir
// @supportURL   https://github.com/ASSASSIN21GIT/PTP-Noir/issues
// @updateURL    https://github.com/ASSASSIN21GIT/PTP-Noir/raw/main/PTP%20Noir%20Suite.user.js
// @downloadURL  https://github.com/ASSASSIN21GIT/PTP-Noir/raw/main/PTP%20Noir%20Suite.user.js
// @connect      fonts.googleapis.com
// @connect      fonts.gstatic.com
// @connect      api.graphql.imdb.com
// @connect      themoviedb.org
// @connect      www.themoviedb.org
// @connect      dvdsreleasedates.com
// @connect      www.dvdsreleasedates.com
// @connect      raw.githubusercontent.com
// @connect      cdn.jsdelivr.net
// @connect      aither.cc
// @connect      beyond-hd.me
// @connect      blutopia.cc
// @connect      cinematik.net
// @connect      darkpeers.org
// @connect      hawke.uno
// @connect      hdbits.org
// @connect      homiehelpdesk.net
// @connect      infinitylibrary.net
// @connect      lst.gg
// @connect      luminarr.me
// @connect      oldtoons.world
// @connect      onlyencodes.cc
// @connect      rastastugan.org
// @connect      reelflix.cc
// @connect      retro-movies.club
// @connect      seedpool.org
// @connect      theldu.to
// @connect      upload.cx
// @connect      yoinked.org
// @connect      yu-scene.net
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @run-at       document-start
// @noframes
// ==/UserScript==

/*
  What it does:
    • Search: one header field with a scope menu (or the other looks in Noir Suite), search-first filters on
      Movies and Collections, a cleaner request search.
    • Torrent list: colour-coded tags, a Time column with recent and latest uploads marked, Remux and Disc
      highlighting with Copy File Name, the largest torrent in each section, folding sections, Reveal All / Close All.
    • Torrent details: a Subtitles column in MediaInfo and BDInfo boxes.
    • Movie page (from IMDb): Ratings & Parents Guide, cast photos, Technical Specs, Box Office, Awards, Keywords,
      Alternate Versions, Soundtrack and More Like This.
    • Everywhere: one Show / Hide control with a slide, back to top, the Noir tab icon, a small Noir footer,
      optional still frames for animated forum avatars and signatures.

  Replaces these scripts (turn them off so nothing shows twice):
    • PTP Torrent Table Helpers (earlier versions of this script) and Blu-ray Highlighter
    • PTP Improved Tags (jmxd)
    • PTP Subtitle Tags in BDInfo and MediaInfo boxes (SB100)
    • PTP - Add Time Column and Highlight Recent Torrents (mcnellis)
    • PTP Add cast photos (Chameleon)
    • PTP - iMDB Combined Script (Audionut)
    • The Parents Guide part of PTP Suite (All-in-One) and Get Technical Information from IMDb
*/

(function () {
  'use strict';

  // A newer theme than jsDelivr is serving (see noirThemeFresh) goes in as soon as the theme link appears
  const NOIR_THEME_CACHE = 'ptpNoir.themeCss';
  const isNoirTheme = (l) => { try { return /PTP[-_ %]*(20)?Noir/i.test(decodeURIComponent(l.href)) && /\.css(\?|$)/i.test(l.href); } catch { return false; } };
  // Relative links in the theme (the font) still point at its folder on jsDelivr
  const noirThemeCss = (css, base) => css.replace(/url\((['"]?)(?!data:|https?:|\/\/|#)([^'")]+)\1\)/g, (m, q, u) => { try { return `url(${q}${new URL(u, base).href}${q})`; } catch { return m; } });
  function useNoirTheme(link, css, stamp) {
    let st = document.getElementById('ptp-noir-fresh');
    if (!st) { st = document.createElement('style'); st.id = 'ptp-noir-fresh'; }
    st.textContent = css; st.dataset.stamp = stamp;
    if (st.previousElementSibling !== link) link.after(st);
    link.disabled = true;
  }
  (function noirThemeEarly() {
    let c = null;
    try { c = JSON.parse(localStorage.getItem(NOIR_THEME_CACHE) || 'null'); } catch { }
    if (!c?.css) return;
    let done = false;
    const place = () => { if (done) return true; const l = [...document.querySelectorAll('link[rel~="stylesheet"]')].find(isNoirTheme); if (l) { useNoirTheme(l, c.css, c.stamp); done = true; } return done; };
    if (place()) return;
    const mo = new MutationObserver(() => { if (place()) mo.disconnect(); });
    mo.observe(document, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', () => { mo.disconnect(); place(); }, { once: true });
  })();

  /* Noir icon set: one outline set (1.75 stroke, round ends, 24 grid) used everywhere, drawn and checked at 12–18px */
  const NOIR_FAVICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1">'
    + '<stop offset="0" stop-color="#e3cb93"/><stop offset=".55" stop-color="#c8a96a"/><stop offset="1" stop-color="#9c7f45"/></linearGradient></defs>'
    + '<rect width="64" height="64" rx="14" fill="#0b0b0b"/><rect x="1" y="1" width="62" height="62" rx="13" fill="none" stroke="#2a2a2a" stroke-width="2"/>'
    + '<g fill="#1f1f1f">' + [9, 22, 36, 49].map((y) => `<rect x="6" y="${y}" width="5" height="6" rx="1.5"/><rect x="53" y="${y}" width="5" height="6" rx="1.5"/>`).join('') + '</g>'
    + '<path fill="url(#b)" fill-rule="evenodd" d="M20 13h14.5C42.5 13 48 18.2 48 25.5S42.5 38 34.5 38H28v13h-8zM28 20.5v10h6.2c3.1 0 5.3-2.1 5.3-5s-2.2-5-5.3-5z"/></svg>';
  const NOIR_ICONS = {"align-center":"<path d=\"M3 6h18M7 12h10M5 18h14\"/>","align-right":"<path d=\"M3 6h18M9 12h12M7 18h14\"/>","align":"<path d=\"M4 3v18\"/><path d=\"M8 7h12M8 12h8M8 17h11\"/>","arrow-down":"<path d=\"M12 5v14M19 12l-7 7-7-7\"/>","arrow-up-circle":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16V8M8 12l4-4 4 4\"/>","arrow-up":"<path d=\"M12 19V5M5 12l7-7 7 7\"/>","bars":"<path d=\"M4 20h16\"/><path d=\"M7 16v-5M12 16V5M17 16v-3\"/>","bell":"<path d=\"M6 15V9a6 6 0 0 1 12 0v6l2 2H4Z\"/><path d=\"M10 21h4\"/>","book-open":"<path d=\"M12 7a4 4 0 0 0-4-4H3a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h6a3 3 0 0 1 3 3\"/><path d=\"M12 7a4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3\"/><path d=\"M12 7v14\"/>","bookmark":"<path d=\"M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z\"/>","brush":"<path d=\"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8Z\"/><path d=\"M13.5 6.5h.01M17.5 10.5h.01M6.5 12.5h.01M8.5 7.5h.01\"/>","calendar":"<path d=\"M12 4L19 4A2 2 0 0 1 21 6L21 20A2 2 0 0 1 19 22L5 22A2 2 0 0 1 3 20L3 6A2 2 0 0 1 5 4Z\"/><path d=\"M3 10h18\"/><path d=\"M8 2v4M16 2v4\"/>","captions":"<path d=\"M12 5L20 5A2 2 0 0 1 22 7L22 17A2 2 0 0 1 20 19L4 19A2 2 0 0 1 2 17L2 7A2 2 0 0 1 4 5Z\"/><path d=\"M7 15h4M15 15h2M7 11h2M13 11h4\"/>","chat-bubbles":"<path d=\"M8.5 3L12 3A2 2 0 0 1 14 5L14 9A2 2 0 0 1 12 11L7.414 11A1 1 0 0 0 6.707 11.293L6.414 11.586A2 2 0 0 1 3 10.172L3 5A2 2 0 0 1 5 3Z\"/><path d=\"M18 7L19 7A2 2 0 0 1 21 9L21 17.586A1 1 0 0 1 19.293 18.293L17.586 16.586A2 2 0 0 0 16.172 16L11 16A1 1 0 0 1 10 15\"/>","chat-dots":"<path d=\"M12 4L19 4A2 2 0 0 1 21 6L21 15A2 2 0 0 1 19 17L7.414 17A1 1 0 0 0 6.707 17.293L6.414 17.586A2 2 0 0 1 3 16.172L3 6A2 2 0 0 1 5 4Z\"/><path d=\"M8 10.5h.01M12 10.5h.01M16 10.5h.01\"/>","chat-lines":"<path d=\"M12 4L19 4A2 2 0 0 1 21 6L21 15A2 2 0 0 1 19 17L7.414 17A1 1 0 0 0 6.707 17.293L6.414 17.586A2 2 0 0 1 3 16.172L3 6A2 2 0 0 1 5 4Z\"/><path d=\"M7.5 9h9M7.5 13h5\"/>","chat-unread":"<path d=\"M12.5 4L5 4A2 2 0 0 0 3 6L3 16.172A2 2 0 0 0 6.414 17.586L6.707 17.293A1 1 0 0 1 7.414 17L19 17A2 2 0 0 0 21 15L21 11\"/><circle cx=\"19\" cy=\"5\" r=\"2.5\"/>","chat":"<path d=\"M12 4L19 4A2 2 0 0 1 21 6L21 15A2 2 0 0 1 19 17L7.414 17A1 1 0 0 0 6.707 17.293L6.414 17.586A2 2 0 0 1 3 16.172L3 6A2 2 0 0 1 5 4Z\"/>","check-circle":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>","check":"<path d=\"M20 6 9 17l-5-5\"/>","chevron-down":"<path d=\"M6 9l6 6 6-6\"/>","chevron-up":"<path d=\"M6 15l6-6 6 6\"/>","clock":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 7v5l3 3\"/>","code":"<path d=\"m16 18 6-6-6-6M8 6l-6 6 6 6\"/>","compare":"<path d=\"M12 4L20 4A2 2 0 0 1 22 6L22 18A2 2 0 0 1 20 20L4 20A2 2 0 0 1 2 18L2 6A2 2 0 0 1 4 4Z\"/><path d=\"M12 2v20\"/>","disc":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"2.5\"/>","document-lines":"<path d=\"M10.086 2L13.172 2A2 2 0 0 1 14.586 2.586L18.414 6.414A2 2 0 0 1 19 7.828L19 20A2 2 0 0 1 17 22L7 22A2 2 0 0 1 5 20L5 4A2 2 0 0 1 7 2Z\"/><path d=\"M14 2L14 6A1 1 0 0 0 15 7L19 7\"/><path d=\"M9 12h6M9 16h6\"/>","door-exit":"<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><path d=\"M16 17l5-5-5-5M21 12H9\"/>","dot":"<circle cx=\"12\" cy=\"12\" r=\"4\"/>","dots":"<circle cx=\"5\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/>","droplet":"<path d=\"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7Z\"/>","envelope":"<path d=\"M12 4L20 4A2 2 0 0 1 22 6L22 18A2 2 0 0 1 20 20L4 20A2 2 0 0 1 2 18L2 6A2 2 0 0 1 4 4Z\"/><path d=\"M2 7L11.486 12.691A1 1 0 0 0 12.514 12.691L22 7\"/>","external-link":"<path d=\"M15 3h6v6M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>","eye-off":"<path d=\"M10.73 5.08A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a13 13 0 0 1-1.67 2.68\"/><path d=\"M14.08 14.16a3 3 0 0 1-4.24-4.24\"/><path d=\"M17.48 17.5A10 10 0 0 1 12 19c-6.5 0-10-7-10-7a13 13 0 0 1 4.52-5\"/><path d=\"M2 2l20 20\"/>","eye":"<path d=\"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>","file-info":"<path d=\"M12 2L17 2A2 2 0 0 1 19 4L19 20A2 2 0 0 1 17 22L7 22A2 2 0 0 1 5 20L5 4A2 2 0 0 1 7 2Z\"/><path d=\"M12 11.5v6M12 7.5h.01\"/>","film":"<path d=\"M12 4L20 4A2 2 0 0 1 22 6L22 18A2 2 0 0 1 20 20L4 20A2 2 0 0 1 2 18L2 6A2 2 0 0 1 4 4Z\"/><path d=\"M7 4v16M17 4v16M2 12h5M17 12h5\"/>","flag":"<path d=\"M11.293 4L16.586 4A1 1 0 0 1 17.293 5.707L16.707 6.293A2.414 2.414 0 0 0 16.707 9.707L17.293 10.293A1 1 0 0 1 16.586 12L6 12A1 1 0 0 1 5 11L5 5A1 1 0 0 1 6 4Z\"/><path d=\"M5 12v9\"/>","floppy":"<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z\"/><path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\"/><path d=\"M7 3v4a1 1 0 0 0 1 1h7\"/>","gift":"<path d=\"M12 9L18 9A2 2 0 0 1 20 11L20 19A2 2 0 0 1 18 21L6 21A2 2 0 0 1 4 19L4 11A2 2 0 0 1 6 9Z\"/><path d=\"M12 9v12M4 14h16\"/><path d=\"M12 9C10 5 6.5 4.5 6.5 7S10 9 12 9\"/><path d=\"M12 9c2-4 5.5-4.5 5.5-2S14 9 12 9\"/>","globe":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M2 12h20\"/><path d=\"M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z\"/>","grid":"<path d=\"M7 4L9 4A1 1 0 0 1 10 5L10 9A1 1 0 0 1 9 10L5 10A1 1 0 0 1 4 9L4 5A1 1 0 0 1 5 4Z\"/><path d=\"M17 4L19 4A1 1 0 0 1 20 5L20 9A1 1 0 0 1 19 10L15 10A1 1 0 0 1 14 9L14 5A1 1 0 0 1 15 4Z\"/><path d=\"M7 14L9 14A1 1 0 0 1 10 15L10 19A1 1 0 0 1 9 20L5 20A1 1 0 0 1 4 19L4 15A1 1 0 0 1 5 14Z\"/><path d=\"M17 14L19 14A1 1 0 0 1 20 15L20 19A1 1 0 0 1 19 20L15 20A1 1 0 0 1 14 19L14 15A1 1 0 0 1 15 14Z\"/>","heart":"<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/>","help":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>","house":"<path d=\"M6.939 7.061L10.293 3.707A2.414 2.414 0 0 1 13.707 3.707L20.414 10.414A2 2 0 0 1 21 11.828L21 19A2 2 0 0 1 19 21L5 21A2 2 0 0 1 3 19L3 11.828A2 2 0 0 1 3.586 10.414Z\"/><path d=\"M10 21L10 16A1 1 0 0 1 11 15L13 15A1 1 0 0 1 14 16L14 21\"/>","image":"<path d=\"M12 3L19 3A2 2 0 0 1 21 5L21 19A2 2 0 0 1 19 21L5 21A2 2 0 0 1 3 19L3 5A2 2 0 0 1 5 3Z\"/><circle cx=\"9\" cy=\"9\" r=\"2\"/><path d=\"m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21\"/>","inbox":"<path d=\"M22 12h-6l-2 3h-4l-2-3H2\"/><path d=\"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z\"/>","lifebuoy":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"m4.93 4.93 4.24 4.24M14.83 9.17l4.24-4.24M14.83 14.83l4.24 4.24M9.17 14.83l-4.24 4.24\"/>","link-off":"<path d=\"M9 17H7a5 5 0 0 1-5-5\"/><path d=\"M15 7h2a5 5 0 0 1 4 8\"/><path d=\"M3 3l18 18\"/>","link":"<path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"/><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"/>","list":"<path d=\"M9 6h12M9 12h12M9 18h12\"/><circle cx=\"4\" cy=\"6\" r=\"1\"/><circle cx=\"4\" cy=\"12\" r=\"1\"/><circle cx=\"4\" cy=\"18\" r=\"1\"/>","lock":"<path d=\"M12 11L19 11A2 2 0 0 1 21 13L21 20A2 2 0 0 1 19 22L5 22A2 2 0 0 1 3 20L3 13A2 2 0 0 1 5 11Z\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>","magnifier":"<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M21 21l-5-5\"/>","medal":"<circle cx=\"12\" cy=\"9\" r=\"6\"/><path d=\"M8.5 14 7 22l5-3 5 3-1.5-8\"/>","megaphone":"<path d=\"M4.359 9L5.719 9A1 1 0 0 0 6.24 8.853L13.479 4.43A1 1 0 0 1 15 5.283L15 18.717A1 1 0 0 1 13.479 19.57L6.24 15.147A1 1 0 0 0 5.719 15L3 15A1 1 0 0 1 2 14L2 10A1 1 0 0 1 3 9Z\"/><path d=\"M19 9a4 4 0 0 1 0 6\"/>","music":"<path d=\"M9 18V5l12-2v13\"/><circle cx=\"6\" cy=\"18\" r=\"3\"/><circle cx=\"18\" cy=\"16\" r=\"3\"/>","pause":"<path d=\"M9 5v14M15 5v14\"/>","pencil":"<path d=\"M18.5 5.5L20.146 7.146A1.207 1.207 0 0 1 20.146 8.854L8.293 20.707A1 1 0 0 1 7.586 21L4 21A1 1 0 0 1 3 20L3 16.414A1 1 0 0 1 3.293 15.707L15.146 3.854A1.207 1.207 0 0 1 16.854 3.854Z\"/><path d=\"M13 6l5 5\"/>","people":"<circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75\"/>","percent":"<path d=\"M19 5 5 19\"/><circle cx=\"6.5\" cy=\"6.5\" r=\"2.5\"/><circle cx=\"17.5\" cy=\"17.5\" r=\"2.5\"/>","person":"<circle cx=\"12\" cy=\"7\" r=\"4\"/><path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/>","pin":"<path d=\"M12 17v5\"/><path d=\"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1Z\"/>","play":"<path d=\"M13.153 8.102L17.752 11.168A1 1 0 0 1 17.752 12.832L8.555 18.964A1 1 0 0 1 7 18.131L7 5.869A1 1 0 0 1 8.555 5.036Z\"/>","plus":"<path d=\"M5 12h14M12 5v14\"/>","quote-marks":"<path d=\"M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2Z\"/><path d=\"M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2Z\"/>","reel":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"1.5\"/><path d=\"M12 6.5h.01M17.5 12h.01M12 17.5h.01M6.5 12h.01\"/>","rotate-ccw":"<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/>","rss":"<path d=\"M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16\"/><path d=\"M5 19h.01\"/>","shield":"<path d=\"M12 2.5 20 5.5v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6Z\"/><path d=\"m8.5 12 2.5 2.5 4.5-4.5\"/>","sliders":"<path d=\"M3 7h10M17 7h4M3 17h4M11 17h10\"/><circle cx=\"15\" cy=\"7\" r=\"2\"/><circle cx=\"9\" cy=\"17\" r=\"2\"/>","smile":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M8 14s1.5 2 4 2 4-2 4-2\"/><path d=\"M9 9h.01M15 9h.01\"/>","sparkle":"<path d=\"M12 2 14 10l8 2-8 2-2 8-2-8-8-2 8-2Z\"/>","spoiler":"<path d=\"M12 9L19 9A2 2 0 0 1 21 11L21 13A2 2 0 0 1 19 15L5 15A2 2 0 0 1 3 13L3 11A2 2 0 0 1 5 9Z\"/><path d=\"M3 4.5h12M3 19.5h8\"/>","square-plus":"<path d=\"M12 3L19 3A2 2 0 0 1 21 5L21 19A2 2 0 0 1 19 21L5 21A2 2 0 0 1 3 19L3 5A2 2 0 0 1 5 3Z\"/><path d=\"M12 8v8M8 12h8\"/>","stack":"<path d=\"M14.5 8L19 8A2 2 0 0 1 21 10L21 19A2 2 0 0 1 19 21L10 21A2 2 0 0 1 8 19L8 10A2 2 0 0 1 10 8Z\"/><path d=\"M4 17L4 6A2 2 0 0 1 6 4L17 4\"/>","star":"<path d=\"M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01Z\"/>","tag":"<path d=\"M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42Z\"/><circle cx=\"7.5\" cy=\"7.5\" r=\"1\"/>","text-bold":"<path d=\"M6 12h8a4 4 0 0 0 0-8H6Z\"/><path d=\"M6 12h9a4 4 0 0 1 0 8H6Z\"/>","text-italic":"<path d=\"M19 4h-9M14 20H5M15 4 9 20\"/>","text-size":"<path d=\"M3 7V5h10v2M8 5v14M6 19h4\"/><path d=\"M14 13v-1h7v1M17.5 12v7M16 19h3\"/>","text-strike":"<path d=\"M17 6.5C16.2 5 14.6 4 12.3 4 9.5 4 7.5 5.4 7.5 7.4c0 .3 0 .6.1.8\"/><path d=\"M6.5 17c.8 1.8 2.8 3 5.4 3 3 0 5.1-1.4 5.1-3.6 0-.2 0-.4-.1-.6\"/><path d=\"M4 12h16\"/>","text-underline":"<path d=\"M6 4v6a6 6 0 0 0 12 0V4\"/><path d=\"M4 20h16\"/>","trash":"<path d=\"M3 6h18\"/><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"/><path d=\"M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2\"/>","tray-down":"<path d=\"M12 3v12M7 10l5 5 5-5\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/>","tray-up":"<path d=\"M12 15V3M7 8l5-5 5 5\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/>","trophy":"<path d=\"M7 3h10v6a5 5 0 0 1-10 0Z\"/><path d=\"M7 5H5a2 2 0 0 0 0 4h2M17 5h2a2 2 0 0 1 0 4h-2\"/><path d=\"M12 14v7M8 21h8\"/>","video":"<path d=\"M12 4L20 4A2 2 0 0 1 22 6L22 18A2 2 0 0 1 20 20L4 20A2 2 0 0 1 2 18L2 6A2 2 0 0 1 4 4Z\"/><path d=\"M12.512 10.257L14.019 11.136A1 1 0 0 1 14.019 12.864L11.004 14.623A1 1 0 0 1 9.5 13.759L9.5 10.241A1 1 0 0 1 11.004 9.377Z\"/>","warning":"<path d=\"M10.3 4.9 2.8 18a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.9a2 2 0 0 0-3.4 0Z\"/><path d=\"M12 9.5V13M12 17h.01\"/>","window":"<path d=\"M12 4L20 4A2 2 0 0 1 22 6L22 18A2 2 0 0 1 20 20L4 20A2 2 0 0 1 2 18L2 6A2 2 0 0 1 4 4Z\"/><path d=\"M2 9h20\"/>","wrench":"<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z\"/>","x-circle":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m15 9-6 6M9 9l6 6\"/>","x":"<path d=\"M18 6 6 18M6 6l12 12\"/>"};
  const NI = (n) => NOIR_ICONS[n] || '';
  const NSVG = (n, attrs = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"${attrs ? ' ' + attrs : ''}>${NI(n)}</svg>`;


  /* ==========================================================================
     Settings
     ========================================================================== */
  const CONFIG = {
    // Tags in torrent names
    tags: {
      enabled: true,
      addReleaseGroup: true,
      addStatus: true,            // Seeding, Snatched, Uploaded … as a tag
      addWebSource: true,         // WEB-DL (Netflix)
      combineDolbyVisionHDR: true,// Dolby Vision / HDR10 → DV HDR
      hideX265WithHDR: true,      // x265 / H.265 is implied by HDR and Dolby Vision
      hideCodecWithRemux: true,   // A Remux tag stands in for the codec (H.264, H.265…)
      order: null,                // Tag order, e.g. ['resolution', 'source', …]; null = the default
      remove: [],                 // Tags you never want to see, e.g. ['MKV', 'x264']
      rename: {
        '2160p': '4K',
        'WEB': 'WEB-DL',
        'Dolby Vision': 'DV',
        'Dolby Vision HDR10': 'DV HDR',
        'Dolby Vision HDR10+': 'DV HDR10+',
        'HDR10': 'HDR',
        'Dolby Atmos': 'Atmos',
        "Collector's Edition": "Collector's",
        'With Commentary': 'Commentary',
        'Reported': '⚑ Reported',
      },
      freeleechText: '★ FL',
      halfLeechText: '★ Half-Leech',
      // Colours: by kind of tag, then by exact tag (exact wins)
      colors: {
        kind: {
          source: '#5aa9e6', dv: '#ef5f5f', hdr: '#4cc38a', audio: '#4f9cf9', remux: '#e8b545',
          scene: '#e0659f', group: '#b18cf2', freeleech: '#f5c542', trumpable: '#f08c3c', reported: '#f0565b',
        },
        tag: {
          'DVD': '#d9a46a', 'WEB': '#5ec4c4', 'HDTV': '#d9a46a', '10-bit': 'inherit',
          'Dolby Vision HDR10': '#4cc38a', 'Dolby Vision HDR10+': '#4cc38a',
          'Internal': '#4cc38a', 'Exclusive': '#c97bdb',
          'Seeding': '#f5c542', 'Snatched': '#4f9cf9', 'Downloaded': '#9aa4b2', 'Uploaded': '#b18cf2', 'Leeching': '#f0565b',
        },
        service: { // WEB-DL (Netflix)
          'Netflix': '#e5484d', 'Amazon': '#2fb4e8', 'Disney+': '#4f7cff', 'Apple TV+': '#c8ccd4', 'iTunes': '#f472b6',
          'HBO Max': '#8b5cf6', 'HBO': '#8b5cf6', 'Max': '#6d6dff', 'Hulu': '#3ddc84', 'Movies Anywhere': '#14b8a6',
          'Paramount+': '#3b82f6', 'Peacock': '#f5c518', 'Criterion': '#e6e6e6', 'BBC iPlayer': '#ff4fa3', 'Mubi': '#e6e6e6', 'Comedy Central': '#f3be00',
        },
      },
    },

    // Time column
    time: {
      enabled: true,
      recentDays: 7,              // Uploads newer than this are marked as recent
    },

    // Remux and full-disc highlighting (HD and UHD sections)
    highlight: {
      enabled: true,
      dimOthers: true,
      fileNameTemplate: '{Title} ({Year}) [{Resolution}][{Type}][{Group}]',
      hdRes: '1080P', uhdRes: '2160P',
      discType: 'BDDisc', remuxType: 'BDRemux',
    },

    markLargest: true,            // Largest torrent in each section
    otherTrackers: true,          // Releases from other trackers, for the ones that have a key
    otherLayout: 'chips',         // Where they go: 'chips', 'line', 'fold', 'rows' or 'sections'
    trackerLabel: 'both',         // How a tracker is named there: 'both' (icon and code), 'icon' or 'text'
    otherSeeding: false,          // true = also read each tracker's own list, signed in, to mark what you seed there
    largestCountsDiscs: false,    // true = full discs can be the largest too
    foldSDWhen1080p: true,
    foldHDWhenUHDBluray: true,
    revealAll: 'everything',      // Reveal All on a movie page: 'everything' opens folded sections too, 'unfolded' leaves folded sections shut

    subtitles: {
      enabled: true,
      alphabetical: true,         // false = order of the tracks in the file
      hideForced: false,
    },

    footerCredits: true,          // "Noir 1.10 · ASSASSIN21 | Film Data From IMDb & TMDB" at the bottom of every page
    freezeAvatars: false,         // Animated forum avatars show one still frame; hover to play
    freezeSignatures: false,      // The same for animated images in signatures and user titles
    favicon: true,                // The Noir "P" film-frame icon in your browser tab
    iconSet: 'noir',              // 'noir' (one matching line set, PTP's badges redrawn too) or 'classic' (the earlier icons and PTP's own badge pictures)
    wikiLayout: 'noir',           // Wiki and rules: 'noir' (sections, On This Page, topic cards) or 'off' (PTP's layout)
    wikiCurrent: 'raised',
    wikiGroups: 'index',          // Wiki home topic groups: 'index' (topic list on the left), 'rows' (group left, links in columns)
    randomPanel: 'dice',          // Random Movie mode: 'dice' (one small button in the bottom left) or 'ptp' (PTP's own bar)
    staffLayout: 'tiles',         // Staff page: 'tiles' (form beside a Who To Ask guide), 'cards', 'directory' or 'off' (PTP's tables)
    dnuOpen: true,                // Upload page: the Do Not Upload list starts open (false starts it folded)
    pageTitles: 'band',           // Page titles: 'band' (a slim bar with the section icon, the title, a line and the buttons) or 'classic' (PTP's large title)
    displayScale: 'auto',         // Everything grows a step at a time on very wide screens ('off' keeps one size everywhere)
    whatsNew: 'corner',           // After an update to the suite or the theme: 'corner' (a card in the corner), 'center' (a dialog in the middle) or 'off'
    foldMemory: 'kind',           // A folded box stays folded on every page of its kind ('kind'), or only on the movie
    uploadLayout: 'four',         // Upload page: 'four' (four columns that fit the window), 'three' (three columns, languages picked from a panel),
                                  // 'noir' (three columns as one long page) or 'off' (PTP's one long column)
    threadsFromStart: true,       // Thread links in forum search results open at the first post, not your last read one
    mergeReplies: true,           // Leave PTP's "Merge" box ticked when you reply right after your own post
    backToTop: true,              // Scroll buttons that appear on long pages
    scrollButtons: 'pill',        // 'pill' (top over bottom), 'pair' (two round buttons) or 'smart' (one button that flips)
    alignSidebar: true,           // Side cards line up with the posters / panels beside them
    menuStyle: 'icons',           // Main menu: 'icons', 'capsule', 'caps' or 'underline'
    logoMark: true,               // The Noir mark beside the site title in the header
    festive: 'holidays',          // Festive Mode: 'holidays' (20 December to 2 January), 'period' (your own dates), 'on' or 'off'
    festiveFromM: '12', festiveFromD: '1', festiveToM: '1', festiveToD: '6',   // The period, as month and day
    festiveLook: 'popcorn',       // The decoration: 'popcorn' (a popcorn garland), 'festoon' (warm bulbs and stars), 'lights' (a coloured light string) or 'none'
    festiveSnow: true,            // Light snow over the page
    festiveAdvent: true,          // A gift icon in the header in December that opens PTP's advent calendar
    menuHover: 'both',            // Pointing at a main menu item (Icons Beside Labels): 'both', 'sweep', 'spotlight' or 'card'
    logoHover: 'run',             // What it does on hover: 'run' (the film runs), 'step' (one frame forward), 'glow' or 'none'
    crumbStyle: 'bar',            // Breadcrumbs: 'bar', 'capsule', 'caps', 'title', 'underline' or 'classic'
    linkStyle: 'account',         // Your links beside the search: 'account', 'icons', 'capsules', 'caps' or 'classic'
    stylesheetView: 'cards',      // Stylesheet settings page: 'cards' or 'rows' (switch on the page; it remembers)
    profileCard: true,            // Profile pages: header card, stat tiles, ranking bars (false keeps PTP's layout)
    movieTitle: 'facts',          // Movie pages: 'facts' (the title with its year, and the director, runtime, language and IMDb rating on a line below) or 'classic'
    commentStyle: 'rail',         // Comments on movie pages: 'rail' (vote in its own column), 'badge', 'meter' or 'thread'
    commentAvatar: 'medium',      // Avatar beside each comment on movie pages: 'small', 'medium' or 'large'
    cardHover: 'expand',          // Movie cards in the cover grid: 'expand', 'lift', 'drawer' (opens on click), 'peek' or 'ptp' (the site's own)

    // Search looks
    search: {
      header: 'scope',            // 'scope' (one field + scope menu), 'unified' (wide field, scopes as tabs), 'strip' (all seven fields), 'classic'
      headerLinks: 'even',        // No longer used: the links now sit packed at each edge of the search
      advanced: 'drawer',         // Movies and Collections: 'drawer' (search first), 'sections', 'toolbar' or 'classic'
      requests: 'sections',       // Requests: 'sections', 'grid' (search first + format cards) or 'classic'
      moveToMore: ['nav_comments', 'nav_staffinbox'],   // Header links that move into the More menu
      settingsLink: true,         // The Noir Suite button at the end of the stats row
    },

    // Home page: new movies this week (IMDb), digital and physical releases (dvdsreleasedates.com)
    upcoming: {
      enabled: true,
      tabs: ['list', 'calendar', 'digital', 'physical'],
      defaultTab: 'list',         // The last tab you opened is remembered
      country: 'US',              // Release dates for this country, e.g. 'GB', 'TR'
      posterLinks: 'imdb',        // 'imdb' or 'letterboxd'
      cacheHours: 24,
      ptpCacheHours: 24,
      ptpCheckDelayMs: 1200,      // Pause between "Is it on PTP?" checks, to go easy on the site
    },

    // Movie page panels from IMDb (one request per movie, cached)
    imdb: {
      cacheDays: 7,
      parentsGuide: true,
      castPhotos: true,
      castMainRows: 1,            // Rows of main cast shown; the rest sit behind Supporting Cast
      techSpecs: true,
      boxOffice: true,
      awards: true,
      keywords: true,
      alternateVersions: true,
      soundtrack: true,
      moreLikeThis: true,
      certCountries: ['GB', 'US'],// Preferred age-rating country, in order
    },
  };

  /* ==========================================================================
     Noir Suite: what you pick in the panel is saved in Tampermonkey and laid over CONFIG
     (Tampermonkey menu → Noir Suite…, or More → Noir Suite)
     ========================================================================== */
  const LOOK_DEFAULTS = { tagVotes: 'segmented', potAdd: 'brass', background: 'black', posters: 'muted', density: 'comfortable', corners: 'soft', scrollbar: 'slab', textSize: 'standard', tagStyle: 'quiet', browseCols: 'lines', lightbox: 'strip', specsLook: 'rows', spoilerLook: 'redacted', postLinks: 'thick', selection: 'faint', openTorrents: 'raised' };
  const LOOK_CHOICES = {
    tagVotes: ['segmented', 'arrows'], potAdd: ['brass', 'plain'],
    background: ['charcoal', 'noir', 'black', 'pure'], posters: ['muted', 'colour', 'dim'], density: ['comfortable', 'compact'], corners: ['soft', 'sharp'], scrollbar: ['slab', 'pill'],
    textSize: ['small', 'standard', 'large', 'larger'], tagStyle: ['quiet', 'coloured', 'pills', 'plain'], browseCols: ['lines', 'panel', 'inset', 'none'], lightbox: ['strip', 'minimal'], specsLook: ['rows', 'tiles', 'strip', 'table'],
    spoilerLook: ['redacted', 'blur', 'smudge', 'hatched', 'brass', 'labelled'],
    postLinks: ['thick', 'full', 'dashed', 'tinted'], selection: ['faint', 'black', 'smoke'], openTorrents: ['raised', 'rail', 'mark'],
  };
  // Torrent tags, in the order they appear in a torrent's name
  const TAG_ORDER_KINDS = [
    ['resolution', 'Resolution', '1080p'], ['source', 'Source', 'Blu-ray'], ['remux', 'Remux', 'Remux'], ['codec', 'Codec / Disc', 'x264'],
    ['dv', 'Dolby Vision', 'DV HDR'], ['hdr', 'HDR', 'HDR'], ['audio', 'Audio', 'Atmos'], ['commentary', 'Commentary', 'Commentary'],
    ['other', 'Edition', '4K Restoration'], ['scene', 'Scene / Personal', 'Scene'], ['freeleech', 'Freeleech', '★ FL'], ['trumpable', 'Trumpable', 'Trumpable'],
    ['reported', 'Reported', '⚑ Reported'], ['status', 'Your Status', 'Seeding'], ['group', 'Release Group', 'CiNEPHiLES'], ['container', 'Container', 'MKV'],
  ];
  const TAG_ORDER_DEFAULT = TAG_ORDER_KINDS.map(([k]) => k);
  // Any saved order, cleaned up: unknown names dropped
  function tagOrderList(value = CONFIG.tags.order) {
    const raw = Array.isArray(value) ? value : String(value || '').split(',');
    const list = [...new Set(raw.map((k) => String(k).trim()).filter((k) => TAG_ORDER_DEFAULT.includes(k)))];
    TAG_ORDER_DEFAULT.forEach((k, i) => { if (!list.includes(k)) list.splice(Math.min(i, list.length), 0, k); });
    return list;
  }
  let BACKUP_FILES = false;   // Noir Suite → Backup → Include The Script And Theme

  const CRUMB_STYLES = ['bar', 'capsule', 'caps', 'title', 'underline', 'classic'];
  // Switches and choices that live in CONFIG: [read, write]
  const PREF_MAP = {
    time: [() => CONFIG.time.enabled, (v) => { CONFIG.time.enabled = v; }],
    highlight: [() => CONFIG.highlight.enabled, (v) => { CONFIG.highlight.enabled = v; }],
    markLargest: [() => CONFIG.markLargest, (v) => { CONFIG.markLargest = v; }],
    otherTrackers: [() => CONFIG.otherTrackers, (v) => { CONFIG.otherTrackers = !!v; }],
    otherLayout: [() => CONFIG.otherLayout, (v) => { if (['chips', 'line', 'fold', 'rows', 'sections'].includes(v)) CONFIG.otherLayout = v; }],
    trackerLabel: [() => CONFIG.trackerLabel, (v) => { if (['both', 'icon', 'text'].includes(v)) CONFIG.trackerLabel = v; }],
    otherSeeding: [() => CONFIG.otherSeeding, (v) => { CONFIG.otherSeeding = !!v; }],
    foldSD: [() => CONFIG.foldSDWhen1080p, (v) => { CONFIG.foldSDWhen1080p = v; }],
    revealAll: [() => CONFIG.revealAll, (v) => { if (['everything', 'unfolded'].includes(v)) CONFIG.revealAll = v; }],
    foldHD: [() => CONFIG.foldHDWhenUHDBluray, (v) => { CONFIG.foldHDWhenUHDBluray = v; }],
    largestDiscs: [() => CONFIG.largestCountsDiscs, (v) => { CONFIG.largestCountsDiscs = v; }],
    recentDays: [() => String(CONFIG.time.recentDays), (v) => { CONFIG.time.recentDays = Math.max(1, +v || 7); }],
    dimOthers: [() => CONFIG.highlight.dimOthers, (v) => { CONFIG.highlight.dimOthers = v; }],
    fileName: [() => CONFIG.highlight.fileNameTemplate, (v) => { if (v.trim()) CONFIG.highlight.fileNameTemplate = v; }],
    remuxLabel: [() => CONFIG.highlight.remuxType, (v) => { if (v.trim()) CONFIG.highlight.remuxType = v; }],
    discLabel: [() => CONFIG.highlight.discType, (v) => { if (v.trim()) CONFIG.highlight.discType = v; }],
    subsOrder: [() => (CONFIG.subtitles.alphabetical ? 'alpha' : 'track'), (v) => { CONFIG.subtitles.alphabetical = v !== 'track'; }],
    subsForced: [() => CONFIG.subtitles.hideForced, (v) => { CONFIG.subtitles.hideForced = v; }],
    tags: [() => CONFIG.tags.enabled, (v) => { CONFIG.tags.enabled = v; }],
    tagGroup: [() => CONFIG.tags.addReleaseGroup, (v) => { CONFIG.tags.addReleaseGroup = v; }],
    tagStatus: [() => CONFIG.tags.addStatus, (v) => { CONFIG.tags.addStatus = v; }],
    tagService: [() => CONFIG.tags.addWebSource, (v) => { CONFIG.tags.addWebSource = v; }],
    tagDvHdr: [() => CONFIG.tags.combineDolbyVisionHDR, (v) => { CONFIG.tags.combineDolbyVisionHDR = v; }],
    tagX265: [() => CONFIG.tags.hideX265WithHDR, (v) => { CONFIG.tags.hideX265WithHDR = v; }],
    tagRemuxCodec: [() => CONFIG.tags.hideCodecWithRemux !== false, (v) => { CONFIG.tags.hideCodecWithRemux = v; }],
    tagOrder: [() => tagOrderList().join(','), (v) => { CONFIG.tags.order = tagOrderList(v); }],
    backupFiles: [() => BACKUP_FILES, (v) => { BACKUP_FILES = v; }],
    subtitles: [() => CONFIG.subtitles.enabled, (v) => { CONFIG.subtitles.enabled = v; }],
    castPhotos: [() => CONFIG.imdb.castPhotos, (v) => { CONFIG.imdb.castPhotos = v; }],
    castRows: [() => (CONFIG.imdb.castMainRows >= 99 ? 'all' : String(CONFIG.imdb.castMainRows)), (v) => { CONFIG.imdb.castMainRows = v === 'all' ? 99 : Math.max(1, +v || 1); }],
    parentsGuide: [() => CONFIG.imdb.parentsGuide, (v) => { CONFIG.imdb.parentsGuide = v; }],
    techBox: [() => CONFIG.imdb.techSpecs || CONFIG.imdb.boxOffice, (v) => { CONFIG.imdb.techSpecs = CONFIG.imdb.boxOffice = v; }],
    awards: [() => CONFIG.imdb.awards, (v) => { CONFIG.imdb.awards = v; }],
    altVersions: [() => CONFIG.imdb.alternateVersions, (v) => { CONFIG.imdb.alternateVersions = v; }],
    soundtrack: [() => CONFIG.imdb.soundtrack, (v) => { CONFIG.imdb.soundtrack = v; }],
    keywordsMlt: [() => CONFIG.imdb.keywords || CONFIG.imdb.moreLikeThis, (v) => { CONFIG.imdb.keywords = CONFIG.imdb.moreLikeThis = v; }],
    upcoming: [() => CONFIG.upcoming.enabled, (v) => { CONFIG.upcoming.enabled = v; }],
    upcomingTab: [() => CONFIG.upcoming.defaultTab, (v) => { CONFIG.upcoming.defaultTab = v; }],
    upcomingCountry: [() => CONFIG.upcoming.country, (v) => { CONFIG.upcoming.country = v; }],
    posterLinks: [() => CONFIG.upcoming.posterLinks, (v) => { CONFIG.upcoming.posterLinks = v; }],
    menuStyle: [() => CONFIG.menuStyle, (v) => { if (['icons', 'capsule', 'caps', 'underline'].includes(v)) CONFIG.menuStyle = v; }],
    crumbStyle: [() => CONFIG.crumbStyle, (v) => { if (CRUMB_STYLES.includes(v)) CONFIG.crumbStyle = v; }],
    logoMark: [() => CONFIG.logoMark, (v) => { CONFIG.logoMark = !!v; }],
    festive: [() => CONFIG.festive, (v) => { if (['holidays', 'period', 'on', 'off'].includes(v)) CONFIG.festive = v; }],
    festiveFromM: [() => CONFIG.festiveFromM, (v) => { CONFIG.festiveFromM = String(v); }], festiveFromD: [() => CONFIG.festiveFromD, (v) => { CONFIG.festiveFromD = String(v); }],
    festiveToM: [() => CONFIG.festiveToM, (v) => { CONFIG.festiveToM = String(v); }], festiveToD: [() => CONFIG.festiveToD, (v) => { CONFIG.festiveToD = String(v); }],
    festiveLook: [() => CONFIG.festiveLook, (v) => { if (['popcorn', 'festoon', 'lights', 'none'].includes(v)) CONFIG.festiveLook = v; }],
    festiveSnow: [() => CONFIG.festiveSnow, (v) => { CONFIG.festiveSnow = !!v; }],
    festiveAdvent: [() => CONFIG.festiveAdvent, (v) => { CONFIG.festiveAdvent = !!v; }],
    menuHover: [() => CONFIG.menuHover, (v) => { if (['both', 'sweep', 'spotlight', 'card'].includes(v)) CONFIG.menuHover = v; }],
    logoHover: [() => CONFIG.logoHover, (v) => { if (['run', 'step', 'glow', 'none'].includes(v)) CONFIG.logoHover = v; }],
    linkStyle: [() => CONFIG.linkStyle, (v) => { if (['account', 'icons', 'capsules', 'caps', 'classic'].includes(v)) CONFIG.linkStyle = v; }],
    movieTitle: [() => CONFIG.movieTitle, (v) => { if (['facts', 'classic'].includes(v)) CONFIG.movieTitle = v; }],
    commentStyle: [() => CONFIG.commentStyle, (v) => { if (['rail', 'badge', 'meter', 'thread'].includes(v)) CONFIG.commentStyle = v; }],
    commentAvatar: [() => CONFIG.commentAvatar, (v) => { if (['small', 'medium', 'large'].includes(v)) CONFIG.commentAvatar = v; }],
    cardHover: [() => CONFIG.cardHover, (v) => { if (['expand', 'lift', 'drawer', 'peek', 'ptp'].includes(v)) CONFIG.cardHover = v; }],
    iconSet: [() => CONFIG.iconSet, (v) => { if (['noir', 'classic'].includes(v)) CONFIG.iconSet = v; }],
    threadsFromStart: [() => CONFIG.threadsFromStart, (v) => { CONFIG.threadsFromStart = v; }],
    mergeReplies: [() => CONFIG.mergeReplies, (v) => { CONFIG.mergeReplies = !!v; }],
    wikiLayout: [() => CONFIG.wikiLayout, (v) => { if (['noir', 'off'].includes(v)) CONFIG.wikiLayout = v; }],
    wikiGroups: [() => CONFIG.wikiGroups, (v) => { if (['index', 'rows', 'grid', 'chips'].includes(v)) CONFIG.wikiGroups = v; }],
    pageTitles: [() => CONFIG.pageTitles, (v) => { if (['band', 'classic'].includes(v)) CONFIG.pageTitles = v; }],
    wikiCurrent: [() => CONFIG.wikiCurrent, (v) => { if (['brass', 'dot', 'soft', 'outline', 'rail', 'solid', 'tile', 'raised', 'numbered'].includes(v)) CONFIG.wikiCurrent = v; }],
    randomPanel: [() => CONFIG.randomPanel, (v) => { if (['dice', 'ptp'].includes(v)) CONFIG.randomPanel = v; }],
    staffLayout: [() => CONFIG.staffLayout, (v) => { if (['tiles', 'cards', 'directory', 'off'].includes(v)) CONFIG.staffLayout = v; }],
    dnuOpen: [() => CONFIG.dnuOpen, (v) => { CONFIG.dnuOpen = v; }],
    displayScale: [() => CONFIG.displayScale, (v) => { if (['auto', 'off'].includes(v)) CONFIG.displayScale = v; }],
    whatsNew: [() => CONFIG.whatsNew, (v) => { if (['corner', 'center', 'off'].includes(v)) CONFIG.whatsNew = v; }],
    foldMemory: [() => CONFIG.foldMemory, (v) => { if (['kind', 'page'].includes(v)) CONFIG.foldMemory = v; }],
    uploadLayout: [() => CONFIG.uploadLayout, (v) => { if (['four', 'three', 'noir', 'off'].includes(v)) CONFIG.uploadLayout = v; }],
    backToTop: [() => CONFIG.backToTop, (v) => { CONFIG.backToTop = v; }],
    scrollButtons: [() => CONFIG.scrollButtons, (v) => { CONFIG.scrollButtons = v; }],
    favicon: [() => CONFIG.favicon, (v) => { CONFIG.favicon = v; }],
    alignSidebar: [() => CONFIG.alignSidebar, (v) => { CONFIG.alignSidebar = v; }],
    freezeAvatars: [() => CONFIG.freezeAvatars, (v) => { CONFIG.freezeAvatars = v; }],
    freezeSignatures: [() => CONFIG.freezeSignatures, (v) => { CONFIG.freezeSignatures = v; }],
  };
  const PREFS = (() => {
    let p = {};
    try {
      if (typeof GM_getValue === 'function') p = { ...(GM_getValue('searchLook', {}) || {}), ...(GM_getValue('noirPrefs', {}) || {}) };
    } catch { /* no GM storage */ }
    return p && typeof p === 'object' ? p : {};
  })();
  const PREF_DEFAULTS = Object.fromEntries(Object.entries(PREF_MAP).map(([k, [get]]) => [k, get()]));   // CONFIG before your picks
  for (const [k, [, set]] of Object.entries(PREF_MAP)) {
    if (!(k in PREFS) || typeof PREFS[k] !== typeof PREF_DEFAULTS[k]) continue;
    try { set(PREFS[k]); } catch { /* bad value, keep CONFIG */ }
  }
  const LOOK_NOW = { ...LOOK_DEFAULTS };
  // Background level: how many steps (out of 255) every grey moves from the theme's own "Black". Set once the saved choice is read, below
  let NOIR_SHADE = 0;
  const noirGrey = (v) => '#' + Math.max(0, Math.min(255, v + NOIR_SHADE)).toString(16).padStart(2, '0').repeat(3);
  // The suite's own dark greys (backgrounds, borders, shadows; never text) move by the same step, so every level changes the whole page evenly
  const noirShade = (css) => !NOIR_SHADE ? css : css.replace(/([\w-]+)(\s*:\s*)([^;{}]*)/g, (all, prop, sep, val) =>
    !val.includes('#') || /^(color|fill|stroke|caret-color|-webkit-text-fill-color)$/i.test(prop) ? all
      : prop + sep + val.replace(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/gi, (m, hx) => {
        const f = (hx.length === 3 ? hx.replace(/./g, '$&$&') : hx).toLowerCase(), v = parseInt(f.slice(0, 2), 16);
        return f.slice(0, 2) === f.slice(2, 4) && f.slice(2, 4) === f.slice(4) && v <= 0x44 ? noirGrey(v) : m;
      }));
  for (const [k, list] of Object.entries(LOOK_CHOICES)) if (list.includes(PREFS[k])) LOOK_NOW[k] = PREFS[k];
  const CLASSIC_ICONS = CONFIG.iconSet === 'classic';   // Noir Suite → Home & Extras → Icons
  document.documentElement.classList.toggle('ptp-classic-icons', CLASSIC_ICONS);   // Lets the theme keep PTP's own editor pictures for Classic
  const ACCENT_HEX = '#c8a96a';   // The theme's brass, for the drawn check marks

  const BOOT = { font: null };   // Set below when the suite's own copy of the font is in use: the page waits for it before it shows
  try { performance.mark('ptp-noir-start'); } catch (e) { /* timing marks are only for measuring */ }
  (function applyLook() {
    const L = LOOK_NOW, root = document.documentElement, out = [];
    NOIR_SHADE = { charcoal: 20, noir: 8, black: 0, pure: -8 }[L.background] || 0;
    if (CLASSIC_ICONS) out.push(`html:root { --ico-up: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M12 19V5M6 11l6-6 6 6%27/%3E%3C/svg%3E") !important; --ico-down: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M12 5v14M18 13l-6 6-6-6%27/%3E%3C/svg%3E") !important; --ico-percent: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M19 5L5 19%27/%3E%3Ccircle cx=%277%27 cy=%277%27 r=%272.5%27/%3E%3Ccircle cx=%2717%27 cy=%2717%27 r=%272.5%27/%3E%3C/svg%3E") !important; --ico-warning: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M12 3.5L21.5 20h-19z%27/%3E%3Cpath d=%27M12 10v4.5M12 17.4v.1%27/%3E%3C/svg%3E") !important; --ico-linkoff: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M9.5 17H7a5 5 0 0 1-1-9.9M14.5 7H17a5 5 0 0 1 2.6 9.3M8 12h2.5M3 3l18 18%27/%3E%3C/svg%3E") !important; --ico-dot: url("data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%23000%27%20stroke-width=%272%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27%3E%3Ccircle%20cx=%2712%27%20cy=%2712%27%20r=%274%27/%3E%3C/svg%3E") !important; --ico-unread: url("data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%23000%27%20stroke-width=%272%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27%3E%3Cpath%20d=%27M13%205H4.5v14.5l4-3.5h11V11%27/%3E%3Ccircle%20cx=%2719%27%20cy=%275.5%27%20r=%272.2%27%20fill=%27%23000%27/%3E%3C/svg%3E") !important; --ico-chat: url("data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%23000%27%20stroke-width=%272%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27%3E%3Cpath%20d=%27M4.5%205h15v11h-11l-4%203.5z%27/%3E%3C/svg%3E") !important; }`);
    // Background: the theme is drawn at Black; the other levels move every page, panel and field grey by the same step
    const grey = noirGrey;
    const shadeVars = NOIR_SHADE ? `html:root { --bg: ${grey(5)}; --surface: ${grey(8)}; --panel: ${grey(12)}; --panel-head: ${grey(12)}; --raised: ${grey(19)}; --hover: ${grey(22)};
      --field: ${grey(7)}; --check-fill: ${grey(17)}; --border: ${grey(34)}; --border-strong: ${grey(51)}; }` : '';
    // Tag votes in the sidebar: drawn minus / plus (or down / up) icons in place of PTP's "-" and "+" characters
    const MASK = (d) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'>${d}</svg>`)}")`;
    const VOTE = 'html :is(.box_tags .list > li > div, #similar_movies_list > li > div, li.ptp-vrow > div.ptp-votes)';
    // The rows themselves, so the votes line up even before a newer theme reaches the browser
    out.push(`html .box_tags .list > li { display: flex; align-items: center; gap: 8px; }
      html :is(.box_tags .list, #similar_movies_list) > li > br, html li.ptp-vrow > br { display: none; }
      html li.ptp-vrow { position: relative; display: block; min-height: 0 !important; padding: 6px 96px 6px 0 !important; line-height: 20px !important; }
      html li.ptp-vrow > :not(.ptp-votes), html li.ptp-vrow > :not(.ptp-votes) > * { float: none !important; display: inline !important; }
      html li.ptp-vrow > div.ptp-votes { position: absolute; top: 50%; right: 0; float: none !important; margin: 0 !important; transform: translateY(-50%); }
      html .box_tags .list > li > div { margin-left: auto !important; float: none !important; }
      html #similar_movies_list > li { position: relative; display: block; min-height: 0 !important; padding: 6px 96px 6px 0 !important; line-height: 20px !important; }
      html #similar_movies_list > li > div { position: absolute; top: 50%; right: 0; float: none !important; margin: 0 !important; transform: translateY(-50%); }`);
    const [lo, hi] = L.tagVotes === 'arrows' ? [MASK("<path d='m6 9 6 6 6-6'/>"), MASK("<path d='m6 15 6-6 6 6'/>")] : [MASK("<path d='M5 12h14'/>"), MASK("<path d='M12 5v14M5 12h14'/>")];
    out.push(`${VOTE} > a { display: flex !important; align-items: center; justify-content: center; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important;
        background: transparent !important; box-shadow: none !important; font-size: 0 !important; transition: color .2s, background-color .2s; }
      ${VOTE} > a > * { display: none !important; }
      ${VOTE} > a::before { content: ''; background: currentColor; -webkit-mask: ${lo} center / contain no-repeat; mask: ${lo} center / contain no-repeat; }
      ${VOTE} > a:last-child::before { -webkit-mask-image: ${hi}; mask-image: ${hi}; }
      ${VOTE} > a:hover { color: var(--accent, #c8a96a) !important; background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent) !important; }`);
    if (L.tagVotes === 'arrows') out.push(`${VOTE} { display: inline-grid !important; grid-template-columns: 22px minmax(2.6ch, auto) 22px !important; column-gap: 2px !important; align-items: center;
        color: var(--muted, #9b9a95) !important; font: 600 12.5px/1 var(--font, inherit) !important; font-variant-numeric: tabular-nums; }
      ${VOTE} > a { width: 22px !important; height: 22px !important; border-radius: 5px !important; color: var(--faint, #62615d) !important; }
      ${VOTE} > a::before { width: 14px; height: 14px; }`);
    else out.push(`${VOTE} { display: inline-grid !important; grid-template-columns: 24px minmax(30px, auto) 24px !important; column-gap: 0 !important; align-items: stretch !important;
        height: 24px; overflow: hidden; border: 1px solid var(--border-strong, #333); border-radius: var(--radius, 6px); background: var(--raised, #131313);
        color: var(--text, #ecebe6) !important; font: 600 12px/22px var(--font, inherit) !important; font-variant-numeric: tabular-nums; text-align: center; }
      ${VOTE} > a { width: 24px !important; height: auto !important; color: var(--muted, #9b9a95) !important; }
      ${VOTE} > a:first-child { border-right: 1px solid var(--border-strong, #333) !important; }
      ${VOTE} > a:last-child { border-left: 1px solid var(--border-strong, #333) !important; }
      ${VOTE} > a::before { width: 12px; height: 12px; }`);
    // Freeleech Pot: the theme makes Add the brass main button; Plain gives it the same look as Preview
    if (L.potAdd === 'plain') out.push(`html #freeleech_pot div.form__input > input[type="submit"] { border-color: var(--border-strong, #333); background: transparent; color: var(--text, #ecebe6); font-weight: 500; }
      html #freeleech_pot div.form__input > input[type="submit"]:hover { border-color: var(--accent, #c8a96a); background: transparent; color: var(--accent, #c8a96a); }`);
    if (L.posters === 'colour') out.push('html:root { --poster-filter: none !important; }');
    if (L.posters === 'dim') out.push('html:root { --poster-filter: brightness(.82) !important; }');
    if (L.corners === 'sharp') out.push('html:root { --radius: 2px !important; --radius-sm: 2px !important; }');
    // Scrollbar: the theme draws a brass slab; Pill rounds it into a slimmer capsule (Chrome, Edge and Safari; Firefox keeps its own shape)
    if (L.scrollbar === 'pill') out.push('::-webkit-scrollbar-thumb { border-width: 3px !important; border-radius: 12px !important; }');
    const zoom = { small: .93, large: 1.07, larger: 1.14 }[L.textSize];
    if (zoom) out.push(`#wrapper > :not(#header) { zoom: ${zoom}; }`);
    if (L.density === 'compact') {
      root.classList.add('noir-compact');
      out.push(`html:root { --gap: 10px !important; --gutter: 16px !important; }
        html.noir-compact :is(.panel__heading, .table--panel-like > thead > tr > th, .table--panel-like > thead > tr > td) { padding-top: 8px !important; padding-bottom: 8px !important; }
        html.noir-compact .panel__body { padding: 10px 12px !important; }
        html.noir-compact :is(.table > thead > tr > th, .table > thead > tr > td, .table > tbody > tr > th, .table > tbody > tr > td, .table > tfoot > tr > td, .table > tr > td) { padding-top: 6px !important; padding-bottom: 6px !important; }
        html.noir-compact :is(.basic-movie-list__torrent-row, .group_torrent) > td { padding-top: 4px !important; padding-bottom: 4px !important; }
        html.noir-compact .forum-post__body, html.noir-compact .forum_post .body { padding: 10px 12px !important; }`);
    }
    // Browse, list view: the theme draws thin full-height column lines on the table itself
    const BL = 'html table.basic-movie-list';
    const at = (n, c) => `linear-gradient(${c}, ${c}) right calc(${n} - 1px) top / 1px 100% no-repeat`;
    const BN = 'var(--bl-num)', BS = 'var(--bl-size)', BT = 'var(--bl-time)';
    if (L.browseCols === 'panel') out.push(`${BL} { background: ${at(BN, '#1f1f1f')}, ${at(BN + ' * 2', '#1f1f1f')}, ${at(BN + ' * 3', '#1f1f1f')}, ${at(`${BN} * 3 + ${BS}`, '#1f1f1f')},
        ${at(`${BN} * 3 + ${BS} + ${BT}`, '#3c3c3c')}, linear-gradient(rgba(255, 255, 255, .032), rgba(255, 255, 255, .032)) right top / calc(${BN} * 3 + ${BS} + ${BT}) 100% no-repeat,
        var(--panel) !important; }`);
    if (L.browseCols === 'inset') out.push(`${BL} { background: var(--panel) !important; }
      ${BL} > * > tr > :is(th, td):nth-last-child(-n+5):not(:first-child) { background: linear-gradient(#2a2a2a, #2a2a2a) left center / 1px calc(100% - 22px) no-repeat !important; }`);
    if (L.browseCols === 'none') out.push(`${BL} { background: var(--panel) !important; }`);
    // Inline spoilers: the theme draws Redacted; the other looks are laid over it. Every look keeps the box the same size on hover
    const SP = 'html :is(span, a).spoiler', SPH = `${SP}:not(.spoiler-show, :hover)`, SPR = `${SP}:is(:hover, .spoiler-show)`;
    if (L.spoilerLook === 'blur') out.push(`${SPH} { background: color-mix(in srgb, var(--text) 8%, transparent) !important; color: var(--text) !important; filter: blur(4.5px); }
      ${SPH} :is(a, img) { color: inherit !important; visibility: visible !important; }
      ${SP} { transition: filter var(--ease), background-color var(--ease); } ${SPR} { background: transparent !important; filter: none; }`);
    if (L.spoilerLook === 'smudge') out.push(`${SP} { border-radius: 0; transition: color var(--ease), text-shadow var(--ease); }
      ${SPH} { background: transparent !important; text-shadow: 0 0 7px color-mix(in srgb, var(--text) 60%, transparent); }
      ${SPR} { background: transparent !important; text-shadow: none; }`);
    if (L.spoilerLook === 'hatched') out.push(`${SPH} { background: repeating-linear-gradient(135deg, #2c2b28 0 3px, #1b1a18 3px 7px) !important; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .05); }`);
    if (L.spoilerLook === 'brass') out.push(`${SP} { border-radius: 3px 3px 0 0; box-shadow: inset 0 -1.5px 0 color-mix(in srgb, var(--accent) 70%, transparent); }
      ${SPH} { background: color-mix(in srgb, var(--accent) 13%, #151515) !important; }
      ${SPR} { background: color-mix(in srgb, var(--accent) 7%, transparent) !important; }`);
    if (L.spoilerLook === 'labelled') out.push(`${SP}::before { content: ""; display: inline-block; width: 13px; height: 13px; margin: 0 6px -2px 2px; background: var(--accent);
        -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49'/%3E%3Cpath d='M14.084 14.158a3 3 0 0 1-4.242-4.242'/%3E%3Cpath d='M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143'/%3E%3Cpath d='m2 2 20 20'/%3E%3C/svg%3E") center / contain no-repeat; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49'/%3E%3Cpath d='M14.084 14.158a3 3 0 0 1-4.242-4.242'/%3E%3Cpath d='M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143'/%3E%3Cpath d='m2 2 20 20'/%3E%3C/svg%3E") center / contain no-repeat; }
      ${SPR} { background: color-mix(in srgb, var(--accent) 8%, transparent) !important; }`);
    // Links in posts and comments, and selected text: the theme draws Thick Underline and Faint Brass; the other looks are laid over them
    const PL = 'html :is(.forum-post__body, .forum-post__bodyguard) a:not(.username, .spoiler, .ptp-link, .ptp-dbtn, [onclick*="BBCode.spoiler"], [title="BBCode help"], h2 a, :has(img))', BRASS = (n) => `color-mix(in srgb, var(--accent) ${n}%, transparent)`;
    if (L.postLinks === 'full') out.push(`${PL} { text-decoration: underline 1px var(--accent); text-underline-offset: 3px; }`);
    if (L.postLinks === 'dashed') out.push(`${PL} { text-decoration: underline dashed 1px ${BRASS(75)}; text-underline-offset: 3px; }`);
    if (L.postLinks === 'tinted') out.push(`${PL} { padding: 1px 3px; border-radius: 3px; background: ${BRASS(10)}; text-decoration: underline 1px ${BRASS(50)}; text-underline-offset: 3px; -webkit-box-decoration-break: clone; box-decoration-break: clone; }`);
    if (L.postLinks !== 'thick') out.push(`${PL}:hover { text-decoration-color: var(--accent); }`);
    if (L.selection === 'black') out.push('html ::selection { background: var(--accent); color: var(--accent-text, #0a0a0a); }');
    if (L.selection === 'smoke') out.push('html ::selection { background: color-mix(in srgb, var(--text) 20%, transparent); color: unset; }');
    // Opened torrents: the theme draws Raised Row. The rail looks put the details on one surface, with hairlines in place of boxes
    out.push(`html tr.group_torrent_header:has(+ tr.torrent_info_row:not(.hidden)) { opacity: 1 !important; }
      html tr.torrent_info_row:not(.hidden) > td { background: color-mix(in srgb, var(--text) 3%, var(--bg)) padding-box !important; border-bottom: 12px solid var(--bg) !important; }`);
    if (L.openTorrents === 'raised') out.push('html tr.group_torrent_header:has(+ tr.torrent_info_row:not(.hidden)) > td { background: color-mix(in srgb, var(--text) 10%, var(--bg)) !important; border-color: var(--border-strong) !important; }');
    if (L.openTorrents !== 'raised') {
      const OD = 'html tr.torrent_info_row:not(.hidden) > td', OH = 'html tr.group_torrent_header:has(+ tr.torrent_info_row:not(.hidden)) > td', OP = `${OD} > .movie-page__torrent__panel`;
      const [w, body] = L.openTorrents === 'rail' ? [2, 'inset 2px 0 0 var(--accent)'] : [3, 'inset 1px 0 0 color-mix(in srgb, var(--accent) 35%, transparent)'];
      out.push(`${OH} { background: color-mix(in srgb, var(--text) 8%, var(--bg)) !important; border-color: var(--border) !important; }
        ${OH}:first-child { box-shadow: inset ${w}px 0 0 var(--accent) !important; }
        ${OD} { position: relative; padding: 0 12px 12px !important; }
        ${OD}::after { content: ""; position: absolute; inset: -1px 0 0; z-index: 1; box-shadow: ${body}; pointer-events: none; }
        ${OP} { margin: 0 -12px !important; border: 0 !important; border-top: 1px solid var(--hairline) !important; border-radius: 0 !important; background: none !important; }
        ${OP}.torrent_info_first_block { border-top: 0 !important; }
        ${OD} > .linkbox { margin: 0 0 12px !important; }`);
    }
    // Quiet Pills: every tag in the same box; colour only where it means something. 1px on top centres the capitals by eye (measured)
    if (L.tagStyle === 'quiet') out.push(`html .ptp-tag { display: inline-block; box-sizing: border-box; height: 22px; margin: 1px 4px 1px 0; padding: 1px 7px 0;
        border: 1px solid var(--border-strong, #333); border-radius: 5px; background: var(--raised, #131313); line-height: 19px; font-size: .94em; vertical-align: middle; white-space: nowrap; }
      html .ptp-tag-sep { display: none; }
      html body .ptp-tag[data-kind] { color: var(--text, #ecebe6); font-weight: 500; }
      html body .ptp-tag[data-kind="resolution"] { font-weight: 600; }
      html body .ptp-tag[data-kind="source"] { color: #a9b9cf; }
      html body .ptp-tag:is([data-kind="codec"], [data-kind="container"], [data-kind="other"], [data-kind="audio"], [data-kind="dv"], [data-kind="hdr"], [data-kind="status"]) { color: var(--muted, #9b9a95); }
      html body .ptp-tag:is([data-kind="remux"], [data-kind="scene"]) { color: var(--accent, #c8a96a); }
      html body .ptp-tag[data-kind="group"] { color: #b4a9c8; }
      html body .ptp-tag[data-kind="freeleech"] { color: var(--green, #6fbf86); }
      html body .ptp-tag[data-kind="trumpable"] { color: #d39a5a; }
      html body .ptp-tag[data-kind="reported"] { color: var(--red, #c9776f); }
      html body .ptp-tag[data-kind="status"]:is([data-tag="Seeding"], [data-tag="Uploaded"]) { color: var(--green, #6fbf86); }
      html body .ptp-tag[data-kind="status"][data-tag="Leeching"] { color: var(--red, #c9776f); }
      html body .ptp-tag__src { color: inherit !important; }`);
    if (L.tagStyle === 'plain') out.push('html .ptp-tag, html .ptp-tag__src { color: inherit !important; }');
    if (L.tagStyle === 'pills') out.push(`html .ptp-tag { display: inline-block; box-sizing: border-box; height: 22px; margin: 1px 4px 1px 0; padding: 1px 6px 0;
        border: 1px solid color-mix(in srgb, currentColor 38%, transparent); border-radius: 4px; line-height: 19px; font-size: .94em; vertical-align: middle; white-space: nowrap; }
        html .ptp-tag-sep { display: none; }`);
    // Freeze: animated images stay hidden until their still frame is drawn; hovering plays the real one
    const moving = ':is([src*=".gif" i], [src*=".webp" i], [src*=".apng" i])';
    const freeze = [CONFIG.freezeAvatars && '.forum-post__avatar img:not(.forum-post__avatar__partyhat)',
      CONFIG.freezeSignatures && ':is(.signature, .forum-post__signature, .sig, .user_title) img'].filter(Boolean);
    if (freeze.length) out.push(`:is(${freeze.join(', ')})${moving}:not([data-ptp-frozen]) { visibility: hidden !important; }
        :not(:hover) > img[data-ptp-frozen="1"] { display: none !important; }
        :hover > canvas.ptp-freeze { display: none !important; }`);
    // Until the suite has rebuilt them, the parts it rearranges stay invisible, so the page doesn't jump
    const S = CONFIG.search || {}, pick = (k) => PREFS[k] || S[k];
    const cloak = [
      pick('header') !== 'classic' && S.header !== false && '#header',
      // The page itself too: otherwise the old search forms and [bracket] links show for a moment
      '#content', '#footer',
      pick('advanced') !== 'classic' && S.advanced !== false && '.filter_torrents',
      pick('requests') !== 'classic' && S.requests !== false && '#request-search-form',
      (CONFIG.tags.enabled || CONFIG.time.enabled) && ':is(#torrent-table, .torrent_table)',
      CONFIG.alignSidebar && '.sidebar',
      CONFIG.commentStyle && '#comments-container > .forum-post',
      'a.panel__heading__toggler', 'a.toggle',
    ].filter(Boolean);
    // Bigger screens get a bigger interface
    if (CONFIG.displayScale !== 'off') {
      const steps = [[2200, 1.06], [2560, 1.12], [3000, 1.2], [3440, 1.3], [3840, 1.4]];
      out.push(steps.map(([w, z]) => `@media (min-width: ${w}px) { html:root { --ptp-z: ${z}; } }`).join('\n'));
      out.push('html:root body > #wrapper { zoom: var(--ptp-z, 1); min-height: calc(100dvh / var(--ptp-z, 1)) !important; }');
    }
    root.classList.add('ptp-boot', 'ptp-still');
    out.push(`html.ptp-boot :is(${cloak.join(', ')}) { visibility: hidden !important; }`);
    // While the page loads, nothing animates: otherwise buttons and fields fade from the plain look into Noir's on every page
    out.push('html.ptp-still *, html.ptp-still *::before, html.ptp-still *::after { transition: none !important; }');
    out.push('html.ptp-arrive :is(#content, body > #wrapper > .page__main-content) { animation: ptp-arrive .48s cubic-bezier(.32, .72, 0, 1) backwards; } @keyframes ptp-arrive { from { opacity: 0; transform: translateY(6px); } }');
    // Never leave anything hidden for long if something goes wrong
    const reveal = () => { if (root.matches('.ptp-boot, .ptp-still')) root.classList.remove('ptp-boot', 'ptp-still'); root.classList.add('ptp-ready'); };
    const arm = () => setTimeout(reveal, 1500);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arm, { once: true }); else arm();
    setTimeout(reveal, 10000);   // Never leave anything hidden for long if something goes wrong
    // The Noir tab icon goes in before PTP's own, so the tab doesn't show PTP's icon first
    if (CONFIG.favicon && !document.getElementById('ptp-noir-favicon')) {
      const fav = document.createElement('link');
      fav.id = 'ptp-noir-favicon'; fav.rel = 'icon'; fav.type = 'image/svg+xml';
      fav.href = 'data:image/svg+xml,' + encodeURIComponent(NOIR_FAVICON);
      (document.head || root).append(fav);
    }
    // The theme loads Inter from Google with font-display: optional
    try {
      const kept = typeof GM_getValue === 'function' ? GM_getValue('noirFont', null) : null;
      if (kept && kept.css) {
        out.unshift(kept.css + '\nhtml:root { --font: "Noir Inter", "Inter", "Segoe UI", system-ui, -apple-system, sans-serif; }');
        // Asked for right away, so it is unpacked while the page is still arriving
        BOOT.font = () => Promise.all(['400', '500', '600'].map((w) => document.fonts.load(w + ' 13px "Noir Inter"')));
      }
      if ((!kept || Date.now() - (kept.at || 0) > 30 * 864e5) && typeof GM_xmlhttpRequest === 'function') setTimeout(keepFont, 3000);
    } catch (e) { /* storage off: the theme's own font loading still works */ }
    // Open the font server connection early, so the theme's Inter font arrives sooner on first visits
    if (!document.querySelector('link[rel="preconnect"][href="https://fonts.gstatic.com"]')) {
      const pc = document.createElement('link');
      pc.rel = 'preconnect'; pc.href = 'https://fonts.gstatic.com'; pc.crossOrigin = '';
      (document.head || root).append(pc);
    }
    const s = document.createElement('style');
    s.id = 'ptp-noir-prefs';
    s.textContent = shadeVars + '\n' + noirShade(out.join('\n'));
    (document.head || root).append(s);
    if (BOOT.font) { try { const asked = BOOT.font().catch(() => {}); BOOT.font = () => asked; } catch (e) { BOOT.font = null; } }
  })();

  // Fetches Inter's Latin letters once (one file holds every weight) and keeps it
  function keepFont() {
    const get = (url, type) => new Promise((ok, fail) => GM_xmlhttpRequest({ method: 'GET', url, responseType: type, timeout: 20000, onload: (r) => (r.status === 200 ? ok(r.response) : fail(r.status)), onerror: fail, ontimeout: fail }));
    get('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=block', 'text').then(async (css) => {
      // Google lists the font per alphabet; only the "latin" blocks are kept (PTP's text), and they all point at one file
      const blocks = [...String(css).matchAll(/\/\*\s*latin\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)].map((m) => m[1]);
      const url = blocks.map((b) => (b.match(/url\((https:[^)]+\.woff2)\)/) || [])[1]).find(Boolean);
      const range = (blocks[0] && (blocks[0].match(/unicode-range:\s*([^;]+);/) || [])[1]) || 'U+0000-00FF';
      if (!url) return;
      const buf = await get(url, 'arraybuffer');
      const bytes = new Uint8Array(buf);
      if (bytes.length < 10000 || bytes.length > 400000) return;
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      const face = `@font-face { font-family: "Noir Inter"; font-style: normal; font-weight: 100 900; font-display: block; src: url(data:font/woff2;base64,${btoa(bin)}) format("woff2"); unicode-range: ${range}; }`;
      GM_setValue('noirFont', { css: face, at: Date.now() });
    }).catch(() => { /* try again on a later page */ });
  }

  // Everything below needs the page, so it waits for the document to be read (still before most first paints)
  const afterBuild = [];

  function main() {
  /* ==========================================================================
     Utilities
     ========================================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // h('a.class', { href, onclick }, ...children)
  function h(tag, props = {}, ...children) {
    const [name, ...classes] = tag.split('.');
    const el = document.createElement(name || 'div');
    if (classes.length) el.className = classes.join(' ');
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'style') el.style.cssText = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k in el && k !== 'list') el[k] = v;
      else el.setAttribute(k, v);
    }
    for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c);
    if (name === 'style' && NOIR_SHADE) el.textContent = noirShade(el.textContent);
    return el;
  }

  // Each part of the suite runs on its own, so one failing never stops the rest
  const BUILD = 'Dec 22 · 101';
  try { document.documentElement.dataset.ptpNoirBuild = BUILD; } catch (e) { /* only a label */ }
  const TIMES = {};
  const safe = (fn) => {
    const t0 = performance.now();
    try { fn(); } catch (e) { console.warn('[PTP Noir Suite]', fn.name, e); }
    const ms = performance.now() - t0;
    if (ms >= 1) TIMES[fn.name || 'part'] = Math.round(ms * 10) / 10;
  };
  try { (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window).ptpNoirTimes = TIMES; } catch (e) { /* only a measuring aid */ }

  // One watcher for the whole page: callbacks run at most once per frame after the page changes
  const pageWatchers = [];
  let pageObserver = null;
  function onPageChange(fn) {
    pageWatchers.push(fn);
    if (pageObserver) return;
    let queued = false;
    pageObserver = new MutationObserver((records) => {
      if (queued || records.every((r) => !r.addedNodes.length)) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        pageObserver.takeRecords();
        const t0 = performance.now();
        for (const f of pageWatchers) { try { f(); } catch (e) { console.warn('[PTP Noir Suite]', e); } }
        TIMES.pageChanges = Math.round(((TIMES.pageChanges || 0) + performance.now() - t0) * 10) / 10;
      });
    });
    pageObserver.observe(document.body, { childList: true, subtree: true });
  }

  // Throttle for resize work
  const onResize = (fn) => { let t = 0; window.addEventListener('resize', () => { cancelAnimationFrame(t); t = requestAnimationFrame(fn); }, { passive: true }); };

  // Cached IMDb, TMDB and release data is cleared out once a day so Tampermonkey storage doesn't grow forever
  function pruneCache() {
    if (typeof GM_listValues !== 'function') return;
    try {
      const now = Date.now();
      if (now - (+GM_getValue('lastPrune', 0)) < 86400000) return;
      GM_setValue('lastPrune', now);
      const maxAge = Math.max(CONFIG.imdb.cacheDays * 86400000, 30 * 86400000);
      for (const key of GM_listValues()) {
        if (!/^(imdb\d*_|tmdb\d*_|upcoming_)/.test(key)) continue;
        if (key === 'upcoming_ptp') continue;
        try { const v = JSON.parse(GM_getValue(key, 'null')); if (!v || !v.at || now - v.at > maxAge) GM_deleteValue(key); } catch (e) { GM_deleteValue(key); }
      }
    } catch (e) { /* Housekeeping only */ }
  }
  setTimeout(pruneCache, 4000);

  const path = location.pathname;
  const params = new URLSearchParams(location.search);
  const isMoviePage = path === '/torrents.php' && params.has('id');

  const plural = (n, one, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`;
  // Trackers Noir can ask for the same movie. The UNIT3D ones need the user's own API key, kept apart from the settings so it never
  // ends up in a Backup. The "session" ones have a switch instead: their own list page is read with the browser's sign-in
  const NOIR_TRACKERS = {
    AITHER: { code: 'ATH', name: 'Aither', host: 'aither.cc', kind: 'unit3d', hint: 'Your Profile → API Keys' },
    BHD: { code: 'BHD', name: 'BeyondHD', host: 'beyond-hd.me', kind: 'session', hint: 'No key needed, as long as you are signed in to BeyondHD in this browser.' },
    BLU: { code: 'BLU', name: 'Blutopia', host: 'blutopia.cc', kind: 'unit3d', hint: 'On Blutopia: Your Profile → API Keys → Create, with the Search and Download scopes ticked. Search alone is turned down.' },
    TIK: { code: 'TIK', name: 'Cinematik', host: 'cinematik.net', kind: 'unit3d', hint: 'Your Profile → API Keys' },
    DP: { code: 'DKP', name: 'DarkPeers', host: 'darkpeers.org', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    HDB: { code: 'HDB', name: 'HDBits', host: 'hdbits.org', kind: 'session', hint: 'No key needed, as long as you are signed in to HDBits in this browser.' },
    HHD: { code: 'HHD', name: 'HomieHelpDesk', host: 'homiehelpdesk.net', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    HUNO: { code: 'HUN', name: 'HUNO', host: 'hawke.uno', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API' },
    IFL: { code: 'IFL', name: 'Infinity Library', host: 'infinitylibrary.net', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    LDU: { code: 'LDU', name: 'LDU', host: 'theldu.to', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    LST: { code: 'LST', name: 'LST', host: 'lst.gg', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    LUME: { code: 'LUM', name: 'Luminarr', host: 'luminarr.me', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    OTW: { code: 'OTW', name: 'OldToons World', host: 'oldtoons.world', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    OE: { code: 'ONE', name: 'OnlyEncodes', host: 'onlyencodes.cc', kind: 'unit3d', hint: 'Your Profile → API Keys' },
    RAS: { code: 'RAS', name: 'Rastastugan', host: 'rastastugan.org', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    RFX: { code: 'RFX', name: 'ReelFliX', host: 'reelflix.cc', kind: 'unit3d', hint: 'Your Profile → API Keys' },
    RMC: { code: 'RMC', name: 'Retro Movies Club', host: 'retro-movies.club', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    SP: { code: 'SPL', name: 'Seedpool', host: 'seedpool.org', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    ULCX: { code: 'ULC', name: 'Upload.cx', host: 'upload.cx', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    YOINK: { code: 'YNK', name: 'Yoinked', host: 'yoinked.org', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
    YUS: { code: 'YUS', name: 'YU-Scene', host: 'yu-scene.net', kind: 'unit3d', hint: 'Your Profile → Settings → Security → API Key' },
  };
  // Each tracker's own icon, as carried by Audionut's "Add releases from other trackers" (MIT). Stored here, so no tracker is contacted to show one
  const NOIR_TRACKER_ICONS = {"BHD":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAABm1BMVEUAAAAZS9cgXc8jYswjY8siYMwgXM8cStogXM8eWNAAAP8hXc8gXM4gWs4laMkfWNAbR9kZStghW8sgW88jYMkhYMsjYssjY8sjY8shYcsiX8sgW8wgWc0ZRtckZ8kjZ8kfWdInacomacoeWtAAAP8hW8shXMwgWM8gWs4XRNYgWcwjY8siYMshXM0ZTNYladEob9Uma80lackma8wnb9QmatQqd+UmbM4laMkmackbYsYeZMcqd+Qqd+YmacodY8ZGe9c4ctMfZcYlacoladInbM4jZ8gfZMcMVsTN1/ijt/IJVMIgZcclaMgmatUob9YSW8UHUsNLftf////8+f8sZdQNV8UUXMYnb9U4b9WzxPTJ1fb19v/s7v/Q2vm6yPc3cNMhZsceYcqtwPH9/v/+/v+ct+obYcciZsgmasomaMkgZscJVMSSreuHp+cHU8IiZscOWcNpk95ok94PWcMPWcSyx/CVru2SrOyyxvEQWcQfZMh0leZIedkMVsMLVsM/dNZzluYhZcgYX8YXX8UkaMgZYMUnbM8ladQQmoZOAAAAL3RSTlMAM6Xn+u+qN5afAsPMkf6dLzSjqefs+fv87OumpzP+/p3+/pcBxsKZlzim+eakMhtflnAAAAD5SURBVHicYwABRiZmFhZWNnYwBwg49A0MjYyMTUw5ucB8bjNzC0sra0sLcxsekAivrR2fhb2Do5OFhbMZPwODgIsrn5u7h6eXt4+br7mfIIOQv6VbQGBQcEhoWLibZYQwg4ihfWRUdExwcGxcfIK9sSiDmHNiUnJwcEpqcHBaeoaROINYZlZ2Tm4wEOTlF2QZSTBIGltYFBaBBIpLLCyMpRikIyzcSsuCyyuCK6vcLAxkGGRNzeWqa2rr6hsam+TNTWUZGBTM7BSbW1ot2lqUMs2UgS5VUTUzb7UAgtZ2MzWI59Q7IoyNnA0N9DVg3tXUkpLQ1tHVA7EB7Jc4ygIVY/MAAAAASUVORK5CYII=","HDB":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgBAMAAACBVGfHAAAAGFBMVEVPZHWjt8exxNNfdIV1ipuNorP+/v7Y3+RqcToTAAAA4ElEQVQoz6XITW6DMBCG4ZF8AkjcrkEh2RpNLgA22RvhsEZqZy6QmOt3DKpUWVlUyuufT3qgzvoHVFlQVOmU6W4fFFmvoJYpZep6Az+z9z5WMxFx4T3okrXW8VnS5UKLQJg5BB+fMvqTdIAwsg4hNmNyajYIvxDO3xncBaaR1nWl08jTNN2XAYaeUk3PgxtuAq5n51w8yQzutrg/IPPxlcH5IdDtsA0dHdiOr2jjoWNrZ3mAHaO9xmNLa6QHCrRsEeOhJeIGEQGzXoAyZn8qLYJSYIxRW2AUSOkzkNrl/X4ALOVfoodI6RkAAAAASUVORK5CYII=","AITHER":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAACYElEQVQokT2RS2sUQRSFb9169MOZScc8TBQN0Wg2URBB3Sj+ZHe6VhQloAgu1GjMQxMhycx093RXdVfVvS5G3BzO4izOxye2nzwbLq8MlleK9atSaQAAgLacMpFAzEYjW1XT0999284uzl1dqeTSYHRlrVi/lheFSdLOWSYKfddMxgtX1vPFRZ1mKGVvW52mtiyVybLhyuqtra0+hEjUObuytLRzc3PStABwXs/IBJPnebGYF4tn+98VKpWNFs6qmmK8u3H94damkVIiaim7EGrrPh4ej38dp0Mo1q424wsVuq48PTktp6u3bi/kd3Z/HJwcHTWTsdR6YW19e+PG/Y3rddOc7f8wWc5EqmubP3tfB5eXtm5uPn/x8uDDbvReIAKAMubbYHht597Tx4/eVdWfb19cXSlvbfR+4/6Dz58+7b19TSH4zqGUiLKbzVxdt+UUmKU2s4tz7xwyEYWQDoZ7b15F70PfRe+7pumd7W3bNTNblj9339uq9NZSDDIbjRBRJcnF4UHoXOh7jhEA5gkARJFiTIfD6emJrUqpkwQAlEnGx0eh7ykEZgZmgQjMTDTvJs3q87N2MlFM5J2z5TQGP7crBDIAMwMAMIMQKGVbTr1zIIRMB0MhQCDG3kfvmQgAQMC/NQDFIJWS2ri6jsHLvCjm3DpNo/f/rwMzMzETCGGyvG+a3lkAkCbLmTkGj1JKpVFKZmYiZhaIKJVOUiayVUkhUIxKIEqtmYiJAFGnqeJkji6VQqWEELauhBDSmBiCEkJIpaPv575i8EobVCp6j0r1bUsUo/fALLQWQvwFLByUKNhkQJ4AAAAASUVORK5CYII=","BLU":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAACGVBMVEUAAAAAdeIAduMAcdwAZ8UAacQAbMkAefIAdOMAc98AdN4AZsMAZsUAY8MAcdUAc+EAdd8AdN4AZsMAasUAasoAduIAasUAdN8AbMcAeOMAdN4AZ8MAaMcAgOoAct0AaMQAccYAcN0AacQAb90AaMUAcd8AacQAdN8AacUAdeEAasUAdeQAdN8AacQAbMYAceM3keY9i9AAacUAbdsAceMAdOAAacUAcMwAduYActwAacYAa8IAeusAbd8AYsUAbM0Af/MAfO4AdeMAZtuNwPGRvOMAXb8WeM4QedYAatMAgvoAeOcAdN8AcdwAZ9o6keT///9EjtIlbsUzhM7G3PIkgdUAb9kAduMAdeEAcNwIdd0eft/H4PifyO+aw+rD2/AAVrwAYMBtp9wqgtAAZcUAc+IQet8vi+MJdN3d7Pvl7/kAZcIAX78Wc8gQdMwHeuYCb9wAbtzk8Pvq8voIasQlfMsAasouku8VfuAAa9vc6/rg7PgAY8EbdsgCaMMAbc48m/QKeN4AZNlfpulvqNwAXL4AZsIAcNEUhfIsieM2juMyhM4AXr8AcdQAe/ECbtwghOGkyfKjxej8/f4fesoActUAhP0AcN4Aatra6vqJvvB1r+t6rN6EtuHg7PcAZsQAd+AAgfcAduUSfN8CbNuUxPGdxOYDYcAScccAdNoAduEAefMAbeEAYMMAbNUAasYAd+QAc+UAaMt/Lf+4AAAAPHRSTlMAI3/m5H4hE2O+/Pu8YhIzsf79sDBqZUA7JPv5IAzt6gnZ1cG8paGIg29qMPTyLQn+/oUHG56bGTTT0TI1uk9cAAAA+ElEQVR4nGMAA0YmZhZWNgibgYGdg5PLxtbOnpuHlw/I5RcQdHB0cnZxdXP38BQSFmEQ9fL28fXzDwgIDAoOCQ0TYxAPj4iMio6JjYtPSExKTpFgkJRKTUvPyAwIyMrOyc2TlmGQlcv3LygsCggozi4pLZNXYGBQLK+o9KsKCKiuqa2rVwJao9zQ2NQcAAQtrW3tKkAB1Y7OLhA/IKC7p1cNKKDe1z8hIGDipMkBUxKnagAFNKdNnzFz1uw5c+clzl+gBRTQ1lm4aPGSpcuWryhbqasH8ou++qrVawwM165bb2QM9Z6J6YaNm9abmcO8CwQWllbWEBYAex5Hkh1GjloAAAAASUVORK5CYII=","DP":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAVCAYAAACpF6WWAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAEzklEQVQ4jSXRS29cVwHA8f953HPvnbkezzghbghpQpSI1qVEUUElZGMJlAipbLpBfIGKTRdISGz7HVC7QIgNC4TyEUCqKioKQqZ5KA+nqeO4duz4Mc6MZ+4999zzYMHvK/zEX1L3E4+2MzpdIV8bwrJAFDPCZEhacXDSIl70EMsLyDc0SZ6QXhaIMxUMQQLIRPQR4SIk3ZLaDOKALCS8jYiTHPIcGT1iK0HMCMZAZSAKIgIlSkQlcSogEkgvETGSEohOJrLM05m6gwKdB8hrwrSFWkOm8cOMOAC8JGUJaTLkNzaIP+8c5HcIZqJIFaRMk7KCONSOLhVAkZE8wQvCrEAVmrggScsCOW8JFlAO4jyov96/w78+NYQfH/JocZneW1eyd09l3FQEE6CTfbJYktFCSqimRBmIo46gPHKWkFKi8gBxf6b+dOsT/maHlLeW6O+fZzc/y9E/7/PZ5jZ/tEHtBEKhpafXaqID2wOZwCSICUKC6CHvnH46fsHGfzdZ/81P6TfPibMBeTvAfHGX/V+v8quEvxTRrwRqSSuN9HiC0wmDcQRvUAc5DDx6d/KC8fgr9vI+5uKQK53nORWmcSzrTdKbb9P3dDc0YpDobACvwaNAdgYiQSRILX4kyJ9sfcmTMCa0I76bGt7UlokrGacCnec8v7/D9OZZbnTEDvR+JElJ6mkPRPAlJIESEHDkXz/8B+sjRXBDVLQcILnXWEpXkIzl8GBOWl0F8O9GpPXEmEAKVNQtxICuNciAn7czs7n7JcfnElpKcj9HzCLiKGN7r087KtC6RczvMF25zg1HGkhS3f3/IWWkTIO2DXiH8wuH5snhXeLiAn5LUR8fwyXg4RnyMKQ7rgiLY+RWj+5n73Pa0f4wIMYKjADRgZ1ALVtwAtrdXbP/2b+xn1c0245Ye9LaBt1t4O4PmD/bwY52UHVBuL2Off001yJCR0TtSfMIrSU5R7Ba4hqLadV/aAtg+gC+vkR3sAt8GyYXsT9/CnuGonLEP3xB88lNvuPozgnUHqAElAoaSaIDp7/Bhllt7AZw/jVM2cMfQNi+RmcLJCDXx8j5BeLtT2k/fo/lpTK805BeTfGzBMEgqiXoCaS0JK8n40Hz6Bn142/hNwvivSM8mnDxMjruIuQm6eg6CbAfXaM8U4arJwSnSM7hnQfZoU8qhDrBTccQ5fxzJtk+9vr12+7eVZq3LpB+u0q+uUbozQlvf4/sEqTfgXj9cnfZ4luBHEvUrCSvDcoOUMGR5pCfLJJb8dGDZB6sEDbWkL98g1Nn+vRbXOZqM/1wk8Pfr9hzAwrXQSOwK5KiLUBO6IIgi4JOZWQq0MUMOgFKfJBSxhrceGdnYMmGBicTCwGaYp98drYZhbx8dvolw+MRDCSqhMa2CJmTxROErslijxQExI5OiY/TfiXYyypSlrCh4thMEBoKloDA91PHOK85dln9I1/1nvZyJkicaNmm4YJsySkRoqUfJE7oAzYknAqPOApXifoY2gGTtiJ4xWHYZJr+vv1eKh4ilSF8sFq8kpCNeGw8aE+tBdJEnrWW3BtGUXyYvhqcQsstqnCFXf2KfvwFXYR1jnhMy54vWRRrXIgrPNc5pVihFNuclyW3qoDLAwfTwKJqmIQBL+3/ALtjmey2suzAAAAAAElFTkSuQmCC","HHD":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABABAMAAABYR2ztAAAALVBMVEUAAACBIbd6fGrtFIPRH4iuHKHu8+5eYIkaPx1uOKuhXGvDPHOPPpHI1MmhoaHlI8cQAAAAAXRSTlMAQObYZgAAAvhJREFUSMfNkb9P20AUxx9X6qgBKpwl8naYRPxou3CZyBJhT7BUqFaXDBVDygJKMhSxWR0qj2FC2SKgCywVYSJLKsHWAXVAWSpVHSqW9m/gvfP5zk7+AZ4c5967z33f953hiUSuewyTsaSrzLbtzsT+C6wW4uWU024VJ4Ajp31oc7lsdSBnT7S1mwjNxywu7W53rEORtIsxwPGXtXFw0CqQjBMDHfTZbjkZg868ARaKsOJQUw20nO6RBoh3bExJ1Bg0HuiA7UguARYcgriagsKVb5JhaoGbRffQdFUXdmijuyZKqZs018easqSiIAsrtK+7FuT+MfZdOiJgygydtGe2wxPPHTW06W5TmSfpd9sMTUEZHhkaR9hkFiFTQL3Z92OKqQMwWweY8FTe1plem3hez5y6HcKPLMACjo9OcRnoRJ/BR0UOxdh4j20ov1Xr7ABwp3wjo2mFWr/p/VGZAKY9oNatBJbpvat96fg6pPQDWBz2ELhvNBrSpXHcYwGdtJqwH8KIfXpo30M5DXBWl0AIOwiAFaEdMwO1yyMwioG5B/xXwKo7CYAVA00cLR8EPQm8hhi4vyNgj4C9EIFyPUiugtWtBsZ/ev0MrdDaDctBEAz1B8Mp3oyif5//7ERfllGhEQEBPK8BH9DcrxB2Q5zV+jsK4ezSvdkub4KKdxzN7SMgHe5HVIFp368lwM0wBcxFpMmBXW1BEqUaAjkCXoYA+OTlnonpTYjo/0EXNrJA3odsnNXGCv63TMr83hhQ2sy29HUL3YOn0ytf5SYyR2Y8V+e6qddLJWtQSkuwc77o96u6cupxYGmJvqj4tbxIiJLYoHeFa8tiy/OpXj3BzL0S61JWrGnFNZipyJOo5ItEabFyca069BCn4qonkLnE1YAkMIvv0+Pxj/Rdl5OmkMrrp7IZ0ICosGWmoPakPFPVHgR2qZzEKn2hDibAM3HtYekV9r8+v+gLtQ+n1X68YmitpzxSXOrxhfrG+YGqrQ4GgxNzxTjm04hH8MDJxzSNwlIAAAAASUVORK5CYII=","HUNO":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAABRFBMVEUAAAAAs/cAtfgAtPcAtPYAtPMA////gE3gdHridHrkdHrkdHrjdHwAtPUCquvAanPjc3kAtPbhdXsAtPYAtPYAtvkAx/8Als+JZnj/enrnc3njdHrjdHoAtPYASGoAT3fjdHoAtPYATGwATnbjdHoAtPYAtfUAtPkAyf8Al9CLZ3n/enrodHridXrjdHoAtPbjc3kAtfcCquvCanPic3kAtfcAtPgAtPUAtfYAtPUA////n0DhdXvjdHrjdHrkdHric3sAx/8Axf8AxP8Azf//gYT4f4X7gIcAwv8Au/8AwP8Auf0Awf8Aa5okVHPueX75fIHqd37yfILseH/1fYQAvP8Av/8ATnEAUXjxe4HueYAAuPsAWoIAW4LseX/odn3od30Avf8Auv4AbJslVHPweX75fILreH7zfIIAxv//gYX6gIYT1O0uAAAAQXRSTlMAQK3WzYQKCoTN1q1AfuXlflVV260qSfPzSSqt2/NnZ/P0aGj02q8sS/PzSyyv2lJSfOPifD6r1cqBCAiBytWrPsjENTgAAACmSURBVHicYyALMDIxs7CysXNwcnHzgPi8jo5Ozi58/K5ubu7uAgwMgh6eXt4+Xr5+/gGBQcEhQgzCoWEiomLi4RESklLSkVEyDNGeskB9cjGx8kBKIS4eKKAIZCnFxCgDKZW4BAbVxDA1dQ3N8AgtbR3dyCg9Bn2goUkeXskpqWnpGXEhBgwMhpmOTk4uRsZZQGuzTUAOMTUzt7C0sraxtbN3IMtnAHcwH2Ecu0oMAAAAAElFTkSuQmCC","IFL":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB8AAAAQCAYAAADu+KTsAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAE1UlEQVQ4jYWVW2xUZRDHf3PO6dlz2m2XUqDlLndCC0EUBASjMYQAESWhfTAKkURIjCZogjceODwY1IgkRmM0IUBiNK4mXhA0NHLRoEAwhksBKbe2W0opvW23u93bGR92C62gfsl5OZnfzHzf/GcG/ucoGApy+8chtf7DWvKM5LnBrHrGQGtBVRDRijd0eEIZZxSTFBeVYvzJLs2nfudN38UMhPi1LMgv116Wrn6m38l9njolRZinNkm8bIfO7w0yW0OEZChxo5xIUQVn24ZLvYAOZC22UgCketIsSZi8qz7NQMI0SEens8Y/zsi0wZNpn9Vx5UzJHv24W+QnURW2YuJJpi3G6uY+nnO26amUsAiTuGETIUCvWlQlXRYG9WZdJcnv6kQ6+hOwAB8gGORYn0+Db9FNANtx+PTcg3Jj4lv6aleW95IuC5MBVvSYbAzt01IV+UIOKQpiG8xNm4xCsAscfhsSZPcIh0YjhLYPp7yzKDunl9jsSzSVzdQfdp4R6UQ9w2IGqiBOihezAVwC4DjU9jwtX0u9CpulFWgFzowP64HrwktRl5Wh09rFLNlf9ZEG/QjTsOnARiXAkMq5XDg8QfryVelUuBjSs+1RYssv075KVXcJWzGokewwT6elDJYX2JwuLGL/UJcPRVC2oKCCpwaeWg01cnV8OdvsQq7EClk2Ti9ObDpFpVpMNx1uuQ57XZcPIudRPDVQFVQNUdVuqap16K3ro2POKLaPQzzfAujNMg8bp7CIz7s2SK2Q11K/qDwU8AmreekRaRtbrzubS3i+hbInRizmsN/I62MqqD2/VjoEtLtfiV6+YdQzBPwR9By/Sd/cOP5UoMFQkIzFSArotm2uiqdCNYNa4vapkSyqRtMUuVwynB/TpMZGnzkysWezfHlhrbRLWA08vQe7RQFcojcNMskY6RCQD2KRwSZNIH/LSvRuB3e6FWAjHA3QfamXzKIKra0C0Brx8cT/N9AnJZCV3BgAQ0ALHK7hYCRtJoIoMwYMhkFhPQMRXarhoZ5IpozoPoj67VxeWqbvPF6qb69UEPSffI0BEMcf7YNTjNVx++alpZzA5mbCZsn6k1rQ/7x5wQjqGbnAnj9G351ylobZj+oup1nmRUpI7PeJVnSSWBEjveB+3RFCcnXOsWET+Sob1rAZI7vYgHgx1l+54GE1m9dJxC3i+3SAqZ9leHZZvQYQ8RHR3Of5Kp6O1u1TbxBf00ZiSYSuGaJKIR0t0Gf6EMvg2w0kqwAQL8/XZNfryYJ1XKlOkpnuEjjWKK+1oNWmxTlUVHngD3bXRQnFAyw+WExwmKaOutxoMbimSTpKi2mYFafzIRCziMDeS2z8ExFN6ftBC6PVxw9lUKeX1ML1+snxg6wc0sdVO8HV0Xs4sjBJ3wwX69wkRn+bq3hlbhH0j7sFTeqeTvFUopyZFN0KQCQL101ocaHVtMhcK6Vw7w3ZVCdKrrqAep4xZos7KkZmWoZs+QRW/XwRfSFDUwgiDtxKuXDiYcZ+c0DW9KIIkt9CAxNQkAkaK++mfVKSyLAMLVYBbbESoo0bmFfvyWOZQYsl72igvCZr/Zhm2udDY9aktXMI6fomeeV6brHcbX8nAb3Tp/nVOFi5Gjbv5hC02kQ9C60278n2C3DA+RutY1ISHJBJiwAAAABJRU5ErkJggg==","LDU":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAfAgMAAAD7OCcfAAAADFBMVEUOFQiu2Bk5SQx8nBS983KFAAAAT0lEQVQY02MgE2gxMK1qADGmNnCGHlgAY9yAMOIb7kAYEQzXMBjXqc0IAzJMEzgjuEEM1fif4V9jgAze0MrQ0AoggxnEeAB29KJVq4jzHgDikTAb4Q/EagAAAABJRU5ErkJggg==","LST":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwAgMAAAAqbBEUAAAACVBMVEUAAAAAAAD///+D3c/SAAAAAXRSTlMAQObYZgAAAKlJREFUKM990rERgzAMBVCnYISk8DQZgQJR0KfxPmwQF9aUkZSzv/8dBwXwsCRzlpJfD5G3Pfo79HRsYwFLyx8roiwOUR6HKItjRAqSZFzI9wqMBVg9HxVyFdm1iap+U24iRZVwDmjH4TglbhdogBWoMxTYrdqAlBliSUABPn0lx69EzuaoBN8n8LKvh/rOhvkMCDfnlgA6+Nv+oI3cYG49hoLHhQeJRuwHxie7qwtJseAAAAAASUVORK5CYII=","LUME":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABABAMAAABYR2ztAAAALVBMVEUAAACMoL5GUF9qeI4NDxEjKC8xOEN3iaKEl7NdaX0ZHiOKpsA8RVJRXGyYqMIaQNTeAAAAAXRSTlMAQObYZgAAAdRJREFUSMe9lLFKA0EQhldzRgwRHM8zxkBQsbBMiK1wwVKQCB5iqhxYi7EQ7AzYKAjxDSxtr04TO9PFwgcI+CDC7t7O7sydlWSaY2a/3f33n90T/xxe1I3O/xieAPgA91c54+U+SADgLm9cAnlEqQ8IwCEHDsAGtnpsAVBR0d81CkzAjVuyxCokhNh0gWtgxJtj0QBYPNrACgDUZbnVT4F1G2jr4ktPeJegTxpawKuqPcnasSZ2LAl6zlilHyp9sNqgKts6LbKDLhN7P2VeRWBBuWzyU5KLd1nYEMLZo47HiGWhgTOUGR2T78rcas8XBaj5cSYgMM6ygBpfgWw5ztaA3t4gMFAA2TIgPkBInKyi9dTJApkR6wl0yWGaN1Vz2ZUMkFei6bGquCOxXpyYm44SKqFgKhuml3ir8VImqYii8y5Q9wzANy6MAKYO0K7LW9lJJYwS/SzwaUlgaCQkWgLpV2Ak1HSnyJ3xTSOAAm1TjvFlEhHKXo+4gE5oEWXqgtvBZ7GogCkDvD079gWLJbAj4IA3Iz+oHBH078KdIC5wJ9AFJoIcgkehlcYRG8Pno3uWvQKRwKJkgB86hP9b3gjuBLrA2xFFTYDvqCvy4wL8UMw7fgFb2GyDX2EY5AAAAABJRU5ErkJggg==","OE":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQAQMAAAAlPW0iAAAABlBMVEUAAAD+rDOnX3XmAAAAAXRSTlMAQObYZgAAADZJREFUCNdjYBBgYDBgYEhgYDzAwHyAgb2Bgb+BQf4Pg/0PBsYPDIwPQILMDQxsDAw8DAwcDADWOQi/lM68WwAAAABJRU5ErkJggg==","OTW":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAACXBIWXMAAA7EAAAOxAGVKw4bAAACTUlEQVQ4jZ2Tz0tUURTHv+fe994wmqOlY2G2EUMmiUrGTEPKhUG1auOmNhmEi1b9A43bSAiCalO0ajEI0SJL+uEsWpSoBDUbQZRGpHJqbBpnnPfm3W+LGQcjDOm7OnDP+d7zuXwvsEWcmbGrNeMa/yOSVnaZjTvtt0iKiJALC/WoC/bmimir218Kk+k40DgPQESktJ2BqlaJcYPMyjXXR7SIbK0LXICLyOYl224gIqxs8YuZ9LiyMBBYLTVjOfVDupo+VbC2NagekJREAjp6An27xL+EwnqzaQi91SK3ygajglEANyqDEjN/OJEUkpL3eH3N5V3P8DtJFlxe/ucjVoaViBiX7BaiwwE+CjAP4LijESIgmH5xCKWkg40lg+AxLb3Dc4zHtdrqZgMpJUg5FoZ8gzQApbzsMwEIvhqG9/wOVPA1nMgIAKA7bKsyjxiSTQC+Ov7Px75BSoAakEkEQp85cTGEvT151LStAO4crNYHAIAllDYRIsbgnOehCFXveQbftCCojIxZlriMx32sJgvI5oIoJG7K6dvvGYOSgYHSJsIXrWUskMUjQ6wJ0eQbfNB69iWnpiwUr/TAXu9HS+dBbKSHOHmmDzGShFKVDGRI7kEYlqORI2DbCu9Eoh7qcg5q9lloHxnDgfMdqD8cxrpDTCU0RgEkmXRICn3/HskiyUVjOE5jZmnMG2YWGwCATyODnL76kJNd9/mk82gZHaqaMpK76TLKfL6VZC3JFpJHSNqMxRQn+k/xLAKcaA9w8uQgSeGWIO5Q/OuL/wY6nDtmJZCTKgAAAABJRU5ErkJggg==","RAS":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAD4AAAA+CAMAAABEH1h2AAAC91BMVEUAAADz9//y9P////j6/f/M1///wJfl6//Z4f8JEP8NDv/5+//8/v/09v/s8f+Fof8DHf////nv9P/Ezv/4+//09v/o7//f6P8JFv////n+//rl6//X4P+twf+XrP9upv////r+//77/f/V3f+0wP/S2PjZ4P9Uef////v///j+//78/v/3+v/7+/7w9P/Ez/+1xf/+//3///r+/v/9//7u8v/d5P/n7f+8zf+1wf/4/P/+//7y9f/s7//i6v/r7//l6f/Q2v+1v/+frf8oV/////z3+f/z9v/s8P/c4//S3v9oiv9Qd/9jlP////f///r+//77/f/j6v/L1f/b4P+Nn/99mf9qi//y9//8/f/v9f/s8P/m7f/3+P/s7//m6f+etv9jhP++yv6Sz//7/P7L1v/O1v/+//v+//v/KzL9/v/S3P+90f/Z3v8tW////vT//vz/EBb+/vzh5//3+f/f5f9EaP////f5+P7W4//Y4f/y9v/u8f/H0f9+pf9Wgf8HK/+Szf8Klv/q7f/E2f++zf////0Flf/9/v7L2f+xyP8IKf+nrv//zRPp6/9Bkv/wo/7/cif9//+u3v9tu///6+UEjf/o8//i6v75+Pb/hYP/3M//Z2T/1Sb/WFLq9P+53v/9/Pr7/P307f7N0f+in///mJb/gyX/c33/VVf/HCD/QzL/HSIAgf/26/8Vn//A/7rV6f/P4f/V6P8SiP9xhP/z9/H/tbL/bWz/jov/biT/tbao2v//Fxz/IC1Kp//M6P//8Cz/5Tr++fzy/1dXo//88vv/ecPYhf/3/v//dRr/6Nz/jIz/NDccnf/v9v8Ql///Lk3/srTx9vv/3tP/3l7/7On/iiX/3tn/oaL/74x1yv/U6f//3tb/dHz/y8nY/7f/t7zT/5oKlP//+TuTqv//GmnG7f//7Kj/6On/z9f/4lE1oP//8BNatf//zdH/+SL/iZ7/7EiVwf//8Ej/ydz//4T///////r/zQD/wQD/ysP/2ABdL+dsAAAA93RSTlMAf2zenkkFXVkLB6Wrg2UqEvJzPJyMdFUP9tFrRz4uBr+vlkMxB04g7OTHtZOJekY45svCp2hcUT4lsZ+TeGdeWEwsKRjfhnVwUlEjGgz81c6+Yk9KJCAcm42IhXBjYU41Ewu6dEA3xLi3gFhNPx/z2MGlcW9kFul7aGFcVjQxKBmynoBWQvqrkmBGIx/nRjAn69LSs5eVkDci5eTk07+oqJpWSCsa6+Xh19LRx768pI+Dem5ULxj08urQyLm5n42MZV5NQj47Ox7+8uLGxL27fGolEfPw4N3b2NXSxcS6t6qmnGpLRDHvzMizrZ6dm4qHhnx4Y186/qwOTgAAC6ZJREFUSMell2VwHGUYgHdPeu6uOcu5u7vH3ZUYceKetJEmIRQolLa4u7u7u7u7O+whP0iBXBtgmGF4fu3OzrOv7Dfffi/wf8ltLcgB/o0dwD+SU9D6h98Sbcn5R+c5IOwCcv7xFQVj0ZbcreuosOVv7o3nWku1MBB06O57DvgrEWG0AMgSpcE2gCNova9bpBKDtCIJXtQBik34kQPb7A6q7Mh4BZEJLzZ792CNCGGxNAZQBphfT+0jNhG7cFpr20Fgiw16Q+TIcnPyGmKlfxZ4cBVX6gL1Qdgkr7kkxcSXl4BEebzBxbR6HvyzNK1ZXrmtixXTg3DX7363StfRgSCgWHw3PqyMmTpplOIEMUUnzEo9K/gbD9l8iqh8Y8eROsmxChe5gOfu6+LAYDh90uEUeDlDYVyipibF4bhtLDmT4JmOm5TnAkAf3Nwmrcg9Up+TTg8ViRr64hoYsbadWSkzjtDV+w4kUzxYuYXrRqCa55iuuhSIazuYMBfrzpVGgCNpRjY1eGKZLkJpu/t8/DWVLBtTP9EmU/Nquw7ULdbFa1B57im7W8iLWzLjkmm5NLxNd5XxWQ1WNbywqFTfqxEuEddgMD2RpFRROmX6Rb2PBxomq6U1oxQOt9Pa4JDKL9i+iHqQcvkMwWquIUhKta7SIM8ecETmcfoaCTmEorZVUwMC3B71KE40NDHtkKZCwHbC1xmQ5SiYnt9dQy2l2cucQkMquZZc8sN6eCm+SxpobK6zWUtnCPWoJnnIf8Ff9Nbe65Ch3nJHRyNpVBAJsXRmOEPj61ysFjMQ2pha7+CTp6QG1AFWiF8+kzwf+AsHR5zMYAjZHpncgzTGh6jdA0UCKtHcOdjlQzs4KlgNXGIwoKZcUmk5kdp+I/BXRJLlUl5PiNRznlEOImgjcDjYHUgkahLDBLoSzg8OSELLe9JhB6q+VO75i54LHPT48DB5Ck1jIQUdSVGDo8MVVUSvRaKZ2Mp8Fz+4OhA0GsrL+2YcTVR8Ses2ubIqPyKNChmIbpgRJV1vTIQ7/F51nbVbsDZJq0F4S/aPug7EWTTanvbrwLMmHj7h4Qse3qjcsdU2hYLNUDrYbCFrEd8esJPIZDnd4nZ7VHaak6dCWDXFq31ktjEUWHrjppNOfuWOow9xQs6WXlWFoUMOdmWUjCV4z5slLYfzK9gV4abgTKjUjt4TqRyryO8wRmbPpT9xyVEnX3jM5cdsktVzqyox2kN6VVXV2AwelQr0oXwuYj2GXWHuUmDGwJDLG6ARZXrvbRffdPvJv5x6y6mbnABsgTYNjnNU8E2KTBMjNurIHgJc5GWWdqQ547T2teHqIngbnwiD2b47auddd+086hA7SVm9dIVC4VD+IKaHwTwRryqjNBU3IU3c2eSgkpPh6mSIxkbd2TsP63PZzleEL9BCqJZKUqTKiECfK9azqXsLM6aRhuJCjiWgU2Y4ahiWrh1FvnjL78lfeMstF16YTb5Vkb9Ze7oxNYaZRfgDE27+bAW1JIYIayxQphhH0wy6bZWzTeJhh//xm486+eWjj9nWuhxFFaYuJm3qSkww0EifZjY5M9YxkuBXVGBq6wFZZVOCaKyaJrZrhpd7zznr7rPO3P7hcuePP/7gwWP77wY7ymYY1lmhtUFWQXMumukoNtmOs/BmaXkdIwgFf2i0L3xg3w8V8zfccMN8Xu7WX+H63Vcdd8bJu3ef/DrMEAhjmPhgGZs1qKJwxH1SMcdkUjvJTUQxa0yGCicfufni1z7ftWvXKcfv2Ka/fvbOs/fXBc5rMlq7m2iowoFOq07qOp9fg7NQlCGDXMugjZaPwM667banjjrlqm36FbuPO+PJs8sE6D3TbaipoT4XjNvp0TW0ay2WuAGm86gtUxXBs2ZsvNB5fQ9Mnr171+7du7J6zoF33z3uuKvffvXjmnarPGILCoc1eF23o0ouITAktMpgYsKKs8smRyONeKPmtpsGrzxEM/AnmHt//ennn3/66ecXfJKavqkeQX01gkHtmyVV5OePjSkqZU4/QeKd/KCHyFqtBm++/PSbT9/k8IdzXn31ZvSr3963v22EJiXU1YJJfnl8Bt1WSgAD/rKZWiffNqHbt68dmWTc/c6FH510iGbgcO1XnHHGFVfsjNuEVFZDWGY0yho1YpaGQe9UM3D4lBrRQ2qWCWXEYL3Ly3v5tVN2nXLKka178lDrbm+jomBErQcVSfGZQyodSmktGigUaeD8IZXEb0CSGq2E+oZGkHDSrl1XXXW4dbkPPP30Zy+cfR/K654GS2BOYgBN53YG6gfHVQMDgzGuncrt9Pb40+sJdTKpWSy13f7l0++9N5/dbRaazrlmsol69856lnoCybI5vfDxVWmTOoYb4Io5HmRKYhpcNFDXDfQSad01dfbzYN3nhBW5W/r8PLqhwYfuvxZZjUvbg8JJEyTmo1Z5DLBIvErgxe0hM7S3F2lPL+31E5Hn25j1TGl+dtEWPHT0naI37rzzjsfXzUYU38ATF4nKqQ5GbeMEoZsxSvChmWXFg4ipZbSAiu+9+Nb3F6rIZMUR+qVPZJ6//LJL37yOnj8tnNKaxdNGdwleUM5AEcC0vKTEK6wXWRaXZawI/tqLH/3+2EMoDuuXH0057Y47jnnzGtAXEhg9EhtJ4C6ODS+nuuIspERpoefJknitcA+xlrn/4ke//vH+TTayp5vzTjttZeC00057DDb8mHwJOUIVoFmIve61Sk0wgahKFFsYqXKnnroeaty3Vnf6ZS9dtMlLzwJbnPvII9DvtJVD56yjicgeSRAsRnwQIeIR5c1lIpFvlN7e00OU6b7q3XfZZSf+zpbe2vLQJWdmHjtzk7ceeOvx/cggCTnECnTFj7UzWG1g4/wQfopJlwmWGrsTugdevfWiL+6955577m3581SZq1B8+EzR85deevkxlyxee8krS80eNJgWeAjCOPqs2kDN/DmrzUxUQkvywWRt135766P3HnvsAplMatlqXd01zVUPPnPnE5ddesmnL74zVw/WptHzPi8t7psjeahICWrOLteBa80Mt+6Ge0689X32WFWwhAVsMQxBxXMLcw9/+Mw3n0hYIBXDrOsVOKvLUNWGNm27Xy/gI3W0sbh/GnGO4sZn8/p9lrAfqtiyscOUelMnFr23+vgFAdreiyFjeMOC5uU6Qc9S2XpZ7RxNqudjydF0ykmKTj5FyMFBLCSFlI3OK8TWjrORECWvim6qzlvk8YVyY3Shd3JOQUqj+xcUNKeizB5FP0WvwAxBDACEEHLOYV1fiAVV2CRHKURCuJUhNZTJyHDFdowzbZD3eTV7EfTiDYokDakhEBCviIE4FCNShFm9FsIVwwEP11RWtoIlcDcQXJ5RAxEAT0yr6nYXlvjoRViVTcsFumBs7t4iAKEyIVRz2dpHOTEo6DKBZr0RqsUYMbhiLKlIiQdEeAzchlHyAJyZrUwyuFhMfjO8jtMu6sIr4cKsXj/ez9XlcySWIrIfEkcxOC5GoMLDAU0sTM7rV/oAHJetZNLNjhJYYoAHpRkaGwQnZXX/ABnfpRjPQGIFhqa0AmI4VgvvWUF2xFaI5DwKE6s2s8epdLUMsqGhQijEKBFyVId1XGHUjaMNCLTqMjEg4W4GA/avlGTQ2P5qCL3AYQLVXPZ4/X41ALeBxQ/CmYQirNnk3Nrq8tO1ETwOLGSjC+0QWswF6GYAYbIU9jKXyZThBWUSqO4EVEyv+fxCmAgBFIkQ4jyDML9ga58HMBi36PwpUroEhchkdICGi4WDAJzXJRIWXkce9wN0igRC+6GMGWnR500tk8j5mO2TVzp2AcBmkxX9hqX+vGpc76CvBW7lFXIozuYMAePsjDGi0aW1PEWUPIb9p8lwtHajoLUVyAWwLfnshRvySPOGsv7e4XWyYG29f6G/n5y/GbEgN2v+lQs2Wlq3ktkB5OQUYLEtm/m0YLDYgs05NRf475Pqjtwd2Sf/yG9ttZDzYm+z/gAAAABJRU5ErkJggg==","RFX":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAABm1BMVEUAAAAAAAAAAAAGBgYICAgAAAAAAAAAAAAAAABjY2NpaWkGBgYAAAAAAAA7Ozs/RUQAAAAAAAA8PDxASEcAAAARERHmSlsPGhh4eHgAAAAAAAAAAAAAAAACAgIAAAACAgIAAAAAAAB9fX0AAAAVFRVOTk4eHh4AAABFRUX///9GRkYAAAAMDAwSEhIAAAAVFRUYGBgAAAAAAADCwsLMzMzLy8vGxsbw8PD////Q0NAfHx8cHBzDwsLx+fgmJiYAAAAVFxbb29tSUlIPDw+KiopjY2NIU1Lxi5jFEBTu4+ShoaHR0dGIiIh6g4LqzNDGAAe/AAW7AAD+kp9zhoTIyMi4uLjk5OT+///w3uDHABK/AAD4n6rH2dbW1tafn59sbGzOzs729vYrKyseHh7l8vD9wsrnXV/0iZXh5OTX19cRERHx8fHAzs1camqPn57k4+O3t7fj4+Pg4OAAAQG1tbXa2tqampqVlZWioqKNjY1QUFBtbW1dXV0QEBAjIyMUFBRRUVH9/f0TExOzs7NycnLS0tLPz8/Nzc15eXl4m6f0AAAAM3RSTlMAFliDhVwaDZv5/KMTJfD5MAzv+hSW/qf5Hldpg5WEl1tt/COf/rAR+P77PKu0apWXbihYkh2SAAAA6UlEQVR4nGMAA0YmZhZWNggbCNg5OI1NTM24uHkgfF4+cwtLK2sbC1t+ARBfUMjCwsLO3t4BSAmLAAVEHZ2cXVzt7d3cPcQ8xRkYeCS87O3tvX18/fwDAoOCJRmkQkKBAmEW4RGRUYHRMdIMMrEWcfEJiUnJKalp6RYZsgxymWCB5KzsnNw8i3x5BgXTAqCWQguLomJ7+5JSRQZGJZChsWXl3kCqolKZgUElrMrZpdrevsanVtVcDegOdQ0LTYs6e/t6INUA9o+AVqOFcVNts4VFgzbUrzotrW3tsR26knD/KuvpGxgagZkAsF41tDjKE9wAAAAASUVORK5CYII=","RMC":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAF8AAAApCAMAAABk6QUbAAAC8VBMVEUAAAADAgMHBQogBDocCDkjCTsRDxkqOGEkIE0QCBYNCBFcPo0nLVomBkAZCR5COXpJDVYqCEYeDz4b58kx3sd2PaxJQp5FInxIEnIsQWdSDGIUBx48QYw6PXo6THJFD2orIVU6JlE6CVAiF0QrFD0eCScsJiXmCepzMdhVQrNtQKRIPn91DnxcH3toE3FeDmwyNWlGFGI8C1wfBzbXF+jcCd91HtgmxbiAPriODrY/oJ9VXZxVU49OQIxuWnxlDHFVIHBHT21fDmI9LVUwDFEuFEYzH0QwCjkhGDImCC4iEyuJEOLNE+GBOdxpQdGKfckj4MZjQsaYOMRdUbeKPbZ6frMvuLJxLZlKj5g+iJSIdJR2YIU4RH84UnxpC3tNEHg7L3dnT3ZHKnMsVG8uO21SEGcvLWQ9EEHuBO/EguiqROOSL+J8DdzECNS1DdJqMckX3sEY07zLZK5rYqyGDqccqJ0+gIw4V4x+aok/doh/EYZBb4NJUYKHNoGgjX5wK347OXE6K2sdYWo8MF0aUFpHM1YpKU0cM0gcJz0XJTHzAvHll/CsWOizbOfKKOSyHde5TM1xUsrOD8mdEMWoV8NJzsE50L+QLr2aV7mCV7h7H7ajC7Y9sLVqU7V0Mq+FKKh+SKd3EZ9iSZqJPJpaPJqUDJmHC5Ecl4+0oIt4UYJDYnkmYXdWC3VvXmlTOWlFIWJqXFkfPkfUhOzBZ+vOleWweOXIcOGVUOHCM+GbZd6kitnHhdm0NNmwLNWrNdS8b9Ceh88y5s6eP86eYsuUMch5a8YvqMBVocBOsLg8mrQsp6zNiKy/f6ldSqe9daOmOKE6cJ5gbZ2aTZutYpqUIpNThJJpDpLGtZFWD4xlJodBP4YgfIRYaYJQMH1bQW9aTWE9PmAfXV68meO+scJBiMLHCru3KLVsGa/QWK7Mo60TsatJUahSgabDNKWTep68PZerh5VENZDBr4xwFISwnIB8NnFmN2VbUEkpJD88NTQaFiBg6ReBAAAAAXRSTlMAQObYZgAABT5JREFUSMftlVOQHUEUhofXtvZyvXu9m7XNrLK2YmOtLGPbtm3btm3zKXODquAlEzykKn/VdM1MVX/ndJ/u/wD/9V8/Cvr2kwz+Ho7yHX1Zv2/xBS2/FQBsC34bbk4D9PH/ldJG7AVqmpjc/IsBbG0xjM2sMPDrdG0IEEOv17Ou+GbkLQLAyKw9+97i5r9b+oWPEbEgFJswlqSoqMiYz3Ty1/kLunY9PyMj3be0pbm+TWUThD/zN9jKKdg8G7XJaDSKhMzMQpnAIf6ofatW8crEGMGwNfk1pZcvdl8wtnU92VJy3CJUn6m2pQhlMoFM8QDDHo2NiRGUdCjJGlTR3guWr5YfV2WUXahJoYZj+AYC7rIuejl37mu60N4+tmPmpF0FBRqk9VZEvNrLcUdBgg/iM6JYt4S4IHjojEgQIMzp3g8XXKp2nl319Mm9k9OEq46J23v3HLqjNQnhT0YMXdyH8Dnu0Rujp0vUxGRt+e1QCGx2292V/fOJg9gTNlyv7tHjQBVbuH3niPEkR3dxIQ1O2InUulpRO4g1VEemerbknFab7cwAG/Y5nA0m//ztDAexgTWBXnOgx3G2cIj7mE2kJJfB0T7IuEmI0kfJIXEQhES0WqIVxNo71AU2Z7KleMq7bA7LEkAyi3XwyDy2sMP04jFWTlSmgQQjsMZAK35WTIu3b9WpE1EQZd81hqYjW9aL4wL0Oz/B+WOA2SEoXZTDgWFOYSYNLnGwgmFZJ5lDVG5hxxgHgYy0biARoalZlisYxsDhXmiOhx6ERCJhDqzIFZTAyvhOUa0yZVHDEGTYGlrPgU7iFevFcjmydcDK9V7+bbEpYa6BFDxHE4qwsc6Nja1bKHKISkQndUxMHLhOvGoQkdi+NdJmgLd4w5aRI3uqa2dO9hjhowMxh3K2AfBpWYhVxw5ep3MHrdiFQTkYVd5mi3fl2ErUu1cd0WO8ML9YzWzieLvyJZEA+B6EcPkxROirslq+/Lry2MoNbeQjK2E4f1otsddkvgcNdeycb+i8Gas4cZPLRhc7Jz8C1PcaLntoq2MAkLXVWMcpWTMPTZtZ6OEDwyldDJyEztEJCN3dTmuws2vXvx3TcbDLWipdB4AN1/D4J9l5eBgAWDN7HfIYM8GrC5/WZYgT1WWzBk6xa0dlY/xLxO0JfKoTSRJC4rBehFJAEMRnbBEgiPE7p/Bdo7Nckuj8dv37D65jo7QkvpIOk5QcNNRa4pftx9JOndpzT1pTCwEfH6Nb8nedYrBLoq0dZxIxHakkmA7DcFAAGuCpGrWNy6OyzCrfDJXy4d6JF3r3bcFtngRxbtIldi0pWIMoTisC+sxH96bCsCcP7cOt5566yJXrG2+EpvuqNFkLkrt1w2eeluOzP1HEDj6bk6MViUyKVG5cXADP8xM/Lqj7xGS3xUW+jemlQRmwRlPQuze+7kLu3e3mHZQSvmTquEVnni9lT+dWmFWoWxoM99mPlrkFuZ0KiCvzS89Lfxzka4YZlPBwnI1rd/x4OnZCa4bOqJ5bXRXsdb/ebEaT08whad0q3EaHcnk8rlyXF5K3+PJislQK4m2OEGoyg6B1+ckj/lWH756I9O7uOX/UVV7ctlGq0dzRV42pZfOD/CIIefMa54UDvyqCs+vwImnbg48Ok42pPJ5nSGpaRUC23l/iF8gKDAxkYGlERkJSyi8HiLjlzADAVz1OMCCFKVihMC3stdBET/H/vBm2BOA3xYiwDKFkbJTaYFSoPBs2nvuy10ttgT8t6azsKQzgL0paHgH8VVFA4L/+IX0A/DNryEq5ruwAAAAASUVORK5CYII=","SP":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAAw1BMVEUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADQ+P/M8f/L7/+73f4aHyUOFBvW/v/X/P/U+//C5/+/5v/A4/+32/+20/GmyvCsyumTsdNre4pdboA/T2E0OTwsMTcgKTQsLzIcJjEWFhTS+f/O8//H7f/J7P/E6f+84P+11vi01fWrz/Ww0O+jxOeXttiGpsqBoMGSqLx9m7yLorl5kq1vg5ljfJlvf49AVGpWYGg3R1lAR04nMT0vMzcLDxQEBwsMCwoHCAnmygrtAAAAB3RSTlMA5bJ+ciy5LvMwCgAAAK9JREFUGNNlT9UOw0AMO2ibK4zKvHbMzPz/X7XrdZsqzQ+RE8uKjQrIlGBMqIw+kECgZkjlrpT72VQPSkW/u1qrn0vcD/ACuG5b3VHPeYKMaDYb7/w620S2lwBQRJYdS50GBtTYiTsJwuvmQGtzGtVjPjHCxtzTdX7Zq7k4ED7TYeMCCweEhYpMbiOcrApG+dsCD59Z+o0T+RvsyGwWAEi/6JnZ1GJQKuXSMBH6X/03UswNMDkCCoYAAAAASUVORK5CYII=","TIK":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABABAMAAABYR2ztAAAAGFBMVEUAAABuOCWDTzybdmi0mZD28/LOvbbj2ta1/lziAAAAAXRSTlMAQObYZgAAAyxJREFUSMeVlU9z2jAQxT0Fm/OTVHOt1sZcsdKGq+2U5uoaiq82DO2VQGi/frWi7UQEMtM9MML7G3v/vDcK/ifWD49v5lcamL+Zl9pgcTMfabFfJhC7G/mwlPlHDUB014Gj2A8h2hyQV4kVzGNla4y0Jfav8yMzj8DxkUyqXxNhpYsVXExDo5G9ytN30pwWD+IBIOwv85MwB8eHoOTffOYBvfhyVwnOJ3LLL4qbiQeUMugxOwAqKM9f0mMfAHFvuVBryhqbH/fxBcAhkl1PtsPK1jC4BkB96yneyFMJ1YyvAPMNRD4bQLa50H6R5w4XKyzyaQ+k7c5vM9Q4x3Qo3DELysIDAMhTDlU/TZZwRN55SuHGrBzqwBQNmNaifgnYun5UvMGIMlfO+6X0anySWVuyjg6p0QzM/DGEuuiJWImma4gJ2XtdDvGAZMcH2lsSECU6fwri3tW0SVLAEuPIr/Huy+n8KepKMDEZKPu3dU+9ZhI3c0GU2xK2Wlxa6ECfwaE21AVL4NJCodmSAybDpB7ldmUXFhqq4OiIT83UTmTLDvHk30yiHb9DkilGlLY0X/tEPmuSU6UxGVB9yI4aYr4C0vqftSByMFE0WWhmERe5WL4ghvER9u8vk5rZgLIeNmhX2pL+buzDEEysDdWb+9L12xI+VuqvLqcNOLomG9H+Kx/NDz0PIvF3pVo7rdTVbEkLloUKTcYL+KMqyV/gp7SviJxsQs2D+vVnEXHkAKIkom+V5mOlXo5JbB1wMpPDNGiNthJH8VJ2ictLK3gzjVRrUETSM1dROuCEFaCh1iYtxz5QMSCE6sd8ytZEvu4SIt5kn+nuHbl5JL49nzXbrnsi3BvLinpz4d/9CpbISmjuVYtv1PlA+niEoByyPRNJEnhR3uHTEfEQ8UizcJ9p6gNPMy12RxUJGNiIQyp8YBmXVsUbE593Krey9oER+M2ncnxw49Dwe2DfuQW+EyC2d4Pu9X3ibC01E12jrlwIOZDqeAWQVnoRXCXGDTerWq2u32q5eLZaP8atLm7de5LXdNDqjZv1/jmt2LQ3ifSnZq/cDLbXPHgrtnePwX/Gb1nmqAuqwCqnAAAAAElFTkSuQmCC","ULCX":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAACXBIWXMAAA7EAAAOxAGVKw4bAAADRklEQVQ4jV3TTUwcdRiA8ef9z+zODizfXxVKoRhslVRTIkbKpVaNTSs1euhFYzxoPGjqwRhOJmsMBxMRDqYX0oOJ9VATE5uoMW3l0JaC2opiWWJTdGm1UFhYdmfZZXZnXg/Ixef8XH/CfyUSahIJCQE+uqW7/RL7GyLsUtAwZM2NMPd6l6T+/woAqoKInruv8T/SPFofpbPZpfrSOlkXTJOFAr4lLO2rZ+aFJsmpqoiImkRCDSI6tqAtqQwnXEOPV8b+vYB/+sJo78iF0d7FAGmIUWUM++ZWeX58QVtERBMJNYKqnFuhMrnK8c5qagfbyh1vz9o3z14cOciV86+CwMDxz9498V6yQykWFNsSyhW1nH+ribxBRP9e47GIIb6ySfaDpD1/9s7lCNcvvcjwme8YHv+GGxMvjUx/XZwrYYa61wbb4zSl0xxARGX8ru5OexwKAqK2hd4LYFTm3iS/YY3V92uuzMb72akKLKtwyu77ZKCeB+8W2CwGFFttpmwvzwELonEH616BYn8NjYW2R3qNYf1QmokwJCh2P9mvUH1sCevbJeY74+yNCbEM9NhlQ0PBJ3Rs7EAoNzk0uBoEhFLxRL0+A2yiYgFho2va1ktcP1ZHcaNEzWyaGjtdpNTXTG00xL6RIbNlEEQkNCY0pZKNhlYYcdRoYLIhJmbjzqyyVA7ZrIlSazIey60ulY/vCttf66Dp6FenH8bfIq9UMTmxxeUfSh7E8f3wyBcfP30whh2J4Lo2pZghZY50sPB9ir8+nDGzXT4eUxd72Srky2Dj5UK8nJaUCIV8kZnJvpfjOL6FE7MR12LenGyVxeYoKw0O7k0fxct5/Hg1GhMs6hoqaGx0VKhk+opLNpdNKtG0h1G4/0aXLNuoSuMKv2QztM/5RI9WVCi/zZ5JHR6s3R+viaMaLvtsNt7+M4sTe+rnEpG6CMFDlSRBRXZgjC1oCz7PvpO66gy1DvyaDjDPVRENQuzJAlpliA0v/7Tn0z19ywrXTnXLiqqKbFvahvH5La2+VqZnr0VEBeOHWGGI5RjsEHQRVg/XkTzZLN4OQBtgB8Yr3ZJVmP7yjj6QLtGWL1MnBssRvCqX20Pt8o+AJhJqErLN+V9lAIdSSyRDdQAAAABJRU5ErkJggg==","YOINK":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAABNVBMVEUAAAD1q7rqnrn0q7r0rLr1qrn0q7r1qbv9r771q7r0q7r1q7v1q7v1qrr0q7r1q7r1q7r0rLr1q7r1qrr0q7r1q7r1qrr0q7r1rLrzq7j0qrj2qrz0q7r0q7r0q7r0q7ryp7r1q7v0q7r1q7r0q7r0q7rzq7rzq7r0qrrwqbj1sr32rLr0q7rqWW70qropLzNmIRPrXnPqXHDzpbXtcoXrYHXdU2Tymanwi53vgZPvhpfzo7LynKzxkqPgVGa4Q0x9KyP1qLjsbIDwj6DxlKXviJrve47saX3sprXno7HcnKrxlaXQlaK7iZXsboLrYnfoWG3lV2tNRUtBPkM2NzybNzeKMCuDLSdxJRrzn68zNTnWmabHj5ywgo3tdompfYiGaHFtWWBlVFtHQUfxjZ8yNDhmIRJLlpvHAAAALHRSTlMA+QT9XDKYGQro7eBH9fLkzTtOHdrJtZODLScOu5yLehPQxGRYwa2GaiIHb+OpYtIAAAMbSURBVEjHvZTXWuMwEIXHNU7vnd5hZRM7DnEakErvoXfY3fd/hJUUo3VIAtmb/a/Op5kjzVgjw7+TWRElBcZgTVpYSQMoSS4QDE1HwUFWiohiRMqCA9d0PBjgJhWIziKCR07TY3hXeCrEkRUNcbNTYRcPGCWd9CBCLAqSn8SoJQx8eDnO0Yi9yMVTEg+S7LYXuTDMI9Qu35Kw4J5KBgX0CSGYTPVWb8tthH5AUqsbqmoe5J0bD+p8y1RVvY4mYQIVVYxu1lh4iLNm6iSriOYghiyVOopoAI2Jok6TmpoX3KhM5EkRfUnxhGSVUQACqIRVAReksV2ZcBZVwGklxIEHdchZLDyyjSY1+CGGTzBKaAxKBjZ4IYENZn4cQ97EPUzANLIKB2gsDgpNNA1pT7HzTQNMd6qeNChT+Qr6Guap1OUsgCvElr5lNgrYEBvfEHNhgxigeu9+d7Rn934PEQIigCLT3R/PL9720Qj23y7OHwWiZMVuYf99fX39dZThFQff6XYhF3lxmId1zN0owx2JPhDll2CetnvYxUvnZKnSKneezOPG8bH51Cm36Cc/x8HuIfXOw2Svq5fu3cWRVrEahtqH0bAq2tHFr+7LLiLIMKdRsXf0fCjUdtQhNFrC4fPRHqIsghcx8LMaSqGKGF7wM11vqCM4rrMB8YPw9wD8pr49QgCODcVPWtHm1tamnce0XmMGDtxMW+QDnV3mcpdnWDi1YbEkN8T7DRvXudz1BhZM9xviMMlKqukkaTuX26YGpvtKkkG02ydNjzIUiuwriZBhTeR3SJ9XudwV6ZTq3z29k2ctZCC7hGzoH+106+Zm6xQLpy6xlKUsgMiurjLipnUygewBwUyC+ctD8402S0jMAGY16PhVDeL4zQVXgRJmA1gdMq47VTZ4YejB+0LMYX5+D2ZVs2MhHw8fjqjMfVTVLvSNnfVRDydHwQEfmfMItqXcONF1w9ALJ422nS54Fun2ThTf8oR9h/Vqq2lZzYPbun1bEymfAoPwM5lIKuHlkAPOm0j5MjM8fMGaS/JFFkRxIeKTXDz8f/4AvCtS3Oz3sRQAAAAASUVORK5CYII=","YUS":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABABAMAAABYR2ztAAAAMFBMVEUAAAAKCxnyBwhxBhSwBxJd+PsWLUo/zuYIiN46obvq9PQHU5g2XnLtLETle4iRnaRqUG26AAAAAXRSTlMAQObYZgAAA0RJREFUSMfd1M1r1EAYBvABLVX08polohas0z15ELIJIohgk7lWvIxxqyDxY61WlD3UtSCeFEfw4Iq1rngR/IAB9SK2ZU+rtkqpCm1PYgpST4VWvHgo0vWdJNvOLvkH9DkNmd/O+2wSQv6RbKyo3InWJS2rF3kcbcn9xAxGIF9QGVfL44W1AKZCoqsmLs2zhwlpKwImgNV8TkC9Xv/VoUBtZ72+YsGFSpTf0JOAOSmfwQAhPkxKOQ9feJTeeXATkPsqX8E4rmBZvrAuyRicyCbAN0/SBRlsPdxWNKWcMXtl/C/uNQCvnaa7JZbACnjAefn0gVB53QBtZaB7VAkfzssf5rK8IqJcb4D2I+BSVUJVmNkmn4sWQPKQi0oUQb7sPoMH3GYq4SrgQSYqUe7ACkNcCJdmXUqpAkkJA0s8Btgun2ATcZ1mPQePWANYgr38CTC5NGPyo+JtFpIgSEo4bGEpgJUlrwPBdHcrGIAMO7RU61gMY2AZLmOebVsN0FYzWM/i953hLIIrYhpyZL1LVRqgCIwtfrsYASHuImjJcSwRzn0KWZfpi9I1MGxGD+rAB5wRhiH+9QeixGsAYLidGsAS3oEwnKZd0CeGeH5qIkChgzLYjgK7YJ+4xTH+BBjaEe2XwbZ7QkotsEV1iKvUmqrmsdcBBDi7r1qtVEqc5yGjHVEKDNvBCgj2VlXGOC8C1WbUcIaqgDNiMcLz+oyNZQQuVvBw1t5+JQZ4sEWbcRUMBJDJAkpbnXKDlw0NVGKQ67RQOMzbXx3xL0NWKxHEgKxXAjM6hoCmAOJZgHE+Cv8quPrNbgDC7BiUUoFnk3WMeZD5IIbv6aA9BoZtq8e8rtsYHhxVoLUDgOGod8kyS4Oj71PAhQlQyIJt/Fh1NgWc6/0TKGIO8fv9aaDv4dP8o6mpqWHuFwpdKfdhx02e5FjhdBd0ak8rASLZx09fbpeRAkbx4zWM39A3hQK1MmkAd+KczDa9cxti0F+Ngvun8O1x00Dye4dSfK1TwCl80g5TN7Mbci2AISiobcZw3wODkiaQwesAdhILwO1sBgZeBi04QM+mAJpiuJSkAYdh8ChsQZqz+V20Rz0sSTEHSWsUcGmW/J/5C0x5gAjJEKFdAAAAAElFTkSuQmCC"};
  const trackerIcon = (id, px) => NOIR_TRACKER_ICONS[id] ? h('img.ptp-xico', { src: NOIR_TRACKER_ICONS[id], alt: '', width: px, height: px }) : null;
  const noirTrackerKeys = () => { try { const k = typeof GM_getValue === 'function' ? GM_getValue('noirTrackerKeys', {}) : {}; return k && typeof k === 'object' ? k : {}; } catch { return {}; } };
  const normName = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // Resize an IMDb image URL (they end in ._V1_….jpg)
  const imdbImg = (url, width) => url ? url.replace(/\._V1_[^/]*?\.(jpe?g|png|webp)$/i, `._V1_QL75_UX${width}_.$1`) : null;

  // A 3:4 portrait crop of an IMDb image, centred on wide photos (the way IMDb crops its own headshots)
  function imdbHeadshot(image, w = 300, h = 400) {
    if (!image?.url) return null;
    if (!image.width || !image.height) return imdbImg(image.url, w);
    let spec;
    if (image.width / image.height > w / h) {
      const scaled = Math.round(image.width * h / image.height);
      spec = `UY${h}_CR${Math.max(0, Math.round((scaled - w) / 2))},0,${w},${h}`;
    } else {
      spec = `UX${w}_CR0,0,${w},${h}`;
    }
    return image.url.replace(/\._V1_[^/]*?\.(jpe?g|png|webp)$/i, `._V1_QL75_${spec}_.$1`);
  }

  // Several spellings of a name, so "Shinobu Ôtake", "Shinobu Ohtake" and "Ohtake Shinobu" all match
  function nameKeys(name) {
    const base = normName(name);
    const loose = (name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z\s]/g, '').replace(/ou|oo|oh(?![aeiou])/g, 'o').replace(/uu/g, 'u').replace(/aa/g, 'a').replace(/ii/g, 'i').trim();
    const tokens = loose.split(/\s+/).filter(Boolean).sort().join('');
    return [...new Set([base, loose.replace(/\s+/g, ''), tokens])].filter(Boolean);
  }

  // Grey silhouette used when a photo or poster is missing or fails to load
  const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160"><rect width="120" height="160" fill="#161616"/>' +
    '<circle cx="60" cy="62" r="24" fill="#2a2a2a"/><path d="M18 160c4-34 22-52 42-52s38 18 42 52z" fill="#2a2a2a"/></svg>');

  // Film-frame placeholder for posters
  const POSTER_PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 180"><rect width="120" height="180" fill="#161616"/>' +
    '<rect x="38" y="72" width="44" height="34" rx="3" fill="none" stroke="#2e2e2e" stroke-width="3"/>' +
    '<path d="M44 72l6-10h20l6 10" fill="none" stroke="#2e2e2e" stroke-width="3"/><circle cx="60" cy="89" r="8" fill="none" stroke="#2e2e2e" stroke-width="3"/></svg>');

  function img(src, alt, width, placeholder = PLACEHOLDER) {
    const el = h('img', { alt: alt || '', loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer' });
    el.addEventListener('error', () => { if (el.src !== placeholder) { el.src = placeholder; el.classList.add('is-placeholder'); } });
    el.src = src ? imdbImg(src, width) : placeholder;
    if (!src) el.classList.add('is-placeholder');
    return el;
  }

  // One Show / Hide control for every panel: a chevron that turns, and a short slide instead of a jump
  const FOLD_SVG = CLASSIC_ICONS ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' : NSVG('chevron-down', 'aria-hidden="true"');
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function foldPaint(btn, open) {
    btn.classList.toggle('is-closed', !open);
    btn.removeAttribute('title');
    btn.dataset.tip = open ? 'Hide' : 'Show';
    btn.setAttribute('aria-label', open ? 'Hide' : 'Show');
    btn.setAttribute('aria-expanded', String(open));
  }
  function foldButton(open, tag = 'button') {
    const b = h(tag + '.ptp-fold', tag === 'button' ? { type: 'button' } : { href: '#' });
    b.innerHTML = FOLD_SVG;
    foldPaint(b, open);
    return b;
  }
  // Slides elements open or shut
  const foldTime = (px) => Math.round(Math.min(0.7, Math.max(0.36, 0.34 + px / 1500)) * 100) / 100;
  // Moves at once, never faster than about one and a half times its average speed, and settles softly
  const FOLD_EASE = 'cubic-bezier(.25, .25, .5, 1)';
  // Pictures in a closed box are only fetched when it opens, so they used to pop in after the slide
  const foldWarm = (els) => { for (const el of [].concat(els)) if (el) for (const img of $$('img[loading="lazy"]', el)) img.loading = 'eager'; };
  // After a box opens, the page scrolls just enough to show all of it
  const revealed = new WeakMap();
  function reveal(box) {
    if (!box || !box.isConnected) return;
    requestAnimationFrame(() => {
      const r = box.getBoundingClientRect();
      const head = $('#header'), stuck = head && /sticky|fixed/.test(getComputedStyle(head).position) ? head.getBoundingClientRect().bottom : 0;
      const over = r.bottom - (innerHeight - 16);
      if (over <= 0) return;
      const dy = Math.min(over, r.top - stuck - 16);
      if (dy <= 4) return;
      revealed.set(box, { from: scrollY, to: Math.min(scrollY + dy, document.documentElement.scrollHeight - innerHeight) });
      scrollBy({ top: dy, behavior: calm() ? 'auto' : 'smooth' });
    });
  }
  function unreveal(box) {
    const at = box && revealed.get(box);
    if (!at) return;
    revealed.delete(box);
    if (Math.abs(scrollY - at.to) < 48) scrollTo({ top: at.from, behavior: calm() ? 'auto' : 'smooth' });
  }
  // Fold-outs of every kind (Before You Upload, the Do Not Upload list, PTP's own spoilers and lists) do the same when you open them
  safe(function revealOnOpen() {
    let gesture = 0;
    const mark = () => { gesture = performance.now(); };
    addEventListener('pointerdown', mark, true); addEventListener('keydown', mark, true);
    document.addEventListener('toggle', (e) => {
      const d = e.target;
      if (d.tagName !== 'DETAILS' || d.dataset.ptpSlide || performance.now() - gesture > 1500) return;   // Sliding ones are handled by their slide
      if (d.open) reveal(d); else unreveal(d);
    }, true);
  });
  // The suite's own fold-outs (Do Not Upload, Before You Upload) slide open and shut like every other fold
  function slideDetails(d) {
    if (!d || d.dataset.ptpSlide) return;
    d.dataset.ptpSlide = '1';
    const sum = $(':scope > summary', d);
    sum?.addEventListener('click', (e) => {
      e.preventDefault();
      if (d.dataset.busy) return;
      d.dataset.busy = '1';
      const body = [...d.children].filter((c) => c !== sum);
      if (!d.open) { d.open = true; slide(body, true, () => { delete d.dataset.busy; }); }
      else { d.classList.add('is-shutting'); slide(body, false, () => { d.open = false; d.classList.remove('is-shutting'); delete d.dataset.busy; }); }
    });
  }
  function slide(els, open, done) {
    if (!open) { const first = [].concat(els).find(Boolean); unreveal(first && (first.closest('.panel, table, details, .forum-post, section') || first.parentElement)); }
    if (open) { const first = [].concat(els).find(Boolean), box = first && (first.closest('.panel, table, details, .forum-post, section') || first.parentElement), then = done; done = () => { then?.(); reveal(box); }; }
    // Only what is actually on screen slides: a twin in a hidden tab would never finish and would hold the others open
    els = [].concat(els).filter((el) => el && el.isConnected && el.getClientRects().length);
    const set = (el, k, v) => el.style.setProperty(k, v, 'important');
    const clear = (el) => ['height', 'opacity', 'overflow', 'padding-top', 'padding-bottom', 'transform', 'transition'].forEach((k) => el.style.removeProperty(k));
    if (!els.length || calm()) { done?.(); return; }
    const table = (el) => /^table-(row|row-group|header-group|footer-group)$/.test(getComputedStyle(el).display);
    const groups = new Map();   // Table rows and sections can't change height, so their table's box slides instead
    for (const el of els) if (table(el)) { const t = el.closest('table'); if (t) { if (!groups.has(t)) groups.set(t, []); groups.get(t).push(el); } }
    const blocks = els.filter((el) => !table(el));
    let left = blocks.length + groups.size;
    if (!left) { done?.(); return; }
    // Everything stays where its slide left it until the last one ends; then the caller hides (on close) and the styles go
    const tidy = [];
    const finish = () => {
      if (--left) return;
      if (!open) done?.();
      tidy.forEach((f) => f());
      if (open) done?.();
    };
    groups.forEach((rows, tbl) => tidy.push(slideTable(tbl, rows, open, finish)));
    for (const el of blocks) {
      const cs = getComputedStyle(el), pt = cs.paddingTop, pb = cs.paddingBottom;
      const full = el.scrollHeight;
      set(el, 'overflow', 'hidden');
      // Only the part you can see moves
      const from = el.offsetHeight;
      const seen = Math.max(0, innerHeight - Math.max(el.getBoundingClientRect().top, 0)) + 60;
      const to = open ? Math.min(full, seen) : 0, start = open ? 0 : Math.min(from, seen);
      if (open) { set(el, 'height', '0px'); set(el, 'padding-top', '0px'); set(el, 'padding-bottom', '0px'); }
      else { set(el, 'height', `${start}px`); }
      el.offsetWidth;   // Start from here
      // The contents are readable the whole way, only a little dimmer at the closed end
      const t = foldTime(open ? to : start);
      set(el, 'transition', `height ${t}s ${FOLD_EASE}, padding ${t}s ${FOLD_EASE}`);
      if (open) { set(el, 'height', `${to}px`); set(el, 'padding-top', pt); set(el, 'padding-bottom', pb); }
      else { set(el, 'height', '0px'); set(el, 'padding-top', '0px'); set(el, 'padding-bottom', '0px'); }
      tidy.push(() => clear(el));
      let ended = false;
      const end = () => { if (ended) return; ended = true; finish(); };
      el.addEventListener('transitionend', function te(e) { if (e.target === el && e.propertyName === 'height') { el.removeEventListener('transitionend', te); end(); } });
      setTimeout(end, t * 1000 + 150);   // In case the browser skips transitionend
    }
  }

  // A table slides in place: its bottom is clipped away while a negative margin pulls what follows up
  function slideTable(tbl, rows, open, done) {
    const props = ['clip-path', 'margin-bottom', 'transition'];
    const keepTbl = props.map((k) => [tbl.style.getPropertyValue(k), tbl.style.getPropertyPriority(k)]);
    const keep = rows.map((r) => [r.style.getPropertyValue('display'), r.style.getPropertyPriority('display')]);   // Tabs may hide a section inline; leave that alone
    const full = tbl.offsetHeight;
    rows.forEach((r) => r.style.setProperty('display', 'none', 'important'));
    const shut = tbl.offsetHeight;
    rows.forEach((r, i) => (keep[i][0] ? r.style.setProperty('display', keep[i][0], keep[i][1]) : r.style.removeProperty('display')));
    const cs = getComputedStyle(tbl);
    const mb = parseFloat(cs.marginBottom) || 0, d = Math.max(0, full - shut);
    const round = cs.borderBottomLeftRadius !== '0px' ? ` round ${cs.borderTopLeftRadius} ${cs.borderTopRightRadius} ${cs.borderBottomRightRadius} ${cs.borderBottomLeftRadius}` : '';
    const at = (cut) => {
      tbl.style.setProperty('clip-path', `inset(0 0 ${cut}px 0${round})`, 'important');
      tbl.style.setProperty('margin-bottom', `${mb - cut}px`, 'important');
    };
    const t = foldTime(d);   // The same pace as every other fold
    at(open ? d : 0);
    tbl.offsetWidth;   // Start from here
    tbl.style.setProperty('transition', `clip-path ${t}s ${FOLD_EASE}, margin-bottom ${t}s ${FOLD_EASE}`, 'important');
    at(open ? 0 : d);
    let ended = false;
    const end = () => { if (ended) return; ended = true; done(); };
    tbl.addEventListener('transitionend', function te(e) { if (e.target === tbl && e.propertyName === 'margin-bottom') { tbl.removeEventListener('transitionend', te); end(); } });
    setTimeout(end, d ? t * 1000 + 150 : 0);
    return () => {
      props.forEach((k, i) => (keepTbl[i][0] ? tbl.style.setProperty(k, keepTbl[i][0], keepTbl[i][1]) : tbl.style.removeProperty(k)));
    };
  }

  // The site's own panel toggles ("Toggle"): same chevron, same slide; PTP still saves the state
  function wireSiteToggles() {
    for (const a of $$('a.panel__heading__toggler, a.toggle')) {
      if (a.dataset.ptpFold) continue;
      const m = (a.getAttribute('onclick') || '').match(/toggleItem\(\s*'([^']+)'(?:\s*,\s*'([^']+)')?/);
      if (!m) continue;
      const [, sel, setting] = m;
      const targets = () => $$(sel);
      const isOpen = () => { const t = targets(); return !!t.length && !t[0].classList.contains('hidden'); };
      a.dataset.ptpFold = '1';
      a.removeAttribute('onclick');
      a.classList.add('ptp-fold');
      a.innerHTML = FOLD_SVG;
      foldPaint(a, isOpen());
      const flip = () => {
        try { unsafeWindow.toggleItem(sel, setting); } catch (e) { targets().forEach((t) => t.classList.toggle('hidden')); }
      };
      const warm = () => foldWarm(targets());
      a.addEventListener('pointerenter', warm); a.addEventListener('focus', warm);
      a.addEventListener('click', (e) => {
        e.preventDefault();
        if (a.dataset.busy) return;
        const open = isOpen();
        a.dataset.busy = '1';
        foldPaint(a, !open);
        if (open) slide(targets(), false, () => { flip(); delete a.dataset.busy; });
        else { flip(); slide(targets(), true, () => { delete a.dataset.busy; }); }
      });
    }
  }
  wireSiteToggles();
  onPageChange(wireSiteToggles);

  // Every other box gets the same chevron, so all of them fold, and each one remembers whether it was folded
  const FOLD_KEY = 'ptp-noir-folds';
  const foldStore = {
    read() {
      let all = null;
      try { all = typeof GM_getValue === 'function' ? GM_getValue('noirFolds', null) : null; } catch (e) { all = null; }
      if (all && typeof all === 'object') return all;
      // First run: bring over what the browser kept before
      try { all = JSON.parse(localStorage.getItem(FOLD_KEY) || '{}') || {}; } catch (e) { all = {}; }
      this.write(all);
      return all;
    },
    write(all) {
      try { if (typeof GM_setValue === 'function') { GM_setValue('noirFolds', all); return; } } catch (e) { /* falls back below */ }
      try { localStorage.setItem(FOLD_KEY, JSON.stringify(all)); } catch (e) { /* private mode */ }
    },
    set(name, open) { const all = this.read(); if (open) delete all[name]; else all[name] = 0; this.write(all); },
  };
  // This Page Only: the page's own number (a movie, profile or thread) is part of the name
  const foldPage = () => {
    const kind = location.pathname.replace(/^\/|\.php$/g, '') || 'index';
    if (CONFIG.foldMemory !== 'page') return kind;
    const q = new URLSearchParams(location.search), id = q.get('id') || q.get('threadid') || q.get('userid');
    return id ? `${kind}?${q.get('action') ? q.get('action') + '&' : ''}${id}` : kind;
  };
  function foldEveryBox() {
    const saved = foldStore.read();
    const page = foldPage();
    const seenNames = new Map();   // Two boxes with the same heading each keep their own state: the second is "name:2"
    for (const box of $$('.panel, table.table--panel-like, #reply_box')) {
      if (box.dataset.ptpFoldName) { seenNames.set(box.dataset.ptpFoldBase, (seenNames.get(box.dataset.ptpFoldBase) || 0) + 1); continue; }
      if (box.classList.contains('ptp-panel') || box.classList.contains('box_albumart')) continue;
      if (box.matches('#torrent-table, .torrent_table')) continue;   // The torrent list has Reveal All / Close All instead
      if (box.tagName === 'TABLE' && box.tHead?.rows[0]?.cells.length !== 1) continue;   // Only card-like tables with one heading cell, not lists with columns
      if (box.parentElement.closest('.panel, table')) continue;   // Boxes inside boxes follow their parent
      const isTable = box.tagName === 'TABLE';
      const head = isTable ? $(':scope > thead > tr:first-child > :is(th, td):first-child', box) : $(':scope > :is(.panel__heading, .forum-post__heading)', box);
      if (!head || $('.ptp-fold', isTable ? box.tHead : head)) continue;
      const parts = () => (isTable ? [...box.tBodies, box.tFoot] : [...box.children].filter((c) => c !== head && c.tagName !== 'SCRIPT')).filter(Boolean);
      if (!parts().length) continue;
      box.dataset.ptpFoldBox = '1';
      const base = page + ':' + (box.id || (isTable ? box.tHead : head).textContent.replace(/\(.*?\)|\d[\d,.]*/g, '').replace(/\s+/g, ' ').trim().slice(0, 40));
      const nth = (seenNames.get(base) || 0) + 1;
      seenNames.set(base, nth);
      const name = nth > 1 ? `${base}:${nth}` : base;   // The first keeps the name it always had, so folds saved before still apply
      box.dataset.ptpFoldBase = base; box.dataset.ptpFoldName = name;
      let open = saved[name] !== 0;
      box.classList.add('ptp-foldbox');
      box.classList.toggle('is-collapsed', !open);
      const fold = foldButton(open);
      head.prepend(fold);   // Floats right; first in line sits furthest right
      const flip = () => {
        if (fold.dataset.busy) return;
        fold.dataset.busy = '1';
        open = !open;
        foldPaint(fold, open);
        foldStore.set(name, open);
        if (!open) slide(parts(), false, () => { box.classList.add('is-collapsed'); delete fold.dataset.busy; });
        else { box.classList.remove('is-collapsed'); slide(parts(), true, () => { delete fold.dataset.busy; }); }
      };
      const warm = () => foldWarm(parts());
      head.addEventListener('pointerenter', warm); fold.addEventListener('focus', warm);
      fold.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); flip(); });
      if (box.id === 'reply_box') head.firstElementChild?.addEventListener('click', (e) => { if (!e.target.closest('a, button, input, select, label')) flip(); });
    }
  }
  // "Freeleech Pot - 0 of 1,652,990 points": the name on the first line, the amount under it
  function splitPotHeading() {
    for (const t of $$('#freeleech_pot > .panel__heading > .panel__heading__title')) {
      if (t.dataset.ptpSplit) continue;
      const m = t.textContent.replace(/\s+/g, ' ').trim().match(/^(.*?)\s+[-–—]\s+(.+)$/);
      if (!m) continue;
      t.dataset.ptpSplit = '1';
      t.replaceChildren(m[1], h('span.ptp-sub', {}, m[2]));
    }
  }
  splitPotHeading();
  onPageChange(splitPotHeading);
  foldEveryBox();
  onPageChange(foldEveryBox);
  // Every box with a chevron folds from anywhere on its heading, not only from the chevron or the title
  (function foldFromHeading() {
    const HEAD = '.panel__heading, table.ptp-foldbox > thead > tr > :is(th, td)';
    document.addEventListener('click', (e) => {
      if (e.button !== 0 || e.defaultPrevented) return;
      const head = e.target.closest?.(HEAD);
      if (!head || e.target.closest('a, button, input, select, textarea, label, summary, [onclick], [role="button"], .ptp-chip, .ptp-panel-right > *')) return;
      const fold = [...head.children].find((c) => c.classList.contains('ptp-fold'));
      if (!fold || String(window.getSelection?.() || '').trim()) return;
      fold.click();
    });
  })();

  // A panel in the site's own markup
  function panel(id, title, { collapsible = true, open = true } = {}) {   // Every box folds
    const right = h('span.ptp-panel-right');
    const titleEl = h('span.panel__heading__title', {}, title);
    const head = h('div.panel__heading', {}, titleEl, right);
    const body = h('div.panel__body');
    const box = h('div.panel.ptp-panel', { id }, head, body);
    if (collapsible) {
      const key = 'ptp-noir-open:' + id;
      let isOpen = open;
      try { const saved = localStorage.getItem(key); if (saved !== null) isOpen = saved === '1'; } catch (e) {}
      box.classList.add('ptp-collapsible');
      box.classList.toggle('is-collapsed', !isOpen);
      const fold = foldButton(isOpen);
      head.insertBefore(fold, right);   // Floats right, so it sits at the far right
      const flip = () => {
        if (fold.dataset.busy) return;
        const open = !box.classList.contains('is-collapsed');
        fold.dataset.busy = '1';
        foldPaint(fold, !open);
        try { localStorage.setItem(key, open ? '0' : '1'); } catch (e) {}
        const parts = [...box.children].filter((c) => c !== head);
        if (open) slide(parts, false, () => { box.classList.add('is-collapsed'); delete fold.dataset.busy; });
        else { box.classList.remove('is-collapsed'); slide(parts, true, () => { delete fold.dataset.busy; }); }
      };
      const warm = () => foldWarm(body);
      head.addEventListener('pointerenter', warm); fold.addEventListener('focus', warm);
      fold.addEventListener('click', flip);   // The rest of the heading folds it too: see foldFromHeading
    }
    return { box, head, right, body };
  }

  const chip = (text, props = {}) => h(props.href ? 'a.ptp-chip.ptp-chip--link' : 'span.ptp-chip', { target: props.href ? '_blank' : null, rel: props.href ? 'noopener' : null, ...props }, text);

  // Text from outside PTP (IMDb's parents guide) may only bring plain formatting with it: a short list of harmless tags
  const SAFE_TAGS = ['a', 'b', 'i', 'em', 'strong', 'u', 's', 'br', 'p', 'ul', 'ol', 'li', 'span'];
  const UNWRAP_TAGS = ['div', 'section', 'article', 'blockquote', 'font', 'small', 'big', 'sub', 'sup', 'code', 'pre', 'center', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'];   // Their text stays, the tag goes
  function setSafeHTML(el, html) {
    if (typeof el.setHTML === 'function') {
      try { el.setHTML(html || '', { sanitizer: { elements: SAFE_TAGS, replaceWithChildrenElements: UNWRAP_TAGS, attributes: ['href'] } }); return; } catch (e) { /* An older draft of the API: use the fallback */ }
    }
    const doc = new DOMParser().parseFromString(`<body>${html || ''}`, 'text/html');
    for (const n of $$('*', doc.body).reverse()) {   // Children before their parents
      if (!SAFE_TAGS.includes(n.localName)) { if (/^(script|style|iframe|object|embed|template|noscript|svg|math|form|link|meta|base)$/.test(n.localName)) n.remove(); else n.replaceWith(...n.childNodes); continue; }
      for (const a of [...n.attributes]) if (!(a.name === 'href' && n.localName === 'a' && /^https?:\/\//i.test(a.value.trim()))) n.removeAttribute(a.name);
    }
    el.replaceChildren(...doc.body.childNodes);
  }

  /* ==========================================================================
     Styles
     ========================================================================== */
  const C = {
    accent: 'var(--accent, #c8a96a)', text: 'var(--text, #ecebe6)', muted: 'var(--muted, #9b9a95)',
    faint: 'var(--faint, #62615d)', border: 'var(--border, #222)', strong: 'var(--border-strong, #333)',
    steel: '#8fa8c8', sage: '#8fb59a', rose: '#c9776f', amber: '#d0915c', mauve: '#b48ead', silver: '#d9d5cb',
  };
  const style = h('style', { id: 'ptp-noir-suite' });
  style.textContent = `
    /* Shared pieces */
    .ptp-panel-right { float: right; display: inline-flex; gap: 6px; align-items: center; }
    .ptp-chip { display: inline-block; padding: 2px 7px; border: 1px solid ${C.strong}; border-radius: var(--radius, 6px); color: ${C.text};
      font: 600 10px/1.3 var(--font, inherit); letter-spacing: .08em; text-transform: uppercase; white-space: nowrap; }
    .ptp-chip--link { color: ${C.muted} !important; text-decoration: none !important; cursor: pointer; }
    .ptp-chip--link:hover { border-color: ${C.accent}; color: ${C.accent} !important; }
    .ptp-note { color: ${C.faint}; font-size: 12px; }
    .ptp-note button { margin-left: 8px; height: 24px; padding: 0 10px; border: 1px solid ${C.strong} !important; border-radius: var(--radius, 6px) !important;
      background: transparent !important; color: ${C.text} !important; font: 600 11px/1 var(--font, inherit) !important; cursor: pointer; box-shadow: none !important; }
    .ptp-hidden { display: none !important; }
    :is(.panel__heading, table.ptp-foldbox > thead > tr > :is(th, td)):has(> .ptp-fold) { cursor: pointer; user-select: none; }
    #freeleech_pot .panel__heading__title .ptp-sub { display: block; margin-top: 5px; color: var(--muted, #9b9a95); font-size: 12px; font-weight: 500; letter-spacing: .02em; text-transform: none; }
    /* Show / Hide: one chevron for every panel */
    html :is(.panel__heading, .forum-post__heading, thead > tr > th, thead > tr > td):has(.ptp-fold) { position: relative !important; padding-right: 46px !important; }
    html .ptp-fold { position: absolute !important; top: 50%; right: 9px; z-index: 2; float: none !important; translate: 0 -50%; transform: none;
      display: inline-grid !important; place-items: center; width: 26px; height: 26px; margin: 0 !important; padding: 0 !important;
      border: 0 !important; border-radius: var(--radius, 6px) !important; background: transparent !important; box-shadow: none !important;
      color: ${C.faint} !important; font-size: 0 !important; line-height: 0; letter-spacing: 0 !important; text-decoration: none !important; cursor: pointer; transition: background-color .15s, color .15s; }
    html .panel__heading > a.panel__heading__toggler.ptp-fold { display: inline-grid !important; }   /* Stays visible whatever a cached copy of the theme says */
    html .ptp-fold:active { transform: none !important; }
    /* Headings with a chevron: title on the left, any chips or buttons right before the chevron (6px from it) */
    html .panel__heading:has(> .ptp-fold) { display: flex !important; align-items: center; gap: 8px; padding-right: 41px !important; }
    html .panel__heading:has(> .ptp-fold)::after { display: none !important; }
    html .panel__heading:has(> .ptp-fold) > .panel__heading__title { margin-right: auto; }
    html .panel__heading:has(> .ptp-fold) > :not(.ptp-fold, .panel__heading__title) { float: none !important; }
    html .panel__heading:has(> .ptp-fold) > :not(.ptp-fold, .panel__heading__title) > :last-child { margin-right: 0 !important; }
    html .panel__heading:has(.ptp-hadd) { padding-right: 78px !important; }
    html a.ptp-hadd { position: absolute !important; top: 50%; right: 41px; z-index: 2; translate: 0 -50%; display: inline-grid !important; place-items: center;
      width: 26px !important; height: 26px !important; margin: 0 !important; padding: 0 !important; gap: 0 !important; }
    html a.ptp-hadd svg { width: 14px; height: 14px; }
    html a.ptp-hadd:active { transform: none !important; }   /* The theme shrinks a pressed button with a transform */
    html .ptp-fold:hover, html a.ptp-fold:hover { background: rgba(255, 255, 255, .06) !important; color: ${C.text} !important; }
    html .ptp-fold:focus-visible { outline: 2px solid ${C.accent}; outline-offset: 1px; }
    .ptp-fold svg { width: 15px; height: 15px; transition: transform .45s cubic-bezier(.25, .25, .5, 1); }
    .ptp-fold.is-closed svg { transform: rotate(-90deg); }
    html .ptp-fold::after { content: attr(data-tip); position: absolute; top: 50%; right: calc(100% + 8px); padding: 5px 9px; border: 1px solid ${C.border};
      border-radius: 6px; background: #161616; color: ${C.text}; font: 500 12px/1.2 var(--font, sans-serif); letter-spacing: 0; text-transform: none; white-space: nowrap;
      pointer-events: none; opacity: 0; transform: translate(4px, -50%); transition: opacity .15s, transform .15s; }
    html .ptp-fold:is(:hover, :focus-visible)::after { opacity: 1; transform: translate(0, -50%); transition-delay: .3s; }
    /* A closed panel is just its heading: no line under it */
    .panel:not(:has(> :not(.panel__heading):not(.hidden):not(script))) > .panel__heading,
    .panel.is-hidden > .panel__heading, .panel.is-collapsed > .panel__heading { border-bottom-color: transparent !important; }
    :is(.panel, .forum-post, #ptp-fold-lift):is(.ptp-collapsible, .ptp-foldbox).is-collapsed > :not(.panel__heading, .forum-post__heading) { display: none !important; }
    :is(table, #ptp-fold-lift).ptp-foldbox.is-collapsed > :is(tbody, tfoot) { display: none !important; }
    #reply_box #barpreview { display: none !important; }
    table.ptp-foldbox.is-collapsed > thead > tr > * { border-bottom-color: transparent !important; }
    @keyframes ptp-reveal { from { opacity: 0; clip-path: inset(0 0 100% 0); } to { opacity: 1; clip-path: inset(0 0 0 0); } }
    #ptp-cast.is-expanded .ptp-person.is-extra,
    #ptp-parents-guide .pg-items:not([hidden]) { animation: ptp-reveal .35s var(--out, cubic-bezier(.2, .7, .2, 1)) both; }

    /* Scroll buttons: Pill (top over bottom), Pair (two round buttons) or Smart (one button that flips) */
    #ptp-top { position: fixed; right: 26px; bottom: 26px; z-index: 900; display: flex; gap: 8px; opacity: 0; visibility: hidden; transition: opacity .3s ease, visibility .3s; }
    #ptp-top.is-shown { opacity: 1; visibility: visible; }
    #ptp-top button { width: 40px; height: 40px; display: grid; place-items: center; cursor: pointer; padding: 0 !important; outline: 0;
      border: 1px solid ${C.borderStrong || '#333'} !important; border-radius: 50% !important; background: rgba(22, 22, 22, .9) !important; color: ${C.muted} !important;
      -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); box-shadow: 0 10px 24px rgba(0,0,0,.45) !important; transition: color .2s, background-color .2s, opacity .2s; }
    #ptp-top button:hover { background: rgba(36, 36, 36, .95) !important; color: ${C.accent} !important; }
    #ptp-top button:focus-visible { outline: 2px solid ${C.accent}; outline-offset: 2px; }
    #ptp-top button[disabled] { opacity: .35; cursor: default; }
    #ptp-top button[hidden] { display: none; }
    #ptp-top svg { width: 18px; height: 18px; }
    .ptp-crumbs__back .ptp-lchip__i svg { transform: rotate(90deg); }
    .page__title.ptp-crumbs { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 10px; font-size: 22px; line-height: 1.3; }
    .page__title.ptp-crumbs > a:not(.ptp-lchip) { font-size: 16px; font-weight: 500; color: ${C.muted}; }
    .page__title.ptp-crumbs > a:not(.ptp-lchip):hover { color: ${C.accent}; }
    .ptp-crumbs__sep { font-size: 16px; font-weight: 400; color: ${C.faint || '#62615d'}; }
    .ptp-crumbs__cur { color: ${C.text || '#ecebe6'}; }
    .ptp-crumbs__cur a { color: inherit; } .ptp-crumbs__cur a:hover { color: ${C.accent}; }
    .page__title.ptp-crumbs--bottom { align-items: center; margin: 16px 0 0; padding: 10px 14px; border: 1px solid rgba(255,255,255,.075); border-radius: 8px; background: rgba(255,255,255,.015); font-size: 14px; font-weight: 600; }
    .page__title.ptp-crumbs--bottom > a:not(.ptp-lchip), .ptp-crumbs--bottom .ptp-crumbs__sep { font-size: 13px; }
    .page__title.ptp-crumbs--bottom > .ptp-crumbs__back { margin: 0 6px 0 0; }
    html.ptp-logo-mark .site-logo__link { display: flex; align-items: center; gap: 11px; }
    .ptp-lm { display: none; flex: none; width: 28px; height: 28px; }
    html.ptp-logo-mark .ptp-lm { display: block; }
    .ptp-lm svg { display: block; width: 100%; height: 100%; }
    .ptp-lm__h { fill: #1f1f1f; transition: fill .45s ease; }
    .ptp-lm__m { transition: transform .7s ease; }
    html:not([data-ptp-logo-hover="none"]) .site-logo__link:is(:hover, :focus-visible) .ptp-lm__h { fill: #5d4f31; }
    html[data-ptp-logo-hover="glow"] .site-logo__link:is(:hover, :focus-visible) .ptp-lm__h { fill: #a48b55; }
    html[data-ptp-logo-hover="step"] .site-logo__link:is(:hover, :focus-visible) .ptp-lm__m { transform: translateY(13.33px); }
    html[data-ptp-logo-hover="run"] .site-logo__link:is(:hover, :focus-visible) .ptp-lm__m { animation: ptp-lm-run 1s linear infinite; }
    @keyframes ptp-lm-run { to { transform: translateY(13.33px); } }
    @media (prefers-reduced-motion: reduce) { .ptp-lm__m { animation: none !important; transform: none !important; transition: none; } }
    @media (max-width: 760px) { .ptp-lm { width: 22px; height: 22px; } html.ptp-logo-mark .site-logo__link { gap: 9px; } }
    label.ptp-rt { display: inline-flex; align-items: center; gap: 8px; box-sizing: border-box; height: var(--rt-h, 38px); margin: 0 0 0 6px; padding: 0 14px 0 11px; border: 1px solid var(--border); border-radius: var(--rt-r, var(--radius-sm)); font-size: var(--rt-f, inherit); font-weight: var(--rt-w, 600); letter-spacing: var(--rt-ls, normal); line-height: normal; color: var(--muted); cursor: pointer; user-select: none; vertical-align: middle; transition: color .15s ease, border-color .15s ease, background-color .15s ease; }
    label.ptp-rt:hover { border-color: var(--border-strong); color: var(--text, #e8e6e1); }
    label.ptp-rt > input[type="checkbox"] { margin: 0; width: 15px; height: 15px; }
    label.ptp-rt:has(input:checked) { border-color: color-mix(in srgb, var(--accent) 50%, transparent); background: color-mix(in srgb, var(--accent) 9%, transparent); color: var(--accent); }
    label.ptp-rt:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
    label.ptp-rt > input:focus-visible { outline: 0; }
    /* Festive Mode */
    html[data-ptp-festive] #header { position: relative; }
    .ptp-fest { position: absolute; left: 0; top: 0; width: 100%; height: 40px; overflow: hidden; pointer-events: none; z-index: 3; }
    .ptp-fest svg { display: block; overflow: visible; }
    .ptp-fest { animation: ptp-fest-in .5s ease both; }
    @keyframes ptp-fest-in { from { opacity: 0; } }
    .ptp-fest__b { filter: drop-shadow(0 0 4px currentColor) drop-shadow(0 0 9px color-mix(in srgb, currentColor 45%, transparent)); animation: ptp-fest-tw 3.2s ease-in-out infinite; animation-delay: var(--d, 0s); }
    .ptp-fest__g { filter: drop-shadow(0 0 4px currentColor); }
    .ptp-fest.is-tight { height: 14px; }
    .ptp-fest.is-tight .ptp-fest__b { filter: drop-shadow(0 0 3px currentColor); }
    @keyframes ptp-fest-tw { 0%, 62%, 100% { opacity: 1; } 78% { opacity: .32; } }
    .ptp-snow { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 40; }
    .ptp-snow > i { position: absolute; top: -8px; border-radius: 50%; background: #fff; animation: ptp-snow var(--t, 24s) linear infinite; animation-delay: var(--d, 0s); }
    @keyframes ptp-snow { from { transform: translate(0, 0); } to { transform: translate(var(--x, 0), calc(100vh + 16px)); } }
    .ptp-ft { display: none; white-space: nowrap; line-height: 1; }
    html.ptp-fest-title .site-logo__link::after { display: none !important; }
    html.ptp-fest-title .ptp-ft { display: inline-block; }
    .ptp-ft > span { display: inline-block; transition: color .45s ease; }
    html[data-ptp-festive="popcorn"] .site-logo__link:is(:hover, :focus-visible) .ptp-ft > .is-pop { color: #f3dea0; transition-delay: calc(var(--j) * 45ms); }
    html:is([data-ptp-festive="lights"], [data-ptp-festive="festoon"]) .site-logo__link:is(:hover, :focus-visible) .ptp-ft > span { animation: ptp-ft-wave 1s ease-in-out both; animation-delay: calc(var(--i) * 55ms); }
    @keyframes ptp-ft-wave { 0%, 100% { color: inherit; text-shadow: none; } 35% { color: var(--c); text-shadow: 0 0 10px color-mix(in srgb, var(--c) 70%, transparent); } }
    html:is([data-ptp-festive="popcorn"], [data-ptp-festive="festoon"], [data-ptp-festive="lights"]) .site-logo__link:is(:hover, :focus-visible) .ptp-lm__m { animation: none !important; transform: none !important; }
    html:is([data-ptp-festive="festoon"], [data-ptp-festive="lights"]) .site-logo__link:is(:hover, :focus-visible) .ptp-lm__m rect { fill: var(--c); animation: ptp-fest-hole .9s steps(1, end) infinite; animation-delay: var(--d, 0s); }
    @keyframes ptp-fest-hole { 0%, 100% { opacity: 1; } 66% { opacity: .25; } }
    .ptp-lm { position: relative; }
    .ptp-pk { position: absolute; left: 50%; top: 2px; width: 10px; height: 10px; margin-left: -5px; opacity: 0; pointer-events: none; }
    .ptp-pk svg { display: block; }
    html[data-ptp-festive="popcorn"] .site-logo__link:is(:hover, :focus-visible) .ptp-pk { animation: ptp-pk .62s cubic-bezier(.3, .6, .5, 1) both; animation-delay: var(--d, 0s); }
    @keyframes ptp-pk { 0% { opacity: 0; transform: translate(0, 0) rotate(0); } 12% { opacity: 1; } 50% { transform: translate(calc(var(--dx) * .55), -9px) rotate(90deg); opacity: 1; } 100% { transform: translate(var(--dx), 6px) rotate(200deg); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .ptp-fest, .ptp-fest__b, .ptp-snow > i, .ptp-ft > span, .ptp-lm__m rect, .ptp-pk { animation: none !important; } .ptp-ft > span { transition: none; } .ptp-snow > i { top: var(--y, 50%); } }
    @media (max-width: 760px) { .ptp-fest { display: none; } }
    .cn-help { display: flex; flex-wrap: wrap; gap: 10px; margin: 0 0 22px; }
    a.cn-help__b { display: inline-flex; flex: 1; align-items: center; justify-content: center; gap: 8px; height: 40px; padding: 0 16px; border: 1px solid var(--border-strong, #333); border-radius: 8px; background: rgba(255, 255, 255, .015); color: var(--text, #ecebe6) !important; font-size: 13px; font-weight: 600; text-decoration: none !important; transition: color .24s, border-color .24s, background-color .24s; }
    a.cn-help__b > span { display: flex; color: var(--accent, #c8a96a); }
    a.cn-help__b:is(:hover, :focus-visible) { border-color: color-mix(in srgb, var(--accent, #c8a96a) 55%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 8%, transparent); color: var(--accent, #c8a96a) !important; }
    img.ptp-xico { display: inline-block; image-rendering: auto; flex: none; object-fit: contain; border-radius: 3px; vertical-align: -3px; }
    .basic-movie-list__torrent-edition__main > img.ptp-xico { margin: 0 8px 0 0; }
    html[data-ptp-crumbs] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) { flex-wrap: nowrap; align-items: center; column-gap: 0; min-height: 30px; }
    html[data-ptp-crumbs] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__cur { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 22px; line-height: 1.3; }
    html[data-ptp-crumbs] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > :is(a, .ptp-crumbs__sep) { flex: none; }
    html[data-ptp-crumbs] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > a:not(.ptp-lchip) { font-size: 13.5px; font-weight: 500; }
    html[data-ptp-crumbs] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep { margin: 0 9px; font-size: 0; }
    html[data-ptp-crumbs] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep::before { content: "\\203A"; font-size: 14px; line-height: 1; color: var(--faint, #62615d); }
    html[data-ptp-crumbs] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-lchip { flex: none; margin-left: 10px; }
    html[data-ptp-crumbs="classic"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > a:not(.ptp-lchip) { font-size: 16px; }
    html[data-ptp-crumbs="classic"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep { margin: 0 10px; font-size: 16px; }
    html[data-ptp-crumbs="classic"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep::before { content: none; }
    html[data-ptp-crumbs="bar"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep:has(+ .ptp-crumbs__cur) { align-self: stretch; width: 3px; margin: 0 12px 0 14px; border-radius: 2px; background: var(--accent, #c8a96a); }
    html[data-ptp-crumbs="bar"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep:has(+ .ptp-crumbs__cur)::before { content: none; }
    html[data-ptp-crumbs="capsule"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > a:not(.ptp-lchip) { display: inline-flex; align-items: center; height: 28px; padding: 0 12px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-left-width: 0; background: rgba(255,255,255,.02); font-size: 12.5px; font-weight: 600; }
    html[data-ptp-crumbs="capsule"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > a:not(.ptp-lchip):first-of-type { border-left-width: 1px; border-top-left-radius: var(--radius-sm, 4px); border-bottom-left-radius: var(--radius-sm, 4px); }
    html[data-ptp-crumbs="capsule"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > a:not(.ptp-lchip):has(+ .ptp-crumbs__sep + .ptp-crumbs__cur) { border-top-right-radius: var(--radius-sm, 4px); border-bottom-right-radius: var(--radius-sm, 4px); }
    html[data-ptp-crumbs="capsule"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > a:not(.ptp-lchip):hover { background: rgba(255,255,255,.05); color: var(--text, #ecebe6); }
    html[data-ptp-crumbs="capsule"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep { display: none; }
    html[data-ptp-crumbs="capsule"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__cur { margin-left: 14px; }
    html[data-ptp-crumbs="caps"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) { align-items: baseline; }
    html[data-ptp-crumbs="caps"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > a:not(.ptp-lchip) { font-size: 11.5px; font-weight: 600; letter-spacing: .13em; text-transform: uppercase; }
    html[data-ptp-crumbs="caps"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep:has(+ .ptp-crumbs__cur) { margin: 0 14px 0 12px; }
    html[data-ptp-crumbs="caps"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep:has(+ .ptp-crumbs__cur)::before { content: "\\2014"; color: var(--border-strong, #333); }
    html[data-ptp-crumbs="title"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__cur { order: -1; margin-right: auto; padding-right: 24px; }
    html[data-ptp-crumbs="title"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > a:not(.ptp-lchip) { font-size: 12.5px; }
    html[data-ptp-crumbs="title"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__sep:has(+ .ptp-crumbs__cur) { display: none; }
    html[data-ptp-crumbs="underline"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) { padding-bottom: 10px; border-bottom: 1px solid var(--hairline, rgba(255,255,255,.075)); }
    html[data-ptp-crumbs="underline"] .page__title.ptp-crumbs:not(.ptp-crumbs--bottom) > .ptp-crumbs__cur { margin-bottom: -11px; padding-bottom: 9px; border-bottom: 2px solid var(--accent, #c8a96a); }
    #ptp-top.ptp-scroll--pill { flex-direction: column; gap: 0; border: 1px solid ${C.borderStrong || '#333'}; border-radius: 22px; overflow: hidden;
      background: rgba(22, 22, 22, .9); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); box-shadow: 0 10px 24px rgba(0,0,0,.45); }
    #ptp-top.ptp-scroll--pill button { border: 0 !important; border-radius: 0 !important; background: transparent !important; box-shadow: none !important; height: 38px; }
    #ptp-top.ptp-scroll--pill button + button { border-top: 1px solid ${C.border || '#222'} !important; }
    .ptp-kv > div { padding: 3px 0; font-size: 12.5px; line-height: 1.5; }
    .ptp-kv strong { color: ${C.muted}; font-weight: 500; }
    .ptp-kv .ptp-rank { color: ${C.faint}; font-size: 11px; margin-left: 4px; }

    /* Tags (colours come from CONFIG.tags.colors) */
    .ptp-tag-sep { color: ${C.faint}; }
    .ptp-tag[data-kind="group"], .ptp-tag[data-kind="freeleech"], .ptp-tag[data-kind="status"],
    .ptp-tag[data-kind="trumpable"], .ptp-tag[data-kind="reported"] { font-weight: 600; }
    .ptp-tag__src { font-weight: 500; }
    ${Object.entries(CONFIG.tags.colors.kind).map(([k, c]) => `.ptp-tag[data-kind="${k}"] { color: ${c}; }`).join('\n')}
    ${Object.entries(CONFIG.tags.colors.tag).map(([t, c]) => `.ptp-tag[data-tag="${t}"] { color: ${c}; }`).join('\n')}
    ${Object.entries(CONFIG.tags.colors.service).map(([t, c]) => `.ptp-tag__src[data-service="${t}"] { color: ${c}; }`).join('\n')}

    /* Time column */
    td.ptp-time, th.ptp-time { white-space: nowrap; padding-right: 14px !important; }
    td.ptp-time .time { color: ${C.faint}; }
    .ptp-time--recent .time, .time.ptp-time--recent { color: ${C.text} !important; }      /* Recent: brighter, same weight */
    .ptp-time--latest .time, .time.ptp-time--latest { color: ${C.accent} !important; }    /* The newest in the group: brass */

    /* Footer */
    #ptp-noir-footer { clear: both; margin: 24px 0 0; padding: 14px 20px 18px; border-top: 1px solid #181818; text-align: center; color: #45443f; font-size: 11px; line-height: 1.5; }
    #ptp-noir-footer .ptp-f-me { font: 600 9.5px/1 var(--font, inherit); letter-spacing: .26em; text-transform: uppercase; color: #45443f; }
    #ptp-noir-footer .ptp-f-me b { color: #7d6a45; font-weight: 600; }
    #ptp-noir-footer .ptp-f-sep { margin: 0 12px; color: #2e2d2a; }

    /* Home page: new releases */
    #ptp-upcoming .ptp-up-tab { color: ${C.faint} !important; text-decoration: none !important; white-space: nowrap; }
    #ptp-upcoming .ptp-up-tab:hover { color: ${C.text} !important; }
    #ptp-upcoming .ptp-up-tab.is-active { color: ${C.text} !important; }
    .ptp-up-tabsep { margin: 0 10px; color: ${C.strong}; font-weight: 400; }
    .ptp-ftag { display: inline-flex; align-items: center; height: 18px; margin: 0 6px; padding: 0 6px; border: 1px solid color-mix(in srgb, ${C.accent} 40%, transparent); border-radius: 4px; color: ${C.accent}; font-size: 10.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; vertical-align: middle; }
    #ptp-upcoming.is-hidden > .panel__body { display: none !important; }
    #ptp-upcoming > .panel__body { padding: 0 !important; }
    #ptp-upcoming .ptp-up-nav { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; padding: 10px 14px; border-bottom: 1px solid ${C.border}; }
    #ptp-upcoming .ptp-up-nav button:last-child { justify-self: end; }
    #ptp-upcoming .ptp-up-arrow { height: 26px; padding: 0 12px; border: 1px solid ${C.strong} !important; border-radius: var(--radius, 6px) !important; background: transparent !important;
      color: ${C.muted} !important; font: 600 11.5px/1 var(--font, inherit) !important; box-shadow: none !important; cursor: pointer; justify-self: start; }
    #ptp-upcoming .ptp-up-arrow { white-space: nowrap; }
    #ptp-upcoming .ptp-up-arrow:hover { border-color: ${C.accent} !important; color: ${C.accent} !important; }
    #ptp-upcoming .ptp-up-label { text-align: center; line-height: 1.35; }
    #ptp-upcoming .ptp-up-label strong { display: block; color: ${C.text}; font-weight: 600; }
    #ptp-upcoming .ptp-up-label a { color: ${C.faint}; font-size: 11px; }
    #ptp-upcoming .ptp-up-loading { padding: 28px; text-align: center; }
    #ptp-upcoming .ptp-up-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 16px 12px; padding: 14px; }
    #ptp-upcoming .ptp-up-item { min-width: 0; font-size: 12px; line-height: 1.35; }
    #ptp-upcoming .ptp-up-poster { display: block; aspect-ratio: 2 / 3; overflow: hidden; margin-bottom: 6px; border: 1px solid ${C.border}; border-radius: var(--radius, 6px); background: #161616; }
    #ptp-upcoming .ptp-up-poster img { display: block; width: 100%; height: 100%; object-fit: cover; filter: var(--poster-filter, grayscale(.55)); transition: filter .35s ease; }
    #ptp-upcoming .ptp-up-poster:hover img { filter: none; }
    #ptp-upcoming .ptp-up-title { display: block; color: ${C.text}; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #ptp-upcoming .ptp-up-meta { display: block; color: ${C.faint}; }
    #ptp-upcoming .ptp-up-status { display: block; font-size: 11px; color: ${C.faint}; }
    #ptp-upcoming .ptp-up-status a { font-weight: 600; text-decoration: none !important; }
    #ptp-upcoming .ptp-up-status a.is-on { color: #4cc38a !important; }
    #ptp-upcoming .ptp-up-status a.is-off { color: var(--red, #c9776f) !important; }
    #ptp-upcoming .ptp-up-status a::before { content: "● "; font-size: 8px; vertical-align: 1px; }
    #ptp-upcoming .ptp-up-list { padding: 4px 14px; }
    #ptp-upcoming .ptp-up-row { display: grid; grid-template-columns: 84px minmax(0, 1fr) 210px; gap: 16px; padding: 12px 0; border-bottom: 1px solid ${C.border}; }
    #ptp-upcoming .ptp-up-row:last-child { border-bottom: 0; }
    #ptp-upcoming .ptp-up-row .ptp-up-poster { margin: 0; }
    #ptp-upcoming .ptp-up-head { font-size: 14px; color: ${C.muted}; }
    #ptp-upcoming .ptp-up-head strong { color: ${C.text}; font-weight: 600; }
    #ptp-upcoming .ptp-up-row .ptp-up-meta { margin-top: 3px; font-size: 12px; }
    #ptp-upcoming .ptp-up-meta a { color: ${C.muted}; }
    #ptp-upcoming .ptp-up-plot { margin: 8px 0 0; color: ${C.muted}; font-size: 12.5px; line-height: 1.55; max-width: 100ch;
      display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    #ptp-upcoming .ptp-up-rating { font-weight: 600; }
    #ptp-upcoming .ptp-up-rating.is-good { color: #4cc38a; } #ptp-upcoming .ptp-up-rating.is-ok { color: #e8b545; } #ptp-upcoming .ptp-up-rating.is-low { color: #ef5f5f; }
    #ptp-upcoming .ptp-up-side .ptp-up-status { font-size: 12px; margin-bottom: 10px; }
    #ptp-upcoming .ptp-up-links { display: flex; flex-wrap: wrap; gap: 5px; }

    /* Remux and Disc highlighting */
    tr.ptp-hl--remux { --ptp-hl: ${C.accent}; }
    tr.ptp-hl--disc { --ptp-hl: ${C.silver}; }
    tr.ptp-hl > td { background: color-mix(in srgb, var(--ptp-hl) 7%, transparent) !important; }
    tr.ptp-hl > td:first-child { box-shadow: inset 2px 0 0 var(--ptp-hl); }
    tr.ptp-hl, tr.ptp-hl a.torrent-info-link { font-weight: 600; }
    tr.ptp-dim { opacity: .4; transition: opacity .15s ease; }
    tr.ptp-dim:hover, tr.ptp-largest.ptp-dim { opacity: 1; }
    /* Remux, Copy and Largest sit in the row like the release tags: the same height, size and corners */
    .ptp-hl-tools { display: inline-flex; align-items: center; gap: 4px; margin: 0 4px 0 0; vertical-align: middle; }
    .ptp-hlb { display: inline-flex; align-items: center; box-sizing: border-box; height: 22px; padding: 0 7px; border: 1px solid transparent; border-radius: 4px; white-space: nowrap; font-size: .94em; font-weight: 600; line-height: 1; vertical-align: middle; }
    .ptp-hlb--copy { border-color: ${C.strong}; color: ${C.muted} !important; cursor: pointer; transition: color .24s, border-color .24s; }
    .ptp-hlb--copy:hover { border-color: ${C.accent}; color: ${C.accent} !important; }
    .ptp-hlb--copy.is-done { border-color: ${C.sage}; color: ${C.sage} !important; }
    .ptp-hlb--largest { margin: 0 4px 0 0; border: 1px dashed ${C.accent}; color: ${C.accent}; }
    tr.ptp-largest > td.ptp-size { color: ${C.accent} !important; font-weight: 700; }

    /* Folding sections and Reveal All / Close All */
    tr[data-ptp-section] { cursor: pointer; user-select: none; }
    tr[data-ptp-section] > td::before { content: ""; display: inline-block; margin: 0 8px 1px 0; vertical-align: middle;
      border-left: 5px solid ${C.muted}; border-top: 4px solid transparent; border-bottom: 4px solid transparent; transform: rotate(90deg); transition: transform .15s ease; }
    tr[data-ptp-section][data-folded] > td::before { transform: none; }
    tr[data-ptp-section]:hover > td::before { border-left-color: ${C.accent}; }
    tr[data-ptp-section] .ptp-section__count { margin-left: 10px; color: ${C.faint}; font-size: 12px; font-weight: 500; }
    tr[data-ptp-section]:not([data-folded]) .ptp-section__count { display: none; }
    tr.ptp-folded { display: none !important; }
    #ptp-rca-bar { display: inline-flex; gap: 6px; margin-left: 12px; vertical-align: middle; }
    #ptp-rca-bar button { height: 26px; margin: 0; padding: 0 12px; border: 1px solid ${C.strong} !important; border-radius: var(--radius, 6px) !important;
      background: transparent !important; color: ${C.text} !important; font: 600 12px/1 var(--font, inherit) !important; letter-spacing: .04em;
      box-shadow: none !important; animation: none !important; cursor: pointer; }
    #ptp-rca-bar button:hover { border-color: ${C.accent} !important; color: ${C.accent} !important; }

    /* Subtitles column in MediaInfo / BDInfo: one entry per language, extra tracks as small labels */
    .ptp-subs-td { min-width: 260px; }
    .ptp-subs__cap { display: flex; align-items: baseline; gap: 8px; }
    .ptp-subs__cap em { font-style: normal; font-weight: 500; letter-spacing: .02em; text-transform: none; color: ${C.faint}; font-size: 11.5px; }
    .ptp-subs-flow { display: flex; flex-wrap: wrap; column-gap: 16px; row-gap: 2px; }
    .ptp-sub { display: inline-flex; align-items: center; gap: 5px; line-height: 22px; white-space: nowrap; }
    .ptp-sub > b { font-weight: 500; color: ${C.text}; }
    .ptp-sub .ptp-sub-flag { display: inline-flex; align-items: center; height: 16px; padding: 1px 4px 0; border-radius: 4px; box-shadow: inset 0 0 0 1px ${C.strong};
      color: ${C.muted}; font: 600 9.5px/1 var(--font, inherit); letter-spacing: .04em; }

    /* Torrent descriptions: the name, the facts, the folded specs, then tidy text and a screenshot grid */
    .movie-page__torrent__panel.ptp-desc-panel { padding: 0 !important; overflow: hidden; }
    .ptp-desc { font-size: 14px; line-height: 1.7; color: color-mix(in srgb, ${C.text} 86%, #000); }
    .ptp-desc > :not(.ptp-rel, .ptp-facts, .ptp-specs-t, .ptp-specs) { margin-left: 16px; margin-right: 16px; }
    .ptp-desc > :not(.ptp-rel, .ptp-facts, .ptp-specs-t, .ptp-specs) + :not(.ptp-specs) { margin-top: 16px; }
    .ptp-desc > .ptp-specs-t + :not(.ptp-specs), .ptp-desc > .ptp-specs + * { margin-top: 18px; }
    .ptp-desc > :last-child { margin-bottom: 18px; }
    .ptp-desc > .ptp-desc-mark { display: none !important; }
    .ptp-desc > .ptp-desc-mark + * { margin-top: 0 !important; }
    .ptp-desc > .ptp-desc-mark + :not(.ptp-rel) { margin-top: 16px !important; }
    .ptp-desc > :is(span, font, strong, b, em, i):not(.ptp-desc-mark) { display: block; }   /* A whole description inside [size] or [color] keeps its spacing */
    .ptp-desc strong, .ptp-desc b { color: ${C.text}; }
    .ptp-desc a:not(.ptp-link, .ptp-lb__b, .ptp-dbtn) { color: ${C.accent}; }
    .ptp-rel__sp { flex: 1; }
    .ptp-rel { display: flex; align-items: center; gap: 10px; padding: 11px 16px; border-bottom: 1px solid ${C.border}; }
    .ptp-rel__i { display: flex; color: ${C.faint}; }
    .ptp-rel__n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: ${C.text};
      font: 500 13.5px/1.2 ui-monospace, "JetBrains Mono", "Cascadia Mono", Consolas, monospace; letter-spacing: -.01em; }
    .ptp-dbtn { display: inline-flex; align-items: center; gap: 6px; height: 26px; margin: 0; padding: 1px 10px 0; border: 0 !important; border-radius: var(--radius, 6px) !important;
      background: var(--raised, #131313) !important; box-shadow: inset 0 0 0 1px ${C.strong} !important; color: ${C.muted} !important;
      font: 500 12.5px/1 var(--font, inherit) !important; letter-spacing: normal !important; text-transform: none !important; white-space: nowrap; cursor: pointer; transition: color .2s, box-shadow .2s; animation: none !important; }
    .ptp-dbtn:hover { color: ${C.accent} !important; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent, #c8a96a) 55%, transparent) !important; }
    .ptp-dbtn svg { flex: none; transition: transform .2s; }
    .ptp-dbtn--spoil svg { transform: rotate(-90deg); }
    .ptp-dbtn--spoil.is-open svg { transform: none; }
    .ptp-facts { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 16px; border-bottom: 1px solid ${C.border}; }
    .ptp-fact { display: inline-flex; align-items: center; height: 26px; padding: 1px 10px 0; border-radius: var(--radius, 6px); background: var(--raised, #131313);
      box-shadow: inset 0 0 0 1px ${C.strong}; color: ${C.text}; font-size: 13px; line-height: 1; white-space: nowrap; }
    .ptp-fact--b { font-weight: 600; }
    .ptp-fact--a { color: ${C.accent}; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent, #c8a96a) 35%, transparent); }
    .ptp-specs-t { display: flex; align-items: center; gap: 8px; width: 100%; margin: 0; padding: 10px 16px; border: 0 !important; border-bottom: 1px solid ${C.border} !important;
      border-radius: 0 !important; background: none !important; box-shadow: none !important; color: ${C.muted} !important; font: 500 13px/1.3 var(--font, inherit) !important;
      justify-content: flex-start; text-align: left; letter-spacing: normal !important; text-transform: none !important; cursor: pointer; animation: none !important; }
    .ptp-specs-t:hover { color: ${C.text} !important; }
    .ptp-specs-t:active, .ptp-lb__nav:active { scale: none !important; }
    .ptp-specs-t svg { transform: rotate(-90deg); transition: transform .2s; }
    .ptp-specs-t.is-open svg { transform: none; }
    .ptp-specs { display: none; padding: 4px 16px 14px; border-bottom: 1px solid ${C.border}; }
    .ptp-specs.is-open { display: block; animation: ptp-specs-in .25s ease both; }
    @keyframes ptp-specs-in { from { opacity: 0; transform: translateY(-3px); } }
    .ptp-specs > a[onclick*="MediaInfoToggleShow"] { display: none; }
    .ptp-specs > table.mediainfo { margin: 0 !important; border: 0 !important; background: none !important; }
    .ptp-specs > table.mediainfo > tbody > tr > td { padding: 10px 16px 4px !important; border: 0 !important; vertical-align: top; }
    .ptp-specs > table.mediainfo > tbody > tr > td:first-child { padding-left: 0 !important; }
    .ptp-specs > table.mediainfo > tbody > tr > td + td { border-left: 1px solid ${C.border} !important; }
    .ptp-specs > table.mediainfo > tbody > tr > td.ptp-subs-td { width: 36%; }   /* Leaves the audio lines room to stay on one line */
    .ptp-specs .mediainfo__section__caption { padding: 0 0 8px; color: ${C.muted}; font: 600 11px/1 var(--font, inherit); letter-spacing: .12em; text-transform: uppercase; text-align: left; }
    .ptp-specs .mediainfo__section td { padding: 2px 14px 2px 0 !important; }
    .ptp-specs .mediainfo__section td:first-child { color: ${C.muted}; }
    .ptp-specs > blockquote.ptp-mi-full { margin: 10px 0 0 !important; max-height: 60vh; overflow: auto; font-size: 12.5px; }
    /* Full Specs looks */
    .ptp-specs[data-look] { padding: 0; }
    .ptp-specs[data-look] > table.mediainfo { display: none !important; }
    .ptp-specs:has(> blockquote.ptp-mi-full:not(.hidden)) > .ptp-mi { display: none; }
    .ptp-specs[data-look] > blockquote.ptp-mi-full { margin: 12px 16px 14px !important; }
    .ptp-mi__h { display: flex; align-items: baseline; gap: 8px; margin: 0; color: ${C.muted}; font: 600 11px/1 var(--font, inherit); letter-spacing: .12em; text-transform: uppercase; }
    .ptp-mi__h em { font-style: normal; font-weight: 500; letter-spacing: .02em; text-transform: none; color: ${C.faint}; font-size: 11.5px; }
    .ptp-mi b { font-weight: 500; color: ${C.text}; }
    .ptp-mi__au { display: grid; grid-template-columns: 28px minmax(0, 1fr); padding: 2px 0; font-size: 13.5px; }
    .ptp-mi__n { color: ${C.faint}; font-variant-numeric: tabular-nums; line-height: 22px; }
    .ptp-mi__al { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; line-height: 22px; }
    .ptp-mi__al > b { font-weight: 600; }
    .ptp-mi__al > i { display: inline-flex; align-items: center; height: 18px; padding: 1px 6px 0; border-radius: 4px; box-shadow: inset 0 0 0 1px ${C.strong};
      color: #cfcdc6; font: 600 11px/1 var(--font, inherit); font-style: normal; letter-spacing: .02em; }
    .ptp-mi__at { color: ${C.muted}; font-size: 12.5px; line-height: 1.4; margin-top: 1px; }
    .ptp-mi .ptp-subs-flow { font-size: 13.5px; }
    .ptp-mi--rows { padding: 2px 16px 6px; }
    .ptp-mi__row { display: grid; grid-template-columns: 140px 1fr; gap: 16px; padding: 12px 0; border-bottom: 1px solid #1c1c1c; }
    .ptp-mi__row:last-child { border-bottom: 0; }
    .ptp-mi__row > .ptp-mi__h { padding-top: 5px; }
    .ptp-mi__pairs { display: flex; flex-wrap: wrap; gap: 8px 30px; }
    .ptp-mi__pair { display: flex; flex-direction: column; gap: 2px; }
    .ptp-mi__pair > span { color: ${C.faint}; font-size: 11.5px; letter-spacing: .02em; }
    .ptp-mi__pair > b { font-size: 14px; white-space: nowrap; }
    .ptp-mi--tiles { display: grid; grid-template-columns: minmax(0, .75fr) minmax(0, 1.1fr) minmax(0, 1.35fr) minmax(0, 2fr); gap: 12px; padding: 14px 16px 16px; }
    .ptp-mi__tile { padding: 12px 14px; border: 1px solid #1e1e1e; border-radius: 8px; background: #090909; min-width: 0; }
    .ptp-mi__tile > .ptp-mi__h { margin-bottom: 10px; }
    .ptp-mi__kv { display: grid; grid-template-columns: 110px 1fr; gap: 10px; padding: 3px 0; font-size: 13.5px; }
    .ptp-mi__kv > span { color: ${C.muted}; }
    .ptp-mi__kv > b { white-space: nowrap; }
    .ptp-mi__stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); border-bottom: 1px solid ${C.border}; }
    .ptp-mi__st { padding: 14px 16px; border-right: 1px solid #1c1c1c; min-width: 0; }
    .ptp-mi__st:last-child { border-right: 0; }
    .ptp-mi__st > span { display: block; margin-bottom: 8px; color: ${C.faint}; font: 600 10.5px/1 var(--font, inherit); letter-spacing: .12em; text-transform: uppercase; }
    .ptp-mi__st > b { font-size: 17px; font-weight: 600 !important; letter-spacing: -.01em; white-space: nowrap; }
    .ptp-mi__st small { margin-left: 4px; color: ${C.muted}; font-size: 12px; font-weight: 500; }
    .ptp-mi__lists { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); }
    .ptp-mi__lists > div { padding: 14px 16px 16px; }
    .ptp-mi__lists > div + div { border-left: 1px solid ${C.border}; }
    .ptp-mi__lists .ptp-mi__h { margin-bottom: 10px; }
    .ptp-kvt { display: grid; grid-template-columns: auto auto 1fr; column-gap: 14px; row-gap: 2px; width: max-content; max-width: calc(100% - 32px); }
    .ptp-kvt__k { color: ${C.text}; font-weight: 600; font-size: 13px; white-space: nowrap; }
    .ptp-kvt__v { color: ${C.text}; }
    .ptp-kvt__n { color: ${C.muted}; font-size: 12.5px; }
    .ptp-links { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .ptp-links__t { margin-right: 4px; color: ${C.muted}; font: 600 11px/1 var(--font, inherit); letter-spacing: .12em; text-transform: uppercase; }
    .ptp-desc a.ptp-link { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 1px 10px 0; border-radius: var(--radius, 6px);
      background: color-mix(in srgb, var(--accent, #c8a96a) 6%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent, #c8a96a) 30%, transparent);
      color: ${C.accent} !important; font-size: 13.5px; line-height: 1; text-decoration: none !important; transition: background-color .2s; }
    .ptp-desc a.ptp-link:hover { background: color-mix(in srgb, var(--accent, #c8a96a) 14%, transparent); }
    .ptp-dtext { max-width: 100ch; }
    .ptp-dtext > .ptp-dbtn { margin: 2px 0; }
    .ptp-dtext > blockquote.spoiler { margin: 10px 0 0; }
    .ptp-shots-w { text-align: left; }
    .ptp-shots__t { margin: 0 0 12px; color: ${C.muted}; font: 600 11px/1 var(--font, inherit); letter-spacing: .12em; text-transform: uppercase; }
    .ptp-shots__t em { margin-left: 8px; font-style: normal; letter-spacing: .02em; color: ${C.faint}; }
    .ptp-shots { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 10px; align-items: start; }
    .ptp-shots img.bbcode__image, .ptp-shots > a > img.bbcode__image { display: block; width: 100% !important; max-width: 100% !important; height: auto !important; margin: 0 auto !important;
      border-radius: 0 !important; filter: none !important; object-fit: fill; outline: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 65%, transparent); outline-offset: 0;
      cursor: zoom-in; transition: outline-color .2s; }
    .ptp-shots img.bbcode__image.is-ld { width: auto !important; max-height: min(640px, 70vh) !important; }
    .ptp-shots img.bbcode__image:hover { outline-color: ${C.accent}; }
    .ptp-desc img.bbcode__image { cursor: zoom-in; }

    /* Subtitles bar above the description */
    .ptp-subbar-panel { padding: 0 !important; }
    .ptp-subbar { display: flex; align-items: center; gap: 14px; padding: 11px 16px; }
    .ptp-subbar__t { color: ${C.text}; font: 600 11px/1 var(--font, inherit); letter-spacing: .12em; text-transform: uppercase; white-space: nowrap; }
    .ptp-subbar__f { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
    .ptp-subbar__f > img { width: 21px; height: 14px; margin: 0 !important; border-radius: 2px; object-fit: cover; box-shadow: 0 0 0 1px rgba(255, 255, 255, .12); }
    .ptp-subbar__none { color: ${C.faint}; font-size: 13px; }
    .ptp-subbar [id^="submanager"] { display: inline-flex; gap: 6px; flex: none; }

    /* Screenshot viewer */
    html.ptp-lb-open, html.ptp-lb-open body { overflow: hidden !important; }
    .ptp-lb { position: fixed; inset: 0; z-index: 100000; display: flex; flex-direction: column; background: rgba(3, 3, 3, .92); backdrop-filter: blur(6px);
      opacity: 0; visibility: hidden; transition: opacity .22s ease, visibility 0s linear .22s; outline: none; }
    .ptp-lb.is-on { opacity: 1; visibility: visible; transition: opacity .22s ease; }
    .ptp-lb__top { display: flex; align-items: center; gap: 10px; padding: 16px 20px; }
    .ptp-lb__c { color: ${C.text}; font: 600 12px/1 var(--font, inherit); letter-spacing: .1em; }
    .ptp-lb__c span { color: ${C.faint}; }
    .ptp-lb__m { margin-left: 8px; color: ${C.muted}; font-size: 13px; }
    .ptp-lb__b { display: inline-flex; align-items: center; justify-content: center; gap: 7px; height: 32px; margin: 0; padding: 1px 12px 0; border: 0 !important; border-radius: 7px !important;
      background: rgba(255, 255, 255, .06) !important; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .1) !important; color: #cfcdc6 !important; font: 500 13px/1 var(--font, inherit) !important;
      text-decoration: none !important; letter-spacing: normal !important; text-transform: none !important; cursor: pointer; animation: none !important; transition: color .2s, box-shadow .2s; }
    .ptp-lb__b:hover { color: ${C.accent} !important; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent, #c8a96a) 50%, transparent) !important; }
    .ptp-lb__b--sq { width: 32px; padding: 0; }
    .ptp-lb__stage { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 0 88px; container-type: size; }
    .ptp-lb__img { --d: 0; max-width: calc(100% - 8px); max-height: calc(100% - 8px); border-radius: 0; outline: 1px solid ${C.accent}; outline-offset: 0;
      opacity: 0; transform: translateX(calc(var(--d) * 32px)); transition: opacity .16s ease, transform .16s ease; }
    .ptp-lb__img.is-fit { width: min(calc(100cqw - 8px), calc((100cqh - 8px) * var(--ar))); height: auto; max-width: none; max-height: none; }
    .ptp-lb__img.is-in { opacity: 1; transform: none; transition: opacity .32s ease, transform .32s cubic-bezier(.2, .7, .2, 1); }
    .ptp-lb__nav { position: absolute; top: 50%; width: 48px; height: 48px; margin: -24px 0 0; padding: 0; display: flex; align-items: center; justify-content: center;
      border: 0 !important; border-radius: 12px !important; background: rgba(255, 255, 255, .07) !important; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .12) !important;
      color: ${C.text} !important; cursor: pointer; animation: none !important; transition: background-color .2s, box-shadow .2s, color .2s; }
    .ptp-lb__nav:hover { background: color-mix(in srgb, var(--accent, #c8a96a) 16%, transparent) !important; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent, #c8a96a) 50%, transparent) !important; color: ${C.accent} !important; }
    .ptp-lb__nav--l { left: 20px; } .ptp-lb__nav--r { right: 20px; }
    .ptp-lb.is-single :is(.ptp-lb__nav, .ptp-lb__strip, .ptp-lb__dots) { display: none; }
    .ptp-lb__strip { display: flex; justify-content: safe center; align-items: center; gap: 12px; padding: 18px 24px 16px; overflow-x: auto; }
    .ptp-lb__strip > button { flex: none; height: 64px; width: auto; aspect-ratio: var(--ar, 16 / 9); margin: 0; padding: 0; border: 0 !important; border-radius: 0 !important;
      background: #111 !important; box-shadow: none !important; outline: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 35%, transparent); outline-offset: 0;
      cursor: pointer; transition: outline-color .2s; animation: none !important; }
    .ptp-lb__strip > button:hover { outline-color: color-mix(in srgb, var(--accent, #c8a96a) 75%, transparent); }
    .ptp-lb__strip > button.is-on { outline: 2px solid ${C.accent}; outline-offset: 0; }
    .ptp-lb__strip img { display: block; width: 100%; height: 100%; object-fit: fill; filter: none !important; }
    .ptp-lb__dots { display: flex; justify-content: center; gap: 7px; padding: 20px; }
    .ptp-lb__dots > button { width: 7px; height: 7px; margin: 0; padding: 0; border: 0 !important; border-radius: 4px !important; background: #3a3a3a !important; cursor: pointer;
      box-shadow: none !important; animation: none !important; transition: width .25s ease, background-color .25s; }
    .ptp-lb__dots > button.is-on { width: 20px; background: ${C.accent} !important; }
    .ptp-lb__keys { display: flex; justify-content: center; gap: 16px; padding: 0 0 16px; color: ${C.faint}; font-size: 12px; }
    .ptp-lb__keys kbd { margin-right: 5px; padding: 3px 6px 2px; border-radius: 4px; box-shadow: inset 0 0 0 1px ${C.strong}; color: ${C.muted}; font: 600 11px/1 var(--font, inherit); }
    @media (max-width: 720px) {
      .ptp-lb__top { padding: 12px; } .ptp-lb__m { display: none; }
      .ptp-lb__stage { padding: 0 12px; }
      .ptp-lb__nav { width: 40px; height: 40px; margin-top: -20px; background: rgba(10, 10, 10, .72) !important; }
      .ptp-lb__nav--l { left: 16px; } .ptp-lb__nav--r { right: 16px; }
      .ptp-lb__strip { gap: 10px; padding: 14px 12px; } .ptp-lb__strip > button { height: 44px; }
      .ptp-lb__keys { display: none; }
    }
    @media (prefers-reduced-motion: reduce) { .ptp-lb, .ptp-lb__img, .ptp-specs.is-open { transition: none !important; animation: none !important; } }

    /* Ratings & Parents Guide: one row */
    #ptp-parents-guide .panel__body { display: flex !important; flex-wrap: wrap; align-items: center; gap: 8px 24px; padding: 8px 12px !important; }
    #ptp-parents-guide .ptp-rg-ratings { flex: 0 1 auto; min-width: 0; }
    #ptp-parents-guide .ptp-pg-content { flex: 1 1 440px; display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 6px; }
    #ptp-parents-guide .ptp-pg-content > .ptp-note { grid-column: 1 / -1; }
    #ptp-parents-guide .pg-cat { --sev: ${C.faint}; padding: 4px 8px 5px; border: 1px solid ${C.border}; border-radius: var(--radius, 6px); min-width: 0; }
    #ptp-parents-guide .pg-cat.has-notes { cursor: pointer; }
    #ptp-parents-guide .pg-cat.has-notes:hover, #ptp-parents-guide .pg-cat.is-open { border-color: var(--sev); }
    #ptp-parents-guide .pg-cat-head { display: flex; align-items: baseline; gap: 5px; white-space: nowrap; }
    #ptp-parents-guide .pg-cat-label { font-weight: 600; font-size: 12px; color: ${C.text}; overflow: hidden; text-overflow: ellipsis; }
    #ptp-parents-guide .pg-count { color: ${C.faint}; font-size: 10px; }
    #ptp-parents-guide .pg-cat-foot { display: flex; align-items: center; gap: 6px; margin-top: 2px; }
    #ptp-parents-guide .pg-sev { color: var(--sev); font-weight: 600; font-size: 10px; letter-spacing: .06em; text-transform: uppercase; }
    #ptp-parents-guide .pg-bar { flex: 1; height: 2px; background: ${C.border}; }
    #ptp-parents-guide .pg-bar > i { display: block; height: 100%; background: var(--sev); }
    #ptp-parents-guide .pg-items { flex: 1 0 100%; margin: 0; padding: 2px 0 0 10px; list-style: none; border-left: 2px solid var(--sev, #333); }
    #ptp-parents-guide .pg-items[hidden] { display: none; }
    #ptp-parents-guide .pg-items li { padding: 4px 0; color: ${C.muted}; font-size: 12.5px; line-height: 1.5; }
    #ptp-parents-guide .pg-items li + li { border-top: 1px solid ${C.border}; }
    #ptp-parents-guide .pg-items li.is-spoiler { filter: blur(4px); cursor: pointer; transition: filter .15s ease; }
    #ptp-parents-guide .pg-items li.is-spoiler.is-revealed { filter: none; }

    /* Cast */
    :where(#ptp-cast) > .panel__body { display: grid !important; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 16px 12px; padding: 14px !important; }
    #ptp-cast .ptp-person { min-width: 0; font-size: 12.5px; line-height: 1.35; }
    #ptp-cast .ptp-person.is-extra { display: none; }
    #ptp-cast.is-expanded .ptp-person.is-extra { display: block; }
    #ptp-cast .ptp-cast-more { display: block; width: calc(100% - 28px); margin: 0 14px 14px; padding: 8px 12px; text-align: left; cursor: pointer;
      border: 1px dashed ${C.strong} !important; border-radius: var(--radius, 6px) !important; background: transparent !important; box-shadow: none !important;
      color: ${C.muted} !important; font: 600 11px/1.2 var(--font, inherit) !important; letter-spacing: .1em; text-transform: uppercase; }
    #ptp-cast .ptp-cast-more:hover { border-color: ${C.accent} !important; color: ${C.accent} !important; }
    #ptp-cast .ptp-cast-more::after { content: " ▾"; }
    #ptp-cast.is-expanded .ptp-cast-more::after { content: " ▴"; }
    #ptp-cast .ptp-person__photo { display: block; margin-bottom: 7px; aspect-ratio: 3 / 4; overflow: hidden; border-radius: var(--radius, 6px); background: #161616; border: 1px solid ${C.border}; }
    #ptp-cast .ptp-person__photo img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 22%;
      filter: var(--poster-filter, grayscale(.55) contrast(1.04)); transition: filter .35s ease; }
    #ptp-cast .ptp-person:hover img { filter: none; }
    #ptp-cast .ptp-person__name { display: block; width: fit-content; max-width: 100%; color: ${C.text}; font-weight: 600; overflow-wrap: anywhere; text-wrap: balance; }   /* A long name takes a second line instead of being cut */
    #ptp-cast .ptp-person__photo { user-select: none; -webkit-user-select: none; }
    #ptp-cast .ptp-person__role { width: fit-content; max-width: 100%; color: ${C.faint}; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

    /* More Like This */
    :where(#ptp-more-like-this) > .panel__body { display: grid !important; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 14px 10px; padding: 14px !important; }
    #ptp-more-like-this a { display: block; min-width: 0; color: ${C.text}; text-decoration: none; font-size: 12px; line-height: 1.35; }
    #ptp-more-like-this .ptp-poster { aspect-ratio: 2 / 3; overflow: hidden; margin-bottom: 6px; border: 1px solid ${C.border}; border-radius: var(--radius, 6px); background: #161616; }
    #ptp-more-like-this .ptp-poster img { width: 100%; height: 100%; object-fit: cover; filter: var(--poster-filter, grayscale(.55)); transition: filter .35s ease; }
    #ptp-more-like-this a:hover img { filter: none; }
    #ptp-more-like-this a:hover .ptp-mlt__title { color: ${C.accent}; }
    #ptp-more-like-this .ptp-mlt__title { display: block; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #ptp-more-like-this .ptp-mlt__meta { color: ${C.faint}; }

    /* Soundtrack, Alternate Versions, Awards, Keywords */
    :where(#ptp-soundtrack) > .panel__body { display: grid !important; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 0 24px; padding: 6px 14px 10px !important; }
    #ptp-soundtrack .ptp-song { padding: 7px 0; border-bottom: 1px solid ${C.border}; font-size: 12.5px; line-height: 1.45; }
    #ptp-soundtrack .ptp-song__title { color: ${C.text}; font-weight: 600; }
    #ptp-soundtrack .ptp-song__title a { color: inherit; }
    #ptp-soundtrack .ptp-song__credits { color: ${C.faint}; }
    #ptp-soundtrack .ptp-song__credits a { color: ${C.muted}; }
    #ptp-alt-versions ul { margin: 0; padding: 0; list-style: none; }
    #ptp-alt-versions li { padding: 7px 0; border-bottom: 1px solid ${C.border}; color: ${C.muted}; font-size: 13px; line-height: 1.55; max-width: 110ch; }
    #ptp-alt-versions li:last-child { border-bottom: 0; }
    #ptp-awards .ptp-award-sum { display: flex; gap: 14px; margin-bottom: 6px; }
    #ptp-awards .ptp-award-sum b { display: block; font-size: 18px; font-weight: 600; color: ${C.text}; line-height: 1.1; }
    #ptp-awards .ptp-award-sum span { color: ${C.faint}; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; }
    #ptp-awards .ptp-award-sum .is-oscar b { color: ${C.accent}; }
    #ptp-awards ul { margin: 6px 0 0; padding: 0; list-style: none; }
    #ptp-awards li { padding: 4px 0; border-top: 1px solid ${C.border}; font-size: 12px; line-height: 1.4; color: ${C.muted}; }
    #ptp-awards li b { color: ${C.text}; font-weight: 600; }
    #ptp-awards li.is-extra, #ptp-keywords a.is-extra { display: none; }
    #ptp-awards.is-expanded li.is-extra, #ptp-keywords.is-expanded a.is-extra { display: revert; }
    :where(#ptp-keywords) > .panel__body { display: flex !important; flex-wrap: wrap; gap: 5px; }
    #ptp-keywords .panel__body a { padding: 2px 7px; border: 1px solid ${C.border}; border-radius: var(--radius, 6px); color: ${C.muted}; font-size: 11.5px; text-decoration: none; }
    #ptp-keywords .panel__body a:hover { border-color: ${C.accent}; color: ${C.accent}; }

    /* Smaller screens */
    @media (max-width: 900px) {
      #ptp-upcoming .ptp-up-row { grid-template-columns: 72px minmax(0, 1fr); gap: 12px; }
      #ptp-upcoming .ptp-up-side { grid-column: 2; }
      #ptp-parents-guide .ptp-pg-content { flex-basis: 100%; }
    }
    @media (max-width: 700px) {
      #ptp-top { right: 14px; bottom: 14px; }
      #ptp-upcoming .ptp-up-nav { grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px; padding: 8px 10px; }
      #ptp-upcoming .ptp-up-arrow { padding: 0 8px; font-size: 10.5px !important; }
      #ptp-upcoming .ptp-up-label strong { font-size: 12px; }
      #ptp-upcoming .ptp-up-grid { grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 12px 8px; padding: 10px; }
      #ptp-upcoming .ptp-up-list { padding: 2px 10px; }
      #ptp-upcoming .ptp-up-row { grid-template-columns: 56px minmax(0, 1fr); }
      #ptp-upcoming .ptp-up-plot { -webkit-line-clamp: 2; }
      :where(#ptp-cast, #ptp-more-like-this) > .panel__body { grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 12px 8px; padding: 10px !important; }
      #ptp-cast .ptp-cast-more { width: calc(100% - 20px); margin: 0 10px 10px; }
      :where(#ptp-soundtrack) > .panel__body { grid-template-columns: minmax(0, 1fr); }
      #ptp-parents-guide .panel__body { gap: 8px 12px; }
      #ptp-parents-guide .ptp-pg-content { grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); }
      #ptp-rca-bar { display: flex; margin: 6px 0 0; }
      #ptp-rca-bar button { height: 24px; padding: 0 9px; font-size: 11px !important; white-space: nowrap; }
      #torrent-table :is(th, td).ptp-time { display: none; }   /* Frees room so the torrent table fits a phone without scrolling */
      .ptp-hl-tools { margin-left: 6px; }
      #ptp-noir-footer { padding: 12px 12px 16px; }
      .ptp-panel-right { float: none; display: flex; flex-wrap: wrap; margin-top: 6px; }
    }
  `;
  document.head.appendChild(style);

  /* ==========================================================================
     1. Titles: "[2017]" becomes "(2017)"
     ========================================================================== */
  $$('.page__title, .huge-movie-list__movie__title-row').forEach((t) => {
    const walker = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (/\[\d{4}\]/.test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace(/\[(\d{4})\]/, '($1)'); break; }
    }
  });

  /* ==========================================================================
     2. Tags in torrent names  (from PTP Improved Tags by jmxd)
     ========================================================================== */
  const TAG_GROUPS = {
    // kind: [order, tags]
    tracker:    [-1, []],
    // Resolution · Source · Format (Remux, the encoder or the disc) · Standard · Audio · Group · Container
    resolution: [1, ['NTSC', 'PAL', '480p', '576p', '720p', '1080i', '1080p', '2160p']],
    source:     [2, ['Blu-ray', 'DVD', 'WEB', 'HD-DVD', 'HDTV', 'TV', 'VHS']],
    remux:      [3, ['Remux']],
    codec:      [4, ['XviD', 'Xvid', 'DivX', 'H.264', 'x264', 'H.265', 'x265', 'VP9', 'DVD5', 'DVD9', 'BD25', 'BD50', 'BD66', 'BD100']],
    dv:         [5, ['Dolby Vision', 'Dolby Vision HDR10', 'Dolby Vision HDR10+']],
    hdr:        [6, ['10-bit', 'HDR10', 'HDR10+']],
    audio:      [7, ['Dolby Atmos', 'DTS:X', 'Dual Audio', 'English Dub']],
    group:      [8, []],
    container:  [9, ['AVI', 'MPG', 'MKV', 'MP4', 'VOB IFO', 'ISO', 'm2ts']],
    commentary: [10, ['With Commentary']],
    other:      [10, []],
    scene:      [12, ['Scene', 'Personal', 'Personal Rip']],
    freeleech:  [15, []],
    trumpable:  [16, ['Trumpable']],
    reported:   [17, ['Reported']],
    status:     [18, ['Seeding', 'Snatched', 'Downloaded', 'Uploaded', 'Leeching']],
  };
  const TAG_KIND = {};
  for (const [kind, [, list]] of Object.entries(TAG_GROUPS)) for (const t of list) TAG_KIND[t] = kind;
  const kindOf = (tag, el) => {
    if (el?.classList.contains('torrent-info__download-modifier')) return 'freeleech';
    if (TAG_KIND[tag]) return TAG_KIND[tag];
    if (/^\d+\s*x\s*\d+$/i.test(tag)) return 'resolution';
    if (/^\[[\w+.-]+\]$/.test(tag)) return 'tracker';
    return 'other';
  };

  const STREAMING = [
    [/\b(amzn|amazon(hd)?)\b/i, 'Amazon'], [/\b(atvp|atv|aptv)\b/i, 'Apple TV+'],
    [/\b(it|itunes)\b(?=[ ._-]web[ ._-]?(dl|rip)\b)/i, 'iTunes'], [/\bcrit\b/i, 'Criterion'],
    [/\b(dsnp|dsny|disney)\b/i, 'Disney+'], [/\b(hmax|hbom|hbo[ ._-]?max)\b/i, 'HBO Max'],
    [/\bhbo\b(?![ ._-]max)(?=[ ._-]web[ ._-]?(dl|rip)\b)/i, 'HBO'], [/\bhulu\b/i, 'Hulu'],
    [/\b(?<!hbo[ ._-])max\b(?=[ ._-]web[ ._-]?(dl|rip)\b)/i, 'Max'],
    [/(?<!dts[ .-]?hd[ .-]?)\bma\b(?=.*\bweb[ ._-]?(dl|rip)\b)/i, 'Movies Anywhere'],
    [/\b(nf|netflix(u?hd)?)\b/i, 'Netflix'], [/\b(pcok|peacock)\b/i, 'Peacock'], [/\b(pmtp|paramount plus)\b/i, 'Paramount+'],
    [/\b(ip|iplayer)\b(?=.*\bweb)/i, 'BBC iPlayer'], [/\bcc\b[ ._-]web/i, 'Comedy Central'], [/\bmubi\b/i, 'Mubi'],
  ];

  const GROUP_BLACKLIST = new Set(('tbb avc hevc dvdiso dvd-r dvdr movie 4k 2160 1080 720 576 480 bluray bdmv bdiso proper aac ac3 flac vob ifo ' +
    'uncut dl us r j jp jpn ita dvdrip bd bdremux hd eng exclusive japanese nogrp nogroup r1 r2 r2j extras trailers rifftrax cd1 cd2 ' +
    'menace seeding commentary subs surround ray edition atmos h264 x264 x265 h265 remux web webdl webrip mkv mp4').split(' '));
  $$('h2.page__title, a.basic-movie-list__movie__title').forEach((t) =>
    t.textContent.split(/\s+/).forEach((w) => GROUP_BLACKLIST.add(w.replace(/[^\w]/g, '').toLowerCase())));

  const STATUS_CLASSES = { seeding: 'Seeding', downloaded: 'Downloaded', snatched: 'Snatched', uploaded: 'Uploaded', leeching: 'Leeching' };

  function releaseGroupOf(row, link) {
    let g = row?.dataset.releasegroup?.trim();
    if (!g) {
      const name = row?.dataset.releasename || link.getAttribute('title') || '';
      g = name.match(/(?:-|\s)([A-Za-z0-9]+)(?=[\s)]*(?:\[[^\]]+\])?(?:\s*\[(?:REPACK|PROPER)\])?(?:\.[A-Za-z0-9]+)?$)/)?.[1];
    }
    return g && !/^\d+$/.test(g) && !GROUP_BLACKLIST.has(g.toLowerCase()) && !TAG_KIND[g] ? g : null;
  }

  function improveTags() {
    const T = CONFIG.tags;
    for (const link of $$('a.torrent-info-link:not([data-ptp-tags])')) {
      link.dataset.ptpTags = '1';
      const row = link.closest('tr.group_torrent_header, tr.basic-movie-list__torrent-row');
      if (row?.matches('#torrent-table tr.group_torrent_header') && !/^group_torrent_header_\d+$/.test(row.id) && !row.dataset.ptpNative) continue;   // Not PTP's row: leave another script's text as it wrote it
      const parts = []; // { tag, el }

      // Split the link into its parts: plain text "A / B" and the site's own spans
      for (const node of [...link.childNodes]) {
        if (node.nodeType === Node.TEXT_NODE) {
          node.textContent.split('/').map((s) => s.trim()).filter(Boolean).forEach((t) => parts.push({ tag: t }));
        } else if (node.nodeType === Node.ELEMENT_NODE && node.textContent.trim()) {
          parts.push({ tag: node.textContent.trim().replace(/ \((.*?) left\)$/i, ''), el: node });
        }
      }
      let tags = parts.map((p) => p.tag);

      if (T.combineDolbyVisionHDR && tags.includes('Dolby Vision')) {
        const hdr = tags.find((t) => t === 'HDR10' || t === 'HDR10+');
        if (hdr) {
          parts.splice(tags.indexOf(hdr), 1);
          parts.find((p) => p.tag === 'Dolby Vision').tag = 'Dolby Vision ' + hdr;
          tags = parts.map((p) => p.tag);
        }
      }
      if (T.hideX265WithHDR && tags.some((t) => /^(Dolby Vision|HDR10|10-bit)/.test(t))) {
        for (let i = parts.length - 1; i >= 0; i--) if (/^(x265|H\.265)$/.test(parts[i].tag)) parts.splice(i, 1);
      }
      // A Remux is the disc's own video, so the codec beside it says nothing new
      if (T.hideCodecWithRemux !== false && tags.includes('Remux')) {
        for (let i = parts.length - 1; i >= 0; i--) if (/^(x264|x265|H\.264|H\.265|XviD|Xvid|DivX|VP9)$/.test(parts[i].tag)) parts.splice(i, 1);
      }

      const group = T.addReleaseGroup ? releaseGroupOf(row, link) : null;
      if (group && !parts.some((p) => p.tag.toLowerCase() === group.toLowerCase())) parts.push({ tag: group, kind: 'group' });

      if (T.addStatus) {
        for (const cls of [...link.classList]) {
          const m = cls.match(/^torrent-info-link--user-(\w+)$/);
          if (m && STATUS_CLASSES[m[1]]) { parts.push({ tag: STATUS_CLASSES[m[1]] }); link.classList.remove(cls); }
        }
      }

      const source = T.addWebSource && tags.includes('WEB')
        ? STREAMING.find(([re]) => re.test(row?.dataset.releasename || '') || re.test(link.getAttribute('title') || ''))?.[1]
        : null;

      // Build the new tag spans, in the chosen order (the tracker label, when there is one, always leads)
      const RANK = Object.fromEntries(tagOrderList().map((k, i) => [k, i]));
      const out = parts
        .filter((p) => !T.remove.includes(p.tag))
        .map((p) => {
          const kind = p.kind || kindOf(p.tag, p.el);
          const el = p.el || h('span');
          el.removeAttribute('style');
          el.classList.add('ptp-tag');
          el.dataset.tag = p.tag;
          el.dataset.kind = kind;
          if (kind === 'freeleech') {
            const text = el.textContent.trim().toLowerCase();
            const left = text.match(/\((.*?) left\)/)?.[1];
            el.textContent = (text.startsWith('half') ? T.halfLeechText : T.freeleechText) + (left ? ` (${left})` : '');
          } else if (kind === 'tracker') {
            el.textContent = p.tag.replace(/[[\]]/g, '');
          } else {
            el.textContent = T.rename[p.tag] ?? p.tag;
          }
          if (p.tag === 'WEB' && source) el.append(' ', h('span.ptp-tag__src', { dataset: { service: source } }, `(${source})`));
          return { el, order: kind === 'tracker' ? -1 : RANK[kind] ?? RANK.other };
        })
        .sort((a, b) => a.order - b.order);

      link.replaceChildren();
      out.forEach(({ el }, i) => {
        if (i) link.append(h('span.ptp-tag-sep', {}, ' / '));
        link.append(el);
      });
    }
  }

  if (CONFIG.tags.enabled) {
    improveTags();
    // Browse pages load closed groups later and other scripts add rows: the page watcher below picks them up
    onPageChange(() => { if ($('a.torrent-info-link:not([data-ptp-tags])')) improveTags(); });
    document.addEventListener('PTPAddReleasesFromOtherTrackersComplete', improveTags);
    document.dispatchEvent(new Event('PTPImprovedTagsEnabled')); // Lets that script know tags are handled
  }

  /* ==========================================================================
     3. Time column, recent and latest uploads  (from the script by mcnellis)
     ========================================================================== */
  const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function timeOf(span) { // "Dec 22 2017, 19:40" (UTC)
    const m = span?.getAttribute('title')?.match(/(\w{3})\w*\s+(\d{1,2})\s+(\d{4}),?\s+(\d{1,2}):(\d{2})/);
    return m ? Date.UTC(+m[3], MONTHS[m[1].toLowerCase()], +m[2], +m[4], +m[5]) : NaN;
  }
  function roundRelative(span) { // "8 years, 11 months ago" → "8 years ago"
    const w = span.textContent.trim().split(/\s+/);
    if (w.length > 2 && /^\d+$/.test(w[0])) span.textContent = `${w[0]} ${w[1].replace(',', '')} ago`;
  }
  function markTimes(spans, { latest = true } = {}) {
    const items = spans.map((s) => ({ s, t: timeOf(s) })).filter((x) => !isNaN(x.t));
    const now = Date.now();
    for (const { s, t } of items) if (now - t < CONFIG.time.recentDays * 86400000) s.classList.add('ptp-time--recent');
    if (latest && items.length > 1) {
      const newest = Math.max(...items.map((x) => x.t));
      items.filter((x) => x.t === newest).forEach(({ s }) => { s.classList.remove('ptp-time--recent'); s.classList.add('ptp-time--latest'); s.title += ' (Latest)'; });
    }
  }
  const bumpColspan = (td) => td && td.setAttribute('colspan', (parseInt(td.getAttribute('colspan'), 10) || 1) + 1);
  const ignoredBrowse = /type=(downloaded|uploaded|leeching|snatched|seeding)/.test(location.search);

  function addTimeColumn() {
    if (isMoviePage) {
      const table = $('#torrent-table');
      if (!table || $('th.ptp-time', table)) return;
      $('thead tr th', table)?.after(h('th.ptp-time', {}, 'Time'));
      $$('td.basic-movie-list__torrent-edition', table).forEach(bumpColspan);
      $$('tr.torrent_info_row > td', table).forEach(bumpColspan);
      const spans = [];
      for (const row of $$('tr.group_torrent_header', table)) {
        const src = $('span.time', row.nextElementSibling || h('div'));
        const span = src ? src.cloneNode(true) : h('span.time', {}, '—');
        if (src) { roundRelative(span); spans.push(span); }
        row.cells[0].after(h('td.ptp-time', {}, span));
      }
      markTimes(spans);
    } else if (path === '/torrents.php' && !ignoredBrowse) {
      for (const group of $$('.torrent_table tbody')) markTimes($$('.basic-movie-list__torrent-row td span.time', group));
    } else if (['/collages.php', '/artist.php', '/bookmarks.php'].includes(path)) {
      const data = unsafeWindow.coverViewJsonData;
      if (!data) return;
      const timeById = {};
      const groups = {};
      for (const page of [].concat(data)) for (const movie of page.Movies || []) {
        for (const ed of movie.GroupingQualities || []) for (const t of ed.Torrents || []) {
          timeById[t.TorrentId] = t.Time;
          (groups[movie.GroupId] = groups[movie.GroupId] || []).push(t.TorrentId);
        }
      }
      const isSubscriptions = path === '/collages.php' && params.get('action') === 'subscriptions';
      if (!isSubscriptions) {
        const visible = $$('.torrent_table').filter((t) => t.offsetParent);
        visible.forEach((t) => $$('thead tr th', t)[1]?.after(h('th.ptp-time', {}, 'Time')));
        visible.forEach((t) => $$('td.basic-movie-list__torrent-edition', t).forEach(bumpColspan));
        $$('.basic-movie-list__details-row').forEach((r) => bumpColspan(r.cells[1]));
        for (const action of $$('.basic-movie-list__torrent-row .basic-movie-list__torrent__action')) {
          const cell = action.parentElement;
          const id = $('a.torrent-info-link', cell)?.getAttribute('href')?.match(/torrentid=(\d+)/)?.[1];
          if (!id || cell.nextElementSibling?.classList.contains('ptp-time')) continue;
          const td = h('td.ptp-time');
          td.innerHTML = timeById[id] || '';
          $('.time', td) && roundRelative($('.time', td));
          cell.after(td);
        }
      }
      // Mark recent and latest per movie
      for (const ids of Object.values(groups)) {
        const spans = ids.map((id) => $(`a.torrent-info-link[href*="torrentid=${id}"]`)?.closest('tr')?.querySelector('span.time')).filter(Boolean);
        markTimes(spans);
      }
    }
  }
  if (CONFIG.time.enabled) addTimeColumn();

  /* ==========================================================================
     4. Subtitles column in MediaInfo / BDInfo boxes  (from the script by SB100)
     ========================================================================== */
  function readSubtitles(text) {
    // MediaInfo: "Text #2" blocks
    const blocks = text.match(/(?:^|\n)Text.+?(?=\n\s*\n|$)/gs);
    if (blocks) {
      return blocks.map((b, i) => {
        const lang = b.match(/Language\s*:\s*([^\r\n]+)/i)?.[1].trim();
        if (!lang) return null;
        const title = b.match(/Title\s*:\s*([^\r\n]+)/i)?.[1].trim().replace(/\[(?:Forced|Full)\]$/i, '').trim();
        return {
          id: +(b.match(/Text #(\d+)/i)?.[1] || i + 1),
          lang,
          forced: /Forced\s*:\s*Yes/i.test(b),
          title: title && !title.toLowerCase().startsWith(lang.toLowerCase()) ? title : null,
        };
      }).filter(Boolean);
    }
    // BDInfo full ("SUBTITLES:" table) or quick summary ("Subtitle: English")
    const full = text.match(/SUBTITLES:\n.+?(?=\n\s*\n|$)/is);
    const langs = full ? [...full[0].matchAll(/Graphics\s+(\w+)\s/gi)] : [...text.matchAll(/Subtitle:\s+(\S+)/gi)];
    return langs.length ? langs.map((m, i) => ({ id: i + 1, lang: m[1], forced: false, title: null })) : null;
  }

  // One entry per language; extra tracks of it show as small labels (PGS, SDH, Trivia, Forced, ×2)
  function subsFlow(subs) {
    const groups = new Map();
    for (const s of subs) { if (!groups.has(s.lang)) groups.set(s.lang, []); groups.get(s.lang).push(s); }
    const flow = h('div.ptp-subs-flow', {}, [...groups].map(([lang, list]) => {
      const tags = [];
      const plain = list.filter((s) => !s.title && !s.forced).length;
      if (plain > 1) tags.push(`×${plain}`);
      for (const s of list) { if (s.title) tags.push(s.title); if (s.forced) tags.push('Forced'); }
      return h('span.ptp-sub', { title: list.map((s) => `#${s.id}${s.title ? ' ' + s.title : ''}${s.forced ? ' (Forced)' : ''}`).join(', ') },
        h('b', {}, lang), [...new Set(tags)].map((t) => h('span.ptp-sub-flag', {}, t)));
    }));
    return { flow, groups };
  }
  const subsSorted = (subs) => {
    let out = [...(subs || [])];
    if (CONFIG.subtitles?.hideForced) out = out.filter((s) => !s.forced);
    return out.sort(CONFIG.subtitles?.alphabetical ? (a, b) => a.lang.localeCompare(b.lang) || a.id - b.id : (a, b) => a.id - b.id);
  };

  function addSubtitleColumn(box) {
    if (box.classList.contains('mediainfo--with-subtitles') || box.dataset.ptpSubs) return;
    box.dataset.ptpSubs = '1';
    const quote = box.nextElementSibling;
    let subs = quote && readSubtitles(quote.innerText + '\n');
    if (!subs?.length) return;
    if (CONFIG.subtitles.hideForced) subs = subs.filter((s) => !s.forced);
    subs.sort(CONFIG.subtitles.alphabetical ? (a, b) => a.lang.localeCompare(b.lang) || a.id - b.id : (a, b) => a.id - b.id);

    const { flow, groups } = subsFlow(subs);
    const col = h('div.ptp-subs', {}, h('div.mediainfo__section__caption.ptp-subs__cap', {}, 'Subtitles',
      h('em', {}, `${subs.length} Track${subs.length === 1 ? '' : 's'} · ${groups.size} Language${groups.size === 1 ? '' : 's'}`)), flow);
    const firstRow = $('tbody tr', box);
    if (!firstRow) return;
    firstRow.append(h('td.ptp-subs-td', {}, col));
    box.classList.add('mediainfo--with-subtitles');
  }

  if (CONFIG.subtitles.enabled && /^\/(torrents|forums|upload)\.php$/.test(path)) {
    const scan = () => $$('.mediainfo:not([data-ptp-subs]):not(.mediainfo--with-subtitles)').forEach(addSubtitleColumn);
    scan();
    onPageChange(scan);
  }

  /* ==========================================================================
     4b. Torrent descriptions: facts first, tidy text, screenshots in a grid, and a viewer for them
     ========================================================================== */
  // The release name heads the description with Copy Name and Full MediaInfo; the key facts sit in one row of chips
  const SPECS_KEY = 'ptpNoir.specsOpen';
  const specsOpen = (v) => { try { if (v !== undefined) localStorage.setItem(SPECS_KEY, v ? '1' : '0'); return localStorage.getItem(SPECS_KEY) === '1'; } catch { return !!v; } };
  const DICON = {
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    list: '<path d="M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13"/>', chev: '<path d="m6 9 6 6 6-6"/>',
    ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    l: '<path d="m15 18-6-6 6-6"/>', r: '<path d="m9 18 6-6-6-6"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  };
  const dicon = (k, s = 14) => { const t = document.createElement('template'); t.innerHTML = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DICON[k]}</svg>`; return t.content.firstChild; };
  const dbtn = (icon, label, onclick, cls = '') => {
    const b = h(`button.ptp-dbtn${cls}`, { type: 'button' }, icon ? dicon(icon, 13) : null, h('span', {}, label));
    b.addEventListener('click', (e) => { e.preventDefault(); onclick(e, b); });
    return b;
  };

  // MediaInfo sections by their caption: { general: [[label, value]], video: …, audio: … }
  function miSections(box) {
    const out = {};
    $$(':scope > tbody > tr > td > table.mediainfo__section', box).forEach((t, i) => {
      const cap = (t.querySelector('caption')?.textContent || ['General', 'Video', 'Audio'][i] || '').trim().toLowerCase();
      out[cap] = [...t.rows].map((r) => [(r.cells[0]?.textContent || '').trim().replace(/:$/, ''), (r.cells[1]?.textContent || '').trim()]).filter(([k, v]) => k || v);
    });
    return out;
  }
  function miFacts(box, full, nSubs) {
    const S = miSections(box), q = full || '';
    const get = (sec, re) => (S[sec] || []).find(([k]) => re.test(k))?.[1] || '';
    const facts = [];
    const res = get('video', /^resolution/i).match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i);
    if (res) {
      const w = +res[1], ht = +res[2];
      facts.push([w >= 3800 || ht >= 2000 ? '2160p' : w >= 1900 || ht >= 1070 ? '1080p' : w >= 1270 || ht >= 710 ? '720p' : `${w}×${ht}`, 'b']);
    }
    const codec = get('video', /^codec/i);
    if (codec) {
      const c = /h\.?265|hevc|x265/i.test(codec) ? 'HEVC' : /h\.?264|avc|x264/i.test(codec) ? 'AVC' : /vc-?1/i.test(codec) ? 'VC-1'
        : /mpeg-?2/i.test(codec) ? 'MPEG-2' : /\bav1\b/i.test(codec) ? 'AV1' : codec.replace(/\s*\(.*$/, '');
      const bits = codec.match(/(\d{1,2})-bit/i)?.[1];
      facts.push([c + (bits ? ` · ${bits}-bit` : ''), '']);
    }
    if (/HDR10\+|SMPTE ST 2094/i.test(q)) facts.push(['HDR10+', 'a']);
    else if (/SMPTE ST 2086|\bHDR10\b|SMPTE ST 2084/i.test(q)) facts.push(['HDR10', 'a']);
    if (/Dolby Vision/i.test(q)) facts.push(['Dolby Vision', 'a']);
    if (/\bHLG\b|ARIB STD-B67/i.test(q)) facts.push(['HLG', 'a']);
    if (!facts.some(([, k]) => k === 'a') && /\bHDR\b/.test(codec)) facts.push(['HDR', 'a']);
    for (const [re] of [[/^frame ?rate/i], [/^bit ?rate/i]]) { const v = get('video', re); if (v) facts.push([v, '']); }
    const audio = new Map();
    for (const [, v] of S.audio || []) {
      const m = v.match(/(\d\.\d)\s*ch\s+(.+?)(?:\s*@|\s*\(|$)/i);
      const k = m ? `${m[2].trim()} ${m[1]}` : v.replace(/^\w+\s+/, '').replace(/\s*@.*$/, '');
      if (k) audio.set(k, (audio.get(k) || 0) + 1);
    }
    const au = [...audio].map(([k, n]) => (n > 1 ? `${n} × ${k}` : k));
    au.slice(0, 2).forEach((a) => facts.push([a, '']));
    if (au.length > 2) facts.push([`+${au.length - 2} Audio`, '']);
    if (nSubs) facts.push([`${nSubs} Subtitle${nSubs === 1 ? '' : 's'}`, '']);
    const size = get('general', /^size/i); if (size) facts.push([size, '']);
    const run = get('general', /^(runtime|duration)/i).replace(/(\d)\s*mn\b/g, '$1m').replace(/(\d)\s*min\b/g, '$1m');
    if (run) facts.push([run, '']);
    const parts = ['general', 'video', 'audio'].filter((k) => S[k]?.length).map((k) => k[0].toUpperCase() + k.slice(1));
    if (nSubs) parts.push(`${nSubs} Subtitle Track${nSubs === 1 ? '' : 's'}`);
    return { facts, parts };
  }

  // Full Specs in one of three looks (Rows, Tiles, Stat Strip) built from PTP's table, or PTP's table itself
  const tcase = (s) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  function miClean(sec, k, v) {
    if (/^codec/i.test(k)) {
      const m = v.match(/^([^()]+?)\s*(?:\((.*)\))?$/);
      let base = (m?.[1] || v).trim().replace(/^h\.?(26[456])$/i, 'H.$1').replace(/^hevc$/i, 'HEVC').replace(/^avc$/i, 'AVC').replace(/^mpeg-?(\d)$/i, 'MPEG-$1');
      return [base, ...(m?.[2] ? m[2].split(/\s+/) : [])].join(' · ');
    }
    if (/^resolution/i.test(k)) return v.replace(/\s*[x×]\s*/i, ' × ');
    if (/^(runtime|duration)/i.test(k)) return v.replace(/(\d)\s*mn\b/g, '$1m').replace(/(\d)\s*min\b/g, '$1m');
    return v;
  }
  function miAudio(v) {
    const m = v.match(/^(.*?)\s+(\d\.\d)\s*ch\s+(.+?)(?:\s*@\s*(\d[\d.,\s\u00a0\u202f]*[kKmM]b\/s))?(?:\s*\((.+)\))?\s*$/);
    return m ? { lang: m[1], ch: m[2], codec: m[3], rate: (m[4] || '').replace(/(\d)[\s\u00a0\u202f]+(?=\d)/g, '$1,'), title: m[5] || '' } : { raw: v };
  }
  function miView(box, subs, look) {
    const S = miSections(box);
    const pairs = (sec) => (S[sec] || []).map(([k, v]) => [tcase(k), miClean(sec, k, v)]);
    const audio = (S.audio || []).map(([k, v], i) => {
      const n = k.replace(/[#:]/g, '').trim();
      if (v && /^\d+$/.test(n)) return [n, miAudio(v)];
      // No "#1:" cell: the whole line is the track
      const all = `${k} ${v}`.replace(/^\s*#\s*/, '').trim(), m = all.match(/^(\d+)\s*:?\s+(.*)$/);
      return [m ? m[1] : String(i + 1), miAudio(m ? m[2] : all)];
    });
    const head = (t, extra) => h('h5.ptp-mi__h', {}, t, extra ? h('em', {}, extra) : null);
    const audioList = () => h('div.ptp-mi__aus', {}, audio.map(([n, a]) => h('div.ptp-mi__au', {}, h('span.ptp-mi__n', {}, `#${n}`),
      a.raw ? h('div', {}, a.raw) : h('div', {}, h('div.ptp-mi__al', {}, h('b', {}, a.lang), [a.codec, a.ch, a.rate].filter(Boolean).map((x) => h('i', {}, x))),
        a.title ? h('div.ptp-mi__at', {}, a.title) : null))));
    const sorted = subsSorted(subs);
    const { flow, groups } = subsFlow(sorted);
    const subsNote = sorted.length ? `${sorted.length} Track${sorted.length === 1 ? '' : 's'} · ${groups.size} Language${groups.size === 1 ? '' : 's'}` : '';
    const aNote = audio.length ? `${audio.length} Track${audio.length === 1 ? '' : 's'}` : '';
    if (look === 'rows') {
      const pr = (rows) => h('div.ptp-mi__pairs', {}, rows.map(([k, v]) => h('div.ptp-mi__pair', {}, h('span', {}, k), h('b', {}, v))));
      return h('div.ptp-mi.ptp-mi--rows', {},
        S.general?.length ? h('div.ptp-mi__row', {}, head('General'), pr(pairs('general'))) : null,
        S.video?.length ? h('div.ptp-mi__row', {}, head('Video'), pr(pairs('video'))) : null,
        audio.length ? h('div.ptp-mi__row', {}, head('Audio', String(audio.length)), audioList()) : null,
        sorted.length ? h('div.ptp-mi__row', {}, head('Subtitles', String(sorted.length)), flow) : null);
    }
    const kv = (rows) => rows.map(([k, v]) => h('div.ptp-mi__kv', {}, h('span', {}, k), h('b', {}, v)));
    if (look === 'tiles') {
      return h('div.ptp-mi.ptp-mi--tiles', {},
        S.general?.length ? h('div.ptp-mi__tile', {}, head('General'), kv(pairs('general'))) : null,
        S.video?.length ? h('div.ptp-mi__tile', {}, head('Video'), kv(pairs('video'))) : null,
        audio.length ? h('div.ptp-mi__tile', {}, head('Audio', aNote), audioList()) : null,
        sorted.length ? h('div.ptp-mi__tile.ptp-mi__tile--subs', {}, head('Subtitles', subsNote), flow) : null);
    }
    // Stat Strip: the numbers large in one strip; a unit or note after the number stays small
    const stat = (k, v) => {
      const u = v.match(/^([\d.,:]+)\s+([A-Za-z/]+)$/);
      const c = /^codec$/i.test(k) && v.split(' · ');
      return h('div.ptp-mi__st', {}, h('span', {}, k), h('b', {}, c ? [c[0], c.length > 1 ? h('small', {}, c.slice(1).join(' ')) : null] : u ? [u[1], h('small', {}, u[2])] : v));
    };
    const all = [...pairs('general'), ...pairs('video')];
    return h('div.ptp-mi.ptp-mi--strip', {},
      h('div.ptp-mi__stats', {}, all.map(([k, v]) => stat(k.replace(/^Aspect Ratio$/, 'Aspect'), v))),
      h('div.ptp-mi__lists', {},
        audio.length ? h('div', {}, head('Audio', aNote), audioList()) : null,
        sorted.length ? h('div', {}, head('Subtitles', subsNote), flow) : null));
  }

  function tidyMediaInfo(root) {
    for (const box of $$(':scope > table.mediainfo', root)) {
      const link = box.previousSibling, full = box.nextSibling;
      if (!(link?.nodeType === 1 && link.matches('a[onclick*="MediaInfoToggleShow"]'))) continue;
      if (!(full?.nodeType === 1 && full.tagName === 'BLOCKQUOTE')) continue;
      const name = link.textContent.trim();
      const text = full.textContent;
      const subs = readSubtitles(text + '\n') || [];
      const nSubs = subs.length;
      const { facts, parts } = miFacts(box, text, nSubs);
      // The link, the table and the full text move together into one box that folds
      const specs = h('div.ptp-specs');
      link.before(specs);
      specs.append(link, box, full);
      full.classList.add('ptp-mi-full');
      // Our look goes first, so PTP's MediaInfo link, table and full text still sit side by side for PTP's own toggle
      const look = LOOK_NOW.specsLook || 'rows';
      if (look !== 'table') {
        try { specs.prepend(miView(box, subs, look)); specs.dataset.look = look; } catch (e) { console.warn('[PTP Noir Suite] specs', e); }
      }
      let toggle;
      const setOpen = (open, remember = true) => {
        specs.classList.toggle('is-open', open);
        toggle.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        if (remember) specsOpen(open);
      };
      const fullBtn = dbtn('list', 'Full MediaInfo', () => {
        if (!specs.classList.contains('is-open')) { setOpen(true, false); if (full.classList.contains('hidden')) link.click(); }
        else link.click();
        fullBtn.lastChild.textContent = full.classList.contains('hidden') ? 'Full MediaInfo' : 'Spec Table';
      });
      const copyBtn = dbtn('copy', 'Copy Name', () => {
        navigator.clipboard?.writeText(name).then(() => {
          copyBtn.lastChild.textContent = 'Copied';
          setTimeout(() => { copyBtn.lastChild.textContent = 'Copy Name'; }, 1500);
        }).catch(() => {});
      });
      const head = h('div.ptp-rel', {}, h('span.ptp-rel__i', {}, dicon('file', 15)), h('span.ptp-rel__n', { title: name }, name), h('span.ptp-rel__sp'), copyBtn, fullBtn);
      const row = facts.length ? h('div.ptp-facts', {}, facts.map(([t, k]) => h(`span.ptp-fact${k ? '.ptp-fact--' + k : ''}`, {}, t))) : null;
      toggle = h('button.ptp-specs-t', { type: 'button' }, dicon('chev', 13), h('span', {}, `Full Specs · ${parts.join(', ')}`));
      toggle.addEventListener('click', () => setOpen(!specs.classList.contains('is-open')));
      specs.before(head, ...(row ? [row] : []), toggle);
      setOpen(specsOpen(), false);
    }
  }

  // Split the description into lines (what sits between <br>s) and blocks
  const D_INLINE = /^(A|STRONG|B|EM|I|U|S|SPAN|CODE|FONT|SMALL|SUB|SUP|BIG|MARK|BUTTON|IMG)$/;
  const D_OURS = '.ptp-rel, .ptp-facts, .ptp-specs-t, .ptp-specs, .ptp-kvt, .ptp-links, .ptp-shots-w, .ptp-desc-mark';
  function descLines(root) {
    const lines = []; let cur = [];
    for (const n of [...root.childNodes]) {
      if (n.nodeType === 3) { cur.push(n); continue; }
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'BR') { lines.push({ nodes: cur, br: n }); cur = []; continue; }
      if (D_INLINE.test(n.tagName) && !n.matches(D_OURS)) { cur.push(n); continue; }
      if (cur.length) lines.push({ nodes: cur, br: null });
      cur = [];
      lines.push({ block: n });
    }
    if (cur.length) lines.push({ nodes: cur, br: null });
    for (const l of lines) if (l.nodes) l.text = l.nodes.map((n) => n.textContent).join('').trim();
    return lines;
  }
  const isSpoilerLink = (n) => n?.nodeType === 1 && n.matches('a[onclick*="BBCode.spoiler"]');
  const strongLabel = (n) => n?.nodeType === 1 && /^(STRONG|B)$/.test(n.tagName) ? n.textContent.trim() : null;

  function tidySpoilers(root) {
    for (const a of $$(':scope > a[onclick*="BBCode.spoiler"]', root)) {
      // "eac3to log: Show" → a button "Show eac3to Log"; the label is what stands before the link on the same line
      let label = '', strip = [];
      let p = a.previousSibling;
      if (p?.nodeType === 3 && /^\s*:?\s*$/.test(p.textContent)) { strip.push(p); p = p.previousSibling; }
      const s = strongLabel(p);
      if (s) { label = s.replace(/:\s*$/, ''); strip.push(p); }
      // First letters up, but words with digits (eac3to, x264) stay as written
      label = label.replace(/[\s?.:…]+$/, '').replace(/\b[a-z][a-z']*\b/g, (w) => w[0].toUpperCase() + w.slice(1)) || 'Hidden Content';
      const b = dbtn('chev', `Show ${label}`, () => {
        a.click();
        const open = /hide/i.test(a.textContent);
        b.classList.toggle('is-open', open);
        b.lastChild.textContent = `${open ? 'Hide' : 'Show'} ${label}`;
      }, '.ptp-dbtn--spoil');
      strip.forEach((n) => n.remove());
      a.before(b);
      a.classList.add('ptp-hidden');
    }
  }

  function tidyLabelLines(root) {
    const lines = descLines(root);
    // "Label: value" lines, two or more in a row, line up as a small table
    const isKV = (l) => {
      if (!l?.nodes || !l.text) return false;
      const ns = l.nodes.filter((n) => !(n.nodeType === 3 && !n.textContent.trim()));
      const s = strongLabel(ns[0]);
      if (!s || ns.some((n) => n.nodeType === 1 && (isSpoilerLink(n) || n.matches?.('.ptp-dbtn, img')))) return false;
      const colon = /:\s*$/.test(s) || (ns[1]?.nodeType === 3 && /^\s*:/.test(ns[1].textContent));
      const rest = ns.slice(1).map((n) => n.textContent).join('').replace(/^\s*:/, '').trim();
      return colon && !!rest;
    };
    for (let i = 0; i < lines.length; i++) {
      if (!isKV(lines[i]) || !isKV(lines[i + 1])) continue;
      let j = i; while (isKV(lines[j + 1])) j++;
      const grid = h('div.ptp-kvt');
      const first = lines[i].nodes.find((n) => n.nodeType === 1 || n.textContent.trim());
      first.before(grid);
      for (let k = i; k <= j; k++) {
        const ns = lines[k].nodes.filter((n) => !(n.nodeType === 3 && !n.textContent.trim()));
        const label = ns.shift();
        const val = h('span.ptp-kvt__v');
        ns.forEach((n) => val.append(n));
        if (val.firstChild?.nodeType === 3) val.firstChild.textContent = val.firstChild.textContent.replace(/^\s*:?\s*/, '');
        let note = null;
        const last = val.lastChild;
        const m = last?.nodeType === 3 && last.textContent.match(/^(.*\S)\s*\(([^()]+)\)\s*$/s);
        if (m) { last.textContent = m[1]; note = h('span.ptp-kvt__n', {}, m[2]); }
        grid.append(h('span.ptp-kvt__k', {}, label.textContent.trim().replace(/:\s*$/, '')), val, note || h('span.ptp-kvt__n'));
        label.remove();
        lines[k].nodes.filter((n) => n.nodeType === 3 && !n.textContent.trim()).forEach((n) => n.remove());
        lines[k].br?.remove();
      }
      i = j;
    }
  }

  function tidyLinkRows(root) {
    const lines = descLines(root);
    const isLinkRow = (l) => {
      if (!l?.nodes?.length) return false;
      const links = l.nodes.filter((n) => n.nodeType === 1 && n.tagName === 'A' && n.getAttribute('href') && !isSpoilerLink(n) && !n.querySelector('img'));
      if (!links.length) return false;
      return l.nodes.every((n) => links.includes(n) || (n.nodeType === 3 && /^[\s,|·•\-–/]*$/.test(n.textContent)));
    };
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (!isLinkRow(l)) continue;
      const prev = lines[i - 1];
      const pn = prev?.nodes?.filter((n) => !(n.nodeType === 3 && !n.textContent.trim())) || [];
      const label = pn.length === 1 && strongLabel(pn[0]) && /:\s*$/.test(strongLabel(pn[0])) ? pn[0] : null;
      const row = h('div.ptp-links', {}, label ? h('span.ptp-links__t', {}, label.textContent.trim().replace(/:\s*$/, '')) : null);
      l.nodes[0].before(row);
      for (const n of l.nodes) {
        if (n.nodeType === 1) { n.classList.add('ptp-link'); n.append(dicon('ext', 12)); if (!n.target) { n.target = '_blank'; n.rel = 'noopener'; } row.append(n); }
        else n.remove();
      }
      l.br?.remove();
      if (label) { prev.nodes.forEach((n) => n.remove()); prev.br?.remove(); }
    }
  }

  // Two or more pictures in a row (with only line breaks between) become a grid, also inside a wrapper such as [align=center], [size] or [quote]
  function tidyShots(top) {
    const wraps = $$('div, center, p, span, font, strong, b, em, i, blockquote:not(.spoiler)', top).filter((w) => !w.closest(D_OURS) && !w.closest('.screenshot-comparison__container') && w.querySelectorAll(':scope > img.bbcode__image, :scope > a > img.bbcode__image').length > 1);
    [top, ...wraps].forEach(shotGrids);
  }
  function shotGrids(root) {
    const unit = (n) => n?.nodeType === 1 && (n.matches('img.bbcode__image') || (n.tagName === 'A' && n.children.length === 1 && n.firstElementChild.matches('img.bbcode__image') && !n.textContent.trim()));
    const skip = (n) => n && ((n.nodeType === 3 && !n.textContent.trim()) || (n.nodeType === 1 && n.tagName === 'BR'));
    let n = root.firstChild;
    while (n) {
      if (!unit(n)) { n = n.nextSibling; continue; }
      const run = [n], gaps = [];
      let m = n.nextSibling;
      while (m) {
        if (skip(m)) { gaps.push(m); m = m.nextSibling; continue; }
        if (unit(m)) { run.push(m); m = m.nextSibling; continue; }
        break;
      }
      if (run.length < 2) { n = m; continue; }
      const grid = h('div.ptp-shots');
      const wrap = h('div.ptp-shots-w', {}, h('div.ptp-shots__t', {}, 'Screenshots', h('em', {}, String(run.length))), grid);
      // The uploader's own "Screenshots" line right above would say the same thing twice
      let p = n.previousSibling; const between = [];
      while (skip(p)) { between.push(p); p = p.previousSibling; }
      const alone = !p?.previousSibling || skip(p.previousSibling) || !D_INLINE.test(p.previousSibling.nodeName);
      if (p && alone && /^\W*screen\s?(shots?|s|caps?)\W*$/i.test(p.textContent)) { between.forEach((g) => g.remove()); p.remove(); }
      n.before(wrap);
      run.forEach((u) => grid.append(u));
      // Until a picture has loaded it fills its column; after that it shows at its own shape, never enlarged
      grid.querySelectorAll('img').forEach((im) => { const ok = () => { if (im.naturalWidth) im.classList.add('is-ld'); }; if (im.complete) ok(); else im.addEventListener('load', ok, { once: true }); });
      // Line breaks between the pictures go; the ones after the last stay as spacing
      gaps.filter((g) => g.compareDocumentPosition(run[run.length - 1]) & Node.DOCUMENT_POSITION_FOLLOWING).forEach((g) => g.remove());
      n = wrap.nextSibling;
    }
    // Empty lines at the end of a wrapper would leave a blank stretch under the grid
    if (root.lastElementChild) while (skip(root.lastChild) && root.querySelector(':scope > .ptp-shots-w')) root.lastChild.remove();
  }

  // Running text gets a comfortable reading width; blocks (specs, grids, tables) keep the full width
  function tidyTextWidth(root) {
    const isBlock = (n) => n.nodeType === 1 && (n.matches(D_OURS) || n.querySelector('.ptp-shots-w') || (!D_INLINE.test(n.tagName) && n.tagName !== 'BR'
      && !(n.tagName === 'BLOCKQUOTE' && n.matches('.spoiler') && isSpoilerLink(n.previousSibling?.nodeName === 'BR' ? n.previousSibling.previousSibling : n.previousSibling))));
    let run = [];
    const flush = () => {
      while (run.length && (run[0].nodeName === 'BR' || (run[0].nodeType === 3 && !run[0].textContent.trim()))) run.shift().remove();
      while (run.length && (run[run.length - 1].nodeName === 'BR' || (run[run.length - 1].nodeType === 3 && !run[run.length - 1].textContent.trim()))) run.pop().remove();
      if (run.length) { const d = h('div.ptp-dtext'); run[0].before(d); run.forEach((x) => d.append(x)); }
      run = [];
    };
    for (const n of [...root.childNodes]) {
      if (isBlock(n)) flush(); else run.push(n);
    }
    flush();
  }

  // A lone Show button above the file name goes below the specs, with the rest of the description. Anything else written up there stays first
  function tidyIntro(root) {
    const first = root.querySelector(':scope > .ptp-desc-mark')?.nextElementSibling, rels = $$(':scope > .ptp-rel', root);
    if (!first?.matches('.ptp-dtext') || rels.length !== 1 || first.nextElementSibling !== rels[0]) return;
    const only = [...first.childNodes].every((n) => (n.nodeType === 3 ? !n.textContent.trim() : n.matches?.('br, .ptp-dbtn--spoil, .ptp-hidden, blockquote.spoiler')));
    const specs = root.querySelector(':scope > .ptp-specs');
    if (only && specs) specs.after(first);
  }

  // PTP fills a description only when its torrent is opened, into a box that starts empty (or with a loading note)
  function tidyDescription(root) {
    if (root.querySelector(':scope > .ptp-desc-mark')) return;
    if (!root.querySelector('img, table, a, strong, b, br, blockquote') && root.textContent.trim().length < 40) return;
    root.prepend(h('span.ptp-desc-mark', { hidden: true }));
    root.classList.add('ptp-desc');
    root.closest('.movie-page__torrent__panel')?.classList.add('ptp-desc-panel');
    for (const fn of [tidyMediaInfo, tidySpoilers, tidyLabelLines, tidyLinkRows, tidyShots, tidyTextWidth, tidyIntro]) {
      try { fn(root); } catch (e) { console.warn('[PTP Noir Suite]', fn.name, e); }
    }
  }

  // The subtitles bar above a description: label, flags, then PTP's two buttons on the right, on one line
  function tidySubBar(bar) {
    if (bar.dataset.ptpSubbar) return;
    bar.dataset.ptpSubbar = '1';
    const btns = bar.querySelector('[id^="submanager"]');
    const flags = $$(':scope > img', bar);
    const line = h('div.ptp-subbar', {}, h('span.ptp-subbar__t', {}, 'Subtitles'),
      h('span.ptp-subbar__f', {}, flags.length ? flags : h('span.ptp-subbar__none', {}, 'None Listed')), h('span.ptp-rel__sp'), btns);
    for (const n of [...bar.childNodes]) if (n.nodeType === 3 || n.nodeName === 'BR') n.remove();
    bar.prepend(line);
    bar.classList.add('ptp-subbar-panel');
  }

  if (path === '/torrents.php') {
    const scanDesc = () => {
      // Request Seeding Help and the like sit under the uploader's name, against the text: they join Peerlist, Filelist and the rest
      for (const a of $$('.torrent_info_row .torrent_info_first_block > a.ptp-lchip')) {
        const bar = $(':scope > .linkbox', a.closest('td'));
        if (!bar) continue;
        let br = a.previousSibling; while (br?.nodeType === 3 && !br.textContent.trim()) br = br.previousSibling;
        if (br?.nodeName === 'BR') br.remove();
        a.classList.remove('ptp-lchip--after-text'); bar.append(a);
      }
      $$('.bbcode-table-guard > div').forEach((d) => { if (d.closest('.torrent_info_row, #torrent_details, .movie-page__torrent__panel')) tidyDescription(d); });
      $$('#subtitle_manager:not([data-ptp-subbar]), [id^="subtitle_manager"]:not([data-ptp-subbar])').forEach(tidySubBar);
    };
    scanDesc();
    onPageChange(scanDesc);
  }

  // Screenshot viewer: click any picture in a description to see it large
  (function noirLightbox() {
    let lb = null, list = [], at = 0;
    const strip = LOOK_NOW.lightbox !== 'minimal';
    const cap = (i) => list[i]?.dataset.ptpCap || `Screenshot ${i + 1}`;
    const orig = (img) => { const a = img.closest('a[href]'); const href = a?.href; if (href && /\.(png|jpe?g|webp|gif|avif)(\?|$)|\/i\//i.test(href)) return href; return /^https?:\/\//.test(img.alt || '') ? img.alt : img.src; };
    const build = () => {
      const img = h('img.ptp-lb__img', { alt: '' });
      const nav = (dir) => { const b = h(`button.ptp-lb__nav.ptp-lb__nav--${dir}`, { type: 'button', 'aria-label': dir === 'l' ? 'Previous' : 'Next' }, dicon(dir, 22)); b.addEventListener('click', (e) => { e.stopPropagation(); go(at + (dir === 'l' ? -1 : 1), dir === 'l' ? -1 : 1); }); return b; };
      const close = h('button.ptp-lb__b.ptp-lb__b--sq', { type: 'button', 'aria-label': 'Close' }, dicon('x', 16));
      close.addEventListener('click', hide);
      const open = h('a.ptp-lb__b', { target: '_blank', rel: 'noopener' }, dicon('ext', 14), 'Open Original');
      lb = h('div.ptp-lb', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Screenshot Viewer', tabindex: '-1' },
        h('div.ptp-lb__top', {}, h('span.ptp-lb__c'), h('span.ptp-lb__m'), h('span.ptp-rel__sp'), open, close),
        h('div.ptp-lb__stage', {}, nav('l'), img, nav('r')),
        h(`div.${strip ? 'ptp-lb__strip' : 'ptp-lb__dots'}`),
        h('div.ptp-lb__keys', {}, h('span', {}, h('kbd', {}, '←'), h('kbd', {}, '→'), 'Browse'), h('span', {}, h('kbd', {}, 'Esc'), 'Close'), h('span', {}, 'Click Outside To Close')));
      lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('ptp-lb__stage')) hide(); });
      img.addEventListener('load', () => { img.classList.add('is-in'); lb.querySelector('.ptp-lb__m').textContent = `${cap(at)} · ${img.naturalWidth} × ${img.naturalHeight}`; });
      document.body.append(lb);
    };
    // The old picture slips out, the new one slides in from the side you are heading to
    let turn = 0;
    function go(i, dir = 0) {
      at = (i + list.length) % list.length;
      const src = list[at], img = lb.querySelector('.ptp-lb__img'), t = ++turn, url = src.currentSrc || src.src;
      img.style.setProperty('--d', String(-dir));
      img.classList.remove('is-in');
      const next = new Image(); next.src = url;
      Promise.all([next.decode().catch(() => {}), new Promise((r) => setTimeout(r, img.getAttribute('src') ? 140 : 0))]).then(() => {
        if (t !== turn) return;
        img.style.setProperty('--d', String(dir));
        img.style.transition = 'none';
        img.classList.toggle('is-fit', next.naturalWidth > 0);
        if (next.naturalWidth) img.style.setProperty('--ar', String(next.naturalWidth / next.naturalHeight));
        img.src = url;
        void img.offsetWidth;
        img.style.transition = '';
        if (img.complete && img.naturalWidth) img.dispatchEvent(new Event('load'));
      });
      lb.querySelector('.ptp-lb__c').innerHTML = `${at + 1} <span>/ ${list.length}</span>`;
      lb.querySelector('.ptp-lb__m').textContent = cap(at);
      lb.querySelector('a.ptp-lb__b').href = orig(src);
      lb.querySelectorAll('.ptp-lb__strip > button, .ptp-lb__dots > button').forEach((b, k) => { b.classList.toggle('is-on', k === at); if (k === at) b.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); });
      [list[at + 1], list[at - 1]].forEach((n) => { if (n) new Image().src = n.currentSrc || n.src; });
    }
    function show(imgs, i) {
      if (!lb) build();
      list = imgs;
      const one = list.length < 2;
      lb.classList.toggle('is-single', one);
      const holder = lb.querySelector('.ptp-lb__strip, .ptp-lb__dots');
      holder.replaceChildren(...(one ? [] : list.map((im, k) => {
        const t = strip ? h('img', { src: im.currentSrc || im.src, alt: '', loading: 'lazy' }) : null;
        const b = h('button', { type: 'button', 'aria-label': im.dataset.ptpCap || `Screenshot ${k + 1}` }, t);
        const ar = (w, hh) => { if (w && hh) b.style.setProperty('--ar', `${w} / ${hh}`); };
        if (t) { ar(im.naturalWidth, im.naturalHeight); t.addEventListener('load', () => ar(t.naturalWidth, t.naturalHeight), { once: true }); }
        b.addEventListener('click', (e) => { e.stopPropagation(); go(k, Math.sign(k - at)); });
        return b;
      })));
      document.documentElement.classList.add('ptp-lb-open');
      lb.classList.add('is-on');
      go(i);
      lb.focus({ preventScroll: true });
    }
    function hide() { lb?.classList.remove('is-on'); document.documentElement.classList.remove('ptp-lb-open'); }
    document.addEventListener('keydown', (e) => {
      if (!lb?.classList.contains('is-on')) return;
      if (e.key === 'Escape') { e.preventDefault(); hide(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1, 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1, -1); }
    }, true);
    document.addEventListener('click', (e) => {
      const img = e.target.closest?.('img.bbcode__image');
      if (!img || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const scope = img.closest('.bbcode-table-guard, .ptp-gal');
      if (!scope) return;
      const a = img.closest('a[href]');
      if (a && !/\.(png|jpe?g|webp|gif|avif)(\?|$)|\/i\//i.test(a.href)) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      const group = img.closest('.ptp-shots, .ptp-gal') || scope;
      const imgs = $$('img.bbcode__image', group).filter((x) => group.matches('.ptp-shots, .ptp-gal') || x.offsetWidth > 40 || !x.complete);
      show(imgs.length ? imgs : [img], Math.max(0, imgs.indexOf(img)));
    }, true);

    // Forum posts and comments: two or more [hide=Name] spoilers in a row, each holding one picture, become a gallery.
    // The name is the caption; without the suite the post still reads as plain spoilers
    const blank = (n) => n && ((n.nodeType === 3 && !n.textContent.trim()) || n.nodeName === 'BR');
    const unitAt = (bq) => {
      if (!bq || bq.nodeType !== 1 || !bq.matches('blockquote.spoiler')) return null;
      const kids = [...bq.childNodes].filter((k) => !blank(k)), one = kids.length === 1 && kids[0].nodeType === 1 ? kids[0] : null;
      const img = !one ? null : one.matches('img.bbcode__image') ? one : one.tagName === 'A' && one.children.length === 1 && !one.textContent.trim() ? one.querySelector('img.bbcode__image') : null;
      // PTP sometimes puts a line break between the Show link and the hidden box
      const br = bq.previousSibling?.nodeName === 'BR' ? bq.previousSibling : null, a = (br || bq).previousSibling;
      if (!img || !isSpoilerLink(a)) return null;
      const nodes = br ? [a, br, bq] : [a, bq];
      let p = a.previousSibling;
      if (p?.nodeType === 3 && /^\s*:?\s*$/.test(p.textContent)) { nodes.push(p); p = p.previousSibling; }
      const label = strongLabel(p);
      if (label === null) return null;
      nodes.push(p);
      return { img, first: p, bq, nodes, label: label.replace(/:\s*$/, '') };
    };
    const unitFrom = (s) => {
      let n = s?.nextSibling;
      if (n?.nodeType === 3 && /^\s*:?\s*$/.test(n.textContent)) n = n.nextSibling;
      const u = isSpoilerLink(n) ? unitAt(n.nextSibling?.nodeName === 'BR' ? n.nextSibling.nextSibling : n.nextSibling) : null;
      return u && u.first === s ? u : null;
    };
    const galleries = () => {
      for (const bq of $$(':is(.forum-post__bodyguard, .forum-post__body) blockquote.spoiler')) {
        if (!bq.isConnected || bq.closest('.ptp-gal')) continue;
        const u = unitAt(bq);
        if (!u) continue;
        const run = [u], gaps = [];
        for (;;) {
          const between = [];
          let n = run[run.length - 1].bq.nextSibling;
          while (blank(n)) { between.push(n); n = n.nextSibling; }
          const next = unitFrom(n);
          if (!next) break;
          gaps.push(...between); run.push(next);
        }
        if (run.length < 2) continue;
        const imgs = run.map((x) => x.img);
        const gal = h('div.ptp-gal', {}, run.map((x, k) => {
          x.img.removeAttribute('onclick'); x.img.dataset.ptpCap = x.label; x.img.loading = 'eager';
          const fig = h('figure.ptp-gal__it', { tabindex: '0', role: 'button', 'aria-label': `Open ${x.label}` }, x.img, h('figcaption', {}, h('b', {}, x.label), h('span', {}, `${k + 1} / ${run.length}`)));
          fig.addEventListener('click', () => show(imgs, k));
          fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(imgs, k); } });
          return fig;
        }));
        run[0].first.before(gal);
        run.forEach((x) => x.nodes.forEach((n) => n.remove()));
        gaps.forEach((g) => g.remove());
      }
    };
    if ($(':is(.forum-post__bodyguard, .forum-post__body)')) {
      document.head.append(h('style', {}, `
        .ptp-gal { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 12px; margin: 12px 0; text-align: left; }
        .ptp-gal__it { margin: 0; min-width: 0; overflow: hidden; border: 1px solid var(--hairline, #2a2a2a); border-radius: var(--radius, 6px); background: var(--panel, #0c0c0c); cursor: zoom-in; transition: border-color .2s; }
        .ptp-gal__it:hover, .ptp-gal__it:focus-visible { border-color: color-mix(in srgb, var(--accent, #c8a96a) 65%, transparent); outline: 0; }
        .ptp-gal__it img.bbcode__image { display: block; width: 100% !important; max-width: 100% !important; height: auto !important; aspect-ratio: 16 / 9; object-fit: cover; object-position: center; margin: 0 !important;
          border: 0 !important; border-radius: 0 !important; filter: none !important; cursor: zoom-in; }
        .ptp-gal__it figcaption { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 9px 12px; border-top: 1px solid var(--hairline, #2a2a2a); }
        .ptp-gal__it figcaption b { min-width: 0; overflow: hidden; color: var(--text, #ecebe6); font: 600 13px/1.3 var(--font, sans-serif); text-overflow: ellipsis; white-space: nowrap; }
        .ptp-gal__it figcaption span { flex: none; color: var(--faint, #62615d); font: 500 11px/1.3 var(--font, sans-serif); }
      `));
      galleries();
      onPageChange(galleries);
    }
  })();

  /* ==========================================================================
     4c. Search: header, advanced and request search, each with a choice of looks
     ========================================================================== */
  // The two help buttons in Noir Suite → Other Trackers lead to the PTP Noir thread with a reply started. It is only typed into the box: posting stays with the member
  safe(function noirThreadHelp() {
    const kind = (location.hash.match(/^#noir-(tracker|problem)$/) || [])[1];
    if (!kind || path !== '/forums.php' || params.get('threadid') !== '47864') return;
    const box = $('#quickpost');
    if (!box || box.value.trim()) return;
    box.value = kind === 'tracker' ? '[b]Tracker Request[/b]\nTracker: \nNote: '
      : `[b]Problem With Other Trackers[/b]\nTracker: \nWhat Happened: \nMovie Link: \nError Message: \n\n[size=1]PTP Noir Suite ${(typeof GM_info === 'object' && GM_info?.script?.version) || '1.10'} · Build ${BUILD}[/size]`;
    box.before(h('p.ptp-thelp', {}, 'Noir Suite started this reply for you. Fill in the blanks, then post it yourself. Please don\'t include your API key.'));
    document.head.append(h('style', {}, '.ptp-thelp { margin: 0 0 8px; padding: 8px 12px; border-left: 2px solid var(--accent, #c8a96a); background: color-mix(in srgb, var(--accent, #c8a96a) 7%, transparent); color: var(--text, #ecebe6); font-size: 13px; }'));
    const at = box.value.indexOf('Tracker: ') + 9;
    setTimeout(() => { box.scrollIntoView({ block: 'center' }); box.focus({ preventScroll: true }); box.setSelectionRange(at, at); }, 400);
  });

  // Pictures for Noir Suite: small working copies of each look
  const CN_MINI_DATA = () => ({"menuHover.both":[194,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:41px;opacity:.38;color:#c8a96a;font:600 11.5px/14px var(--font,sans-serif)\">Home</div><div style=\"position:absolute;left:66px;top:41px;color:#c8a96a;font:600 11.5px/14px var(--font,sans-serif)\">Movi<span style=\"color:#ecebe6\">es</span></div><div style=\"position:absolute;left:128px;top:41px;opacity:.38;color:#8f8e89;font:600 11.5px/14px var(--font,sans-serif)\">Forums</div><svg style=\"position:absolute;left:92px;top:57px\" width=\"10\" height=\"14\" viewBox=\"0 0 14 20\"><path d=\"M1 1v15l4-3.6 2.6 6 2.4-1-2.6-5.9H13z\" fill=\"#fff\" stroke=\"#000\"/></svg>"],"menuHover.sweep":[194,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:41px;color:#c8a96a;font:600 11.5px/14px var(--font,sans-serif)\">Home</div><div style=\"position:absolute;left:66px;top:41px;color:#c8a96a;font:600 11.5px/14px var(--font,sans-serif)\">Movi<span style=\"color:#ecebe6\">es</span></div><div style=\"position:absolute;left:128px;top:41px;color:#8f8e89;font:600 11.5px/14px var(--font,sans-serif)\">Forums</div><svg style=\"position:absolute;left:92px;top:57px\" width=\"10\" height=\"14\" viewBox=\"0 0 14 20\"><path d=\"M1 1v15l4-3.6 2.6 6 2.4-1-2.6-5.9H13z\" fill=\"#fff\" stroke=\"#000\"/></svg>"],"menuHover.spotlight":[194,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:41px;opacity:.38;color:#c8a96a;font:600 11.5px/14px var(--font,sans-serif)\">Home</div><div style=\"position:absolute;left:66px;top:41px;color:#ecebe6;font:600 11.5px/14px var(--font,sans-serif)\">Movies</div><div style=\"position:absolute;left:128px;top:41px;opacity:.38;color:#8f8e89;font:600 11.5px/14px var(--font,sans-serif)\">Forums</div><svg style=\"position:absolute;left:92px;top:57px\" width=\"10\" height=\"14\" viewBox=\"0 0 14 20\"><path d=\"M1 1v15l4-3.6 2.6 6 2.4-1-2.6-5.9H13z\" fill=\"#fff\" stroke=\"#000\"/></svg>"],"menuHover.card":[194,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:6px;top:36px;width:46px;height:24px;border-radius:5px;background:#1d1d1d\"></div><div style=\"position:absolute;left:14px;top:41px;color:#ecebe6;font:600 11.5px/14px var(--font,sans-serif)\">Home</div><div style=\"position:absolute;left:58px;top:36px;width:54px;height:24px;border-radius:5px;background:#161616\"></div><div style=\"position:absolute;left:66px;top:41px;color:#c8a96a;font:600 11.5px/14px var(--font,sans-serif)\">Movies</div><div style=\"position:absolute;left:128px;top:41px;color:#8f8e89;font:600 11.5px/14px var(--font,sans-serif)\">Forums</div><svg style=\"position:absolute;left:92px;top:57px\" width=\"10\" height=\"14\" viewBox=\"0 0 14 20\"><path d=\"M1 1v15l4-3.6 2.6 6 2.4-1-2.6-5.9H13z\" fill=\"#fff\" stroke=\"#000\"/></svg>"],"openTorrents.raised":[262,96,"<div style=\"position:absolute;inset:0;background:#050505\"></div><div style=\"position:absolute;left:14px;top:12px;width:234px;height:34px;background:#0c0c0c\"></div><div style=\"position:absolute;left:14px;top:12px;width:234px;height:11px;background:#1c1c1c\"></div><div style=\"position:absolute;left:21px;top:16px;width:22px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:47px;top:16px;width:16px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:67px;top:16px;width:28px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:222px;top:16px;width:18px;height:4px;border-radius:2px;background:#55544f\"></div><div style=\"position:absolute;left:19px;top:27px;width:224px;height:15px;box-sizing:border-box;border:1px solid #232323;border-radius:3px\"></div><div style=\"position:absolute;left:26px;top:32px;width:90px;height:4px;border-radius:2px;background:#3a3a38\"></div><div style=\"position:absolute;left:14px;top:54px;width:234px;height:34px;background:#0c0c0c\"></div><div style=\"position:absolute;left:14px;top:54px;width:234px;height:11px;background:#1c1c1c\"></div><div style=\"position:absolute;left:21px;top:58px;width:22px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:47px;top:58px;width:16px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:67px;top:58px;width:28px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:222px;top:58px;width:18px;height:4px;border-radius:2px;background:#55544f\"></div><div style=\"position:absolute;left:19px;top:69px;width:224px;height:15px;box-sizing:border-box;border:1px solid #232323;border-radius:3px\"></div><div style=\"position:absolute;left:26px;top:74px;width:90px;height:4px;border-radius:2px;background:#3a3a38\"></div>"],"openTorrents.rail":[262,96,"<div style=\"position:absolute;inset:0;background:#050505\"></div><div style=\"position:absolute;left:14px;top:12px;width:234px;height:34px;background:#0c0c0c\"></div><div style=\"position:absolute;left:14px;top:12px;width:234px;height:11px;background:#171717\"></div><div style=\"position:absolute;left:21px;top:16px;width:22px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:47px;top:16px;width:16px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:67px;top:16px;width:28px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:222px;top:16px;width:18px;height:4px;border-radius:2px;background:#55544f\"></div><div style=\"position:absolute;left:14px;top:34px;width:234px;height:1px;background:#202020\"></div><div style=\"position:absolute;left:21px;top:27px;width:70px;height:4px;border-radius:2px;background:#3a3a38\"></div><div style=\"position:absolute;left:21px;top:39px;width:104px;height:4px;border-radius:2px;background:#3a3a38\"></div><div style=\"position:absolute;left:14px;top:12px;width:2px;height:34px;background:#c8a96a\"></div><div style=\"position:absolute;left:14px;top:54px;width:234px;height:34px;background:#0c0c0c\"></div><div style=\"position:absolute;left:14px;top:54px;width:234px;height:11px;background:#171717\"></div><div style=\"position:absolute;left:21px;top:58px;width:22px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:47px;top:58px;width:16px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:67px;top:58px;width:28px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:222px;top:58px;width:18px;height:4px;border-radius:2px;background:#55544f\"></div><div style=\"position:absolute;left:14px;top:76px;width:234px;height:1px;background:#202020\"></div><div style=\"position:absolute;left:21px;top:69px;width:70px;height:4px;border-radius:2px;background:#3a3a38\"></div><div style=\"position:absolute;left:21px;top:81px;width:104px;height:4px;border-radius:2px;background:#3a3a38\"></div><div style=\"position:absolute;left:14px;top:54px;width:2px;height:34px;background:#c8a96a\"></div>"],"openTorrents.mark":[262,96,"<div style=\"position:absolute;inset:0;background:#050505\"></div><div style=\"position:absolute;left:14px;top:12px;width:234px;height:34px;background:#0c0c0c\"></div><div style=\"position:absolute;left:14px;top:12px;width:234px;height:11px;background:#171717\"></div><div style=\"position:absolute;left:21px;top:16px;width:22px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:47px;top:16px;width:16px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:67px;top:16px;width:28px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:222px;top:16px;width:18px;height:4px;border-radius:2px;background:#55544f\"></div><div style=\"position:absolute;left:14px;top:34px;width:234px;height:1px;background:#202020\"></div><div style=\"position:absolute;left:21px;top:27px;width:70px;height:4px;border-radius:2px;background:#3a3a38\"></div><div style=\"position:absolute;left:21px;top:39px;width:104px;height:4px;border-radius:2px;background:#3a3a38\"></div><div style=\"position:absolute;left:14px;top:12px;width:3px;height:11px;background:#c8a96a\"></div><div style=\"position:absolute;left:14px;top:23px;width:1px;height:23px;background:rgba(200,169,106,.35)\"></div><div style=\"position:absolute;left:14px;top:54px;width:234px;height:34px;background:#0c0c0c\"></div><div style=\"position:absolute;left:14px;top:54px;width:234px;height:11px;background:#171717\"></div><div style=\"position:absolute;left:21px;top:58px;width:22px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:47px;top:58px;width:16px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:67px;top:58px;width:28px;height:4px;border-radius:2px;background:#8b8a85\"></div><div style=\"position:absolute;left:222px;top:58px;width:18px;height:4px;border-radius:2px;background:#55544f\"></div><div style=\"position:absolute;left:14px;top:76px;width:234px;height:1px;background:#202020\"></div><div style=\"position:absolute;left:21px;top:69px;width:70px;height:4px;border-radius:2px;background:#3a3a38\"></div><div style=\"position:absolute;left:21px;top:81px;width:104px;height:4px;border-radius:2px;background:#3a3a38\"></div><div style=\"position:absolute;left:14px;top:54px;width:3px;height:11px;background:#c8a96a\"></div><div style=\"position:absolute;left:14px;top:65px;width:1px;height:23px;background:rgba(200,169,106,.35)\"></div>"],"postLinks.thick":[194,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:26px;width:166px;color:#ecebe6;font:500 10.5px/2.1 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"color:#c8a96a;text-decoration:underline 1.5px rgba(200,169,106,0.36);text-underline-offset:3px\">consectetur elit</span> sed do.</div>"],"postLinks.full":[194,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:26px;width:166px;color:#ecebe6;font:500 10.5px/2.1 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"color:#c8a96a;text-decoration:underline 1px #c8a96a;text-underline-offset:2px\">consectetur elit</span> sed do.</div>"],"postLinks.dashed":[194,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:26px;width:166px;color:#ecebe6;font:500 10.5px/2.1 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"color:#c8a96a;text-decoration:underline dashed 1px rgba(200,169,106,0.75);text-underline-offset:2px\">consectetur elit</span> sed do.</div>"],"postLinks.tinted":[194,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:26px;width:166px;color:#ecebe6;font:500 10.5px/2.1 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"color:#c8a96a;padding:1px 3px;border-radius:3px;background:rgba(200,169,106,0.12);text-decoration:underline 1px rgba(200,169,106,0.5);text-underline-offset:2px\">consectetur elit</span> sed do.</div>"],"selection.faint":[262,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:26px;width:234px;color:#ecebe6;font:500 10.5px/2.1 var(--font,sans-serif)\">Lorem ipsum <span style=\"padding:2px 0;background:rgba(200,169,106,0.2)\">dolor sit amet, <span style=\"color:#c8a96a;text-decoration:underline 1.5px rgba(200,169,106,0.4);text-underline-offset:3px\">consectetur</span> elit</span> sed do eiusmod tempor.</div>"],"selection.black":[262,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:26px;width:234px;color:#ecebe6;font:500 10.5px/2.1 var(--font,sans-serif)\">Lorem ipsum <span style=\"padding:2px 0;background:#c8a96a;color:#0a0a0a\">dolor sit amet, <span style=\"color:#0a0a0a;text-decoration:underline 1.5px #0a0a0a;text-underline-offset:3px\">consectetur</span> elit</span> sed do eiusmod tempor.</div>"],"selection.smoke":[262,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:26px;width:234px;color:#ecebe6;font:500 10.5px/2.1 var(--font,sans-serif)\">Lorem ipsum <span style=\"padding:2px 0;background:rgba(236,235,230,.2)\">dolor sit amet, <span style=\"color:#c8a96a;text-decoration:underline 1.5px rgba(200,169,106,0.4);text-underline-offset:3px\">consectetur</span> elit</span> sed do eiusmod tempor.</div>"],"logoHover.run":[232, 96, "<div style=\"display:flex;align-items:center;justify-content:center;gap:12px;width:100%;height:100%;\"><svg viewBox=\"0 0 64 64\" width=\"46\" height=\"46\"><defs><linearGradient id=\"lmp-b\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e3cb93\"/><stop offset=\".55\" stop-color=\"#c8a96a\"/><stop offset=\"1\" stop-color=\"#9c7f45\"/></linearGradient><clipPath id=\"lmp-c\"><rect x=\"2\" y=\"2\" width=\"60\" height=\"60\" rx=\"12\"/></clipPath></defs><rect width=\"64\" height=\"64\" rx=\"14\" fill=\"#0b0b0b\"/><rect x=\"1\" y=\"1\" width=\"62\" height=\"62\" rx=\"13\" fill=\"none\" stroke=\"#2a2a2a\" stroke-width=\"2\"/><g fill=\"#5d4f31\" clip-path=\"url(#lmp-c)\"><g transform=\"translate(0 6.6)\"><rect x=\"6\" y=\"-17.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"-17.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"-4.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"-4.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"9\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"9\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"22.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"22.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"35.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"35.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"49\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"49\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"62.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"62.33\" width=\"5\" height=\"6\" rx=\"1.5\"/></g></g><path fill=\"url(#lmp-b)\" fill-rule=\"evenodd\" d=\"M20 13h14.5C42.5 13 48 18.2 48 25.5S42.5 38 34.5 38H28v13h-8zM28 20.5v10h6.2c3.1 0 5.3-2.1 5.3-5s-2.2-5-5.3-5z\"/></svg><span style=\"color:var(--muted,#9a9994);font:500 11px/1.2 inherit;white-space:nowrap;\">Keeps Moving</span></div>"],"logoHover.step":[232, 96, "<div style=\"display:flex;align-items:center;justify-content:center;gap:12px;width:100%;height:100%;\"><svg viewBox=\"0 0 64 64\" width=\"46\" height=\"46\"><defs><linearGradient id=\"lmp-b\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e3cb93\"/><stop offset=\".55\" stop-color=\"#c8a96a\"/><stop offset=\"1\" stop-color=\"#9c7f45\"/></linearGradient><clipPath id=\"lmp-c\"><rect x=\"2\" y=\"2\" width=\"60\" height=\"60\" rx=\"12\"/></clipPath></defs><rect width=\"64\" height=\"64\" rx=\"14\" fill=\"#0b0b0b\"/><rect x=\"1\" y=\"1\" width=\"62\" height=\"62\" rx=\"13\" fill=\"none\" stroke=\"#2a2a2a\" stroke-width=\"2\"/><g fill=\"#5d4f31\" clip-path=\"url(#lmp-c)\"><g transform=\"translate(0 13.33)\"><rect x=\"6\" y=\"-17.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"-17.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"-4.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"-4.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"9\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"9\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"22.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"22.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"35.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"35.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"49\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"49\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"62.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"62.33\" width=\"5\" height=\"6\" rx=\"1.5\"/></g></g><path fill=\"url(#lmp-b)\" fill-rule=\"evenodd\" d=\"M20 13h14.5C42.5 13 48 18.2 48 25.5S42.5 38 34.5 38H28v13h-8zM28 20.5v10h6.2c3.1 0 5.3-2.1 5.3-5s-2.2-5-5.3-5z\"/></svg><span style=\"color:var(--muted,#9a9994);font:500 11px/1.2 inherit;white-space:nowrap;\">Moves Once</span></div>"],"logoHover.glow":[232, 96, "<div style=\"display:flex;align-items:center;justify-content:center;gap:12px;width:100%;height:100%;\"><svg viewBox=\"0 0 64 64\" width=\"46\" height=\"46\"><defs><linearGradient id=\"lmp-b\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e3cb93\"/><stop offset=\".55\" stop-color=\"#c8a96a\"/><stop offset=\"1\" stop-color=\"#9c7f45\"/></linearGradient><clipPath id=\"lmp-c\"><rect x=\"2\" y=\"2\" width=\"60\" height=\"60\" rx=\"12\"/></clipPath></defs><rect width=\"64\" height=\"64\" rx=\"14\" fill=\"#0b0b0b\"/><rect x=\"1\" y=\"1\" width=\"62\" height=\"62\" rx=\"13\" fill=\"none\" stroke=\"#2a2a2a\" stroke-width=\"2\"/><g fill=\"#a48b55\" clip-path=\"url(#lmp-c)\"><g transform=\"translate(0 0)\"><rect x=\"6\" y=\"-17.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"-17.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"-4.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"-4.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"9\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"9\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"22.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"22.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"35.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"35.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"49\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"49\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"62.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"62.33\" width=\"5\" height=\"6\" rx=\"1.5\"/></g></g><path fill=\"url(#lmp-b)\" fill-rule=\"evenodd\" d=\"M20 13h14.5C42.5 13 48 18.2 48 25.5S42.5 38 34.5 38H28v13h-8zM28 20.5v10h6.2c3.1 0 5.3-2.1 5.3-5s-2.2-5-5.3-5z\"/></svg><span style=\"color:var(--muted,#9a9994);font:500 11px/1.2 inherit;white-space:nowrap;\">Lights Up</span></div>"],"logoHover.none":[232, 96, "<div style=\"display:flex;align-items:center;justify-content:center;gap:12px;width:100%;height:100%;\"><svg viewBox=\"0 0 64 64\" width=\"46\" height=\"46\"><defs><linearGradient id=\"lmp-b\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e3cb93\"/><stop offset=\".55\" stop-color=\"#c8a96a\"/><stop offset=\"1\" stop-color=\"#9c7f45\"/></linearGradient><clipPath id=\"lmp-c\"><rect x=\"2\" y=\"2\" width=\"60\" height=\"60\" rx=\"12\"/></clipPath></defs><rect width=\"64\" height=\"64\" rx=\"14\" fill=\"#0b0b0b\"/><rect x=\"1\" y=\"1\" width=\"62\" height=\"62\" rx=\"13\" fill=\"none\" stroke=\"#2a2a2a\" stroke-width=\"2\"/><g fill=\"#1f1f1f\" clip-path=\"url(#lmp-c)\"><g transform=\"translate(0 0)\"><rect x=\"6\" y=\"-17.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"-17.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"-4.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"-4.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"9\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"9\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"22.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"22.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"35.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"35.67\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"49\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"49\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"6\" y=\"62.33\" width=\"5\" height=\"6\" rx=\"1.5\"/><rect x=\"53\" y=\"62.33\" width=\"5\" height=\"6\" rx=\"1.5\"/></g></g><path fill=\"url(#lmp-b)\" fill-rule=\"evenodd\" d=\"M20 13h14.5C42.5 13 48 18.2 48 25.5S42.5 38 34.5 38H28v13h-8zM28 20.5v10h6.2c3.1 0 5.3-2.1 5.3-5s-2.2-5-5.3-5z\"/></svg><span style=\"color:var(--muted,#9a9994);font:500 11px/1.2 inherit;white-space:nowrap;\">Stays Still</span></div>"],"commentAvatar.small":[232, 96, "<div style=\"position:absolute;left:0px;top:0px;width:232px;height:96px;background:#0d0d0d\"></div><div style=\"position:absolute;left:8px;top:8px;width:216px;height:26px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:14px;width:14px;height:14px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:34px;top:8px;width:1px;height:26px;background:#262626\"></div><div style=\"position:absolute;left:41px;top:15px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:41px;top:26px;width:118px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:8px;top:40px;width:216px;height:26px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:46px;width:14px;height:14px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:34px;top:40px;width:1px;height:26px;background:#262626\"></div><div style=\"position:absolute;left:41px;top:47px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:41px;top:58px;width:118px;height:4px;background:#3a3a3a;border-radius:2px\"></div>"],"commentAvatar.medium":[232, 96, "<div style=\"position:absolute;left:0px;top:0px;width:232px;height:96px;background:#0d0d0d\"></div><div style=\"position:absolute;left:8px;top:8px;width:216px;height:32px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:14px;width:20px;height:20px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:40px;top:8px;width:1px;height:32px;background:#262626\"></div><div style=\"position:absolute;left:47px;top:15px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:47px;top:26px;width:118px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:47px;top:34px;width:84px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:8px;top:46px;width:216px;height:32px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:52px;width:20px;height:20px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:40px;top:46px;width:1px;height:32px;background:#262626\"></div><div style=\"position:absolute;left:47px;top:53px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:47px;top:64px;width:118px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:47px;top:72px;width:84px;height:4px;background:#3a3a3a;border-radius:2px\"></div>"],"commentAvatar.large":[232, 96, "<div style=\"position:absolute;left:0px;top:0px;width:232px;height:96px;background:#0d0d0d\"></div><div style=\"position:absolute;left:8px;top:8px;width:216px;height:38px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:14px;width:26px;height:26px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:46px;top:8px;width:1px;height:38px;background:#262626\"></div><div style=\"position:absolute;left:53px;top:15px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:53px;top:26px;width:118px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:53px;top:34px;width:84px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:8px;top:52px;width:216px;height:38px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:58px;width:26px;height:26px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:46px;top:52px;width:1px;height:38px;background:#262626\"></div><div style=\"position:absolute;left:53px;top:59px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:53px;top:70px;width:118px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:53px;top:78px;width:84px;height:4px;background:#3a3a3a;border-radius:2px\"></div>"],"crumbStyle.bar":[460, 64, "<div style=\"display:flex;align-items:center;width:100%;height:100%;padding:0 22px;box-sizing:border-box;\"><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:13.5px;font-weight:500;\">Forums</span><span style=\"margin:0 9px;font-size:14px;line-height:1;color:var(--faint,#62615d);\">›</span><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:13.5px;font-weight:500;\">Sandbox</span><span style=\"align-self:center;width:3px;height:26px;margin:0 12px 0 14px;border-radius:2px;background:var(--accent,#c8a96a);\"></span><b style=\"font-family:inherit;white-space:nowrap;font-size:22px;font-weight:700;color:var(--text,#ecebe6);\">Thread Title</b></div>"],"crumbStyle.capsule":[460, 64, "<div style=\"display:flex;align-items:center;width:100%;height:100%;padding:0 22px;box-sizing:border-box;\"><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);display:inline-flex;align-items:center;height:28px;padding:0 12px;border:1px solid var(--hairline,rgba(255,255,255,.075));background:rgba(255,255,255,.02);font-size:12.5px;font-weight:600;border-radius:4px 0 0 4px;\">Forums</span><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);display:inline-flex;align-items:center;height:28px;padding:0 12px;border:1px solid var(--hairline,rgba(255,255,255,.075));background:rgba(255,255,255,.02);font-size:12.5px;font-weight:600;border-left-width:0;border-radius:0 4px 4px 0;\">Sandbox</span><b style=\"font-family:inherit;white-space:nowrap;font-size:22px;font-weight:700;color:var(--text,#ecebe6);margin-left:14px;\">Thread Title</b></div>"],"crumbStyle.caps":[460, 64, "<div style=\"display:flex;align-items:center;width:100%;height:100%;padding:0 22px;box-sizing:border-box;align-items:baseline;padding-top:17px;\"><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:11.5px;font-weight:600;letter-spacing:.13em;text-transform:uppercase;\">Forums</span><span style=\"margin:0 9px;font-size:14px;line-height:1;color:var(--faint,#62615d);\">›</span><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:11.5px;font-weight:600;letter-spacing:.13em;text-transform:uppercase;\">Sandbox</span><span style=\"margin:0 14px 0 12px;font-size:14px;color:var(--border-strong,#333);\">—</span><b style=\"font-family:inherit;white-space:nowrap;font-size:22px;font-weight:700;color:var(--text,#ecebe6);\">Thread Title</b></div>"],"crumbStyle.title":[460, 64, "<div style=\"display:flex;align-items:center;width:100%;height:100%;padding:0 22px;box-sizing:border-box;\"><b style=\"font-family:inherit;white-space:nowrap;font-size:22px;font-weight:700;color:var(--text,#ecebe6);margin-right:auto;\">Thread Title</b><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:12.5px;font-weight:500;\">Forums</span><span style=\"margin:0 9px;font-size:14px;line-height:1;color:var(--faint,#62615d);\">›</span><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:12.5px;font-weight:500;\">Sandbox</span></div>"],"crumbStyle.underline":[460, 64, "<div style=\"display:flex;align-items:center;width:100%;height:100%;padding:0 22px;box-sizing:border-box;\"><div style=\"display:flex;align-items:center;width:100%;padding-bottom:10px;border-bottom:1px solid var(--hairline,rgba(255,255,255,.075));\"><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:13.5px;font-weight:500;\">Forums</span><span style=\"margin:0 9px;font-size:14px;line-height:1;color:var(--faint,#62615d);\">›</span><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:13.5px;font-weight:500;\">Sandbox</span><span style=\"margin:0 9px;font-size:14px;line-height:1;color:var(--faint,#62615d);\">›</span><b style=\"font-family:inherit;white-space:nowrap;font-size:22px;font-weight:700;color:var(--text,#ecebe6);margin-bottom:-11px;padding-bottom:9px;border-bottom:2px solid var(--accent,#c8a96a);\">Thread Title</b></div></div>"],"crumbStyle.classic":[460, 64, "<div style=\"display:flex;align-items:center;width:100%;height:100%;padding:0 22px;box-sizing:border-box;\"><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:16px;font-weight:500;\">Forums</span><span style=\"margin:0 10px;font-size:16px;color:var(--faint,#62615d);\">/</span><span style=\"font-family:inherit;white-space:nowrap;color:var(--muted,#9a9994);font-size:16px;font-weight:500;\">Sandbox</span><span style=\"margin:0 10px;font-size:16px;color:var(--faint,#62615d);\">/</span><b style=\"font-family:inherit;white-space:nowrap;font-size:22px;font-weight:700;color:var(--text,#ecebe6);\">Thread Title</b></div>"],"header.scope":[1120,56,"<div class=\"cm-hd\"><div class=\"cm-lk cm-lk--account\"><span class=\"cm-acc\">{{person cm-br}}<b>Username</b><i></i><u>{{pencil}}</u><u>{{door-exit}}</u></span></div><div class=\"cm-sf\"><span class=\"cm-sc2\">{{film cm-br}}<b>Movies</b>{{chevron-down}}</span>{{magnifier}}<span>Search movies…</span><kbd>/</kbd></div><div class=\"cm-ri\"><span class=cm-new>{{inbox}}</span><span>{{bell}}</span><span>{{dots}}</span></div></div>"],"header.unified":[1120,56,"<div class=\"cm-hd\"><div class=\"cm-lk cm-lk--account\"><span class=\"cm-acc\">{{person cm-br}}<b>Username</b><i></i><u>{{pencil}}</u><u>{{door-exit}}</u></span></div><div class=\"cm-sf\">{{magnifier}}<span>Search movies…</span><kbd>/</kbd><div class=\"cm-tb\"><span class=cm-on>Movies</span><span>People</span><span>Collections</span><span>Requests</span><span>Forums</span><span>Log</span><span>Users</span></div></div><div class=\"cm-ri\"><span class=cm-new>{{inbox}}</span><span>{{bell}}</span><span>{{dots}}</span></div></div>"],"header.strip":[1120,56,"<div class=\"cm-hd\"><div class=\"cm-lk cm-lk--account\"><span class=\"cm-acc\">{{person cm-br}}<b>Username</b><i></i><u>{{pencil}}</u><u>{{door-exit}}</u></span></div><div class=\"cm-sf cm-sf--strip\"><div class=\"cm-tb cm-tb--i\"><span class=cm-on>{{film cm-br}}<b>Movies</b></span><span>{{person}}</span><span>{{stack}}</span><span>{{megaphone}}</span><span>{{chat-bubbles}}</span><span>{{list}}</span><span>{{people}}</span></div><i></i>{{magnifier}}<span>Search movies…</span><kbd>/</kbd></div><div class=\"cm-ri\"><span class=cm-new>{{inbox}}</span><span>{{bell}}</span><span>{{dots}}</span></div></div>"],"header.classic":[1120,56,"<div class=\"cm-hd\"><div class=\"cm-lk cm-lk--account\"><span class=\"cm-acc\">{{person cm-br}}<b>Username</b><i></i><u>{{pencil}}</u><u>{{door-exit}}</u></span></div><div class=\"cm-bx\"><span>{{film}}Movies</span><span>{{person}}People</span><span>{{stack}}Collections</span><span>{{megaphone}}Requests</span><span>{{chat-bubbles}}Forums</span><span>{{list}}Log</span><span>{{people}}Users</span></div><div class=\"cm-ri\"><span class=cm-new>{{inbox}}</span><span>{{bell}}</span><span>{{dots}}</span></div></div>"],"headerLinks.even":[600,110,"<div style=\"display:grid;grid-template-columns:1fr 150px 1fr;gap:18px;align-items:center;height:100%;padding:0 12px\"><div style=\"display:flex;justify-content:space-evenly;gap:0\"><span class=\"cm-b\">Username</span><span class=\"cm-b\">Upload</span><span class=\"cm-b\">Invite</span></div><div class=\"cm-f\" style=\"width:140px;height:26px\"><span class=\"cm-sc\" style=\"font-size:11px\">Movies <svg width=\"9\" height=\"9\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 9l6 6 6-6\"/></svg></span><span style=\"font-size:11px\">Search…</span></div><div style=\"display:flex;justify-content:space-evenly;gap:0\"><span class=\"cm-mu\">Inbox</span><span class=\"cm-mu\">Posts</span><span class=\"cm-mu\">More ▾</span></div></div>"],"headerLinks.edges":[600,110,"<div style=\"display:grid;grid-template-columns:1fr 150px 1fr;gap:18px;align-items:center;height:100%;padding:0 12px\"><div style=\"display:flex;justify-content:space-between;gap:0\"><span class=\"cm-b\">Username</span><span class=\"cm-b\">Upload</span><span class=\"cm-b\">Invite</span></div><div class=\"cm-f\" style=\"width:140px;height:26px\"><span class=\"cm-sc\" style=\"font-size:11px\">Movies <svg width=\"9\" height=\"9\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 9l6 6 6-6\"/></svg></span><span style=\"font-size:11px\">Search…</span></div><div style=\"display:flex;justify-content:space-between;gap:0\"><span class=\"cm-mu\">Inbox</span><span class=\"cm-mu\">Posts</span><span class=\"cm-mu\">More ▾</span></div></div>"],"headerLinks.split":[600,110,"<div style=\"display:grid;grid-template-columns:1fr 150px 1fr;gap:18px;align-items:center;height:100%;padding:0 12px\"><div style=\"display:flex;justify-content:flex-start;gap:6px\"><span class=\"cm-b\">Username</span><span class=\"cm-b\">Upload</span><span class=\"cm-b\">Invite</span></div><div class=\"cm-f\" style=\"width:140px;height:26px\"><span class=\"cm-sc\" style=\"font-size:11px\">Movies <svg width=\"9\" height=\"9\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 9l6 6 6-6\"/></svg></span><span style=\"font-size:11px\">Search…</span></div><div style=\"display:flex;justify-content:flex-end;gap:6px\"><span class=\"cm-mu\">Inbox</span><span class=\"cm-mu\">Posts</span><span class=\"cm-mu\">More ▾</span></div></div>"],"advanced.drawer":[400,202,"<div style=\"height:100%;display:flex;flex-direction:column;justify-content:center\"><div style=\"padding:12px;display:grid;gap:9px\">\n<div style=\"display:flex;gap:7px\"><div class=\"cm-f cm-on\" style=\"flex:1;height:30px;color:#9b9a95\"><svg width=\"12\" height=\"12\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\"/></svg>Movie name or IMDb link</div><div class=\"cm-f\" style=\"width:56px;height:30px\">Year</div><div class=\"cm-btn\" style=\"height:30px\">Filter</div></div>\n<div style=\"display:flex;gap:5px;align-items:center\"><span class=\"cm-chip cm-on\"><svg width=\"9\" height=\"9\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>Feature Film</span><span class=\"cm-chip\">Short Film</span><span class=\"cm-chip\">Miniseries</span><span style=\"flex:1\"></span><span class=\"cm-gb cm-on\"><svg width=\"10\" height=\"10\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 7h9M17 7h3M4 17h3M11 17h9\"/><circle cx=\"15\" cy=\"7\" r=\"2\"/><circle cx=\"9\" cy=\"17\" r=\"2\"/></svg>Filters <span class=\"cm-n\">2</span></span></div>\n<div style=\"border-top:1px solid #ffffff14;padding-top:9px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px\">\n<div><div class=\"cm-lb\">Director</div><div class=\"cm-inp\" style=\"margin-top:4px\">Any director</div></div><div><div class=\"cm-lb\">Codec</div><div class=\"cm-sel\" style=\"margin-top:4px\">Any</div></div><div><div class=\"cm-lb\">Resolution</div><div class=\"cm-sel\" style=\"margin-top:4px\">2160p</div></div><div><div class=\"cm-lb\">Source</div><div class=\"cm-sel\" style=\"margin-top:4px\">Any</div></div><div><div class=\"cm-lb\">IMDb</div><div class=\"cm-inp\" style=\"margin-top:4px\">7.0 · Min votes</div></div><div><div class=\"cm-lb\">Tags</div><div class=\"cm-inp\" style=\"margin-top:4px\">drama</div></div></div></div></div>"],"advanced.sections":[400,202,"<div style=\"height:100%;display:flex;flex-direction:column;justify-content:center\"><div style=\"display:flex;align-items:center;gap:6px;padding:8px 12px;border-bottom:1px solid #ffffff14;font:600 9px var(--font,sans-serif);letter-spacing:.14em\"><span class=\"cm-br\"><svg width=\"10\" height=\"10\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 7h9M17 7h3M4 17h3M11 17h9\"/><circle cx=\"15\" cy=\"7\" r=\"2\"/><circle cx=\"9\" cy=\"17\" r=\"2\"/></svg></span>SEARCH MOVIES</div><div style=\"display:grid;grid-template-columns:52px 1fr;align-items:center;padding:7px 12px;border-bottom:1px solid #ffffff14\"><span class=\"cm-lb\">Find</span><div style=\"display:flex;gap:6px\"><div class=\"cm-inp\" style=\"flex:2\"><svg width=\"10\" height=\"10\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\"/></svg>&nbsp;Movie name</div><div class=\"cm-inp\" style=\"width:44px\">Year</div><div class=\"cm-inp\" style=\"flex:1\">Director</div></div></div><div style=\"display:grid;grid-template-columns:52px 1fr;align-items:center;padding:7px 12px;border-bottom:1px solid #ffffff14\"><span class=\"cm-lb\">Format</span><div style=\"display:flex;gap:6px\"><div class=\"cm-sel\" style=\"flex:1\">Container ▾</div><div class=\"cm-sel\" style=\"flex:1\">Codec ▾</div><div class=\"cm-sel\" style=\"flex:1\">Source ▾</div></div></div><div style=\"display:grid;grid-template-columns:52px 1fr;align-items:center;padding:7px 12px;border-bottom:1px solid #ffffff14\"><span class=\"cm-lb\">Ratings</span><div style=\"display:flex;gap:6px\"><div class=\"cm-pair\" style=\"flex:1\"><span>IMDb</span><span>Min rating</span></div><div class=\"cm-pair\" style=\"flex:1\"><span>PTP</span><span>Min rating</span></div></div></div><div style=\"display:grid;grid-template-columns:52px 1fr;align-items:center;padding:7px 12px;border-bottom:1px solid #ffffff14\"><span class=\"cm-lb\">Type</span><div style=\"display:flex;gap:6px\"><span class=\"cm-chip cm-on\"><svg width=\"9\" height=\"9\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>Feature Film</span><span class=\"cm-chip\">Short Film</span><span class=\"cm-chip\">Miniseries</span></div></div></div>"],"advanced.toolbar":[400,202,"<div style=\"height:100%;display:flex;flex-direction:column;justify-content:flex-start\"><div style=\"padding:12px;display:grid;gap:9px;position:relative\">\n<div style=\"display:flex;gap:5px\"><div class=\"cm-f\" style=\"flex:1;min-width:0;height:28px;white-space:nowrap\"><svg width=\"11\" height=\"11\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\"/></svg>Movie name</div><span class=\"cm-gb cm-on\" style=\"height:28px\">Format <span class=\"cm-n\">1</span></span><span class=\"cm-gb cm-on\" style=\"height:28px\">Ratings <span class=\"cm-n\">1</span></span><span class=\"cm-gb\" style=\"height:28px\">Tags</span><div class=\"cm-btn\" style=\"padding:0 9px\">Filter</div></div>\n<div style=\"display:flex;gap:5px\"><span class=\"cm-tok\">Resolution <b>2160p</b> ×</span></div>\n<div class=\"cm-menu\" style=\"left:150px;top:48px;width:190px;padding:9px;display:grid;gap:6px\"><div class=\"cm-lb\">IMDb</div><div class=\"cm-pair\"><span style=\"background:none;border:0;color:#ecebe6\">7.0</span><span style=\"border-left:1px solid #333\">Min votes</span></div><div class=\"cm-lb\">PTP</div><div class=\"cm-pair\"><span style=\"background:none;border:0\">Min rating</span><span style=\"border-left:1px solid #333\">Min votes</span></div><div style=\"display:flex;justify-content:flex-end;gap:6px;margin-top:2px\"><span class=\"cm-fa\" style=\"font-size:11px;align-self:center\">Clear</span><span class=\"cm-btn\" style=\"height:22px;font-size:10.5px\">Apply</span></div></div></div></div>"],"advanced.classic":[400,202,"<div style=\"height:100%;display:flex;flex-direction:column;justify-content:center\"><div style=\"padding:10px 12px;display:grid;gap:6px\"><div class=\"cm-fa\" style=\"font-size:10.5px\">[-] Search</div><div style=\"display:grid;grid-template-columns:2fr 1fr 1.3fr;gap:6px\"><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">Movie name or IMDb link</div><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">Year</div><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">Director</div></div><div style=\"display:grid;grid-template-columns:2fr 1fr 1.3fr;gap:6px\"><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">Language</div><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">IMDb rating</div><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">min. # of votes</div></div><div style=\"display:grid;grid-template-columns:2fr 1fr 1.3fr;gap:6px\"><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">Countries</div><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">◉ Any ○ All</div><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">MC rating</div></div><div style=\"display:grid;grid-template-columns:2fr 1fr 1.3fr;gap:6px\"><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">Container ▾</div><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">Codec ▾</div><div class=\"cm-inp\" style=\"height:20px;font-size:10px;border-color:#2a2a2a\">Source ▾</div></div><div style=\"display:flex;gap:6px;margin-top:2px\"><span class=\"cm-chip\" style=\"height:18px;font-size:10px\">☐ Feature Film</span><span class=\"cm-chip\" style=\"height:18px;font-size:10px\">☐ Short Film</span></div></div></div>"],"requests.sections":[540,184,"<div style=\"height:100%;display:flex;flex-direction:column;justify-content:center\"><div style=\"display:flex;align-items:center;gap:6px;padding:8px 12px;border-bottom:1px solid #ffffff14;font:600 9px var(--font,sans-serif);letter-spacing:.14em\"><span class=\"cm-br\"><svg width=\"10\" height=\"10\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\"/></svg></span>SEARCH REQUESTS<span style=\"margin-left:auto;letter-spacing:0;font:500 10px var(--font,sans-serif);color:#9b9a95\">0 Results</span></div><div style=\"display:grid;grid-template-columns:74px 1fr;align-items:center;padding:8px 12px;border-bottom:1px solid #ffffff14\"><span class=\"cm-lb\">Find</span><div style=\"display:flex;gap:5px\"><div class=\"cm-inp\" style=\"flex:1\"><svg width=\"10\" height=\"10\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\"/></svg>&nbsp;Title, director or IMDb</div><div class=\"cm-inp\" style=\"width:46px\">Year</div></div></div><div style=\"display:grid;grid-template-columns:74px 1fr;align-items:center;padding:6px 12px\"><span class=\"cm-lb\">Codec</span><div style=\"display:flex;gap:4px\"><span class=\"cm-chip cm-on\" style=\"height:20px;font-size:10px\"><svg width=\"8\" height=\"8\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>Any</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">x264</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">x265</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">H.265</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">BD50</span></div></div><div style=\"display:grid;grid-template-columns:74px 1fr;align-items:center;padding:6px 12px\"><span class=\"cm-lb\">Source</span><div style=\"display:flex;gap:4px\"><span class=\"cm-chip cm-on\" style=\"height:20px;font-size:10px\"><svg width=\"8\" height=\"8\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>Any</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">WEB</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">Blu-ray</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">DVD</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">HDTV</span></div></div><div style=\"display:grid;grid-template-columns:74px 1fr;align-items:center;padding:6px 12px\"><span class=\"cm-lb\">Resolution</span><div style=\"display:flex;gap:4px\"><span class=\"cm-chip cm-on\" style=\"height:20px;font-size:10px\"><svg width=\"8\" height=\"8\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>Any</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">720p</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">1080p</span><span class=\"cm-chip\" style=\"height:20px;font-size:10px\">2160p</span></div></div></div>"],"requests.grid":[540,184,"<div style=\"height:100%;display:flex;flex-direction:column;justify-content:center\"><div style=\"display:flex;gap:6px;padding:10px 12px;border-bottom:1px solid #ffffff14\"><div class=\"cm-f cm-on\" style=\"flex:1;height:28px;color:#9b9a95\"><svg width=\"11\" height=\"11\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\"/></svg>Title, director or IMDb link</div><div class=\"cm-f\" style=\"width:50px;height:28px\">Year</div><div class=\"cm-btn\">Search</div></div>\n<div style=\"display:grid;grid-template-columns:110px 1fr\"><div style=\"padding:8px 10px;border-right:1px solid #ffffff14;display:grid;gap:5px\"><div><div class=\"cm-lb\">Tags</div><div class=\"cm-inp\" style=\"height:19px;font-size:9.5px;margin-top:3px\">drama, thriller</div></div><div><div class=\"cm-lb\">Countries</div><div class=\"cm-inp\" style=\"height:19px;font-size:9.5px;margin-top:3px\">Any country</div></div><div><div class=\"cm-lb\">Bounty</div><div class=\"cm-inp\" style=\"height:19px;font-size:9.5px;margin-top:3px\">At least</div></div></div>\n<div style=\"padding:8px 10px;display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:start\"><div style=\"border:1px solid #ffffff14;border-radius:5px;padding:6px\"><div style=\"display:flex;justify-content:space-between;margin-bottom:5px\"><span class=\"cm-lb\">Codec</span><span style=\"font-size:9.5px;color:#62615d\">Any</span></div><div style=\"display:flex;flex-wrap:wrap;gap:3px\"><span class=\"cm-chip cm-on\" style=\"height:17px;font-size:9.5px;padding:0 5px\">Any</span><span class=\"cm-chip\" style=\"height:17px;font-size:9.5px;padding:0 5px\">x264</span><span class=\"cm-chip\" style=\"height:17px;font-size:9.5px;padding:0 5px\">x265</span></div></div><div style=\"border:1px solid #ffffff14;border-radius:5px;padding:6px\"><div style=\"display:flex;justify-content:space-between;margin-bottom:5px\"><span class=\"cm-lb\">Source</span><span style=\"font-size:9.5px;color:var(--accent)\">2 Selected</span></div><div style=\"display:flex;flex-wrap:wrap;gap:3px\"><span class=\"cm-chip\" style=\"height:17px;font-size:9.5px;padding:0 5px\">Any</span><span class=\"cm-chip cm-on\" style=\"height:17px;font-size:9.5px;padding:0 5px\">WEB</span><span class=\"cm-chip cm-on\" style=\"height:17px;font-size:9.5px;padding:0 5px\">Blu-ray</span></div></div><div style=\"border:1px solid #ffffff14;border-radius:5px;padding:6px\"><div style=\"display:flex;justify-content:space-between;margin-bottom:5px\"><span class=\"cm-lb\">Container</span><span style=\"font-size:9.5px;color:#62615d\">Any</span></div><div style=\"display:flex;flex-wrap:wrap;gap:3px\"><span class=\"cm-chip cm-on\" style=\"height:17px;font-size:9.5px;padding:0 5px\">Any</span><span class=\"cm-chip\" style=\"height:17px;font-size:9.5px;padding:0 5px\">MKV</span><span class=\"cm-chip\" style=\"height:17px;font-size:9.5px;padding:0 5px\">MP4</span></div></div><div style=\"border:1px solid #ffffff14;border-radius:5px;padding:6px\"><div style=\"display:flex;justify-content:space-between;margin-bottom:5px\"><span class=\"cm-lb\">Resolution</span><span style=\"font-size:9.5px;color:var(--accent)\">1 Selected</span></div><div style=\"display:flex;flex-wrap:wrap;gap:3px\"><span class=\"cm-chip\" style=\"height:17px;font-size:9.5px;padding:0 5px\">Any</span><span class=\"cm-chip\" style=\"height:17px;font-size:9.5px;padding:0 5px\">1080p</span><span class=\"cm-chip cm-on\" style=\"height:17px;font-size:9.5px;padding:0 5px\">2160p</span></div></div></div></div></div>"],"requests.classic":[540,184,"<div style=\"height:100%;display:flex;flex-direction:column;justify-content:center\"><div style=\"padding:10px 12px;display:grid;gap:7px\"><div style=\"display:flex;gap:6px\"><div class=\"cm-inp\" style=\"flex:1;height:20px;font-size:10px\">Search terms</div><div class=\"cm-inp\" style=\"width:60px;height:20px;font-size:10px\">Year</div></div><div style=\"display:flex;gap:6px;align-items:center;font-size:10px\"><span class=\"cm-mu\" style=\"width:62px;flex:none;text-align:right;white-space:nowrap\">Codec:</span><span class=\"cm-cb\"><i></i>Any</span><span class=\"cm-cb\"><i></i>XviD</span><span class=\"cm-cb\"><i></i>DivX</span><span class=\"cm-cb\"><i></i>H.264</span><span class=\"cm-cb\"><i></i>x264</span><span class=\"cm-cb\"><i></i>H.265</span></div><div style=\"display:flex;gap:6px;align-items:center;font-size:10px\"><span class=\"cm-mu\" style=\"width:62px;flex:none;text-align:right;white-space:nowrap\">Container:</span><span class=\"cm-cb\"><i></i>Any</span><span class=\"cm-cb\"><i></i>AVI</span><span class=\"cm-cb\"><i></i>MPG</span><span class=\"cm-cb\"><i></i>MKV</span><span class=\"cm-cb\"><i></i>MP4</span></div><div style=\"display:flex;gap:6px;align-items:center;font-size:10px\"><span class=\"cm-mu\" style=\"width:62px;flex:none;text-align:right;white-space:nowrap\">Source:</span><span class=\"cm-cb\"><i></i>Any</span><span class=\"cm-cb\"><i></i>VHS</span><span class=\"cm-cb\"><i></i>WEB</span><span class=\"cm-cb\"><i></i>DVD</span><span class=\"cm-cb\"><i></i>TV</span></div><div style=\"display:flex;gap:6px;align-items:center;font-size:10px\"><span class=\"cm-mu\" style=\"width:62px;flex:none;text-align:right;white-space:nowrap\">Resolution:</span><span class=\"cm-cb\"><i></i>Any</span><span class=\"cm-cb\"><i></i>NTSC</span><span class=\"cm-cb\"><i></i>PAL</span><span class=\"cm-cb\"><i></i>480p</span><span class=\"cm-cb\"><i></i>576p</span></div></div></div>"],"posters.muted":[262,96,"<div class=\"cm-w\" style=\"left:36px;top:12px;width:40px;height:60px;background:#7a3b2e;filter:grayscale(1) brightness(.85);\"></div><div class=\"cm-w\" style=\"left:86px;top:12px;width:40px;height:60px;background:#2e5a7a;filter:grayscale(1) brightness(.85);\"></div><div class=\"cm-w\" style=\"left:136px;top:12px;width:40px;height:60px;background:#6b6b2e;filter:grayscale(1) brightness(.85);\"></div><div class=\"cm-w\" style=\"left:186px;top:12px;width:40px;height:60px;background:#5a2e7a;filter:grayscale(1) brightness(.85);\"></div><div class=\"cm-wl\" style=\"left:36px;top:82px;width:120px\"></div>"],"posters.colour":[262,96,"<div class=\"cm-w\" style=\"left:36px;top:12px;width:40px;height:60px;background:#7a3b2e;\"></div><div class=\"cm-w\" style=\"left:86px;top:12px;width:40px;height:60px;background:#2e5a7a;\"></div><div class=\"cm-w\" style=\"left:136px;top:12px;width:40px;height:60px;background:#6b6b2e;\"></div><div class=\"cm-w\" style=\"left:186px;top:12px;width:40px;height:60px;background:#5a2e7a;\"></div><div class=\"cm-wl\" style=\"left:36px;top:82px;width:120px\"></div>"],"posters.dim":[262,96,"<div class=\"cm-w\" style=\"left:36px;top:12px;width:40px;height:60px;background:#7a3b2e;\"></div><div class=\"cm-w\" style=\"left:86px;top:12px;width:40px;height:60px;background:#2e5a7a;\"></div><div class=\"cm-w\" style=\"left:136px;top:12px;width:40px;height:60px;background:#6b6b2e;\"></div><div class=\"cm-w\" style=\"left:186px;top:12px;width:40px;height:60px;background:#5a2e7a;\"></div><div class=\"cm-wl\" style=\"left:36px;top:82px;width:120px\"></div><div style=\"position:absolute;inset:0;background:rgba(0,0,0,.35)\"></div>"],"density.comfortable":[121,96,"<div class=\"cm-wl\" style=\"left:14px;top:12px;width:90px;height:6px\"></div><div class=\"cm-wl\" style=\"left:14px;top:29px;width:70px;height:6px\"></div><div class=\"cm-wl\" style=\"left:14px;top:46px;width:82px;height:6px\"></div><div class=\"cm-wl\" style=\"left:14px;top:63px;width:62px;height:6px\"></div><div class=\"cm-wl\" style=\"left:14px;top:80px;width:88px;height:6px\"></div>"],"density.compact":[121,96,"<div class=\"cm-wl\" style=\"left:14px;top:13px;width:90px;height:4px\"></div><div class=\"cm-wl\" style=\"left:14px;top:24px;width:74px;height:4px\"></div><div class=\"cm-wl\" style=\"left:14px;top:35px;width:84px;height:4px\"></div><div class=\"cm-wl\" style=\"left:14px;top:46px;width:66px;height:4px\"></div><div class=\"cm-wl\" style=\"left:14px;top:57px;width:88px;height:4px\"></div><div class=\"cm-wl\" style=\"left:14px;top:68px;width:78px;height:4px\"></div><div class=\"cm-wl\" style=\"left:14px;top:79px;width:70px;height:4px\"></div>"],"corners.soft":[121,96,"<div class=\"cm-wf\" style=\"left:14px;top:22px;width:54px;height:52px;border-radius:6px\"></div><div class=\"cm-wf cm-wa\" style=\"left:76px;top:37px;width:31px;height:22px;border-radius:6px;border:0\"></div>"],"corners.sharp":[121,96,"<div class=\"cm-wf\" style=\"left:14px;top:22px;width:54px;height:52px;border-radius:1px\"></div><div class=\"cm-wf cm-wa\" style=\"left:76px;top:37px;width:31px;height:22px;border-radius:1px;border:0\"></div>"],"scrollbar.slab":[121,96,"<div class=\"cm-wl\" style=\"left:14px;top:18px;width:70px;height:5px\"></div><div class=\"cm-wl\" style=\"left:14px;top:31px;width:54px;height:5px\"></div><div class=\"cm-wl\" style=\"left:14px;top:44px;width:64px;height:5px\"></div><div class=\"cm-wl\" style=\"left:14px;top:57px;width:48px;height:5px\"></div><div class=\"cm-wl\" style=\"left:14px;top:70px;width:60px;height:5px\"></div><div style=\"position:absolute;left:94px;top:8px;width:16px;height:80px;border-left:1px solid #ffffff12\"></div><div style=\"position:absolute;left:98px;top:16px;width:8px;height:46px;border-radius:2px;background:color-mix(in srgb,var(--accent) 62%,transparent)\"></div>"],"scrollbar.pill":[121,96,"<div class=\"cm-wl\" style=\"left:14px;top:18px;width:70px;height:5px\"></div><div class=\"cm-wl\" style=\"left:14px;top:31px;width:54px;height:5px\"></div><div class=\"cm-wl\" style=\"left:14px;top:44px;width:64px;height:5px\"></div><div class=\"cm-wl\" style=\"left:14px;top:57px;width:48px;height:5px\"></div><div class=\"cm-wl\" style=\"left:14px;top:70px;width:60px;height:5px\"></div><div style=\"position:absolute;left:94px;top:8px;width:16px;height:80px;border-left:1px solid #ffffff12\"></div><div style=\"position:absolute;left:98px;top:16px;width:8px;height:46px;border-radius:4px;background:color-mix(in srgb,var(--accent) 62%,transparent)\"></div>"],"textSize.small":[194,96,"<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:11px\"><div style=\"font:700 14px/1 var(--font,sans-serif);color:#cfcfcf\">Aa</div><div style=\"width:64px;height:5px;border-radius:3px;background:#2e2e2e\"></div></div>"],"textSize.standard":[194,96,"<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px\"><div style=\"font:700 18px/1 var(--font,sans-serif);color:#cfcfcf\">Aa</div><div style=\"width:80px;height:5px;border-radius:3px;background:#2e2e2e\"></div></div>"],"textSize.large":[194,96,"<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:13px\"><div style=\"font:700 22px/1 var(--font,sans-serif);color:#cfcfcf\">Aa</div><div style=\"width:96px;height:5px;border-radius:3px;background:#2e2e2e\"></div></div>"],"textSize.larger":[194,96,"<div style=\"position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px\"><div style=\"font:700 26px/1 var(--font,sans-serif);color:#cfcfcf\">Aa</div><div style=\"width:112px;height:5px;border-radius:3px;background:#2e2e2e\"></div></div>"],"tagStyle.coloured":[262,96,"<div style=\"position:absolute;inset:0;display:flex;align-items:center;justify-content:center\"><div style=\"font:600 12px/1 var(--font,sans-serif);letter-spacing:.01em;white-space:nowrap\"><span style=\"color:#5aa9e6\">WEB-DL</span> <span style=\"color:#555\">/</span> <span style=\"color:#4cc38a\">HDR</span> <span style=\"color:#555\">/</span> <span style=\"color:#e8b545\">Remux</span> <span style=\"color:#555\">/</span> <span style=\"color:#b18cf2\">FraMeSToR</span></div></div>"],"tagStyle.pills":[262,96,"<div style=\"position:absolute;inset:0;display:flex;align-items:center;justify-content:center\"><div style=\"display:flex;gap:5px\"><span style=\"border:1px solid #5aa9e655;color:#5aa9e6;border-radius:4px;padding:4.5px 6px;text-box:trim-both cap alphabetic;font:600 10.5px/1 var(--font,sans-serif);white-space:nowrap\">WEB-DL</span><span style=\"border:1px solid #4cc38a55;color:#4cc38a;border-radius:4px;padding:4.5px 6px;text-box:trim-both cap alphabetic;font:600 10.5px/1 var(--font,sans-serif);white-space:nowrap\">HDR</span><span style=\"border:1px solid #e8b54555;color:#e8b545;border-radius:4px;padding:4.5px 6px;text-box:trim-both cap alphabetic;font:600 10.5px/1 var(--font,sans-serif);white-space:nowrap\">Remux</span><span style=\"border:1px solid #b18cf255;color:#b18cf2;border-radius:4px;padding:4.5px 6px;text-box:trim-both cap alphabetic;font:600 10.5px/1 var(--font,sans-serif);white-space:nowrap\">Group</span></div></div>"],"tagStyle.plain":[262,96,"<div style=\"position:absolute;inset:0;display:flex;align-items:center;justify-content:center\"><div style=\"font:600 12px/1 var(--font,sans-serif);letter-spacing:.01em;white-space:nowrap\"><span style=\"color:#9b9a95\">WEB-DL</span> <span style=\"color:#555\">/</span> <span style=\"color:#9b9a95\">HDR</span> <span style=\"color:#555\">/</span> <span style=\"color:#9b9a95\">Remux</span> <span style=\"color:#555\">/</span> <span style=\"color:#9b9a95\">FraMeSToR</span></div></div>"],"commentStyle.rail":[232,96,"<div style=\"position:absolute;left:0px;top:0px;width:232px;height:96px;background:#0d0d0d\"></div><div style=\"position:absolute;left:8px;top:8px;width:216px;height:38px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:14px;width:16px;height:16px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:36px;top:8px;width:1px;height:38px;background:#262626\"></div><div style=\"position:absolute;left:184px;top:8px;width:1px;height:38px;background:#262626\"></div><div style=\"position:absolute;left:42px;top:14px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:42px;top:25px;width:118px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:42px;top:33px;width:90px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:185px;top:9px;width:38px;height:36px;background:color-mix(in srgb,var(--accent) 12%,transparent);border-radius:0 4px 4px 0\"></div><div style=\"position:absolute;left:193px;top:20px;color:var(--accent);font:600 10px/1 var(--font,sans-serif);white-space:nowrap;font-weight:700\">0%</div><div style=\"position:absolute;left:8px;top:52px;width:216px;height:38px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:58px;width:16px;height:16px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:36px;top:52px;width:1px;height:38px;background:#262626\"></div><div style=\"position:absolute;left:184px;top:52px;width:1px;height:38px;background:#262626\"></div><div style=\"position:absolute;left:42px;top:58px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:42px;top:69px;width:118px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:42px;top:77px;width:90px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:190px;top:68px;color:#555;font:600 5px/1 var(--font,sans-serif);white-space:nowrap;\">NO VOTE</div>"],"commentStyle.badge":[232,96,"<div style=\"position:absolute;left:0px;top:0px;width:232px;height:96px;background:#0d0d0d\"></div><div style=\"position:absolute;left:8px;top:8px;width:216px;height:38px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:9px;top:9px;width:214px;height:16px;background:#161616;border-bottom:1px solid #262626\"></div><div style=\"position:absolute;left:13px;top:11px;width:12px;height:12px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:30px;top:14px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:62px;top:12px;width:30px;height:10px;border:1px solid color-mix(in srgb,var(--accent) 45%,transparent);border-radius:3px;background:color-mix(in srgb,var(--accent) 12%,transparent)\"></div><div style=\"position:absolute;left:66px;top:14px;color:var(--accent);font:600 5px/1 var(--font,sans-serif);white-space:nowrap;\">0% RATED</div><div style=\"position:absolute;left:30px;top:31px;width:170px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:30px;top:38px;width:120px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:8px;top:52px;width:216px;height:38px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:9px;top:53px;width:214px;height:16px;background:#161616;border-bottom:1px solid #262626\"></div><div style=\"position:absolute;left:13px;top:55px;width:12px;height:12px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:30px;top:58px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:30px;top:75px;width:170px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:30px;top:82px;width:120px;height:4px;background:#3a3a3a;border-radius:2px\"></div>"],"commentStyle.meter":[232,96,"<div style=\"position:absolute;left:0px;top:0px;width:232px;height:96px;background:#0d0d0d\"></div><div style=\"position:absolute;left:8px;top:8px;width:216px;height:40px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:13px;top:12px;width:11px;height:11px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:29px;top:14px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:13px;top:26px;width:206px;height:9px;border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);border-radius:3px;background:color-mix(in srgb,var(--accent) 7%,transparent)\"></div><div style=\"position:absolute;left:30px;top:29px;width:160px;height:3px;background:#2a2a2a;border-radius:2px\"></div><div style=\"position:absolute;left:196px;top:28px;color:var(--accent);font:600 5.5px/1 var(--font,sans-serif);white-space:nowrap;\">0%</div><div style=\"position:absolute;left:29px;top:39px;width:170px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:8px;top:52px;width:216px;height:30px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:13px;top:56px;width:11px;height:11px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:29px;top:58px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:29px;top:73px;width:170px;height:4px;background:#3a3a3a;border-radius:2px\"></div>"],"commentStyle.thread":[232,96,"<div style=\"position:absolute;left:0px;top:0px;width:232px;height:96px;background:#0d0d0d\"></div><div style=\"position:absolute;left:8px;top:8px;width:216px;height:34px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:14px;width:13px;height:13px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:32px;top:14px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:64px;top:13px;width:20px;height:9px;background:var(--accent);border-radius:3px\"></div><div style=\"position:absolute;left:68px;top:15px;color:#0a0a0a;font:600 5.5px/1 var(--font,sans-serif);white-space:nowrap;font-weight:700\">0%</div><div style=\"position:absolute;left:32px;top:25px;width:176px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:32px;top:32px;width:120px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:8px;top:52px;width:216px;height:34px;border:1px solid #262626;border-radius:5px;background:#111\"></div><div style=\"position:absolute;left:14px;top:58px;width:13px;height:13px;background:#2c2c2c;border-radius:3px\"></div><div style=\"position:absolute;left:32px;top:58px;color:#ecebe6;font:600 6.5px/1 var(--font,sans-serif);white-space:nowrap;\">Member</div><div style=\"position:absolute;left:32px;top:69px;width:176px;height:4px;background:#3a3a3a;border-radius:2px\"></div><div style=\"position:absolute;left:32px;top:76px;width:120px;height:4px;background:#3a3a3a;border-radius:2px\"></div>"],"cardHover.expand":[232,96,"<div style=\"position:absolute;inset:0;opacity:.45\"><div style=\"position:absolute;left:12px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:50px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:88px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:126px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:164px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:202px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:12px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:50px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:88px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:126px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:164px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:202px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div></div><div style=\"position:absolute;left:46px;top:4px;width:110px;height:56px;border-radius:3px;background:#141414;border:1px solid color-mix(in srgb,var(--accent) 55%,transparent);box-shadow:0 6px 14px #000c\"></div><div style=\"position:absolute;left:50px;top:8px;width:30px;height:48px;border-radius:3px;background:#4a4030;\"></div><div style=\"position:absolute;left:86px;top:12px;width:46px;height:4px;border-radius:2px;background:#ecebe6\"></div><div style=\"position:absolute;left:86px;top:20px;width:30px;height:4px;border-radius:2px;background:#3a3a3a\"></div><div style=\"position:absolute;left:86px;top:28px;width:62px;height:3px;border-radius:2px;background:#2e2e2e\"></div><div style=\"position:absolute;left:86px;top:33px;width:56px;height:3px;border-radius:2px;background:#2e2e2e\"></div><div style=\"position:absolute;left:86px;top:46px;width:16px;height:6px;border-radius:2px;background:var(--accent)\"></div><div style=\"position:absolute;left:105px;top:46px;width:16px;height:6px;border-radius:2px;background:#333\"></div>"],"cardHover.lift":[232,96,"<div style=\"position:absolute;left:12px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:50px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:88px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:126px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:164px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:202px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:12px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:50px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:88px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:126px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:164px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:202px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:84px;top:4px;width:38px;height:56px;border-radius:3px;background:#4a4030;border:1px solid color-mix(in srgb,var(--accent) 60%,transparent);box-shadow:0 6px 14px #000c;overflow:hidden\"></div><div style=\"position:absolute;left:85px;top:28px;width:36px;height:31px;border-radius:3px;background:#0d0d0d;\"></div><div style=\"position:absolute;left:88px;top:32px;width:24px;height:3px;border-radius:2px;background:#ecebe6\"></div><div style=\"position:absolute;left:88px;top:38px;width:18px;height:3px;border-radius:2px;background:#444\"></div><div style=\"position:absolute;left:88px;top:50px;width:9px;height:5px;border-radius:2px;background:var(--accent)\"></div><div style=\"position:absolute;left:99px;top:50px;width:9px;height:5px;border-radius:2px;background:#333\"></div><div style=\"position:absolute;left:110px;top:50px;width:9px;height:5px;border-radius:2px;background:#333\"></div>"],"cardHover.drawer":[232,96,"<div style=\"position:absolute;left:12px;top:6px;width:30px;height:30px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:50px;top:6px;width:30px;height:30px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:88px;top:6px;width:30px;height:30px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:126px;top:6px;width:30px;height:30px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:164px;top:6px;width:30px;height:30px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:202px;top:6px;width:30px;height:30px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:86px;top:4px;width:34px;height:34px;border-radius:3px;background:transparent;outline:1.5px solid var(--accent);outline-offset:1px;background:#4a4030\"></div><div style=\"position:absolute;left:10px;top:44px;width:212px;height:44px;border-radius:3px;background:#141414;border:1px solid #2e2e2e\"></div><div style=\"position:absolute;left:16px;top:49px;width:22px;height:34px;border-radius:3px;background:#4a4030;\"></div><div style=\"position:absolute;left:46px;top:52px;width:60px;height:4px;border-radius:2px;background:#ecebe6\"></div><div style=\"position:absolute;left:46px;top:60px;width:40px;height:4px;border-radius:2px;background:#3a3a3a\"></div><div style=\"position:absolute;left:46px;top:68px;width:120px;height:3px;border-radius:2px;background:#2e2e2e\"></div><div style=\"position:absolute;left:46px;top:76px;width:16px;height:6px;border-radius:2px;background:var(--accent)\"></div>"],"cardHover.peek":[232,96,"<div style=\"position:absolute;left:12px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:50px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:88px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:126px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:164px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:202px;top:8px;width:30px;height:44px;border-radius:3px;background:#262626;\"></div><div style=\"position:absolute;left:12px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:50px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:88px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:126px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:164px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:202px;top:58px;width:30px;height:30px;border-radius:3px;background:#222;\"></div><div style=\"position:absolute;left:88px;top:6px;width:34px;height:48px;border-radius:3px;background:#4a4030;outline:1.5px solid var(--accent);outline-offset:1px\"></div><div style=\"position:absolute;left:130px;top:4px;width:92px;height:62px;border-radius:3px;background:#141414;border:1px solid #2e2e2e;box-shadow:0 6px 14px #000c\"></div><div style=\"position:absolute;left:136px;top:10px;width:50px;height:4px;border-radius:2px;background:#ecebe6\"></div><div style=\"position:absolute;left:136px;top:18px;width:34px;height:4px;border-radius:2px;background:#3a3a3a\"></div><div style=\"position:absolute;left:136px;top:27px;width:76px;height:3px;border-radius:2px;background:#2e2e2e\"></div><div style=\"position:absolute;left:136px;top:32px;width:70px;height:3px;border-radius:2px;background:#2e2e2e\"></div><div style=\"position:absolute;left:136px;top:42px;width:76px;height:9px;border-radius:2px;background:#262626\"></div><div style=\"position:absolute;left:136px;top:55px;width:22px;height:6px;border-radius:2px;background:#333\"></div>"],"menuStyle.icons":[548,64,"<div class=\"cm-hd\"><div class=\"cm-mn cm-mn--icons\"><span>{{house}}Home</span><span class=cm-cur>{{film}}Movies</span><span>{{stack}}Collections</span><span>{{megaphone}}Requests</span><span>{{chat-bubbles}}Forums</span></div></div>"],"menuStyle.capsule":[548,64,"<div class=\"cm-hd\"><div class=\"cm-mn cm-mn--capsule\"><span>Home</span><span class=cm-cur>Movies</span><span>Collections</span><span>Requests</span><span>Forums</span></div></div>"],"menuStyle.caps":[548,64,"<div class=\"cm-hd\"><div class=\"cm-mn cm-mn--caps\"><span>Home</span><span class=cm-cur>Movies</span><span>Collections</span><span>Requests</span><span>Forums</span></div></div>"],"menuStyle.underline":[548,64,"<div class=\"cm-hd\"><div class=\"cm-mn cm-mn--underline\"><span>Home</span><span class=cm-cur>Movies</span><span>Collections</span><span>Requests</span><span>Forums</span></div></div>"],"linkStyle.account":[1120,56,"<div class=\"cm-hd\"><div class=\"cm-lk cm-lk--account\"><span class=\"cm-acc\">{{person cm-br}}<b>Username</b><i></i><u>{{pencil}}</u><u>{{door-exit}}</u></span><span class=\"cm-up\">{{tray-up}}Upload</span><span class=\"cm-st\"><span>{{envelope}}<em>Invite <b>2</b></em></span><span>{{gift}}<em>Bonus <b>12,345</b></em></span><span>{{heart}}<em>Donate <b>39%</b></em></span></span></div><div class=\"cm-sf\">{{magnifier}}<span>Search…</span></div><div class=\"cm-ri\"><span class=cm-new>{{inbox}}</span><span>{{arrow-up-circle}}</span><span>{{bookmark}}</span><span>{{bell}}</span><span>{{chat}}</span><span>{{rss}}</span><span>{{dots}}</span></div></div>"],"linkStyle.icons":[1120,56,"<div class=\"cm-hd\"><div class=\"cm-lk cm-lk--icons\"><span class=cm-un>{{person}}Username</span><span>{{pencil}}Edit</span><span>{{door-exit}}Logout</span><span class=cm-mj>{{tray-up}}Upload</span><span class=cm-mj>{{envelope}}<em>Invite <b>2</b></em></span><span class=cm-mj>{{gift}}<em>Bonus <b>12,345</b></em></span></div><div class=\"cm-sf\">{{magnifier}}<span>Search…</span></div><div class=\"cm-lk cm-lk--icons\"><span>{{inbox}}<em>Inbox <b>1</b></em></span><span>{{arrow-up-circle}}Uploads</span><span>{{bookmark}}Bookmarks</span><span>{{dots}}More ▾</span></div></div>"],"linkStyle.capsules":[1120,56,"<div class=\"cm-hd\"><div class=\"cm-lk cm-lk--capsules\"><span class=cm-un>Username</span><span>Edit</span><span>Logout</span><i></i><span class=cm-mj>Upload</span><span class=cm-mj><em>Invite <b>2</b></em></span><span class=cm-mj><em>Bonus <b>12,345</b></em></span><span class=cm-mj><em>Donate <b>39%</b></em></span></div><div class=\"cm-sf\">{{magnifier}}<span>Search…</span></div><div class=\"cm-lk cm-lk--capsules\"><span><em>Inbox <b>1</b></em></span><span>Uploads</span><span>Bookmarks</span><span>More ▾</span></div></div>"],"linkStyle.caps":[1120,56,"<div class=\"cm-hd\"><div class=\"cm-lk cm-lk--caps\"><span class=cm-un>Username</span><span>Edit</span><span>Logout</span><span class=cm-mj>Upload</span><span class=cm-mj><em>Invite <b>2</b></em></span><span class=cm-mj><em>Bonus <b>12,345</b></em></span><span class=cm-mj><em>Donate <b>39%</b></em></span></div><div class=\"cm-sf\">{{magnifier}}<span>Search…</span></div><div class=\"cm-lk cm-lk--caps\"><span><em>Inbox <b>1</b></em></span><span>Uploads</span><span>Bookmarks</span><span>More ▾</span></div></div>"],"linkStyle.classic":[1120,56,"<div class=\"cm-hd\"><div class=\"cm-lk cm-lk--classic\"><span class=cm-un>Username</span><span>Edit</span><span>Logout</span><span class=cm-mj>Upload</span><span class=cm-mj><em>Invite <b>2</b></em></span><span class=cm-mj><em>Bonus <b>12,345</b></em></span><span class=cm-mj><em>Donate <b>39%</b></em></span></div><div class=\"cm-sf\">{{magnifier}}<span>Search…</span></div><div class=\"cm-lk cm-lk--classic\"><span><em>Inbox <b>1</b></em></span><span>Uploads</span><span>Bookmarks</span><span>More ▾</span></div></div>"],"background.charcoal":[194,96,"<div style=\"position:absolute;inset:0;background:#191919\"></div><div style=\"position:absolute;left:0;right:0;top:0;height:20px;background:#1c1c1c;border-bottom:1px solid rgba(255,255,255,.075);display:flex;align-items:center;gap:8px;padding:0 12px\"><i style=\"display:block;width:34px;height:3px;border-radius:2px;background:#cfcfcf\"></i><i style=\"display:block;width:14px;height:3px;border-radius:2px;background:var(--accent)\"></i><i style=\"display:block;width:14px;height:3px;border-radius:2px;background:#555\"></i></div><div style=\"position:absolute;left:12px;right:12px;top:30px;bottom:12px;box-sizing:border-box;border:1px solid rgba(255,255,255,.075);border-radius:5px;background:#202020;overflow:hidden;display:flex;flex-direction:column\"><div style=\"height:15px;flex:none;display:flex;align-items:center;padding:0 9px;border-bottom:1px solid rgba(255,255,255,.06)\"><i style=\"display:block;width:40px;height:3px;border-radius:2px;background:#6a6a6a\"></i></div><div style=\"flex:1;display:flex;flex-direction:column;justify-content:center;gap:7px;padding:0 9px\"><div style=\"display:flex;gap:6px;align-items:center\"><i style=\"display:block;width:96px;height:4px;border-radius:2px;background:#3f3f3f\"></i><i style=\"display:block;width:18px;height:8px;border-radius:3px;background:#272727\"></i></div><i style=\"display:block;width:72px;height:4px;border-radius:2px;background:#3f3f3f\"></i></div></div>"],"background.noir":[194,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:0;right:0;top:0;height:20px;background:#101010;border-bottom:1px solid rgba(255,255,255,.075);display:flex;align-items:center;gap:8px;padding:0 12px\"><i style=\"display:block;width:34px;height:3px;border-radius:2px;background:#cfcfcf\"></i><i style=\"display:block;width:14px;height:3px;border-radius:2px;background:var(--accent)\"></i><i style=\"display:block;width:14px;height:3px;border-radius:2px;background:#555\"></i></div><div style=\"position:absolute;left:12px;right:12px;top:30px;bottom:12px;box-sizing:border-box;border:1px solid rgba(255,255,255,.075);border-radius:5px;background:#141414;overflow:hidden;display:flex;flex-direction:column\"><div style=\"height:15px;flex:none;display:flex;align-items:center;padding:0 9px;border-bottom:1px solid rgba(255,255,255,.06)\"><i style=\"display:block;width:40px;height:3px;border-radius:2px;background:#6a6a6a\"></i></div><div style=\"flex:1;display:flex;flex-direction:column;justify-content:center;gap:7px;padding:0 9px\"><div style=\"display:flex;gap:6px;align-items:center\"><i style=\"display:block;width:96px;height:4px;border-radius:2px;background:#3d3d3d\"></i><i style=\"display:block;width:18px;height:8px;border-radius:3px;background:#1b1b1b\"></i></div><i style=\"display:block;width:72px;height:4px;border-radius:2px;background:#3d3d3d\"></i></div></div>"],"background.black":[194,96,"<div style=\"position:absolute;inset:0;background:#050505\"></div><div style=\"position:absolute;left:0;right:0;top:0;height:20px;background:#080808;border-bottom:1px solid rgba(255,255,255,.075);display:flex;align-items:center;gap:8px;padding:0 12px\"><i style=\"display:block;width:34px;height:3px;border-radius:2px;background:#cfcfcf\"></i><i style=\"display:block;width:14px;height:3px;border-radius:2px;background:var(--accent)\"></i><i style=\"display:block;width:14px;height:3px;border-radius:2px;background:#555\"></i></div><div style=\"position:absolute;left:12px;right:12px;top:30px;bottom:12px;box-sizing:border-box;border:1px solid rgba(255,255,255,.075);border-radius:5px;background:#0c0c0c;overflow:hidden;display:flex;flex-direction:column\"><div style=\"height:15px;flex:none;display:flex;align-items:center;padding:0 9px;border-bottom:1px solid rgba(255,255,255,.06)\"><i style=\"display:block;width:40px;height:3px;border-radius:2px;background:#6a6a6a\"></i></div><div style=\"flex:1;display:flex;flex-direction:column;justify-content:center;gap:7px;padding:0 9px\"><div style=\"display:flex;gap:6px;align-items:center\"><i style=\"display:block;width:96px;height:4px;border-radius:2px;background:#3a3a3a\"></i><i style=\"display:block;width:18px;height:8px;border-radius:3px;background:#131313\"></i></div><i style=\"display:block;width:72px;height:4px;border-radius:2px;background:#3a3a3a\"></i></div></div>"],"background.pure":[194,96,"<div style=\"position:absolute;inset:0;background:#000000\"></div><div style=\"position:absolute;left:0;right:0;top:0;height:20px;background:#000000;border-bottom:1px solid rgba(255,255,255,.075);display:flex;align-items:center;gap:8px;padding:0 12px\"><i style=\"display:block;width:34px;height:3px;border-radius:2px;background:#cfcfcf\"></i><i style=\"display:block;width:14px;height:3px;border-radius:2px;background:var(--accent)\"></i><i style=\"display:block;width:14px;height:3px;border-radius:2px;background:#555\"></i></div><div style=\"position:absolute;left:12px;right:12px;top:30px;bottom:12px;box-sizing:border-box;border:1px solid rgba(255,255,255,.075);border-radius:5px;background:#040404;overflow:hidden;display:flex;flex-direction:column\"><div style=\"height:15px;flex:none;display:flex;align-items:center;padding:0 9px;border-bottom:1px solid rgba(255,255,255,.06)\"><i style=\"display:block;width:40px;height:3px;border-radius:2px;background:#6a6a6a\"></i></div><div style=\"flex:1;display:flex;flex-direction:column;justify-content:center;gap:7px;padding:0 9px\"><div style=\"display:flex;gap:6px;align-items:center\"><i style=\"display:block;width:96px;height:4px;border-radius:2px;background:#373737\"></i><i style=\"display:block;width:18px;height:8px;border-radius:3px;background:#0b0b0b\"></i></div><i style=\"display:block;width:72px;height:4px;border-radius:2px;background:#373737\"></i></div></div>"],"tagVotes.segmented":[194,96,"<div style=\"position:absolute;inset:0;background:#0c0c0c;padding:12px 14px;display:flex;flex-direction:column;justify-content:center;gap:4px\"><div style=\"display:flex;align-items:center;justify-content:space-between;height:24px\"><span style=\"color:#d8d7d2;font:500 11.5px/1 Inter,sans-serif\">family</span><span style=\"display:inline-grid;grid-template-columns:20px 26px 20px;height:20px;border:1px solid #333;border-radius:5px;background:#131313;overflow:hidden;color:#ecebe6;font:600 10.5px/19px Inter,sans-serif;text-align:center\"><i style=\"display:flex;align-items:center;justify-content:center;border-right:1px solid #333;color:#9b9a95\"><i style=\"width:10px;height:10px\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"M5 12h14\"/></svg></i></i>11<i style=\"display:flex;align-items:center;justify-content:center;border-left:1px solid #333;color:#9b9a95\"><i style=\"width:10px;height:10px\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"M12 5v14M5 12h14\"/></svg></i></i></span></div><div style=\"display:flex;align-items:center;justify-content:space-between;height:24px\"><span style=\"color:#d8d7d2;font:500 11.5px/1 Inter,sans-serif\">adventure</span><span style=\"display:inline-grid;grid-template-columns:20px 26px 20px;height:20px;border:1px solid #333;border-radius:5px;background:#131313;overflow:hidden;color:#ecebe6;font:600 10.5px/19px Inter,sans-serif;text-align:center\"><i style=\"display:flex;align-items:center;justify-content:center;border-right:1px solid #333;color:#9b9a95\"><i style=\"width:10px;height:10px\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"M5 12h14\"/></svg></i></i>10<i style=\"display:flex;align-items:center;justify-content:center;border-left:1px solid #333;color:#9b9a95\"><i style=\"width:10px;height:10px\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"M12 5v14M5 12h14\"/></svg></i></i></span></div><div style=\"display:flex;align-items:center;justify-content:space-between;height:24px\"><span style=\"color:#d8d7d2;font:500 11.5px/1 Inter,sans-serif\">mystery</span><span style=\"display:inline-grid;grid-template-columns:20px 26px 20px;height:20px;border:1px solid #333;border-radius:5px;background:#131313;overflow:hidden;color:#ecebe6;font:600 10.5px/19px Inter,sans-serif;text-align:center\"><i style=\"display:flex;align-items:center;justify-content:center;border-right:1px solid #333;color:#9b9a95\"><i style=\"width:10px;height:10px\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"M5 12h14\"/></svg></i></i>10<i style=\"display:flex;align-items:center;justify-content:center;border-left:1px solid #333;color:#9b9a95\"><i style=\"width:10px;height:10px\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"M12 5v14M5 12h14\"/></svg></i></i></span></div></div>"],"tagVotes.arrows":[194,96,"<div style=\"position:absolute;inset:0;background:#0c0c0c;padding:12px 14px;display:flex;flex-direction:column;justify-content:center;gap:4px\"><div style=\"display:flex;align-items:center;justify-content:space-between;height:24px\"><span style=\"color:#d8d7d2;font:500 11.5px/1 Inter,sans-serif\">family</span><span style=\"display:inline-flex;align-items:center;gap:2px;color:#9b9a95;font:600 11px/1 Inter,sans-serif\"><i style=\"width:12px;height:12px;color:#62615d\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"m6 9 6 6 6-6\"/></svg></i><b style=\"min-width:16px;text-align:center;font-weight:600\">11</b><i style=\"width:12px;height:12px;color:#62615d\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"m6 15 6-6 6 6\"/></svg></i></span></div><div style=\"display:flex;align-items:center;justify-content:space-between;height:24px\"><span style=\"color:#d8d7d2;font:500 11.5px/1 Inter,sans-serif\">adventure</span><span style=\"display:inline-flex;align-items:center;gap:2px;color:#9b9a95;font:600 11px/1 Inter,sans-serif\"><i style=\"width:12px;height:12px;color:#62615d\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"m6 9 6 6 6-6\"/></svg></i><b style=\"min-width:16px;text-align:center;font-weight:600\">10</b><i style=\"width:12px;height:12px;color:#62615d\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"m6 15 6-6 6 6\"/></svg></i></span></div><div style=\"display:flex;align-items:center;justify-content:space-between;height:24px\"><span style=\"color:#d8d7d2;font:500 11.5px/1 Inter,sans-serif\">mystery</span><span style=\"display:inline-flex;align-items:center;gap:2px;color:#9b9a95;font:600 11px/1 Inter,sans-serif\"><i style=\"width:12px;height:12px;color:#62615d\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"m6 9 6 6 6-6\"/></svg></i><b style=\"min-width:16px;text-align:center;font-weight:600\">10</b><i style=\"width:12px;height:12px;color:#62615d\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:block;width:100%;height:100%\"><path d=\"m6 15 6-6 6 6\"/></svg></i></span></div></div>"],"potAdd.brass":[194,96,"<div style=\"position:absolute;inset:0;background:#0c0c0c;padding:12px 14px;display:flex;flex-direction:column;justify-content:center;gap:4px\"><div style=\"color:#ecebe6;font:700 9px/1 Inter,sans-serif;letter-spacing:.18em\">FREELEECH POT</div><div style=\"color:#9b9a95;font:500 9.5px/1 Inter,sans-serif;margin-bottom:6px\">0 of 80,295,949 points</div><div style=\"display:flex;gap:5px;height:24px\"><span style=\"flex:1;border:1px solid #333;border-radius:5px;background:#070707;color:#62615d;font:500 10px/22px Inter,sans-serif;padding:0 7px\">Points</span><span style=\"border:1px solid #333;border-radius:5px;color:#ecebe6;font:500 10px/22px Inter,sans-serif;padding:0 8px\">Preview</span><span style=\"background:#c8a96a;border:1px solid #c8a96a;color:#0a0a0a;border-radius:5px;font:600 10px/22px Inter,sans-serif;padding:0 9px\">Add</span></div></div>"],"potAdd.plain":[194,96,"<div style=\"position:absolute;inset:0;background:#0c0c0c;padding:12px 14px;display:flex;flex-direction:column;justify-content:center;gap:4px\"><div style=\"color:#ecebe6;font:700 9px/1 Inter,sans-serif;letter-spacing:.18em\">FREELEECH POT</div><div style=\"color:#9b9a95;font:500 9.5px/1 Inter,sans-serif;margin-bottom:6px\">0 of 80,295,949 points</div><div style=\"display:flex;gap:5px;height:24px\"><span style=\"flex:1;border:1px solid #333;border-radius:5px;background:#070707;color:#62615d;font:500 10px/22px Inter,sans-serif;padding:0 7px\">Points</span><span style=\"border:1px solid #333;border-radius:5px;color:#ecebe6;font:500 10px/22px Inter,sans-serif;padding:0 8px\">Preview</span><span style=\"background:transparent;border:1px solid #333;color:#ecebe6;border-radius:5px;font:600 10px/22px Inter,sans-serif;padding:0 9px\">Add</span></div></div>"],"tagStyle.quiet":[262,96,"<div style=\"position:absolute;inset:0;display:flex;align-items:center;justify-content:center\"><div style=\"display:flex;gap:5px\"><span style=\"border:1px solid #333;background:#131313;color:#ecebe6;border-radius:4px;padding:5px 6px;text-box:trim-both cap alphabetic;font:500 10.5px/1 var(--font,sans-serif);white-space:nowrap\"><b style=\"font-weight:600;color:#ecebe6\">1080p</b></span><span style=\"border:1px solid #333;background:#131313;color:#a9b9cf;border-radius:4px;padding:5px 6px;text-box:trim-both cap alphabetic;font:500 10.5px/1 var(--font,sans-serif);white-space:nowrap\">WEB-DL</span><span style=\"border:1px solid #333;background:#131313;color:#c8a96a;border-radius:4px;padding:5px 6px;text-box:trim-both cap alphabetic;font:500 10.5px/1 var(--font,sans-serif);white-space:nowrap\">Remux</span><span style=\"border:1px solid #333;background:#131313;color:#b4a9c8;border-radius:4px;padding:5px 6px;text-box:trim-both cap alphabetic;font:500 10.5px/1 var(--font,sans-serif);white-space:nowrap\">Group</span></div></div>"],"browseCols.lines":[262,96,"<div style=\"position:absolute;inset:0;background:#0c0c0c\"><i style=\"position:absolute;left:14px;top:7px;width:44px;height:3px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:156.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:184.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:212.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:240.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:0;right:0;top:18px;height:2px;background:rgba(200,169,106,.55)\"></i><i style=\"position:absolute;left:14px;top:28.2px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:28.2px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:28.2px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:28.2px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:14px;right:0;top:45.3px;height:1px;background:#262626\"></i><i style=\"position:absolute;left:14px;top:53.5px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:53.5px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:53.5px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:53.5px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:14px;right:0;top:70.7px;height:1px;background:#262626\"></i><i style=\"position:absolute;left:14px;top:78.8px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:78.8px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:78.8px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:78.8px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:150.0px;top:0;bottom:0;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:178.0px;top:0;bottom:0;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:206.0px;top:0;bottom:0;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:234.0px;top:0;bottom:0;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:0;right:0;top:18px;height:2px;background:rgba(200,169,106,.55)\"></i></div>"],"browseCols.panel":[262,96,"<div style=\"position:absolute;inset:0;background:#0c0c0c\"><i style=\"position:absolute;left:150px;right:0;top:0;bottom:0;background:rgba(255,255,255,.045)\"></i><i style=\"position:absolute;left:14px;top:7px;width:44px;height:3px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:156.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:184.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:212.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:240.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:0;right:0;top:18px;height:2px;background:rgba(200,169,106,.55)\"></i><i style=\"position:absolute;left:14px;top:28.2px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:28.2px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:28.2px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:28.2px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:14px;right:0;top:45.3px;height:1px;background:#262626\"></i><i style=\"position:absolute;left:14px;top:53.5px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:53.5px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:53.5px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:53.5px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:14px;right:0;top:70.7px;height:1px;background:#262626\"></i><i style=\"position:absolute;left:14px;top:78.8px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:78.8px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:78.8px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:78.8px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:150.0px;top:0;bottom:0;width:1px;background:#4a4a4a\"></i><i style=\"position:absolute;left:178.0px;top:0;bottom:0;width:1px;background:#242424\"></i><i style=\"position:absolute;left:206.0px;top:0;bottom:0;width:1px;background:#242424\"></i><i style=\"position:absolute;left:234.0px;top:0;bottom:0;width:1px;background:#242424\"></i><i style=\"position:absolute;left:0;right:0;top:18px;height:2px;background:rgba(200,169,106,.55)\"></i></div>"],"browseCols.inset":[262,96,"<div style=\"position:absolute;inset:0;background:#0c0c0c\"><i style=\"position:absolute;left:14px;top:7px;width:44px;height:3px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:156.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:184.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:212.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:240.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:0;right:0;top:18px;height:2px;background:rgba(200,169,106,.55)\"></i><i style=\"position:absolute;left:14px;top:28.2px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:28.2px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:28.2px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:28.2px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:14px;right:0;top:45.3px;height:1px;background:#262626\"></i><i style=\"position:absolute;left:14px;top:53.5px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:53.5px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:53.5px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:53.5px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:14px;right:0;top:70.7px;height:1px;background:#262626\"></i><i style=\"position:absolute;left:14px;top:78.8px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:78.8px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:78.8px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:78.8px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:150.0px;top:5px;height:8px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:150.0px;top:26.0px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:150.0px;top:51.3px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:150.0px;top:76.7px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:178.0px;top:5px;height:8px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:178.0px;top:26.0px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:178.0px;top:51.3px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:178.0px;top:76.7px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:206.0px;top:5px;height:8px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:206.0px;top:26.0px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:206.0px;top:51.3px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:206.0px;top:76.7px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:234.0px;top:5px;height:8px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:234.0px;top:26.0px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:234.0px;top:51.3px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:234.0px;top:76.7px;height:13.3px;width:1px;background:#2c2c2c\"></i><i style=\"position:absolute;left:0;right:0;top:18px;height:2px;background:rgba(200,169,106,.55)\"></i></div>"],"browseCols.none":[262,96,"<div style=\"position:absolute;inset:0;background:#0c0c0c\"><i style=\"position:absolute;left:14px;top:7px;width:44px;height:3px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:156.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:184.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:212.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:240.0px;top:7px;width:16px;height:3px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:0;right:0;top:18px;height:2px;background:rgba(200,169,106,.55)\"></i><i style=\"position:absolute;left:14px;top:28.2px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:28.2px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:28.2px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:28.2px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:31.2px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:14px;right:0;top:45.3px;height:1px;background:#262626\"></i><i style=\"position:absolute;left:14px;top:53.5px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:53.5px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:53.5px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:53.5px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:56.5px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:14px;right:0;top:70.7px;height:1px;background:#262626\"></i><i style=\"position:absolute;left:14px;top:78.8px;width:20px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:37px;top:78.8px;width:26px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:66px;top:78.8px;width:30px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:99px;top:78.8px;width:24px;height:9px;border-radius:2px;border:1px solid #333;box-sizing:border-box;background:#131313\"></i><i style=\"position:absolute;left:159.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:187.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:215.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:243.0px;top:81.8px;width:10px;height:3px;border-radius:2px;background:#7a7975\"></i><i style=\"position:absolute;left:0;right:0;top:18px;height:2px;background:rgba(200,169,106,.55)\"></i></div>"],"lightbox.strip":[262,140,"<div style=\"position:absolute;inset:0;background:#070707\"><i style=\"position:absolute;left:10px;top:9px;width:22px;height:4px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;right:10px;top:6px;width:10px;height:10px;border-radius:3px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;right:26px;top:6px;width:34px;height:10px;border-radius:3px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;left:72px;top:24px;width:117px;height:66px;border-radius:3px;background:#5a5a58;box-shadow:0 0 0 1px rgba(255,255,255,.06)\"></i><i style=\"position:absolute;left:8px;top:49px;width:16px;height:16px;border-radius:4px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)\"></i><i style=\"position:absolute;left:238px;top:49px;width:16px;height:16px;border-radius:4px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(200,169,106,.55)\"></i><i style=\"position:absolute;left:43px;top:100px;width:26px;height:15px;border-radius:2px;background:#3a3a39;opacity:0.5;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)\"></i><i style=\"position:absolute;left:73px;top:100px;width:26px;height:15px;border-radius:2px;background:#3a3a39;opacity:0.5;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)\"></i><i style=\"position:absolute;left:103px;top:100px;width:26px;height:15px;border-radius:2px;background:#3a3a39;opacity:1;box-shadow:0 0 0 1.5px #c8a96a\"></i><i style=\"position:absolute;left:133px;top:100px;width:26px;height:15px;border-radius:2px;background:#3a3a39;opacity:0.5;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)\"></i><i style=\"position:absolute;left:163px;top:100px;width:26px;height:15px;border-radius:2px;background:#3a3a39;opacity:0.5;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)\"></i><i style=\"position:absolute;left:193px;top:100px;width:26px;height:15px;border-radius:2px;background:#3a3a39;opacity:0.5;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)\"></i></div>"],"lightbox.minimal":[262,140,"<div style=\"position:absolute;inset:0;background:#070707\"><i style=\"position:absolute;left:10px;top:9px;width:22px;height:4px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;right:10px;top:6px;width:10px;height:10px;border-radius:3px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;right:26px;top:6px;width:34px;height:10px;border-radius:3px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;left:64px;top:24px;width:135px;height:76px;border-radius:3px;background:#5a5a58;box-shadow:0 0 0 1px rgba(255,255,255,.06)\"></i><i style=\"position:absolute;left:8px;top:54px;width:16px;height:16px;border-radius:4px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)\"></i><i style=\"position:absolute;left:238px;top:54px;width:16px;height:16px;border-radius:4px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(200,169,106,.55)\"></i><i style=\"position:absolute;left:99px;top:114px;width:5px;height:5px;border-radius:3px;background:#3a3a3a\"></i><i style=\"position:absolute;left:109px;top:114px;width:5px;height:5px;border-radius:3px;background:#3a3a3a\"></i><i style=\"position:absolute;left:119px;top:114px;width:14px;height:5px;border-radius:3px;background:#c8a96a\"></i><i style=\"position:absolute;left:138px;top:114px;width:5px;height:5px;border-radius:3px;background:#3a3a3a\"></i><i style=\"position:absolute;left:148px;top:114px;width:5px;height:5px;border-radius:3px;background:#3a3a3a\"></i><i style=\"position:absolute;left:158px;top:114px;width:5px;height:5px;border-radius:3px;background:#3a3a3a\"></i></div>"],"specsLook.rows":[262,120,"<div style=\"position:absolute;inset:0;background:#0c0c0c\"><i style=\"position:absolute;left:10px;top:13px;width:22px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:52px;top:10px;width:16px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:52px;top:16px;width:22px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:88px;top:10px;width:16px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:88px;top:16px;width:28px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:124px;top:10px;width:16px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:124px;top:16px;width:22px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:10px;right:10px;top:29px;height:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:10px;top:37px;width:22px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:52px;top:34px;width:16px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:52px;top:40px;width:22px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:88px;top:34px;width:16px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:88px;top:40px;width:28px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:124px;top:34px;width:16px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:124px;top:40px;width:22px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:160px;top:34px;width:16px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:160px;top:40px;width:28px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:196px;top:34px;width:16px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:196px;top:40px;width:22px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:10px;right:10px;top:53px;height:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:10px;top:61px;width:22px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:52px;top:58px;width:14px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:70px;top:57px;width:11px;height:5px;border-radius:1px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;left:84px;top:57px;width:11px;height:5px;border-radius:1px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;left:98px;top:57px;width:11px;height:5px;border-radius:1px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;left:52px;top:66px;width:14px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:70px;top:65px;width:11px;height:5px;border-radius:1px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;left:84px;top:65px;width:11px;height:5px;border-radius:1px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;left:98px;top:65px;width:11px;height:5px;border-radius:1px;box-shadow:inset 0 0 0 1px #444\"></i><i style=\"position:absolute;left:10px;right:10px;top:75px;height:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:10px;top:83px;width:22px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:52px;top:80px;width:12px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:74px;top:80px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:100px;top:80px;width:20px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:130px;top:80px;width:12px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:152px;top:80px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:178px;top:80px;width:20px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:208px;top:80px;width:12px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:52px;top:87px;width:14px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:76px;top:87px;width:14px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:100px;top:87px;width:14px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:124px;top:87px;width:14px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:148px;top:87px;width:14px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:172px;top:87px;width:14px;height:2px;border-radius:2px;background:#cfcdc6\"></i></div>"],"specsLook.tiles":[262,120,"<div style=\"position:absolute;inset:0;background:#0c0c0c\"><i style=\"position:absolute;left:8px;top:12px;width:40px;height:96px;border-radius:5px;background:#090909;box-shadow:inset 0 0 0 1px #222\"></i><i style=\"position:absolute;left:14px;top:20px;width:16px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:14px;top:30px;width:10px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:28px;top:30px;width:12px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:14px;top:42px;width:10px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:28px;top:42px;width:12px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:14px;top:54px;width:10px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:28px;top:54px;width:12px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:52px;top:12px;width:58px;height:96px;border-radius:5px;background:#090909;box-shadow:inset 0 0 0 1px #222\"></i><i style=\"position:absolute;left:58px;top:20px;width:16px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:58px;top:30px;width:10px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:72px;top:30px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:58px;top:42px;width:10px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:72px;top:42px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:58px;top:54px;width:10px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:72px;top:54px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:58px;top:66px;width:10px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:72px;top:66px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:58px;top:78px;width:10px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:72px;top:78px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:114px;top:12px;width:58px;height:96px;border-radius:5px;background:#090909;box-shadow:inset 0 0 0 1px #222\"></i><i style=\"position:absolute;left:120px;top:20px;width:16px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:120px;top:32px;width:38px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:120px;top:44px;width:38px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:176px;top:12px;width:78px;height:96px;border-radius:5px;background:#090909;box-shadow:inset 0 0 0 1px #222\"></i><i style=\"position:absolute;left:182px;top:20px;width:16px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:182px;top:32px;width:64px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:182px;top:44px;width:64px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:182px;top:56px;width:64px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:182px;top:68px;width:64px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:182px;top:80px;width:64px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:182px;top:92px;width:64px;height:2px;border-radius:2px;background:#cfcdc6\"></i></div>"],"specsLook.strip":[262,120,"<div style=\"position:absolute;inset:0;background:#0c0c0c\"><i style=\"position:absolute;left:5.0px;top:12px;width:14px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:5.0px;top:22px;width:20.75px;height:5px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:33px;top:0;height:40px;width:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:37.75px;top:12px;width:14px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:37.75px;top:22px;width:20.75px;height:5px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:66px;top:0;height:40px;width:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:70.5px;top:12px;width:14px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:70.5px;top:22px;width:20.75px;height:5px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:98px;top:0;height:40px;width:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:103.25px;top:12px;width:14px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:103.25px;top:22px;width:20.75px;height:5px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:131px;top:0;height:40px;width:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:136.0px;top:12px;width:14px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:136.0px;top:22px;width:20.75px;height:5px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:164px;top:0;height:40px;width:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:168.75px;top:12px;width:14px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:168.75px;top:22px;width:20.75px;height:5px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:196px;top:0;height:40px;width:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:201.5px;top:12px;width:14px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:201.5px;top:22px;width:20.75px;height:5px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:229px;top:0;height:40px;width:1px;background:#1e1e1e\"></i><i style=\"position:absolute;left:234.25px;top:12px;width:14px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:234.25px;top:22px;width:20.75px;height:5px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:0;right:0;top:40px;height:1px;background:#262626\"></i><i style=\"position:absolute;left:104px;top:40px;bottom:0;width:1px;background:#222\"></i><i style=\"position:absolute;left:8px;top:52px;width:20px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:8px;top:64px;width:40px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:8px;top:74px;width:40px;height:3px;border-radius:2px;background:#ecebe6\"></i><i style=\"position:absolute;left:112px;top:52px;width:26px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:112px;top:64px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:138px;top:64px;width:22px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:170px;top:64px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:196px;top:64px;width:22px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:228px;top:64px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:112px;top:75px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:138px;top:75px;width:22px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:170px;top:75px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:196px;top:75px;width:22px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:228px;top:75px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:112px;top:86px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:138px;top:86px;width:22px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:170px;top:86px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:196px;top:86px;width:22px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:228px;top:86px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:112px;top:97px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:138px;top:97px;width:22px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:170px;top:97px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:196px;top:97px;width:22px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:228px;top:97px;width:16px;height:2px;border-radius:2px;background:#cfcdc6\"></i></div>"],"specsLook.table":[262,120,"<div style=\"position:absolute;inset:0;background:#0c0c0c\"><i style=\"position:absolute;left:8px;top:16px;width:18px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:8px;top:28px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:24px;top:28px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:8px;top:40px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:24px;top:40px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:8px;top:52px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:24px;top:52px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:52px;top:12px;height:96px;width:1px;background:#222\"></i><i style=\"position:absolute;left:58px;top:16px;width:18px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:58px;top:28px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:74px;top:28px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:58px;top:40px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:74px;top:40px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:58px;top:52px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:74px;top:52px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:58px;top:64px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:74px;top:64px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:58px;top:76px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:74px;top:76px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:114px;top:12px;height:96px;width:1px;background:#222\"></i><i style=\"position:absolute;left:120px;top:16px;width:18px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:120px;top:28px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:136px;top:28px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:120px;top:40px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:136px;top:40px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:120px;top:52px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:136px;top:52px;width:30px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:174px;top:12px;height:96px;width:1px;background:#222\"></i><i style=\"position:absolute;left:180px;top:16px;width:18px;height:2px;border-radius:2px;background:#9b9a95\"></i><i style=\"position:absolute;left:180px;top:28px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:196px;top:28px;width:50px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:180px;top:40px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:196px;top:40px;width:50px;height:2px;border-radius:2px;background:#cfcdc6\"></i><i style=\"position:absolute;left:180px;top:52px;width:12px;height:2px;border-radius:2px;background:#62615d\"></i><i style=\"position:absolute;left:196px;top:52px;width:50px;height:2px;border-radius:2px;background:#cfcdc6\"></i></div>"],"spoilerLook.redacted":[262,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:30px;width:234px;color:#ecebe6;font:500 10.5px/1.95 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"padding:0 2px;border-radius:3px;-webkit-box-decoration-break:clone;box-decoration-break:clone;background:#2a2927;color:transparent\">consectetur adipiscing elit sed</span> do eiusmod tempor.</div>"],"spoilerLook.blur":[262,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:30px;width:234px;color:#ecebe6;font:500 10.5px/1.95 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"padding:0 2px;border-radius:3px;-webkit-box-decoration-break:clone;box-decoration-break:clone;background:rgba(236,235,230,.08);color:#ecebe6;filter:blur(2.6px)\">consectetur adipiscing elit sed</span> do eiusmod tempor.</div>"],"spoilerLook.smudge":[262,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:30px;width:234px;color:#ecebe6;font:500 10.5px/1.95 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"padding:0 2px;color:transparent;text-shadow:0 0 4px rgba(236,235,230,.65)\">consectetur adipiscing elit sed</span> do eiusmod tempor.</div>"],"spoilerLook.hatched":[262,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:30px;width:234px;color:#ecebe6;font:500 10.5px/1.95 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"padding:0 2px;border-radius:3px;-webkit-box-decoration-break:clone;box-decoration-break:clone;background:repeating-linear-gradient(135deg,#2c2b28 0 2px,#1b1a18 2px 5px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.05);color:transparent\">consectetur adipiscing elit sed</span> do eiusmod tempor.</div>"],"spoilerLook.brass":[262,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:30px;width:234px;color:#ecebe6;font:500 10.5px/1.95 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"padding:0 2px;border-radius:2px 2px 0 0;-webkit-box-decoration-break:clone;box-decoration-break:clone;background:color-mix(in srgb,#c8a96a 13%,#151515);box-shadow:inset 0 -1px 0 rgba(200,169,106,.7);color:transparent\">consectetur adipiscing elit sed</span> do eiusmod tempor.</div>"],"spoilerLook.labelled":[262,96,"<div style=\"position:absolute;inset:0;background:#0d0d0d\"></div><div style=\"position:absolute;left:14px;top:30px;width:234px;color:#ecebe6;font:500 10.5px/1.95 var(--font,sans-serif)\">Lorem ipsum dolor sit amet, <span style=\"padding:0 2px;border-radius:3px;-webkit-box-decoration-break:clone;box-decoration-break:clone;background:#2a2927;color:transparent\"><svg width=\"9\" height=\"9\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#c8a96a\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"vertical-align:-1px;margin:0 4px 0 1px\"><path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49\"/><path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\"/><path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\"/><path d=\"m2 2 20 20\"/></svg>consectetur adipiscing elit sed</span> do eiusmod tempor.</div>"]});
  let CN_MINI_CACHE = null;
  const cnMini = () => (CN_MINI_CACHE ||= CN_MINI_DATA());
  const CN_MINI_CSS = "#ptp-cn .cm-m{position:absolute;left:0;top:0;transform-origin:0 0;font:500 12px/1.3 var(--font,sans-serif);color:#ecebe6;background:#0c0c0c;overflow:hidden}\n#ptp-cn .cm-m .cm-r{display:flex;align-items:center;gap:12px;padding:0 14px;white-space:nowrap}\n#ptp-cn .cm-m .cm-lg{font:700 12px var(--font,sans-serif);letter-spacing:.2em}\n#ptp-cn .cm-m .cm-mu{color:#9b9a95}\n#ptp-cn .cm-m .cm-fa{color:#62615d}\n#ptp-cn .cm-m .cm-br{color:var(--accent)}\n#ptp-cn .cm-m .cm-b{font-weight:600}\n#ptp-cn .cm-m .cm-hb{border-bottom:1px solid #ffffff14}\n#ptp-cn .cm-m .cm-f{display:flex;align-items:center;gap:7px;height:28px;padding:0 9px;border:1px solid #333;border-radius:5px;background:#0a0a0a;color:#62615d;flex:none}\n#ptp-cn .cm-m .cm-f.cm-on{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 12%,transparent)}\n#ptp-cn .cm-m .cm-sc{display:flex;align-items:center;gap:5px;color:#ecebe6;font-weight:600;padding-right:8px;border-right:1px solid #333;height:100%}\n#ptp-cn .cm-m .cm-kb{margin-left:auto;border:1px solid #333;border-radius:3px;padding:0 4px;font-size:9px;color:#62615d}\n#ptp-cn .cm-m .cm-menu{position:absolute;background:#121212;border:1px solid #ffffff1c;border-radius:6px;padding:4px;box-shadow:0 10px 24px rgba(0,0,0,.6)}\n#ptp-cn .cm-m .cm-mi{display:flex;align-items:center;gap:8px;height:24px;padding:0 8px;border-radius:4px;color:#9b9a95}\n#ptp-cn .cm-m .cm-mi.cm-on{background:color-mix(in srgb,var(--accent) 10%,transparent);color:#ecebe6}\n#ptp-cn .cm-m .cm-mi.cm-on svg:first-child{color:var(--accent)}\n#ptp-cn .cm-m .cm-tabs{display:flex;gap:2px;margin-left:auto}\n#ptp-cn .cm-m .cm-tabs span{padding:3px 7px;border-radius:4px;color:#9b9a95;font-size:11px}\n#ptp-cn .cm-m .cm-tabs span.cm-on{background:#262626;color:#ecebe6}\n#ptp-cn .cm-m .cm-chip{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 8px;border:1px solid #333;border-radius:5px;color:#9b9a95;font-size:11px;flex:none}\n#ptp-cn .cm-m .cm-chip.cm-on{border-color:color-mix(in srgb,var(--accent) 50%,transparent);background:color-mix(in srgb,var(--accent) 9%,transparent);color:var(--accent)}\n#ptp-cn .cm-m .cm-btn{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 12px;border-radius:5px;background:var(--accent);color:#0a0a0a;font-weight:600;flex:none}\n#ptp-cn .cm-m .cm-gb{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border:1px solid #333;border-radius:5px;font-size:11px;color:#ecebe6;flex:none}\n#ptp-cn .cm-m .cm-gb.cm-on{border-color:color-mix(in srgb,var(--accent) 50%,transparent);background:color-mix(in srgb,var(--accent) 9%,transparent);color:var(--accent)}\n#ptp-cn .cm-m .cm-n{display:inline-grid;place-items:center;min-width:14px;height:14px;border-radius:7px;background:var(--accent);color:#0a0a0a;font-size:9px;font-weight:700;padding:0 3px}\n#ptp-cn .cm-m .cm-lb{font:600 8.5px var(--font,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:#62615d}\n#ptp-cn .cm-m .cm-sel{display:flex;align-items:center;justify-content:space-between;height:24px;padding:0 8px;border:1px solid #333;border-radius:5px;color:#ecebe6;font-size:11px;background:#0a0a0a}\n#ptp-cn .cm-m .cm-inp{display:flex;align-items:center;height:24px;padding:0 8px;border:1px solid #333;border-radius:5px;color:#62615d;font-size:11px;background:#0a0a0a}\n#ptp-cn .cm-m .cm-pair{display:flex;height:24px;border:1px solid #333;border-radius:5px;overflow:hidden;font-size:11px}\n#ptp-cn .cm-m .cm-pair span{display:flex;align-items:center;padding:0 7px;color:#62615d}\n#ptp-cn .cm-m .cm-pair span:first-child{background:#ffffff08;color:#9b9a95;font-weight:600;border-right:1px solid #333}\n#ptp-cn .cm-m .cm-ul{border-bottom:1px solid #444;color:#62615d;padding:3px 0;font-size:11px}\n#ptp-cn .cm-m .cm-tok{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 4px 0 8px;border:1px solid #333;border-radius:5px;background:#181818;font-size:11px;color:#9b9a95}\n#ptp-cn .cm-m .cm-tok b{color:#ecebe6}\n#ptp-cn .cm-m .cm-cb{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;color:#ecebe6}\n#ptp-cn .cm-m .cm-cb i{width:9px;height:9px;border-radius:2px;background:var(--accent);display:inline-block}\n#ptp-cn .cm-w{position:absolute;background:#262626;border-radius:3px}\n#ptp-cn .cm-wl{position:absolute;height:5px;background:#2e2e2e;border-radius:3px}\n#ptp-cn .cm-wa{background:var(--accent)!important}\n#ptp-cn .cm-wf{position:absolute;border:1px solid #3a3a3a;border-radius:4px;background:#111}#ptp-cn .cm-m .cm-i{display:block;flex:none;width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}\n#ptp-cn .cm-m .cm-hd{position:absolute;inset:0;display:flex;align-items:center;gap:14px;padding:0 16px;white-space:nowrap;font:500 13px/1 var(--font,sans-serif);color:#9b9a95}\n#ptp-cn .cm-m .cm-hd b{color:#ecebe6;font-weight:600}\n#ptp-cn .cm-m .cm-hd em{font-style:normal}\n#ptp-cn .cm-m span.cm-t.cm-t{all:unset!important;text-box:trim-both cap alphabetic!important}\n#ptp-cn .cm-m .cm-hd em,#ptp-cn .cm-m .cm-sc2>b,#ptp-cn .cm-m .cm-acc>b,.cm-tb span>b,.cm-sf>span:not([class]){text-box:trim-both cap alphabetic}\n#ptp-cn .cm-m .cm-hd .cm-br{color:var(--accent)}\n#ptp-cn .cm-m .cm-mn{display:flex;align-items:center;font-size:14px}\n#ptp-cn .cm-m .cm-mn>span{display:flex;align-items:center}\n#ptp-cn .cm-m .cm-mn .cm-cur{color:#ecebe6}\n#ptp-cn .cm-m .cm-mn--icons{gap:4px}\n#ptp-cn .cm-m .cm-mn--icons>span{gap:7px;height:34px;padding:0 11px;border-radius:7px}\n#ptp-cn .cm-m .cm-mn--icons .cm-i{color:#62615d}\n#ptp-cn .cm-m .cm-mn--icons .cm-cur{background:#1d1d1d}\n#ptp-cn .cm-m .cm-mn--icons .cm-cur .cm-i{color:var(--accent)}\n#ptp-cn .cm-m .cm-mn--capsule{gap:2px;padding:3px;border:1px solid #262626;border-radius:10px;background:#0c0c0c}\n#ptp-cn .cm-m .cm-mn--capsule>span{height:30px;padding:0 13px;border-radius:7px}\n#ptp-cn .cm-m .cm-mn--capsule .cm-cur{background:var(--accent);color:#0a0a0a;font-weight:600}\n#ptp-cn .cm-m .cm-mn--caps{gap:22px;font:600 11.5px/1 var(--font,sans-serif);letter-spacing:.18em;text-transform:uppercase}\n#ptp-cn .cm-m .cm-mn--caps>span,#ptp-cn .cm-m .cm-mn--underline>span{position:relative;padding:14px 0}\n#ptp-cn .cm-m .cm-mn--caps .cm-cur::after{content:\"\";position:absolute;left:50%;bottom:0;width:5px;height:5px;margin-left:-3px;border-radius:50%;background:var(--accent);box-shadow:0 0 10px var(--accent)}\n#ptp-cn .cm-m .cm-mn--underline{gap:22px}\n#ptp-cn .cm-m .cm-mn--underline .cm-cur::after{content:\"\";position:absolute;left:0;right:0;bottom:0;height:2px;border-radius:2px;background:var(--accent)}\n#ptp-cn .cm-m .cm-sf{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:10px;height:36px;padding:0 10px 0 12px;border:1px solid #333;border-radius:6px;background:#070707;color:#62615d;font-size:13.5px;overflow:hidden}\n#ptp-cn .cm-m .cm-sf>span:not([class]){flex:1 1 0;min-width:0;overflow:hidden}\n#ptp-cn .cm-m .cm-sf kbd{display:grid;place-items:center;flex:none;width:20px;height:20px;border:1px solid #333;border-radius:4px;background:none;color:#62615d;font:500 11px/1 var(--font,sans-serif)}\n#ptp-cn .cm-m .cm-sf>i,#ptp-cn .cm-m .cm-lk>i{flex:none;width:1px;height:16px;background:#333}\n#ptp-cn .cm-m .cm-sc2{display:flex;align-items:center;gap:8px;align-self:stretch;margin-left:-12px;padding:0 12px;border-right:1px solid #333;color:#9b9a95}\n#ptp-cn .cm-m .cm-sc2 .cm-i:last-child{width:13px;height:13px}\n#ptp-cn .cm-m .cm-tb{display:flex;align-items:center;gap:2px;flex:none;font-size:13px;color:#9b9a95}\n#ptp-cn .cm-m .cm-tb>span{display:flex;align-items:center;gap:7px;height:28px;padding:0 8px;border-radius:4px}\n#ptp-cn .cm-m .cm-tb .cm-on{background:#262626;color:#ecebe6}\n#ptp-cn .cm-m .cm-tb--i>span{padding:0 9px}\n#ptp-cn .cm-m .cm-sf--strip{padding-left:4px}\n#ptp-cn .cm-m .cm-bx{flex:1 1 0;min-width:0;display:flex;gap:6px}\n#ptp-cn .cm-m .cm-bx>span{flex:1 0 auto;display:flex;align-items:center;gap:7px;height:36px;padding:0 9px;border:1px solid #333;border-radius:6px;background:#070707;color:#62615d;overflow:hidden}\n#ptp-cn .cm-m .cm-lk{display:flex;align-items:center;flex:none}\n#ptp-cn .cm-m .cm-lk>span{display:flex;align-items:center;gap:7px;padding:6px 7px}\n#ptp-cn .cm-m .cm-lk .cm-un,#ptp-cn .cm-m .cm-lk .cm-mj{color:#ecebe6}\n#ptp-cn .cm-m .cm-lk .cm-un{font-weight:600}\n#ptp-cn .cm-m .cm-lk--icons .cm-i{color:#62615d}\n#ptp-cn .cm-m .cm-lk--icons .cm-un .cm-i{color:var(--accent)}\n#ptp-cn .cm-m .cm-lk--capsules{padding:3px;border:1px solid #262626;border-radius:9px;background:#0c0c0c}\n#ptp-cn .cm-m .cm-lk--capsules>span{height:28px;padding:0 10px;box-sizing:border-box}\n#ptp-cn .cm-m .cm-lk--capsules>i{margin:0 4px;background:#2c2c2c}\n#ptp-cn .cm-m .cm-lk--caps{font:600 10.5px/1 var(--font,sans-serif);letter-spacing:.16em;text-transform:uppercase}\n#ptp-cn .cm-m .cm-lk--caps>span,#ptp-cn .cm-m .cm-lk--caps .cm-mj{color:#62615d;font-weight:600}\n#ptp-cn .cm-m .cm-lk--caps .cm-un{color:var(--accent)}\n#ptp-cn .cm-m .cm-lk--caps b{letter-spacing:.04em}\n#ptp-cn .cm-m .cm-lk--account{gap:10px}\n#ptp-cn .cm-m .cm-lk--account>span{height:32px;padding:0;border-radius:8px;box-sizing:border-box}\n#ptp-cn .cm-m .cm-acc{gap:8px!important;padding:0 3px 0 12px!important;background:#1a1a1a}\n#ptp-cn .cm-m .cm-acc .cm-i{width:14px;height:14px}\n#ptp-cn .cm-m .cm-acc>i{width:1px;height:16px;margin:0 2px 0 2px;background:#2c2c2c}\n#ptp-cn .cm-m .cm-acc>u{display:grid;place-items:center;width:28px;height:26px;margin-left:-6px;color:#62615d;text-decoration:none}\n#ptp-cn .cm-m .cm-up{padding:0 13px!important;background:var(--accent);color:#0a0a0a;font-weight:600}\n#ptp-cn .cm-m .cm-up .cm-i{width:14px;height:14px}\n#ptp-cn .cm-m .cm-st{gap:0!important;background:#181818;font-size:12.5px;overflow:hidden}\n#ptp-cn .cm-m .cm-st>span{display:flex;align-items:center;gap:7px;height:100%;padding:0 11px}\n#ptp-cn .cm-m .cm-st>span+span{border-left:1px solid #262626}\n#ptp-cn .cm-m .cm-st .cm-i{width:13px;height:13px;color:#62615d}\n#ptp-cn .cm-m .cm-ri{display:flex;flex:none}\n#ptp-cn .cm-m .cm-ri>span{position:relative;display:grid;place-items:center;width:34px;height:34px}\n#ptp-cn .cm-m .cm-ri .cm-i{width:17px;height:17px}\n#ptp-cn .cm-m .cm-ri .cm-new::after{content:\"\";position:absolute;top:6px;right:6px;width:7px;height:7px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 2px #0c0c0c}";
  const CN_ICON = {"brush": "<path d=\"M18.5 3.5l2 2-9 9-3-1-1-3z\"/><path d=\"M8 14c-2 0-3.5 1.5-3.5 3.5 0 1-.5 2-1.5 2.5 3.5 1 7-1 7-4\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\"/>", "film": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"14\" rx=\"2\"/><path d=\"M7.5 5v14M16.5 5v14M3.5 9.7h4M3.5 14.3h4M16.5 9.7h4M16.5 14.3h4\"/>", "list": "<path d=\"M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01\"/>", "home": "<path d=\"M4 11l8-6.5 8 6.5V20H4z\"/><path d=\"M10 20v-5h4v5\"/>", "spark": "<path d=\"M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6\"/>", "users": "<circle cx=\"9\" cy=\"9\" r=\"3\"/><path d=\"M3.5 19.5c.6-3 2.8-4.7 5.5-4.7s4.9 1.7 5.5 4.7\"/><circle cx=\"16.5\" cy=\"8\" r=\"2.5\"/><path d=\"M16.5 13.3c2.2.1 3.7 1.6 4.2 4\"/>", "shield": "<path d=\"M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z\"/>", "award": "<circle cx=\"12\" cy=\"9\" r=\"5\"/><path d=\"M8.5 13l-1.5 8 5-3 5 3-1.5-8\"/>", "music": "<path d=\"M9 18V5l11-2v13\"/><circle cx=\"6.5\" cy=\"18\" r=\"2.5\"/><circle cx=\"17.5\" cy=\"16\" r=\"2.5\"/>", "tag": "<path d=\"M3.5 12.5V4.5h8l9 9-8 8z\"/><circle cx=\"8\" cy=\"9\" r=\"1.3\"/>", "grid": "<rect x=\"4\" y=\"4\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"13\" y=\"4\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"4\" y=\"13\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"13\" y=\"13\" width=\"7\" height=\"7\" rx=\"1\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"8\"/><path d=\"M12 8v4l3 2\"/>", "star": "<path d=\"M12 4l2.4 5 5.6.8-4 3.9 1 5.5L12 16.6 7 19.2l1-5.5-4-3.9 5.6-.8z\"/>", "disc": "<circle cx=\"12\" cy=\"12\" r=\"8\"/><circle cx=\"12\" cy=\"12\" r=\"2.5\"/>", "size": "<path d=\"M4 20h16M7 16V9M12 16V5M17 16v-4\"/>", "fold": "<path d=\"M6 9l6 6 6-6\"/>", "cc": "<rect x=\"3.5\" y=\"6\" width=\"17\" height=\"12\" rx=\"2\"/><path d=\"M10 10.5a2 2 0 1 0 0 3M16 10.5a2 2 0 1 0 0 3\"/>", "x": "<path d=\"M7 7l10 10M17 7L7 17\"/>", "reset": "<path d=\"M4.5 12a7.5 7.5 0 1 0 2.2-5.3\"/><path d=\"M4.5 4.5v4h4\"/>", "up": "<path d=\"M6 14l6-6 6 6\"/>", "credit": "<path d=\"M5 4h14v16l-7-4-7 4z\"/>", "tab": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"14\" rx=\"2\"/><path d=\"M3.5 9h17\"/>", "align": "<path d=\"M4 4v16M8 7h12M8 12h8M8 17h11\"/>", "cal": "<rect x=\"4\" y=\"5\" width=\"16\" height=\"15\" rx=\"2\"/><path d=\"M4 10h16M9 3v4M15 3v4\"/>", "globe": "<circle cx=\"12\" cy=\"12\" r=\"8\"/><path d=\"M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16\"/>", "link": "<path d=\"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1\"/>", "Movies": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"14\" rx=\"2\"/><path d=\"M7.5 5v14M16.5 5v14M3.5 9.7h4M3.5 14.3h4M16.5 9.7h4M16.5 14.3h4\"/>", "People": "<circle cx=\"12\" cy=\"8.5\" r=\"3.5\"/><path d=\"M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5\"/>", "Collections": "<rect x=\"7.5\" y=\"7.5\" width=\"12.5\" height=\"12.5\" rx=\"2\"/><path d=\"M4 16.5V6a2 2 0 0 1 2-2h10.5\"/>", "Requests": "<path d=\"M4 9.5v5h3l7.5 4.5v-14L7 9.5H4z\"/><path d=\"M18 9a4 4 0 0 1 0 6\"/>", "Forums": "<path d=\"M3.5 5h11v8H8l-4.5 3.5z\"/><path d=\"M14.5 9h6v8.5L17 15h-6v-2\"/>", "chev": "<path d=\"M6 9l6 6 6-6\"/>", "check": "<path d=\"M5 12.5l4.5 4.5L19 7.5\"/>", "tune": "<path d=\"M4 7h9M17 7h3M4 17h3M11 17h9\"/><circle cx=\"15\" cy=\"7\" r=\"2\"/><circle cx=\"9\" cy=\"17\" r=\"2\"/>", "bell": "<path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\"/><path d=\"M10.3 21a1.94 1.94 0 0 0 3.4 0\"/>", "download": "<path d=\"M12 4v11M7 10l5 5 5-5M5 20h14\"/>", "upload": "<path d=\"M12 15V4M7 9l5-5 5 5M5 20h14\"/>", "archive": "<rect x=\"3.5\" y=\"4\" width=\"17\" height=\"5\" rx=\"1.5\"/><path d=\"M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4\"/>"};
  CN_ICON.book = NI('book-open');
  CN_ICON.pause = NI('pause');   // Freeze rows had no icon
  if (!CLASSIC_ICONS) for (const [k, n] of Object.entries({"brush": "brush", "search": "magnifier", "film": "film", "list": "list", "home": "house", "spark": "sparkle", "users": "people", "shield": "shield", "award": "medal", "music": "music", "tag": "tag", "grid": "grid", "clock": "clock", "star": "star", "disc": "disc", "size": "bars", "fold": "chevron-down", "cc": "captions", "x": "x", "reset": "rotate-ccw", "up": "arrow-up", "credit": "bookmark", "tab": "window", "align": "align", "cal": "calendar", "globe": "globe", "link": "link", "Movies": "film", "People": "person", "Collections": "stack", "Requests": "megaphone", "Forums": "chat-bubbles", "chev": "chevron-down", "check": "check", "tune": "sliders"})) CN_ICON[k] = NI(n);
  safe(function noirSearch() {
    // Built-in defaults, then CONFIG.search, then whatever you picked in Noir Suite (sliders button or Tampermonkey menu)
    const DEFAULTS = { header: 'scope', headerLinks: 'even', advanced: 'drawer', requests: 'sections' };
    const CHOICES = {
      header: [
        ['scope', 'Scope Picker', 'One field with a menu to choose what to search.'],
        ['unified', 'Unified Search', 'One field with every scope as a word tab inside it.'],
        ['strip', 'Icon Strip', 'Every scope as an icon in front of one field, the chosen one named.'],
        ['classic', 'Classic', 'PTP\'s seven search boxes side by side.'],
      ],
      headerLinks: [
        ['even', 'Spread Evenly', 'Links share out the space on each side.'],
        ['edges', 'Spread To Edges', 'The first and last link of each group touch the edges.'],
        ['split', 'Left And Right', 'Links bunch up at the far left and far right.'],
      ],
      advanced: [
        ['drawer', 'Search First', 'A big search bar and type chips, every other filter in a drawer behind Filters.'],
        ['sections', 'Sectioned Panel', 'Everything visible, grouped into labelled rows.'],
        ['toolbar', 'Filter Toolbar', 'One row of filter buttons with small pop-overs, and removable tokens for active filters.'],
        ['classic', 'Classic', 'PTP\'s own layout with Noir styling.'],
      ],
      requests: [
        ['sections', 'Sectioned Panel', 'Labelled rows and toggle chips instead of checkbox walls.'],
        ['grid', 'Search First + Format Grid', 'A big search bar, text filters on the left and the four format groups as cards.'],
        ['classic', 'Classic', 'PTP\'s own layout with Noir styling.'],
      ],
    };
    const fromConfig = Object.fromEntries(Object.entries(CONFIG.search || {}).map(([k, v]) => [k, v === true ? DEFAULTS[k] : v === false ? 'classic' : v]));
    const valid = (k, v) => CHOICES[k].some(([c]) => c === v);
    const LOOK_BASE = { ...DEFAULTS, ...fromConfig };
    for (const k of Object.keys(DEFAULTS)) if (!valid(k, LOOK_BASE[k])) LOOK_BASE[k] = DEFAULTS[k];
    const LOOK = { ...LOOK_BASE };
    for (const k of Object.keys(DEFAULTS)) if (valid(k, PREFS[k])) LOOK[k] = PREFS[k];
    const S = CONFIG.search || {};
    const css = [];

    const ICON = CLASSIC_ICONS ? {
      search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
      chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10l5 5 5-5"/></svg>',
      tune: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
      check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
      reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/></svg>',
      x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>',
      // Scopes
      Movies: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3.5 9.7h4M3.5 14.3h4M16.5 9.7h4M16.5 14.3h4"/></svg>',
      People: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg>',
      Collections: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="7.5" y="7.5" width="12.5" height="12.5" rx="2"/><path d="M4 16.5V6a2 2 0 0 1 2-2h10.5"/></svg>',
      Requests: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3l7.5 4.5v-14L7 9.5H4z"/><path d="M18 9a4 4 0 0 1 0 6"/></svg>',
      Forums: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5h11v8H8l-4.5 3.5z"/><path d="M14.5 9h6v8.5L17 15h-6v-2"/></svg>',
      Log: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8.5l3.5 3.5v13.5H6z"/><path d="M9 11h6M9 14.5h6M9 18h3.5"/></svg>',
      Users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3.5 19.5c.6-3 2.8-4.7 5.5-4.7s4.9 1.7 5.5 4.7"/><circle cx="16.5" cy="8" r="2.5"/><path d="M16.5 13.3c2.2.1 3.7 1.6 4.2 4"/></svg>',
    } : {
      search: NSVG('magnifier'),
      chev: NSVG('chevron-down'),
      tune: NSVG('sliders'),
      check: NSVG('check'),
      reset: NSVG('rotate-ccw'),
      x: NSVG('x'),
      Movies: NSVG('film'),
      People: NSVG('person'),
      Collections: NSVG('stack'),
      Requests: NSVG('megaphone'),
      Forums: NSVG('chat-bubbles'),
      Log: NSVG('list'),
      Users: NSVG('people'),
    };
    const icon = (name, cls = 'ptp-ico') => { const s = h('span.' + cls); s.innerHTML = ICON[name] || ICON.search; return s; };
    const store = {
      get(k, d) { try { const v = localStorage.getItem('ptpNoir.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
      set(k, v) { try { localStorage.setItem('ptpNoir.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
    };
    const brass = 'var(--accent, #c8a96a)';
    const CHECK_URL = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${ACCENT_HEX}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${NI('check')}</svg>`)}")`;
    const submitForm = (form, btn) => { if (form.requestSubmit) form.requestSubmit(btn && btn.form === form ? btn : undefined); else if (btn) btn.click(); else form.submit(); };
    const clearField = (e) => { if (!e) return; if (e.type === 'checkbox' || e.type === 'radio') e.checked = false; else if (e.tagName === 'SELECT') e.selectedIndex = 0; else e.value = ''; };
    const isActive = (e) => e && (e.type === 'checkbox' ? e.checked : e.tagName === 'SELECT' ? e.selectedIndex > 0 : !!e.value.trim());
    const valueText = (e) => String((e.tagName === 'SELECT' ? e.options[e.selectedIndex]?.text : e.value) ?? '').trim();

    // Shared look: fields, chips, switches
    css.push(`
      .ptp-ico { display: inline-grid; place-items: center; width: 16px; height: 16px; flex: none; }
      .ptp-ico svg { width: 100%; height: 100%; }
      .ptp-lbl { display: block; margin: 0 0 7px; font: 600 10.5px/1 var(--font, inherit); letter-spacing: .12em; text-transform: uppercase; color: var(--faint, #62615d); }
      html .ptp-form :is(input[type=text], input:not([type]), select) { height: 36px !important; margin: 0 !important; width: 100% !important; max-width: none !important;
        padding: 0 12px !important; border: 1px solid var(--border-strong, #333) !important; border-radius: var(--radius, 6px) !important;
        background-color: var(--field, #0c0c0c) !important; color: var(--text) !important; font-size: 13.5px !important; box-shadow: none !important; box-sizing: border-box !important; }
      html .ptp-form select { padding-right: 32px !important; }
      html .ptp-form :is(input[type=text], input:not([type]), select):focus { border-color: ${brass} !important; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent, #c8a96a) 12%, transparent) !important; outline: 0 !important; }
      html .ptp-form :is(input[type=text], input:not([type]))::placeholder { color: var(--faint, #62615d) !important; opacity: 1; }
      .ptp-pair { display: flex; height: 36px; border: 1px solid var(--border-strong, #333); border-radius: var(--radius, 6px); background: var(--field, #0c0c0c); overflow: hidden; }
      .ptp-pair:focus-within { border-color: ${brass}; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent, #c8a96a) 12%, transparent); }
      html .ptp-form .ptp-pair > input { flex: 1 1 0; min-width: 0; height: 34px !important; border: 0 !important; border-radius: 0 !important; background: transparent !important; box-shadow: none !important; }
      html .ptp-form .ptp-pair > input + input { border-left: 1px solid var(--border-strong, #333) !important; }
      .ptp-pair__name { display: flex; align-items: center; padding: 0 12px; border-right: 1px solid var(--border-strong, #333); background: rgba(255, 255, 255, .03);
        color: var(--muted); font-size: 12.5px; font-weight: 600; white-space: nowrap; }
      .ptp-with-seg { display: flex; gap: 8px; }
      .ptp-with-seg > input { flex: 1 1 auto; min-width: 0; }
      .ptp-seg { display: inline-flex; flex: none; height: 36px; padding: 3px; border: 1px solid var(--border-strong, #333); border-radius: var(--radius, 6px); background: var(--field, #0c0c0c); }
      .ptp-seg > :is(label, button) { display: grid !important; place-items: center; margin: 0 !important; padding: 0 12px !important; border: 0 !important; border-radius: 4px !important;
        background: transparent !important; color: var(--muted) !important; font: 500 13px/1 var(--font, inherit) !important; cursor: pointer; white-space: nowrap; box-shadow: none !important; height: auto !important; }
      .ptp-seg > :is(label:has(input:checked), button.is-on) { background: #232323 !important; color: var(--text) !important; }
      .ptp-seg input { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; max-height: 1px !important; margin: 0 !important; padding: 0 !important; }
      .ptp-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 !important; padding: 0 !important; border: 0 !important; list-style: none; }
      .ptp-chips > li { margin: 0 !important; padding: 0 !important; }
      html .ptp-chips label { display: inline-flex !important; align-items: center; gap: 6px; height: 30px; margin: 0 !important; padding: 0 12px !important;
        border: 1px solid var(--border-strong, #333) !important; border-radius: var(--radius, 6px) !important; background: transparent !important;
        color: var(--muted) !important; font: 500 13px/1 var(--font, inherit) !important; cursor: pointer; white-space: nowrap; user-select: none;
        transition: border-color .15s, color .15s, background-color .15s; }
      html .ptp-chips label:hover { border-color: #4a4a4a !important; color: var(--text) !important; }
      html .ptp-chips input[type=checkbox] { position: absolute !important; opacity: 0 !important; pointer-events: none; width: 1px !important; height: 1px !important; margin: 0 !important; }
      html .ptp-chips :is(label:has(input:checked), input:checked + label) { border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent) !important; background: color-mix(in srgb, var(--accent, #c8a96a) 9%, transparent) !important; color: ${brass} !important; }
      html .ptp-chips :is(label:has(input:checked), input:checked + label)::before { content: ""; width: 15px; height: 15px; margin-left: -2px; background: ${CHECK_URL} center / 15px no-repeat; }
      html body .ptp-btn.ptp-btn { display: inline-flex !important; align-items: center; justify-content: center; gap: 6px; height: 36px !important; margin: 0 !important; padding: 0 16px !important;
        border: 1px solid var(--border-strong, #333) !important; border-radius: var(--radius, 6px) !important; background: var(--raised, #181818) !important;
        color: var(--text) !important; font: 600 13.5px/1 var(--font, inherit) !important; letter-spacing: 0 !important; cursor: pointer; white-space: nowrap; box-shadow: none !important; text-decoration: none !important; }
      html body .ptp-btn.ptp-btn:hover { border-color: #4a4a4a !important; color: var(--text) !important; }
      html body .ptp-btn.ptp-btn--primary { border-color: ${brass} !important; background: ${brass} !important; color: #0a0a0a !important; }
      html body .ptp-btn.ptp-btn--primary:hover { background: var(--accent-hover, #dcc08a) !important; border-color: var(--accent-hover, #dcc08a) !important; color: #0a0a0a !important; }
      html body .ptp-btn.ptp-btn--ghost { border-color: transparent !important; background: transparent !important; color: var(--muted) !important; }
      html body .ptp-btn.ptp-btn--ghost:hover { color: var(--text) !important; border-color: transparent !important; }
      html body .ptp-btn.ptp-btn--sm { height: 30px !important; padding: 0 12px !important; font-size: 13px !important; }
      html body .ptp-btn.ptp-btn.is-on { border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent) !important; background: color-mix(in srgb, var(--accent, #c8a96a) 9%, transparent) !important; color: ${brass} !important; }
      .ptp-btn .ptp-ico { width: 16px; height: 16px; }
      .ptp-badge-n { display: inline-grid; place-items: center; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: ${brass}; color: #0a0a0a; font: 700 11px/1 var(--font, inherit); }
      .ptp-badge-n[hidden] { display: none; }
      .ptp-q { position: relative; flex: 1 1 auto; min-width: 0; }
      .ptp-q > .ptp-ico { position: absolute; left: 13px; top: 50%; width: 17px; height: 17px; transform: translateY(-50%); color: var(--faint); pointer-events: none; z-index: 1; }
      .ptp-q:focus-within > .ptp-ico { color: ${brass}; }
      html .ptp-form .ptp-q > input { padding-left: 40px !important; }
      .ptp-big { display: flex; gap: 10px; align-items: center; }
      html body .ptp-form .ptp-big :is(input, .ptp-btn) { height: 44px !important; font-size: 15px !important; }
      html body .ptp-form .ptp-big > input:not(.ptp-btn) { width: 140px !important; flex: none; }
      html body .ptp-form .ptp-big > .ptp-btn--primary { padding: 0 24px !important; }
      .ptp-head { display: flex; align-items: center; gap: 10px; padding: 12px 18px; border-bottom: 1px solid var(--hairline, var(--border)); background: var(--overlay-head, rgba(255, 255, 255, .018));
        font: 600 11px/1 var(--font, inherit); letter-spacing: .14em; text-transform: uppercase; color: var(--text); }
      .ptp-head .ptp-ico { color: ${brass}; }
      .ptp-head__count { margin-left: auto; letter-spacing: 0; text-transform: none; font-weight: 500; font-size: 12.5px; color: var(--muted); }
      .ptp-foot { display: flex !important; flex-wrap: wrap; align-items: center; gap: 10px; margin: 0 !important; padding: 14px 0 0 !important; border-top: 1px solid var(--hairline, var(--border)); }
      .ptp-foot > :first-child { margin-right: auto; color: var(--muted); font-size: 13px; }
      .ptp-foot .search-form__footer__buttons { display: flex; align-items: center; gap: 6px; }
      html .ptp-form .ptp-foot select { width: 150px !important; height: 30px !important; min-height: 0 !important; padding-top: 0 !important; padding-bottom: 0 !important; color: var(--muted) !important; }   /* As tall as the buttons beside them */
      html .ptp-old { display: none !important; }
      html .search-form:has(.ptp-form) { max-width: none !important; }
      html .toggleable-search-form:has(.ptp-form) .toggleable-search-form__toggler-container { max-width: none !important; }
      html .ptp-flush > .panel__body { padding: 0 !important; }
      html .panel.ptp-adv-panel { overflow: visible !important; }   /* Pop-overs must not be clipped */
      @media (max-width: 700px) {
        .ptp-big { flex-wrap: wrap; gap: 8px; }
        .ptp-big > .ptp-q { flex: 1 1 100%; }
        html body .ptp-form .ptp-big > input:not(.ptp-btn) { flex: 1 1 0; min-width: 0; width: auto !important; }
        html body .ptp-form .ptp-big > .ptp-btn:nth-child(2) { flex: 1 1 100%; }
        html body .ptp-form .ptp-big :is(input, .ptp-btn) { font-size: 16px !important; }
        .ptp-head { padding-left: 12px; padding-right: 12px; }
      }
    `);

    /* ==== Header ============================================================ */
    function header(mode) {
      const hdr = $('#header'), bar = hdr && $('.search-bar', hdr), uname = $('#userinfo_username'), major = $('#userinfo_major'), minor = $('#userinfo_minor');
      const fields = bar ? $$('.search-bar__list > li', bar) : [];
      if (!hdr || !bar || !uname || !major || !minor || !fields.length) return;

      // Staff Inbox and Comments move into More
      const moreMenu = $('#nav_more .user-info-bar__drop-down-menu');
      if (moreMenu) {
        [...(S.moveToMore || ['nav_comments', 'nav_staffinbox'])].forEach((id) => {
          const li = document.getElementById(id), a = li && $('a', li);
          if (!a) return;
          a.className = 'user-info-bar__drop-down-menu__link';
          moreMenu.prepend(h('li.user-info-bar__drop-down-menu__item', { dataset: { from: id } }, a));
          li.remove();
        });
      }

      const NAMES = { searchbar_torrents: 'Movies', searchbar_people: 'People', searchbar_collections: 'Collections', searchbar_requests: 'Requests',
        searchbar_forums: 'Forums', searchbar_log: 'Log', searchbar_users: 'Users' };
      const scopes = fields.map((li) => ({ li, input: $('input.search-bar__search-field__input, input[type=text]', li),
        name: NAMES[li.id] || ($('input', li)?.placeholder || 'Search').replace(/^./, (c) => c.toUpperCase()) })).filter((s) => s.input);
      const byPage = { '/torrents.php': 'Movies', '/artist.php': 'People', '/collages.php': 'Collections', '/requests.php': 'Requests',
        '/forums.php': 'Forums', '/log.php': 'Log', '/user.php': 'Users' };
      let current = scopes.find((s) => s.name === byPage[path]) || scopes.find((s) => s.name === store.get('scope')) || scopes[0];

      const mid = h('div.ptp-ubar__mid');
      let use = (scope) => { current = scope; };

      if (mode === 'classic') {
        // Classic: PTP's own boxes, all seven side by side, each sized to its name
        scopes.forEach((s) => {
          s.li.prepend(icon(s.name, 'ptp-ico ptp-box__icon'));
          s.input.placeholder = s.name;
          s.li.style.setProperty('--n', String(s.name.length));
        });
        mid.append(bar);
      } else {
        // Scope: a menu
        const isMenu = mode === 'scope', isStrip = mode === 'strip';
        const label = h('span.ptp-scope__name');
        const btnIcon = h('span.ptp-ico.ptp-scope__cur');
        const btn = isMenu ? h('button.ptp-scope__btn', { type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false', title: 'Choose What To Search' }, btnIcon, label, icon('chev')) : null;
        const menu = isMenu ? h('div.ptp-scope__menu', { role: 'menu', hidden: true }) : null;
        const tabs = isMenu ? null : h(`div.ptp-scope__tabs${isStrip ? '.ptp-scope__tabs--icons' : ''}`, { role: 'tablist' });
        const kbd = h('kbd.ptp-scope__kbd', { title: 'Press / To Search' }, '/');
        const glass = icon('search', 'ptp-ico ptp-scope__glass');
        mid.append(...(isStrip ? [tabs, h('span.ptp-scope__sep'), glass, bar, kbd] : [btn, glass, bar, kbd, menu, tabs]).filter(Boolean));
        const close = () => { if (!menu) return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
        const open = () => { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); ($('.is-on', menu) || menu.firstChild)?.focus(); };
        use = (scope, focus) => {
          current = scope;
          scopes.forEach((s) => s.li.classList.toggle('is-active', s === scope));
          label.textContent = scope.name;
          btnIcon.innerHTML = ICON[scope.name] || ICON.search;
          scope.input.placeholder = `Search ${scope.name.toLowerCase()}…`;
          $$('button', menu || tabs).forEach((b) => { const on = b.dataset.scope === scope.name; b.classList.toggle('is-on', on); if (tabs) b.setAttribute('aria-selected', String(on)); });
          if (focus) scope.input.focus();
        };
        const pick = (s) => { const typed = current.input.value; use(s, true); if (typed && !s.input.value) s.input.value = typed; store.set('scope', s.name); close(); };
        scopes.forEach((s) => (menu || tabs).append(isMenu
          ? h('button', { type: 'button', role: 'menuitem', dataset: { scope: s.name }, onclick: () => pick(s) },
            icon(s.name, 'ptp-ico ptp-scope__icon'), h('span.ptp-scope__label', {}, s.name), icon('check', 'ptp-ico ptp-scope__tick'))
          : h('button', { type: 'button', role: 'tab', dataset: { scope: s.name }, title: `Search ${s.name}`, onclick: () => pick(s) },
            ...(isStrip ? [icon(s.name, 'ptp-ico'), h('span.ptp-scope__tabname', {}, s.name)] : [s.name]))));
        if (isMenu) {
          btn.addEventListener('click', () => (menu.hidden ? open() : close()));
          menu.addEventListener('keydown', (e) => {
            const items = $$('button', menu), i = items.indexOf(document.activeElement);
            if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
            if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
            if (e.key === 'Escape') { close(); btn.focus(); }
          });
          document.addEventListener('click', (e) => { if (!mid.contains(e.target)) close(); });
        }
      }

      document.addEventListener('keydown', (e) => {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        if (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName)) return;
        e.preventDefault(); current.input.focus(); current.input.select();
      });

      const ubar = h('div', { id: 'ptp-ubar' }, h('div.ptp-ubar__side.ptp-ubar__side--l', {}, uname, major), mid, h('div.ptp-ubar__side.ptp-ubar__side--r', {}, minor));
      hdr.append(ubar);
      use(current);
      document.documentElement.classList.add('ptp-hdr', `ptp-hdr--${mode}`);
      moreFix();

      // Narrower screens: when the main menu would run into the stats, it gets its own row
      const MIN_SEARCH = { scope: 340, strip: 420, unified: 600, classic: 700 };
      const fitHeader = () => {
        const root = document.documentElement, menu = $('.main-menu', hdr), list = $('.main-menu__list', hdr), stats = $('#userinfo_stats', hdr);
        root.classList.remove('ptp-hdr-menu-row', 'ptp-hdr-search-row', 'ptp-hdr-tight');
        if (innerWidth < 1280) return;
        if (menu && list && stats) {
          const fits = () => {
            const room = stats.getBoundingClientRect().left - menu.getBoundingClientRect().left - 16;
            const items = [...list.children].filter((li) => li.offsetWidth);
            return !items.length || items.at(-1).getBoundingClientRect().right - items[0].getBoundingClientRect().left <= room;
          };
          // Keep the logo, menu and stats on one line: first tighten the menu
          if (!fits()) {
            root.classList.add('ptp-hdr-tight');
            if (!fits()) { root.classList.remove('ptp-hdr-tight'); root.classList.add('ptp-hdr-menu-row'); }
          }
        }
        if (mid.getBoundingClientRect().width < (MIN_SEARCH[mode] || 340)) root.classList.add('ptp-hdr-search-row');
      };
      afterBuild.push(fitHeader);
      onResize(fitHeader);
      document.fonts?.ready.then(fitHeader);

      // One row: the link groups sit packed at each edge and the search takes all the space between them
      css.push(`
        html.ptp-hdr #header > #ptp-ubar { grid-area: ubar !important; display: grid; grid-template-columns: max-content minmax(0, 1fr) max-content; align-items: center;
          column-gap: 20px; min-height: 42px; padding: 6px 0; }
        html.ptp-hdr #header::before { grid-row: 2; }
        @media (min-width: 1280px) { html.ptp-hdr #header { grid-template-areas: "logo menu menu stats" "ubar ubar ubar ubar" !important; } }
        html.ptp-hdr.ptp-hdr-tight #header .main-menu__list { gap: 1px !important; }
        html.ptp-hdr.ptp-hdr-tight #header .main-menu__link { padding-left: 8px !important; padding-right: 8px !important; gap: 6px !important; }
        html.ptp-hdr.ptp-hdr-menu-row #header { grid-template-areas: "logo . stats" "menu menu menu" "ubar ubar ubar" !important; }
        html.ptp-hdr.ptp-hdr-menu-row #header::before { grid-row: 3; }
        html.ptp-hdr.ptp-hdr-search-row #header > #ptp-ubar { display: flex !important; flex-wrap: wrap; justify-content: space-between; gap: 8px 20px; padding: 6px 0 10px; }
        html.ptp-hdr.ptp-hdr-search-row .ptp-ubar__mid { flex: 1 1 100%; order: 3; }
        @media (max-width: 1279px) {
          html.ptp-hdr #header { grid-template-areas: "logo . stats" "menu menu menu" "ubar ubar ubar" !important; }
          html.ptp-hdr #header::before { grid-row: 3; }
          html.ptp-hdr #header > #ptp-ubar { grid-template-columns: max-content max-content; justify-content: space-between; row-gap: 8px; padding: 6px 0 10px; }
          html.ptp-hdr .ptp-ubar__mid { grid-column: 1 / -1; grid-row: 2; }
        }
        html.ptp-hdr .ptp-ubar__side { display: flex; align-items: center; min-width: 0; gap: 0; }
        html.ptp-hdr .ptp-ubar__side--l { margin-left: -7px; }
        html.ptp-hdr .ptp-ubar__side--r { margin-right: -7px; }
        /* Pills and buttons have a box of their own: the box lines up with the page, not the words inside it */
        html.ptp-hdr:not(.ptp-hdr--classic) .ptp-ubar__side--l { margin-left: 0; }
        html.ptp-hdr .ptp-ubar__side > :is(#userinfo_username, #userinfo_major, #userinfo_minor) { display: contents !important; }
        html.ptp-hdr .ptp-ubar__side .user-info-bar__item { margin: 0 !important; }
        html.ptp-hdr .ptp-ubar__side .user-info-bar__link { padding-left: 7px !important; padding-right: 7px !important; white-space: nowrap; }
        html.ptp-hdr .ptp-ubar__mid { position: relative; display: flex; align-items: center; min-width: 0; height: 38px; }
        html.ptp-hdr #ptp-ubar .search-bar { grid-area: auto !important; flex: 1 1 auto; min-width: 0; margin: 0 !important; padding: 0 !important; border: 0 !important; }
        html.ptp-hdr #ptp-ubar .search-bar input.search-bar__search-field__input { width: 100% !important; height: 36px !important; margin: 0 !important; padding: 0 10px !important;
          border: 0 !important; border-radius: 0 !important; background: transparent !important; box-shadow: none !important; color: var(--text) !important; font-size: 13.5px !important; }
        html.ptp-hdr #ptp-ubar .search-bar input.search-bar__search-field__input::placeholder { color: var(--faint) !important; opacity: 1; }
        html.ptp-hdr #ptp-ubar .search-bar__results { left: -1px !important; right: -1px !important; top: calc(100% + 6px) !important; width: auto !important; z-index: 1001; }
        @keyframes ptp-noir-drop { from { opacity: 0; clip-path: inset(0 0 100% 0); } to { opacity: 1; clip-path: inset(0 0 0 0); } }

        /* Scope, Unified and Strip: one bordered field */
        html.ptp-hdr:not(.ptp-hdr--classic) .ptp-ubar__mid { border: 1px solid var(--border-strong, #333); border-radius: var(--radius, 6px); background: var(--field, #0c0c0c);
          transition: border-color .15s, box-shadow .15s; }
        html.ptp-hdr:not(.ptp-hdr--classic) .ptp-ubar__mid:focus-within { border-color: ${brass}; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent, #c8a96a) 12%, transparent); }
        html.ptp-hdr:not(.ptp-hdr--classic) #ptp-ubar .search-bar__list { display: block !important; margin: 0 !important; }
        html.ptp-hdr:not(.ptp-hdr--classic) #ptp-ubar .search-bar__list > li { display: none !important; position: static !important; }
        html.ptp-hdr:not(.ptp-hdr--classic) #ptp-ubar .search-bar__list > li.is-active { display: block !important; }
        html.ptp-hdr .ptp-scope__glass { flex: none; width: 15px; height: 15px; margin-left: 12px; color: var(--faint); }
        html.ptp-hdr .ptp-ubar__mid:focus-within .ptp-scope__glass { color: ${brass}; }
        html.ptp-hdr .ptp-scope__kbd { flex: none; margin-right: 8px; padding: 1px 6px; border: 1px solid var(--border-strong, #333); border-radius: 4px; background: none;
          color: var(--faint); font: 600 10.5px/1.4 var(--font, inherit); box-shadow: none; }
        html.ptp-hdr .ptp-ubar__mid:focus-within .ptp-scope__kbd { visibility: hidden; }

        /* Scope menu */
        html.ptp-hdr .ptp-scope__btn { display: flex; align-items: center; gap: 6px; flex: none; height: 100%; margin: 0; padding: 0 9px 0 12px !important; border: 0 !important;
          border-right: 1px solid var(--border-strong, #333) !important; border-radius: var(--radius, 6px) 0 0 var(--radius, 6px) !important;
          background: transparent !important; color: var(--text) !important; font: 600 13px/1 var(--font, inherit) !important; letter-spacing: 0 !important; cursor: pointer; box-shadow: none !important; }
        html.ptp-hdr .ptp-scope__btn:hover { background: rgba(255, 255, 255, .03) !important; }
        html.ptp-hdr .ptp-scope__btn .ptp-ico { width: 15px; height: 15px; color: var(--faint); transition: transform .2s; }
        html.ptp-hdr .ptp-scope__btn .ptp-scope__cur { color: ${brass}; }
        html.ptp-hdr .ptp-scope__btn[aria-expanded="true"] > .ptp-ico:last-child { transform: rotate(180deg); }
        html.ptp-hdr .ptp-scope__menu { position: absolute; top: calc(100% + 6px); left: -1px; z-index: 1002; min-width: 210px; padding: 6px;
          border: 1px solid var(--hairline, #2a2a2a); border-radius: var(--radius, 6px); background: #121212; box-shadow: 0 18px 40px rgba(0, 0, 0, .6);
          animation: ptp-noir-drop .22s var(--out, cubic-bezier(.2, .7, .2, 1)) both; }
        html.ptp-hdr .ptp-scope__menu[hidden] { display: none; }
        html.ptp-hdr .ptp-scope__menu button { display: flex; align-items: center; gap: 11px; width: 100%; height: 34px; margin: 0; padding: 0 10px !important; border: 0 !important;
          border-radius: 4px !important; background: transparent !important; color: var(--muted) !important; font: 500 13px/1 var(--font, inherit) !important; letter-spacing: 0 !important;
          text-align: left; cursor: pointer; box-shadow: none !important; }
        html.ptp-hdr .ptp-scope__menu button:is(:hover, :focus-visible) { background: rgba(255, 255, 255, .05) !important; color: var(--text) !important; outline: 0; }
        html.ptp-hdr .ptp-scope__menu button.is-on { background: color-mix(in srgb, var(--accent, #c8a96a) 9%, transparent) !important; color: var(--text) !important; }
        html.ptp-hdr .ptp-scope__icon { width: 16px; height: 16px; color: var(--faint); }
        html.ptp-hdr .ptp-scope__menu button:is(:hover, :focus-visible) .ptp-scope__icon { color: var(--muted); }
        html.ptp-hdr .ptp-scope__menu button.is-on .ptp-scope__icon { color: ${brass}; }
        html.ptp-hdr .ptp-scope__label { flex: 1; }
        html.ptp-hdr .ptp-scope__tick { width: 14px; height: 14px; color: ${brass}; visibility: hidden; }
        html.ptp-hdr .ptp-scope__menu button.is-on .ptp-scope__tick { visibility: visible; }

        /* Unified: all seven as word tabs at the end of the field; the text box gives up its width first */
        html.ptp-hdr .ptp-scope__tabs { display: flex; align-items: center; gap: 1px; flex: none; padding: 3px; }
        html.ptp-hdr .ptp-scope__tabs button { display: inline-flex; align-items: center; gap: 7px; height: 30px; margin: 0; padding: 0 8px !important; border: 0 !important;
          border-radius: 4px !important; background: transparent !important; color: var(--muted) !important; font: 500 13px/1 var(--font, inherit) !important;
          letter-spacing: 0 !important; white-space: nowrap; cursor: pointer; box-shadow: none !important; }
        html.ptp-hdr .ptp-scope__tabs button:hover { color: var(--text) !important; background: rgba(255, 255, 255, .04) !important; }
        html.ptp-hdr .ptp-scope__tabs button.is-on { background: #232323 !important; color: var(--text) !important; }
        html.ptp-hdr--unified .ptp-ubar__mid > .search-bar { min-width: 110px; }
        html.ptp-hdr--unified .ptp-scope__kbd { margin-right: 4px; }

        /* Strip: all seven as icons in front of the field, the chosen one named */
        html.ptp-hdr .ptp-scope__tabs--icons { padding: 3px 0 3px 3px; }
        html.ptp-hdr .ptp-scope__tabs--icons button { padding: 0 9px !important; color: var(--faint) !important; }
        html.ptp-hdr .ptp-scope__tabs--icons button .ptp-ico { width: 15px; height: 15px; }
        html.ptp-hdr .ptp-scope__tabs--icons button.is-on { padding: 0 11px 0 10px !important; color: ${brass} !important; }
        html.ptp-hdr .ptp-scope__tabname { display: none; color: var(--text); font-weight: 600; }
        html.ptp-hdr .ptp-scope__tabs--icons button.is-on .ptp-scope__tabname { display: inline; }
        html.ptp-hdr .ptp-scope__sep { flex: none; width: 1px; height: 20px; margin-left: 6px; background: var(--border-strong, #333); }

        /* Classic: seven boxes sharing the space, each sized to its name */
        html.ptp-hdr--classic #ptp-ubar .search-bar__list { display: flex !important; gap: 6px !important; width: 100%; margin: 0 !important; }
        html.ptp-hdr--classic #ptp-ubar .search-bar__list > li { position: relative !important; display: flex !important; align-items: center; min-width: 0;
          flex: 1 1 calc(var(--n, 6) * 1ch + 44px); border: 1px solid var(--border-strong, #333); border-radius: var(--radius, 6px); background: var(--field, #0c0c0c);
          transition: border-color .15s, box-shadow .15s; }
        html.ptp-hdr--classic #ptp-ubar .search-bar__list > li:focus-within { border-color: ${brass}; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent, #c8a96a) 12%, transparent); }
        html.ptp-hdr--classic .ptp-box__icon { flex: none; width: 14px; height: 14px; margin-left: 10px; color: var(--faint); pointer-events: none; }
        html.ptp-hdr--classic #ptp-ubar .search-bar__list > li:focus-within .ptp-box__icon { color: ${brass}; }
        html.ptp-hdr--classic #ptp-ubar .search-bar input.search-bar__search-field__input { flex: 1 1 auto; min-width: 0 !important; padding: 0 8px 0 7px !important; font-size: 13px !important; }
        html.ptp-hdr--classic #ptp-ubar .search-bar__list > li > form { flex: 1 1 auto; min-width: 0; display: flex; }
        html.ptp-hdr--classic #ptp-ubar .search-bar__results { left: -1px !important; right: auto !important; min-width: 280px; }
      `);

      // Smaller screens, every header style
      css.push(`
        @media (max-width: 1100px) {
          html.ptp-hdr #header { grid-template-areas: "logo stats" "menu menu" "ubar ubar" !important; }
          html.ptp-hdr #header > #ptp-ubar { grid-template-columns: minmax(0, 1fr); row-gap: 4px; padding: 2px 0 10px; }
          html.ptp-hdr .ptp-ubar__mid { grid-column: 1; grid-row: 3; }
          html.ptp-hdr .ptp-ubar__side, html.ptp-hdr .ptp-ubar__side--r { justify-content: flex-start; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; margin: 0 -7px; }
          html.ptp-hdr .ptp-ubar__mid { margin-top: 4px; }
          html.ptp-hdr--classic .ptp-ubar__mid { height: auto; }
          html.ptp-hdr--classic #ptp-ubar .search-bar__list { flex-wrap: wrap; }
          html.ptp-hdr--classic #ptp-ubar .search-bar__list > li { flex-basis: 130px; height: 36px; }
        }
        @media (max-width: 900px) {
          html.ptp-hdr:is(.ptp-hdr--unified, .ptp-hdr--strip) .ptp-ubar__mid { flex-wrap: wrap; height: auto; }
          html.ptp-hdr--unified .ptp-ubar__mid > .search-bar { flex-basis: 0; }
          html.ptp-hdr:is(.ptp-hdr--unified, .ptp-hdr--strip) .ptp-scope__tabs { flex: 1 1 100%; order: 9; overflow-x: auto; scrollbar-width: none; border-top: 1px solid var(--border-strong, #333); }
          html.ptp-hdr--strip .ptp-scope__sep { display: none; }
        }
        @media (max-width: 700px) {
          html.ptp-hdr #header { grid-template-areas: "logo" "stats" "menu" "ubar" !important; }
          html.ptp-hdr .ptp-scope__kbd { display: none; }
          html.ptp-hdr #ptp-ubar .search-bar input.search-bar__search-field__input { font-size: 16px !important; }
        }
      `);
    }

    // The link rows scroll sideways, which would clip the More menu, so it opens as a fixed layer under its button
    function moreFix() {
      const more = $('#nav_more'), dd = more && $('.user-info-bar__drop-down-menu', more);
      const opener = more && [...more.children].find((c) => c !== dd);
      if (!dd || !opener) return;
      const place = () => {
        const r = more.getBoundingClientRect(), vw = document.documentElement.clientWidth;
        dd.style.setProperty('--ptp-dd-top', `${Math.round(r.bottom)}px`);
        dd.style.setProperty('--ptp-dd-right', `${Math.max(8, Math.round(vw - r.right))}px`);
      };
      const shut = () => more.classList.remove('is-open');
      more.addEventListener('pointerenter', place);
      more.addEventListener('focusin', place);
      opener.addEventListener('click', (e) => { e.preventDefault(); place(); more.classList.toggle('is-open'); });
      document.addEventListener('click', (e) => { if (!more.contains(e.target)) shut(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
      window.addEventListener('scroll', () => { if (more.matches('.is-open, :hover, :focus-within')) place(); }, { passive: true });
      onResize(place);
      css.push(`
        html.ptp-hdr #ptp-ubar #nav_more > .user-info-bar__drop-down-menu { position: fixed !important; top: var(--ptp-dd-top, 120px) !important; right: var(--ptp-dd-right, 12px) !important;
          left: auto !important; z-index: 1003; max-height: calc(100vh - var(--ptp-dd-top, 120px) - 12px); overflow-y: auto; box-shadow: 0 18px 40px rgba(0, 0, 0, .6); }
        html.ptp-hdr #ptp-ubar #nav_more.is-open > .user-info-bar__drop-down-menu { display: block; animation: ptp-noir-drop .22s var(--out, cubic-bezier(.2, .7, .2, 1)) both; }
        @media (max-width: 700px) { html.ptp-hdr #ptp-ubar #nav_more > .user-info-bar__drop-down-menu { left: 12px !important; right: 12px !important; } }
      `);
    }

    /* ==== Advanced search on Movies and Collections ========================= */
    function advanced(style) {
      const form = $$('form').find((f) => $('.filter_torrents .panel__body', f) && f.elements.searchstr);
      if (!form || form.id === 'request-search-form') return;
      const body = $('.filter_torrents .panel__body', form);
      const el = (n) => form.elements[n] instanceof RadioNodeList ? form.elements[n][0] : form.elements[n];
      const used = new Set();
      const take = (n) => { const e = n && el(n); if (e) used.add(e); return e; };
      const tokenSrc = [];   // [label, element] for the toolbar's tokens
      const pair = (name, a, b, la, lb) => {
        const x = take(a), y = take(b);
        if (x && la) tokenSrc.push([la, x]); if (y && lb) tokenSrc.push([lb, y]);
        return x || y ? h('div.ptp-pair', {}, name ? h('span.ptp-pair__name', {}, name) : null, x, y) : null;
      };
      const seg = (n) => {
        const radios = form.elements[n] instanceof RadioNodeList ? [...form.elements[n]] : [];
        if (!radios.length) return null;
        radios.forEach((r) => used.add(r));
        return h('div.ptp-seg', {}, radios.map((r) => { const l = r.closest('label') || r; l.className = ''; return l; }));
      };
      const withSeg = (field, radios) => { const f = take(field), s = seg(radios); return f ? (s ? h('div.ptp-with-seg', {}, f, s) : f) : null; };

      // Friendlier placeholders (before anything moves: moved fields leave form.elements until re-attached)
      const ph = (n, text, test) => { const e = el(n); if (e && (!test || test.test(e.placeholder))) e.placeholder = text; };
      ['imdbrating', 'ptprating'].forEach((n) => ph(n, 'Min rating', /rating/i));
      ph('imdbvotes', 'Min votes', /votes/i); ph('ptpvotes', 'Min votes', /votes/i);
      if (style === 'sections') ph('remasteryear', 'Edition year');
      ph('mcrating', style === 'sections' ? 'Min score' : 'Metacritic'); ph('rtrating', style === 'sections' ? 'Min score' : 'Rotten Tomatoes');
      if (el('searchstr') && !el('searchstr').placeholder) el('searchstr').placeholder = 'Movie name or IMDb link';

      const submit = $('.search-form__footer input[type=submit]', form) || $('input[type=submit]', form);
      if (submit) { used.add(submit); submit.className = 'ptp-btn ptp-btn--primary'; if (/^filter/i.test(submit.value)) submit.value = style === 'sections' && path === '/collages.php' ? 'Filter Collection' : 'Filter'; }
      const search = take('searchstr'), year = take('year');
      if (year) tokenSrc.push(['Year', year]);
      const types = $('ul.list--inline-full-width', body) || $('[name="filter_cat[1]"]', form)?.closest('ul');
      if (types) { types.className = 'ptp-chips'; $$('input', types).forEach((i) => used.add(i)); }
      const order = take('order_by');
      const tagsToggle = [...$$('a.form__input', body)].find((a) => /tags/i.test(a.textContent));
      if (tagsToggle) { tagsToggle.className = 'ptp-adv__taglink'; tagsToggle.textContent = 'Tag List'; }
      const tagList = $('#taglist', body);
      const footer = $('.search-form__footer', body);
      const basic = $('#filter_torrents_typetext_div', body);

      // Every control, once
      const T = (key, label, name) => { const e = take(name); if (e) tokenSrc.push([label, e]); return e; };
      const C = {
        director: T('director', 'Director', 'artistname'), edition: T('edition', 'Edition', 'remastertitle'), language: T('language', 'Language', 'language'), runtime: T('runtime', 'Runtime', 'runtime'),
        container: T('container', 'Container', 'encoding'), codec: T('codec', 'Codec', 'format'), source: T('source', 'Source', 'media'), resolution: T('resolution', 'Resolution', 'resolution'),
        release: T('release', 'Release Type', 'scene'), filelist: T('filelist', 'File List', 'filelist'),
        editionYear: T('editionYear', 'Edition Year', 'remasteryear'), subtitles: T('subtitles', 'Subtitles', 'subtitles'), leech: T('leech', 'Leech Type', 'freetorrent'), grouping: T('grouping', 'Grouping', 'grouping'),
        orderWay: take('order_way'),
      };
      const named = style === 'sections';
      C.imdb = pair(named ? 'IMDb' : '', 'imdbrating', 'imdbvotes', 'IMDb ≥', 'IMDb Votes');
      C.ptp = pair(named ? 'PTP' : '', 'ptprating', 'ptpvotes', 'PTP ≥', 'PTP Votes');
      if (named) { C.mc = pair('Metacritic', 'mcrating', null, 'Metacritic ≥'); C.rt = pair('Rotten Tomatoes', 'rtrating', null, 'RT ≥'); }
      else C.mcrt = pair('', 'mcrating', 'rtrating', 'Metacritic ≥', 'RT ≥');
      const ctry = el('countrylist'), tagf = el('taglist');
      C.countries = withSeg('countrylist', 'country_type'); if (ctry) tokenSrc.push(['Countries', ctry]);
      C.tags = withSeg('taglist', 'tags_type'); if (tagf) tokenSrc.push(['Tags', tagf]);
      // Anything else the form has gets a place of its own
      const extras = [];
      [...form.elements].forEach((e) => {
        if (used.has(e) || e.type === 'hidden' || /^(submit|button|reset)$/.test(e.type) || (footer && footer.contains(e)) || e.closest('.ptp-form')) return;
        if (e.type === 'radio' || e.type === 'checkbox') return;
        const name = (e.placeholder || (e.tagName === 'SELECT' ? e.options[0]?.text : e.name) || e.name).replace(/^./, (c) => c.toUpperCase());
        used.add(e); tokenSrc.push([name, e]); extras.push([name, e]);
      });
      const cell = (label, ...nodes) => (nodes.some(Boolean) ? h('div.ptp-adv__cell', {}, h('span.ptp-lbl', {}, label), ...nodes) : null);
      const LABEL = { director: 'Director', edition: 'Edition Title', language: 'Language', runtime: 'Runtime', container: 'Container', codec: 'Codec', source: 'Source',
        resolution: 'Resolution', imdb: 'IMDb', ptp: 'PTP', mcrt: 'Metacritic · Rotten Tomatoes', release: 'Release Type', countries: 'Countries', tags: 'Tags',
        filelist: 'File List', orderWay: 'Order', editionYear: 'Edition Year', subtitles: 'Subtitles', leech: 'Leech Type', grouping: 'Grouping' };
      const cellOf = (k) => cell(LABEL[k], C[k], k === 'tags' ? tagsToggle : null);
      const extraCells = () => extras.map(([n, e]) => cell(n, e));

      if (footer) {
        footer.className = 'ptp-foot';
        $$('input[type=button], input[type=submit], input[type=reset], button', footer).forEach((b) => { if (b !== submit) b.className = 'ptp-btn ptp-btn--ghost ptp-btn--sm'; });
      }
      if (basic) basic.classList.add('ptp-adv__mode');
      const finish = (wrap, modeHost) => {
        [...body.children].forEach((c) => { if (c !== basic) c.classList.add('ptp-old'); });
        body.append(wrap);
        if (basic && modeHost) modeHost(basic);
        body.closest('.panel')?.classList.add('ptp-adv-panel');
      };
      css.push(`
        .ptp-adv__cell { min-width: 0; position: relative; }
        .ptp-adv__taglink { position: absolute; top: -1px; right: 0; font-size: 11px; color: var(--muted) !important; cursor: pointer; }
        .ptp-adv__taglink:hover { color: ${brass} !important; }
        html .ptp-form #taglist { margin: 14px 0 0 !important; }
        .ptp-adv__mode { margin: 0 6px 0 0; font-size: 12px; }
        .ptp-adv__mode a { color: var(--muted) !important; font-weight: 500 !important; }
        .ptp-adv__mode a:hover { color: var(--text) !important; }
      `);

      /* -- Search first: big bar, chips, everything else in a drawer -- */
      if (style === 'drawer') {
        const keys = ['director', 'edition', 'language', 'runtime', 'container', 'codec', 'source', 'resolution', 'imdb', 'ptp', 'mcrt', 'release', 'countries', 'tags', 'filelist', 'orderWay', 'editionYear', 'subtitles', 'leech', 'grouping'];
        const grid = h('div.ptp-adv__grid', {}, keys.map(cellOf).filter(Boolean), extraCells());
        const drawer = h('div.ptp-adv__drawer', {}, h('div.ptp-adv__drawer-in', {}, grid, tagList));
        const countEl = h('span.ptp-badge-n');
        const toggle = h('button.ptp-btn.ptp-btn--sm.ptp-adv__toggle', { type: 'button', 'aria-expanded': 'false' }, icon('tune'), 'Filters', countEl);
        const count = () => {
          const n = [...grid.querySelectorAll('input[type=text], select')].filter((e) => e.name !== 'order_way' && isActive(e)).length;   // Sort direction is not a filter
          countEl.textContent = n || ''; countEl.hidden = !n;
          return n;
        };
        const setOpen = (on) => { drawer.classList.toggle('is-open', on); drawer.inert = !on;   // Closed, its fields are out of reach of Tab too
           toggle.setAttribute('aria-expanded', String(on)); toggle.classList.toggle('is-on', on); };
        toggle.addEventListener('click', () => { const on = !drawer.classList.contains('is-open'); setOpen(on); store.set('advOpen', on); });
        grid.addEventListener('input', count); grid.addEventListener('change', count);
        const row2 = h('div.ptp-adv__row', {}, types, h('span.ptp-adv__spacer'), toggle, order ? h('div.ptp-adv__sort', {}, order) : null);
        finish(h('div.ptp-adv.ptp-form', {}, h('div.ptp-big', {}, h('div.ptp-q', {}, icon('search'), search), year, submit), row2, drawer, footer), (b) => row2.insertBefore(b, toggle));
        setOpen(count() > 0 || store.get('advOpen', false));
        css.push(`
          .ptp-adv { display: grid; gap: 0; }
          .ptp-adv > .ptp-big { padding: 2px 0 14px; }
          .ptp-adv__row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding-bottom: 14px; }
          .ptp-adv__spacer { flex: 1; }
          html .ptp-adv .ptp-adv__sort select { width: 230px !important; height: 30px !important; font-size: 13px !important; }
          .ptp-adv__drawer { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows .35s var(--out, cubic-bezier(.2, .7, .2, 1)), opacity .25s ease; }
          .ptp-adv__drawer.is-open { grid-template-rows: 1fr; opacity: 1; }
          .ptp-adv__drawer-in { min-height: 0; overflow: hidden; }
          .ptp-adv__drawer.is-open .ptp-adv__drawer-in { overflow: visible; }
          .ptp-adv__grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px 14px; padding: 18px 0 20px; border-top: 1px solid var(--hairline, var(--border)); }
          @media (max-width: 1100px) { .ptp-adv__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
          @media (max-width: 700px) {
            .ptp-adv__grid { grid-template-columns: minmax(0, 1fr); gap: 12px; }
            .ptp-adv__row .ptp-adv__spacer { display: none; }
            .ptp-adv__sort { flex: 1 1 160px; }
            html .ptp-adv .ptp-adv__sort select { width: 100% !important; }
          }
        `);
      }

      /* -- Sectioned panel: everything visible in labelled rows -- */
      if (style === 'sections') {
        const row = (k, cls, ...nodes) => (nodes.flat().some(Boolean) ? h('div.ptp-advs__sec', {}, h('span.ptp-lbl.ptp-advs__k', {}, k), h('div.ptp-advs__v' + (cls ? '.' + cls : ''), {}, ...nodes)) : null);
        const tagsBox = C.tags ? h('div.ptp-adv__cell', {}, C.tags, tagsToggle) : null;
        const extra = [C.editionYear, C.subtitles, C.leech, C.grouping, ...extras.map(([, e]) => e)].filter(Boolean);
        const title = path === '/collages.php' ? 'Search This Collection' : 'Search Movies';
        const sortRow = h('div.ptp-advs__sort', {}, order, C.orderWay);
        if (footer && submit) footer.append(submit);
        finish(h('div.ptp-advs.ptp-form', {},
          h('div.ptp-head', {}, icon('tune'), h('span', {}, title)),
          row('Find', 'ptp-advs__find', h('div.ptp-q', {}, icon('search'), search), year, C.director, C.edition),
          row('Format', 'ptp-advs__six', C.container, C.codec, C.source, C.resolution, C.release, C.runtime),
          row('Ratings', 'ptp-advs__four', C.imdb, C.ptp, C.mc, C.rt),
          row('Details', 'ptp-advs__four', C.language, C.countries, tagsBox, C.filelist),
          extra.length ? row('More', 'ptp-advs__four', extra) : null,
          tagList ? h('div.ptp-advs__taglist', {}, tagList) : null,
          row('Type', '', types),
          row('Sort', '', sortRow),
          footer ? h('div.ptp-advs__foot', {}, footer) : null), (b) => sortRow.append(b));
        body.closest('.panel')?.classList.add('ptp-flush');
        if (!footer && submit) $('.ptp-advs', body).append(h('div.ptp-advs__foot', {}, h('div.ptp-foot', {}, h('span'), submit)));
        css.push(`
          .ptp-advs__sec { display: grid; grid-template-columns: 110px minmax(0, 1fr); align-items: center; padding: 12px 18px; border-bottom: 1px solid var(--hairline, var(--border)); }
          .ptp-advs__k { margin: 0; }
          .ptp-advs__v { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; min-width: 0; }
          .ptp-advs__find { grid-template-columns: minmax(0, 2.2fr) 100px minmax(0, 1fr) minmax(0, 1fr); }
          .ptp-advs__six { grid-template-columns: repeat(6, minmax(0, 1fr)); }
          .ptp-advs__four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
          .ptp-advs__sort { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
          html .ptp-advs .ptp-advs__sort select { width: 200px !important; }
          .ptp-advs__taglist { padding: 0 18px 12px 146px; border-bottom: 1px solid var(--hairline, var(--border)); }
          .ptp-advs__taglist:has(#taglist[style*="none"]), .ptp-advs__taglist:has(#taglist.hidden) { display: none; }
          .ptp-advs__foot { padding: 0 18px 14px; }
          .ptp-advs__foot > .ptp-foot { border-top: 0; }
          .ptp-advs .ptp-adv__cell:has(> .ptp-adv__taglink) { display: flex; align-items: center; gap: 10px; }
          .ptp-advs .ptp-adv__cell > .ptp-with-seg { flex: 1 1 auto; min-width: 0; }
          html .ptp-advs .ptp-adv__taglink { position: static; flex: none; }
          @media (max-width: 1279px) {
            .ptp-advs__six { grid-template-columns: repeat(3, minmax(0, 1fr)); }
            .ptp-advs__four { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          }
          @media (max-width: 900px) {
            .ptp-advs__find { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .ptp-advs__find > .ptp-q { grid-column: 1 / -1; }
          }
          @media (max-width: 700px) {
            .ptp-advs__sec { grid-template-columns: minmax(0, 1fr); gap: 8px; padding: 12px; }
            .ptp-advs__six, .ptp-advs__four { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .ptp-advs__taglist { padding: 0 12px 12px; }
            .ptp-advs__foot { padding: 0 12px 12px; }
            html .ptp-advs .ptp-advs__sort select { width: 100% !important; flex: 1 1 140px; }
          }
          @media (max-width: 480px) { .ptp-advs__six, .ptp-advs__four, .ptp-advs__find { grid-template-columns: minmax(0, 1fr); } }
        `);
      }

      /* -- Filter toolbar: one row of pop-overs, tokens for what is active -- */
      if (style === 'toolbar') {
        const groups = [
          ['Format', ['container', 'codec', 'source', 'resolution', 'release', 'runtime']],
          ['Ratings', ['imdb', 'ptp', 'mcrt']],
          ['Tags & Places', ['tags', 'countries', 'language']],
          ['Details', ['director', 'edition', 'filelist', 'editionYear', 'subtitles', 'leech', 'grouping', 'orderWay']],
        ];
        const pops = [];
        const closeAll = (except) => pops.forEach((p) => { if (p !== except) { p.pop.hidden = true; p.btn.classList.remove('is-open'); p.btn.setAttribute('aria-expanded', 'false'); } });
        const makePop = (name, content, fieldsOf) => {
          const badge = h('span.ptp-badge-n', { hidden: true });
          const btn = h('button.ptp-btn.ptp-btn--sm.ptp-advt__btn', { type: 'button', 'aria-expanded': 'false' }, name, badge, icon('chev'));
          const clear = h('button.ptp-btn.ptp-btn--ghost.ptp-btn--sm', { type: 'button', onclick: () => { fieldsOf().forEach(clearField); refresh(); } }, 'Clear');
          const apply = h('button.ptp-btn.ptp-btn--primary.ptp-btn--sm', { type: 'button', onclick: () => submitForm(form, submit) }, 'Apply');
          const pop = h('div.ptp-advt__pop', { hidden: true }, content, h('div.ptp-advt__popfoot', {}, clear, apply));
          const wrap = h('div.ptp-advt__menu', {}, btn, pop);
          const p = { btn, pop, badge, fieldsOf, wrap };
          btn.addEventListener('click', () => {
            const show = pop.hidden; closeAll(p); pop.hidden = !show; btn.classList.toggle('is-open', show); btn.setAttribute('aria-expanded', String(show));
            if (show) { pop.classList.remove('is-right'); const r = pop.getBoundingClientRect(); if (r.right > document.documentElement.clientWidth - 8) pop.classList.add('is-right'); }
          });
          pops.push(p);
          return wrap;
        };
        const fieldsIn = (node) => () => [...node.querySelectorAll('input[type=text], input:not([type]), select, input[type=checkbox]')].filter((e) => e.name !== 'order_way');
        const menus = groups.map(([name, keys]) => {
          const grid = h('div.ptp-advt__grid', {}, keys.map(cellOf).filter(Boolean), name === 'Details' ? extraCells() : null);
          if (!grid.children.length) return null;
          const content = h('div', {}, grid, name === 'Tags & Places' ? tagList : null);
          return makePop(name, content, fieldsIn(grid));
        }).filter(Boolean);
        if (types) menus.push(makePop('Type', h('div.ptp-advt__types', {}, types), fieldsIn(types)));
        $$('input[type=checkbox]', types || h('div')).forEach((b) => {
          const l = b.closest('label') || (b.id && $(`label[for="${b.id}"]`, form));
          tokenSrc.push(['Type', b, () => (l ? l.textContent.trim() : 'On')]);
        });

        const tokens = h('div.ptp-advt__tokens');
        function refresh() {
          tokens.replaceChildren();
          const active = tokenSrc.filter(([, e]) => isActive(e));
          active.forEach(([label, e, text]) => tokens.append(h('span.ptp-advt__token', {}, h('span.ptp-advt__tk', {}, label), ' ', h('b', {}, text ? text() : valueText(e)),
            h('button', { type: 'button', title: 'Remove', onclick: () => { clearField(e); submitForm(form, submit); } }, icon('x')))));
          if (active.length > 1) tokens.append(h('button.ptp-advt__clear', { type: 'button', onclick: () => { active.forEach(([, e]) => clearField(e)); submitForm(form, submit); } }, 'Clear All'));
          pops.forEach((p) => { const n = p.fieldsOf().filter(isActive).length; p.badge.textContent = n || ''; p.badge.hidden = !n; p.btn.classList.toggle('is-on', n > 0); });
        }
        const barEl = h('div.ptp-advt__bar', {}, h('div.ptp-q', {}, icon('search'), search), year,
          h('div.ptp-advt__menus', {}, menus), order ? h('div.ptp-advt__sort', {}, order) : null, submit);
        document.addEventListener('click', (e) => { if (!barEl.contains(e.target)) closeAll(); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
        form.addEventListener('change', refresh);
        const below = h('div.ptp-advt__below', {}, tokens);
        finish(h('div.ptp-advt.ptp-form', {}, barEl, below, footer), (b) => below.append(b));
        refresh();
        css.push(`
          .ptp-advt { display: grid; gap: 0; }
          .ptp-advt__bar { position: relative; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
          html .ptp-advt .ptp-advt__bar > input[name=year] { width: 90px !important; flex: none; }
          .ptp-advt__menus { display: flex; align-items: center; gap: 6px; }
          .ptp-advt__menu { position: relative; }
          html body .ptp-advt .ptp-btn.ptp-advt__btn { height: 36px !important; }
          .ptp-advt__btn .ptp-ico { width: 14px; height: 14px; color: var(--faint); transition: transform .2s; }
          .ptp-advt__btn.is-open .ptp-ico { transform: rotate(180deg); }
          html .ptp-advt .ptp-advt__sort select { width: 200px !important; }
          .ptp-advt__pop { position: absolute; top: calc(100% + 6px); left: 0; z-index: 50; width: 480px; max-width: calc(100vw - 24px); padding: 14px;
            border: 1px solid var(--hairline, #2a2a2a); border-radius: var(--radius, 6px); background: #121212; box-shadow: 0 18px 40px rgba(0, 0, 0, .6);
            animation: ptp-noir-drop .22s var(--out, cubic-bezier(.2, .7, .2, 1)) both; }
          .ptp-advt__pop[hidden] { display: none; }
          .ptp-advt__pop.is-right { left: auto; right: 0; }
          .ptp-advt__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
          .ptp-advt__grid > .ptp-adv__cell:has(.ptp-with-seg, .ptp-pair) { grid-column: 1 / -1; }
          .ptp-advt__popfoot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--hairline, var(--border)); }
          .ptp-advt__below { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-height: 30px; padding: 12px 0 14px; }
          .ptp-advt__tokens { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; flex: 1 1 auto; min-width: 0; }
          .ptp-advt__token { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 4px 0 10px; border: 1px solid var(--border-strong, #333); border-radius: var(--radius, 6px);
            background: var(--raised, #181818); color: var(--muted); font-size: 12.5px; white-space: nowrap; }
          .ptp-advt__token b { color: var(--text); font-weight: 600; }
          .ptp-advt__token button { display: grid; place-items: center; width: 20px; height: 20px; margin: 0; padding: 0 !important; border: 0 !important; border-radius: 4px !important;
            background: transparent !important; color: var(--faint) !important; cursor: pointer; box-shadow: none !important; }
          .ptp-advt__token button:hover { color: var(--text) !important; background: rgba(255, 255, 255, .06) !important; }
          .ptp-advt__token button .ptp-ico { width: 12px; height: 12px; }
          .ptp-advt__clear { height: auto; margin: 0 0 0 4px; padding: 0 !important; border: 0 !important; background: none !important; color: var(--muted) !important;
            font: 500 12.5px/1 var(--font, inherit) !important; letter-spacing: 0 !important; cursor: pointer; box-shadow: none !important; }
          .ptp-advt__clear:hover { color: var(--text) !important; }
          .ptp-advt__below > .ptp-adv__mode { margin: 0 0 0 auto; }
          @media (max-width: 1279px) {
            .ptp-advt__bar > .ptp-q { flex: 1 1 100%; order: -1; }
            .ptp-advt__menus { flex: 1 1 auto; flex-wrap: wrap; }
          }
          @media (max-width: 700px) {
            .ptp-advt__menu { position: static; }
            .ptp-advt__pop, .ptp-advt__pop.is-right { left: 0; right: 0; width: auto; max-width: none; }
            .ptp-advt__grid { grid-template-columns: minmax(0, 1fr); }
            html .ptp-advt .ptp-advt__bar > input[name=year] { flex: 1 1 0; width: auto !important; min-width: 0; }
            .ptp-advt__sort { flex: 1 1 140px; }
            html .ptp-advt .ptp-advt__sort select { width: 100% !important; }
            html .ptp-advt .ptp-advt__bar input[type=text] { font-size: 16px !important; }
          }
        `);
      }
    }

    // Shared by the request and collection searches, so both cards look the same
    const REQ_CSS = `
          .ptp-req__sec { display: grid; grid-template-columns: 110px minmax(0, 1fr); align-items: start; padding: 12px 18px; border-bottom: 1px solid var(--hairline, var(--border)); }
          .ptp-req__sec:last-child { border-bottom: 0; }
          .ptp-req__k { margin: 11px 0 0; }
          .ptp-req__find { display: grid; grid-template-columns: minmax(220px, 2fr) 90px repeat(3, minmax(120px, 1fr)) repeat(2, minmax(170px, 210px)); gap: 8px; }
          .ptp-req__sec--formats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 28px; }
          .ptp-req__line { display: grid; grid-template-columns: 110px minmax(0, 1fr); align-items: start; }
          .ptp-req__line > .ptp-req__name { padding-top: 8px; }
          html .ptp-req .ptp-chips :is(label) { height: 28px; padding: 0 10px !important; font-size: 12.5px !important; }
          .ptp-req__opts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
          .ptp-req__gp { display: inline-flex; align-items: center; gap: 10px; }
          .ptp-req__gpname { color: var(--muted); font-size: 13px; }
          .ptp-req__div { width: 1px; height: 24px; background: var(--hairline, var(--border)); }
          .ptp-req__foot { display: flex; align-items: center; gap: 10px; margin-left: auto; }
          @media (max-width: 1700px) { .ptp-req__find { grid-template-columns: minmax(0, 2fr) 90px repeat(3, minmax(0, 1fr)); } }
          @media (max-width: 1300px) { .ptp-req__sec--formats { grid-template-columns: minmax(0, 1fr); } }
          @media (max-width: 1100px) { .ptp-req__find { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ptp-req__find > .ptp-q { grid-column: 1 / -1; } }
          @media (max-width: 800px) {
            .ptp-req__sec, .ptp-req__line { grid-template-columns: minmax(0, 1fr); gap: 8px; padding-left: 12px; padding-right: 12px; }
            .ptp-req__line { padding: 0; }
            .ptp-req__k { margin: 0; }
            .ptp-req__line > .ptp-req__name { padding-top: 0; }
            .ptp-req__div { display: none; }
            .ptp-req__foot { width: 100%; justify-content: flex-end; }
          }
`;

    /* ==== Request search ===================================================== */
    function requests(style) {
      const form = $('#request-search-form');
      if (!form) return;
      const body = $('.panel__body', form) || form;
      const take = (n) => form.elements[n];
      const named = (label, input) => (input ? h('div.ptp-pair', {}, h('span.ptp-pair__name', {}, label), input) : null);
      if (take('search')) take('search').placeholder = 'Title, director or IMDb link';
      const search = take('search'), year = take('year'), tags = take('tags'), countries = take('countries'), languages = take('languages'), runtime = take('runtime'), bounty = take('bounty');

      // Codec, Container, Source, Resolution: the first box in each row is "Any"
      const groups = ['formats[]', 'bitrates[]', 'media[]', 'resolutions[]'].map((n) => {
        const boxes = form.elements[n] instanceof RadioNodeList ? [...form.elements[n]] : (form.elements[n] ? [form.elements[n]] : []);
        if (!boxes.length) return null;
        const row = boxes[0].closest('.grid');
        const name = ($('.form__label', row)?.textContent || n).replace(/[:\s]+$/, '').trim();
        const chips = h('div.ptp-chips.ptp-req__group');
        boxes.forEach((b) => { const l = b.nextElementSibling?.tagName === 'LABEL' ? b.nextElementSibling : $(`label[for="${b.id}"]`, form); chips.append(b); if (l) chips.append(l); });
        const any = boxes[0];
        boxes.forEach((b) => { b.removeAttribute('onchange'); b.removeAttribute('onclick'); });
        const summary = h('span.ptp-reqg__sum');
        const sync = () => { const rest = boxes.slice(1); if (!rest.some((b) => b.checked)) boxes.forEach((b) => { b.checked = true; }); any.checked = rest.every((b) => b.checked); };
        const paint = () => { const n = boxes.slice(1).filter((b) => b.checked).length; summary.textContent = any.checked ? 'Any' : `${n} Selected`; summary.classList.toggle('is-on', !any.checked); };
        chips.addEventListener('change', (e) => {
          const b = e.target;
          if (b === any) boxes.forEach((x) => { x.checked = true; });
          else { if (any.checked) { boxes.forEach((x) => { x.checked = false; }); b.checked = true; } sync(); }
          paint();
        }, true);
        paint();
        return { name, chips, summary };
      }).filter(Boolean);

      // Golden Popcorn: two boxes (Yes, No) become Any / Yes / No
      const yes = $('#gponly_yes', form), no = $('#gponly_no', form);
      let gp = null;
      if (yes && no) {
        const btn = (t, y, n) => h('button', { type: 'button', onclick: () => { yes.checked = y; no.checked = n; paint(); } }, t);
        gp = h('div.ptp-seg', {}, btn('Any', true, true), btn('Yes', true, false), btn('No', false, true));
        const paint = () => { const k = yes.checked && no.checked ? 0 : yes.checked ? 1 : 2; [...gp.children].forEach((b, i) => b.classList.toggle('is-on', i === k)); };
        paint();
        gp.append(h('span', { hidden: true }, yes, no));
      }
      const other = h('div.ptp-chips');
      // These boxes have no ids, so their text is whatever follows them up to the next box
      ['show_filled', 'buy_link_exists', 'source_exists'].forEach((n) => {
        const b = take(n); if (!b) return;
        let text = '', node = b.nextSibling;
        while (node && !(node.nodeType === 1 && (/^(INPUT|BR)$/.test(node.tagName) || node.querySelector('input')))) { text += node.textContent; node = node.nextSibling; }
        text = (text.trim() || n.replace(/_/g, ' ')).replace(/^./, (c) => c.toUpperCase());
        other.append(h('label', {}, b, text));
      });
      const types = $('ul.list--inline-full-width', body);
      if (types) types.className = 'ptp-chips';

      const footer = $('.search-form__footer', body);
      const submit = $('input[type=submit]', form);
      const count = footer && (footer.textContent.match(/[\d,]+\s+results?/i) || [])[0];
      const countText = count && count.replace(/results?/i, (w) => w[0].toUpperCase() + w.slice(1));
      if (submit) { submit.className = 'ptp-btn ptp-btn--primary'; submit.value = style === 'grid' ? 'Search' : 'Search Requests'; }
      const reset = h('a.ptp-btn.ptp-btn--ghost', { href: 'requests.php' }, icon('reset'), 'Reset');
      let card;
      css.push(`
        .ptp-req__name { font: 600 10.5px/1 var(--font, inherit); letter-spacing: .12em; text-transform: uppercase; color: var(--faint); }
        html .ptp-req__group:has(> input:first-child:checked) > input:not(:first-child) + label { border-color: var(--border-strong, #333) !important; background: transparent !important; color: var(--muted) !important; }
        html .ptp-req__group:has(> input:first-child:checked) > input:not(:first-child) + label::before { content: none !important; }
        .ptp-form .ptp-seg > button { height: auto !important; }
      `);

      if (style === 'sections') {
        if (runtime) runtime.placeholder = 'Min–Max';
        if (bounty) bounty.placeholder = 'At Least';
        const sec = (k, ...content) => h('div.ptp-req__sec', {}, h('span.ptp-lbl.ptp-req__k', {}, k), h('div.ptp-req__v', {}, ...content));
        // Compact: everything you type sits on one line, the four format rows sit two by two, and the options
        card = h('div.ptp-req.ptp-form', {},
          h('div.ptp-head', {}, icon('search'), h('span', {}, 'Search Requests'), countText ? h('span.ptp-head__count', {}, countText) : null),
          sec('Find', h('div.ptp-req__find', {}, h('div.ptp-q', {}, icon('search'), search), year, tags, countries, languages, named('Runtime', runtime), named('Bounty', bounty))),
          h('div.ptp-req__sec.ptp-req__sec--formats', {}, groups.map((g) => h('div.ptp-req__line', {}, h('span.ptp-req__name', {}, g.name), g.chips))),
          sec('Options', h('div.ptp-req__opts', {},
            gp ? h('span.ptp-req__gp', {}, h('span.ptp-req__gpname', {}, 'Golden Popcorn'), gp) : null,
            gp && other.children.length ? h('span.ptp-req__div') : null, other,
            types ? h('span.ptp-req__div') : null, types,
            h('div.ptp-req__foot', {}, reset, submit))));
        css.push(REQ_CSS);
      } else {
        // Search first + format grid
        const f = (label, ...nodes) => (nodes.some(Boolean) ? h('div.ptp-reqg__f', {}, h('span.ptp-lbl', {}, label), ...nodes) : null);
        if (tags) tags.placeholder = 'drama, thriller';
        if (countries) countries.placeholder = 'Any country';
        if (languages) languages.placeholder = 'Any language';
        if (runtime) runtime.placeholder = 'Min–max';
        if (bounty) bounty.placeholder = 'At least';
        card = h('div.ptp-reqg.ptp-form', {},
          h('div.ptp-big.ptp-reqg__top', {}, h('div.ptp-q', {}, icon('search'), search), year, submit),
          h('div.ptp-reqg__body', {},
            h('div.ptp-reqg__side', {},
              f('Tags', tags), f('Countries', countries), f('Languages', languages),
              h('div.ptp-reqg__two', {}, f('Runtime', runtime), f('Bounty', bounty)),
              gp ? f('Golden Popcorn', gp) : null,
              other.children.length ? f('Show', other) : null),
            h('div.ptp-reqg__main', {},
              h('div.ptp-reqg__cards', {}, groups.map((g) => h('div.ptp-reqg__card', {}, h('div.ptp-reqg__cardhead', {}, h('span.ptp-req__name', {}, g.name), g.summary), g.chips))),
              types ? f('Type', types) : null)),
          h('div.ptp-reqg__foot', {}, countText ? h('span', {}, countText) : h('span'), reset));
        css.push(`
          .ptp-reqg__top { padding: 16px 18px; border-bottom: 1px solid var(--hairline, var(--border)); }
          .ptp-reqg__body { display: grid; grid-template-columns: 300px minmax(0, 1fr); }
          .ptp-reqg__side { display: grid; align-content: start; gap: 14px; padding: 16px 18px; border-right: 1px solid var(--hairline, var(--border)); }
          .ptp-reqg__two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .ptp-reqg__f { min-width: 0; }
          .ptp-reqg__main { display: grid; align-content: start; gap: 16px; padding: 16px 18px; min-width: 0; }
          .ptp-reqg__cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
          .ptp-reqg__card { min-width: 0; padding: 12px; border: 1px solid var(--hairline, var(--border)); border-radius: var(--radius, 6px); background: rgba(255, 255, 255, .012); }
          .ptp-reqg__cardhead { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
          .ptp-reqg__sum { color: var(--faint); font-size: 12px; }
          .ptp-reqg__sum.is-on { color: ${brass}; }
          html .ptp-reqg .ptp-chips :is(label) { height: 28px; padding: 0 10px !important; font-size: 12.5px !important; }
          .ptp-reqg__foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--hairline, var(--border)); color: var(--muted); font-size: 13px; }
          @media (max-width: 1100px) { .ptp-reqg__cards { grid-template-columns: minmax(0, 1fr); } }
          @media (max-width: 900px) {
            .ptp-reqg__body { grid-template-columns: minmax(0, 1fr); }
            .ptp-reqg__side { grid-template-columns: repeat(2, minmax(0, 1fr)); border-right: 0; border-bottom: 1px solid var(--hairline, var(--border)); }
          }
          @media (max-width: 700px) {
            .ptp-reqg__top, .ptp-reqg__side, .ptp-reqg__main, .ptp-reqg__foot { padding-left: 12px; padding-right: 12px; }
            .ptp-reqg__side { grid-template-columns: minmax(0, 1fr); }
          }
        `);
      }
      [...body.children].forEach((c) => c.classList.add('ptp-old'));
      body.append(card);
      body.closest('.panel')?.classList.add('ptp-flush');
    }

    /* ==== Collection search: the same card as the request search ============ */
    function collections() {
      if (location.pathname !== '/collages.php' || new URLSearchParams(location.search).get('id')) return;
      const form = $$('#content form').find((f) => f.elements.search && f.querySelector('[name="cats[]"]'));
      if (!form) return;
      const body = form.closest('.panel__body') || form.parentElement;
      const take = (n) => form.elements[n];
      const search = take('search'), tags = take('tags'), order = take('order'), way = take('way');
      if (search) search.placeholder = 'Collection name, description or author';
      if (tags) tags.placeholder = 'Tags';
      const sec = (k, ...content) => h('div.ptp-req__sec', {}, h('span.ptp-lbl.ptp-req__k', {}, k), h('div.ptp-req__v', {}, ...content));
      // Search In: the three radios become one segmented switch, and it updates what the search box says
      const radios = $$('input[type="radio"][name="type"]', form);
      const seg = h('span.ptp-col__seg');
      const hint = { names: 'Collection name', descriptions: 'Words in the description', authors: 'Author name' };
      for (const r of radios) {
        const lab = r.closest('label') || $(`label[for="${r.id}"]`, form);
        const text = (lab ? lab.textContent : r.value).trim().replace(/\b\w/g, (c) => c.toUpperCase());
        const l = h('label', {}, r, text);
        r.addEventListener('change', () => { if (search) search.placeholder = (hint[text.toLowerCase()] || text) + '…'; });
        lab?.remove();
        seg.append(l);
      }
      const cur = radios.find((r) => r.checked); if (cur) cur.dispatchEvent(new Event('change'));
      // Categories: All, then one chip per category
      const all = $('#toggle_cats', form), allLab = all && $(`label[for="${all.id}"]`, form);
      const boxes = $$('input[name="cats[]"]', form);
      const chips = h('div.ptp-chips.ptp-col__cats');
      if (all) { chips.append(all); chips.append(allLab || h('label', { htmlFor: all.id }, 'All')); }
      for (const b of boxes) {
        const l = $(`label[for="${b.id}"]`, form);
        if (l) l.textContent = l.textContent.trim().replace(/\b\w/g, (c) => c.toUpperCase());
        chips.append(b); if (l) chips.append(l);
      }
      const syncAll = () => { if (all) all.checked = boxes.every((b) => b.checked); };
      boxes.forEach((b) => b.addEventListener('change', syncAll));
      all?.addEventListener('change', () => { boxes.forEach((b) => { b.checked = all.checked; }); });
      syncAll();
      const submit = $('input[type="submit"]', form);
      if (submit) { submit.className = 'ptp-btn ptp-btn--primary'; submit.value = 'Search Collections'; }
      const reset = h('a.ptp-btn.ptp-btn--ghost', { href: 'collages.php' }, icon('reset'), 'Reset');
      for (const sel of [order, way]) if (sel) [...sel.options].forEach((o) => { o.textContent = o.textContent.replace(/\b\w/g, (c) => c.toUpperCase()); });
      const sortBy = order || way ? h('span.ptp-col__sort', {}, h('span.ptp-req__gpname', {}, 'Sort By'), order || '', way || '') : null;
      const card = h('div.ptp-req.ptp-col.ptp-form', {},
        h('div.ptp-head', {}, icon('search'), h('span', {}, 'Search Collections')),
        sec('Find', h('div.ptp-col__find', {}, h('div.ptp-q', {}, icon('search'), search), tags, radios.length ? seg : null)),
        sec('Categories', chips),
        h('div.ptp-req__sec', {}, h('span.ptp-lbl.ptp-req__k', {}, 'Options'), h('div.ptp-req__opts', {}, sortBy, h('div.ptp-req__foot', {}, reset, submit))));
      // Hidden inputs stay in the form; everything else moves into the card
      const hidden = $$('input[type="hidden"]', form);
      [...form.children].forEach((c) => { if (!hidden.includes(c)) c.classList.add('ptp-old'); });
      form.append(card);
      body.closest('.panel')?.classList.add('ptp-flush', 'ptp-col-panel');
      css.push(REQ_CSS, `
        .ptp-col-panel { max-width: none !important; }
        html .ptp-col-panel form:has(> .ptp-col) { display: block !important; width: 100% !important; max-width: none !important; margin: 0 !important; padding: 0 !important; }
        .ptp-col__find { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) auto; gap: 8px; align-items: center; }
        .ptp-col__seg { display: inline-flex; height: 36px; padding: 3px; border: 1px solid var(--border-strong, #333); border-radius: var(--radius, 6px); background: var(--field, #0c0c0c); }
        .ptp-col__seg > label { display: inline-flex; align-items: center; padding: 0 12px !important; margin: 0 !important; border-radius: 4px; color: var(--muted); font-size: 13px; cursor: pointer; white-space: nowrap; }
        .ptp-col__seg > label > input { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; max-height: 1px !important; margin: 0 !important; padding: 0 !important; }
        .ptp-col__seg > label:has(input:checked) { background: var(--raised, #1d1d1d); color: var(--text); }
        .ptp-col__seg > label:has(input:focus-visible) { outline: 2px solid ${brass}; outline-offset: 1px; }
        html .ptp-col .ptp-chips :is(label) { height: 28px; padding: 0 10px !important; font-size: 12.5px !important; }
        .ptp-col__sort { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
        html .ptp-col .ptp-col__sort select { height: 34px; white-space: nowrap; flex: none; }
        html .ptp-col .ptp-col__sort select[name="order"] { width: 230px !important; }
        html .ptp-col .ptp-col__sort select[name="way"] { width: 140px !important; }
        @media (max-width: 1100px) { .ptp-col__find { grid-template-columns: minmax(0, 1fr); } }
        @media (max-width: 560px) { .ptp-col__sort { flex-wrap: wrap; white-space: normal; } html .ptp-col .ptp-col__sort select[name] { width: auto !important; flex: 1 1 130px; min-width: 0; } }
      `);
    }

    /* ==== Noir Suite ===================================================== */
    const CN_TAB_KEY = 'ptpNoir.customizeTab';
    // Remembered views that go into a backup: what is open or closed, and how lists are shown
    const NOIR_BACKUP_KEEP = /^(ptpNoir\.|ptp-noir-open:|ptp-noir-folds$|ptp-noir-stylesheet-view$|ptp-noir-upcoming:view$)/;
    const noirStamp = (d) => {   // 2026-12-14 01.37.54 PM
      const p = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours() % 12 || 12)}.${p(d.getMinutes())}.${p(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
    };
    function noirGet(url) {
      const viaGM = () => new Promise((ok, fail) => {
        if (typeof GM_xmlhttpRequest !== 'function') return fail(new Error('No network access'));
        GM_xmlhttpRequest({ method: 'GET', url, timeout: 20000, onload: (r) => (r.status >= 200 && r.status < 300 ? ok(r.responseText) : fail(new Error('HTTP ' + r.status))),
          onerror: () => fail(new Error('Network error')), ontimeout: () => fail(new Error('Timed out')) });
      });
      return fetch(url, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))).catch(viaGM);
    }
    // The suite as installed (Tampermonkey hands it over); otherwise the copy on GitHub
    function noirSuiteSource() {
      try { const src = GM_info?.scriptSource; if (src && src.length > 1000) return Promise.resolve(src); } catch { /* not offered */ }
      return noirGet('https://raw.githubusercontent.com/ASSASSIN21GIT/PTP-Noir/main/PTP%20Noir%20Suite.user.js');
    }
    // The theme as this page loaded it: from Stylus and the like, or the stylesheet link, or else the published copy
    function noirThemeSource() {
      const style = $$('style').find((s) => /PassThatPopcorn\W{1,8}Noir/.test(s.textContent.slice(0, 4000)));
      if (style) return Promise.resolve(style.textContent);
      const link = $$('link[rel~="stylesheet"]').find((l) => { try { return /ptp[-_ ]?noir|passthatpopcorn/i.test(decodeURIComponent(l.href)); } catch { return false; } });
      const published = 'https://cdn.jsdelivr.net/gh/ASSASSIN21GIT/PTP-Noir@main/PTP%20Noir%20Theme.css';
      return (link ? noirGet(link.href).catch(() => noirGet(published)) : noirGet(published)).then((css) => (css.includes('--accent') ? css : Promise.reject(new Error('Not the theme'))));
    }
    const NOIR_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
    const noirCrc = (u8) => { let c = ~0; for (let i = 0; i < u8.length; i++) c = NOIR_CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
    // A plain .zip: each file deflated when the browser can, stored as it is when it can't
    async function noirZip(files, date) {
      const enc = new TextEncoder();
      const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
      const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
      const parts = [], central = [];
      let offset = 0;
      for (const f of files) {
        const name = enc.encode(f.name), data = f.data, crc = noirCrc(data);
        let body = data, method = 0;
        if (typeof CompressionStream === 'function') {
          try {
            const packed = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
            if (packed.length < data.length) { body = packed; method = 8; }
          } catch { /* stored instead */ }
        }
        const loc = new DataView(new ArrayBuffer(30));
        loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, method, true);
        loc.setUint16(10, time, true); loc.setUint16(12, day, true); loc.setUint32(14, crc, true); loc.setUint32(18, body.length, true); loc.setUint32(22, data.length, true);
        loc.setUint16(26, name.length, true);
        parts.push(new Uint8Array(loc.buffer), name, body);
        const cen = new DataView(new ArrayBuffer(46));
        cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, method, true);
        cen.setUint16(12, time, true); cen.setUint16(14, day, true); cen.setUint32(16, crc, true); cen.setUint32(20, body.length, true); cen.setUint32(24, data.length, true);
        cen.setUint16(28, name.length, true); cen.setUint32(42, offset, true);
        central.push(new Uint8Array(cen.buffer), name);
        offset += 30 + name.length + body.length;
      }
      const size = central.reduce((n, p) => n + p.length, 0);
      const end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, offset, true);
      return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
    }
    async function noirUnzip(buf) {
      const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), dec = new TextDecoder();
      let e = u8.length - 22;
      while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
      if (e < 0) throw new Error('That file is not a zip.');
      const files = [];
      for (let i = 0, p = dv.getUint32(e + 16, true); i < dv.getUint16(e + 10, true) && dv.getUint32(p, true) === 0x02014b50; i++) {
        const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), off = dv.getUint32(p + 42, true);
        const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
        p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
        const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
        files.push({ name, method, raw: u8.subarray(start, start + size) });
      }
      const read = async (f) => {
        if (f.method === 0) return dec.decode(f.raw);
        if (f.method === 8 && typeof DecompressionStream === 'function') return new Response(new Blob([f.raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
        throw new Error('This zip is packed in a way the browser can\'t open. Unzip it and pick the settings .json instead.');
      };
      return { files, read };
    }
    // A backup file (.zip or .json) → its settings, checked
    async function noirReadBackup(file) {
      const buf = await file.arrayBuffer();
      let text;
      if (/\.json$/i.test(file.name) || new Uint8Array(buf.slice(0, 1))[0] === 0x7b) text = new TextDecoder().decode(buf);
      else {
        const zip = await noirUnzip(buf);
        const entry = zip.files.find((f) => /PTP Noir Settings\.json$/i.test(f.name)) || zip.files.find((f) => /\.json$/i.test(f.name));
        if (!entry) throw new Error('No settings file in that zip.');
        text = await zip.read(entry);
      }
      let data;
      try { data = JSON.parse(text); } catch { throw new Error('The settings file could not be read.'); }
      if (data?.about?.app !== 'PTP Noir' || typeof data.settings !== 'object') throw new Error('That is not a PTP Noir backup.');
      return data;
    }
    async function noirBackup(choices, withFiles) {
      const now = new Date(), stamp = noirStamp(now), name = `PTP Noir Backup (At ${stamp})`;
      let folds = null;
      try { folds = typeof GM_getValue === 'function' ? GM_getValue('noirFolds', null) : null; } catch { /* no GM storage */ }
      if (!folds) { try { folds = JSON.parse(localStorage.getItem(FOLD_KEY) || 'null'); } catch { /* private mode */ } }
      const remembered = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i), v = localStorage.getItem(k);
          if (NOIR_BACKUP_KEEP.test(k) && v != null && v.length < 4000) remembered[k] = v;
        }
      } catch { /* private mode */ }
      const [suite, theme] = withFiles ? await Promise.all([noirSuiteSource().catch(() => ''), noirThemeSource().catch(() => '')]) : ['', ''];
      const missing = withFiles ? [!suite && 'suite', !theme && 'theme'].filter(Boolean) : [];
      const about = { app: 'PTP Noir', what: 'Settings backup', created: stamp, createdIso: now.toISOString(),
        suite: { version: suiteVersion() || '1.0', build: BUILD }, theme: { version: themeVersion() || 'Unknown' }, includesFiles: { suite: !!suite, theme: !!theme } };
      const settings = Object.fromEntries(Object.keys(choices).sort().map((k) => [k, choices[k]]));
      const json = JSON.stringify({ about, settings, foldedBoxes: folds || {}, remembered }, null, 2) + '\n';
      const readme = [
        'PTP Noir Backup',
        `Made ${stamp} · Suite ${about.suite.version} (Build ${BUILD}) · Theme ${about.theme.version}`,
        '',
        'What is inside',
        '  PTP Noir Settings.json   Every choice from Noir Suite, which boxes are folded, and the views the suite remembers.',
        suite ? '  PTP Noir Suite.user.js   The userscript, exactly as it was installed.' : null,
        theme ? '  PTP Noir Theme.css       The theme, exactly as PTP loaded it.' : null,
        '',
        'To bring your settings back',
        '  On PTP, open Noir Suite → Backup → Restore A Backup and pick this zip (or the .json inside it).',
        '  You will see what it holds before anything changes.',
        suite || theme ? '' : null,
        suite || theme ? 'To bring the files back' : null,
        suite ? '  Suite: Tampermonkey → Dashboard → Utilities → Import From File, or open a new script and paste it in.' : null,
        theme ? '  Theme: use it wherever you load the theme from now (Stylus, or the stylesheet link in your PTP profile).' : null,
      ].filter((l) => l !== null).join('\r\n') + '\r\n';
      const enc = new TextEncoder();
      const files = [[`${name}/PTP Noir Settings.json`, json], [`${name}/Read Me.txt`, readme]];
      if (suite) files.push([`${name}/PTP Noir Suite.user.js`, suite]);
      if (theme) files.push([`${name}/PTP Noir Theme.css`, theme]);
      return { name, missing, blob: await noirZip(files.map(([n, t]) => ({ name: n, data: enc.encode(t) })), now) };
    }
    function noirDownload(blob, filename) {
      const a = h('a', { href: URL.createObjectURL(blob), download: filename, style: 'display:none' });
      document.body.append(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }
    function customizeNoir() {
      $('#ptp-cn')?.remove();
      const defaults = { ...LOOK_DEFAULTS, ...LOOK_BASE, ...PREF_DEFAULTS };
      const pick = { ...LOOK_NOW, ...LOOK, ...Object.fromEntries(Object.entries(PREF_MAP).map(([k, [get]]) => [k, get()])) };
      const svg = (name, size) => {
        const s = h('span.cn-i');
        s.innerHTML = `<svg viewBox="0 0 24 24"${size ? ` width="${size}" height="${size}"` : ''} fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${CN_ICON[name] || ''}</svg>`;
        return s;
      };
      const minis = [];
      const mini = (key) => {
        const [w, ht, markup] = cnMini()[key] || [232, 96, ''];
        const m = h('div.cm-m', { style: `width:${w}px;height:${ht}px` });
        // {{name}} in a preview is one of the suite's own icons, so previews always show the icons you get
        m.innerHTML = markup.replace(/\{\{([\w-]+)(?: ([\w-]+))?\}\}/g, (_, n, cls) => `<svg class="cm-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24">${NI(n)}</svg>`);
        const box = h('div.cn-thumb', { dataset: { w, h: ht, wire: w === 232 ? '1' : '' } }, m);
        minis.push(box);
        return box;
      };
      const fit = () => minis.forEach((box) => {
        // Every preview fills its card edge to edge
        const w = +box.dataset.w, ht = +box.dataset.h, avail = box.clientWidth;
        if (!avail) return;
        if (!box.dataset.trim) {
          // Text sitting in a centred flex row is centred on its capitals, the way the real header and buttons are
          box.dataset.trim = '1';
          const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), texts = [];
          while (walk.nextNode()) if (walk.currentNode.nodeValue.trim()) texts.push(walk.currentNode);
          for (const t of texts) {
            const par = t.parentElement;
            const pcs = par && getComputedStyle(par);
            if (!par || par.closest('svg') || !/flex/.test(pcs.display) || pcs.alignItems !== 'center' || /column/.test(pcs.flexDirection)) continue;
            const s = document.createElement('span'); s.className = 'cm-t';
            t.replaceWith(s); s.append(t);
          }
        }
        const k = avail / w;
        const m = box.firstChild;
        m.style.transform = `scale(${k})`;
        m.style.left = '0';
        box.style.height = `${Math.round(ht * k)}px`;
      });
      const KEYS_LIVE = noirTrackerKeys(), keyDraft = { ...KEYS_LIVE };
      const keysChanged = () => JSON.stringify(Object.entries(keyDraft).sort()) !== JSON.stringify(Object.entries(KEYS_LIVE).sort());
      const keyField = (id) => {
        const input = h('input.cn-txt.cn-txt--wide.cn-key', { type: 'text', name: `noir-tracker-key-${id}`, value: keyDraft[id] || '', placeholder: 'Paste API Key', spellcheck: false, autocomplete: 'off', autocapitalize: 'off', 'aria-label': `${id} API Key`,
          dataset: { lpignore: 'true', '1pIgnore': 'true', bwignore: 'true', formType: 'other' }, style: '-webkit-text-security: disc;',
          oninput: (e) => { const v = e.target.value.trim(); if (v) keyDraft[id] = v; else delete keyDraft[id]; changed(); } });
        const eye = h('button.cn-btn.cn-btn--ghost', { type: 'button', onclick: () => { const show = eye.textContent === 'Show'; input.style.setProperty('-webkit-text-security', show ? 'none' : 'disc'); eye.textContent = show ? 'Hide' : 'Show'; } }, 'Show');
        return h('span', { style: 'display:inline-flex;align-items:center;gap:8px;' }, input, eye);
      };
      const changed = () => dlg.classList.toggle('is-dirty', Object.keys(pick).some((k) => pick[k] !== LIVE[k]) || keysChanged());
      const LIVE = { ...pick };
      const set = (k, v) => { pick[k] = v; changed(); };
      let uid = 0;

      // Cards with a picture of each choice
      const cards = (key, title, desc, opts, cols) => {
        const name = `cn-${key}-${++uid}`;
        return h('section.cn-grp', {},
          h('h4', {}, title), desc ? h('p.cn-gd', {}, desc) : null,
          h(`div.cn-cards.cn-c${cols}`, {}, opts.map(([v, label, sub]) => h('label.cn-card', {},
            h('input', { type: 'radio', name, value: v, checked: pick[key] === v, onchange: () => set(key, v) }),
            mini(`${key}.${v}`),
            h('span.cn-cap', {}, h('b', {}, label), h('span.cn-ck')),
            sub ? h('span.cn-sub', {}, sub) : null))));
      };
      // Rows with a switch, a segmented choice or a list
      // BeyondHD and HDBits have no key: a switch, kept with the keys
      const signSwitch = (id, name) => h('label.cn-tg', {}, h('input', { type: 'checkbox', role: 'switch', checked: !!keyDraft[id], 'aria-label': name, onchange: (e) => { if (e.target.checked) keyDraft[id] = 'on'; else delete keyDraft[id]; changed(); } }), h('span'));
      const toggle = (key) => h('label.cn-tg', {},
        h('input', { type: 'checkbox', role: 'switch', checked: !!pick[key], onchange: (e) => set(key, e.target.checked) }), h('span'));
      const seg = (key, opts) => {
        const name = `cn-${key}-${++uid}`;
        return h('div.cn-seg', { role: 'radiogroup' }, opts.map(([v, label]) => h('label', {},
          h('input', { type: 'radio', name, value: v, checked: String(pick[key]) === v, onchange: () => set(key, v) }), h('span', {}, label))));
      };
      const text = (key, { wide = false, placeholder = '', onInput } = {}) => {
        const input = h(`input.cn-txt${wide ? '.cn-txt--wide' : ''}`, { type: 'text', value: pick[key], placeholder, spellcheck: false,
          oninput: (e) => { set(key, e.target.value); onInput?.(); } });
        return input;
      };
      const fileNamePreview = h('span.cn-preview');
      const paintPreview = () => {
        const tpl = pick.fileName || CONFIG.highlight.fileNameTemplate;
        fileNamePreview.textContent = 'e.g. ' + tpl.replace('{Title}', 'Movie Title').replace('{Year}', '2024').replace('{Resolution}', CONFIG.highlight.hdRes)
          .replace('{Type}', pick.remuxLabel || 'BDRemux').replace('{Group}', 'Group');
      };
      paintPreview();
      const list = (key, opts) => h('select.cn-sel', { onchange: (e) => set(key, e.target.value) },
        opts.map(([v, label]) => h('option', { value: v, selected: pick[key] === v }, label)));
      const rows = (title, desc, items) => h('section.cn-grp', {}, h('h4', {}, title), desc ? h('p.cn-gd', {}, desc) : null,
        h('div.cn-rows', {}, items.map(([ic, label, sub, ctl, dep]) => {
          const row = h('div.cn-row', {}, h('span.cn-ri', {}, typeof ic === 'string' ? svg(ic) : ic), h('div.cn-rt', {}, h('b', {}, label), sub ? (typeof sub === 'string' ? h('span', {}, sub) : h('span', {}, sub)) : null), ctl);
          if (dep) { row.dataset.dep = dep; }
          return row;
        })));

      // Tag Order: one row per kind of tag
      function tagOrderEditor() {
        const LABEL = Object.fromEntries(TAG_ORDER_KINDS.map(([k, label, eg]) => [k, [label, eg]]));
        const eg = h('div.cn-ord__eg');
        const list = h('ol.cn-ord');
        const arrow = (up) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${up ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'}"/></svg>`;
        const row = (k) => {
          const up = h('button.cn-ord__b', { type: 'button', title: 'Move Up', 'aria-label': `Move ${LABEL[k][0]} Up`, innerHTML: arrow(true), onclick: () => { list.insertBefore(li, li.previousElementSibling); commit(); up.focus(); } });
          const dn = h('button.cn-ord__b', { type: 'button', title: 'Move Down', 'aria-label': `Move ${LABEL[k][0]} Down`, innerHTML: arrow(false), onclick: () => { list.insertBefore(li, li.nextElementSibling?.nextElementSibling || null); commit(); dn.focus(); } });
          const li = h('li.cn-ord__i', { draggable: 'true', dataset: { k } },
            h('span.cn-ord__g', { innerHTML: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>' }),
            h('b', {}, LABEL[k][0]), h('span.ptp-tag', { dataset: { kind: k } }, LABEL[k][1]), h('span.cn-ord__bs', {}, up, dn));
          return li;
        };
        const paint = () => {
          const keys = [...list.children].map((li) => li.dataset.k);
          eg.replaceChildren(...keys.map((k) => h('span.ptp-tag', { dataset: { kind: k } }, LABEL[k][1])));
          [...list.children].forEach((li, i) => { const [u, d] = li.querySelectorAll('.cn-ord__b'); u.disabled = i === 0; d.disabled = i === keys.length - 1; });
        };
        const commit = () => { set('tagOrder', [...list.children].map((li) => li.dataset.k).join(',')); paint(); };
        const fill = (keys) => { list.replaceChildren(...keys.map(row)); paint(); };
        let drag = null;
        list.addEventListener('dragstart', (e) => {
          drag = e.target.closest?.('li'); if (!drag) return;
          e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag.dataset.k);
          requestAnimationFrame(() => drag?.classList.add('is-drag'));
        });
        list.addEventListener('dragover', (e) => {
          if (!drag) return;
          e.preventDefault();
          const over = e.target.closest?.('li');
          if (!over || over === drag) return;
          const r = over.getBoundingClientRect();
          list.insertBefore(drag, e.clientY > r.top + r.height / 2 ? over.nextElementSibling : over);
        });
        list.addEventListener('drop', (e) => e.preventDefault());
        list.addEventListener('dragend', () => { drag?.classList.remove('is-drag'); drag = null; commit(); });
        fill(tagOrderList(pick.tagOrder));
        return h('section.cn-grp', {},
          h('h4', {}, 'Tag Order'),
          h('p.cn-gd', {}, 'The order of the tags in every torrent name. Drag a row, or use its arrows.'),
          h('div.cn-ord__wrap', {}, eg, list,
            h('div.cn-ord__foot', {}, h('button.cn-btn.cn-btn--ghost', { type: 'button', onclick: () => { fill(TAG_ORDER_DEFAULT); set('tagOrder', TAG_ORDER_DEFAULT.join(',')); } }, svg('reset', 15), 'Default Order'))));
      }

      // Backup: export everything chosen here (and the folds and views the suite remembers) as one zip; import one back
      function backupPane() {
        const note = h('div.cn-bk__note', { role: 'status', 'aria-live': 'polite' });
        const say = (text, bad) => { note.textContent = text; note.classList.toggle('is-bad', !!bad); };
        const found = h('div.cn-bk__found');
        const exportBtn = h('button.cn-btn.cn-btn--line', { type: 'button', onclick: async () => {
          exportBtn.disabled = true; say(pick.backupFiles ? 'Collecting the suite and theme…' : 'Making the backup…');
          try {
            const { name, blob, missing } = await noirBackup({ ...pick }, !!pick.backupFiles);
            noirDownload(blob, name + '.zip');
            say(`Saved "${name}.zip"` + (missing.length ? `. The ${missing.join(' and ')} could not be read, so the zip has the settings only.` : '.'), missing.length);
          } catch (err) { say('Could not make the backup: ' + (err?.message || err), true); }
          exportBtn.disabled = false;
        } }, svg('download', 15), 'Export Backup');
        const file = h('input.cn-bk__file', { type: 'file', accept: '.zip,.json,application/zip,application/json', tabIndex: -1, 'aria-hidden': 'true' });
        file.addEventListener('change', async () => {
          const f = file.files?.[0]; file.value = '';
          if (!f) return;
          found.replaceChildren(); say('Reading "' + f.name + '"…');
          try {
            const data = await noirReadBackup(f);
            const keys = Object.keys(defaults);
            const changes = Object.entries(data.settings || {}).filter(([k, v]) => keys.includes(k) && typeof v === typeof defaults[k] && JSON.stringify(v) !== JSON.stringify(defaults[k]) && (!LOOK_CHOICES[k] || LOOK_CHOICES[k].includes(v)));
            const folds = data.foldedBoxes && typeof data.foldedBoxes === 'object' ? Object.keys(data.foldedBoxes).length : 0;
            const kept = data.remembered && typeof data.remembered === 'object' ? Object.keys(data.remembered).filter((k) => NOIR_BACKUP_KEEP.test(k)) : [];
            say('');
            found.replaceChildren(h('div.cn-bk__card', {},
              h('div.cn-bk__ct', {}, svg('archive', 17), h('b', {}, 'PTP Noir Backup'), h('span', {}, data.about?.created ? 'Made ' + data.about.created : f.name)),
              h('ul.cn-bk__list', {},
                h('li', {}, h('b', {}, String(changes.length)), changes.length === 1 ? ' Setting Different From The Defaults' : ' Settings Different From The Defaults'),
                h('li', {}, h('b', {}, String(folds)), folds === 1 ? ' Folded Box' : ' Folded Boxes'),
                h('li', {}, h('b', {}, String(kept.length)), kept.length === 1 ? ' Remembered View' : ' Remembered Views'),
                data.about?.suite?.build ? h('li.cn-bk__from', {}, `From Suite ${data.about.suite.version || ''} · Build ${data.about.suite.build}`) : null),
              h('div.cn-bk__acts', {},
                h('button.cn-btn.cn-btn--ghost', { type: 'button', onclick: () => found.replaceChildren() }, 'Cancel'),
                h('button.cn-btn.cn-btn--primary', { type: 'button', onclick: () => {
                  try { GM_setValue('noirPrefs', Object.fromEntries(changes)); if (typeof GM_deleteValue === 'function') GM_deleteValue('searchLook'); } catch { /* no GM storage */ }
                  if (folds) { try { GM_setValue('noirFolds', data.foldedBoxes); } catch { try { localStorage.setItem(FOLD_KEY, JSON.stringify(data.foldedBoxes)); } catch { /* private mode */ } } }
                  for (const k of kept) { try { localStorage.setItem(k, String(data.remembered[k])); } catch { /* private mode */ } }
                  location.reload();
                } }, 'Replace My Settings & Reload'))));
          } catch (err) { say(err?.message || String(err), true); }
        });
        return [
          rows('Export', 'One zip, named with the date and time. It holds what is chosen on screen right now, saved or not.', [
            ['download', 'Export A Backup', 'Every choice in Noir Suite, which boxes you folded, and the views the suite remembers.', exportBtn],
            ['archive', 'Include The Script And Theme', 'Adds the suite and the theme to the zip, exactly as they are running now.', toggle('backupFiles')],
          ]),
          rows('Import', 'A PTP Noir backup zip, or the settings file from inside one. Nothing changes until you confirm.', [
            ['upload', 'Restore A Backup', 'Shows what the backup holds first.', h('span', {}, h('button.cn-btn.cn-btn--line', { type: 'button', onclick: () => file.click() }, svg('upload', 15), 'Choose File'), file)],
          ]),
          note, found,
        ];
      }

      const tabs = {
        appearance: ['brush', 'Appearance', () => [
          cards('background', 'Background', 'How dark the page, panels and fields are.', [['charcoal', 'Charcoal'], ['noir', 'Noir'], ['black', 'Black'], ['pure', 'Pure Black']], 4),
          cards('posters', 'Posters', '', [['muted', 'Muted', 'Grey until you hover, then full colour.'], ['colour', 'Full Colour', 'Always in colour.'], ['dim', 'Dim', 'Colour, slightly darkened.']], 3),
          h('div.cn-pair.cn-pair--3', {},
            cards('density', 'Spacing', '', [['comfortable', 'Comfortable'], ['compact', 'Compact']], 2),
            cards('corners', 'Corners', '', [['soft', 'Soft'], ['sharp', 'Sharp']], 2),
            cards('scrollbar', 'Scrollbar', '', [['slab', 'Brass Slab'], ['pill', 'Brass Pill']], 2)),
          cards('textSize', 'Text Size', '', [['small', 'Small'], ['standard', 'Standard'], ['large', 'Large'], ['larger', 'Larger']], 4),
          cards('postLinks', 'Links In Posts', 'How links look in forum posts and comments.', [['thick', 'Thick Underline'], ['full', 'Full Underline'], ['dashed', 'Dashed Underline'], ['tinted', 'Tinted']], 4),
          cards('selection', 'Selected Text', 'The highlight when you select text on a page.', [['faint', 'Faint Brass'], ['black', 'Black On Brass'], ['smoke', 'Smoke Grey']], 3),
          rows('Header', '', [['star', 'Favicon Beside Title', '', toggle('logoMark')]]),
          cards('logoHover', 'Favicon Hover', '', [['run', 'Film Runs'], ['step', 'One Frame Forward'], ['glow', 'Perforations Glow'], ['none', 'None']], 4),
          (() => { const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => [String(i + 1), m]);
            const period = () => {
              const MN = MONTHS.map((m) => m[1]), DIM = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
              const clamp = (m, d, fm, fd) => { m = parseInt(m, 10); d = parseInt(d, 10); if (!(m >= 1 && m <= 12)) { m = fm; d = fd; } return [m, Math.min(Math.max(d || 1, 1), DIM[m - 1])]; };
              let from = clamp(pick.festiveFromM, pick.festiveFromD, 12, 1), to = clamp(pick.festiveToM, pick.festiveToD, 1, 6), view = from[0], second = false;
              const text = () => `${from[1]} ${MN[from[0] - 1]}  –  ${to[1]} ${MN[to[0] - 1]}`;
              const num = (m, d) => m * 100 + d;
              const inside = (m, d) => { const a = num(...from), b = num(...to), x = num(m, d); return a <= b ? x >= a && x <= b : x >= a || x <= b; };
              const label = h('span', {}, text());
              const btn = h('button.cn-dp__btn', { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' },
                h('span.cn-dp__ico', { innerHTML: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>' }), label);
              const pop = h('div.cn-dp__pop', { hidden: true, role: 'dialog', 'aria-label': 'Festive Period' });
              const wrap = h('span.cn-dp', {}, btn, pop);
              const shut = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); second = false; };
              const step = (by) => { view = ((view - 1 + by + 12) % 12) + 1; draw(); place(); };
              const choose = (m, d) => {
                if (!second) { from = [m, d]; second = true; set('festiveFromM', String(m)); set('festiveFromD', String(d)); draw(); return; }
                to = [m, d]; set('festiveToM', String(m)); set('festiveToD', String(d)); label.textContent = text(); shut(); btn.focus();
              };
              function draw() {
                pop.replaceChildren(
                  h('div.cn-dp__head', {}, h('button', { type: 'button', 'aria-label': 'Previous Month', onclick: () => step(-1) }, '‹'), h('b', {}, MN[view - 1]), h('button', { type: 'button', 'aria-label': 'Next Month', onclick: () => step(1) }, '›')),
                  h('div.cn-dp__grid', {}, Array.from({ length: DIM[view - 1] }, (_, i) => { const d = i + 1, a = view === from[0] && d === from[1], b = !second && view === to[0] && d === to[1];
                    return h('button' + (a || b ? '.is-end' : '') + (!second && inside(view, d) ? '.is-in' : ''), { type: 'button', 'aria-label': `${d} ${MN[view - 1]}`, onclick: () => choose(view, d) }, String(d)); })),
                  h('p.cn-dp__hint', {}, second ? `From ${from[1]} ${MN[from[0] - 1]}. Now Pick The Last Day` : 'Pick The First Day'));
              }
              // Fixed to the screen so the rounded group around the rows cannot cut it off; it opens upward when there is no room below
              const place = () => { const r = btn.getBoundingClientRect(), hgt = pop.offsetHeight, w = pop.offsetWidth; const below = r.bottom + 6 + hgt <= innerHeight - 8; const cb = pop.offsetParent, o = cb ? cb.getBoundingClientRect() : null;   // a transformed panel becomes the box that 'fixed' is measured from
                const dx = o ? o.left + cb.clientLeft - cb.scrollLeft : 0, dy = o ? o.top + cb.clientTop - cb.scrollTop : 0;
                pop.style.left = `${Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) - dx}px`; pop.style.top = `${(below ? r.bottom + 6 : Math.max(8, r.top - 6 - hgt)) - dy}px`; };
              btn.addEventListener('click', () => { if (!pop.hidden) { shut(); return; } view = from[0]; second = false; draw(); pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); place(); });
              wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); e.stopPropagation(); shut(); btn.focus(); } });
              // Escape on a modal dialog arrives as its 'cancel' event: with the calendar open it closes the calendar, not the panel
              document.addEventListener('cancel', (e) => { if (!pop.hidden && wrap.isConnected) { e.preventDefault(); shut(); btn.focus(); } }, true);
              addEventListener('scroll', (e) => { if (!pop.hidden && !pop.contains(e.target)) shut(); }, true); addEventListener('resize', () => { if (!pop.hidden) shut(); });
              document.addEventListener('mousedown', (e) => { if (!pop.hidden && !wrap.contains(e.target)) shut(); });
              return wrap;
            };
            return rows('Festive Mode', 'A small decoration in the header and light snow. On by itself during the winter holidays, 20 December to 2 January.', [
              ['clock', 'When', '', seg('festive', [['holidays', 'Winter Holidays'], ['period', 'A Period'], ['on', 'Always'], ['off', 'Never']])],
              ['clock', 'Period', 'First and last day, every year. Used with A Period.', period()],
              ['star', 'Decoration', 'It also changes how the title and its favicon react to hover.', seg('festiveLook', [['popcorn', 'Popcorn Garland'], ['festoon', 'Festoon'], ['lights', 'Light String'], ['none', 'None']])],
              ['star', 'Snow', 'A few soft flakes. It stays still if your system asks for less motion.', toggle('festiveSnow')],
              ['star', 'Advent Calendar Shortcut', 'A gift icon beside the header icons in December. It opens PTP\'s advent calendar.', toggle('festiveAdvent')],
            ]); })(),
          cards('menuStyle', 'Main Menu', 'Home, Movies, Collections and the rest along the top.', [['icons', 'Icons Beside Labels'], ['capsule', 'Segmented Capsule'], ['underline', 'Clean Underline'], ['caps', 'Small Caps']], 2),
          cards('menuHover', 'Menu Hover', 'What happens when you point at a menu item, with Icons Beside Labels. In Festive Mode the hover takes the colour of the lights above it.', [['both', 'Sweep And Spotlight'], ['sweep', 'Brass Sweep'], ['spotlight', 'Spotlight'], ['card', 'Card']], 4),
          cards('linkStyle', 'Links', 'Username, Upload, Bonus, Inbox and the rest beside the search.', [['account', 'Account Menu And Icons'], ['icons', 'Icons Beside Labels'], ['capsules', 'Two Capsules'], ['caps', 'Small Caps'], ['classic', 'Classic']], 1),
          cards('crumbStyle', 'Breadcrumbs', 'The trail before a page title, such as Forums › Announcements. Always one row: a title too long for it is cut short.', [['bar', 'Brass Bar'], ['capsule', 'Segmented Capsule'], ['caps', 'Small Capitals'], ['title', 'Title First'], ['underline', 'Underlined Title'], ['classic', 'Classic Slashes']], 3),
        ]],
        search: ['search', 'Search', () => [
          cards('header', 'Header Search', 'Sits between the links when there is room, and on its own row when there is not.', CHOICES.header.map(([v, n]) => [v, n]), 1),
          cards('advanced', 'Movies & Collections Search', 'The filters above the movie list and the collections list.', CHOICES.advanced.map(([v, n]) => [v, n]), 2),
          cards('browseCols', 'Browse Columns', 'How the columns are split in the torrent list.', [['lines', 'Full Lines'], ['panel', 'Stats Panel'], ['inset', 'Inset'], ['none', 'None']], 4),
          cards('cardHover', 'Movie Card Hover', 'What a movie card in the cover grid does when you point at it. Row Drawer opens on click.', [['expand', 'Expand In Place'], ['lift', 'Lift And Reveal'], ['drawer', 'Row Drawer'], ['peek', 'Noir Peek']], 4),
          cards('requests', 'Request Search', 'The filters above the request list.', CHOICES.requests.map(([v, n]) => [v, v === 'grid' ? 'Search First + Grid' : n]), 2),
        ]],
        movie: ['film', 'Movie Pages', () => [
          cards('commentStyle', 'Comments', 'How comments under a movie look, and where the popcorn vote sits.', [['rail', 'Rating Rail'], ['badge', 'Header Badge'], ['meter', 'Score Meter'], ['thread', 'Compact Thread']], 4),
          cards('commentAvatar', 'Comment Avatars', 'How large the avatar beside each comment is.', [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']], 3),
          cards('spoilerLook', 'Spoilers', 'How hidden text looks in comments, forums and descriptions. Point at it to read it.', [['redacted', 'Redacted'], ['blur', 'Blur'], ['smudge', 'Smudge'], ['hatched', 'Hatched'], ['brass', 'Brass Veil'], ['labelled', 'Labelled']], 3),
          cards('tagStyle', 'Torrent Tags', 'How release details look in torrent names.', [['quiet', 'Quiet Pills'], ['coloured', 'Coloured'], ['pills', 'Coloured Pills'], ['plain', 'Plain']], 4),
          cards('openTorrents', 'Opened Torrents', 'How a torrent stands apart from the next one once you open it.', [['raised', 'Raised Row'], ['rail', 'Slim Rail'], ['mark', 'Brass Mark']], 3),
          cards('specsLook', 'Full Specs', 'How MediaInfo looks when you open Full Specs in a torrent description.', [['rows', 'Rows'], ['tiles', 'Tiles'], ['strip', 'Stat Strip'], ['table', 'PTP Table']], 4),
          cards('lightbox', 'Screenshot Viewer', 'What you see when you click a screenshot in a torrent description.', [['strip', 'Thumbnail Strip'], ['minimal', 'Minimal']], 2),
          h('div.cn-pair', {},
            cards('tagVotes', 'Tag Votes', '', [['segmented', 'Segmented'], ['arrows', 'Arrows']], 2),
            cards('potAdd', 'Freeleech Pot', '', [['brass', 'Brass Add'], ['plain', 'Plain Add']], 2)),
          rows('Tags', '', [
            ['tag', 'Improved Tags', 'Release details as readable, coloured tags.', toggle('tags')],
            ['users', 'Release Group', 'The group as its own tag at the end.', toggle('tagGroup'), 'tags'],
            ['check', 'Your Status', 'Seeding, Snatched, Uploaded and more as a tag.', toggle('tagStatus'), 'tags'],
            ['film', 'Streaming Service', 'WEB-DL (Netflix) instead of plain WEB-DL.', toggle('tagService'), 'tags'],
            ['spark', 'Combine DV And HDR', 'Dolby Vision with HDR10 becomes one DV HDR tag.', toggle('tagDvHdr'), 'tags'],
            ['disc', 'Hide x265 With HDR', 'HDR and Dolby Vision already imply x265.', toggle('tagX265'), 'tags'],
            ['disc', 'Hide The Codec On Remuxes', 'A Remux tag already says what the file is.', toggle('tagRemuxCodec'), 'tags'],
          ]),
          tagOrderEditor(),
          rows('Torrent List', '', [
            ['clock', 'Time Column', 'When each torrent was uploaded, with recent ones marked.', toggle('time')],
            ['clock', 'Recent Means', 'Uploads newer than this get marked.', seg('recentDays', [['1', '1 Day'], ['3', '3 Days'], ['7', '1 Week'], ['14', '2 Weeks'], ['30', '1 Month']]), 'time'],
            ['size', 'Mark The Largest', 'A Largest badge on the biggest file in each section.', toggle('markLargest')],
            ['disc', 'Full Discs Count Too', 'Let full Blu-ray discs be the largest.', toggle('largestDiscs'), 'markLargest'],
            ['fold', 'Fold SD When 1080p Exists', 'Standard Definition starts folded.', toggle('foldSD')],
            ['fold', 'Fold HD When A UHD Blu-ray Exists', 'High Definition starts folded.', toggle('foldHD')],
            ['list', 'Reveal All Opens', 'Everything: folded sections open too, and Close All folds them again. Unfolded Only: folded sections stay shut.', seg('revealAll', [['everything', 'Everything'], ['unfolded', 'Unfolded Only']])],
          ]),
          rows('Remux And Full Discs', 'In the HD and UHD sections.', [
            ['star', 'Highlight Remux And Discs', 'Accent marks on those rows, with a Copy File Name button.', toggle('highlight')],
            ['grid', 'Dim Other Rows', 'Everything else in HD and UHD steps back.', toggle('dimOthers'), 'highlight'],
            ['tag', 'File Name', h('span', {}, 'Tokens: {Title} {Year} {Resolution} {Type} {Group}. ', fileNamePreview), text('fileName', { wide: true, onInput: paintPreview }), 'highlight'],
            ['tag', 'Type Names', 'What {Type} becomes for a Remux and a full disc.', h('div.cn-pair2', {}, text('remuxLabel', { placeholder: 'Remux', onInput: paintPreview }), text('discLabel', { placeholder: 'Disc' })), 'highlight'],
          ]),
          rows('Subtitles', '', [
            ['cc', 'Subtitle Tags', 'Languages pulled from MediaInfo and BDInfo boxes.', toggle('subtitles')],
            ['list', 'Order', '', seg('subsOrder', [['alpha', 'A To Z'], ['track', 'Track Order']]), 'subtitles'],
            ['x', 'Hide Forced Subtitles', '', toggle('subsForced'), 'subtitles'],
          ]),
          rows('Movie Details', 'Panels added from IMDb.', [
            ['film', 'Title', 'Facts: the title with its year, and the director, runtime, language and IMDb rating on a line below. Classic keeps PTP\'s one line.', seg('movieTitle', [['facts', 'Facts'], ['classic', 'Classic']])],
            ['users', 'Cast Photos', 'Photos for the cast, in billing order.', toggle('castPhotos')],
            ['grid', 'Main Cast Rows', 'Rows shown before Supporting Cast.', seg('castRows', [['1', '1'], ['2', '2'], ['all', 'All']]), 'castPhotos'],
            ['shield', 'Ratings & Parents Guide', 'Severity bars with notes you can open.', toggle('parentsGuide')],
            ['disc', 'Technical Specs · Box Office', '', toggle('techBox')],
            ['award', 'Awards', 'Wins, nominations and the big ones.', toggle('awards')],
            ['film', 'Alternate Versions', '', toggle('altVersions')],
            ['music', 'Soundtrack', '', toggle('soundtrack')],
            ['tag', 'Keywords · More Like This', '', toggle('keywordsMlt')],
          ]),
        ]],
        home: ['home', 'Home & Extras', () => [
          rows('Coming Soon Panel', 'New movies this week, digital and physical releases.', [
            ['cal', 'Show The Panel', 'On the home page, above the latest torrents.', toggle('upcoming')],
            ['list', 'Opens On', 'The tab shown first.', seg('upcomingTab', (CONFIG.upcoming.tabs || []).map((t) => [t, t[0].toUpperCase() + t.slice(1)])), 'upcoming'],
            ['globe', 'Release Dates For', 'Country for the new-this-week list.', list('upcomingCountry', CN_COUNTRIES), 'upcoming'],
            ['link', 'Poster Links Go To', '', seg('posterLinks', [['imdb', 'IMDb'], ['letterboxd', 'Letterboxd']]), 'upcoming'],
          ]),
          rows('Extras', '', [
            ['tab', 'Page Titles', 'Band: a slim bar with the section icon, the page title, a line about the page and its buttons on the right. Classic keeps PTP\'s large title.', seg('pageTitles', [['band', 'Band'], ['classic', 'Classic']])],
            ['grid', 'Display Scaling', 'On very wide screens (2200 pixels and up) text, spacing and pictures all grow together, in steps, so nothing looks small on a big or high-resolution display.', seg('displayScale', [['auto', 'Auto'], ['off', 'Off']])],
            ['up', 'Scroll Buttons', 'Back to top and to bottom, on long pages.', toggle('backToTop')],
            ['up', 'Button Style', 'Pill: top over bottom. Pair: two round buttons. Smart: one button that flips.', seg('scrollButtons', [['pill', 'Pill'], ['pair', 'Pair'], ['smart', 'Smart']]), 'backToTop'],
            ['tab', 'Noir Tab Icon', 'The film-frame P in your browser tab.', toggle('favicon')],
            ['award', 'Icons', 'Noir draws every icon and PTP badge in one line style; Classic keeps the earlier icons and PTP\'s own badges.', seg('iconSet', [['noir', 'Noir'], ['classic', 'Classic']])],
            ['align', 'Line Up Side Cards', 'Side cards start level with the posters and panels beside them.', toggle('alignSidebar')],
            ['bell', 'What\'s New', 'After an update to the suite or the theme, what changed. Corner: a card you can leave open while you browse. Center: a dialog in the middle of the page. Off: never.', h('span.cn-inline', {}, seg('whatsNew', [['corner', 'Corner'], ['center', 'Center'], ['off', 'Off']]), h('button.cn-mini-btn', { type: 'button', onclick: () => window.dispatchEvent(new CustomEvent('ptp-noir-whatsnew')) }, 'Show'))],
            ['list', 'Remember Folded Boxes', 'Everywhere: a box you fold stays folded on every page of its kind, say every profile. This Page Only: just on the movie, profile or thread where you folded it.', seg('foldMemory', [['kind', 'Everywhere'], ['page', 'This Page Only']])],
          ]),
          rows('Forums', 'Animated images show one still frame. Hover over one to play it.', [
            ['pause', 'Freeze Animated Avatars', 'Profile pictures beside forum posts and comments.', toggle('freezeAvatars')],
            ['pause', 'Freeze Animated Signatures', 'Images in signatures and user titles.', toggle('freezeSignatures')],
            ['Forums', 'Open Threads At The Start', 'Forum search results open threads at the first post, not your last read one.', toggle('threadsFromStart')],
            ['Forums', 'Merge Replies', 'When you reply right after your own post, PTP adds it to that post. Off posts it separately. You can still tick Merge yourself.', toggle('mergeReplies')],
          ]),
          rows('Upload', '', [
            ['up', 'Layout', 'Four Columns: the film, this release, subtitles and the description side by side, sized to fit your window with no scrolling. Three Columns: the same, with subtitles picked from a panel. Long Page: three columns that scroll. Off keeps PTP\'s one long column.', seg('uploadLayout', [['four', 'Four Columns'], ['three', 'Three Columns'], ['noir', 'Long Page'], ['off', 'Off']])],
            ['shield', 'Do Not Upload List Starts Open', 'The list of releases PTP doesn\'t allow, at the top of the upload page. Off starts it folded.', toggle('dnuOpen')],
          ]),
          rows('Wiki And Rules', '', [
            ['book', 'Layout', 'Noir: rules sections on the left, On This Page and the details on the right, the wiki home as topic cards. Off keeps PTP\'s layout.', seg('wikiLayout', [['noir', 'Noir'], ['off', 'Off']])],
            ['grid', 'Wiki Home Groups', 'Index: every topic listed on the left, its articles in columns on the right. Rows: each group on the left with its links in columns. Grid: even cards. Chips: links as small buttons.', seg('wikiGroups', [['index', 'Index'], ['rows', 'Rows'], ['grid', 'Grid'], ['chips', 'Chips']]), 'wikiLayout'],
            ['list', 'Current Section', 'How the section you\'re reading is marked in the rules list and On This Page.', list('wikiCurrent', [['raised', 'Raised'], ['brass', 'Brass Text'], ['dot', 'Dot'], ['soft', 'Soft Brass'], ['outline', 'Outline'], ['rail', 'Rail Line'], ['solid', 'Solid Brass'], ['tile', 'Icon Tile'], ['numbered', 'Numbered']]), 'wikiLayout'],
          ]),
          rows('Random Movie', 'While random mode is on, PTP shows its controls on every movie page.', [
            ['up', 'Controls', 'Dice: one small button in the bottom left; hover it for Filter and Turn Off. PTP: their bar in the bottom right.', seg('randomPanel', [['dice', 'Dice'], ['ptp', 'PTP\'s Bar']])],
          ]),
          rows('Staff Page', '', [
            ['users', 'Layout', 'Tiles: the contact form beside a Who To Ask guide, each team a row of small tiles. Cards: one card per team. Directory: a filter list and one table. Off keeps PTP\'s tables.', seg('staffLayout', [['tiles', 'Tiles'], ['cards', 'Cards'], ['directory', 'Directory'], ['off', 'Off']])],
          ]),
        ]],
        trackers: ['grid', 'Other Trackers', () => [
          rows('Releases From Other Trackers', 'On a movie page, Noir asks the trackers below for the same movie and lists what they have inside PTP\'s own sections. One request per tracker each time a movie page opens.', [
            ['grid', 'Show Releases From Other Trackers', 'Only trackers you set up below are asked.', toggle('otherTrackers')],
            ['list', 'Layout', 'Combined: a release PTP also has gets a tracker chip on PTP\'s row, the rest are listed at the bottom of their section. The others change where the matching ones go.', list('otherLayout', [['chips', 'Combined'], ['line', 'Combined, Chips On A Second Line'], ['fold', 'Combined, Matches Folded'], ['rows', 'Every Release As A Row'], ['sections', 'A Section Per Tracker']]), 'otherTrackers'],
            ['tag', 'Tracker Label', 'How a tracker is named in the list. Point at it for the full name.', seg('trackerLabel', [['both', 'Icon And Text'], ['icon', 'Icon Only'], ['text', 'Text Only']]), 'otherTrackers'],
            ['up', 'Seeding Note', 'Marks what you are seeding or leeching on each tracker. It reads the tracker\'s own list with your browser\'s sign-in, one more request per tracker, so it only works where you are signed in. BeyondHD and HDBits need no extra request.', toggle('otherSeeding'), 'otherTrackers'],
          ]),
          h('div.cn-help', {}, [['plus', 'Want A Tracker Added?', 'tracker'], ['flag', 'Report A Problem', 'problem']].map(([ic, label, kind]) =>
            h('a.cn-help__b', { href: `/forums.php?action=viewthread&threadid=47864#noir-${kind}`, target: '_blank', rel: 'noopener', title: 'Opens The PTP Noir Thread With A Reply Started For You' },
              h('span', { innerHTML: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic === 'plus' ? '<path d="M12 5v14M5 12h14"/>' : '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>'}</svg>` }), label))),
          rows('Trackers With Your Sign-In', 'Noir reads their list of releases for the movie with your browser\'s sign-in. Nothing to paste.', Object.entries(NOIR_TRACKERS).filter(([, t]) => t.kind === 'session').map(([id, t]) =>
            [trackerIcon(id, 20) || 'tag', t.name, t.hint, signSwitch(id, t.name), 'otherTrackers'])),
          rows('Trackers With An API Key', 'Paste a tracker\'s API key to turn it on. Clear the field to turn it off.', Object.entries(NOIR_TRACKERS).filter(([, t]) => t.kind !== 'session').map(([id, t]) =>
            [trackerIcon(id, 20) || 'tag', `${t.name} · ${t.code}`, t.hint, keyField(id), 'otherTrackers'])),
          rows('Your Keys', '', [
            ['shield', 'Kept In This Browser Only', 'Keys are saved in Tampermonkey, sent only to their own tracker, and never included in a Backup.', h('span')],
          ]),
        ]],
        backup: ['archive', 'Backup', () => backupPane()],
      };
      if (!CN_COUNTRIES.some(([c]) => c === pick.upcomingCountry)) CN_COUNTRIES.push([pick.upcomingCountry, pick.upcomingCountry]);

      let current = 'appearance';
      try { const t = localStorage.getItem(CN_TAB_KEY); if (tabs[t]) current = t; } catch { /* private mode */ }
      const body = h('div.cn-body');
      const navBtns = {};
      const nav = h('nav.cn-nav', { role: 'tablist' },
        Object.entries(tabs).map(([k, [ic, label]]) => (navBtns[k] = h('button.cn-tab', { type: 'button', role: 'tab', onclick: () => show(k) }, svg(ic), h('span', {}, label)))),
        h('div.cn-sp'), h('div.cn-hint', {}, 'Also from the sliders button at the end of the stats row, and the Tampermonkey menu.'));
      const panes = {};
      // The list fades out where it meets the header and footer, only on the sides that have more to scroll to
      const edges = () => {
        const max = body.scrollHeight - body.clientHeight;
        body.classList.toggle('has-above', body.scrollTop > 2);
        body.classList.toggle('has-below', body.scrollTop < max - 2);
      };
      body.addEventListener('scroll', edges, { passive: true });
      const deps = () => $$('.cn-row[data-dep]', dlg).forEach((r) => r.classList.toggle('is-off', !pick[r.dataset.dep]));
      function show(k) {
        current = k;
        try { localStorage.setItem(CN_TAB_KEY, k); } catch { /* private mode */ }
        for (const [t, b] of Object.entries(navBtns)) { b.classList.toggle('is-on', t === k); b.setAttribute('aria-selected', String(t === k)); }
        if (!panes[k]) panes[k] = h('div.cn-pane', {}, tabs[k][2]());
        body.replaceChildren(panes[k]);
        body.scrollTop = 0;
        deps();
        requestAnimationFrame(() => { fit(); edges(); });
      }

      const save = (val) => {
        try { GM_setValue('noirPrefs', val); if (typeof GM_deleteValue === 'function') GM_deleteValue('searchLook'); } catch { /* no GM storage */ }
        try { if (keysChanged()) GM_setValue('noirTrackerKeys', keyDraft); } catch { /* no GM storage */ }
        try { if (val.upcomingTab !== LIVE.upcomingTab) localStorage.removeItem('ptp-noir-upcoming:view'); } catch { /* private mode */ }
        location.reload();
      };
      const diff = () => Object.fromEntries(Object.entries(pick).filter(([k, v]) => v !== defaults[k]));
      const dlg = h('dialog', { id: 'ptp-cn', 'aria-label': 'Noir Suite', autofocus: true },
        h('div.cn-head', {}, h('span.cn-t', {}, 'Noir Suite'), h('span.cn-s', {}, 'Changes apply when you save'),
          h('button.cn-x', { type: 'button', title: 'Close', onclick: () => dlg.close() }, svg('x'))),
        h('div.cn-mid', {}, nav, body),
        h('div.cn-foot', {},
          h('button.cn-btn.cn-btn--ghost', { type: 'button', onclick: () => save({}) }, svg('reset', 15), 'Reset To Defaults'),
          h('span.cn-note', {}, `Saved in Tampermonkey · carries over updates · Build ${BUILD}`),
          h('button.cn-btn.cn-btn--primary', { type: 'button', onclick: () => save(diff()) }, 'Save & Reload')));
      dlg.addEventListener('change', deps);
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => setTimeout(() => dlg.remove(), 50));
      document.body.append(dlg);
      const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => fit()) : null;
      ro?.observe(body);
      ro && new ResizeObserver(edges).observe(body.firstChild || body);
      show(current);
      dlg.showModal();
    }
    const CN_COUNTRIES = [['US', 'United States'], ['GB', 'United Kingdom'], ['CA', 'Canada'], ['AU', 'Australia'], ['IE', 'Ireland'], ['NZ', 'New Zealand'],
      ['DE', 'Germany'], ['FR', 'France'], ['ES', 'Spain'], ['IT', 'Italy'], ['NL', 'Netherlands'], ['BE', 'Belgium'], ['SE', 'Sweden'], ['NO', 'Norway'],
      ['DK', 'Denmark'], ['FI', 'Finland'], ['PL', 'Poland'], ['PT', 'Portugal'], ['TR', 'Turkey'], ['GR', 'Greece'], ['IN', 'India'], ['JP', 'Japan'],
      ['KR', 'South Korea'], ['BR', 'Brazil'], ['MX', 'Mexico'], ['AR', 'Argentina'], ['ZA', 'South Africa']];
    css.push(CN_MINI_CSS, `
      #ptp-cn { width: min(1080px, calc(100vw - 24px)); height: min(760px, calc(100vh - 40px)); max-height: none; padding: 0; border: 1px solid var(--hairline, #2a2a2a); border-radius: 12px;
        background: #101010; color: var(--text); box-shadow: 0 40px 100px rgba(0, 0, 0, .75); overflow: hidden; font: 500 14px/1.5 var(--font, sans-serif); }
      #ptp-cn:focus { outline: 0; }
      #ptp-cn[open] { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; animation: ptp-cn-pop .22s var(--out, cubic-bezier(.2, .7, .2, 1)) both; }
      @keyframes ptp-cn-pop { from { opacity: 0; transform: translateY(8px) scale(.985); } }
      #ptp-cn::backdrop { background: rgba(0, 0, 0, .6); backdrop-filter: blur(2px); }
      #ptp-cn button { margin: 0; box-shadow: none !important; text-transform: none; letter-spacing: 0; }
      #ptp-cn .cn-i { display: inline-grid; place-items: center; flex: none; }
      #ptp-cn .cn-i svg { width: 100%; height: 100%; }
      .cn-head { display: flex; align-items: center; gap: 12px; padding: 15px 22px; border-bottom: 1px solid var(--hairline, #222); }
      .cn-t { font: 600 12px/1 var(--font, inherit); letter-spacing: .2em; text-transform: uppercase; }
      .cn-s { color: var(--faint); font-size: 12.5px; }
      #ptp-cn .cn-x { display: grid; place-items: center; width: 30px; height: 30px; margin-left: auto; padding: 0 !important; border: 0 !important; border-radius: 6px !important;
        background: none !important; color: var(--muted) !important; cursor: pointer; }
      #ptp-cn .cn-x .cn-i { width: 18px; height: 18px; }
      #ptp-cn .cn-x:hover { background: rgba(255, 255, 255, .06) !important; color: var(--text) !important; }
      .cn-mid { display: grid; grid-template-columns: 210px minmax(0, 1fr); min-height: 0; }
      .cn-nav { display: flex; flex-direction: column; gap: 2px; padding: 14px 10px; border-right: 1px solid var(--hairline, #222); }
      #ptp-cn .cn-tab { display: flex; align-items: center; justify-content: flex-start; gap: 11px; width: 100%; height: 38px; padding: 0 12px !important; border: 0 !important; border-radius: 6px !important;
        background: none !important; color: var(--muted) !important; font: 500 13.5px/1 var(--font, inherit) !important; text-align: left; cursor: pointer; transition: background-color .15s, color .15s; }
      #ptp-cn .cn-tab .cn-i { width: 17px; height: 17px; color: var(--faint); }
      #ptp-cn .cn-tab:hover { background: rgba(255, 255, 255, .04) !important; color: var(--text) !important; }
      #ptp-cn .cn-tab.is-on { background: color-mix(in srgb, var(--accent) 9%, transparent) !important; color: var(--text) !important; }
      #ptp-cn .cn-tab.is-on .cn-i { color: var(--accent); }
      #ptp-cn .cn-tab:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
      .cn-sp { flex: 1; }
      .cn-hint { padding: 10px 12px; color: var(--faint); font-size: 11.5px; line-height: 1.5; }
      .cn-body { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 20px 24px 24px; --cn-ft: 0px; --cn-fb: 0px;
        -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 var(--cn-ft), #000 calc(100% - var(--cn-fb)), transparent 100%);
        mask-image: linear-gradient(to bottom, transparent 0, #000 var(--cn-ft), #000 calc(100% - var(--cn-fb)), transparent 100%);
        transition: --cn-ft .2s ease, --cn-fb .2s ease; }
      .cn-body.has-above { --cn-ft: 28px; }
      .cn-body.has-below { --cn-fb: 72px; }
      @property --cn-ft { syntax: '<length>'; inherits: false; initial-value: 0px; }
      @property --cn-fb { syntax: '<length>'; inherits: false; initial-value: 0px; }
      .cn-pane { display: grid; gap: 22px; align-content: start; animation: ptp-cn-in .2s ease both; }
      @keyframes ptp-cn-in { from { opacity: 0; transform: translateY(4px); } }
      .cn-grp { min-width: 0; }
      .cn-grp h4 { margin: 0 0 4px; padding: 0; border: 0; background: none; color: var(--faint); font: 600 10.5px/1.4 var(--font, inherit); letter-spacing: .14em; text-transform: uppercase; }
      .cn-gd { margin: 0 0 10px; color: var(--faint); font-size: 12px; }
      .cn-grp h4 + .cn-cards, .cn-grp h4 + .cn-rows { margin-top: 8px; }
      .cn-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; } .cn-pair--3 { display: flex; flex-wrap: wrap; } .cn-pair--3 > * { flex: 1 1 250px; } .cn-pair--3 .cn-cards { max-width: 320px; } .cn-pair--3 .cn-cap { gap: 6px; padding-left: 9px; padding-right: 9px; }   /* three across when they fit, wrapping when they don't */
      .cn-cards { display: grid; gap: 10px; }
      .cn-c1 { grid-template-columns: minmax(0, 1fr); } .cn-c2 { grid-template-columns: repeat(2, minmax(0, 1fr)); } .cn-c3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .cn-c4 { grid-template-columns: repeat(4, minmax(0, 1fr)); } .cn-c6 { grid-template-columns: repeat(6, minmax(0, 1fr)); }
      .cn-card { position: relative; display: flex; flex-direction: column; min-width: 0; margin: 0; border: 1px solid var(--border-strong, #333); border-radius: 8px;
        background: #131313; overflow: hidden; cursor: pointer; transition: border-color .15s, box-shadow .15s; }
      .cn-card:hover { border-color: #4a4a4a; }
      .cn-card:has(input:checked) { border-color: color-mix(in srgb, var(--accent) 60%, transparent); box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 25%, transparent); }
      .cn-card:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
      .cn-card input, .cn-seg input { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; max-height: 1px !important; margin: 0 !important; padding: 0 !important; }
      .cn-thumb { position: relative; height: 96px; overflow: hidden; background: #0b0b0b; border-bottom: 1px solid var(--hairline, #222); }
      .cn-thumb .cm-m { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
      .cn-thumb .cm-m span { text-overflow: ellipsis; }
      .cn-thumb[data-wire="1"] .cm-m { background: transparent; }
      .cn-cap { display: flex; align-items: center; gap: 8px; padding: 9px 11px 10px; }
      .cn-cap b { font-size: 12.5px; font-weight: 600; color: var(--text); }
      .cn-card:has(input:checked) .cn-cap b { color: var(--accent); }
      .cn-ck { display: grid; place-items: center; width: 16px; height: 16px; margin-left: auto; flex: none; border: 1.5px solid var(--border-strong, #333); border-radius: 50%; }
      .cn-card:has(input:checked) .cn-ck { border-color: var(--accent); background: var(--accent); }
      .cn-card:has(input:checked) .cn-ck::after { content: ""; width: 7px; height: 4px; border-left: 1.8px solid #0a0a0a; border-bottom: 1.8px solid #0a0a0a; transform: rotate(-45deg) translate(1px, -1px); }
      .cn-sub { margin-top: -6px; padding: 0 11px 10px; color: var(--faint); font-size: 11px; line-height: 1.4; }
      .cn-rows { border: 1px solid var(--hairline, #222); border-radius: 8px; overflow: hidden; }
      .cn-row { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 11px 14px; border-bottom: 1px solid var(--hairline, #222); transition: opacity .2s; }
      .cn-row:last-child { border-bottom: 0; }
      .cn-row.is-off { opacity: .4; pointer-events: none; }
      .cn-ri { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 7px; background: #181818; color: var(--muted); }
      .cn-ri .cn-i { width: 17px; height: 17px; }
      .cn-rt b { display: block; color: var(--text); font-size: 13px; font-weight: 600; }
      .cn-rt span { display: block; color: var(--faint); font-size: 11.5px; line-height: 1.4; }
      /* Tag Order */
      .cn-ord__wrap { border: 1px solid var(--hairline, #222); border-radius: 8px; overflow: hidden; }
      .cn-ord__eg { display: flex; flex-wrap: wrap; gap: 4px; padding: 12px 14px; border-bottom: 1px solid var(--hairline, #222); background: #0c0c0c; }
      .cn-ord__eg .ptp-tag, .cn-ord__i .ptp-tag { margin: 0 !important; }
      .cn-ord { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(8, auto); grid-auto-flow: column; column-gap: 12px; margin: 0; padding: 6px; list-style: none; counter-reset: cn-ord; }   /* 1–8 down the left, 9–16 down the right */
      .cn-ord__i { display: grid; grid-template-columns: 22px 16px minmax(0, 1fr) auto auto; align-items: center; gap: 8px; height: 38px; padding: 0 6px 0 8px; border-radius: 6px;
        counter-increment: cn-ord; cursor: grab; user-select: none; transition: background-color .15s; }
      .cn-ord__i::before { content: counter(cn-ord); color: var(--faint); font: 600 11px/1 var(--font, inherit); font-variant-numeric: tabular-nums; text-align: right; }
      .cn-ord__i:hover { background: rgba(255, 255, 255, .035); }
      .cn-ord__i.is-drag { opacity: .35; }
      .cn-ord__g { display: grid; place-items: center; color: #4a4a4a; } .cn-ord__g svg { width: 14px; height: 14px; }
      .cn-ord__i b { overflow: hidden; color: var(--text); font-size: 12.5px; font-weight: 600; white-space: nowrap; text-overflow: ellipsis; }
      .cn-ord__bs { display: inline-flex; gap: 2px; }
      #ptp-cn .cn-ord__b { display: grid; place-items: center; width: 24px; height: 24px; padding: 0 !important; border: 0 !important; border-radius: 5px !important; background: none !important;
        color: var(--faint) !important; cursor: pointer; }
      #ptp-cn .cn-ord__b:hover:not(:disabled) { background: rgba(255, 255, 255, .06) !important; color: var(--accent) !important; }
      #ptp-cn .cn-ord__b:disabled { opacity: .3; cursor: default; }
      .cn-ord__b svg { width: 14px; height: 14px; }
      .cn-ord__foot { display: flex; justify-content: flex-end; padding: 6px 8px; border-top: 1px solid var(--hairline, #222); }
      /* Backup */
      .cn-bk__file { display: none !important; }
      .cn-bk__note { min-height: 0; color: var(--muted); font-size: 12.5px; } .cn-bk__note:empty { display: none; } .cn-bk__note.is-bad { color: var(--red, #c9776f); }
      .cn-bk__found:empty { display: none; }
      .cn-bk__card { display: grid; gap: 12px; padding: 16px 18px; border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent); border-radius: 8px; background: color-mix(in srgb, var(--accent) 5%, #0c0c0c); }
      .cn-bk__ct { display: flex; align-items: center; gap: 10px; color: var(--accent); } .cn-bk__ct b { color: var(--text); font-size: 14px; } .cn-bk__ct span:last-child { color: var(--muted); font-size: 12.5px; }
      .cn-bk__list { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; color: var(--muted); font-size: 12.5px; } .cn-bk__list b { color: var(--text); }
      .cn-bk__from { color: var(--faint); }
      .cn-bk__acts { display: flex; align-items: center; gap: 8px; }
      .cn-tg { position: relative; display: inline-block; width: 36px; height: 20px; margin: 0; cursor: pointer; }
      .cn-tg input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 1; }
      .cn-tg span { position: absolute; inset: 0; border-radius: 10px; background: #2a2a2a; transition: background-color .2s; }
      .cn-tg span::after { content: ""; position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: #777; transition: left .2s var(--out, cubic-bezier(.2, .7, .2, 1)), background-color .2s; }
      .cn-tg input:checked + span { background: var(--accent); }
      .cn-tg input:checked + span::after { left: 19px; background: #0a0a0a; }
      .cn-tg input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
      .cn-seg { display: inline-flex; padding: 3px; border: 1px solid var(--border-strong, #333); border-radius: 6px; background: #0c0c0c; }
      .cn-inline { display: inline-flex; align-items: center; gap: 8px; }
      html .cn-mini-btn { all: unset; box-sizing: border-box; height: 32px; padding: 0 12px; border: 1px solid var(--border-strong, #333); border-radius: 6px; color: var(--muted, #9b9a95); font-size: 12.5px; line-height: 30px; cursor: pointer; }
      html .cn-mini-btn:hover { color: var(--text, #ecebe6); border-color: #555; } html .cn-mini-btn:focus-visible { outline: 2px solid var(--accent, #c8a96a); outline-offset: 1px; }
      .cn-seg label { position: relative; margin: 0; cursor: pointer; }
      .cn-seg span { display: block; padding: 4px 11px; border-radius: 4px; color: var(--muted); font-size: 12px; line-height: 1.4; transition: background-color .15s, color .15s; }
      .cn-seg label:hover span { color: var(--text); }
      .cn-seg input:checked + span { background: #262626; color: var(--text); }
      .cn-seg input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 1px; }
      html #ptp-cn .cn-sel { min-width: 170px; height: 32px; }
      .cn-dp { position: relative; display: inline-block; flex: none; }
      html #ptp-cn .cn-dp__btn { display: inline-flex; align-items: center; gap: 9px; height: 32px; padding: 0 12px 0 10px; border: 1px solid var(--border, #2c2c2c); border-radius: var(--radius-sm, 6px); background: var(--bg, #0b0b0b); color: var(--text, #ece8e0); font: inherit; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: pre; cursor: pointer; transition: border-color .15s ease; }
      html #ptp-cn .cn-dp__btn:hover, html #ptp-cn .cn-dp__btn[aria-expanded="true"] { border-color: var(--accent, #c8a96a); }
      .cn-dp__ico { display: inline-flex; color: var(--accent, #c8a96a); } .cn-dp__ico svg { width: 15px; height: 15px; display: block; }
      .cn-dp__pop { position: fixed; z-index: 30; width: 268px; padding: 10px; border: 1px solid var(--border-strong, #3a3a3a); border-radius: var(--radius, 10px); background: var(--bg, #0b0b0b); box-shadow: 0 14px 34px rgba(0, 0, 0, .55); }
      .cn-dp__pop[hidden] { display: none; }
      .cn-dp__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; } .cn-dp__head b { font-size: 13px; letter-spacing: .08em; text-transform: uppercase; color: var(--text, #ece8e0); }
      html #ptp-cn .cn-dp__head button { width: 28px; height: 28px; padding: 0; border: 1px solid transparent; border-radius: var(--radius-sm, 6px); background: none; color: var(--muted, #9a958c); font: inherit; font-size: 17px; line-height: 1; cursor: pointer; }
      html #ptp-cn .cn-dp__head button:hover { border-color: var(--border, #2c2c2c); color: var(--text, #ece8e0); }
      .cn-dp__grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; }
      html #ptp-cn .cn-dp__grid button { height: 30px; padding: 0; border: 1px solid transparent; border-radius: var(--radius-sm, 6px); background: none; color: var(--muted, #9a958c); font: inherit; font-size: 12.5px; font-variant-numeric: tabular-nums; cursor: pointer; }
      html #ptp-cn .cn-dp__grid button:hover { border-color: var(--border-strong, #3a3a3a); color: var(--text, #ece8e0); }
      html #ptp-cn .cn-dp__grid button.is-in { background: color-mix(in srgb, var(--accent, #c8a96a) 13%, transparent); color: var(--text, #ece8e0); }
      html #ptp-cn .cn-dp__grid button.is-end { background: var(--accent, #c8a96a); border-color: var(--accent, #c8a96a); color: #14110a; font-weight: 700; }
      .cn-dp__hint { margin: 9px 0 0; font-size: 11.5px; color: var(--faint, #6d6a63); text-align: center; }
      html #ptp-cn .cn-txt { width: 130px; height: 32px; margin: 0; padding: 0 10px !important; border: 1px solid var(--border-strong, #333) !important; border-radius: 6px !important;
        background: #0c0c0c !important; color: var(--text) !important; font: 500 12.5px/1 var(--mono, ui-monospace, monospace) !important; box-shadow: none !important; }
      html #ptp-cn .cn-txt--wide { width: min(420px, 42vw); }
      html #ptp-cn .cn-txt:focus { border-color: var(--accent) !important; outline: 0; }
      .cn-pair2 { display: flex; gap: 6px; }
      .cn-preview { display: block; margin-top: 2px; color: var(--muted); font-family: var(--mono, ui-monospace, monospace); font-size: 11px; word-break: break-all; }
      .cn-foot { display: flex; align-items: center; gap: 10px; padding: 14px 22px; border-top: 1px solid var(--hairline, #222); }
      .cn-note { color: var(--faint); font-size: 12px; }
      #ptp-cn .cn-btn { display: inline-flex; align-items: center; gap: 7px; height: 36px; padding: 0 16px !important; border: 0 !important; border-radius: 6px !important;
        font: 600 13.5px/1 var(--font, inherit) !important; cursor: pointer; transition: background-color .15s, color .15s; }
      #ptp-cn .cn-btn--ghost { background: none !important; color: var(--muted) !important; }
      #ptp-cn .cn-btn--ghost:hover { background: rgba(255, 255, 255, .05) !important; color: var(--text) !important; }
      #ptp-cn .cn-btn--primary { margin-left: auto; background: var(--accent) !important; color: #0a0a0a !important; }
      #ptp-cn .cn-btn--primary:hover { background: var(--accent-hover, var(--accent)) !important; }
      #ptp-cn .cn-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
      #ptp-cn .cn-btn--line { border: 1px solid var(--border-strong, #333) !important; background: #131313 !important; color: var(--text) !important; }
      #ptp-cn .cn-btn--line:hover { border-color: color-mix(in srgb, var(--accent) 55%, transparent) !important; color: var(--accent) !important; }
      #ptp-cn .cn-btn:disabled { opacity: .5; cursor: progress; }
      #ptp-cn.is-dirty .cn-s { color: var(--accent); }
      #ptp-cn.is-dirty .cn-s::before { content: "Unsaved changes · "; }
      @media (max-width: 900px) {
        .cn-c4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } .cn-c6 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .cn-pair { grid-template-columns: minmax(0, 1fr); }
        .cn-pair:not(.cn-pair--3) .cn-cards { max-width: 440px; }   /* stacked, but never blown up */
      }
      @media (max-width: 1100px) { .cn-ord { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; grid-auto-flow: row; } }   /* one column, so no name is cut short */
      @media (max-width: 720px) { .cn-row { display: flex; flex-wrap: wrap; } .cn-rt { flex: 1 1 240px; min-width: 0; } }   /* a wide control drops under its text, never squeezing it */
      @media (max-width: 640px) { #ptp-cn .cn-tab { height: 34px; padding: 0 10px !important; font-size: 13px !important; } #ptp-cn .cn-tab .cn-i { display: none; } }   /* all five tabs fit without scrolling */
      @media (max-width: 720px) {
        .cn-mid { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
        .cn-nav { flex-direction: row; overflow-x: auto; padding: 8px 10px; border-right: 0; border-bottom: 1px solid var(--hairline, #222); }
        #ptp-cn .cn-tab { width: auto; flex: none; }
        .cn-sp, .cn-hint, .cn-note, .cn-s { display: none; }
        .cn-body { padding: 16px; }
        .cn-c3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .cn-row { grid-template-columns: minmax(0, 1fr) auto; } .cn-ri { display: none; }
      }
    `);
    if (typeof GM_registerMenuCommand === 'function') GM_registerMenuCommand('Noir Suite…', customizeNoir);
    // A sliders button at the right end of the stats row, on every page
    const stats = $('#userinfo_stats');
    if (S.settingsLink !== false && stats) {
      const btn = h('button.ptp-cn-btn', { type: 'button', 'aria-label': 'Noir Suite', dataset: { tip: 'Noir Suite' }, onclick: (e) => { e.preventDefault(); customizeNoir(); } });
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16" opacity=".55"/><circle class="k1" cx="15" cy="6" r="2.3" fill="currentColor" stroke="none"/><circle class="k2" cx="9" cy="12" r="2.3" fill="currentColor" stroke="none"/><circle class="k3" cx="17" cy="18" r="2.3" fill="currentColor" stroke="none"/></svg>';
      stats.append(h('li.user-info-bar__item.ptp-cn-item', {}, btn));
      css.push(`
        html #userinfo_stats > .ptp-cn-item { padding: 0 !important; margin-left: 4px; font-size: 13px; }
        html .ptp-cn-btn { position: relative; display: grid; place-items: center; width: 30px; height: 30px; margin: 0; padding: 0 !important; border: 0 !important;
          border-radius: var(--radius, 6px) !important; background: none !important; color: var(--muted, #9b9a95) !important; box-shadow: none !important; cursor: pointer;
          transition: background-color .15s, color .15s; }
        html .ptp-cn-btn svg { width: 18px; height: 18px; overflow: visible; }
        html .ptp-cn-btn circle { transition: transform .45s cubic-bezier(.3, 1.4, .5, 1); }
        html .ptp-cn-btn:is(:hover, :focus-visible) .k1 { transform: translateX(-7px); }
        html .ptp-cn-btn:is(:hover, :focus-visible) .k2 { transform: translateX(7px); transition-delay: .04s; }
        html .ptp-cn-btn:is(:hover, :focus-visible) .k3 { transform: translateX(-9px); transition-delay: .08s; }
        @media (prefers-reduced-motion: reduce) { html .ptp-cn-btn circle { transition: none; } }
        html .ptp-cn-btn:hover, html .ptp-cn-btn:focus-visible { background: var(--hover, rgba(255, 255, 255, .06)) !important; color: var(--accent, #c8a96a) !important; }
        html .ptp-cn-btn:focus-visible { outline: 2px solid var(--accent, #c8a96a); outline-offset: 2px; }
        html .ptp-cn-btn::after { content: attr(data-tip); position: absolute; top: calc(100% + 8px); right: 0; z-index: 1003; padding: 6px 10px; border: 1px solid var(--border-strong, #2c2c2c);
          border-radius: 6px; background: #161616; color: var(--text, #ecebe6); font: 500 12px/1.2 var(--font, sans-serif); letter-spacing: 0; white-space: nowrap; pointer-events: none;
          opacity: 0; transform: translateY(-3px); transition: opacity .15s, transform .15s; }
        html .ptp-cn-btn:hover::after, html .ptp-cn-btn:focus-visible::after { opacity: 1; transform: none; transition-delay: .25s; }`);
    }

    try { header(LOOK.header); } catch (e) { console.warn('[PTP Noir] Header search', e); }
    try { if (LOOK.advanced !== 'classic') advanced(LOOK.advanced); } catch (e) { console.warn('[PTP Noir] Advanced search', e); }
    try { if (LOOK.requests !== 'classic') requests(LOOK.requests); } catch (e) { console.warn('[PTP Noir] Request search', e); }
    try { if (LOOK.requests !== 'classic') collections(); } catch (e) { console.warn('[PTP Noir] Collection search', e); }
    document.head.append(h('style', { id: 'ptp-noir-search' }, css.join('\n')));
  });

  /* ==========================================================================
     4b. Favicon, back to top, cards lined up with the content beside them
     ========================================================================== */
  if (CONFIG.favicon) {
    const svg = NOIR_FAVICON;
    $$('link[rel~="icon"], link[rel="shortcut icon"]').forEach((l) => { if (l.id !== 'ptp-noir-favicon') l.remove(); });
    if (!$('#ptp-noir-favicon')) document.head.append(h('link', { id: 'ptp-noir-favicon', rel: 'icon', type: 'image/svg+xml', href: 'data:image/svg+xml,' + encodeURIComponent(svg) }));
    else document.head.append($('#ptp-noir-favicon'));
  }

  // Forum search results link every thread with gotolastread=1, which jumps to your last read post
  if (CONFIG.threadsFromStart && /forums\.php/.test(location.pathname) && /action=search/.test(location.search)) {
    const strip = () => $$('a[href*="gotolastread"]').forEach((a) => {
      const u = new URL(a.href, location.href);
      u.searchParams.delete('gotolastread');
      u.hash = '';
      a.href = u.toString();
    });
    strip();
    onPageChange(strip);
  }

  if (CONFIG.backToTop) {
    const kind = ['pill', 'pair', 'smart'].includes(CONFIG.scrollButtons) ? CONFIG.scrollButtons : 'pill';
    const glyph = (d) => (CLASSIC_ICONS
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d === 'up' ? 'M6 14l6-6 6 6' : 'M6 10l6 6 6-6'}"/></svg>`
      : NSVG(d === 'up' ? 'arrow-up' : 'arrow-down'));
    const go = (d) => window.scrollTo({ top: d === 'up' ? 0 : document.documentElement.scrollHeight, behavior: calm() ? 'auto' : 'smooth' });
    const btn = (d) => {
      const b = h('button', { type: 'button', title: d === 'up' ? 'Back To Top' : 'Go To Bottom', 'aria-label': d === 'up' ? 'Back To Top' : 'Go To Bottom' });
      b.dataset.dir = d; b.innerHTML = glyph(d);
      b.addEventListener('click', () => go(b.dataset.dir));
      return b;
    };
    const wrap = h(`div.ptp-scroll--${kind}`, { id: 'ptp-top' });
    const up = btn('up'), down = btn('down');
    if (kind === 'pill') wrap.append(up, down);
    else if (kind === 'pair') wrap.append(down, up);
    else wrap.append(up);
    document.body.append(wrap);
    // The buttons only show while you're scrolling
    let idle = 0, armed = false, over = false;
    setTimeout(() => { armed = true; }, 800);
    const hideSoon = () => { clearTimeout(idle); idle = setTimeout(() => { if (!over && !wrap.contains(document.activeElement)) wrap.classList.remove('is-shown'); }, 1600); };
    wrap.addEventListener('pointerenter', () => { over = true; clearTimeout(idle); });
    wrap.addEventListener('pointerleave', () => { over = false; hideSoon(); });
    wrap.addEventListener('focusout', hideSoon);
    const onScroll = (e) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY, nearTop = y < 300, nearEnd = max - y < 300;
      const long = max > window.innerHeight * 0.8;
      if (!long) wrap.classList.remove('is-shown');
      else if (e?.type === 'scroll' && armed) { wrap.classList.add('is-shown'); hideSoon(); }
      if (kind === 'smart') {
        const d = y < max / 2 ? 'down' : 'up';
        if (up.dataset.dir !== d) { up.dataset.dir = d; up.innerHTML = glyph(d); up.title = up.ariaLabel = d === 'up' ? 'Back To Top' : 'Go To Bottom'; }
      } else if (kind === 'pill') {
        up.disabled = nearTop; down.disabled = nearEnd;
      } else {
        up.hidden = nearTop; down.hidden = nearEnd;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    afterBuild.push(onScroll);
  }

  // Breadcrumb titles ("Forums > Film Club > Thread"): one line, earlier steps smaller and muted, "/" between them
  safe(function noirCrumbs() {
    for (const t of $$('#content .page__title')) {
      const slashAfterLink = [...t.childNodes].some((n) => n.nodeType === 3 && /^\s*\//.test(n.textContent) && n.previousSibling?.nodeName === 'A');
      if (t.classList.contains('ptp-crumbs') || !t.querySelector('a') || !(/>/.test(t.textContent) || slashAfterLink)) continue;
      for (const n of [...t.childNodes]) {
        if (n.nodeType !== 3) continue;
        const sep = n.textContent.includes('>') ? '>' : (n.previousSibling?.nodeName === 'A' && /^\s*\//.test(n.textContent) ? '/' : null);
        if (!sep) continue;
        const parts = sep === '>' ? n.textContent.split('>') : ['', n.textContent.replace(/^\s*\//, '')];
        const frag = [];
        parts.forEach((p, i) => { if (i) frag.push(h('span.ptp-crumbs__sep', { 'aria-hidden': 'true' }, '/')); if (p.trim()) frag.push(h('span.ptp-crumbs__cur', {}, p.trim())); });
        n.replaceWith(...frag);
      }
      // Whatever follows the last separator is the current page
      const seps = $$(':scope > .ptp-crumbs__sep', t);
      const tail = [];
      for (let n = seps[seps.length - 1]?.nextSibling; n; n = n.nextSibling) tail.push(n);
      if (tail.length > 1 && tail.some((n) => n.nodeType === 3 && n.textContent.trim())) {
        const cur = h('span.ptp-crumbs__cur');
        tail[0].before(cur);
        for (const n of tail) { if (n.nodeType === 1 && n.matches('.ptp-crumbs__cur')) cur.append(...n.childNodes); else cur.append(n); }
        cur.normalize();
      }
      t.classList.add('ptp-crumbs');
      const thin = t.parentElement;
      const isBottom = thin && t === thin.lastElementChild && $(':scope > .page__title', thin) !== t;
      if (isBottom) {
        const links = $$(':scope > a', t);
        const back = links[links.length - 1];
        t.classList.add('ptp-crumbs--bottom');
        if (back) t.prepend(h('a.ptp-lchip.ptp-crumbs__back', { href: back.href }, h('span.ptp-lchip__i', { innerHTML: NSVG('chevron-down') }), h('span.ptp-lchip__l', {}, 'Back To ' + back.textContent.trim())));
      } else if (!$(':scope > .ptp-crumbs__cur', t)) {
        // A trail that ends in a link ("Username / Ratings"): that last link is the page you are on, so it is the title
        const last = seps[seps.length - 1]?.nextElementSibling;
        if (last?.matches('a:not(.ptp-lchip)') && !last.nextElementSibling) { const cur = h('span.ptp-crumbs__cur'); last.before(cur); cur.append(last); }
      }
    }
  });

  // Side cards start level with the first poster or panel next to them, not with the pager above it
  function alignSidebar() {
    for (const thin of $$('.thin')) {
      const side = $(':scope > .sidebar', thin);
      const main = $(':scope > .main-column', thin);
      if (!side || !main || $('#torrent-table', main)) continue;
      side.style.marginTop = '';
      const first = [...main.children].find((c) => c.offsetHeight > 0 && !c.matches('.pagination, .linkbox, script, style, br'));
      if (!first) continue;
      const diff = first.getBoundingClientRect().top - side.getBoundingClientRect().top;
      if (diff > 2 && diff < 240) side.style.marginTop = diff + 'px';
    }
  }
  // Animated avatars and signature images: one still frame drawn on a canvas; hovering shows the real image again
  const FREEZE_SEL = [
    CONFIG.freezeAvatars && '.forum-post__avatar img:not(.forum-post__avatar__partyhat)',
    CONFIG.freezeSignatures && ':is(.signature, .forum-post__signature, .sig, .user_title) img',
  ].filter(Boolean).join(', ');
  if (FREEZE_SEL) {
    const moving = (img) => /\.(gif|webp|apng)(\?|#|$)/i.test(img.currentSrc || img.src || '');
    const freeze = (img) => {
      if (img.dataset.ptpFrozen) return;
      if (!moving(img)) { img.dataset.ptpFrozen = 'still'; return; }
      const draw = () => {
        if (img.dataset.ptpFrozen) return;
        const w = img.offsetWidth || img.naturalWidth, ht = img.offsetHeight || img.naturalHeight;
        if (!w || !ht || !img.naturalWidth) { img.dataset.ptpFrozen = 'skip'; return; }
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cv = document.createElement('canvas');
        cv.width = Math.round(w * dpr); cv.height = Math.round(ht * dpr);
        const cs = getComputedStyle(img);
        cv.className = 'ptp-freeze';
        cv.style.cssText = `display:${cs.display === 'block' ? 'block' : 'inline-block'};width:${w}px;max-width:100%;height:auto;aspect-ratio:${w}/${ht};margin:${cs.margin};border-radius:${cs.borderRadius};vertical-align:${cs.verticalAlign};`;
        try { cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); } catch (e) { img.dataset.ptpFrozen = 'skip'; return; }
        cv.title = img.title || img.alt || '';
        img.before(cv);
        img.dataset.ptpFrozen = '1';
      };
      if (img.complete && img.naturalWidth) draw();
      else {
        img.addEventListener('load', draw, { once: true });
        img.addEventListener('error', () => { img.dataset.ptpFrozen = 'skip'; }, { once: true });
        setTimeout(() => { if (!img.dataset.ptpFrozen) img.dataset.ptpFrozen = 'skip'; }, 8000);   // Never leave one hidden
      }
    };
    const scan = () => $$(FREEZE_SEL).forEach(freeze);
    scan();
    onPageChange(scan);
  }

  // Profile pages: a header card with avatar, name and class, the main numbers as tiles
  safe(function noirProfile() {
    if (!CONFIG.profileCard || location.pathname !== '/user.php' || !/[?&]id=\d+/.test(location.search)) return;
    const thin = $('#content > .thin'), side = thin && $(':scope > .sidebar', thin);
    if (!side || $('.ptp-pf', thin)) return;
    document.head.append(h('style', { id: 'ptp-noir-profile' }, `
      .ptp-pf { display: flex; align-items: center; gap: 20px; margin: 0 0 12px; padding: 20px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 8px;
        background: color-mix(in srgb, var(--accent, #c8a96a) 4%, transparent); }
      .ptp-pf__av { flex: none; width: 96px; height: 96px; border-radius: 8px; overflow: hidden; background: var(--raised, #181818); }
      .ptp-pf__av img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 0; }
      .ptp-pf__id { min-width: 0; flex: 1; display: grid; gap: 6px; }
      .ptp-pf__name { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; font-size: 26px; font-weight: 600; line-height: 1.15; color: var(--text, #ecebe6); }
      .ptp-pf__cls { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent); border-radius: 4px;
        color: var(--accent, #c8a96a); font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
      .ptp-pf__meta { display: flex; flex-wrap: wrap; gap: 4px 18px; color: var(--muted, #9b9a95); font-size: 12.5px; }
      .ptp-pf__meta b { font-weight: 500; color: var(--faint, #62615d); }
      .ptp-pf__id > .linkbox { margin: 4px 0 0; padding: 0; justify-content: flex-start; }
      .ptp-pf__film { flex: none; display: grid; gap: 6px; justify-items: start; }
      .ptp-pf__film img { display: block; width: 72px; height: auto; border-radius: 4px; }
      .ptp-pf__k { font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); }
      .ptp-pf__tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin: 0 0 var(--gap, 16px); }
      .ptp-pf__tile { display: grid; gap: 2px; padding: 12px 14px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 6px; background: rgba(255,255,255,.015); min-width: 0; }
      .ptp-pf__tile .ptp-pf__v { font-size: 19px; font-weight: 600; color: var(--text, #ecebe6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .ptp-pf__tile .ptp-pf__v a { color: inherit; }
      .ptp-pf__tile .ptp-pf__v :is(a.ptp-lchip, a.ptp-chip) { font-size: 11.5px; vertical-align: 3px; }
      li.ptp-pf__bar { display: grid; grid-template-columns: minmax(0, 1fr) 90px 44px; align-items: center; gap: 10px; padding: 5px 0; }
      li.ptp-pf__bar > i { display: block; height: 6px; border-radius: 3px; background: rgba(255,255,255,.08); position: relative; overflow: hidden; }
      li.ptp-pf__bar > i::after { content: ""; position: absolute; inset: 0; width: var(--w); background: var(--accent, #c8a96a); border-radius: 3px; }
      li.ptp-pf__bar > b { text-align: right; font-weight: 500; color: var(--muted, #9b9a95); }
      li.ptp-pf__row { display: flex; align-items: center; gap: 8px; min-height: 32px; padding: 3px 0; border-top: 1px solid var(--hairline, rgba(255,255,255,.075)); }
      li.ptp-pf__row:first-child, li[hidden] + li.ptp-pf__row { border-top: 0; }
      .sidebar li[hidden] { display: none !important; }
      li.ptp-pf__row .ptp-pf__l { flex: 1; min-width: 0; color: var(--muted, #9b9a95); }
      li.ptp-pf__row .ptp-pf__v { color: var(--text, #ecebe6); text-align: right; overflow-wrap: anywhere; }
      li.ptp-pf__row .ptp-pf__v :is(strong, b) { font-weight: inherit; }
      li.ptp-pf__row .ptp-pf__a { flex: none; }
      li.ptp-pf__row .ptp-pf__v:empty { display: none; }
      li.ptp-pf__row .ptp-pf__a { display: inline-flex; gap: 4px; }
      li.ptp-pf__row .ptp-pf__a a { margin: 0 !important; }
      @media (max-width: 720px) { .ptp-pf { flex-wrap: wrap; padding: 14px; } .ptp-pf__av { width: 64px; height: 64px; } .ptp-pf__name { font-size: 21px; } .ptp-pf__film { display: none; } }
    `));
    const panels = $$(':scope > .panel', side);
    const byName = (re) => panels.find((p) => re.test($('.panel__heading', p)?.textContent || ''));
    const P = { avatar: byName(/^\s*avatar/i), film: byName(/profile film/i), stats: byName(/^\s*stats/i), rank: byName(/percentile/i), personal: byName(/^\s*personal/i), community: byName(/^\s*community/i) };
    if (!P.stats) return;
    // "Label: value" rows → [label, nodes after the colon]
    const split = (li) => {
      // Find the first colon outside links: everything before it is the label, wherever PTP wrapped it
      const tw = document.createTreeWalker(li, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('a') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      const before = []; let hit = null;
      for (let n; (n = tw.nextNode());) { if (n.textContent.includes(':')) { hit = n; break; } before.push(n); }
      if (!hit) return null;
      const i = hit.textContent.indexOf(':');
      const label = before.map((n) => n.textContent).join('') + hit.textContent.slice(0, i);
      for (const n of before) n.textContent = '';
      hit.textContent = hit.textContent.slice(i + 1).replace(/^\s+/, '');
      // A wrapper that only held the label (often with a tooltip) gives its tooltip to the row
      for (const el of [...li.querySelectorAll('span, strong, b')]) if (!el.textContent.trim() && !el.querySelector('a, img, svg')) { if (el.title && !li.title) li.title = el.title; el.remove(); }
      return [title(label.replace(/\s+/g, ' ').trim()), [...li.childNodes]];
    };
    const title = (t) => t.replace(/(^|[\s(/-])(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
    const rows = (p) => (p ? $$('li', p) : []).map((li) => ({ li, kv: split(li) })).filter((r) => r.kv);
    // Read every panel once (reading splits each row's label from its value)
    const R = { stats: rows(P.stats), rank: rows(P.rank), personal: rows(P.personal), community: rows(P.community) };
    const stat = Object.fromEntries(R.stats.map((r) => [r.kv[0].toLowerCase(), r]));
    const personal = Object.fromEntries(R.personal.map((r) => [r.kv[0].toLowerCase(), r]));
    const val = (r) => h('span.ptp-pf__v', {}, r.kv[1]);

    // Header card
    const name = $(':scope > .page__title', thin);
    const avatarImg = P.avatar && $('img', P.avatar);
    const filmLink = P.film && $('a', P.film);
    const cls = personal['class'];
    const meta = h('div.ptp-pf__meta', {}, ['joined', 'last seen'].filter((k) => stat[k]).map((k) => h('span', {}, h('b', {}, stat[k].kv[0]), ' ', val(stat[k]))));
    const actions = $(':scope > .linkbox', thin);
    const hero = h('section.ptp-pf', {},
      h('div.ptp-pf__av', {}, avatarImg || ''),
      h('div.ptp-pf__id', {},
        h('div.ptp-pf__name', {}, name ? [...name.childNodes] : '', cls ? h('span.ptp-pf__cls', {}, cls.kv[1]) : ''),
        meta,
        actions && actions.textContent.trim() ? actions : ''),
      filmLink ? h('div.ptp-pf__film', {}, h('span.ptp-pf__k', {}, 'Profile Film'), filmLink) : '');
    // Stat tiles: everything left in Stats except the dates
    const tiles = h('div.ptp-pf__tiles', {}, Object.entries(stat).filter(([k]) => !['joined', 'last seen'].includes(k))
      .map(([, r]) => h('div.ptp-pf__tile', { title: r.li.title || '' }, h('span.ptp-pf__k', {}, r.kv[0]), val(r))));
    thin.insertBefore(tiles, side);
    thin.insertBefore(hero, tiles);
    if (name) name.hidden = true;
    for (const p of [P.avatar, P.film, P.stats]) if (p) p.hidden = true;
    if (cls) cls.li.hidden = true;

    // Rankings → bars
    if (P.rank) {
      const tw = document.createTreeWalker($('.panel__heading', P.rank), NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) n.textContent = n.textContent.replace(/\s*\(hover for values\)/i, '');
      for (const { li, kv } of R.rank) {
        const pct = parseFloat(kv[1].map((n) => n.textContent).join('')) || 0;
        li.classList.add('ptp-pf__bar');
        li.replaceChildren(h('span', {}, kv[0]), h('i', { style: `--w:${Math.max(0, Math.min(100, pct))}%` }), h('b', {}, kv[1]));
      }
    }
    // Community → label, count, View chips
    for (const { li, kv } of [...R.community, ...R.personal.filter((r) => r !== cls)]) {
      li.classList.add('ptp-pf__row');
      // Short links (View, Download…) become chips on the right; anything else (an email, a name) stays as the value
      const links = kv[1].filter((n) => n.nodeType === 1 && n.matches('a') && /^[\s[]*[A-Za-z ]{2,14}[\s\]]*$/.test(n.textContent));
      const rest = kv[1].filter((n) => !links.includes(n));
      // PTP wraps the links in [ ] and | — once the links move to their own column, those leftovers go
      for (const n of rest) if (n.nodeType === 3) n.textContent = n.textContent.replace(/[[\]|]/g, ' ').replace(/\s+/g, ' ');
      li.replaceChildren(h('span.ptp-pf__l', {}, kv[0]), h('span.ptp-pf__v', {}, rest), links.length ? h('span.ptp-pf__a', {}, links) : '');
    }
  });

  // Upload page: PTP's long "Do not upload" table becomes one card you can fold
  safe(function noirDnu() {
    if (location.pathname !== '/upload.php') return;
    const head = $('#dnu_header'), box = head?.parentElement;
    if (!box || box.closest('details.ptp-dnu')) return;
    const n = $$('table tr', box).filter((tr) => tr.querySelector('td')).length;
    const card = h('details.ptp-dnu', { open: !!CONFIG.dnuOpen },
      h('summary', {}, h('span.ptp-dnu__i', { innerHTML: NSVG('warning') }), h('b', {}, 'Do Not Upload'),
        h('span.ptp-dnu__n', {}, `${n} ${n === 1 ? 'Entry' : 'Entries'}`), h('span.ptp-dnu__sp'), h('span.ptp-dnu__c', { innerHTML: NSVG('chevron-down') })));
    box.before(card);
    head.style.setProperty('display', 'none', 'important');
    card.append(box);
    slideDetails(card);
    // Two-column list: name and comment on one line, entries flowing into two columns across the full width
    const table = $('table', box);
    if (table) {
      const list = h('div.ptp-dnu__list');
      for (const tr of $$('tr', table)) {
        if (!tr.querySelector('td') || tr.cells.length < 2) continue;
        const name = h('b.ptp-dnu__name', {}, [...tr.cells[0].childNodes]);
        const note = h('span.ptp-dnu__note', {}, [...tr.cells[1].childNodes]);
        // A bare address in the comment ("torrents.php?action=…") becomes a link
        const raw = note.textContent.trim();
        if (/^[\w./:-]+\.php\?\S+$/.test(raw)) { const link = note.querySelector('a'); note.replaceChildren(h('a', { href: link?.getAttribute('href') || raw }, 'Open The Full List ↗')); }
        list.append(h('div.ptp-dnu__row', {}, name, note));
      }
      table.style.setProperty('display', 'none', 'important');
      table.after(list);
      // PTP's line under the title moves into the header, shortened
      const intro = $(':scope > p', box);
      if (intro) { intro.style.setProperty('display', 'none', 'important'); $('summary .ptp-dnu__n', card)?.after(h('span.ptp-dnu__sub', { title: intro.textContent.trim() }, 'Not allowed unless the comment says otherwise.')); }
    }
    document.head.append(h('style', { id: 'ptp-noir-dnu' }, `
      details.ptp-dnu { max-width: var(--page-max, 2400px); margin: 16px auto; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 30%, transparent); border-radius: 8px;
        background: color-mix(in srgb, var(--accent, #c8a96a) 4%, rgba(0,0,0,.3)); }
      details.ptp-dnu > summary { display: flex; align-items: center; gap: 10px; padding: 12px 16px; cursor: pointer; list-style: none; user-select: none; }
      details.ptp-dnu > summary::-webkit-details-marker { display: none; }
      details.ptp-dnu > summary b { font-size: 14px; font-weight: 600; color: var(--text, #ecebe6); }
      .ptp-dnu__i, .ptp-dnu__c { display: inline-flex; color: var(--accent, #c8a96a); }
      .ptp-dnu__i svg, .ptp-dnu__c svg { width: 18px; height: 18px; }
      .ptp-dnu__c { color: var(--muted, #9b9a95); transition: transform .2s; }
      details.ptp-dnu[open]:not(.is-shutting) .ptp-dnu__c { transform: rotate(180deg); }
      .ptp-dnu__n { height: 22px; padding: 0 8px; display: inline-flex; align-items: center; border: 1px solid var(--border-strong, #333); border-radius: 4px; color: var(--muted, #9b9a95); font-size: 11.5px; }
      .ptp-dnu__sp { flex: 1; }
      details.ptp-dnu > div { padding: 0 16px 16px; width: auto !important; max-width: none !important; margin: 0 !important; }
      details.ptp-dnu > div > p { margin: 0 0 12px; color: var(--muted, #9b9a95); }
      .ptp-dnu__sub { color: var(--faint, #62615d); font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
      .ptp-dnu__list { columns: 2 520px; column-gap: 28px; }
      @media (max-width: 560px) { .ptp-dnu__row { grid-template-columns: minmax(0, 1fr); gap: 2px; } }
      .ptp-dnu__row { break-inside: avoid; display: grid; grid-template-columns: minmax(140px, 220px) minmax(0, 1fr); gap: 14px; padding: 8px 0; border-top: 1px solid var(--hairline, rgba(255,255,255,.075)); font-size: 13px; line-height: 1.5; }
      .ptp-dnu__name { font-weight: 600; color: var(--text, #ecebe6); }
      .ptp-dnu__note { color: var(--muted, #9b9a95); overflow-wrap: anywhere; }
      .ptp-dnu__note a { color: var(--accent, #c8a96a); }
      details.ptp-dnu table { width: 100%; }
    `));
  });

  // The upload and request forms share one look: cards, label-above fields, switches, chips
  function uploadStyle() {
    if ($('#ptp-noir-upload')) return;
    document.head.append(h('style', { id: 'ptp-noir-upload' }, `
      .ptp-upl-wrap { border: 0 !important; background: none !important; box-shadow: none !important; padding: 0 !important; margin-top: 0 !important; }
      .ptp-upl-wrap > .panel__body { padding: 0 !important; }
      .ptp-upl { --hl: var(--hairline, rgba(255,255,255,.075)); }
      .ptp-upl .hidden { display: none !important; }
      .ptp-upl .ptp-upl__old, .ptp-upl__intro .ptp-upl__old { display: none !important; }
      /* Top strip */
      .ptp-upl__intro { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; padding: 8px 14px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 8px; background: rgba(255,255,255,.015); color: var(--muted, #9b9a95); font-size: 13px; }
      .ptp-upl__introi { display: inline-flex; flex: none; color: var(--accent, #c8a96a); } .ptp-upl__introi svg { width: 16px; height: 16px; }
      .ptp-upl__about { min-width: 0; line-height: 1.45; }
      .ptp-upl__ann { display: flex; align-items: center; gap: 10px; margin-left: auto; flex: none; }
      .ptp-upl__ann em { font-style: normal; font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); white-space: nowrap; }
      html .ptp-upl__ann input[type="text"] { width: calc(var(--ptp-ann, 60) * 1ch + 22px) !important; max-width: 46vw;   /* The whole link shows */ height: 28px; margin: 0; padding: 0 10px; font: 12px ui-monospace, Menlo, Consolas, monospace; color: var(--muted, #9b9a95); }
      .ptp-upl__copy { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border: 1px solid var(--border-strong, #333); border-radius: 6px; background: var(--raised, #181818); color: var(--muted, #9b9a95); font-size: 12px; cursor: pointer; white-space: nowrap; }
      .ptp-upl__copy:hover { color: var(--text, #ecebe6); border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent); } .ptp-upl__copy:focus-visible { outline: 2px solid var(--accent, #c8a96a); outline-offset: 2px; }
      .ptp-upl__copy span { display: inline-flex; } .ptp-upl__copy svg { width: 13px; height: 13px; } .ptp-upl__copy b { font-weight: 500; }
      /* Columns and cards */
      .ptp-upl__grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.05fr); gap: 12px; align-items: stretch; }
      .ptp-upl__grid.is-two { grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); }
      .ptp-upl__card { display: flex; flex-direction: column; gap: 14px; min-width: 0; margin: 0; padding: 16px 18px 18px; border: 1px solid var(--hl); border-radius: 8px; background: var(--overlay, rgba(0,0,0,.34)); }
      .ptp-upl__h { display: flex; align-items: center; gap: 8px; margin: 0 0 2px; font-size: 11px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--muted, #9b9a95); }
      .ptp-upl__h span { display: inline-flex; color: var(--accent, #c8a96a); } .ptp-upl__h svg { width: 14px; height: 14px; }
      @media (max-width: 1500px) { .ptp-upl__grid:not(.is-two) { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .ptp-upl__grid:not(.is-two) > .ptp-upl__card--desc { grid-column: 1 / -1; } }
      @media (max-width: 900px) { .ptp-upl__grid, .ptp-upl__grid.is-two, .ptp-upl__grid:not(.is-two) { grid-template-columns: minmax(0, 1fr); } }
      /* Fields: label above control */
      html .ptp-upl .ptp-upl__f { display: flex; flex-direction: column; flex-wrap: nowrap; align-items: stretch; gap: 6px; margin: 0; min-width: 0; }
      html .ptp-upl .ptp-upl__f > .grid__item { width: auto; min-width: 0; margin: 0; padding: 0; }
      html .ptp-upl .ptp-upl__f .form__label { padding: 0; text-align: left; font-size: 12px; font-weight: 600; color: var(--muted, #9b9a95); }
      html .ptp-upl .ptp-upl__f :is(input[type="text"], select, textarea) { box-sizing: border-box; width: 100% !important; min-width: 0; margin: 0; }
      html .ptp-upl .ptp-upl__f :is(input[type="button"], input[type="submit"]) { margin: 0; text-transform: capitalize; }
      .ptp-upl__row { display: grid; gap: 12px; align-items: end; min-width: 0; }
      .ptp-upl__row--2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
      .ptp-upl__row--4 { grid-template-columns: repeat(4, minmax(0, 1fr)); align-items: start; }
      .ptp-upl__row--imdb { grid-template-columns: 170px minmax(0, 1fr) auto; }
      .ptp-upl__row--imdb:not(:has(.ptp-upl__f--type)) { grid-template-columns: minmax(0, 1fr) auto; }
      .ptp-upl__row--title { grid-template-columns: minmax(0, 1fr) 96px; }
      .ptp-upl__row--sw { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: stretch; gap: 8px 12px; }
      .ptp-upl__row--extras { grid-template-columns: auto minmax(0, 1fr); gap: 18px; align-items: start; }
      @media (max-width: 560px) { .ptp-upl__row--2, .ptp-upl__row--4, .ptp-upl__row--sw, .ptp-upl__row--imdb, .ptp-upl__row--extras { grid-template-columns: minmax(0, 1fr); } }
      html .ptp-upl .ptp-upl__f--imdb #imdb:not(input) { display: block !important; padding: 8px 0; font-size: 13px; line-height: 1.45; }
      /* Auto-Fill: the brass button, level with the fields beside it */
      html .ptp-upl .ptp-upl__f--auto .form__label { visibility: hidden; }
      html .ptp-upl #autofill { height: 34px; padding: 0 16px; border-color: var(--accent, #c8a96a) !important; background: var(--accent, #c8a96a) !important; color: #0a0a0a !important; font-weight: 600; opacity: 1; }
      html .ptp-upl #autofill:hover { background: var(--accent-hover, #dcc08a) !important; border-color: var(--accent-hover, #dcc08a) !important; }
      html .ptp-upl #autofill-button-container > .form__input { max-width: 240px; color: var(--faint, #62615d); font-size: 12px; line-height: 1.4; }
      /* Torrent file: a drop zone */
      html .ptp-upl .ptp-upl__f--file > .grid__item:first-child { display: none; }
      html .ptp-upl .ptp-upl__f--file > .grid__item:last-child { position: relative; display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 10px 14px; border: 1px dashed var(--border-strong, #333); border-radius: 8px; background: rgba(255,255,255,.012); font-size: 0; transition: border-color .15s, background-color .15s; }
      html .ptp-upl .ptp-upl__f--file:is(:hover, .is-over, :focus-within) > .grid__item:last-child { border-color: color-mix(in srgb, var(--accent, #c8a96a) 60%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 4%, transparent); }
      html .ptp-upl .ptp-upl__f--file.is-set > .grid__item:last-child { border-style: solid; border-color: color-mix(in srgb, var(--accent, #c8a96a) 40%, transparent); }
      html .ptp-upl #file { position: absolute; inset: 0; z-index: 1; width: 100% !important; height: 100% !important; margin: 0; padding: 0; opacity: 0; cursor: pointer; }
      .ptp-upl__dropi { display: inline-flex; flex: none; color: var(--accent, #c8a96a); } .ptp-upl__dropi svg { width: 20px; height: 20px; }
      .ptp-upl__dropt { display: flex; flex-direction: column; gap: 2px; min-width: 0; margin-right: auto; }
      .ptp-upl__dropt b { font-size: 13.5px; font-weight: 600; color: var(--text, #ecebe6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .ptp-upl__dropt small { font-size: 12px; color: var(--faint, #62615d); }
      html .ptp-upl .ptp-upl__f--file a { position: relative; z-index: 2; flex: none; font-size: 12px; }
      /* Piece size calculator, when opened */
      html .ptp-upl .ptp-upl__f--piece { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 12px; border: 1px solid var(--hl); border-radius: 8px; }
      html .ptp-upl .ptp-upl__f--piece > .grid__item { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } html .ptp-upl .ptp-upl__f--piece br { display: none; }
      html .ptp-upl .ptp-upl__f--piece :is(input[type="text"], select) { width: auto !important; } html .ptp-upl .ptp-upl__f--piece > #piecesizeresults { flex: 1 1 100%; font-size: 12.5px; color: var(--muted, #9b9a95); } #piecesizeresults:empty { display: none !important; }
      /* Artists: each one a row (name, importance, role, remove), the finder underneath */
      html .ptp-upl #artistlist, html .ptp-upl #artistlist tbody { display: flex; flex-direction: column; gap: 6px; width: 100%; margin: 0; padding: 0; border: 0; background: none; }
      html .ptp-upl #artistlist tr { display: grid; grid-template-columns: minmax(0, 1fr) 150px minmax(0, .8fr) auto; gap: 8px; align-items: center; border: 0; background: none !important; }
      html .ptp-upl #artistlist td { display: block; min-width: 0; padding: 0; border: 0; background: none; }
      html .ptp-upl #artistlist tr:has(> td > strong):not(:has(input, select)) { display: none; }
      html .ptp-upl #artistlist tr:not(#AddArtistRow) > td:first-child { display: flex; align-items: center; height: 34px; padding: 0 10px; border: 1px solid var(--hl); border-radius: 6px; background: var(--raised, #181818); overflow: hidden; }
      html .ptp-upl #artistlist tr:not(#AddArtistRow) > td:first-child a { font-weight: 600; color: var(--text, #ecebe6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      html .ptp-upl #artistlist tr:not(#AddArtistRow) > td:last-child a { display: inline-flex; align-items: center; height: 34px; padding: 0 10px; border: 1px solid var(--hl); border-radius: 6px; color: var(--muted, #9b9a95); font-size: 12px; white-space: nowrap; text-transform: capitalize; }
      html .ptp-upl #artistlist tr:not(#AddArtistRow) > td:last-child a:hover { color: var(--red, #c9776f); border-color: color-mix(in srgb, var(--red, #c9776f) 45%, transparent); }
      html .ptp-upl #artistlist tr#AddArtistRow { display: block; } html .ptp-upl #artistlist tr#AddArtistRow > td { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      html .ptp-upl #AddArtistName { flex: 1 1 220px; width: auto !important; }
      #FindArtistErrorMessageContainer { flex: 1 1 100%; color: var(--red, #c9776f); font-size: 12.5px; } #FindArtistErrorMessageContainer:empty { display: none; }
      /* Tags: the list of official tags beside the field */
      html .ptp-upl .ptp-upl__f--tags .form__input { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 12px; }
      /* Format: a custom value appears under its list when Other is picked */
      html .ptp-upl .ptp-upl__row--4 .form__input { display: flex; flex-direction: column; gap: 6px; }
      html .ptp-upl .ptp-upl__row--4 span[id^="other_"]:not(.hidden) { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--faint, #62615d); }
      /* Text areas fill what is left of their card */
      html .ptp-upl :is(.ptp-upl__f--synopsis, .ptp-upl__f--desc) { flex: 1 1 auto; }
      html .ptp-upl :is(.ptp-upl__f--synopsis, .ptp-upl__f--desc) > .grid__item:last-child, html .ptp-upl :is(.ptp-upl__f--synopsis, .ptp-upl__f--desc) .form__input { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
      html .ptp-upl :is(#album_desc, #release_desc) { flex: 1 1 auto; height: 0; resize: vertical; line-height: 1.55; }
      html .ptp-upl #album_desc { min-height: 120px; } html .ptp-upl #release_desc { min-height: 340px; font: 12px/1.6 ui-monospace, Menlo, Consolas, monospace; }
      html .ptp-upl .ptp-upl__f--desc > .grid__item:first-child { display: none; }
      html .ptp-upl #Bbcode_Toolbar { margin: 0 0 8px; }
      html .ptp-upl #release_desc_notice { margin: 8px 0 0; padding: 0; color: var(--faint, #62615d); font-size: 12px; line-height: 1.5; } html .ptp-upl #release_desc_notice strong { font-weight: 500; color: var(--muted, #9b9a95); } html .ptp-upl #release_desc_notice a { color: var(--accent, #c8a96a); }
      html .ptp-upl :is(#release_desc_preview, #album_desc_preview):not(.hidden) { flex: 1 1 auto; max-height: 70vh; overflow: auto; padding: 12px 14px; border: 1px solid var(--hl); border-radius: 6px; background: rgba(255,255,255,.012); }
      /* Switches */
      html .ptp-upl .ptp-upl__f--sw > .grid__item:first-child { display: none; }
      html .ptp-upl .ptp-upl__f--sw .form__input { position: relative; display: flex; align-items: center; gap: 10px; height: 100%; min-height: 52px; padding: 8px 12px; border: 1px solid var(--hl); border-radius: 8px; background: rgba(255,255,255,.012); transition: border-color .15s, background-color .15s; }
      html .ptp-upl .ptp-upl__f--sw .form__input:has(> input:checked) { border-color: color-mix(in srgb, var(--accent, #c8a96a) 40%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 5%, transparent); }
      html .ptp-upl .ptp-upl__f--sw .form__input > input[type="checkbox"] { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; margin: 0 !important; }
      .ptp-upl__sw { display: flex; align-items: center; gap: 10px; flex: 1 1 auto; min-width: 0; cursor: pointer; }
      .ptp-upl__swt { position: relative; flex: none; width: 30px; height: 18px; border-radius: 9px; background: #262626; box-shadow: inset 0 0 0 1px var(--border-strong, #333); transition: background-color .15s; }
      .ptp-upl__swt::after { content: ""; position: absolute; top: 3px; left: 3px; width: 12px; height: 12px; border-radius: 50%; background: var(--muted, #9b9a95); transition: transform .15s, background-color .15s; }
      input:checked + .ptp-upl__sw .ptp-upl__swt { background: var(--accent, #c8a96a); box-shadow: none; } input:checked + .ptp-upl__sw .ptp-upl__swt::after { transform: translateX(12px); background: #0a0a0a; transition-timing-function: cubic-bezier(.3, 1.4, .5, 1); }
      input:focus-visible + .ptp-upl__sw .ptp-upl__swt { outline: 2px solid var(--accent, #c8a96a); outline-offset: 2px; }
      .ptp-upl__swx { display: flex; flex-direction: column; min-width: 0; } .ptp-upl__swx b { font-size: 13px; font-weight: 600; color: var(--text, #ecebe6); } .ptp-upl__swx small { font-size: 11.5px; color: var(--faint, #62615d); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .ptp-upl__swl { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; flex: none; font-size: 11.5px; } html .ptp-upl .ptp-upl__swl a { color: var(--muted, #9b9a95); } html .ptp-upl .ptp-upl__swl a:hover { color: var(--accent, #c8a96a); }
      /* Edition details */
      .ptp-upl__edition { padding: 12px; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 28%, transparent); border-radius: 8px; background: color-mix(in srgb, var(--accent, #c8a96a) 3%, transparent); font-size: 12.5px; line-height: 2; color: var(--faint, #62615d); }
      .ptp-upl__edition > br:first-child, .ptp-upl__edition > br { display: none; }
      .ptp-upl__edition > strong { display: block; margin: 0 0 4px; font-size: 12px; line-height: 1.4; color: var(--muted, #9b9a95); }
      html .ptp-upl .ptp-upl__edition input[type="text"] { box-sizing: border-box; width: 100% !important; margin: 0 0 8px; color: var(--text, #ecebe6) !important; }
      html .ptp-upl .ptp-upl__edition #remaster_tags a, html .ptp-upl .ptp-upl__edition > a, html .ptp-upl .ptp-upl__edition > strong > a { display: inline-block; margin: 0 2px 4px 0; padding: 0 8px; border: 1px solid var(--hl); border-radius: 5px; background: var(--raised, #181818); color: var(--muted, #9b9a95); font-size: 12px; font-weight: 500; line-height: 22px; }
      html .ptp-upl .ptp-upl__edition a:hover { color: var(--text, #ecebe6); border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent); }
      .ptp-upl__edition #remaster_tags { font-size: 0; } .ptp-upl__edition #remaster_tags > div { margin: 0 0 4px; font-size: 0; }
      .ptp-upl__edition #remaster_tags > div::before { display: block; margin: 4px 0; font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; line-height: 1.4; color: var(--faint, #62615d); }
      .ptp-upl__edition #remaster_tags > div:nth-of-type(1)::before { content: "Collections"; } .ptp-upl__edition #remaster_tags > div:nth-of-type(2)::before { content: "Editions"; } .ptp-upl__edition #remaster_tags > div:nth-of-type(3)::before { content: "Features"; }
      .ptp-upl__edition #remaster_tags > div[id]::before { content: none; } .ptp-upl__edition #remaster_tags > div[id] { font-size: 12.5px; }
      /* Subtitles: flag chips. "No Subtitles" is a switch on the first line, with the number picked at its right */
      html .ptp-upl .ptp-upl__f--subs .form__input { display: grid; grid-template-columns: repeat(auto-fill, minmax(138px, 1fr)); gap: 6px; padding: 12px; border: 1px solid var(--hl); border-radius: 8px; background: rgba(255,255,255,.012); counter-reset: ptp-subs; }
      html .ptp-upl .ptp-upl__f--subs ul.languageselector { display: contents; }
      html .ptp-upl .ptp-upl__f--subs li { display: block; min-width: 0; margin: 0; padding: 0; list-style: none; }
      html .ptp-upl .ptp-upl__f--subs li > input[type="checkbox"] { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; margin: 0 !important; }
      html .ptp-upl .ptp-upl__f--subs li:not(.ptp-upl__none) > label { display: block; height: 28px; margin: 0; padding: 0 9px 0 8px; border: 1px solid var(--hl); border-radius: 6px; background: var(--raised, #181818); color: var(--muted, #9b9a95); font-size: 12.5px; line-height: 26px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; transition: border-color .15s, background-color .15s, color .15s; }
      html .ptp-upl .ptp-upl__f--subs li:not(.ptp-upl__none) > label:hover { color: var(--text, #ecebe6); border-color: var(--border-strong, #333); }
      html .ptp-upl .ptp-upl__f--subs li:not(.ptp-upl__none) > input:checked + label { border-color: color-mix(in srgb, var(--accent, #c8a96a) 55%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); color: var(--text, #ecebe6); }
      html .ptp-upl .ptp-upl__f--subs li:not(.ptp-upl__none) > input:checked + label { animation: ptp-chip-pop .3s cubic-bezier(.3, 1.4, .5, 1); }
      @keyframes ptp-chip-pop { from { transform: scale(.94); } }
      html .ptp-upl .ptp-upl__f--subs li > input:focus-visible + label { outline: 2px solid var(--accent, #c8a96a); outline-offset: 1px; }
      html .ptp-upl .ptp-upl__f--subs li:not(.ptp-upl__none):has(> input:checked) { counter-increment: ptp-subs; }
      html .ptp-upl .ptp-upl__f--subs .form__input::after { content: counter(ptp-subs) " Picked"; grid-row: 1; grid-column: -2 / -1; align-self: center; justify-self: end; font-size: 11px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--accent, #c8a96a); }
      html .ptp-upl .ptp-upl__f--subs li.ptp-upl__none { grid-row: 1; grid-column: 1 / -2; }
      html .ptp-upl .ptp-upl__none > label { position: relative; display: inline-flex; align-items: center; height: 26px; margin: 0; padding-left: 40px; font-size: 13px; font-weight: 600; color: var(--text, #ecebe6); cursor: pointer; }
      html .ptp-upl .ptp-upl__none > label img { display: none; }
      .ptp-upl__none > label::before { content: ""; position: absolute; left: 0; top: 4px; width: 30px; height: 18px; border-radius: 9px; background: #262626; box-shadow: inset 0 0 0 1px var(--border-strong, #333); transition: background-color .15s; }
      .ptp-upl__none > label::after { content: ""; position: absolute; left: 3px; top: 7px; width: 12px; height: 12px; border-radius: 50%; background: var(--muted, #9b9a95); transition: transform .15s, background-color .15s; }
      .ptp-upl__none > input:checked + label::before { background: var(--accent, #c8a96a); box-shadow: none; } .ptp-upl__none > input:checked + label::after { transform: translateX(12px); background: #0a0a0a; }
      html .ptp-upl .ptp-upl__f--subs .form__input:has(.ptp-upl__none > input:checked) li:not(.ptp-upl__none) { opacity: .4; }
      .ptp-flag { position: relative; display: inline-block; width: 20px; height: 12px; margin: -2px 7px 0 0; border-radius: 3px; overflow: hidden; vertical-align: middle; box-shadow: 0 0 0 1px rgba(255,255,255,.14); }
      html .ptp-flag > img { position: absolute; left: -3.334%; top: -5.556%; width: 106.667%; height: 111.112%; max-width: none; margin: 0; border: 0; }
      html .ptp-flag.is-plain > img { left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }
      html .ptp-upl .ptp-upl__note { display: block; margin: -8px 0 0; font-size: 12px; color: var(--faint, #62615d); } html .ptp-upl .ptp-upl__note > .grid__item { width: auto; margin: 0; padding: 0; } html .ptp-upl .ptp-upl__note strong { color: var(--muted, #9b9a95); font-weight: 600; }
      /* NFO, Trumpable */
      html .ptp-upl .ptp-upl__f--trump > .grid__item:last-child { display: flex; flex-wrap: wrap; gap: 6px; }
      html .ptp-upl .ptp-upl__f--trump .form__checkbox-label { position: relative; display: inline-flex; align-items: center; height: 34px; margin: 0; padding: 0 12px; border: 1px solid var(--hl); border-radius: 6px; background: var(--raised, #181818); color: var(--muted, #9b9a95); font-size: 12.5px; white-space: nowrap; cursor: pointer; }
      html .ptp-upl .ptp-upl__f--trump .form__checkbox-label > input { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; margin: 0 !important; }
      html .ptp-upl .ptp-upl__f--trump .form__checkbox-label:has(> input:checked) { border-color: color-mix(in srgb, var(--accent, #c8a96a) 55%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); color: var(--text, #ecebe6); }
      html .ptp-upl .ptp-upl__f--trump .form__checkbox-label:has(> input:focus-visible) { outline: 2px solid var(--accent, #c8a96a); outline-offset: 1px; }
      /* Bottom bar */
      html .ptp-upl .ptp-upl__footwrap { display: block; margin: 12px 0 0; padding: 0; border: 0; background: none; }
      .ptp-upl__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; padding: 10px 14px; border: 1px solid var(--hl); border-radius: 8px; background: rgba(13,13,13,.92); }
      .ptp-upl__rules { flex: 1 1 420px; min-width: 0; font-size: 12.5px; color: var(--muted, #9b9a95); }
      .ptp-upl__rules > summary { display: flex; align-items: center; gap: 10px; cursor: pointer; list-style: none; } .ptp-upl__rules > summary::-webkit-details-marker { display: none; }
      .ptp-upl__rules > summary > span:first-child { display: inline-flex; flex: none; color: var(--accent, #c8a96a); } .ptp-upl__rules > summary svg { width: 16px; height: 16px; }
      .ptp-upl__rules > summary b { flex: none; font-weight: 600; color: var(--text, #ecebe6); } .ptp-upl__rules > summary > span:nth-of-type(2) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .ptp-upl__rules > summary i { display: inline-flex; flex: none; color: var(--faint, #62615d); transition: transform .2s; } .ptp-upl__rules[open]:not(.is-shutting) > summary i { transform: rotate(180deg); } .ptp-upl__rules[open] > summary > span:nth-of-type(2) { visibility: hidden; }
      .ptp-upl__rules > summary:focus-visible { outline: 2px solid var(--accent, #c8a96a); outline-offset: 3px; border-radius: 4px; }
      .ptp-upl__rules > div { padding: 8px 0 2px 26px; line-height: 1.55; } .ptp-upl__rules > div p { margin: 0 0 6px; } html .ptp-upl .ptp-upl__rules a { color: var(--accent, #c8a96a); }
      .ptp-upl__must { margin-left: auto; color: var(--faint, #62615d); font-size: 12px; white-space: nowrap; }
      .ptp-upl__foot:has(#post:not([disabled])) .ptp-upl__must { display: none; }
      html .ptp-upl .ptp-upl__foot :is(#preview_button, #post) { flex: none; height: 34px; margin: 0; text-transform: capitalize; }
      html .ptp-upl .ptp-upl__foot #post { border-color: var(--accent, #c8a96a) !important; background: var(--accent, #c8a96a) !important; color: #0a0a0a !important; font-weight: 600; } html .ptp-upl .ptp-upl__foot #post[disabled] { opacity: .38; }
      html .ptp-upl .ptp-upl__foot .ptp-upl__must + #preview_button, html .ptp-upl .ptp-upl__foot .ptp-upl__rules + #preview_button { margin-left: 0; }
      @media (max-width: 900px) { .ptp-upl__intro { flex-wrap: wrap; } .ptp-upl__ann { margin-left: 0; flex: 1 1 100%; flex-wrap: wrap; min-width: 0; } html .ptp-upl__ann input[type="text"] { flex: 1 1 160px; min-width: 0; max-width: none; width: auto !important; } .ptp-upl__must { margin-left: 0; } }
      /* Request form */
      .ptp-upl-wrap { max-width: none !important; width: auto !important; }
      html .ptp-upl .ptp-upl__f--inline > .grid__item:last-child { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      html .ptp-upl .ptp-upl__f.ptp-upl__f--inline :is(input[type="text"], select) { width: auto !important; flex: 0 1 160px; }
      html .ptp-upl .ptp-upl__f--rtags > .grid__item:last-child { font-size: 12px; line-height: 1.5; color: var(--faint, #62615d); }
      html .ptp-upl .ptp-upl__f--rtags :is(input[type="text"], select) { margin-bottom: 6px; }
      html .ptp-upl .ptp-upl__f.ptp-upl__f--rtags select { width: 170px !important; margin-right: 8px; } html .ptp-upl .ptp-upl__f.ptp-upl__f--rtags input[type="text"] { width: calc(100% - 190px) !important; margin-right: 0; }
      html .ptp-upl .ptp-upl__tagrow { display: flex; gap: 8px; margin: 0 0 6px; }
      html .ptp-upl .ptp-upl__tagrow + br { display: none; }
      html .ptp-upl .ptp-upl__send .generic-form__footer { display: contents; }
      html .ptp-upl .ptp-upl__send .grid__item { flex: none; width: auto; max-width: none; margin: 0; padding: 0; }
      html .ptp-upl .ptp-upl__f.ptp-upl__f--rtags .ptp-upl__tagrow > select { flex: none; margin: 0; }
      html .ptp-upl .ptp-upl__f.ptp-upl__f--rtags .ptp-upl__tagrow > input[type="text"] { flex: 1 1 auto; width: auto !important; min-width: 0; margin: 0; }
      html .ptp-upl :is(.ptp-upl__f--rtags, #voting) div.form__input { display: block; flex: 1 1 100%; }
      html .ptp-upl .ptp-upl__f--rtags :is(input[type="text"], select) { vertical-align: middle; }
      html .ptp-upl #voting div.form__input { font-size: 12.5px; line-height: 1.6; color: var(--muted, #9b9a95); }
      html .ptp-upl #voting div.form__input :is(input[type="text"], select) { vertical-align: middle; margin: 0 8px 6px 0; }
      html .ptp-upl #voting div.form__input :is(strong, span[id^="new_"]) { color: var(--text, #ecebe6); }
      html .ptp-upl .ptp-upl__f--rdesc { flex: 1 1 auto; } html .ptp-upl .ptp-upl__f--rdesc textarea { min-height: 160px; resize: vertical; }
      html .ptp-upl .ptp-upl__f--check > .grid__item:last-child { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; font-size: 12.5px; color: var(--muted, #9b9a95); }
      .ptp-upl__notes { margin: 0 0 12px; padding: 8px 14px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 8px; background: rgba(255,255,255,.015); color: var(--muted, #9b9a95); font-size: 13px; line-height: 1.5; }
      .ptp-upl__notes > div { display: block; margin: 0; } .ptp-upl__notes .grid__item { display: inline; width: auto; margin: 0; padding: 0; } .ptp-upl__notes .form__label { display: inline; margin-right: 6px; font-weight: 600; color: var(--text, #ecebe6); }
      .ptp-upl__send { display: flex; justify-content: flex-end; align-items: center; gap: 12px; margin-top: 12px; padding: 10px 14px; border: 1px solid var(--hl); border-radius: 8px; background: rgba(13,13,13,.92); }
      html .ptp-upl .ptp-upl__send .grid { display: contents; } html .ptp-upl .ptp-upl__send :is(button, input[type="submit"]) { height: 34px; margin: 0; padding: 0 18px; white-space: nowrap; text-transform: capitalize; border-color: var(--accent, #c8a96a) !important; background: var(--accent, #c8a96a) !important; color: #0a0a0a !important; font-weight: 600; }
    `));
  }

  // Create A Request: the same treatment as the upload page, in two columns (the film, the request)
  safe(function noirRequestForm() {
    if (location.pathname !== '/requests.php' || CONFIG.uploadLayout === 'off') return;
    const form = $('form#request_form');
    if (!form || form.classList.contains('ptp-upl')) return;
    const original = [...form.children].filter((r) => r.tagName === 'DIV');
    if (original.length < 6) return;
    const rowOf = (sel) => { let r = $(sel, form); while (r && r.parentElement !== form) r = r.parentElement; return r || null; };
    const nice = (t) => t.replace(/:\s*$/, '').trim().replace(/(^|[\s(/-])(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
    const used = new Set();
    const anchor = document.createComment('ptp-upl');
    original[0].before(anchor);
    const undo = () => { (anchor.isConnected ? anchor : $('.ptp-upl__notes, .ptp-upl__grid', form) || form.lastChild).before(...original); anchor.remove(); $$('.ptp-upl__grid, .ptp-upl__notes, .ptp-upl__send', form).forEach((n) => n.remove()); form.classList.remove('ptp-upl'); };
    try {
      const field = (sel, key) => {
        const r = rowOf(sel);
        if (!r || used.has(r)) return null;
        used.add(r);
        r.classList.add('ptp-upl__f', 'ptp-upl__f--' + key);
        const lab = $('.form__label', r);
        if (lab && !lab.children.length) lab.textContent = nice(lab.textContent);
        return r;
      };
      const group = (cls, ...rows) => { const kids = rows.filter(Boolean); return kids.length ? h('div.ptp-upl__row.ptp-upl__row--' + cls, {}, kids) : null; };
      const card = (key, icon, title, kids) => h('section.ptp-upl__card.ptp-upl__card--' + key, {}, h('div.ptp-upl__h', {}, h('span', { innerHTML: NSVG(icon) }), title), kids.flat().filter(Boolean));
      const send = original.find((r) => $('button, input[type="submit"]', r) && !$('input[type="text"], select, textarea', r));
      if (send) used.add(send);
      // The lines of advice above the first field
      const firstField = rowOf('#categories') || rowOf('#imdb') || rowOf('#title');
      const notes = original.filter((r) => !used.has(r) && firstField && (r.compareDocumentPosition(firstField) & Node.DOCUMENT_POSITION_FOLLOWING) && !$('input, select, textarea', r));
      notes.forEach((r) => used.add(r));
      const type = field('#categories', 'type'), imdb = field('#imdb', 'imdb'), auto = field('#autofill, #autofill_row', 'auto');
      const title = field('#title', 'title'), year = field('#year', 'year');
      const artists = field('#artist_tr, #AddArtistName', 'artists');
      const cover = field('#image', 'cover');
      if (cover && $('#image', cover)) $('#image', cover).placeholder ||= 'Image Link';
      const tags = field('#tags, #genre_tags', 'rtags');
      // The tag list and the tag field share one row of their own, whatever the note under them does
      if (tags) { const sel = $('#genre_tags', tags), box = $('#tags', tags); if (sel && box && sel.parentElement === box.parentElement) { const line = h('span.ptp-upl__tagrow'); sel.before(line); line.append(sel, box); } }
      const quality = field('#high_quality', 'check'), source = field('[name="source_torrent"], #source_torrent', 'srct'), buy = field('[name="buy_link"], #buy_link', 'buy');
      const desc = field('#album_desc, [name="album_desc"]', 'rdesc');
      const bounty = field('#voting, #amount_box', 'inline');
      // Everything else (the format list and the choices it opens) stays in order at the top of the request card
      const rest = original.filter((r) => !used.has(r));
      for (const r of rest) { r.classList.add('ptp-upl__f', 'ptp-upl__f--check'); const lab = $('.form__label', r); if (lab && !lab.children.length) lab.textContent = nice(lab.textContent); }
      if (rest[0] && $('select', rest[0])) { rest[0].classList.remove('ptp-upl__f--check'); }
      const grid = h('div.ptp-upl__grid.is-two', {},
        card('film', 'film', 'The Film', [group('imdb', type, imdb, auto), group('title', title, year), artists, cover, tags]),
        card('release', 'megaphone', 'The Request', [rest, quality, group('2', source, buy), desc, bounty]));
      anchor.replaceWith(grid);
      if (notes.length) grid.before(h('div.ptp-upl__notes', {}, notes));
      if (send) grid.after(h('div.ptp-upl__send', {}, send));
      form.classList.add('ptp-upl');
    } catch (e) { undo(); throw e; }
    form.closest('.panel')?.classList.add('ptp-upl-wrap');
    uploadStyle();
  });

  // Upload page: PTP's one long column becomes three (the film, this release, the description)
  function fitUpload(form, kind) {
    const grid = $('.ptp-upl__grid', form);
    const film = grid && $(':scope > .ptp-upl__card--film', grid), rel = grid && $(':scope > .ptp-upl__card--release', grid), descCard = grid && $(':scope > .ptp-upl__card--desc', grid);
    if (!film || !rel || !descCard) return;   // The Add Format page keeps its two columns
    form.classList.add('ptp-upl--fit', 'ptp-upl--' + kind);
    // The synopsis is writing too: it goes above the description
    const syn = $('.ptp-upl__f--synopsis', film), desc = $('.ptp-upl__f--desc', descCard);
    if (syn && desc) { desc.before(syn); const t = $('.ptp-upl__h', descCard); if (t && t.lastChild.nodeType === 3) t.lastChild.textContent = 'Synopsis & Description'; }
    // The NFO and the upload token are rarely needed: they wait in the bottom bar, next to Preview
    const bar = $('.ptp-upl__foot', form), spot = bar && ($('.ptp-upl__must', bar) || $('#preview_button', bar));
    if (spot) for (const r of [$('.ptp-upl__f--nfo', rel), $('.ptp-upl__f--token', rel)]) if (r) { r.classList.add('ptp-upl__inbar'); spot.before(r); }
    const trump = $('.ptp-upl__f--trump', rel), subs = $('.ptp-upl__f--subs', rel), note = $('.ptp-upl__note', rel);
    if (kind === 'four' && subs) {
      // Subtitles get a column of their own, with Trumpable, which is about subtitles too
      rel.after(h('section.ptp-upl__card.ptp-upl__card--subs', {}, h('div.ptp-upl__h', {}, h('span', { innerHTML: NSVG('captions') }), 'Subtitles'), subs, trump, note));
    }
    const extras = $('.ptp-upl__row--extras', rel);
    if (extras && !extras.children.length) extras.remove();
    if (kind === 'three' && subs) pickLanguages(subs);

    const dnu = $('details.ptp-dnu');

    const footWrap = $('.ptp-upl__footwrap', form), wrapper = $('#wrapper');
    const size = () => {
      form.classList.remove('is-roomy'); grid.style.removeProperty('height');
      if (!matchMedia('(min-width: 1501px)').matches) { form.classList.remove('is-fit'); return; }
      form.classList.add('is-fit');   // Measured with the slimmer bars it will have
      const z = parseFloat(getComputedStyle(wrapper || document.body).zoom) || 1;
      // Sized as if the Do Not Upload list were folded, and left alone when it opens or folds
      const sum = dnu && $(':scope > summary', dnu), list = dnu?.open && sum ? dnu.getBoundingClientRect().height - sum.getBoundingClientRect().height - 2 : 0;
      const top = grid.getBoundingClientRect().top + scrollY - Math.max(0, list), foot = footWrap ? footWrap.getBoundingClientRect().height : 0;
      const room = Math.floor((innerHeight - top - foot) / z - 24);
      if (room < 440) { form.classList.remove('is-fit'); return; }   // Too short to hold it: the page scrolls
      form.classList.toggle('is-roomy', room >= 640);
      grid.style.height = room + 'px';
    };
    size();
    afterBuild.push(size);   // Again once the font is in
    onResize(size);
    fitUploadStyle();
  }

  // Three Columns: the languages picked so far show as chips; the full list opens in a panel over the page
  function pickLanguages(subs) {
    const box = $('.form__input', subs);
    if (!box) return;
    const chips = h('div.ptp-upl__picked');
    const pick = h('button.ptp-upl__pick', { type: 'button' }, h('span', { innerHTML: NSVG('plus') }), 'Choose Languages');
    const done = h('button.ptp-upl__pickdone', { type: 'button' }, 'Done');
    const panel = h('div.ptp-upl__panel', { role: 'dialog', 'aria-label': 'Subtitles' }, h('div.ptp-upl__pickh', {}, h('b', {}, 'Subtitles'), done));
    const shade = h('div.ptp-upl__shade');
    box.before(chips, shade, panel); panel.append(box);
    let seen = null;
    const refresh = () => {
      // Only when something changed: rebuilding the row under the pointer would swallow a click on it
      const now = $$('input:checked', box).map((i) => i.id).join();
      if (now === seen) return;
      seen = now;
      chips.replaceChildren();
      if ($('.ptp-upl__none > input', box)?.checked) chips.append(h('span.ptp-upl__chip.is-none', {}, 'No Subtitles'));
      for (const li of $$('li:not(.ptp-upl__none)', box)) {
        const input = $(':scope > input', li);
        if (!input?.checked) continue;
        const x = h('button.ptp-upl__chipx', { type: 'button', title: 'Remove', 'aria-label': 'Remove ' + li.textContent.trim() }, '×');
        x.addEventListener('click', () => { input.click(); refresh(); });
        chips.append(h('span.ptp-upl__chip', {}, $('.ptp-flag', li)?.cloneNode(true), h('span', {}, li.textContent.trim()), x));
      }
      if (!chips.children.length) chips.append(h('span.ptp-upl__chipnone', {}, 'None Picked Yet'));
      chips.append(pick);
    };
    const open = (on) => {
      subs.classList.toggle('is-open', on);
      if (on) (box.querySelector('input:checked') || box.querySelector('input'))?.focus({ preventScroll: true });
      else { refresh(); pick.focus({ preventScroll: true }); }
    };
    pick.addEventListener('click', () => open(true));
    done.addEventListener('click', () => open(false));
    shade.addEventListener('click', () => open(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && subs.classList.contains('is-open')) { e.preventDefault(); open(false); } });
    box.addEventListener('change', () => setTimeout(refresh));   // PTP's own script may untick others; read the boxes after it
    // A script can tick a box without a click (the browser restoring the form, PTP filling it in)
    subs.closest('form')?.addEventListener('pointerover', () => { if (!subs.classList.contains('is-open')) refresh(); }, { passive: true });
    afterBuild.push(refresh);
    refresh();
  }

  function fitUploadStyle() {
    if ($('#ptp-noir-upload-fit')) return;
    document.head.append(h('style', { id: 'ptp-noir-upload-fit' }, `
      /* Fitting the window: the bars above and below the form are a little slimmer */
      html:has(form.ptp-upl--fit.is-fit) details.ptp-dnu { margin-bottom: 10px; }
      html:has(form.ptp-upl--fit.is-fit) details.ptp-dnu > summary { padding-top: 8px; padding-bottom: 8px; }
      html:has(form.ptp-upl--fit.is-fit) .ptp-upl__intro { margin-bottom: 10px; padding-top: 5px; padding-bottom: 5px; }
      html form.ptp-upl--fit.is-fit .ptp-upl__footwrap { margin-top: 10px; }
      html form.ptp-upl--fit.is-fit .ptp-upl__foot { padding-top: 7px; padding-bottom: 7px; }

      /* Artists: the search box and both buttons on one line, Remove as a small cross */
      html form.ptp-upl--fit #artistlist tr:not(#AddArtistRow) { grid-template-columns: minmax(0, 1fr) 118px minmax(0, .7fr) auto; }
      html form.ptp-upl--fit #artistlist tr:not(#AddArtistRow) > td:last-child a { width: 34px; padding: 0; justify-content: center; font-size: 0; }
      html form.ptp-upl--fit #artistlist tr:not(#AddArtistRow) > td:last-child a::before { content: "×"; font-size: 17px; line-height: 1; }
      html form.ptp-upl--fit #artistlist tr#AddArtistRow > td { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; }
      html form.ptp-upl--fit #artistlist tr#AddArtistRow > td > :not(input) { grid-column: 1 / -1; }
      html form.ptp-upl--fit #artistlist tr#AddArtistRow input[type="text"] { min-width: 0; width: 100% !important; }
      html form.ptp-upl--fit #artistlist tr#AddArtistRow input[type="button"] { padding-left: 12px !important; padding-right: 12px !important; font-size: 12.5px !important; letter-spacing: .02em !important; }

      /* The NFO button and the upload token in the bottom bar */
      html form.ptp-upl--fit .ptp-upl__foot .ptp-upl__inbar { display: flex; flex-direction: row; align-items: center; gap: 8px; margin: 0; }
      html form.ptp-upl--fit .ptp-upl__foot .ptp-upl__inbar:first-of-type, html form.ptp-upl--fit .ptp-upl__foot .ptp-upl__inbar.ptp-upl__f--nfo { margin-left: auto; }
      html form.ptp-upl--fit .ptp-upl__foot .ptp-upl__inbar.ptp-upl__f--nfo + .ptp-upl__inbar { margin-left: 4px; }
      html form.ptp-upl--fit .ptp-upl__foot .ptp-upl__inbar > .grid__item { display: flex; align-items: center; gap: 8px; width: auto; padding: 0; }
      html form.ptp-upl--fit .ptp-upl__foot .ptp-upl__f--nfo > .grid__item:first-child { display: none; }
      html form.ptp-upl--fit .ptp-upl__foot .ptp-upl__f--token .form__label { margin: 0; font-size: 12px; font-weight: 400; color: var(--faint, #62615d); white-space: nowrap; }
      html form.ptp-upl--fit .ptp-upl__foot .ptp-upl__f--token input { width: 210px !important; }
      html form.ptp-upl--fit .ptp-upl__foot :is(.ptp-upl__f--nfo input, .ptp-upl__f--token input) { height: 34px; }
      html form.ptp-upl--fit .ptp-upl__foot:has(.ptp-upl__inbar) .ptp-upl__must { margin-left: 4px; }

      /* Four columns */
      form.ptp-upl--four .ptp-upl__grid { grid-template-columns: minmax(0, 1.1fr) minmax(0, .82fr) minmax(0, 1.2fr) minmax(0, 1.1fr); }
      form.ptp-upl--four .ptp-upl__card--release .ptp-upl__row--4 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 12px; }
      form.ptp-upl--four .ptp-upl__card--release .ptp-upl__row--sw { grid-template-columns: minmax(0, 1fr); gap: 8px; }
      html form.ptp-upl--four .ptp-upl__card--subs .ptp-upl__f--subs > .grid__item:first-child { display: none; }
      html form.ptp-upl--four .ptp-upl__card--subs .ptp-upl__f--subs .form__input { grid-template-columns: repeat(auto-fill, minmax(116px, 1fr)); gap: 4px; padding: 0; border: 0; background: none; }
      html form.ptp-upl--four .ptp-upl__card--subs .ptp-upl__f--subs li:not(.ptp-upl__none) > label { height: 26px; }
      html form.ptp-upl--four .ptp-upl__card--subs .ptp-upl__f--trump { margin-top: auto; }
      html form.ptp-upl--four .ptp-upl__card--subs .ptp-upl__f--trump > .grid__item:last-child { display: flex; flex-wrap: wrap; gap: 8px; }
      html form.ptp-upl--four .ptp-upl__card--subs .ptp-upl__note { font-size: 12px; }
      html form.ptp-upl--four .ptp-upl__card--subs > .ptp-upl__note:first-of-type:not(:only-of-type) { margin-top: auto; }
      @media (max-width: 1500px) { form.ptp-upl--four .ptp-upl__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } form.ptp-upl--four .ptp-upl__grid > .ptp-upl__card--desc { grid-column: auto; } }
      @media (max-width: 900px) { form.ptp-upl--four .ptp-upl__grid { grid-template-columns: minmax(0, 1fr); } }

      /* Three columns: the picked languages, and the panel with all of them */
      .ptp-upl__picked { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 36px; padding: 5px; border: 1px solid var(--hl); border-radius: 8px; background: rgba(255,255,255,.012); }
      .ptp-upl__chip { display: inline-flex; align-items: center; gap: 7px; height: 26px; padding: 0 2px 0 7px; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 55%, transparent); border-radius: 6px; background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); color: var(--text, #ecebe6); font-size: 12.5px; }
      .ptp-upl__chip.is-none { padding-right: 9px; }
      .ptp-upl__chip .ptp-flag { flex: 0 0 auto; }
      html .ptp-upl__chipx { all: unset; display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 4px; color: var(--faint, #62615d); font-size: 15px; line-height: 1; cursor: pointer; }
      html .ptp-upl__chipx:hover { color: var(--text, #ecebe6); background: rgba(255,255,255,.06); }
      .ptp-upl__chipnone { padding: 0 6px; font-size: 12.5px; color: var(--faint, #62615d); }
      html .ptp-upl__pick { all: unset; display: inline-flex; align-items: center; gap: 6px; height: 26px; margin-left: auto; padding: 0 10px; border: 1px dashed #3a3a3a; border-radius: 6px; color: var(--muted, #9b9a95); font-size: 12.5px; cursor: pointer; }
      html .ptp-upl__pick:hover { color: var(--text, #ecebe6); border-color: #555; }
      html .ptp-upl__pick:focus-visible, html .ptp-upl__chipx:focus-visible { outline: 2px solid var(--accent, #c8a96a); outline-offset: 1px; }
      .ptp-upl__pick svg { width: 14px; height: 14px; }
      .ptp-upl__shade, .ptp-upl__panel { display: none; }
      .ptp-upl__f--subs.is-open > .grid__item > .ptp-upl__shade { display: block; position: fixed; inset: 0; z-index: 1000; background: rgba(0,0,0,.55); }
      .ptp-upl__f--subs.is-open > .grid__item > .ptp-upl__panel { display: flex; flex-direction: column; gap: 12px; position: fixed; z-index: 1001; left: 50%; top: 50%; width: min(780px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow: auto; transform: translate(-50%, -50%); padding: 16px; border: 1px solid #2c2c2c; border-radius: 12px; background: #141414; box-shadow: 0 24px 60px rgba(0,0,0,.7); }
      .ptp-upl__pickh { display: flex; align-items: center; justify-content: space-between; font-size: 11px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--muted, #9b9a95); }
      html .ptp-upl .ptp-upl__panel .form__input { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); padding: 0; border: 0; background: none; }

      /* Sized to the window */
      html form.ptp-upl--fit.is-fit .ptp-upl__grid { align-items: stretch; }
      html form.ptp-upl--fit.is-fit .ptp-upl__card { overflow: auto; gap: 9px; padding: 14px 16px 12px; }
      html form.ptp-upl--three.is-fit .ptp-upl__card--release { overflow: visible; }
      html form.ptp-upl--fit.is-fit .ptp-upl__h { margin: 0; }
      html form.ptp-upl--fit.is-fit .ptp-upl__f { gap: 4px; }
      html form.ptp-upl--fit.is-fit .ptp-upl__f--synopsis { flex: 0 0 auto; }
      html form.ptp-upl--fit.is-fit .ptp-upl__f--synopsis textarea { height: 92px !important; min-height: 92px !important; }
      html form.ptp-upl--fit.is-fit.is-roomy .ptp-upl__f--synopsis textarea { height: 132px !important; min-height: 132px !important; }
      html form.ptp-upl--fit.is-fit .ptp-upl__card--desc { overflow: hidden; }
      html form.ptp-upl--fit.is-fit .ptp-upl__card--desc :is(.ptp-upl__f--desc, .ptp-upl__f--desc > .grid__item, .ptp-upl__f--desc .form__input) { min-height: 0 !important; }
      html form.ptp-upl--fit.is-fit .ptp-upl__f--desc .form__input { display: flex !important; flex-direction: column; flex: 1 1 0 !important; }
      html form.ptp-upl--fit.is-fit .ptp-upl__f--desc textarea#release_desc { flex: 1 1 0 !important; min-height: 120px !important; height: auto !important; }
      /* Tighter when the window is short */
      html form.ptp-upl--fit.is-fit:not(.is-roomy) .ptp-upl__f--file > .grid__item:last-child { min-height: 44px !important; padding-top: 4px !important; padding-bottom: 4px !important; }
      html form.ptp-upl--fit.is-fit:not(.is-roomy) .ptp-upl__f--file .ptp-upl__dropt { flex-direction: row; align-items: baseline; gap: 8px; min-width: 0; }
      html form.ptp-upl--fit.is-fit:not(.is-roomy) .ptp-upl__f--file .ptp-upl__dropt > b { flex: 0 0 auto; }
      html form.ptp-upl--fit.is-fit:not(.is-roomy) .ptp-upl__f--file .ptp-upl__dropt > small { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      html form.ptp-upl--fit.is-fit:not(.is-roomy) .ptp-upl__f--sw .form__input { min-height: 0; padding-top: 6px; padding-bottom: 6px; }
      html form.ptp-upl--four.is-fit:not(.is-roomy) .ptp-upl__card--subs .ptp-upl__f--subs li:not(.ptp-upl__none) > label { height: 24px; }
      html form.ptp-upl--four.is-fit:not(.is-roomy) .ptp-upl__card--subs .ptp-upl__f--subs .form__input { gap: 3px; }
      html form.ptp-upl--four.is-fit:not(.is-roomy) .ptp-upl__card--subs .ptp-upl__f--trump label.form__checkbox-label { min-height: 0 !important; height: 30px !important; padding-top: 0 !important; padding-bottom: 0 !important; display: inline-flex !important; align-items: center; }
      html form.ptp-upl--four.is-fit:not(.is-roomy) .ptp-upl__card--subs { gap: 8px; }
      /* Roomier when it isn't: languages get wide enough for their whole names */
      html form.ptp-upl--four.is-fit.is-roomy .ptp-upl__card--subs .ptp-upl__f--subs .form__input { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 5px; }
      html form.ptp-upl--four.is-fit.is-roomy .ptp-upl__card--subs .ptp-upl__f--subs li:not(.ptp-upl__none) > label { height: 28px; }
    `));
  }

  safe(function noirUpload() {
    if (location.pathname !== '/upload.php' || CONFIG.uploadLayout === 'off') return;
    const form = $('form#upload_table');
    if (!form || form.classList.contains('ptp-upl')) return;
    const rowOf = (sel) => { let r = $(sel, form); while (r && r.parentElement !== form) r = r.parentElement; return r || null; };
    const nice = (s) => s.replace(/:\s*$/, '').trim().replace(/(^|[\s(/-])(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
    const original = $$(':scope > .grid', form);
    if (!original.length) return;
    const used = new Set();
    const anchor = document.createComment('ptp-upl');
    original[0].before(anchor);
    // This is the form a torrent is uploaded through: if anything below goes wrong, every row goes back where PTP put it
    const editionBox = $('#remaster_true', form), editionHome = editionBox?.parentElement;
    const undo = () => {
      anchor.before(...original); anchor.remove();
      if (editionBox && editionHome) editionHome.append(editionBox);
      $$('.ptp-upl__sw, .ptp-upl__dropi, .ptp-upl__dropt', form).forEach((n) => n.remove());
      $$('.ptp-upl__old', form).forEach((n) => n.replaceWith(...n.childNodes));
      $('.ptp-upl__grid', form)?.remove(); form.classList.remove('ptp-upl');
    };
    try {
    // A row becomes a field: its label above its control
    const field = (sel, key) => {
      const r = rowOf(sel);
      if (!r || used.has(r)) return null;
      used.add(r);
      r.classList.add('ptp-upl__f', 'ptp-upl__f--' + key);
      const lab = $('.form__label', r);
      if (lab && !lab.children.length) lab.textContent = nice(lab.textContent);
      return r;
    };
    // PTP's sentence after a field is folded into the field's tooltip: the label already says what it is
    const foldHint = (r, target, placeholder) => {
      const cell = r && r.lastElementChild;
      if (!cell || !target) return;
      const loose = [...cell.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      if (!loose.length) return;
      const text = loose.map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
      const keep = h('span.ptp-upl__old'); loose[0].before(keep); keep.append(...loose);
      if (!target.title) target.title = text;
      if (placeholder && 'placeholder' in target && !target.placeholder) target.placeholder = placeholder;
    };
    const group = (cls, ...rows) => { const kids = rows.filter(Boolean); return kids.length ? h('div.ptp-upl__row.ptp-upl__row--' + cls, {}, kids) : null; };
    const card = (key, icon, title, ...kids) => h('section.ptp-upl__card.ptp-upl__card--' + key, {}, h('div.ptp-upl__h', {}, h('span', { innerHTML: NSVG(icon) }), title), kids.flat().filter(Boolean));

    /* ---- The film ---- */
    const file = field('#file', 'file');
    if (file) {
      const input = $('#file', file), cell = input.parentElement;
      const name = h('b', {}, 'Choose A Torrent File'), sub = h('small', {}, 'Or Drop It Here');
      cell.prepend(h('span.ptp-upl__dropi', { innerHTML: NSVG('tray-up') }), h('span.ptp-upl__dropt', {}, name, sub));
      const show = () => { const f = input.files && input.files[0]; file.classList.toggle('is-set', !!f); name.textContent = f ? f.name : 'Choose A Torrent File'; sub.textContent = f ? 'Click Or Drop To Change It' : 'Or Drop It Here'; };
      input.addEventListener('change', show);
      for (const ev of ['dragenter', 'dragover']) input.addEventListener(ev, () => file.classList.add('is-over'));
      for (const ev of ['dragleave', 'drop']) input.addEventListener(ev, () => file.classList.remove('is-over'));
      show();
    }
    const piece = field('#PieceSizeCalculator, #TorrentSize', 'piece');
    const type = field('#categories', 'type'), imdb = field('#imdb', 'imdb'), auto = field('#autofill, #autofill_row', 'auto');
    if (auto) foldHint(auto, $('#autofill', auto));
    const title = field('#title', 'title'), year = field('#year', 'year');
    if (year) foldHint(year, $('#year', year));
    const artists = field('#artist_tr, #artistlist', 'artists');
    if (artists) {
      // PTP adds a row per artist as you find them: each role field gets its hint
      const roles = () => { for (const i of $$('input[name="roles[]"]', artists)) i.placeholder ||= 'Role (Optional)'; };
      const list = $('#artistlist', artists);
      if (list) { new MutationObserver(roles).observe(list, { childList: true, subtree: true }); roles(); }
    }
    const cover = field('#image', 'cover'), trailer = field('input[name="trailer"]', 'trailer');
    if (cover) $('#image', cover).placeholder ||= 'Image Link';
    if (trailer) $('input[name="trailer"]', trailer).placeholder ||= 'Video Link';
    const tags = field('#tags', 'tags');
    if (tags) { const first = $('#genre_tags option', tags); if (first && /^-+$/.test(first.textContent.trim())) first.textContent = 'Add A Tag'; }
    const synopsis = field('#album_desc_row, #album_desc', 'synopsis');

    /* ---- This release ---- */
    const source = field('#source', 'source'), codec = field('#codec', 'codec'), container = field('#container', 'container'), resolution = field('#resolution', 'resolution');
    // A yes/no box becomes a switch with a short line under its name
    const sw = (id, name, hint) => {
      const r = field('#' + id, 'sw'), box = r && $('#' + id, r);
      if (!r) return null;
      const cell = box.parentElement;
      const rest = [...cell.childNodes].filter((n) => n !== box && !(n.nodeType === 1 && n.id === 'remaster_true'));
      const old = h('span.ptp-upl__old'); box.after(old); old.append(...rest);
      const links = $$('a', old);
      const lab = h('label.ptp-upl__sw', { htmlFor: id, title: old.textContent.replace(/\s+/g, ' ').trim() }, h('span.ptp-upl__swt'), h('span.ptp-upl__swx', {}, h('b', {}, name), h('small', {}, hint)));
      box.after(lab);
      if (links.length) lab.after(h('span.ptp-upl__swl', {}, links.map((a) => { const t = a.textContent.trim(); if (!a.title) a.title = t; if (/^here$/i.test(t)) a.textContent = 'Guide'; else if (/corrupt-net/i.test(t)) a.textContent = 'PreDB'; return a; })));
      return r;
    };
    const special = sw('special', 'Not The Main Movie', 'Only Extras, Rifftrax Or A Workprint');
    const remaster = sw('remaster', 'Edition Information', 'Collection, Special Edition, Features');
    const rip = sw('internalrip', 'Personal Rip', 'You Made This Rip');
    const scene = sw('scene', 'Scene Release', 'Not Your Own Rip');
    const edition = editionBox;   // Opens under the switches, across the card
    if (edition) edition.classList.add('ptp-upl__edition');

    const subs = field('ul.languageselector', 'subs');
    let note = null;
    if (subs) {
      for (const li of $$('ul.languageselector > li', subs)) {
        const img = $('label img', li);
        if (/^no subtitles$/i.test(li.textContent.trim())) { li.classList.add('ptp-upl__none'); continue; }
        if (!img) continue;
        const frame = h('span.ptp-flag'); img.before(frame); frame.append(img);
        // PTP draws a black frame into its 32x20 flags
        const check = () => { if (img.naturalWidth && (img.naturalWidth !== 32 || img.naturalHeight !== 20)) frame.classList.add('is-plain'); };
        if (img.complete) check(); else img.addEventListener('load', check, { once: true });
      }
      note = original.find((r) => !used.has(r) && /forced subtitles/i.test(r.textContent) && !$('input, select, textarea', r));
      if (note) { used.add(note); note.classList.add('ptp-upl__note'); }
    }
    const nfo = field('#edit_nfo_button', 'nfo'), trump = field('input[name="trumpable[]"]', 'trump'), token = field('#uploadtoken', 'token');
    if (token) foldHint(token, $('#uploadtoken', token), 'Only If Staff Gave You One');

    /* ---- The description ---- */
    const desc = field('#release_desc_row, #release_desc', 'desc');

    // Anything this script doesn't know (a field PTP adds later, or the Add Format page's own rows) keeps its place in the release card
    const firstRelease = source || codec || subs || desc;
    const before = [], after = [];
    for (const r of original) {
      if (used.has(r)) continue;
      r.classList.add('ptp-upl__f', 'ptp-upl__f--other');
      const lab = $('.form__label', r); if (lab && !lab.children.length) lab.textContent = nice(lab.textContent);
      (firstRelease && (r.compareDocumentPosition(firstRelease) & Node.DOCUMENT_POSITION_FOLLOWING) ? before : after).push(r);
    }

    const filmRows = [file, piece, group('imdb', type, imdb, auto), group('title', title, year), artists, group('2', cover, trailer), tags, synopsis].filter(Boolean);
    const releaseRows = [before, group('4', source, codec, container, resolution), group('sw', special, remaster, rip, scene), edition, subs, note, group('extras', nfo, trump), token, after].flat().filter(Boolean);
    // The Add Format page has no film fields: its file goes on top of the release card and the page uses two columns
    const hasFilm = !!(title || artists || synopsis);
    const grid = h('div.ptp-upl__grid' + (hasFilm ? '' : '.is-two'), {},
      hasFilm ? card('film', 'film', 'The Film', filmRows) : null,
      card('release', 'disc', 'This Release', hasFilm ? releaseRows : [...filmRows, ...releaseRows]),
      desc ? card('desc', 'document-lines', 'Description', desc) : null);
    anchor.replaceWith(grid);
    form.classList.add('ptp-upl');
    } catch (e) { undo(); throw e; }
    form.closest('.panel')?.classList.add('ptp-upl-wrap');

    /* ---- Bottom bar: the reminder folded into one line, Preview and Upload on the right ---- */
    const foot = $(':scope > .generic-form__footer', form), preview = $('#preview_button', form), post = $('#post', form);
    if (foot && (preview || post)) {
      const paras = $$('p', foot);
      const must = paras.find((p) => /must preview/i.test(p.textContent));
      const rules = paras.filter((p) => p !== must);
      const bar = h('div.ptp-upl__foot', {},
        rules.length ? h('details.ptp-upl__rules', {}, h('summary', {}, h('span', { innerHTML: NSVG('shield') }), h('b', {}, 'Before You Upload'),
          h('span', {}, 'Check It Against The Rules. You Get A 4-Hour Grace Period To Fill Requests With It.'), h('i', { innerHTML: NSVG('chevron-down') })), h('div', {}, rules)) : null,
        must ? h('span.ptp-upl__must', { title: must.textContent.trim() }, 'Preview First To Unlock Upload') : null,
        preview, post);
      foot.replaceChildren(bar);
      slideDetails($('.ptp-upl__rules', bar));
      foot.classList.add('ptp-upl__footwrap');
    }

    /* ---- Top strip: what the page is for, and the announce URL with a Copy button ---- */
    const thin = form.closest('.thin');
    const ann = thin && $$(':scope > p input[type="text"], :scope > div:not(.panel) input[type="text"]', thin).find((i) => /announce/i.test(i.value));
    const about = thin && $$(':scope > div:not(.panel) p, :scope > p', thin).find((p) => /upload page is intended/i.test(p.textContent));
    if (thin && (ann || about)) {
      const olds = new Set([ann, about].filter(Boolean).map((el) => { let r = el; while (r.parentElement !== thin) r = r.parentElement; return r; }));
      const copy = ann ? h('button.ptp-upl__copy', { type: 'button' }, h('span', { innerHTML: NSVG('stack') }), h('b', {}, 'Copy')) : null;
      if (copy) copy.addEventListener('click', () => {
        const done = (ok) => { $('b', copy).textContent = ok ? 'Copied' : 'Press Ctrl+C'; if (!ok) ann.select(); setTimeout(() => { $('b', copy).textContent = 'Copy'; }, 1600); };
        navigator.clipboard?.writeText(ann.value).then(() => done(true), () => done(false)) ?? done(false);
      });
      if (ann) { ann.readOnly = true; ann.removeAttribute('size'); ann.style.setProperty('--ptp-ann', String(ann.value.length)); }
      const strip = h('div.ptp-upl__intro', {}, h('span.ptp-upl__introi', { innerHTML: NSVG('file-info') }), about ? h('span.ptp-upl__about', {}, [...about.childNodes]) : null,
        ann ? h('span.ptp-upl__ann', {}, h('em', {}, 'Your Announce URL'), ann, copy) : null);
      [...olds][0].before(strip);
      for (const el of olds) el.style.setProperty('display', 'none', 'important');
    }

    uploadStyle();
    if (['four', 'three'].includes(CONFIG.uploadLayout)) fitUpload(form, CONFIG.uploadLayout);
  });

  // Browse, list view: the Bookmark link is a bookmark icon, filled in brass once the movie is bookmarked
  safe(function listBookmarks() {
    if (!$('.basic-movie-list')) return;
    const paint = () => {
      for (const a of $$('.basic-movie-list__movie__bookmark a')) {
        const label = a.textContent.trim();
        if (!label || (a.dataset.ptpBm === label && $('svg', a))) continue;
        const on = /^remove/i.test(label), was = a.dataset.ptpBm;
        a.dataset.ptpBm = label;
        a.classList.add('ptp-bm'); a.classList.toggle('is-on', on);
        a.title = on ? 'Remove From Bookmarks' : 'Add To Bookmarks';
        a.setAttribute('aria-label', a.title);
        a.innerHTML = NSVG('bookmark') + '<span class="ptp-bm__t"></span>';
        a.lastChild.textContent = label;
        if (was !== undefined && was !== label && !calm()) { a.classList.remove('is-pop'); void a.offsetWidth; a.classList.add('is-pop'); }
      }
    };
    paint();
    onPageChange(paint);
    if (!$('#ptp-noir-bm')) document.head.append(h('style', { id: 'ptp-noir-bm' }, `
      html a.ptp-bm { display: inline-grid; place-items: center; width: 28px; height: 28px; margin: -6px -6px 0 0; border-radius: 6px; color: var(--faint, #62615d); transition: color .2s, background-color .2s; }
      html a.ptp-bm:hover { color: var(--accent, #c8a96a); background: rgba(255,255,255,.05); }
      html a.ptp-bm:focus-visible { outline: 2px solid var(--accent, #c8a96a); outline-offset: 1px; }
      html a.ptp-bm svg { width: 17px; height: 17px; }
      html a.ptp-bm.is-on { color: var(--accent, #c8a96a); }
      html a.ptp-bm.is-on svg path { fill: currentColor; }
      .ptp-bm__t { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
      html a.ptp-bm.is-pop svg { animation: ptp-bm-pop .34s cubic-bezier(.3, 1.4, .5, 1); }
      @keyframes ptp-bm-pop { 40% { transform: scale(1.25); } }
    `));
  });

  // The film's name and year from the page title
  function pageMovie() {
    const t = $('#content h2.page__title');
    if (!t) return { title: '', year: '' };
    if (t.classList.contains('ptp-mt')) return { title: $('.ptp-mt__t', t)?.textContent.trim() || '', year: ($('.ptp-mt__y', t)?.textContent.match(/\d{4}/) || [''])[0] };
    const text = t.textContent.replace(/\s+/g, ' ').trim();
    const m = text.match(/^(.*?)\s*[([](\d{4})[)\]]/);
    return m ? { title: m[1].trim(), year: m[2] } : { title: text.replace(/\s+by\s+.*$/, '').trim(), year: '' };
  }

  // Movie pages: the title with its year, and a line of facts below: the director, runtime, language and IMDb rating
  safe(function noirMovieTitle() {
    if (CONFIG.movieTitle === 'classic' || location.pathname !== '/torrents.php' || !new URLSearchParams(location.search).get('id')) return;
    const head = $('#content .thin > h2.page__title');
    if (!head || head.classList.contains('ptp-mt') || !$('#movie-ratings-table, .sidebar')) return;
    const people = $$(':scope > a.artist-info-link', head);
    const lead = [...head.childNodes].filter((n) => !people.includes(n) && !(n.nodeType === 1 && n.matches('a.artist-info-link'))).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
    const m = lead.match(/^(.+?)\s*\((\d{4})\)\s*(?:by\b[\s,&and]*)?$/i);
    if (!m) return;
    const [, title, year] = m;
    // The Movie Info card: "Runtime: 1h 49mn", "Language: English"
    const info = (label) => {
      const row = $$('.sidebar .panel__body > div').find((d) => new RegExp(`^\\s*${label}s?:`, 'i').test(d.textContent));
      return row ? row.textContent.replace(/^[^:]*:\s*/, '').replace(/\s+/g, ' ').trim() : '';
    };
    const runtime = info('Runtime').replace(/(\d+)\s*mn\b/i, '$1m').replace(/(\d+)\s*min\b/i, '$1m');
    const langs = info('Language').split(/\s*,\s*/).filter(Boolean);
    const imdbLink = $('#imdb-title-link');
    const rating = imdbLink?.closest('td')?.nextElementSibling?.querySelector('span.rating')?.textContent.trim();
    const facts = h('span.ptp-mt__facts');
    const fact = (key, ...value) => facts.append(h('span.ptp-mt__f', { dataset: { k: cur } }, key ? h('span.ptp-mt__k', {}, key) : null, ...value));
    let cur = '';
    if (people.length) {
      const who = h('span.ptp-mt__who');
      people.forEach((a, i) => { if (i) who.append(i === people.length - 1 ? ' & ' : ', '); who.append(a); });   // The same links, moved: their pop-ups keep working
      cur = 'who'; fact(people.length > 1 ? 'Directors' : 'Director', who);
    }
    if (/\d/.test(runtime)) { cur = 'runtime'; fact('', runtime); }
    if (langs.length) { cur = 'lang'; fact('', noirLangs(langs)); }
    if (rating && /\d/.test(rating)) {
      cur = 'imdb';
      const v = h('span.ptp-mt__imdb', {}, rating);
      fact('IMDb', imdbLink?.getAttribute('href') ? h('a.ptp-mt__imdbl', { href: imdbLink.href, target: '_blank', rel: 'noopener', title: 'Open On IMDb' }, v) : v);
    }
    // The facts go inside the heading: the movie page is a grid with a place for the title
    // The hidden "[year]" keeps the heading readable to other userscripts, which expect PTP's "Title [1944]"
    head.replaceChildren(h('span.ptp-mt__t', {}, title), h('span', { style: 'display:none', 'aria-hidden': 'true' }, ` [${year}] `), ' ', h('span.ptp-mt__y', {}, `(${year})`), facts.children.length ? facts : '');
    head.classList.add('ptp-mt');
    const tt = (imdbLink?.href || '').match(/tt\d{7,9}/)?.[0];
    if (tt && CONFIG.imdb && typeof GM_xmlhttpRequest === 'function') fillMovieFacts(head, tt).catch((e) => console.info('[PTP Noir Suite] IMDb facts:', e.message));
    if (!$('#ptp-noir-mt')) document.head.append(h('style', { id: 'ptp-noir-mt' }, `
      html #content h2.page__title.ptp-mt { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 14px; margin: 4px 0 16px !important; line-height: 1.15; }
      .ptp-mt__t { font-size: 34px; font-weight: 700; letter-spacing: -.01em; color: var(--text, #ecebe6); }
      .ptp-mt__y { font-size: 25px; font-weight: 300; color: var(--faint, #62615d); font-variant-numeric: tabular-nums; }
      .ptp-mt__facts { display: flex; flex-wrap: wrap; flex-basis: 100%; align-items: baseline; row-gap: 4px; margin-top: 9px; font-size: 14px; font-weight: 500; line-height: 1.4; letter-spacing: 0; text-transform: none; color: var(--text, #ecebe6); }
      .ptp-mt__f { display: inline-flex; align-items: baseline; gap: 7px; padding: 0 14px; border-left: 1px solid #2c2c2c; }
      .ptp-mt__f:first-child { padding-left: 0; border-left: 0; }
      .ptp-mt__more { display: inline-flex; align-items: center; box-sizing: border-box; height: 20px !important; min-height: 0 !important; margin: 0 0 0 3px !important; padding: 0 7px !important;
        border: 1px solid #333 !important; border-radius: 999px !important; background: transparent !important; box-shadow: none !important; transform: none !important;
        color: var(--muted, #9b9a95) !important; font: 600 12px/1 var(--font, inherit) !important; letter-spacing: 0 !important; text-transform: none !important; cursor: pointer; transition: color .24s, border-color .24s; }
      .ptp-mt__more:hover, .ptp-mt__more:focus-visible { border-color: var(--accent, #c8a96a) !important; color: var(--accent, #c8a96a) !important; }
      .ptp-mt__rest { animation: ptp-mt-in .55s cubic-bezier(.2, .7, .2, 1) both; }
      .ptp-mt__k { font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); }
      html .ptp-mt__who a { color: var(--text, #ecebe6) !important; font-weight: 600; }
      html .ptp-mt__who a:hover, html a.ptp-mt__imdbl:hover .ptp-mt__imdb { color: var(--accent, #c8a96a) !important; text-decoration: underline; text-underline-offset: 3px; }
      .ptp-mt__imdb { color: var(--accent, #c8a96a); font-weight: 700; }
      .ptp-mt__facts--wait { min-height: 1.4em; align-items: center; gap: 14px; }
      .ptp-mt__sk { display: inline-block; height: 10px; border-radius: 5px; background: #222222; animation: ptp-mt-sk 1.6s ease-in-out infinite alternate; }
      @keyframes ptp-mt-sk { from { opacity: .45; } to { opacity: 1; } }
      .ptp-mt__f--in { animation: ptp-mt-in .55s cubic-bezier(.2, .7, .2, 1) both; animation-delay: calc(var(--i, 0) * 70ms); }
      @keyframes ptp-mt-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
      @media (prefers-reduced-motion: reduce) { .ptp-mt__f--in, .ptp-mt__sk { animation: none; } }
      @media (max-width: 700px) { .ptp-mt__t { font-size: 24px; } .ptp-mt__y { font-size: 18px; } .ptp-mt__facts { font-size: 13px; } .ptp-mt__f { padding: 0 10px; } }
    `));
  });

  // What's New: after the suite or the theme is updated, a card lists what changed
  const NOTES_URL = 'https://raw.githubusercontent.com/ASSASSIN21GIT/PTP-Noir/main/changelog.json';
  const verNum = (v) => String(v || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const verCmp = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
  const themeVersion = () => getComputedStyle(document.documentElement).getPropertyValue('--noir-theme-version').replace(/["'\s]/g, '');
  const suiteVersion = () => { try { return GM_info.script.version; } catch (e) { return ''; } };
  function fetchNotes() {
    return new Promise((ok, fail) => {
      const url = NOTES_URL + '?t=' + Math.floor(Date.now() / 36e5);   // At most an hour old
      if (typeof GM_xmlhttpRequest === 'function') {
        GM_xmlhttpRequest({ method: 'GET', url, timeout: 15000, onload: (r) => { try { ok(JSON.parse(r.responseText)); } catch (e) { fail(e); } }, onerror: fail, ontimeout: fail });
      } else fetch(url).then((r) => r.json()).then(ok, fail);
    });
  }
  function showWhatsNew(notes, since, now, { forced = false } = {}) {
    if (document.querySelector('.ptp-wn')) return;
    const center = CONFIG.whatsNew === 'center';
    // The entries newer than what was seen, up to what is installed now. "Show" in Noir Suite shows the latest of each
    const pick = (part) => (Array.isArray(notes?.[part]) ? notes[part] : [])
      .filter((e) => e && e.version && Array.isArray(e.notes) && verCmp(e.version, now[part] || '0') <= 0 && (forced ? true : verCmp(e.version, since[part] || '0') > 0))
      .sort((a, b) => verCmp(b.version, a.version)).slice(0, forced ? 1 : 6);
    const parts = [['suite', 'Suite'], ['theme', 'Theme']].map(([k, label]) => [label, pick(k)]).filter(([, list]) => list.length);
    const changed = [['suite', 'Suite'], ['theme', 'Theme']].filter(([k]) => now[k] && verCmp(now[k], since[k] || '0') > 0).map(([k, l]) => `${l} ${now[k]}`);
    const top = [now.suite, now.theme].filter(Boolean).sort(verCmp).pop() || '';
    const body = h('div.ptp-wn__body');
    for (const [label, list] of parts) for (const e of list) {
      body.append(h('div.ptp-wn__sec', {}, h('div.ptp-wn__sh', {}, h('span.ptp-wn__tag', {}, label), h('span.ptp-wn__ver', {}, e.version), e.date ? h('span.ptp-wn__date', {}, e.date) : null),
        h('ul', {}, e.notes.map((n) => h('li', {}, String(n))))));
    }
    if (!body.children.length) body.append(h('p.ptp-wn__plain', {}, changed.length ? `Updated to ${changed.join(' and ')}.` : 'No notes for this version yet.'));
    const close = () => { box.classList.add('is-going'); setTimeout(() => { (box.tagName === 'DIALOG' && box.open) && box.close(); box.remove(); }, calm() ? 0 : 200); };
    const ok = h('button.ptp-wn__ok', { type: 'button', onclick: close }, 'Got It');
    const box = h(center ? 'dialog.ptp-wn.ptp-wn--center' : 'div.ptp-wn.ptp-wn--corner', { role: center ? null : 'dialog', 'aria-label': 'What\'s New In PTP Noir' },
      h('div.ptp-wn__head', {}, h('div.ptp-wn__eye', {}, 'What\'s New'), h('div.ptp-wn__title', {}, `PTP Noir ${top}`),
        h('button.ptp-wn__x', { type: 'button', 'aria-label': 'Dismiss', title: 'Dismiss', onclick: close }, '×')),
      body,
      h('div.ptp-wn__foot', {}, h('a.ptp-wn__link', { href: 'https://github.com/ASSASSIN21GIT/PTP-Noir/blob/main/changelog.json', target: '_blank', rel: 'noopener' }, 'Full Changelog'), ok));
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
    if (center) box.addEventListener('click', (e) => { if (e.target === box) close(); });   // A click on the dimmed page around it
    document.body.append(box);
    // The corner card leaves focus where it was, so typing carries on; the dialog starts on Got It
    if (center) { box.showModal(); ok.focus(); }
    if (!$('#ptp-noir-wn')) document.head.append(h('style', { id: 'ptp-noir-wn' }, `
      .ptp-wn { z-index: 2147483000; margin: 0; padding: 0; color: var(--text, #ecebe6); font-size: 13.5px; background: #121212; border: 1px solid #2a2a2a; border-radius: 12px; box-shadow: 0 24px 60px rgba(0,0,0,.65); }
      .ptp-wn--corner { position: fixed; right: 24px; bottom: 24px; width: min(380px, calc(100vw - 32px)); animation: ptp-wn-in .3s var(--out, cubic-bezier(.2,.7,.2,1)); }
      .ptp-wn--center { margin: auto; width: min(520px, calc(100vw - 32px)); max-height: calc(100vh - 48px); animation: ptp-wn-pop .3s var(--out, cubic-bezier(.2,.7,.2,1)); }
      .ptp-wn--center::backdrop { background: rgba(0,0,0,.55); }
      .ptp-wn.is-going { opacity: 0; transform: translateY(8px); transition: opacity .2s, transform .2s; }
      @keyframes ptp-wn-in { from { opacity: 0; transform: translateY(14px); } }
      @keyframes ptp-wn-pop { from { opacity: 0; transform: scale(.97); } }
      .ptp-wn__head { position: relative; padding: 16px 48px 12px 18px; border-bottom: 1px solid #222; }
      .ptp-wn--center .ptp-wn__head { padding: 22px 52px 16px 24px; }
      .ptp-wn__eye { font-size: 10.5px; font-weight: 600; letter-spacing: .2em; text-transform: uppercase; color: var(--accent, #c8a96a); }
      .ptp-wn__title { margin-top: 4px; font-size: 17px; font-weight: 700; }
      .ptp-wn--center .ptp-wn__title { font-size: 22px; }
      html .ptp-wn__x { all: unset; position: absolute; right: 10px; top: 10px; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 6px; color: var(--faint, #62615d); font-size: 18px; cursor: pointer; }
      html .ptp-wn__x:hover { color: var(--text, #ecebe6); background: rgba(255,255,255,.06); }
      .ptp-wn__body { padding: 6px 18px 4px; max-height: min(320px, 50vh); overflow: auto; }
      .ptp-wn--center .ptp-wn__body { padding: 10px 24px 6px; max-height: 60vh; }
      .ptp-wn__sec { padding: 10px 0; } .ptp-wn__sec + .ptp-wn__sec { border-top: 1px solid #1d1d1d; }
      .ptp-wn__sh { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
      .ptp-wn__tag { padding: 2px 7px; border: 1px solid #2c2c2c; border-radius: 999px; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--muted, #9b9a95); }
      .ptp-wn__ver, .ptp-wn__date { font-size: 12px; color: var(--faint, #62615d); font-variant-numeric: tabular-nums; }
      .ptp-wn__date { margin-left: auto; }
      .ptp-wn ul { margin: 0; padding: 0 0 0 16px; } .ptp-wn li { margin: 4px 0; line-height: 1.45; color: #d8d7d2; } .ptp-wn li::marker { color: var(--accent, #c8a96a); }
      .ptp-wn__plain { margin: 10px 0; color: var(--muted, #9b9a95); }
      .ptp-wn__foot { display: flex; align-items: center; justify-content: space-between; padding: 12px 18px 14px; border-top: 1px solid #222; }
      .ptp-wn--center .ptp-wn__foot { padding: 14px 24px 18px; }
      html a.ptp-wn__link { font-size: 12.5px; color: var(--muted, #9b9a95); } html a.ptp-wn__link:hover { color: var(--accent, #c8a96a); }
      html .ptp-wn__ok { all: unset; height: 32px; padding: 0 16px; border-radius: 7px; background: var(--accent, #c8a96a); color: #111; font-weight: 600; font-size: 13px; line-height: 32px; cursor: pointer; }
      html .ptp-wn__ok:hover { filter: brightness(1.08); } html .ptp-wn__ok:focus-visible, html .ptp-wn__x:focus-visible { outline: 2px solid var(--accent, #c8a96a); outline-offset: 2px; }
      @media (prefers-reduced-motion: reduce) { .ptp-wn { animation: none !important; } }
    `));
  }
  safe(function whatsNew() {
    let current = null;
    const versions = () => (current ||= { suite: suiteVersion(), theme: themeVersion() });
    // "Show" in Noir Suite: the latest notes, whatever was seen
    window.addEventListener('ptp-noir-whatsnew', () => fetchNotes().then((n) => showWhatsNew(n, {}, versions(), { forced: true }), () => showWhatsNew(null, {}, versions(), { forced: true })));
    // Reading the theme's version makes the browser work out every style on the page, so this waits until the page is idle
    const check = () => {
      const now = versions(), seen = GM_getValue('noirSeenVersions', null);
      if (!seen || typeof seen !== 'object') { GM_setValue('noirSeenVersions', now); return; }   // First install: nothing to tell yet
      const newer = ['suite', 'theme'].some((k) => now[k] && verCmp(now[k], seen[k] || '0') > 0);
      // This version counts as seen whatever happens next, so the card shows once
      const remember = () => GM_setValue('noirSeenVersions', { suite: now.suite || seen.suite, theme: now.theme || seen.theme });
      if (!newer) { if (now.suite !== seen.suite || now.theme !== seen.theme) remember(); return; }
      if (CONFIG.whatsNew === 'off') { remember(); return; }
      const show = (notes) => { remember(); showWhatsNew(notes, seen, now); };
      fetchNotes().then(show, () => show(null));
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(check, { timeout: 3000 }); else setTimeout(check, 1200);
  });

  // Staff page: teams run from Producer down to Checkers
  safe(function noirStaff() {
    if (location.pathname !== '/staff.php' || CONFIG.staffLayout === 'off') return;
    const kind = ['tiles', 'cards', 'directory'].includes(CONFIG.staffLayout) ? CONFIG.staffLayout : 'tiles';
    const heads = $$('#content h3.heading--small-bottom-margin').filter((x) => x.nextElementSibling?.matches('table'));
    if (!heads.length || $('.ptp-st')) return;
    const ROLE = [[/^producer/i, 'sparkle', '#d9b765'], [/^admin/i, 'star', '#d97c70'], [/^senior dev/i, 'wrench', '#b394e0'], [/^dev/i, 'code', '#7fa9de'],
      [/moderator/i, 'shield', '#6fbf86'], [/^first line/i, 'lifebuoy', '#5fbab2'], [/^gp review/i, 'medal', '#e0a24a'], [/^checker/i, 'check-circle', '#a3acb6']];
    const roleOf = (name) => ROLE.find(([re]) => re.test(name)) || [null, 'person', '#9b9a95'];
    const rank = (name) => { const i = ROLE.findIndex(([re]) => re.test(name)); return i < 0 ? ROLE.length : i; };
    // Real buttons, so the keyboard and screen readers work without extra code
    const btn = (tag, props, ...kids) => h(tag.replace(/^div/, 'button'), { type: 'button', ...props }, ...kids);
    const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'} Ago`;
    const seenOf = (raw) => {
      const t = raw.trim(), d = t.match(/(\d+)\s*day/i), hr = t.match(/(\d+)\s*hour/i), m = t.match(/(\d+)\s*min/i);
      if (!t || /hidden/i.test(t)) return ['Hidden', 'is-hid'];
      if (d) return [plural(+d[1], 'Day'), ''];
      if (hr) return [plural(+hr[1], 'Hour'), ''];
      if (m || /just|now|sec/i.test(t)) return [m ? plural(+m[1], 'Min') : 'Online Now', 'is-on'];
      return [t.replace(/\b\w/g, (c) => c.toUpperCase()), ''];
    };
    const pill = (team, sm) => h(`span.ptp-st__pill${sm ? '.is-sm' : ''}`, { style: `--c:${team.color}` }, h('span', { innerHTML: NSVG(team.icon) }), team.name);
    const teams = heads.map((hd) => {
      const name = hd.textContent.trim(), [, icon, color] = roleOf(name);
      const people = [...hd.nextElementSibling.rows].filter((r) => r.cells.length >= 3 && r.querySelector('td')).map((r) => {
        const a = r.cells[0].querySelector('a')?.cloneNode(true) || h('span', {}, r.cells[0].textContent.trim());
        const parts = r.cells[2].textContent.split('|').map((s) => s.trim()).filter(Boolean);
        return { a, seenRaw: r.cells[1].textContent.trim(), seen: seenOf(r.cells[1].textContent), main: parts[0] || '', extra: parts.slice(1).join(' · '), topic: (parts[0] || '').split(':')[0].replace(/\(.*?\)/g, '').trim() };
      });
      return { name, icon, color, people };
    }).sort((a, b) => rank(a.name) - rank(b.name));
    const total = teams.reduce((s, t) => s + t.people.length, 0);
    const seenEl = (p) => h(`span.ptp-st__seen${p.seen[1] ? '.' + p.seen[1] : ''}`, { title: p.seenRaw }, h('i'), p.seen[0]);
    const remark = (p) => h('span.ptp-st__rm', { title: [p.main, p.extra].filter(Boolean).join(' | ') }, p.main, p.extra ? h('em', {}, ' · ' + p.extra) : '');
    const person = (p, t, tag = 'div.ptp-st__p') => { const el = h(tag, {}, p.a.cloneNode(true), seenEl(p), remark(p)); el.dataset.team = t.name; el.dataset.topic = p.topic; return el; };

    let view;
    if (kind === 'tiles') {
      // Runs of small teams (three people or fewer) share one row, so Producer
      const block = (t) => [h('div.ptp-st__grp', {}, pill(t), h('b', {}, String(t.people.length)), h('span.ptp-st__ln')),
        h('div.ptp-st__tiles', {}, t.people.map((p) => person(p, t)))];
      const out = [];
      for (let i = 0; i < teams.length;) {
        let j = i; while (j < teams.length && teams[j].people.length <= 3) j++;
        if (j - i >= 2) { out.push(h('div.ptp-st__strip', {}, teams.slice(i, j).map((t) => h('div.ptp-st__sec', { style: `--n:${t.people.length}` }, block(t))))); i = j; }
        else { out.push(block(teams[i])); i++; }
      }
      view = h('div.ptp-st.ptp-st--tiles', {}, out);
    } else if (kind === 'cards') {
      view = h('div.ptp-st.ptp-st--cards', {}, teams.map((t) => h('div.ptp-st__card', { style: `--c:${t.color}` },
        h('div.ptp-st__ch', {}, pill(t), h('b', {}, String(t.people.length))), t.people.map((p) => person(p, t, 'div.ptp-st__row')))));
    } else {
      const q = h('input.ptp-st__q', { type: 'search', placeholder: 'Find A Staff Member' });
      let team = '';
      const rows = teams.flatMap((t) => t.people.map((p) => { const r = h('div.ptp-st__r', {}, p.a.cloneNode(true), h('span', {}, pill(t, true)), remark(p), seenEl(p)); r.dataset.team = t.name; r.dataset.q = (p.a.textContent + ' ' + p.main + ' ' + p.extra).toLowerCase(); return r; }));
      const items = [['', 'All Staff', 'people', 'var(--accent, #c8a96a)', total], ...teams.map((t) => [t.name, t.name, t.icon, t.color, t.people.length])].map(([key, label, icon, color, n]) => {
        const b = btn('div.ptp-st__it' + (key ? '' : '.is-on'), { style: `--c:${color}` }, h('span', { innerHTML: NSVG(icon) }), label, h('b', {}, String(n)));
        b.addEventListener('click', () => { team = key; items.forEach((x) => x.classList.toggle('is-on', x === b)); apply(); });
        return b;
      });
      const empty = h('div.ptp-st__empty', {}, 'No One Matches.');
      const apply = () => { const s = q.value.trim().toLowerCase(); let shown = 0; for (const r of rows) { const ok = (!team || r.dataset.team === team) && (!s || r.dataset.q.includes(s)); r.style.display = ok ? '' : 'none'; shown += ok; } empty.style.display = shown ? 'none' : ''; };
      q.addEventListener('input', apply);
      view = h('div.ptp-st.ptp-st--dir', {}, h('div.ptp-st__rail', {}, q, items),
        h('div.ptp-st__tb', {}, h('div.ptp-st__r.is-head', {}, h('span', {}, 'Username'), h('span', {}, 'Team'), h('span', {}, 'Remark'), h('span', {}, 'Last Seen')), rows, empty));
      apply();
    }
    const listPanel = heads[0].closest('.panel');
    listPanel.style.setProperty('display', 'none', 'important');
    listPanel.after(view);

    // The contact form
    const form = $('#quickpostform'), box = $('#reply_box'), cpanel = box?.closest('.panel');
    if (form && cpanel) {
      const subject = $('#subject', form), level = $('select[name="level"]', form), text = $('#quickreplytext', form);
      const btns = $$('input[type="button"], input[type="submit"], button', form);
      for (const b of btns) if (b.matches('input') && !b.name) b.value = b.value.replace(/\b\w/g, (c) => c.toUpperCase());
      $$(':scope > br', form).forEach((b) => b.remove());
      const lab = $(':scope > strong', form); if (lab && /send to/i.test(lab.textContent)) lab.remove();
      if (subject) subject.placeholder = subject.placeholder || 'Subject';
      const ta = $('textarea', form); if (ta && !ta.placeholder) ta.placeholder = 'Message';
      const row = h('div.ptp-st__frow', {}, subject || '', level ? h('label.ptp-st__to', {}, h('span', {}, 'Send To'), level) : '');
      form.insertBefore(row, form.querySelector('#quickreplypreview') || text || null);
      const foot = h('div.ptp-st__fbtn', {}, btns);
      form.append(foot);
      cpanel.classList.add('ptp-st-contact', `ptp-st-contact--${kind}`);
      const title = $('h3.heading', cpanel);
      if (kind === 'tiles') {
        // Who To Ask: the site's own advice first, then what the staff list their work as
        const firstLine = level && [...level.options].find((o) => /first line/i.test(o.text));
        const use = (opt) => { if (opt) level.value = opt.value; subject?.focus(); };
        const topics = new Map();
        for (const t of teams) for (const p of t.people) {
          if (!p.topic || p.topic.length > 40) continue;
          const k = p.topic.replace(/\b\w/g, (c) => c.toUpperCase());
          const e = topics.get(k) || { n: 0, teams: new Set() };
          e.n++; e.teams.add(t); topics.set(k, e);
        }
        let active = '';
        const rows = [...topics].filter(([, e]) => e.n >= 2).sort((a, b) => b[1].n - a[1].n).slice(0, 5).map(([k, e]) => {   // One person's remark isn't a topic
          const b = btn('div.ptp-st__ask', { title: 'Show Who Works On This' }, h('strong', {}, k), h('span.ptp-st__asktm', {}, [...e.teams].map((t) => pill(t, true))), h('small', {}, `${e.n} ${e.n === 1 ? 'Person' : 'People'}`));
          b.addEventListener('click', () => {
            active = active === k ? '' : k;
            rows.forEach((x) => x.classList.toggle('is-on', !!active && x === b));
            $$('.ptp-st [data-topic]').forEach((p) => p.classList.toggle('is-dim', !!active && p.dataset.topic.replace(/\b\w/g, (c) => c.toUpperCase()) !== active));
          });
          return b;
        });
        const general = btn('div.ptp-st__ask.is-general', {}, h('strong', {}, 'General Questions'),
          h('span.ptp-st__asktxt', {}, 'Send to First Line Support. It goes to the Staff Inbox, where everyone on staff can help.'));
        general.addEventListener('click', () => use(firstLine));
        const guide = h('div.ptp-st__who', {}, h('div.ptp-st__lab', {}, 'Who To Ask'), general, rows.length ? h('div.ptp-st__lab.is-sub', {}, 'What The Staff Work On') : '', rows);
        const left = h('div.ptp-st__form', {}, title || '', box, $('#below_box') || '');
        cpanel.querySelector('.panel__body').append(h('div.ptp-st__contact', {}, left, guide));
      } else {
        // Folded into one bar; Write Message opens the rest
        const native = btns.find((b) => /^hide$/i.test(b.value || b.textContent));
        native?.style.setProperty('display', 'none', 'important');
        const open = h('button.ptp-st__open', { type: 'button', innerHTML: NSVG('envelope') + '<span>Write Message</span>' });
        open.addEventListener('click', () => {
          const on = cpanel.classList.toggle('is-open');
          open.lastChild.textContent = on ? 'Close' : 'Write Message';
          if (on) ($('textarea', form) || subject)?.focus();
        });
        row.prepend(h('span.ptp-st__lab.is-bar', {}, title ? title.textContent.trim() : 'Contact Staff'));
        row.append(open);
        title?.style.setProperty('display', 'none', 'important');
      }
    }

    document.head.append(h('style', { id: 'ptp-noir-staff' }, `
      .ptp-st { --hl: var(--hairline, rgba(255,255,255,.075)); margin: 16px 0 24px; }
      .ptp-st__pill { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 9px; border-radius: 999px; white-space: nowrap;
        font-size: 11.5px; font-weight: 600; color: var(--c); background: color-mix(in srgb, var(--c) 12%, transparent); border: 1px solid color-mix(in srgb, var(--c) 30%, transparent); }
      .ptp-st__pill > span { display: inline-flex; } .ptp-st__pill svg { width: 13px; height: 13px; }
      .ptp-st__pill.is-sm { height: 20px; padding: 0 7px; font-size: 11px; } .ptp-st__pill.is-sm svg { width: 11px; height: 11px; }
      .ptp-st__seen { display: inline-flex; align-items: center; gap: 6px; color: var(--muted, #9b9a95); font-size: 12px; white-space: nowrap; }
      .ptp-st__seen i { width: 7px; height: 7px; border-radius: 50%; background: #3a3a3a; flex: none; }
      .ptp-st__seen.is-on { color: var(--text, #ecebe6); } .ptp-st__seen.is-on i { background: var(--green, #6fbf86); box-shadow: 0 0 0 3px color-mix(in srgb, var(--green, #6fbf86) 18%, transparent); }
      .ptp-st__seen.is-hid { color: var(--faint, #62615d); } .ptp-st__seen.is-hid i { background: transparent; border: 1px dashed #4a4a4a; }
      .ptp-st__rm { color: var(--faint, #62615d); font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
      .ptp-st__rm em { font-style: normal; opacity: .75; }
      .ptp-st a.username, .ptp-st a { color: var(--text, #ecebe6); font-weight: 600; }
      .ptp-st [data-topic] { transition: opacity .15s; } .ptp-st .is-dim { opacity: .28; }
      /* Tiles */
      .ptp-st__grp { display: flex; align-items: center; gap: 10px; margin: 20px 0 8px; } .ptp-st__grp:first-child { margin-top: 0; }
      .ptp-st__grp b { color: var(--faint, #62615d); font-weight: 500; font-size: 12px; } .ptp-st__ln { flex: 1; height: 1px; background: var(--hl); }
      .ptp-st__tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; }
      .ptp-st__strip { display: flex; flex-wrap: wrap; gap: 0 24px; margin-bottom: 20px; }
      .ptp-st__strip .ptp-st__grp { margin-top: 0; }
      .ptp-st__sec { flex: 0 1 calc(var(--n) * 208px - 8px); min-width: 200px; }
      .ptp-st__sec .ptp-st__tiles { grid-template-columns: repeat(var(--n), minmax(0, 200px)); }
      .ptp-st__p { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 10px 12px; border: 1px solid var(--hl); border-radius: 8px; background: rgba(255,255,255,.015); }
      .ptp-st__p > a, .ptp-st__p > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      /* Cards */
      .ptp-st--cards { columns: 3 340px; column-gap: 12px; }
      .ptp-st__card { break-inside: avoid; margin-bottom: 12px; border: 1px solid var(--hl); border-top: 2px solid var(--c); border-radius: 10px; background: rgba(255,255,255,.015); overflow: hidden; }
      .ptp-st__ch { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid var(--hl); } .ptp-st__ch b { margin-left: auto; color: var(--faint, #62615d); font-size: 11.5px; font-weight: 600; }
      .ptp-st__row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 1px 10px; padding: 8px 14px; border-top: 1px solid rgba(255,255,255,.04); }
      .ptp-st__row:first-of-type { border-top: 0; } .ptp-st__row .ptp-st__seen { grid-column: 2; grid-row: 1 / 3; align-self: center; } .ptp-st__row .ptp-st__rm { grid-column: 1; }
      /* Directory */
      .ptp-st--dir { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 14px; align-items: start; }
      .ptp-st__rail { display: flex; flex-direction: column; gap: 3px; position: sticky; top: 12px; }
      .ptp-st__q { width: 100%; height: 34px; margin-bottom: 8px; box-sizing: border-box; }
      :is(.ptp-st__it, .ptp-st__ask) { all: unset; box-sizing: border-box; margin: 0 !important; }
      :is(.ptp-st__it, .ptp-st__ask):focus-visible { outline: 2px solid var(--accent, #c8a96a); outline-offset: 2px; }
      .ptp-st__it { display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 10px; border-radius: 6px; color: var(--muted, #9b9a95); font-size: 13px; cursor: pointer; user-select: none; }
      .ptp-st__it > span { display: inline-flex; color: var(--c); } .ptp-st__it svg { width: 14px; height: 14px; }
      .ptp-st__it b { margin-left: auto; color: var(--faint, #62615d); font-weight: 500; font-size: 12px; }
      .ptp-st__it:hover { color: var(--text, #ecebe6); background: rgba(255,255,255,.03); } .ptp-st__it.is-on { color: var(--text, #ecebe6); background: var(--raised, #181818); }
      .ptp-st__tb { border: 1px solid var(--hl); border-radius: 10px; overflow: hidden; }
      .ptp-st__r { display: grid; grid-template-columns: minmax(140px, 1fr) 190px minmax(0, 2fr) 150px; gap: 12px; align-items: center; padding: 8px 16px; border-top: 1px solid var(--hl); }
      .ptp-st__r.is-head { border-top: 0; background: rgba(255,255,255,.02); font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); font-weight: 600; }
      .ptp-st__r .ptp-st__rm { color: var(--muted, #9b9a95); font-size: 12.5px; }
      .ptp-st__empty { padding: 18px 16px; color: var(--faint, #62615d); border-top: 1px solid var(--hl); }
      /* Contact form */
      .ptp-st-contact #reply_box { max-width: none !important; width: auto !important; margin: 0 !important; }
      .ptp-st-contact form { display: flex; flex-direction: column; gap: 10px; }
      .ptp-st__frow { display: flex; align-items: center; gap: 8px; }
      .ptp-st__frow #subject { flex: 1; min-width: 0; width: auto !important; height: 36px; box-sizing: border-box; }
      .ptp-st__to { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; margin: 0; }
      .ptp-st__to > span, .ptp-st__lab { font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); font-weight: 600; }
      .ptp-st__to select { height: 36px; }
      .ptp-st-contact textarea { width: 100% !important; box-sizing: border-box; min-height: 150px; }
      .ptp-st__fbtn { display: flex; justify-content: flex-end; gap: 8px; }
      .ptp-st__contact { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(280px, 1fr); gap: 16px; align-items: start; }
      .ptp-st__form, .ptp-st__who { min-width: 0; }
      .ptp-st__form > h3.heading { margin: 0 0 10px; }
      .ptp-st__who { display: flex; flex-direction: column; gap: 6px; padding-left: 16px; border-left: 1px solid var(--hl); }
      .ptp-st__lab { margin: 4px 0 4px; } .ptp-st__lab.is-sub { margin-top: 10px; }
      .ptp-st__ask { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; padding: 9px 12px; border: 1px solid var(--hl); border-radius: 8px; background: rgba(255,255,255,.015);
        color: var(--text, #ecebe6); font-size: 12.5px; cursor: pointer; user-select: none; }
      .ptp-st__ask:hover { border-color: var(--border-strong, #333); color: inherit; }
      .ptp-st__ask.is-on { border-color: color-mix(in srgb, var(--accent, #c8a96a) 50%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 7%, transparent); }
      .ptp-st__ask strong { font-weight: 600; } .ptp-st__ask small { margin-left: auto; color: var(--faint, #62615d); font-size: 11.5px; }
      .ptp-st__asktm { display: inline-flex; flex-wrap: wrap; gap: 4px; }
      .ptp-st__asktxt { flex-basis: 100%; color: var(--muted, #9b9a95); font-size: 12px; }
      .ptp-st__ask.is-general { border-color: color-mix(in srgb, #5fbab2 35%, transparent); }
      /* Bar mode */
      .ptp-st-contact--cards #quickreplytext, .ptp-st-contact--cards #quickreplypreview, .ptp-st-contact--cards .ptp-st__fbtn,
      .ptp-st-contact--directory #quickreplytext, .ptp-st-contact--directory #quickreplypreview, .ptp-st-contact--directory .ptp-st__fbtn { display: none !important; }
      .ptp-st-contact.is-open #quickreplytext, .ptp-st-contact.is-open .ptp-st__fbtn { display: flex !important; }
      .ptp-st-contact.is-open #quickreplytext { flex-direction: column; gap: 8px; }
      .ptp-st-contact.is-open #quickreplypreview:not(.hidden) { display: block !important; }
      .ptp-st__lab.is-bar { margin: 0 6px 0 2px; }
      .ptp-st__open { display: inline-flex; align-items: center; gap: 7px; height: 36px; padding: 0 14px; border: 1px solid var(--accent, #c8a96a); border-radius: 6px;
        background: var(--accent, #c8a96a) !important; color: #0a0a0a !important; font: 600 12.5px var(--font, Inter, sans-serif); cursor: pointer; white-space: nowrap; opacity: 1 !important; }
      .ptp-st__open svg { width: 15px; height: 15px; }
      .ptp-st-contact.is-open .ptp-st__open { background: transparent !important; color: var(--text, #ecebe6) !important; border-color: var(--border-strong, #333); }
      @media (max-width: 900px) {
        .ptp-st__contact, .ptp-st--dir { grid-template-columns: minmax(0, 1fr); } .ptp-st__sec { flex: 1 1 100%; min-width: 0; } .ptp-st__ask small { margin-left: 0; } .ptp-st__who { padding: 14px 0 0; border: 0; border-top: 1px solid var(--hl); }
        .ptp-st__rail { position: static; } .ptp-st__r { grid-template-columns: 1fr auto; } .ptp-st__r > :nth-child(2), .ptp-st__r > :nth-child(3) { display: none; }
        .ptp-st__frow { flex-wrap: wrap; } .ptp-st__frow #subject { flex-basis: 100%; }
      }
    `));
  });

  // Wiki and rules
  safe(function noirWiki() {
    if (location.pathname !== '/wiki.php' || CONFIG.wikiLayout === 'off') return;
    const thin = $('#content .thin'), main = $('.main-column', thin || document), side = $('.sidebar', thin || document);
    const body = main && $('.panel__body', main);
    if (!thin || !body || $('.ptp-wk')) return;
    const root = document.documentElement;
    const mark = ['brass', 'dot', 'soft', 'outline', 'rail', 'solid', 'tile', 'raised', 'numbered'].includes(CONFIG.wikiCurrent) ? CONFIG.wikiCurrent : 'raised';
    root.classList.add('ptp-wkc--' + mark);
    const tc = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
    const idOf = (href) => { try { const u = new URL(href, location.href); return u.pathname === '/wiki.php' ? (u.searchParams.get('id') || '') : null; } catch { return null; } };
    const here = new URLSearchParams(location.search).get('id') || '';

    // Article details from the side card: Read / Edit / Version / Edited By / Updated / Aliases
    const info = {};
    for (const li of $$('ul.list > li', side || document)) {
      for (const sub of $$(':scope > ul > li', li)) {
        const m = sub.textContent.match(/^\s*([^:]+):\s*(.*)$/s);
        if (m) info[m[1].trim().toLowerCase()] = { text: m[2].trim(), node: sub };
      }
      if (/alias/i.test($('strong', li)?.textContent || '')) info.aliases = { links: $$('a', li) };
    }
    const searchForm = side && $$('form', side).find((f) => f.elements.search);
    const allLink = side && $$('a', side).find((a) => /list all articles/i.test(a.textContent));
    const title = $('h2.page__title', thin);
    const editedBy = info['last edited by'], updated = info['last updated'];
    const meta = h('div.ptp-wk__meta', {},
      info.version ? h('span', {}, 'Version ', h('b', {}, info.version.text)) : '',
      editedBy ? h('span', {}, 'Edited By ', $('a', editedBy.node)?.cloneNode(true) || h('b', {}, editedBy.text)) : '',
      updated ? h('span', {}, 'Updated ', h('b', {}, tc(updated.text))) : '');
    title?.after(meta);

    const isHome = /welcome to the passthepopcorn/i.test($(':scope > blockquote', body)?.textContent || '');
    if (isHome) { home(); return; }

    // Rules: PTP's "Rules Sections" box becomes the list on the left
    const ICON = [[/golden/i, 'star'], [/upload/i, 'tray-up'], [/ratio|hit and run/i, 'percent'], [/request/i, 'megaphone'], [/invite/i, 'envelope'],
      [/client/i, 'disc'], [/chat/i, 'chat'], [/collection/i, 'stack']];
    const rulesBox = $$(':scope > blockquote', body).find((b) => /rules sections/i.test(b.textContent));
    let nav = null;
    if (rulesBox) {
      const links = $$('li a', rulesBox);
      nav = h('nav.ptp-wk__nav', { 'aria-label': 'Rules Sections' }, h('div.ptp-wk__lab', {}, 'Rules'),
        links.map((a, i) => {
          const name = tc(a.textContent.trim()), ic = (ICON.find(([re]) => re.test(name)) || [])[1] || 'book-open';
          const on = idOf(a.getAttribute('href')) === here;
          return h(`a.ptp-wk__it${on ? '.is-on' : ''}`, { href: a.getAttribute('href'), title: a.closest('li')?.textContent.replace(/^[^-]*-\s*/, '').trim() || '' },
            h('i.ptp-wk__n', {}, String(i + 1)), h('span.ptp-wk__ic', { innerHTML: NSVG(ic) }), h('span', {}, name));
        }));
      rulesBox.style.setProperty('display', 'none', 'important');
      for (let n = rulesBox.nextSibling; n && (n.nodeName === 'BR' || (n.nodeType === 3 && !n.textContent.trim())); n = n.nextSibling) if (n.nodeName === 'BR') n.style.setProperty('display', 'none', 'important');
    }

    // Numbered rules ("1. Title - text") become rows with the number in its own column
    const ruleAnchors = $$(':scope > a[name]', body).filter((a) => /^\d+(\.\d+)*\.?$/.test(a.textContent.trim()));
    if (ruleAnchors.length >= 3) {
      for (const a of ruleAnchors) {
        const row = h('div.ptp-wk__rule', { id: 'ptp-' + a.name }), txt = h('div.ptp-wk__rt');
        a.before(row);
        const nodes = [];
        for (let n = a.nextSibling; n && !(n.nodeType === 1 && (ruleAnchors.includes(n) || /^(DIV|BLOCKQUOTE|UL|OL|TABLE)$/.test(n.nodeName))); n = n.nextSibling) nodes.push(n);
        while (nodes.length && (nodes[nodes.length - 1].nodeName === 'BR' || (nodes[nodes.length - 1].nodeType === 3 && !nodes[nodes.length - 1].textContent.trim()))) nodes.pop().remove();
        const first = nodes.find((n) => n.nodeType === 1 || n.textContent.trim());
        if (first?.nodeName === 'STRONG') { nodes.splice(nodes.indexOf(first), 1); const t = h('div.ptp-wk__rh', {}, first); txt.append(t); const dash = nodes.find((n) => n.nodeType !== 3 || n.textContent.trim()); if (dash?.nodeType === 3) dash.textContent = dash.textContent.replace(/^\s*[-–—:]\s*/, ''); }
        txt.append(h('div.ptp-wk__rp', {}, nodes));
        row.append(h('span.ptp-wk__rn', {}, a), txt);
      }
      // The blank lines PTP puts between rules go; the rows have their own spacing
      for (const row of $$('.ptp-wk__rule', body)) for (let n = row.previousSibling; n && (n.nodeName === 'BR' || (n.nodeType === 3 && !n.textContent.trim()));) { const x = n.previousSibling; n.remove(); n = x; }
    }
    // Centred headings read as headings
    for (const d of $$(':scope > div[style*="text-align"]', body)) if (/center/.test(d.getAttribute('style'))) d.classList.add('ptp-wk__h');

    // On This Page: every named anchor (the rules, the sections), PTP's own Index hidden since this replaces it
    const anchors = $$('a[name]', body).filter((a) => a.name && a.name !== 'index');
    const idxA = $$('a[name="index"]', body)[0], idxHead = idxA && (idxA.closest('.panel__body > div') || idxA.closest('div, span'));
    if (idxHead && anchors.length) {
      idxHead.style.setProperty('display', 'none', 'important');
      let n = idxHead.nextSibling; while (n && n.nodeName !== 'UL') { const x = n.nextSibling; if (n.nodeName === 'BR') n.remove(); n = x; }
      n?.style.setProperty('display', 'none', 'important');
    }
    let toc = null;
    if (anchors.length >= 2) {
      const label = (a) => {
        const own = a.textContent.trim();
        if (/^\d+(\.\d+)*\.?$/.test(own)) { const s = a.closest('.ptp-wk__rule')?.querySelector('.ptp-wk__rh'); return `${own.replace(/\.$/, '')}. ${(s?.textContent || '').trim()}`; }
        return own;
      };
      const items = anchors.slice(0, 80).map((a) => {
        const lvl = (a.name.match(/\./g) || []).length;
        const link = h(`a.ptp-wk__ti${lvl ? '.is-sub' : ''}`, { href: '#' + a.name }, label(a));
        link.addEventListener('click', (e) => { e.preventDefault(); (a.closest('.ptp-wk__rule, .ptp-wk__h') || a).scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); history.replaceState(null, '', '#' + a.name); });
        return [a, link];
      });
      toc = h('div.ptp-wk__card', {}, h('div.ptp-wk__lab', {}, 'On This Page'), h('div.ptp-wk__toc', {}, items.map(([, l]) => l)));
      let current = null;
      const spy = () => {
        let cur = items[0];
        for (const it of items) if ((it[0].closest('.ptp-wk__rule, .ptp-wk__h') || it[0]).getBoundingClientRect().top < 140) cur = it;
        if (cur === current) return;
        current = cur;
        items.forEach((it) => it[1].classList.toggle('is-on', it === cur));
      };
      // Screen readers are told which section is current once scrolling has settled, not at every step of it
      const settle = () => items.forEach((it) => { if (it === current) it[1].setAttribute('aria-current', 'true'); else it[1].removeAttribute('aria-current'); });
      let tick = 0, rest = 0;
      addEventListener('scroll', () => {
        if (!tick) tick = requestAnimationFrame(() => { tick = 0; spy(); });   // At most once a frame
        if (!('onscrollend' in window)) { clearTimeout(rest); rest = setTimeout(settle, 160); }
      }, { passive: true });
      if ('onscrollend' in window) addEventListener('scrollend', settle);
      afterBuild.push(() => { spy(); settle(); });
    }

    // Right column: search, On This Page, details
    const details = h('div.ptp-wk__card', {}, h('div.ptp-wk__lab', {}, 'Details'), h('dl.ptp-wk__dl', {},
      [['Read', info.read], ['Edit', info.edit], ['Version', info.version], ['Edited By', editedBy], ['Updated', updated]].filter(([, v]) => v).map(([k, v]) =>
        [h('dt', {}, k), h('dd', {}, k === 'Edited By' ? ($('a', v.node)?.cloneNode(true) || v.text) : k === 'Updated' ? tc(v.text) : v.text)]),
      info.aliases?.links.length ? [h('dt', {}, 'Aliases'), h('dd', {}, info.aliases.links.map((a) => a.cloneNode(true)))] : ''));
    const right = h('aside.ptp-wk__side', {}, searchCard(), toc || '', details);
    const grid = h(`div.ptp-wk${nav ? '' : '.is-two'}`, {}, nav || '', main, right);
    (side || main).before(grid);
    side?.style.setProperty('display', 'none', 'important');
    css();

    function searchCard() {
      if (!searchForm) return '';
      const input = searchForm.elements.search;
      input.placeholder = 'Search Articles';
      searchForm.classList.add('ptp-wk__search');
      if (!$('.ptp-wk__sic', searchForm)) searchForm.prepend(h('span.ptp-wk__sic', { innerHTML: NSVG('magnifier') }));
      const all = allLink ? h('a.ptp-wk__all', { href: allLink.getAttribute('href') }, 'List All Articles') : '';
      return h('div.ptp-wk__card.ptp-wk__card--search', {}, searchForm, all);
    }

    function home() {
      // Split the article into lines at each <br>, then group them under PTP's underlined headings
      const intro = [], steps = [], sections = [];
      let sec = null, grp = null, line = [], seenQuestion = false;
      const endLine = () => { const l = line.filter((n) => n.nodeType === 1 || n.textContent.trim()); line = []; if (!l.length) return; if (grp) grp.lines.push(l); else if (!sec) intro.push(l); };
      for (const n of [...body.childNodes]) {
        if (n.nodeName === 'BLOCKQUOTE') { endLine(); if (/welcome/i.test(n.textContent)) continue; sec = { name: n.textContent.trim(), groups: [] }; sections.push(sec); grp = null; continue; }
        if (n.nodeName === 'SPAN' && /underline/.test(n.getAttribute('style') || '')) {
          endLine();
          if (/question/i.test(n.textContent) && !sec) { seenQuestion = true; continue; }
          grp = { name: n.textContent.trim(), lines: [] }; (sec || (sec = { name: '', groups: [] }, sections.push(sec), sec)).groups.push(grp); continue;
        }
        if (n.nodeName === 'UL' && seenQuestion && !sec && !steps.length) { endLine(); steps.push(...$$(':scope > li', n)); continue; }
        if (n.nodeName === 'BR') { endLine(); continue; }
        line.push(n);
      }
      endLine();
      const ICONS = [[/account/i, 'person'], [/\bip\b|\bisp\b/i, 'globe'], [/class|privilege/i, 'medal'], [/torrent issue/i, 'warning'], [/group|scene|p2p/i, 'people'], [/community/i, 'chat-bubbles'],
        [/video/i, 'video'], [/x264|encod/i, 'film'], [/audio/i, 'music'], [/rip spec|gather/i, 'file-info'], [/upload|creation/i, 'tray-up'], [/client/i, 'disc'], [/seedbox/i, 'stack'], [/playback/i, 'play']];
      const iconFor = (s) => (ICONS.find(([re]) => re.test(s)) || [])[1] || 'book-open';
      const introText = intro.flat();
      const hero = h('div.ptp-wkh__hero', {},
        h('h3', {}, tc($(':scope > blockquote', body)?.textContent.trim().replace(/!$/, '') || 'Welcome')),
        introText.length ? h('p', {}, introText.map((n) => n.cloneNode(true))) : '',
        h('div.ptp-wkh__find', {}, searchForm ? (() => { searchForm.elements.search.placeholder = 'Search Articles'; searchForm.classList.add('ptp-wk__search'); searchForm.prepend(h('span.ptp-wk__sic', { innerHTML: NSVG('magnifier') })); return searchForm; })() : '',
          allLink ? h('a.ptp-btn.ptp-wkh__all', { href: allLink.getAttribute('href') }, 'List All Articles') : ''));
      const stepEls = steps.length ? h('div.ptp-wkh__q', {}, h('div.ptp-wk__lab', {}, 'So You Have A Question?'),
        h('div.ptp-wkh__steps', {}, steps.map((li, i) => h('div.ptp-wkh__step', {}, h('span.ptp-wkh__num', {}, String(i + 1)), h('div', {}, [...li.childNodes].map((n) => n.cloneNode(true))))))) : '';
      const gl = ['index', 'grid', 'rows', 'chips'].includes(CONFIG.wikiGroups) ? CONFIG.wikiGroups : 'index';
      const isIndex = gl === 'index';
      const secs = sections.filter((s) => s.groups.length);
      const count = (n) => (isIndex ? `${n} ${n === 1 ? 'Article' : 'Articles'}` : String(n));
      const secEls = secs.map((s, si) => h('section.ptp-wkh__sec', {},
        h('div.ptp-wkh__sh', {}, h('h3', {}, tc(s.name)), h('span.ptp-wkh__ln')),
        h('div.ptp-wkh__groups', {}, s.groups.map((g, gi) => h('div.ptp-wkh__g', { id: `ptp-wkh-${si}-${gi}` },
          h('div.ptp-wkh__gh', {}, h('span', { innerHTML: NSVG(iconFor(g.name)) }), h('b', {}, tc(g.name.replace(/\s*&\s*/g, ' & '))), h('small', {}, count(g.lines.length))),
          h('div.ptp-wkh__links', {}, g.lines.map((l) => h('div.ptp-wkh__l', {}, l.map((n) => n.cloneNode(true))))))))));
      // Index: every topic listed down the left, staying in view; the one being read is marked as you scroll
      let rail = '';
      if (isIndex) {
        hero.querySelectorAll(':scope > h3, :scope > p').forEach((n) => n.remove());   // The search is the welcome
        const short = (n) => tc(n.replace(/\s*&\s*/g, ' & ').replace(/\s+guides?\/information$/i, ''));
        rail = h('nav.ptp-wk__nav.ptp-wkh__rail', { 'aria-label': 'Topics' }, secs.map((s, si) => [
          h('div.ptp-wk__lab', {}, tc(s.name).replace(/\s+information$/i, '').replace(/^site and user account$/i, 'Site And Account')),
          s.groups.map((g, gi) => h('a.ptp-wk__it', { href: `#ptp-wkh-${si}-${gi}`, title: tc(g.name) },
            h('span.ptp-wk__ic', { innerHTML: NSVG(iconFor(g.name)) }), h('span.ptp-wkh__rn', {}, short(g.name)), h('small', {}, String(g.lines.length))))]));
        const items = $$('a.ptp-wk__it', rail).map((a) => [a, () => document.getElementById(a.hash.slice(1))]);
        for (const [a, target] of items) a.addEventListener('click', (e) => { const t = target(); if (!t) return; e.preventDefault(); t.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); });
        let current = null, tick = 0;
        const spy = () => {
          let cur = items[0];
          for (const it of items) { const t = it[1](); if (t && t.getBoundingClientRect().top < 160) cur = it; }
          if (!cur || cur === current) return;
          current = cur;
          for (const it of items) { it[0].classList.toggle('is-on', it === cur); if (it === cur) it[0].setAttribute('aria-current', 'true'); else it[0].removeAttribute('aria-current'); }
        };
        addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; spy(); }); }, { passive: true });
        afterBuild.push(spy);
      }
      const view = isIndex ? h('div.ptp-wkh.ptp-wkh--index', {}, rail, h('div.ptp-wkh__body', {}, hero, stepEls, secEls))
        : h(`div.ptp-wkh.ptp-wkh--${gl}`, {}, hero, stepEls, secEls);
      [...body.childNodes].forEach((n) => { if (n.nodeType === 1) n.style.setProperty('display', 'none', 'important'); else n.textContent = ''; });
      body.append(view);
      body.closest('.panel')?.classList.add('ptp-wkh-panel');
      main.classList.add('ptp-wkh-main');
      side?.style.setProperty('display', 'none', 'important');
      css();
    }

    function css() {
      if ($('#ptp-noir-wiki')) return;
      const acc = 'var(--accent, #c8a96a)';
      document.head.append(h('style', { id: 'ptp-noir-wiki' }, `
        .ptp-wk__meta { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: -4px 0 12px; color: var(--faint, #62615d); font-size: 12.5px; }
        .ptp-wk__meta b, .ptp-wk__meta a { color: var(--muted, #9b9a95); font-weight: 500; }
        .ptp-wk { display: grid; grid-template-columns: 230px minmax(0, 1fr) 280px; gap: 20px; align-items: start; margin-top: 14px; }
        .ptp-wk.is-two { grid-template-columns: minmax(0, 1fr) 280px; }
        .ptp-wk > .main-column { float: none !important; width: auto !important; max-width: none !important; margin: 0 !important; min-width: 0; }
        .ptp-wk__nav, .ptp-wk__side { position: sticky; top: 14px; display: flex; flex-direction: column; gap: 2px; max-height: calc(100vh - 28px); overflow-y: auto; }
        .ptp-wk__side { gap: 12px; }
        .ptp-wk__lab { margin: 2px 10px 8px; font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); font-weight: 600; }
        .ptp-wk__card .ptp-wk__lab { margin: 0 0 10px; }
        .ptp-wk__it { position: relative; display: flex; align-items: center; gap: 9px; min-height: 34px; padding: 6px 10px; border-radius: 6px; color: var(--muted, #9b9a95) !important; font-size: 13px; line-height: 1.3; text-decoration: none !important; }
        .ptp-wk__it:hover { color: var(--text, #ecebe6) !important; background: rgba(255,255,255,.03); }
        .ptp-wk__ic { display: inline-flex; flex: none; } .ptp-wk__ic svg { width: 15px; height: 15px; }
        .ptp-wk__n { display: none; font-style: normal; width: 16px; flex: none; color: var(--faint, #62615d); font-size: 11px; font-variant-numeric: tabular-nums; }
        .ptp-wk__card { padding: 14px 16px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; background: rgba(255,255,255,.015); }
        .ptp-wk__card--search { display: flex; flex-direction: column; gap: 8px; }
        .ptp-wk__search { position: relative; display: block; margin: 0; }
        .ptp-wk__search input[type="text"] { width: 100% !important; height: 36px; padding-left: 34px !important; box-sizing: border-box; }
        .ptp-wk__search input[type="submit"] { display: none !important; }
        .ptp-wk__sic { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); display: inline-flex; color: var(--faint, #62615d); pointer-events: none; } .ptp-wk__sic svg { width: 15px; height: 15px; }
        .ptp-wk__all { font-size: 12.5px; color: var(--muted, #9b9a95) !important; }
        .ptp-wk__toc { display: flex; flex-direction: column; }
        .ptp-wk__ti { position: relative; display: block; padding: 5px 10px; border-radius: 6px; color: var(--muted, #9b9a95) !important; font-size: 12.5px; line-height: 1.35; text-decoration: none !important; }
        .ptp-wk__ti.is-sub { padding-left: 22px; font-size: 12px; }
        .ptp-wk__ti:hover { color: var(--text, #ecebe6) !important; }
        .ptp-wk__dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; margin: 0; font-size: 12.5px; }
        .ptp-wk__dl dt { color: var(--faint, #62615d); } .ptp-wk__dl dd { margin: 0; color: var(--text, #ecebe6); min-width: 0; overflow-wrap: anywhere; }
        .ptp-wk__dl dd a + a::before { content: ", "; color: var(--faint, #62615d); }
        /* The current section and rule */
        html.ptp-wkc--brass :is(.ptp-wk__it, .ptp-wk__ti).is-on { color: ${acc} !important; }
        html.ptp-wkc--dot :is(.ptp-wk__it, .ptp-wk__ti).is-on { color: var(--text, #ecebe6) !important; padding-right: 24px; }
        html.ptp-wkc--dot :is(.ptp-wk__it, .ptp-wk__ti).is-on::after { content: ""; position: absolute; right: 10px; top: 50%; width: 6px; height: 6px; margin-top: -3px; border-radius: 50%; background: ${acc}; }
        html.ptp-wkc--soft :is(.ptp-wk__it, .ptp-wk__ti).is-on { background: color-mix(in srgb, ${acc} 11%, transparent); color: ${acc} !important; }
        html.ptp-wkc--outline :is(.ptp-wk__it, .ptp-wk__ti).is-on { box-shadow: inset 0 0 0 1px color-mix(in srgb, ${acc} 45%, transparent); color: var(--text, #ecebe6) !important; }
        html.ptp-wkc--outline .ptp-wk__it.is-on .ptp-wk__ic { color: ${acc}; }
        html.ptp-wkc--rail :is(.ptp-wk__nav, .ptp-wk__toc) { border-left: 1px solid var(--hairline, rgba(255,255,255,.075)); margin-left: 10px; }
        html.ptp-wkc--rail .ptp-wk__nav > .ptp-wk__lab { margin-left: 0; }
        html.ptp-wkc--rail :is(.ptp-wk__it, .ptp-wk__ti) { border-radius: 0; padding-left: 14px; }
        html.ptp-wkc--rail :is(.ptp-wk__it, .ptp-wk__ti).is-on { color: var(--text, #ecebe6) !important; box-shadow: inset 2px 0 0 ${acc}; margin-left: -1px; }
        html.ptp-wkc--rail .ptp-wk__it.is-on .ptp-wk__ic { color: ${acc}; }
        html.ptp-wkc--solid :is(.ptp-wk__it, .ptp-wk__ti).is-on { background: ${acc}; color: #0a0a0a !important; font-weight: 600; }
        html.ptp-wkc--tile .ptp-wk__ic { width: 26px; height: 26px; margin-left: -4px; border-radius: 6px; align-items: center; justify-content: center; }
        html.ptp-wkc--tile .ptp-wk__it.is-on .ptp-wk__ic { background: color-mix(in srgb, ${acc} 16%, transparent); color: ${acc}; }
        html.ptp-wkc--tile :is(.ptp-wk__it, .ptp-wk__ti).is-on { color: var(--text, #ecebe6) !important; }
        html.ptp-wkc--tile .ptp-wk__ti.is-on { box-shadow: inset 2px 0 0 ${acc}; }
        html.ptp-wkc--raised :is(.ptp-wk__it, .ptp-wk__ti).is-on { background: var(--raised, #1d1d1d); color: var(--text, #ecebe6) !important; font-weight: 600; }
        html.ptp-wkc--raised .ptp-wk__it.is-on .ptp-wk__ic { color: ${acc}; }
        html.ptp-wkc--numbered .ptp-wk__ic { display: none; } html.ptp-wkc--numbered .ptp-wk__n { display: inline; }
        html.ptp-wkc--numbered .ptp-wk__nav { padding-left: 14px; }
        html.ptp-wkc--numbered :is(.ptp-wk__it, .ptp-wk__ti).is-on { color: var(--text, #ecebe6) !important; }
        html.ptp-wkc--numbered .ptp-wk__it.is-on .ptp-wk__n { color: ${acc}; }
        html.ptp-wkc--numbered :is(.ptp-wk__it, .ptp-wk__ti).is-on::before { content: ""; position: absolute; left: -10px; top: 50%; width: 8px; height: 1px; background: ${acc}; }
        html.ptp-wkc--numbered .ptp-wk__toc { padding-left: 12px; }
        /* The article */
        .ptp-wk .main-column > .panel > .panel__body { padding: 8px 26px 20px !important; line-height: 1.65; }
        .ptp-wk__h { text-align: left !important; margin: 18px 0 4px; padding-bottom: 8px; border-bottom: 1px solid var(--hairline, rgba(255,255,255,.075)); }
        .ptp-wk__h, .ptp-wk__h * { font-size: 18px !important; font-weight: 650; color: var(--text, #ecebe6) !important; text-decoration: none !important; }
        .ptp-wk .main-column a[name] { scroll-margin-top: 16px; }
        .ptp-wk .main-column :is(.ptp-wk__h, span[class^="bbcode-size"]:has(a[name])) + br + br { display: none; }
        .ptp-wk__rule { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 10px; padding: 14px 0; border-top: 1px solid var(--hairline, rgba(255,255,255,.075)); scroll-margin-top: 16px; }
        .ptp-wk__h + br + br + .ptp-wk__rule, .ptp-wk__h + .ptp-wk__rule { border-top: 0; }
        .ptp-wk__rn a { color: var(--faint, #62615d) !important; font-weight: 600; font-variant-numeric: tabular-nums; text-decoration: none !important; }
        .ptp-wk__rh { margin-bottom: 3px; } .ptp-wk__rh, .ptp-wk__rh * { color: ${acc} !important; font-size: 14px; font-weight: 600; }
        .ptp-wk__rp { color: var(--muted, #9b9a95); font-size: 13.5px; max-width: 900px; }
        .ptp-wk__rp a { color: var(--text, #ecebe6); }
        /* Wiki home */
        html .thin > .ptp-wkh-main { grid-column: 1 / -1 !important; }
        .ptp-wkh-main { float: none !important; width: auto !important; max-width: none !important; margin: 14px 0 0 !important; }
        .ptp-wkh-panel { background: none !important; border: 0 !important; box-shadow: none !important; }
        .ptp-wkh-panel > .panel__body { padding: 0 !important; }
        .ptp-wkh__hero { padding: 26px 28px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 12px; background: color-mix(in srgb, ${acc} 4%, transparent); margin-bottom: 18px; }
        .ptp-wkh__hero h3 { margin: 0 0 6px; font-size: 20px; color: var(--text, #ecebe6); }
        .ptp-wkh__hero p { margin: 0 0 16px; max-width: 900px; color: var(--muted, #9b9a95); line-height: 1.6; }
        .ptp-wkh__find { display: flex; gap: 8px; align-items: center; }
        .ptp-wkh__find .ptp-wk__search { flex: 1; } .ptp-wkh__find input[type="text"] { height: 44px !important; font-size: 15px !important; padding-left: 38px !important; }
        .ptp-wkh__find .ptp-wk__sic { left: 13px; } .ptp-wkh__find .ptp-wk__sic svg { width: 17px; height: 17px; }
        .ptp-wkh__all { height: 44px; display: inline-flex; align-items: center; padding: 0 16px; white-space: nowrap; }
        .ptp-wkh__q .ptp-wk__lab { margin: 0 0 10px; }
        .ptp-wkh__steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 8px; }
        .ptp-wkh__step { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; color: var(--muted, #9b9a95); font-size: 13px; line-height: 1.5; }
        .ptp-wkh__step a { color: var(--text, #ecebe6); font-weight: 600; }
        .ptp-wkh__num { flex: none; width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: color-mix(in srgb, ${acc} 12%, transparent); color: ${acc}; font-weight: 700; font-size: 13px; }
        .ptp-wkh__sh { display: flex; align-items: center; gap: 12px; margin: 24px 0 12px; } .ptp-wkh__sh h3 { margin: 0; font-size: 16px; color: var(--text, #ecebe6); white-space: nowrap; }
        .ptp-wkh__ln { flex: 1; height: 1px; background: var(--hairline, rgba(255,255,255,.075)); }
        /* Grid: cards in even rows, every card in a row as tall as the tallest */
        .ptp-wkh--grid .ptp-wkh__groups { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 12px; }
        .ptp-wkh--grid .ptp-wkh__g { margin: 0; }
        /* Rows: one card per topic, a row per group: the group on the left, its links in columns on the right */
        .ptp-wkh--rows .ptp-wkh__groups, .ptp-wkh--chips .ptp-wkh__groups { border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; background: rgba(255,255,255,.015); overflow: hidden; }
        .ptp-wkh--rows .ptp-wkh__g, .ptp-wkh--chips .ptp-wkh__g { display: grid; grid-template-columns: 250px minmax(0, 1fr); margin: 0; border: 0; border-radius: 0; background: none; border-top: 1px solid var(--hairline, rgba(255,255,255,.075)); }
        .ptp-wkh--rows .ptp-wkh__g:first-child, .ptp-wkh--chips .ptp-wkh__g:first-child { border-top: 0; }
        .ptp-wkh--rows .ptp-wkh__gh, .ptp-wkh--chips .ptp-wkh__gh { align-items: flex-start; padding: 14px 16px; border: 0; border-right: 1px solid var(--hairline, rgba(255,255,255,.075)); }
        .ptp-wkh--rows .ptp-wkh__gh small, .ptp-wkh--chips .ptp-wkh__gh small { margin-top: 1px; }
        :is(.ptp-wkh--rows, .ptp-wkh--chips) .ptp-wkh__gh > span { margin-top: 2px; }
        .ptp-wkh--rows .ptp-wkh__links { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 2px 24px; align-content: center; padding: 10px 16px; }
        .ptp-wkh--rows .ptp-wkh__l { padding: 4px 0; }
        /* Chips: each link a small chip that wraps */
        .ptp-wkh--chips .ptp-wkh__links { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 16px; }
        .ptp-wkh--chips .ptp-wkh__l { padding: 0; }
        .ptp-wkh--chips .ptp-wkh__l a { display: inline-flex; align-items: center; min-height: 28px; padding: 4px 10px; border: 1px solid var(--border-strong, #333); border-radius: 6px; background: var(--raised, #181818); }
        .ptp-wkh--chips .ptp-wkh__l a:hover { border-color: ${acc}; }
        @media (max-width: 900px) { :is(.ptp-wkh--rows, .ptp-wkh--chips) .ptp-wkh__g { grid-template-columns: minmax(0, 1fr); } :is(.ptp-wkh--rows, .ptp-wkh--chips) .ptp-wkh__gh { border-right: 0; padding-bottom: 0; } }
        .ptp-wkh__g { break-inside: avoid; margin-bottom: 12px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; background: rgba(255,255,255,.015); overflow: hidden; }
        .ptp-wkh__gh { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid var(--hairline, rgba(255,255,255,.075)); }
        .ptp-wkh__gh > span { display: inline-flex; color: ${acc}; } .ptp-wkh__gh svg { width: 15px; height: 15px; }
        .ptp-wkh__gh b { font-size: 13.5px; color: var(--text, #ecebe6); } .ptp-wkh__gh small { margin-left: auto; color: var(--faint, #62615d); font-size: 12px; }
        .ptp-wkh__links { padding: 6px 0; }
        /* Index: the topic list on the left, the articles on the right in even columns */
        .ptp-wkh--index { display: grid; grid-template-columns: 284px minmax(0, 1fr); gap: 24px; align-items: start; }
        .ptp-wkh__rail { padding-top: 2px; }
        .ptp-wkh__rail .ptp-wk__lab { margin: 16px 10px 6px; } .ptp-wkh__rail .ptp-wk__lab:first-child { margin-top: 0; }
        .ptp-wkh__rail .ptp-wk__it { min-height: 32px; padding: 5px 10px; }
        .ptp-wkh__rail .ptp-wk__it:not(.is-on) .ptp-wk__ic { color: var(--faint, #62615d); }
        .ptp-wkh__rn { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ptp-wkh__rail small { margin-left: auto; padding-left: 8px; color: var(--faint, #62615d); font-size: 11.5px; font-variant-numeric: tabular-nums; }
        .ptp-wkh__body { min-width: 0; }
        .ptp-wkh--index .ptp-wkh__hero { margin: 0 0 10px; padding: 0; border: 0; border-radius: 0; background: none; }
        .ptp-wkh--index .ptp-wkh__find input[type="text"] { height: 38px !important; font-size: 13.5px !important; padding-left: 34px !important; }
        .ptp-wkh--index .ptp-wkh__find .ptp-wk__sic { left: 11px; } .ptp-wkh--index .ptp-wkh__find .ptp-wk__sic svg { width: 15px; height: 15px; }
        .ptp-wkh--index .ptp-wkh__all { height: 38px; }
        .ptp-wkh--index .ptp-wkh__q { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; padding: 9px 12px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 8px; background: rgba(255,255,255,.012); }
        .ptp-wkh--index .ptp-wkh__q .ptp-wk__lab { margin: 0 4px 0 0; }
        .ptp-wkh--index .ptp-wkh__steps { display: flex; flex-wrap: wrap; gap: 6px 20px; margin: 0; }
        .ptp-wkh--index .ptp-wkh__step { align-items: center; gap: 8px; padding: 0; border: 0; border-radius: 0; font-size: 12.5px; line-height: 1.45; }
        .ptp-wkh--index .ptp-wkh__num { width: 20px; height: 20px; border-radius: 5px; font-size: 11px; }
        .ptp-wkh--index .ptp-wkh__sh { margin: 24px 0 10px; }
        .ptp-wkh--index .ptp-wkh__g { scroll-margin-top: 16px; }
        .ptp-wkh--index .ptp-wkh__gh small { font-size: 11.5px; }
        .ptp-wkh--index .ptp-wkh__links { columns: 3 260px; column-gap: 28px; padding: 10px 16px 12px; }
        .ptp-wkh--index .ptp-wkh__l { break-inside: avoid; padding: 4px 0; }
        @media (max-width: 900px) { .ptp-wkh--index { grid-template-columns: minmax(0, 1fr); } .ptp-wkh__rail { display: none; } }
        .ptp-wkh__l { padding: 5px 14px; color: var(--faint, #62615d); font-size: 12.5px; line-height: 1.45; }
        .ptp-wkh__l a { color: var(--muted, #9b9a95); } .ptp-wkh__l a:hover { color: var(--text, #ecebe6); }
        @media (max-width: 1300px) { .ptp-wk { grid-template-columns: 210px minmax(0, 1fr); } .ptp-wk.is-two { grid-template-columns: minmax(0, 1fr); } .ptp-wk__side { grid-column: 1 / -1; position: static; max-height: none; flex-direction: row; flex-wrap: wrap; } .ptp-wk__side > * { flex: 1 1 260px; } .ptp-wkh__steps { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 800px) { .ptp-wk { grid-template-columns: minmax(0, 1fr); } .ptp-wk__nav { position: static; max-height: none; flex-direction: row; flex-wrap: wrap; } .ptp-wk__nav > .ptp-wk__lab { flex-basis: 100%; } .ptp-wkh__steps { grid-template-columns: minmax(0, 1fr); } .ptp-wkh__find { flex-wrap: wrap; } .ptp-wk .main-column > .panel > .panel__body { padding: 6px 14px 16px !important; } }
      `));
    }
  });

  // Random Movie: while random mode is on, PTP puts a Random / Toggle Filter / Close bar in the corner of every movie page
  safe(function noirRandom() {
    if (CONFIG.randomPanel === 'ptp') return;
    const pop = $('#random-movie-popup');
    if (!pop || $('.ptp-rnd', pop)) return;
    const press = (cls) => $(cls, pop)?.click();
    const form = $('#random-search-form-container', pop);
    const dice = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r=".9" fill="currentColor"/><circle cx="15.5" cy="8.5" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="8.5" cy="15.5" r=".9" fill="currentColor"/><circle cx="15.5" cy="15.5" r=".9" fill="currentColor"/></svg>';
    const item = (icon, label, cls, extra = '') => h(`button.ptp-rnd__item${extra}`, { type: 'button', onclick: () => press(cls) }, h('span', { innerHTML: icon }), label);
    const filterBtn = item(NSVG('sliders'), 'Filter', '.js-random-movie__show-toggle-form');
    const menu = h('div.ptp-rnd__menu', { role: 'menu' },
      item(dice, 'Next Random Movie', '.js-random-movie__random', '.is-main'), filterBtn, item(NSVG('x'), 'Turn Off Random Mode', '.js-random-movie__stop'));
    const main = h('button.ptp-rnd__dice', { type: 'button', title: 'Next Random Movie', 'aria-label': 'Next Random Movie', innerHTML: dice, onclick: () => press('.js-random-movie__random') });
    $('.qtip-content', pop)?.prepend(h('div.ptp-rnd', {}, menu, main));
    // Keep the Filter item in step with whether PTP's filter is showing
    const sync = () => { const open = form && !form.classList.contains('hidden'); pop.classList.toggle('ptp-rnd-open', !!open); filterBtn.lastChild.textContent = open ? 'Hide Filter' : 'Filter'; };
    if (form) new MutationObserver(sync).observe(form, { attributes: true, attributeFilter: ['class'] });
    sync();
    // Their placeholder hints, shorter so they fit
    const hint = { imdbrating: 'IMDb ≥', imdbvotes: 'IMDb Votes ≥', ptprating: 'PTP ≥', ptpvotes: 'PTP Votes ≥', mcrating: 'MC ≥', rtrating: 'RT ≥', taglist: 'Tags', countries: 'Countries', searchstr: 'Movie Name', artistname: 'Director', language: 'Language', year: 'Year', runtime: 'Runtime' };
    for (const [n, t] of Object.entries(hint)) { const el = $(`[name="${n}"]`, pop); if (el) el.placeholder = t; }
    const acc = 'var(--accent, #c8a96a)', line = 'var(--border-strong, #2c2c2c)';
    document.head.append(h('style', { id: 'ptp-noir-random' }, `
      html #random-movie-popup.qtip { left: 22px !important; right: auto !important; bottom: 22px !important; top: auto !important; max-width: none !important; width: auto !important;
        padding: 0 !important; border: 0 !important; background: none !important; box-shadow: none !important; overflow: visible !important; }
      html #random-movie-popup .qtip-content { padding: 0 !important; overflow: visible !important; background: none !important; display: flex; flex-direction: column-reverse; align-items: flex-start; gap: 10px; }
      html #random-movie-popup #random-action-bar { display: none !important; }
      .ptp-rnd { position: relative; }
      .ptp-rnd__dice { display: grid; place-items: center; width: 44px; height: 44px; padding: 0 !important; border: 1px solid ${line} !important; border-radius: 50% !important;
        background: rgba(22,22,22,.92) !important; color: ${acc} !important; box-shadow: 0 10px 24px rgba(0,0,0,.45) !important; cursor: pointer; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
      .ptp-rnd__dice svg { width: 20px; height: 20px; transition: transform .35s cubic-bezier(.2,.7,.2,1); }
      .ptp-rnd__dice:hover svg { transform: rotate(90deg); }
      .ptp-rnd__dice:hover, .ptp-rnd__dice:focus-visible { border-color: ${acc} !important; }
      .ptp-rnd__menu { position: absolute; left: 0; bottom: calc(100% + 8px); display: flex; flex-direction: column; gap: 2px; min-width: 210px; padding: 5px; border: 1px solid ${line}; border-radius: 10px;
        background: #151515; box-shadow: 0 14px 30px rgba(0,0,0,.5); opacity: 0; visibility: hidden; transform: translateY(4px); transition: opacity .15s, transform .15s, visibility .15s; }
      .ptp-rnd::before { content: ""; position: absolute; left: 0; right: -20px; bottom: 100%; height: 12px; }
      .ptp-rnd:is(:hover, :has(:focus-visible)) .ptp-rnd__menu { opacity: 1; visibility: visible; transform: none; }
      .ptp-rnd__item { display: flex !important; align-items: center; gap: 9px; height: 34px !important; padding: 0 10px !important; border: 0 !important; border-radius: 6px !important; background: none !important; justify-content: flex-start !important;
        color: var(--muted, #9b9a95) !important; font: 500 13px var(--font, Inter, sans-serif) !important; letter-spacing: 0 !important; text-align: left; white-space: nowrap; cursor: pointer; }
      .ptp-rnd__item > span { display: inline-flex; } .ptp-rnd__item svg { width: 15px; height: 15px; }
      .ptp-rnd__item:hover, .ptp-rnd__item:focus-visible { background: var(--raised, #1d1d1d) !important; color: var(--text, #ecebe6) !important; }
      .ptp-rnd__item.is-main { color: ${acc} !important; }
      /* The filter, as a card above the dice */
      html #random-movie-popup #random-search-form-container:not(.hidden) { display: block; width: min(560px, calc(100vw - 44px)); max-height: calc(100vh - 110px); overflow-y: auto; padding: 14px 16px;
        border: 1px solid ${line}; border-radius: 12px; background: #151515; box-shadow: 0 14px 30px rgba(0,0,0,.5); box-sizing: border-box; }
      #random-search-form-container .filter_torrents { margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; max-width: none !important; }
      #random-search-form-container .grid:not(.hidden) { display: flex !important; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 8px !important; }
      #random-search-form-container .grid__item { flex: 1 1 0; min-width: 0; width: auto !important; margin: 0 !important; padding: 0 !important; float: none !important; }
      #random-search-form-container .grid__item:empty { display: none !important; }
      #random-search-form-container .grid__item:has(> .form__radio-label) { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 4px; }
      #random-search-form-container .grid__item:has(> .grid) { flex: 1.3 1 0; } #random-search-form-container .grid__item > .grid { margin: 0 !important; flex-wrap: nowrap; }
      #random-search-form-container :is(input[type="text"], select) { width: 100% !important; height: 34px !important; margin: 0 !important; box-sizing: border-box; font-size: 13px !important; }
      #random-search-form-container .form__radio-label { display: inline-flex; align-items: center; gap: 5px; margin: 0 6px 0 0 !important; color: var(--muted, #9b9a95); font-size: 12.5px; white-space: nowrap; }
      #random-search-form-container a.form__input { display: inline-flex; align-items: center; height: 26px; padding: 0 8px; border: 1px solid ${line}; border-radius: 5px; color: var(--muted, #9b9a95); font-size: 12px; text-decoration: none; }
      #random-search-form-container #taglist:not(.hidden) td { padding: 2px 6px 2px 0; font-size: 12px; }
      #random-search-form-container ul.list { display: flex !important; flex-wrap: wrap; gap: 6px; margin: 4px 0 10px !important; padding: 0 !important; }
      #random-search-form-container ul.list > li { margin: 0 !important; padding: 0 !important; width: auto !important; }
      #random-search-form-container ul.list label { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border: 1px solid ${line}; border-radius: 6px; background: var(--raised, #181818);
        color: var(--muted, #9b9a95); font-size: 12.5px; cursor: pointer; white-space: nowrap; }
      #random-search-form-container ul.list label > input { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; max-height: 1px !important; margin: 0 !important; padding: 0 !important; }
      #random-search-form-container ul.list label:has(input:focus-visible) { outline: 2px solid ${acc}; outline-offset: 1px; }
      #random-search-form-container ul.list label:has(input:checked) { border-color: color-mix(in srgb, ${acc} 45%, transparent); color: ${acc}; background: color-mix(in srgb, ${acc} 10%, transparent); }
      #random-search-form-container .search-form__footer { margin: 0 !important; padding: 10px 0 0 !important; border-top: 1px solid var(--hairline, rgba(255,255,255,.075)); }
      #random-search-form-container .search-form__footer .grid { margin: 0 !important; }
      #random-search-form-container .search-form__footer__results { color: var(--faint, #62615d); font-size: 12px; white-space: nowrap; }
      #random-search-form-container .search-form__footer .grid__item:last-child { display: flex; gap: 8px; justify-content: flex-end; }
      #random-search-form-container .search-form__footer select { width: auto !important; }
    `));
  });

  // Staff roles shown after a name, e.g. "(Administrator)", become small brass pills, each role with its own icon
  safe(function noirRoles() {
    if (CLASSIC_ICONS) return;
    const ROLES = [[/^producer$/i, 'sparkle'], [/^administrator$/i, 'star'], [/^senior developer$/i, 'wrench'], [/^developers?$/i, 'code'],
      [/^(senior )?moderators?$/i, 'shield'], [/^first line support$/i, 'lifebuoy'], [/^gp review( team)?$/i, 'medal'], [/^checkers?$/i, 'check-circle']];
    const iconOf = (name) => (ROLES.find(([re]) => re.test(name)) || [])[1];
    const pill = (name, ic) => h('span.ptp-role', { title: name }, h('span.ptp-role__i', { innerHTML: NSVG(ic) }), name);
    const scan = () => {
      for (const host of $$('.forum-post__heading strong, .forum-post__heading, .ptp-cm__who')) {
        for (const n of [...host.childNodes]) {
          if (n.nodeType !== 3 || !n.textContent.includes('(')) continue;
          const m = n.textContent.match(/\(([A-Za-z ]{4,24})\)/);
          const ic = m && iconOf(m[1].trim());
          if (!ic) continue;
          const [a, b] = [n.textContent.slice(0, m.index), n.textContent.slice(m.index + m[0].length)];
          n.replaceWith(a, pill(m[1].trim(), ic), b);
        }
      }
      for (const r of $$('.ptp-cm__rank:not(.ptp-role)')) {
        const name = r.textContent.replace(/[()]/g, '').trim(), ic = iconOf(name);
        if (ic) r.replaceWith(pill(name, ic));
      }
    };
    document.head.append(h('style', { id: 'ptp-noir-roles' }, `
      .ptp-role { display: inline-flex; align-items: center; gap: 4px; height: 20px; margin: 0 2px 0 4px; padding: 0 7px; vertical-align: middle;
        border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 40%, transparent); border-radius: 5px; background: color-mix(in srgb, var(--accent, #c8a96a) 7%, transparent);
        color: var(--accent, #c8a96a); font-size: 11px; font-weight: 600; letter-spacing: 0; text-transform: none; white-space: nowrap; line-height: 1; }
      .ptp-role__i { display: inline-flex; } .ptp-role__i svg { width: 12px; height: 12px; }
    `));
    scan();
    onPageChange(scan);
  });

  // Small consistency fixes for text PTP writes itself
  safe(function noirPolish() {
    const path = location.pathname, q = new URLSearchParams(location.search);
    // Tab rows PTP separates with a typed "|" get the same separator as the Upcoming panel's tabs
    for (const a of $$('#content a.simple-tabs__link')) {
      const n = a.nextSibling;
      if (n?.nodeType === 3 && /^\s*\|\s*$/.test(n.textContent) && n.nextSibling?.matches?.('a.simple-tabs__link')) n.replaceWith(h('span.ptp-up-tabsep', { 'aria-hidden': 'true' }, '|'));
    }
    // "[Sticky]" and "[Locked]" typed in brackets become small tags
    if (path === '/forums.php') {
      for (const el of $$('#content :is(strong, b)')) {
        const m = !el.children.length && !el.closest('.forum-post__bodyguard, .bbcode') && el.textContent.trim().match(/^\[(sticky|locked|poll)\]$/i);
        if (m) { el.textContent = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(); el.classList.add('ptp-ftag'); }
      }
    }
    // Page headings PTP writes in lower case ("Browse collections", "Friends list") get the capitals every other label has
    const ownWords = (/^\/(torrents|collages|artist)\.php$/.test(path) && q.has('id')) || /^\/(wiki|forums)\.php$/.test(path)
      || (path === '/requests.php' && q.get('action') === 'view') || (path === '/user.php' && q.has('id') && !q.has('action')) || q.get('action') === 'viewconv';
    if (!ownWords) {
      for (const t of $$('#content h2.page__title:not(.ptp-crumbs)')) {
        for (const n of t.childNodes) {
          // A word ending in 's at the start is a member's name ("name's seeding torrents"): its spelling is theirs
          if (n.nodeType === 3 && /\p{Ll}/u.test(n.textContent)) n.textContent = n.textContent.replace(/(^|[\s(/-])(\p{Ll})(?!\S*['\u2019]s(\s|$))/gu, (m, a, b) => a + b.toUpperCase());
        }
      }
    }
    // A person's photo that fails to load leaves a broken-image mark in an otherwise empty card: the card goes instead
    if (path === '/artist.php') {
      for (const img of $$('#content .sidebar img.sidebar-cover-image')) {
        const drop = () => { const box = img.closest('.panel'); const only = box && $$('.panel__body > *', box).length === 1; (only ? box : img).style.setProperty('display', 'none', 'important'); };
        if (img.complete && !img.naturalWidth) drop(); else img.addEventListener('error', drop, { once: true });
      }
    }
  });

  // Side lists: tag lists become chips with their counts
  safe(function noirSideLists() {
    const SHORT = { 'imdb watchlist import': 'Import Watchlist', 'remove seen movies': 'Remove Seen', 'remove snatched movies': 'Remove Snatched', 'remove uploaded movies': 'Remove Uploaded', 'export as csv': 'Export CSV' };
    const scan = () => {
      for (const ol of $$('.sidebar ol.list--max-count99:not(.ptp-sl)')) {
        ol.classList.add('ptp-sl', ol.querySelector('a.js-tag-link') ? 'ptp-sl--chips' : 'ptp-sl--rank');
        for (const li of $$(':scope > li', ol)) {
          const a = $(':scope > a', li);
          const m = li.textContent.match(/\(([\d,]+)\)\s*$/);
          if (a && m) li.replaceChildren(a, h('span.ptp-sl__n', {}, m[1]));
        }
      }
      if (location.pathname !== '/bookmarks.php') return;
      for (const ul of $$('.sidebar .panel__body > ul.list:not(.ptp-sl-stats)')) {
        const lis = $$(':scope > li', ul);
        const stats = lis.filter((li) => /^[^:]{2,24}:\s*[\d,.]+\s*$/.test(li.textContent.trim()));
        if (stats.length < 2) continue;
        ul.classList.add('ptp-sl-stats');
        const tiles = h('div.ptp-sl-tiles', {}, stats.map((li) => { const [k, v] = li.textContent.split(':'); li.remove(); return h('div.ptp-sl-tile', {}, h('span', {}, k.trim()), h('b', {}, v.trim())); }));
        const menu = h('div.ptp-sl-menu');
        for (const li of $$(':scope > li', ul)) {
          const a = $(':scope > a', li);
          if (a) { const l = $('.ptp-lchip__l', a); const full = (l || a).textContent.trim(); const s = SHORT[full.toLowerCase()]; if (s) { (l || a).textContent = s; a.title = full; } menu.append(a); }
          li.remove();
        }
        ul.replaceWith(tiles, menu);
      }
    };
    document.head.append(h('style', { id: 'ptp-noir-sidelists' }, `
      ol.ptp-sl--chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 !important; list-style: none; }
      ol.ptp-sl--chips > li { display: inline-flex !important; align-items: center; gap: 6px; height: 24px; padding: 0 8px !important; border: 1px solid var(--border-strong, #333); border-radius: 6px; background: var(--raised, #181818); font-size: 12px; }
      ol.ptp-sl--chips > li::marker { content: none; }
      ol.ptp-sl--chips > li a { color: var(--text, #ecebe6); }
      ol.ptp-sl--chips > li:hover { border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent); }
      .ptp-sl__n { color: var(--faint, #62615d); font-variant-numeric: tabular-nums; }
      ol.ptp-sl--rank { padding: 0 !important; list-style: none; counter-reset: ptp-sl; }
      ol.ptp-sl--rank > li { display: grid !important; grid-template-columns: 22px minmax(0, 1fr) auto; align-items: center; padding: 5px 0 !important; border-top: 1px solid var(--hairline, rgba(255,255,255,.075)); counter-increment: ptp-sl; }
      ol.ptp-sl--rank > li:first-child { border-top: 0; }
      ol.ptp-sl--rank > li::before { content: counter(ptp-sl); color: var(--faint, #62615d); font-size: 12px; }
      ol.ptp-sl--rank > li a { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      ol.ptp-sl--rank .ptp-sl__n { color: var(--muted, #9b9a95); }
      .ptp-sl-tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .ptp-sl-tile { padding: 10px 12px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 6px; }
      .ptp-sl-tile span { display: block; font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); }
      .ptp-sl-tile b { display: block; font-size: 18px; font-weight: 600; color: var(--text, #ecebe6); }
      .ptp-sl-menu { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
      .ptp-sl-menu > a.ptp-lchip { width: 100%; min-width: 0; margin: 0 !important; justify-content: flex-start; overflow: hidden; }
      .ptp-sl-menu > a.ptp-lchip .ptp-lchip__l { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    `));
    scan();
    onPageChange(scan);
  });

  // Bonus Points: one band with your balance, About / Rates and Send Points (opens a one-line form in the band), then the shops as three short columns
  safe(function noirBonus() {
    if (location.pathname !== '/bonus.php' || /[?&](store|action)=/.test(location.search)) return;
    const boxes = $$('#bp_send');
    const send = boxes.find((b) => b.matches('.panel')), shopBox = boxes.find((b) => b.querySelector('table'));
    if (!send || !shopBox || $('.ptp-bal')) return;
    const ICON = { invites: 'person', upload: 'tray-up', points: 'rotate-ccw', title: 'tag', hats: 'sparkle', freeleech: 'gift', freeleech2: 'gift', features: 'lock', profilefilm: 'film', requests: 'megaphone' };
    const GROUP = { invites: 'Account', title: 'Account', features: 'Account', profilefilm: 'Account', upload: 'Ratio', points: 'Ratio', freeleech: 'Community', freeleech2: 'Community', requests: 'Community', hats: 'Community' };
    const groups = {};
    for (const tr of $$('tbody tr', shopBox)) {
      const a = $('a', tr); if (!a) continue;
      const store = (a.getAttribute('href').match(/store=([\w-]+)/) || [])[1] || '';
      const desc = (tr.cells[1]?.textContent || '').trim().replace(/^use your (points|upload) to /i, '').replace(/^./, (c) => c.toUpperCase());
      a.textContent = a.textContent.trim().replace(/^purchase\s+/i, '');
      a.classList.add('ptp-shop__a');
      const card = h('div.ptp-shop', {}, h('span.ptp-shop__i', { innerHTML: NSVG(ICON[store] || 'gift') }), a, h('p', {}, desc ? desc + '.' : ''),
        h('span.ptp-shop__arr', { innerHTML: NSVG('chevron-down') }));
      (groups[GROUP[store] || 'More'] ||= []).push(card);
    }
    // Send form: one line, shown when you press Send Points
    const form = $('form', send);
    const f = (n) => $(`[name="${n}"]`, form);
    const target = f('target'), amount = f('amount'), msg = f('message'), anon = f('anonymous'), submit = $('input[type="submit"]', form);
    for (const [el, t] of [[target, 'Username Or Profile Link'], [amount, 'Amount'], [msg, 'Message (Optional)']]) if (el) el.placeholder = t;
    if (anon) { anon.id ||= 'ptp-bp-anon'; for (const l of $$('.form__checkbox-label', form)) l.remove(); }
    if (submit) submit.value = 'Send';
    const line = h('div.ptp-bal__send', {}, target, amount, msg, anon ? h('label.ptp-bal__anon', { htmlFor: anon.id }, anon, 'Anonymous') : '', submit);
    for (const g of $$(':scope > .grid, :scope > .generic-form__footer', form)) g.remove();
    form.append(line);
    form.hidden = true;
    const bal = ($('#nav_bonus')?.textContent.match(/[\d,]+/) || [''])[0];
    const links = $('#content .thin > .linkbox, #content > .linkbox');
    const toggle = h('button.ptp-bal__toggle', { type: 'button', 'aria-expanded': 'false', onclick: () => {
      form.hidden = !form.hidden; toggle.setAttribute('aria-expanded', String(!form.hidden)); toggle.classList.toggle('is-on', !form.hidden); if (!form.hidden) target?.focus();
    } }, h('span', { innerHTML: NSVG('envelope') }), 'Send Points');
    const bar = h('div.ptp-bal', {}, h('div.ptp-bal__n', {}, h('span', {}, 'Your Points'), h('b', {}, bal || '—')), h('span.ptp-bal__sp'), links || '', toggle, form);
    const cols = h('div.ptp-shopcols', {}, ['Account', 'Ratio', 'Community', 'More'].filter((g) => groups[g]).map((g) => h('div.ptp-shopcol', {}, h('div.ptp-shops__h', {}, h('span', {}, g), h('i')), h('div.ptp-shops', {}, groups[g]))));
    send.before(bar, cols);
    send.style.setProperty('display', 'none', 'important');
    shopBox.style.setProperty('display', 'none', 'important');
    document.head.append(h('style', { id: 'ptp-noir-bonus' }, `
      .ptp-bal { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 10px; margin: 0; padding: 14px 20px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px;
        background: color-mix(in srgb, var(--accent, #c8a96a) 4%, transparent); }
      .ptp-bal__n span { display: block; font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); }
      .ptp-bal__n b { display: block; font-size: 28px; font-weight: 700; line-height: 1.1; color: var(--text, #ecebe6); font-variant-numeric: tabular-nums; }
      .ptp-bal__sp { flex: 1; }
      .ptp-bal > .linkbox { margin: 0; padding: 0; gap: 6px; }
      .ptp-bal__toggle { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent); border-radius: 6px;
        background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); color: var(--accent, #c8a96a); font-size: 12.5px; cursor: pointer; }
      .ptp-bal__toggle span { display: inline-flex; } .ptp-bal__toggle svg { width: 14px; height: 14px; }
      .ptp-bal__toggle.is-on { background: var(--accent, #c8a96a); color: #0a0a0a; }
      .ptp-bal > form { flex: 1 1 100%; margin: 4px 0 0; padding-top: 14px; border-top: 1px solid var(--hairline, rgba(255,255,255,.075)); }
      .ptp-bal > form[hidden] { display: none !important; }
      .ptp-bal__send { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .ptp-bal__send > input[name="target"] { flex: 2 1 220px; width: auto !important; margin: 0; }
      .ptp-bal__send > input[name="amount"] { flex: 0 1 140px; width: auto !important; margin: 0; }
      .ptp-bal__send > textarea[name="message"] { flex: 2 1 220px; width: auto !important; height: 36px !important; min-height: 36px; margin: 0; resize: none; padding-top: 8px; }
      .ptp-bal__anon { display: inline-flex; align-items: center; gap: 8px; color: var(--muted, #9b9a95); white-space: nowrap; }
      .ptp-bal__send > input[type="submit"] { height: 36px; padding: 0 18px; margin: 0; background: var(--accent, #c8a96a) !important; border-color: var(--accent, #c8a96a) !important; color: #0a0a0a !important; }
      .ptp-shopcols { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 14px 18px; align-items: start; margin-top: 16px; }
      .ptp-shops__h { display: flex; align-items: center; gap: 12px; margin: 0 0 8px; }
      .ptp-shops__h span { font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); }
      .ptp-shops__h i { flex: 1; height: 1px; background: var(--hairline, rgba(255,255,255,.075)); }
      .ptp-shops { display: grid; gap: 8px; }
      .ptp-shop { position: relative; display: grid; grid-template-columns: 36px minmax(0, 1fr) 16px; grid-template-areas: "i a arr" "i p arr"; align-items: center; gap: 1px 12px; padding: 10px 14px;
        border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; background: rgba(255,255,255,.015); transition: border-color .15s, background-color .15s; }
      .ptp-shop:hover { border-color: color-mix(in srgb, var(--accent, #c8a96a) 40%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 4%, transparent); }
      .ptp-shop__i { grid-area: i; display: grid; place-content: center; width: 36px; height: 36px; border-radius: 9px; background: color-mix(in srgb, var(--accent, #c8a96a) 12%, transparent); color: var(--accent, #c8a96a); }
      .ptp-shop__i svg { width: 18px; height: 18px; }
      a.ptp-shop__a { grid-area: a; align-self: end; font-size: 14.5px; font-weight: 600; line-height: 1.3; color: var(--text, #ecebe6) !important; }
      a.ptp-shop__a::after { content: ""; position: absolute; inset: 0; border-radius: 10px; }
      .ptp-shop p { grid-area: p; align-self: start; margin: 0; overflow: hidden; color: var(--muted, #9b9a95); font-size: 12.5px; line-height: 1.35; white-space: nowrap; text-overflow: ellipsis; }
      .ptp-shop__arr { grid-area: arr; display: inline-flex; color: var(--faint, #62615d); } .ptp-shop__arr svg { width: 16px; height: 16px; transform: rotate(-90deg); }
      .ptp-shop:hover .ptp-shop__arr { color: var(--accent, #c8a96a); }
      @media (max-width: 560px) { .ptp-bal__sp { display: none; } }
    `));
  });

  // Bonus shops with packs (Upload, Points, Invites…): each pack becomes a card with what you get
  safe(function noirBonusShop() {
    if (location.pathname !== '/bonus.php' || !/[?&]store=/.test(location.search)) return;
    const cap = (t) => t.replace(/(^|\s)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
    for (const t of $$('#content table')) {
      if (t.dataset.ptpPacks) continue;
      if (/^hat$/i.test(($('thead th, tr:first-child th', t)?.textContent || '').trim())) {
        // Party hats: PTP only shows the picture in a tooltip. Each hat becomes a card with its picture, price and Buy
        t.dataset.ptpPacks = '1';
        const have = parseInt(($('#nav_bonus')?.textContent.match(/[\d,]+/) || ['0'])[0].replace(/,/g, ''), 10) || 0;
        const hats = $$('tbody tr', t).filter((tr) => tr.cells.length >= 3).map((tr) => {
          const id = $('span[id]', tr.cells[0])?.id || tr.cells[0].textContent.trim();
          const pic = ($('script', tr)?.textContent.match(/<img src=\\?["']([^"'\\]+)/) || [])[1] || `static/common/avatars/${encodeURIComponent(id)}.png`;
          const name = cap(id.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/[_-]+/g, ' '));
          const price = tr.cells[1].textContent.trim(), link = $('a', tr.cells[2]), why = tr.cells[2].textContent.trim();
          const pts = /point/i.test(price) ? parseInt(price.replace(/[^\d]/g, ''), 10) : 0, short = !!(link && pts && have && pts > have);
          let foot;
          if (link) {
            foot = h('a.ptp-pack__buy', { href: link.href }, 'Buy');
            if (short) { foot.classList.add('is-off'); foot.addEventListener('click', (e) => e.preventDefault()); foot.title = 'Not Enough Points'; }
          } else foot = h('span.ptp-hat__in' + (/included/i.test(why) ? '.is-have' : ''), { title: why }, /included/i.test(why) ? 'Included' : 'Earned Only');
          return h('div.ptp-hat' + (short ? '.is-off' : ''), {}, h('div.ptp-hat__pic', {}, h('img', { src: pic, alt: '', loading: 'lazy' })),
            h('div.ptp-hat__n', {}, name), h('div.ptp-hat__c', {}, link ? cap(price) : /free/i.test(price) ? 'Free' : 'Not For Sale'), foot);
        });
        t.before(h('div.ptp-packs.ptp-packs--hats', {}, hats));
        t.style.setProperty('display', 'none', 'important');
        continue;
      }
      const rows = $$('tbody tr', t).filter((tr) => tr.cells.length >= 3 && /purchase/i.test(tr.cells[tr.cells.length - 1].textContent) && $('a', tr.cells[tr.cells.length - 1]));
      if (rows.length < 2) continue;
      t.dataset.ptpPacks = '1';
      const heads = $$('thead th, tr:first-child th', t).map((th) => th.textContent.trim());
      const balance = parseInt(($('#nav_bonus')?.textContent.match(/[\d,]+/) || ['0'])[0].replace(/,/g, ''), 10) || 0;
      const cards = rows.map((tr) => {
        const get = cap(tr.cells[0].textContent.trim());
        let cost = tr.cells[1].textContent.trim();
        if (/^[\d,.]+$/.test(cost)) cost += ' ' + (heads[1] || 'Points');
        cost = cap(cost);
        const pts = /point/i.test(cost) ? parseInt(cost.replace(/[^\d]/g, ''), 10) : 0;
        const short = pts && balance && pts > balance;
        const m = get.match(/^([\d,.]+)\s*(.*)$/);
        if (m && /^\d{4,}$/.test(m[1])) m[1] = Number(m[1]).toLocaleString('en-US');   // 2300000 → 2,300,000
        const buy = h('a.ptp-pack__buy', { href: $('a', tr.cells[tr.cells.length - 1]).href }, 'Buy');
        if (short) { buy.classList.add('is-off'); buy.addEventListener('click', (e) => e.preventDefault()); buy.title = 'Not Enough Points'; }
        return h('div.ptp-pack' + (short ? '.is-off' : ''), {}, h('span.ptp-pack__k', {}, 'You Get'),
          h('div.ptp-pack__get', {}, m ? [m[1], h('small', {}, m[2])] : get), h('div.ptp-pack__cost', {}, 'Costs ' + cost), buy);
      });
      t.before(h('div.ptp-packs', { style: `--n:${cards.length}` }, cards));
      t.style.setProperty('display', 'none', 'important');   // The cards replace it; the table stays in the page, unseen
    }
    document.head.append(h('style', { id: 'ptp-noir-bonus-shop' }, `
      .ptp-packs { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); gap: 10px; margin: 0 0 12px; }
      @media (max-width: 1300px) { .ptp-packs { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); } }
      .ptp-packs.ptp-packs--hats { grid-template-columns: repeat(auto-fill, minmax(176px, 1fr)); }
      .ptp-hat { display: flex; flex-direction: column; gap: 4px; padding: 12px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; background: rgba(255,255,255,.015); transition: border-color .15s; }
      .ptp-hat:hover { border-color: color-mix(in srgb, var(--accent, #c8a96a) 40%, transparent); }
      .ptp-hat__pic { display: flex; align-items: center; justify-content: center; height: 104px; margin-bottom: 8px; border-radius: 6px; background: color-mix(in srgb, var(--text, #ecebe6) 9%, transparent); }
      .ptp-hat__pic img { max-width: 80%; max-height: 84px; object-fit: contain; }
      .ptp-hat__n { color: var(--text, #ecebe6); font-size: 14.5px; font-weight: 600; }
      .ptp-hat__c { flex: 1; color: var(--muted, #9b9a95); font-size: 12.5px; }
      .ptp-hat__in { display: flex; align-items: center; justify-content: center; height: 32px; margin-top: 8px; border: 1px dashed var(--hairline, rgba(255,255,255,.075)); border-radius: 6px; color: var(--muted, #9b9a95); font-size: 12.5px; font-weight: 600; }
      .ptp-hat__in.is-have { color: var(--green, #6fbf86); }
      .ptp-hat.is-off { opacity: .5; }
      .ptp-pack { display: flex; flex-direction: column; gap: 6px; padding: 16px 14px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; background: rgba(255,255,255,.015); transition: border-color .15s; }
      .ptp-pack:hover { border-color: color-mix(in srgb, var(--accent, #c8a96a) 40%, transparent); }
      .ptp-pack__k { font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); }
      .ptp-pack__get { font-size: 22px; font-weight: 700; color: var(--text, #ecebe6); font-variant-numeric: tabular-nums; }
      .ptp-pack__get small { margin-left: 5px; font-size: 12px; font-weight: 500; color: var(--muted, #9b9a95); }
      .ptp-pack__cost { flex: 1; color: var(--muted, #9b9a95); font-size: 12.5px; }
      a.ptp-pack__buy { display: flex; align-items: center; justify-content: center; height: 32px; margin-top: 8px; border: 1px solid var(--border-strong, #333); border-radius: 6px;
        color: var(--text, #ecebe6) !important; font-weight: 600; text-decoration: none !important; transition: background-color .15s, color .15s, border-color .15s; }
      a.ptp-pack__buy:hover { background: var(--accent, #c8a96a); border-color: var(--accent, #c8a96a); color: #0a0a0a !important; }
      .ptp-pack.is-off { opacity: .5; } a.ptp-pack__buy.is-off { cursor: not-allowed; pointer-events: auto; }
      a.ptp-pack__buy.is-off:hover { background: none; border-color: var(--border-strong, #333); color: var(--text, #ecebe6) !important; }
    `));
  });

  // Release lists (Notifications, Top 10 → Torrents, Need For Seed, Trumpable): each row gets its movie poster and title, with the release under it
  safe(function noirMergeBox() {
    if (CONFIG.mergeReplies) return;
    const box = document.querySelector('#quickpostform input[type="checkbox"][name="merge"]');
    if (box && box.defaultChecked) box.checked = false;
  });
  safe(function noirReplyToggles() {
    // Merge and Subscribe beside the reply buttons: shaped like those buttons, brass when on
    const form = document.querySelector('#quickpostform'); if (!form) return;
    const btn = form.querySelector('input[type="submit"], input[type="button"], button');
    const cs = btn ? getComputedStyle(btn) : null;
    for (const box of form.querySelectorAll('input[type="checkbox"]')) {
      const lab = box.closest('label'); if (!lab) continue;
      lab.classList.add('ptp-rt');
      if (cs) { lab.style.setProperty('--rt-h', cs.height); lab.style.setProperty('--rt-r', cs.borderRadius); lab.style.setProperty('--rt-f', cs.fontSize); lab.style.setProperty('--rt-w', cs.fontWeight); lab.style.setProperty('--rt-ls', cs.letterSpacing); lab.style.verticalAlign = cs.verticalAlign; }
    }
    // Same spacing and the same line as the buttons beside them
    const line = () => {
    const btns = [...form.querySelectorAll('input[type="submit"], input[type="button"], button')].filter((b) => b.offsetParent);
    const gap = btns.length > 1 ? Math.round(btns[1].getBoundingClientRect().left - btns[0].getBoundingClientRect().right) : 8;
    for (const lab of form.querySelectorAll('label.ptp-rt')) {
      const prev = lab.previousElementSibling; if (!prev || !prev.offsetParent) continue;
      const a = prev.getBoundingClientRect(), b = lab.getBoundingClientRect();
      if (Math.abs(a.top - b.top) > 12) continue;
      const g = btns.length > 1 ? Math.round(btns[1].getBoundingClientRect().left - btns[0].getBoundingClientRect().right) : gap;
      lab.style.marginLeft = (parseFloat(getComputedStyle(lab).marginLeft) + g - (b.left - a.right)) + 'px';
      const dy = a.top - lab.getBoundingClientRect().top; if (dy) { lab.style.position = 'relative'; lab.style.top = ((parseFloat(lab.style.top) || 0) + dy) + 'px'; }
    }
    };
    line(); requestAnimationFrame(line); addEventListener('load', line); setTimeout(line, 700);
  });
  safe(function noirLogoMark() {
    const link = $('.site-logo__link');
    if (!link || $('.ptp-lm', link)) return;
    const holes = [-17.67, -4.33, 9, 22.33, 35.67, 49, 62.33].map((y) => `<rect x="6" y="${y}" width="5" height="6" rx="1.5"/><rect x="53" y="${y}" width="5" height="6" rx="1.5"/>`).join('');
    link.prepend(h('span.ptp-lm', { 'aria-hidden': 'true', innerHTML: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="ptp-lm-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3cb93"/><stop offset=".55" stop-color="#c8a96a"/><stop offset="1" stop-color="#9c7f45"/></linearGradient><clipPath id="ptp-lm-c"><rect x="2" y="2" width="60" height="60" rx="12"/></clipPath></defs>'
      + '<rect width="64" height="64" rx="14" fill="#0b0b0b"/><rect x="1" y="1" width="62" height="62" rx="13" fill="none" stroke="#2a2a2a" stroke-width="2"/>'
      + `<g class="ptp-lm__h" clip-path="url(#ptp-lm-c)"><g class="ptp-lm__m">${holes}</g></g>`
      + '<path fill="url(#ptp-lm-b)" fill-rule="evenodd" d="M20 13h14.5C42.5 13 48 18.2 48 25.5S42.5 38 34.5 38H28v13h-8zM28 20.5v10h6.2c3.1 0 5.3-2.1 5.3-5s-2.2-5-5.3-5z"/></svg>' }));
  });
  safe(function noirFestive() {
    const root = document.documentElement, now = new Date(), md = (now.getMonth() + 1) * 100 + now.getDate();
    const within = (a, b) => (a <= b ? md >= a && md <= b : md >= a || md <= b);
    const num = (m, d) => (parseInt(m, 10) || 1) * 100 + (parseInt(d, 10) || 1);
    const on = CONFIG.festive === 'on' || (CONFIG.festive === 'period' && within(num(CONFIG.festiveFromM, CONFIG.festiveFromD), num(CONFIG.festiveToM, CONFIG.festiveToD))) || (CONFIG.festive === 'holidays' && within(1220, 102));
    // The advent shortcut follows PTP's calendar, not the decoration: December, up to the 25th
    if (CONFIG.festiveAdvent && now.getMonth() === 11 && now.getDate() <= 25 && !$('#ptp-advent')) {
      const inbox = $('#nav_inbox'), like = inbox && $('a.user-info-bar__link', inbox);
      if (like) {
        const today = new Date().toISOString().slice(0, 10);   // Gifts unlock at midnight UTC
        const left = () => { const n = new Date(), ms = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1) - n.getTime(); const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
        const a = h('a.user-info-bar__link', { href: 'advent.php', 'aria-label': 'Advent Calendar', dataset: { ptpNav: '1', ptpLabel: 'Advent Calendar' } },
          h('span.ptp-nico', { innerHTML: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>' }));
        const tip = () => { a.title = `Advent Calendar · Next Gift In ${left()}`; };
        let seen = null; try { seen = localStorage.getItem('ptpNoir.adventSeen'); } catch { /* private mode */ }
        if (seen !== today) a.classList.add('ptp-has-new');
        a.addEventListener('mouseenter', tip); a.addEventListener('focus', tip); tip();
        a.addEventListener('click', () => { try { localStorage.setItem('ptpNoir.adventSeen', today); } catch { /* private mode */ } a.classList.remove('ptp-has-new'); });
        inbox.before(h('li.user-info-bar__item', { id: 'ptp-advent' }, a));
      }
    }
    if (!on) return;
    const look = ['popcorn', 'festoon', 'lights'].includes(CONFIG.festiveLook) ? CONFIG.festiveLook : 'none';
    root.dataset.ptpFestive = look;
    const header = $('#header'), link = $('.site-logo__link');
    const LIGHTS = ['#c8a96a', '#c45e52', '#6aa585', '#6c9bd0', '#efe7d2'], WARM = '#f1dcae';
    // --- The garland: hung from the top edge of the header, from the logo to the right edge
    let hung = '', seen = '', st = 0;
    const hang = () => {
      if (look === 'none' || !header) { $('.ptp-fest')?.remove(); return; }
      const hb = header.getBoundingClientRect(), lb = (link || header).getBoundingClientRect();
      const x0 = Math.round((link ? lb.right - hb.left : 0) + 34), W = Math.round(hb.width);
      if (W - x0 < 160) { $('.ptp-fest')?.remove(); hung = ''; return; }
      // Is anything else on the logo's row? Then only the top few pixels are free
      const band = link ? lb.bottom - hb.top : 40;
      const tight = [$('.main-menu', header), $('#userinfo_stats', header), $('.user-info-bar', header)].some((el) => { if (!el || !el.offsetParent) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.top - hb.top < band - 6 && r.right - hb.left > x0; });
      const K = tight ? 0.62 : 1, SAG = tight ? 0.3 : 1;
      const sig = `${look}|${x0}|${W}|${tight}`;
      if (sig === hung && $('.ptp-fest')) return;   // nothing moved: keep the one that is up, twinkle and all
      if (sig !== seen) { seen = sig; clearTimeout(st); st = setTimeout(hang, 160); return; }   // not settled yet: look again shortly
      hung = sig; $('.ptp-fest')?.remove();
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const tw = (i) => ` class="ptp-fest__b" style="--d:${((i * 0.37) % 3.2).toFixed(2)}s"`;
      const star = (x, y, r, c) => `<path d="M${x} ${y - r}C${x + r * 0.18} ${y - r * 0.18} ${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}C${x + r * 0.18} ${y + r * 0.18} ${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}C${x - r * 0.18} ${y + r * 0.18} ${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}C${x - r * 0.18} ${y - r * 0.18} ${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}z" fill="${c}"/>`;
      let d = '', items = '', i = 0;
      if (look === 'popcorn') {
        const span = 118, drop = 12 * SAG, top = tight ? 1 : 2;
        for (let x = x0; x < W; x += span) { d += `M${x} ${top} Q${x + span / 2} ${top + drop * 2} ${x + span} ${top}`;
          for (const t of [0.14, 0.32, 0.5, 0.68, 0.86]) { const bx = (x + span * t).toFixed(1), by = top + drop * 4 * t * (1 - t) + (tight ? 2.2 : 0); i++;
            if (i % 3 === 0) items += `<circle cx="${bx}" cy="${(by + 1).toFixed(1)}" r="${(3.1 * K).toFixed(1)}" fill="#9c3b36"/>`;
            else items += `<g transform="translate(${bx} ${(by + 1.5).toFixed(1)}) rotate(${(rnd() * 360).toFixed(0)}) scale(${K})"><circle cx="-2.4" cy=".6" r="2.9" fill="#efe6cf"/><circle cx="2.2" cy="1" r="2.7" fill="#e6dcc2"/><circle cx=".2" cy="-2.3" r="2.8" fill="#f5eedb"/><circle cy=".6" r="1.5" fill="#d9c48f"/></g>`; } }
      } else if (look === 'festoon') {
        const span = 118, drop = 11 * SAG, y = tight ? 2 : 3;
        for (let x = x0; x < W; x += span) { d += `M${x} ${y} Q${x + span / 2} ${y + drop * 2} ${x + span} ${y}`; items += `<g class="ptp-fest__g" style="color:#f3e2b6">${star(x, y + 1, tight ? 2.8 : 4.4, '#f3e2b6')}</g>`;
          for (const t of [0.167, 0.333, 0.5, 0.667, 0.833]) { const bx = (x + span * t).toFixed(1), by = y + drop * 4 * t * (1 - t); i++; const c = i % 4 === 0 ? '#c8a96a' : WARM;
            items += `<circle${tw(i)} cx="${bx}" cy="${(by + 2.4).toFixed(1)}" r="${((i % 2 ? 2.4 : 1.9) * (tight ? 0.75 : 1)).toFixed(1)}" fill="${c}" color="${c}"/>`; } }
      } else {
        const span = 92, drop = 13 * SAG, top = tight ? 1 : 3;
        for (let x = x0; x < W; x += span) { d += `M${x} ${top} Q${x + span / 2} ${top + drop * 2} ${x + span} ${top}`;
          for (const t of [0.2, 0.5, 0.8]) { const bx = (x + span * t).toFixed(1), by = (top + drop * 4 * t * (1 - t)).toFixed(1); const c = LIGHTS[i++ % LIGHTS.length];
            items += `<g transform="translate(${bx} ${by}) scale(${tight ? 0.6 : 1})"><rect x="-1.6" y="-.5" width="3.2" height="3" rx=".8" fill="#3a352b"/><path${tw(i)} d="M0 2.2c2.4 0 3.3 2.2 3.3 4.2S1.9 10.6 0 10.6 -3.3 8.4 -3.3 6.4 -2.4 2.2 0 2.2z" fill="${c}" color="${c}"/></g>`; } }
      }
      const box = h('div.ptp-fest' + (tight ? '.is-tight' : ''), { 'aria-hidden': 'true', innerHTML: `<svg width="${W}" height="40" viewBox="0 0 ${W} 40"><path d="${d}" fill="none" stroke="#4a4436" stroke-width="1"/>${items}</svg>` });
      header.prepend(box);
    };
    letters(); hang();
    let rt = 0; const rehang = () => { clearTimeout(rt); rt = setTimeout(() => { letters(); hang(); }, 180); };
    addEventListener('resize', rehang); addEventListener('load', rehang); setTimeout(rehang, 900); setTimeout(rehang, 2500);
    if (header && typeof ResizeObserver === 'function') { const ro = new ResizeObserver(rehang); ro.observe(header); const menu = $('.main-menu', header); if (menu) ro.observe(menu); }
    // --- Snow: a few flakes on one fixed layer; clicks pass through
    if (CONFIG.festiveSnow && !$('.ptp-snow')) {
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const flakes = Array.from({ length: 44 }, () => { const s = (1.4 + rnd() * 2.6).toFixed(1), o = (0.12 + rnd() * 0.3).toFixed(2), dur = (16 + rnd() * 18).toFixed(1);
        return `<i style="left:${(rnd() * 100).toFixed(2)}%;--y:${(rnd() * 100).toFixed(1)}%;width:${s}px;height:${s}px;opacity:${o};--t:${dur}s;--d:-${(rnd() * 34).toFixed(1)}s;--x:${(rnd() * 40 - 20).toFixed(0)}px"></i>`; }).join('');
      document.body.append(h('div.ptp-snow', { 'aria-hidden': 'true', innerHTML: flakes }));
    }
    // --- The title: the theme draws it with ::after, so for a letter-by-letter hover it becomes real letters
    function letters() {
      if (look === 'none' || !link) return;
      const old = $('.ptp-ft', link);
      if (old) old.style.display = 'none';
      root.classList.remove('ptp-fest-title');
      const cs = getComputedStyle(link, '::after'); const text = (cs.content || '').replace(/^["']|["']$/g, '');
      const key = `${text}|${cs.fontSize}|${cs.letterSpacing}|${cs.fontFamily}`;
      if (old && old.dataset.key === key) { old.style.display = ''; root.classList.add('ptp-fest-title'); return; }
      old?.remove();
      if (!text || text === 'none' || text === 'normal') return;
      const n = [...text].length, popFrom = Math.max(0, n - 7);
      const span = h('span.ptp-ft', { 'aria-hidden': 'true', style: ['font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-transform', 'line-height', 'color', 'padding', 'margin', 'text-indent', 'word-spacing', 'font-feature-settings', 'font-variant'].map((k) => `${k}:${cs.getPropertyValue(k)}`).join(';') + ';' },
        [...text].map((ch, i) => h('span', { className: i >= popFrom ? 'is-pop' : '', style: `--i:${i};--j:${Math.max(0, i - popFrom)};--c:${look === 'lights' ? LIGHTS[i % LIGHTS.length] : '#ffe2a0'};` }, ch)));
      span.dataset.key = key; link.append(span); root.classList.add('ptp-fest-title');
    }
    letters();
    // --- The favicon: its perforations take the bulb colours; the popcorn garland pops a few kernels instead
    const mark = link && $('.ptp-lm', link);
    if (mark && look !== 'none') {
      $$('.ptp-lm__m rect', mark).forEach((r, i) => { r.style.setProperty('--c', look === 'lights' ? LIGHTS[(i * 2) % LIGHTS.length] : WARM); r.style.setProperty('--d', `${((i * 3) % 7) * 0.09}s`); });
      if (look === 'popcorn' && !$('.ptp-pk', mark)) for (const [dx, delay] of [[-15, 0], [14, 0.12], [-5, 0.26], [9, 0.38]]) mark.append(h('i.ptp-pk', { style: `--dx:${dx}px;--d:${delay}s`, innerHTML: '<svg viewBox="-5 -5 10 10" width="10" height="10"><circle cx="-1.8" cy=".5" r="2.3" fill="#efe6cf"/><circle cx="1.7" cy=".8" r="2.1" fill="#e6dcc2"/><circle cx=".2" cy="-1.8" r="2.2" fill="#f5eedb"/><circle cy=".5" r="1.1" fill="#d9c48f"/></svg>' }));
    }
  });
  safe(function noirNotify() {
    const onNotify = location.pathname === '/torrents.php' && /[?&]action=notify/.test(location.search);
    if (!onNotify && !['/top10.php', '/needforseed.php', '/trumpable.php'].includes(location.pathname)) return;
    if (!$('a.release-name-movie-list__movie__release-name')) return;
    const data = {};
    try { const all = unsafeWindow.coverViewJsonData; if (all) for (const k of Object.keys(all)) for (const mv of all[k]?.Movies || []) data[mv.GroupId] = mv; } catch { /* the page's own scripts are read instead */ }
    const plain = (s) => { const t = document.createElement('textarea'); t.innerHTML = String(s ?? ''); return t.value; };   // "Szort&iacute;rozott" → "Szortírozott"
    for (const sc of Object.keys(data).length ? [] : document.scripts) {
      const m = sc.textContent.match(/coverViewJsonData\[\s*\d+\s*\]\s*=\s*/);
      if (!m) continue;
      const txt = sc.textContent.slice(m.index + m[0].length), end = txt.lastIndexOf('}');
      try { for (const mv of JSON.parse(txt.slice(0, end + 1)).Movies || []) data[mv.GroupId] = mv; } catch { /* PTP changed the format: rows stay as they are */ }
    }
    if (!onNotify && !Object.keys(data).length) return;   // No film data on the page: nothing to add, the rows stay as PTP wrote them
    const scan = () => {
      for (const a of $$('a.release-name-movie-list__movie__release-name:not(.ptp-nf-done)')) {
        a.classList.add('ptp-nf-done');
        const td = a.closest('td'), gid = (a.getAttribute('href').match(/[?&]id=(\d+)/) || [])[1], mv = data[gid];
        if (!td) continue;
        const box = h('div.ptp-nf', {}, [...td.childNodes]);   // A grid inside the cell; the cell itself stays a table cell
        td.append(box);
        const poster = h('a.ptp-nf__p', { href: `torrents.php?id=${gid}` }, mv?.Cover ? h('img', { src: mv.Cover, alt: '', loading: 'lazy' }) : '');
        // Need For Seed writes the film itself in the link ("Title AKA … (Director, 2000)"), not a release name: that link is the title line there
        const own = /\(\s*[^()]*\b(?:19|20)\d\d\s*\)\s*$/.test(a.textContent);
        if (own) a.classList.add('ptp-nf__t');
        const mod = $(':scope > .torrent-info__download-modifier', box);
        const head = own ? a : mv ? h('a.ptp-nf__t', { href: `torrents.php?id=${gid}` }, plain(mv.Title), h('span', {}, ` [${mv.Year}]`)) : null;
        const title = head || mod ? h('div.ptp-nf__h', {}, head, mod) : null;
        if (own || !title) box.classList.add('ptp-nf--two');   // Two lines of text instead of three: they stay together in the middle
        box.prepend(...[poster, title].filter(Boolean));
        for (const br of $$(':scope > br', box)) br.remove();
        for (const n of [...box.childNodes]) {   // PTP writes "name (<span>Neutral Leech!</span>)": the loose brackets go, anything else loose keeps a line of its own
          if (n.nodeType !== 3) continue;
          if (/^[\s()[\]|–-]*$/.test(n.textContent)) n.remove(); else n.replaceWith(h('span.ptp-nf__x', {}, n.textContent.trim()));
        }
      }
    };
    document.head.append(h('style', { id: 'ptp-noir-notify' }, `
      div.ptp-nf { display: grid; grid-template-columns: 46px minmax(0, 1fr) auto; grid-template-rows: auto auto auto; column-gap: 14px; row-gap: 2px; align-items: center; align-content: center; }
      div.ptp-nf > .ptp-nf__p { grid-column: 1; grid-row: 1 / 4; display: block; width: 46px; aspect-ratio: 2 / 3; border-radius: 4px; overflow: hidden; background: var(--raised, #181818); }
      div.ptp-nf > .ptp-nf__p img { width: 100%; height: 100%; object-fit: cover; display: block; }
      div.ptp-nf > .ptp-nf__h { grid-column: 2; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; min-width: 0; }
      div.ptp-nf .ptp-nf__t { font-size: 14px; font-weight: 600; color: var(--text, #ecebe6); }
      div.ptp-nf .ptp-nf__t span { color: var(--muted, #9b9a95); font-weight: 500; }
      div.ptp-nf .ptp-nf__h > .torrent-info__download-modifier { font-size: 12px; }
      div.ptp-nf > .ptp-nf__x { grid-column: 2; color: var(--muted, #9b9a95); font-size: 12px; }
      div.ptp-nf--two { grid-template-rows: 1fr 1fr; }
      div.ptp-nf--two > :is(.ptp-nf__p, .release-name-movie-list__movie__action-container) { grid-row: 1 / 3; }
      div.ptp-nf--two > :is(.ptp-nf__h, a.release-name-movie-list__movie__release-name) { align-self: end; }
      div.ptp-nf--two > .release-name-movie-list__movie__ratings-and-tags { align-self: start; }
      div.ptp-nf > a.release-name-movie-list__movie__release-name { grid-column: 2; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px; color: var(--muted, #9b9a95); overflow-wrap: anywhere; }
      div.ptp-nf > .release-name-movie-list__movie__action-container { grid-column: 3; grid-row: 1 / 4; display: inline-flex; gap: 6px; margin: 0; }
      div.ptp-nf > .release-name-movie-list__movie__action-container a { margin: 0 !important; }
      div.ptp-nf > .release-name-movie-list__movie__ratings-and-tags { grid-column: 2; margin: 2px 0 0; font-size: 12px; }
      tr.release-name-movie-list__details-row > td { vertical-align: middle !important; }
    `));
    scan();
    onPageChange(scan);
  });

  // Forum Search: the search on one line (field, Titles / Post Bodies, username, Search), forums as chips you tick
  safe(function noirForumSearch() {
    if (location.pathname !== '/forums.php' || !/[?&]action=search/.test(location.search)) return;
    const form = $$('#content form').find((f) => f.querySelector('input[name="forums[]"]'));
    if (!form || $('.ptp-fs', form)) return;
    const q = $('input[name="search"]', form), user = $('input[name="user"]', form), radios = $$('input[name="type"]', form), submit = $('input[type="submit"]', form);
    const seg = h('span.ptp-fs__seg', {}, radios.map((r) => r.closest('label') || r));
    for (const l of $$('label', seg)) for (const n of l.childNodes) if (n.nodeType === 3) n.textContent = n.textContent.replace(/(^|\s)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());   // Post bodies → Post Bodies
    if (q) q.placeholder ||= 'Search Forums';
    if (user) user.placeholder ||= 'Username';
    const line = h('div.ptp-fs__line', {}, q, seg, user, submit);
    const groups = h('div.ptp-fs__groups');
    for (const t of $$('table.table--no-border td > table', form)) {
      const name = $('strong', t);
      const chips = h('div.ptp-fs__chips');
      for (const cb of $$('input[name="forums[]"]', t)) {
        const lab = cb.nextElementSibling?.matches('label') ? cb.nextElementSibling : null;
        const chip = h('label.ptp-fs__chip', { htmlFor: cb.id }, cb, lab ? lab.textContent.trim() : '');
        lab?.remove();
        chips.append(chip);
      }
      if (name) name.classList.add('ptp-fs__name');
      groups.append(h('div.ptp-fs__grp', {}, name || '', chips));
    }
    const fs = h('div.ptp-fs', {}, line, groups);
    const first = $(':scope > .grid', form);
    first.before(fs);
    for (const g of $$(':scope > .grid', form)) g.style.setProperty('display', 'none', 'important');
    document.head.append(h('style', { id: 'ptp-noir-fsearch' }, `
      .ptp-fs { display: grid; gap: 14px; }
      .ptp-fs__line { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
      .ptp-fs__line > input[name="search"] { flex: 1 1 360px; width: auto !important; margin: 0; }
      .ptp-fs__line > input[name="user"] { flex: 0 1 240px; width: auto !important; margin: 0; }
      .ptp-fs__seg { display: inline-flex; border: 1px solid var(--border-strong, #333); border-radius: 6px; overflow: hidden; }
      .ptp-fs__seg label { display: inline-flex; align-items: center; height: 34px; padding: 0 12px; margin: 0; cursor: pointer; color: var(--muted, #9b9a95); font-size: 12.5px; white-space: nowrap; }
      .ptp-fs__seg label + label { border-left: 1px solid var(--border, #222); }
      .ptp-fs__seg input { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; max-height: 1px !important; margin: 0 !important; padding: 0 !important; }
      .ptp-fs__seg label:has(:checked) { color: var(--accent, #c8a96a); background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); }
      .ptp-fs__seg label:has(:focus-visible) { outline: 2px solid var(--accent, #c8a96a); outline-offset: -2px; }
      .ptp-fs__groups { display: grid; gap: 8px; }
      .ptp-fs__grp { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 12px; align-items: start; }
      .ptp-fs__name { padding-top: 5px; font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); cursor: pointer; }
      .ptp-fs__name:hover { color: var(--text, #ecebe6); }
      .ptp-fs__chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .ptp-fs__chip { display: inline-flex; align-items: center; height: 26px; padding: 0 10px; margin: 0; border: 1px solid var(--border-strong, #333); border-radius: 6px; background: var(--raised, #181818); color: var(--muted, #9b9a95); font-size: 12px; cursor: pointer; user-select: none; }
      .ptp-fs__chip:hover { color: var(--text, #ecebe6); }
      .ptp-fs__chip input { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; max-height: 1px !important; margin: 0 !important; padding: 0 !important; }
      .ptp-fs__chip:has(:checked) { color: var(--accent, #c8a96a); border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); }
      .ptp-fs__chip:has(:focus-visible) { outline: 2px solid var(--accent, #c8a96a); outline-offset: 1px; }
      form:has(.ptp-fs) .search-form__footer { margin-top: 14px; }
      form:has(.ptp-fs) .search-form__footer input[type="submit"] { display: none; }
      @media (max-width: 720px) { .ptp-fs__grp { grid-template-columns: 1fr; gap: 6px; } }
    `));
  });

  // Inbox search: Message / Subject / User as one switch, the field, Unread First and a Search button on one line
  safe(function noirInboxSearch() {
    if (location.pathname !== '/inbox.php') return;
    const form = $$('#content form').find((f) => f.querySelector('input[name="searchtype"]'));
    if (!form || form.classList.contains('ptp-ibs')) return;
    const radios = $$('input[name="searchtype"]', form);
    const seg = h('span.ptp-ibs__seg', {}, radios.map((r) => { const lab = $(`label[for="${r.id}"]`, form); const l = h('label', { htmlFor: r.id }, r, lab ? lab.textContent.trim() : r.value); lab?.remove(); return l; }));
    const q = $('input[name="search"]', form);
    if (q) q.placeholder = 'Search Inbox';
    const unread = $$(':scope > span', form).find((s) => /unread/i.test(s.textContent))?.querySelector('a');
    if (unread) { unread.textContent = 'Unread First'; unread.classList.add('ptp-lchip', 'ptp-ibs__unread'); }
    const go = h('button.ptp-ibs__go', { type: 'submit' }, 'Search');
    form.replaceChildren(seg, q || '', unread || '', go);
    form.classList.add('ptp-ibs');
    document.head.append(h('style', { id: 'ptp-noir-inbox-search' }, `
      form.ptp-ibs { display: flex !important; flex-wrap: wrap; align-items: center; gap: 10px; }
      form.ptp-ibs > input[name="search"] { flex: 1 1 320px; width: auto !important; margin: 0; }
      .ptp-ibs__seg { display: inline-flex; border: 1px solid var(--border-strong, #333); border-radius: 6px; overflow: hidden; }
      .ptp-ibs__seg label { display: inline-flex; align-items: center; height: 34px; padding: 0 12px; margin: 0; cursor: pointer; color: var(--muted, #9b9a95); font-size: 12.5px; }
      .ptp-ibs__seg label + label { border-left: 1px solid var(--border, #222); }
      .ptp-ibs__seg input { position: absolute; opacity: 0; pointer-events: none; width: 1px !important; height: 1px !important; min-width: 0 !important; max-width: 1px !important; max-height: 1px !important; margin: 0 !important; padding: 0 !important; }
      .ptp-ibs__seg label:has(:checked) { color: var(--accent, #c8a96a); background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); }
      .ptp-ibs__seg label:has(:focus-visible) { outline: 2px solid var(--accent, #c8a96a); outline-offset: -2px; }
      a.ptp-ibs__unread { height: 34px !important; margin: 0 !important; }
      .ptp-ibs__go { height: 34px; padding: 0 16px; border: 1px solid var(--accent, #c8a96a); border-radius: 6px; background: var(--accent, #c8a96a); color: #0a0a0a; font-weight: 600; cursor: pointer; }
    `));
  });

  // Bonus Point Rates: one calculator bar, your rate as tiles, a one-year balance projection and the top earners as charts
  safe(function noirRates() {
    if (location.pathname !== '/bprate.php') return;
    const content = $('#content');
    if (!content || $('.ptp-rates', content)) return;
    const num = (t) => parseFloat(String(t).replace(/[^\d.]/g, '')) || 0;
    const fmt = (v, d = 1) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const tables = $$('table', content);
    const idx = (t, re) => $$('thead th', t).findIndex((th) => re.test(th.textContent.trim()));
    const totals = tables.find((t) => idx(t, /total torrents/i) >= 0);
    const per = tables.find((t) => idx(t, /^torrent$/i) >= 0);
    if (!totals) return;
    const title = $(':scope > h2, .thin > h2', content);
    if (title) { title.textContent = 'Bonus Point Rates'; title.classList.add('ptp-rates__title'); }
    // Calculator: selects and the button in one bar, PTP's sentence words removed
    const form = $('form', content);
    const bar = h('div.ptp-rates__bar');
    if (form) {
      const [hours, seeders] = [$('select[name="hours"]', form), $('select[name="seeders"]', form)];
      const go = $('input[type="submit"], button', form);
      for (const n of [...form.childNodes]) if (n.nodeType === 3) n.remove();
      for (const sel of [hours, seeders]) if (sel) for (const o of sel.options) o.textContent = o.textContent.replace(/(^|\s)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
      if (go) { if (go.tagName === 'INPUT') go.value = 'Recalculate'; else go.textContent = 'Recalculate'; }
      form.append(h('span.ptp-rates__k', {}, 'Seeding'), hours || '', h('span.ptp-rates__w', {}, 'A Day, Using'), seeders || '', go || '');
      form.closest('.panel')?.replaceWith(bar);
      bar.append(form);
    }
    const links = $('.linkbox', content);
    if (links) bar.append(links);
    // Tiles from the totals row
    const tr = $('tbody tr', totals);
    const cells = tr ? [...tr.cells].map((c) => c.textContent.trim()) : [];
    const heads = $$('thead th', totals).map((th) => th.textContent.trim());
    const val = (re) => cells[heads.findIndex((x) => re.test(x))] || '0';
    const sizeTxt = val(/size/i), sizeM = sizeTxt.match(/([\d.,]+)\s*(\w+)/);
    const T = [['Seeding', val(/total torrents/i), 'Torrents'], ['Size', sizeM ? sizeM[1] : sizeTxt, sizeM ? sizeM[2] : ''],
      ['Per Hour', val(/hour/i), 'Points'], ['Per Day', val(/day/i), 'Points'], ['Per Week', val(/week/i), 'Points'], ['Per Month', val(/month/i), 'Points'], ['Per Year', val(/year/i), 'Points']];
    const tiles = h('div.ptp-rates__tiles', {}, T.map(([k, v, u]) => h('div.ptp-rates__tile' + (k === 'Per Day' ? '.is-hi' : ''), {}, h('span', {}, k), h('b', {}, v), h('small', {}, u))));
    totals.style.setProperty('display', 'none', 'important');
    // Projection: your balance plus a month's points, twelve times
    const balance = num(($('#nav_bonus')?.textContent.match(/[\d,]+/) || ['0'])[0]);
    const perMonth = num(val(/month/i));
    // Drawn at the card's real width and a fixed height, so it never grows taller than the page on wide screens
    const pts = Array.from({ length: 13 }, (_, i) => balance + perMonth * i);
    const gain = Math.max(pts[12] - balance, 1);
    const lo = Math.max(0, balance - gain * 0.15), hi = pts[12] + gain * 0.15;
    const span = (hi - lo) / 4;
    const unit = hi >= 1e6 ? [1e6, 'M'] : hi >= 1e3 ? [1e3, 'k'] : [1, ''];
    const dec = Math.min(3, Math.max(0, Math.ceil(-Math.log10(span / unit[0])) + 1));
    const short = (v) => fmt(v / unit[0], dec) + unit[1];
    const now = new Date();
    const mon = (i) => (i === 0 ? 'Now' : new Date(now.getFullYear(), now.getMonth() + i, 1).toLocaleString('en-US', { month: 'short' }));
    const chart = h('div.ptp-rates__svg');
    const draw = () => {
      const W = Math.max(320, Math.round(chart.clientWidth || 600)), H = 190, L = 58, R = 14, B = 24, Tp = 10;
      const X = (i) => L + (i * (W - L - R)) / 12, Y = (v) => H - B - ((v - lo) / (hi - lo)) * (H - B - Tp);
      const line = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
      const grid = [0, 1, 2, 3, 4].map((k) => { const v = lo + span * k; return `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="rgba(255,255,255,.06)"/><text x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" fill="#62615d" font-size="11" text-anchor="end">${short(v)}</text>`; }).join('');
      const every = W < 520 ? 3 : W < 800 ? 2 : 1;
      const xl = pts.map((_, i) => (i % every ? '' : `<text x="${X(i).toFixed(1)}" y="${H - 6}" fill="#62615d" font-size="11" text-anchor="middle">${mon(i)}</text>`)).join('');
      chart.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Projected balance over twelve months">${grid}<path d="${line} L${X(12).toFixed(1)} ${H - B} L${X(0).toFixed(1)} ${H - B} Z" fill="#c8a96a" fill-opacity=".09"/><path d="${line}" fill="none" stroke="#c8a96a" stroke-width="2.2"/><circle cx="${X(12).toFixed(1)}" cy="${Y(pts[12]).toFixed(1)}" r="4" fill="#c8a96a"/>${xl}</svg>`;
    };
    new ResizeObserver(() => draw()).observe(chart);
    const proj = h('div.ptp-rates__card', {}, h('h3', {}, 'Your Balance Over The Next Year'),
      h('p', {}, `If you keep seeding what you seed now: about ${fmt(pts[12], 0)} points by ${new Date(now.getFullYear() + 1, now.getMonth(), 1).toLocaleString('en-US', { month: 'long', year: 'numeric' })}.`), chart);
    // Top earners from the per-torrent rows on this page
    let top = h('div');
    if (per) {
      const iName = idx(per, /^torrent$/i), iHour = idx(per, /bp\/hour/i), iDay = idx(per, /bp\/day/i);
      const rows = $$('tbody tr', per).filter((r) => r.cells.length > Math.max(iHour, iDay));
      const data = rows.map((r) => ({ r, name: r.cells[iName].textContent.trim().split(' - ')[0], href: $('a', r.cells[iName])?.href, hour: num(r.cells[iHour].textContent), day: num(r.cells[iDay].textContent) }));
      const max = Math.max(...data.map((d) => d.hour), 0.0001);
      for (const d of data) d.r.cells[iHour].prepend(h('span.ptp-rates__mini', { style: `--w:${((d.hour / max) * 100).toFixed(0)}%` }));
      per.classList.add('ptp-rates__table');
      const sorted = [...data].sort((a, b) => b.day - a.day);
      const shown = sorted.slice(0, 8), rest = sorted.slice(8);
      const restDay = rest.reduce((s, d) => s + d.day, 0);
      // Bars compare single torrents with the best one. "Others" is a sum of many, so it gets its number but no bar
      const maxDay = Math.max(...shown.map((d) => d.day), 0.0001);
      const hbar = (name, day, href) => h('div.ptp-rates__hb', {}, href ? h('a', { href }, name) : h('span', {}, name), href ? h('i', { style: `--w:${Math.min(100, (day / maxDay) * 100).toFixed(0)}%` }) : h('i', { style: 'visibility:hidden' }), h('b', {}, fmt(day)));
      top = h('div.ptp-rates__card', {}, h('h3', {}, 'What Earns The Most'), h('p', {}, rows.length > 8 ? 'Points per day, top torrents on this page.' : 'Points per day from each torrent.'),
        shown.map((d) => hbar(d.name, d.day, d.href)), rest.length ? hbar(`Others (${rest.length})`, restDay) : '');
    }
    const charts = h('div.ptp-rates__charts', {}, proj, top);
    const anchor = per || totals;
    anchor.before(h('div.ptp-rates', {}, tiles, charts));
    if (!bar.isConnected) (title ? title.after(bar) : content.prepend(bar));
    $$('br', content).forEach((b) => b.remove());
    document.head.append(h('style', { id: 'ptp-noir-rates' }, `
      h2.ptp-rates__title { text-align: left !important; }
      .ptp-rates__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 0 0 10px; padding: 10px 14px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; background: rgba(255,255,255,.015); }
      .ptp-rates__bar form { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; flex: 1; margin: 0; }
      .ptp-rates__bar select { margin: 0; }
      .ptp-rates__bar input[type="submit"] { height: 34px; padding: 0 16px; margin: 0; background: var(--accent, #c8a96a) !important; border-color: var(--accent, #c8a96a) !important; color: #0a0a0a !important; }
      .ptp-rates__bar > .linkbox { margin: 0; padding: 0; gap: 6px; }
      .ptp-rates__k { font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); }
      .ptp-rates__w { color: var(--muted, #9b9a95); }
      .ptp-rates__tiles { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
      .ptp-rates__tile { padding: 10px 14px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; background: rgba(255,255,255,.015); min-width: 0; }
      .ptp-rates__tile.is-hi { border-color: color-mix(in srgb, var(--accent, #c8a96a) 40%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 6%, transparent); }
      .ptp-rates__tile span { display: block; font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--faint, #62615d); }
      .ptp-rates__tile b { display: block; margin-top: 2px; font-size: 20px; font-weight: 700; color: var(--text, #ecebe6); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .ptp-rates__tile small { color: var(--muted, #9b9a95); font-size: 11.5px; }
      .ptp-rates__charts { display: grid; grid-template-columns: 1.4fr 1fr; gap: 12px; margin: 10px 0; align-items: start; }
      .ptp-rates__card { padding: 14px 16px; border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 10px; background: rgba(255,255,255,.015); min-width: 0; }
      .ptp-rates__card h3 { margin: 0 0 2px; font-size: 13px; font-weight: 600; color: var(--text, #ecebe6); letter-spacing: 0; text-transform: none; }
      .ptp-rates__card > p { margin: 0 0 10px; color: var(--muted, #9b9a95); font-size: 12.5px; }
      .ptp-rates__svg { width: 100%; height: 190px; } .ptp-rates__svg svg { display: block; }
      .ptp-rates__hb { display: grid; grid-template-columns: minmax(0, 1fr) 1.2fr 70px; gap: 10px; align-items: center; padding: 4px 0; font-size: 12.5px; }
      .ptp-rates__card:has(.ptp-rates__hb) { max-height: 262px; overflow-y: auto; }
      .ptp-rates__hb > :first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text, #ecebe6); }
      .ptp-rates__hb i { display: block; height: 8px; border-radius: 4px; background: rgba(255,255,255,.06); position: relative; overflow: hidden; }
      .ptp-rates__hb i::after { content: ""; position: absolute; inset: 0; width: var(--w); border-radius: 4px; background: var(--accent, #c8a96a); animation: ptp-grow .78s var(--out, cubic-bezier(.2, .7, .2, 1)) backwards; }
      .ptp-rates__hb:nth-child(2) i::after { animation-delay: .05s; } .ptp-rates__hb:nth-child(3) i::after { animation-delay: .1s; } .ptp-rates__hb:nth-child(n+4) i::after { animation-delay: .15s; }
      @keyframes ptp-grow { from { width: 0; } }
      .ptp-rates__hb b { text-align: right; font-weight: 500; color: var(--muted, #9b9a95); font-variant-numeric: tabular-nums; }
      table.ptp-rates__table td:not(:first-child), table.ptp-rates__table th:not(:first-child) { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .ptp-rates__mini { display: inline-block; width: 56px; height: 6px; margin-right: 8px; border-radius: 3px; background: rgba(255,255,255,.06); position: relative; overflow: hidden; vertical-align: middle; }
      .ptp-rates__mini::after { content: ""; position: absolute; inset: 0; width: var(--w); background: var(--accent, #c8a96a); border-radius: 3px; }
      #content > p.text--center { text-align: left; color: var(--muted, #9b9a95); font-size: 12.5px; margin: 0 0 8px; }
      @media (max-width: 1200px) { .ptp-rates__tiles { grid-template-columns: repeat(4, minmax(0, 1fr)); } .ptp-rates__charts { grid-template-columns: 1fr; } }
      @media (max-width: 600px) { .ptp-rates__tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    `));
  });

  // PTP's small badge pictures (by usernames and on torrent rows) become Noir line icons; their tooltips stay
  safe(function noirBadges() {
    if (CLASSIC_ICONS) return;
    const MAP = [
      [/symbols\/Rank(\d+)\.png/i, (m) => ({ icon: 'medal', cls: 'rank', text: m[1] })],
      [/symbols\/donor\.png/i, () => ({ icon: 'heart', cls: 'donor' })],
      [/symbols\/filmclub\.png/i, () => ({ icon: 'reel', cls: 'brass' })],
      [/symbols\/encoder\.png/i, () => ({ icon: 'wrench', cls: 'silver' })],
      [/symbols\/badge_floppy_(\w+)\.png/i, (m) => ({ icon: 'floppy', cls: 'floppy-' + m[1].toLowerCase() })],
      [/common\/check\.png/i, () => ({ icon: 'check-circle', cls: 'ok' })],
      [/images\/snatched\.png/i, () => ({ icon: 'rotate-ccw', cls: 'head' })],
      [/images\/seeders\.png/i, () => ({ icon: 'arrow-up', cls: 'head' })],
      [/images\/leechers\.png/i, () => ({ icon: 'arrow-down', cls: 'head' })],
      [/common\/(?:cross|x|unapproved|notapproved)\w*\.png/i, () => ({ icon: 'x-circle', cls: 'no' })],
    ];
    const swap = (img) => {
      const src = img.getAttribute('src') || '';
      for (const [re, make] of MAP) {
        const m = src.match(re);
        if (!m) continue;
        const b = make(m);
        const el = h(`span.ptp-badge.ptp-badge--${b.cls}`, { role: 'img', 'aria-label': img.title || img.alt || '', title: img.title || img.alt || '' });
        el.innerHTML = NSVG(b.icon) + (b.text ? `<b>${b.text}</b>` : '');
        img.replaceWith(el);
        return;
      }
    };
    const scan = () => $$('img[src*="static/common/symbols/"], img[src*="static/common/check"], img[src*="static/common/cross"], img[src*="/images/snatched.png"], img[src*="/images/seeders.png"], img[src*="/images/leechers.png"]').forEach(swap);
    document.head.append(h('style', { id: 'ptp-noir-badges' }, `
      .ptp-badge { display: inline-flex; align-items: center; gap: 2px; margin: 0 1px 0 4px; color: var(--muted, #9b9a95); vertical-align: -2px; line-height: 1; }
      .ptp-badge svg { width: 14px; height: 14px; }
      .ptp-badge--rank { height: 17px; padding: 0 4px; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 40%, transparent); border-radius: 4px; color: var(--accent, #c8a96a); vertical-align: -1.5px; }
      .ptp-badge--rank svg { width: 12px; height: 12px; }
      .ptp-badge--rank b { font-size: 10.5px; font-weight: 700; text-box: trim-both cap alphabetic; }
      .ptp-badge--donor { color: var(--red, #c9776f); }
      .ptp-badge--brass { color: var(--accent, #c8a96a); }
      .ptp-badge--silver, .ptp-badge--floppy-silver { color: #c9c8c3; }
      .ptp-badge--floppy-base { color: #a8805a; }
      .ptp-badge--floppy-gold { color: #d9b765; }
      .ptp-badge--ok { color: var(--green, #6fbf86); }
      .ptp-badge--no { color: var(--red, #c9776f); }
      td .ptp-badge--ok, td .ptp-badge--no { margin: 0 4px 0 0; }
      .ptp-badge--head { margin: 0; color: var(--muted, #9b9a95); } .ptp-badge--head svg { width: 15px; height: 15px; }
      td .ptp-badge--ok svg, td .ptp-badge--no svg { width: 13px; height: 13px; }
    `));
    scan();
    onPageChange(scan);
  });

  // Staff checks on torrent rows: PTP's tick (a picture on movie pages, a ☑ / ☐ character on Browse) becomes a seal in a small tile the height of the DL / RP / PL buttons, with the same space on both sides
  safe(function noirChecks() {
    const SEAL = 'M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z';
    const seal = (on, tip) => {
      const el = document.createElement('span');
      el.className = 'ptp-ck ' + (on ? 'ptp-ck--on' : 'ptp-ck--off');
      el.setAttribute('role', 'img'); el.title = tip; el.setAttribute('aria-label', tip);
      el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${SEAL}"/>${on ? '<path d="m9 12 2 2 4-4"/>' : '<path d="m9.6 9.6 4.8 4.8m0-4.8-4.8 4.8"/>'}</svg>`;
      return el;
    };
    const tidy = (el) => {   // The spaces around it in the page's markup would make the two gaps differ
      for (const side of ['previousSibling', 'nextSibling']) { const n = el[side]; if (n?.nodeType === 3 && !n.textContent.trim()) n.remove(); }
    };
    const scan = () => {
      // Movie pages
      const rows = $$('tr.group_torrent_header');
      for (const row of rows) {
        if (row.dataset.ptpCk) continue;
        const link = $('a.torrent-info-link', row);
        if (!link) continue;
        row.dataset.ptpCk = '1';
        const mark = $('.ptp-badge--ok, .ptp-badge--no, img[src*="static/common/check"], img[src*="static/common/x."]', $('td', row) || row);
        if (mark) {
          const on = mark.matches('.ptp-badge--ok, img[src*="static/common/check"]');
          const tip = mark.title || mark.getAttribute('aria-label') || (on ? 'Checked By Staff' : 'Not Checked Yet');
          const holder = mark.parentElement.matches('a') && mark.parentElement.children.length === 1 ? mark.parentElement : null;
          const el = seal(on, tip);
          mark.replaceWith(el);
          if (holder) { holder.classList.add('ptp-ck-a'); holder.title = tip; tidy(holder); } else tidy(el);
        } else {
          const el = seal(false, 'Not Checked Yet');
          link.before(el); tidy(el);
        }
        const act = $('.basic-movie-list__torrent__action', row);
        if (act?.nextSibling?.nodeType === 3 && !act.nextSibling.textContent.trim()) act.nextSibling.remove();
      }
      // Browse, list view: the tick is a character just before the torrent's name
      for (const link of $$('.basic-movie-list__torrent-row a.torrent-info-link')) {
        const n = link.previousSibling;
        if (n?.nodeType !== 3) continue;
        const m = n.textContent.match(/^\s*([☑☐☒])\s*$/);
        if (!m) continue;
        const el = seal(m[1] === '☑', m[1] === '☑' ? 'Checked By Staff' : 'Not Checked Yet');
        n.replaceWith(el);
        const td = link.closest('td'), act = td && $('.basic-movie-list__torrent__action', td);
        if (act?.nextSibling?.nodeType === 3 && !act.nextSibling.textContent.trim()) act.nextSibling.remove();
      }
    };
    document.head.append(h('style', { id: 'ptp-noir-checks' }, `
      .ptp-ck { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; width: 22px; height: 22px; margin: 0 4px 0 0; vertical-align: middle;
        border: 1px solid color-mix(in srgb, currentColor 34%, transparent); border-radius: var(--radius-sm, 4px); line-height: 1; }
      .ptp-ck svg { width: 14px; height: 14px; display: block; }
      .ptp-ck--on { color: var(--green, #6fbf86); background: color-mix(in srgb, var(--green, #6fbf86) 9%, transparent); }
      .ptp-ck--off { color: var(--red, #c9776f); background: color-mix(in srgb, var(--red, #c9776f) 9%, transparent); }
      a.ptp-ck-a { display: inline-flex; vertical-align: middle; margin: 0 4px 0 0; text-decoration: none !important; }
      a.ptp-ck-a > .ptp-ck { margin: 0; }
      /* Every button, seal and tag on the row is 4px from the next */
      .basic-movie-list__torrent__action { margin-right: 4px !important; vertical-align: middle; }
      .basic-movie-list__torrent__action > a.ptp-lchip:last-child { margin-right: 0 !important; }
    `));
    scan();
    onPageChange(scan);
  });

  // Bracketed links ([New thread] [Subscribe], [Quote], [ DL | RP | PL ] …) become outlined chips with icons
  safe(function noirChips() {
    const PO = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const P = (n) => NSVG(n);
    const ICON = CLASSIC_ICONS ? {
      plus: PO('<path d="M12 5v14M5 12h14"/>'),
      bell: PO('<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20h4"/>'),
      search: PO('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
      pen: PO('<path d="M15 5l4 4L9 19H5v-4z"/>'),
      clock: PO('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'),
      mark: PO('<path d="M6 4h12v16l-6-4-6 4z"/>'),
      film: PO('<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 5v14M16 5v14"/>'),
      add: PO('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>'),
      req: PO('<path d="M4 10v4h3l6 4V6L7 10zM16.5 9.5a3.5 3.5 0 0 1 0 5"/>'),
      tool: PO('<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-3-1-1-3z"/>'),
      refresh: PO('<path d="M19 12a7 7 0 1 1-2.1-5M19 4v4h-4"/>'),
      flag: PO('<path d="M6 21V4h11l-2.5 4L17 12H6"/>'),
      quote: PO('<path d="M7 17c-1.5 0-2.5-1-2.5-2.6C4.5 11 6.5 8 9 7M15.5 17c-1.5 0-2.5-1-2.5-2.6 0-3.4 2-6.4 4.5-7.4"/>'),
      trash: PO('<path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"/>'),
      book: PO('<path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/>'),
      check: PO('<path d="M5 12l4.5 4.5L19 7"/>'),
      dl: PO('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
      link: PO('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
      eye: PO('<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/>'),
      list: PO('<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>'),
      user: PO('<circle cx="12" cy="8" r="4"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>'),
      mail: PO('<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>'),
      down: PO('<path d="M6 9l6 6 6-6"/>'),
      up: PO('<path d="M6 15l6-6 6 6"/>'),
    } : {
      plus: P('plus'),
      bell: P('bell'),
      search: P('magnifier'),
      pen: P('pencil'),
      clock: P('clock'),
      mark: P('bookmark'),
      film: P('film'),
      add: P('square-plus'),
      req: P('megaphone'),
      tool: P('wrench'),
      refresh: P('rotate-ccw'),
      flag: P('flag'),
      quote: P('quote-marks'),
      trash: P('trash'),
      book: P('document-lines'),
      check: P('check'),
      dl: P('tray-down'),
      link: P('link'),
      eye: P('eye'),
      list: P('list'),
      user: P('person'),
      mail: P('envelope'),
      down: P('chevron-down'),
      up: P('chevron-up'),
    };
    const RULES = [
      [/^(remove|delete)\b/, 'trash'], [/^manage\b/, 'tool'], [/^export|csv$/, 'dl'], [/^(new |create|add new)/, 'plus'], [/^my /, 'user'], [/voted|filled/, 'check'], [/subscri/, 'bell'], [/search/, 'search'], [/^edit|rename/, 'pen'],
      [/history|log$/, 'clock'], [/bookmark/, 'mark'], [/profile film|film/, 'film'], [/request/, 'req'], [/^add|upload|format$/, 'add'],
      [/encode/, 'tool'], [/refresh|update/, 'refresh'], [/^report|^rp$/, 'flag'], [/quote/, 'quote'],
      [/delete|remove|trash/, 'trash'], [/rules/, 'book'], [/catch up|mark .*read/, 'check'], [/^dl$|download/, 'dl'],
      [/^pl$|permalink|link/, 'link'], [/unread|view|show/, 'eye'], [/^top \d|list/, 'list'], [/profile|user/, 'user'],
      [/message|inbox|pm$/, 'mail'],
    ];
    const iconFor = (label) => { const l = label.toLowerCase(); for (const [re, k] of RULES) if (re.test(l)) return ICON[k]; return ''; };
    const title = (t) => t.replace(/(^|[\s(/-])(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
    const SKIP = '#header, #ptp-ubar, .pagination, [class*="pagination"], .forum-post__bodyguard, .bbcode, .signature, .forum-post__signature, textarea, pre, code, [id^="ptp-"], [class*="ptp-cm__"], .ptp-mh, .user-info-bar';
    const bracketed = (a) => {
      const t = a.textContent.trim();
      if (/^\[[^[\]]+\]$/.test(t)) return true;
      if (/^\([^()]{1,24}\)$/.test(t) && a.closest('.panel__heading, .sidebar, h3.heading, h2.page__title')) return true;
      const prev = a.previousSibling, next = a.nextSibling;
      if (prev?.nodeType !== 3 || next?.nodeType !== 3 || !/^\s*[\]|]/.test(next.textContent)) return false;
      if (/\[\s*$/.test(prev.textContent)) return true;
      // A "|" only counts inside an open bracket, as in [ DL | RP | PL ], not between plain tabs like A | B | C
      if (!/\|\s*$/.test(prev.textContent)) return false;
      let text = '';
      for (let n = a.previousSibling; n; n = n.previousSibling) text = (n.nodeType === 3 ? n.textContent : '') + text;
      return text.lastIndexOf('[') > text.lastIndexOf(']');
    };
    const chip = (a) => {
      const raw = a.textContent.trim(), fold = raw.match(/^\[([+-])\]\s*(.+)$/);
      const label = title((fold ? fold[2] : raw).replace(/[[\]]/g, '').replace(/^\((.*)\)$/, '$1').trim());
      if (!label || /^\d{4}$/.test(label)) return;
      for (const side of ['previousSibling', 'nextSibling']) {
        const n = a[side];
        if (n?.nodeType !== 3) continue;
        n.textContent = side === 'previousSibling' ? n.textContent.replace(/\s*[[|]\s*$/, ' ') : n.textContent.replace(/^\s*[\]|]\s*/, ' ');
        if (/^[\s\]|\-–·]*$/.test(n.textContent)) n.textContent = '';
        else if (side === 'previousSibling') a.classList.add('ptp-lchip--after-text');
      }
      a.classList.add('ptp-lchip');
      // Bookmark: once bookmarked, PTP's link reads "Remove bookmark"
      const isMark = /^(remove )?bookmark$/i.test(label) && a.hasAttribute('onclick');
      const marked = isMark && /^remove/i.test(label);
      if (isMark) {
        if (a.dataset.ptpMarked !== undefined && a.dataset.ptpMarked !== String(marked)) {
          a.classList.remove('ptp-lchip--pop'); void a.offsetWidth; a.classList.add('ptp-lchip--pop');
        }
        a.dataset.ptpMarked = String(marked);
        a.classList.toggle('ptp-lchip--on', marked);
        a.title = marked ? 'Remove From Bookmarks' : 'Add To Bookmarks';
      }
      if (a.closest('tr, .forum-post__heading, .basic-movie-list__torrent__action, small, sup, h2, h3, .panel__heading, .sidebar')) a.classList.add('ptp-lchip--sm');
      const ic = fold ? (fold[1] === '+' ? ICON.down : ICON.up) : iconFor(label);
      a.innerHTML = (ic ? `<span class="ptp-lchip__i">${ic}</span>` : '') + `<span class="ptp-lchip__l"></span>`;
      a.lastChild.textContent = marked ? 'Bookmarked' : label;
      // "Add A Tag", "Add A Similar Movie"… in a box heading: a square + button right beside the chevron
      if (/^add\b/i.test(label) && a.closest('.panel__heading') && !a.closest('.ptp-panel-right')) {
        a.classList.add('ptp-hadd');
        a.title = label; a.setAttribute('aria-label', label);
        a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>';
      }
    };
    const seen = new WeakSet();
    const scan = () => {
      const root = $('#content') || document.body;
      const todo = [];
      for (const a of root.querySelectorAll('a')) {
        if (seen.has(a)) continue;   // Plain links already checked are skipped on later passes, so big pages stay quick
        if (a.closest(SKIP)) { seen.add(a); continue; }
        if (a.classList.contains('ptp-lchip')) { if (!a.classList.contains('ptp-hadd') && (/[[\]]/.test(a.textContent) || !a.querySelector('.ptp-lchip__l'))) todo.push(a); continue; }
        if (a.classList.contains('linkbox__link') || (a.classList.contains('release-name-movie-list__movie__action') && a.closest('.ptp-nf')) || a.parentElement?.matches('.basic-movie-list__torrent__action, .ptp-pf__a') || /^\[[+-]\]\s*\S/.test(a.textContent.trim()) || bracketed(a)) todo.push(a);
        else seen.add(a);
      }
      todo.forEach(chip);
      // A row where only some links got an icon reads as uneven, so those rows go text-only
      for (const parent of new Set(todo.map((a) => a.parentElement))) {
        const chips = [...parent.children].filter((c) => c.matches('a.ptp-lchip'));
        if (chips.some((c) => !c.querySelector('.ptp-lchip__i'))) chips.forEach((c) => c.querySelector('.ptp-lchip__i')?.remove());
      }
      for (const s of root.querySelectorAll('.basic-movie-list__torrent__action')) for (const n of [...s.childNodes]) if (n.nodeType === 3 && /^[\s[\]|]*$/.test(n.textContent)) n.textContent = '';
    };
    document.head.append(h('style', { id: 'ptp-noir-chips' }, `
      a.ptp-lchip { word-spacing: normal; display: inline-flex; align-items: center; gap: 6px; height: 28px; margin: 3px 6px 3px 0; padding: 0 10px; vertical-align: middle;
        border: 1px solid var(--border-strong, #333); border-radius: var(--radius, 6px); background: var(--raised, #181818);
        color: var(--muted, #9b9a95) !important; font-size: 12.5px; font-weight: 500; line-height: 1; white-space: nowrap; text-decoration: none !important;
        text-transform: none !important; letter-spacing: 0 !important;
        transition: color .24s, border-color .24s, background-color .24s, transform .18s var(--out, cubic-bezier(.2, .7, .2, 1)); }
      a.ptp-lchip:active { transform: scale(.97); }
      a.ptp-lchip:hover { color: var(--accent, #c8a96a) !important; border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent);
        background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); }
      a.ptp-lchip.linkbox__link--current { color: var(--accent, #c8a96a) !important; border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent);
        background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); }
      a.ptp-lchip.ptp-lchip--on { color: var(--accent, #c8a96a) !important; border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent);
        background: color-mix(in srgb, var(--accent, #c8a96a) 10%, transparent); }
      a.ptp-lchip--on .ptp-lchip__i svg :is(path, rect, circle) { fill: currentColor; }
      a.ptp-lchip--pop { animation: ptp-lchip-pop .32s ease-out; }
      @keyframes ptp-lchip-pop { 40% { transform: scale(1.08); } }
      @media (prefers-reduced-motion: reduce) { a.ptp-lchip--pop { animation: none; } }
      a.ptp-lchip--sm { height: 22px; margin: 0 4px 0 0; padding: 0 7px; gap: 5px; font-size: 11.5px; }
      .ptp-lchip__i { display: inline-flex; }
      .ptp-lchip__i svg { width: 14px; height: 14px; }
      a.ptp-lchip--sm .ptp-lchip__i svg { width: 12px; height: 12px; }
      a.ptp-lchip.ptp-lchip--after-text { margin-left: 8px; }   /* After --sm, whose margin would cancel it */
      :is(h2, h3) > small:has(> a.ptp-lchip) { margin-left: 8px; }
      .linkbox > .linkbox { display: contents !important; }   /* Top 10 nests one link row inside another */
      :not(.ptp-lchip, br) + a.ptp-lchip--sm { margin-left: 8px; }   /* Breathing room after text, e.g. the time before Quote */
      .linkbox:has(> a.ptp-lchip) { display: flex; flex-wrap: wrap; align-items: center; }
      .linkbox:has(> a.ptp-lchip) > strong { margin-right: 10px; color: var(--faint, #62615d); font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; }
      .basic-movie-list__torrent__action { display: inline-flex; align-items: center; margin-right: 6px; }
    `));
    scan();
    onPageChange(scan);
  });

  // Comments on movie pages: avatar, name, vote and actions rebuilt into one of four layouts (Noir Suite → Movie Pages → Comments)
  safe(function noirComments() {
    const style = CONFIG.commentStyle;
    const box = $('#comments-container');
    if (!style || !box) return;
    document.documentElement.classList.add('noir-cm', `noir-cm--${style}`);
    document.documentElement.dataset.ptpCmAv = ['small', 'medium', 'large'].includes(CONFIG.commentAvatar) ? CONFIG.commentAvatar : 'medium';
    const bare = (a) => { a.textContent = a.textContent.replace(/^\s*\[|\]\s*$/g, '').replace(/^Report Comment$/, 'Report').trim(); return a; };
    const build = (post) => {
      const head = $(':scope > .forum-post__heading', post), pair = $(':scope > .forum-post__avatar-and-body', post);
      const body = pair && $(':scope > .forum-post__body', pair), avatar = pair && $(':scope > .forum-post__avatar', pair);
      if (!head || !body) return;
      const who = $('strong', head);
      let rank = '';
      if (who) for (const n of [...who.childNodes]) {
        if (n.nodeType !== 3) continue;
        const m = n.textContent.match(/\(([^)]+)\)/);
        if (m) rank = m[1].trim();
        n.remove();
      }
      const id = $('.forum-post__id', head), time = $('.time', head);
      const acts = h('span.ptp-cm__acts', {}, id, $$('a', head).filter((a) => !who?.contains(a) && a !== id).map(bare));
      const old = $('.forum-post__movie-vote', body);
      let vote = null;
      if (old) {
        const pct = parseInt(old.textContent, 10) || 0;
        vote = h('span.ptp-cm__vote', { style: `--v:${Math.max(0, Math.min(100, pct))}%` },
          $('img', old), h('b', {}, `${pct}%`), h('small', {}, 'Rated'), h('i.ptp-cm__bar', {}, h('i')));
        old.remove();
        post.classList.add('ptp-cm--voted');
      }
      const meta = h('div.ptp-cm__meta', {},
        h('span.ptp-cm__who', {}, who, rank ? h('span.ptp-cm__rank', {}, rank) : null, style === 'badge' || style === 'thread' ? vote : null,
          style !== 'badge' ? time : null),
        style === 'badge' ? h('span.ptp-cm__sub', {}, time) : null,
        acts);
      const av = h('div.forum-post__avatar.ptp-cm__av', {}, avatar ? [...avatar.children].filter((i) => !i.matches('.forum-post__avatar__partyhat')) : null);
      head.replaceChildren(...(style === 'thread' ? [] : style === 'rail' ? [meta] : [av, meta]));
      head.removeAttribute('style');
      pair.remove();
      if (style === 'rail') post.append(av, head, body, h('div.ptp-cm__rail', {}, vote || h('small', {}, 'No Vote')));
      else if (style === 'meter') post.append(...[head, vote, body].filter(Boolean));
      else if (style === 'thread') post.append(av, h('div.ptp-cm__main', {}, meta, body));
      else post.append(head, body);
      head.classList.add('ptp-cm__head');
      post.classList.add('ptp-cm');
    };
    const scan = () => $$('#comments-container > .forum-post:not(.ptp-cm)').forEach((p) => { try { build(p); } catch (e) { post_fail(p, e); } });
    const post_fail = (p, e) => { p.classList.add('ptp-cm', 'ptp-cm--raw'); console.warn('[PTP Noir Suite] comment', e); };
    document.head.append(h('style', { id: 'ptp-noir-comments' }, `
      html.noir-cm { --cm-size: 56px; }
      html.noir-cm--rail { --cm-size: 72px; } html.noir-cm--rail[data-ptp-cm-av="small"] { --cm-size: 48px; } html.noir-cm--rail[data-ptp-cm-av="large"] { --cm-size: 96px; }
      html.noir-cm--badge { --cm-size: 56px; } html.noir-cm--badge[data-ptp-cm-av="small"] { --cm-size: 40px; } html.noir-cm--badge[data-ptp-cm-av="large"] { --cm-size: 72px; }
      html.noir-cm--meter { --cm-size: 48px; } html.noir-cm--meter[data-ptp-cm-av="small"] { --cm-size: 34px; } html.noir-cm--meter[data-ptp-cm-av="large"] { --cm-size: 64px; }
      html.noir-cm--thread { --cm-size: 52px; } html.noir-cm--thread[data-ptp-cm-av="small"] { --cm-size: 36px; } html.noir-cm--thread[data-ptp-cm-av="large"] { --cm-size: 72px; }
      html.noir-cm .ptp-cm { --cm-av: var(--cm-size); position: relative; }
      html.noir-cm .ptp-cm__av { flex: none; width: var(--cm-av) !important; height: var(--cm-av); padding: 0 !important; border: 0 !important; }
      html.noir-cm .ptp-cm__av img { display: block; width: 100% !important; height: 100% !important; max-width: none !important; object-fit: cover; border-radius: var(--radius); }
      html.noir-cm .ptp-cm__av > div { width: 100%; height: 100%; }
      html.noir-cm .ptp-cm__av .forum-post__avatar__partyhat { display: none !important; }
      html.noir-cm .ptp-cm__av canvas { width: 100% !important; height: 100% !important; object-fit: cover; border-radius: var(--radius); }
      html.noir-cm .ptp-cm__meta { display: flex; align-items: center; gap: 4px 12px; flex-wrap: wrap; flex: 1; min-width: 0; }
      html.noir-cm .ptp-cm__who { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
      html.noir-cm .ptp-cm__who strong { display: inline-flex; align-items: center; gap: 4px; }
      html.noir-cm .ptp-cm__who .username { color: var(--text) !important; font-weight: var(--weight-strong); font-size: 14px; }
      html.noir-cm .ptp-cm__who img { vertical-align: middle; }
      html.noir-cm .ptp-cm__rank { padding: 0 6px; border: 1px solid var(--border); border-radius: 4px; color: var(--faint); font-size: 10.5px; line-height: 17px; letter-spacing: .08em; text-transform: uppercase; }
      html.noir-cm .ptp-cm .time { color: var(--faint); font-size: 12px; }
      html.noir-cm .ptp-cm__acts { display: inline-flex; align-items: center; gap: 14px; margin-left: auto; font-size: 12px; }
      html.noir-cm .ptp-cm__acts a { color: var(--faint) !important; }
      html.noir-cm .ptp-cm__acts a:hover { color: var(--text) !important; }
      html.noir-cm .ptp-cm .forum-post__body { max-width: none !important; }
      html.noir-cm .ptp-cm__vote { display: inline-flex; align-items: center; gap: 6px; color: var(--accent); white-space: nowrap; }
      html.noir-cm .ptp-cm__vote img { width: 18px !important; height: 18px !important; vertical-align: middle; }
      html.noir-cm .ptp-cm__vote b { font-weight: 700; }
      html.noir-cm .ptp-cm__vote small { font-size: 10.5px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; }
      html.noir-cm .ptp-cm__bar { display: none; }

      /* Rail: avatar | name line and text | the vote in its own column */
      html.noir-cm--rail .ptp-cm { display: grid; grid-template-columns: calc(var(--cm-size) + 28px) minmax(0, 1fr) 96px; grid-template-rows: auto 1fr; }
      html.noir-cm--rail .ptp-cm .ptp-cm__av { grid-column: 1; grid-row: 1 / 3; align-self: start; margin: 14px; }
      html.noir-cm--rail .ptp-cm::before { content: ""; grid-column: 1; grid-row: 1 / 3; border-right: 1px solid var(--hairline); pointer-events: none; }
      html.noir-cm--rail .ptp-cm__head { grid-column: 2; grid-row: 1; padding: 12px 16px 2px !important; background: none !important; border: 0 !important; }
      html.noir-cm--rail .ptp-cm .forum-post__body { grid-column: 2; grid-row: 2; padding: 4px 16px 14px !important; }
      html.noir-cm--rail .ptp-cm__rail { grid-column: 3; grid-row: 1 / 3; display: flex; align-items: center; justify-content: center; border-left: 1px solid var(--hairline); }
      html.noir-cm--rail .ptp-cm--voted .ptp-cm__rail { background: color-mix(in srgb, var(--accent) 7%, transparent); }
      html.noir-cm--rail .ptp-cm__rail > small { color: var(--faint); font-size: 10px; letter-spacing: .1em; text-transform: uppercase; }
      html.noir-cm--rail .ptp-cm__rail .ptp-cm__vote { flex-direction: column; gap: 4px; }
      html.noir-cm--rail .ptp-cm__rail .ptp-cm__vote img { width: 22px !important; height: 22px !important; }
      html.noir-cm--rail .ptp-cm__rail .ptp-cm__vote b { font-size: 24px; line-height: 1; }
      html.noir-cm--rail .ptp-cm__rail .ptp-cm__vote small { color: var(--muted); font-size: 10px; }

      /* Badge: avatar in the header, the vote as a brass badge beside the name */
      html.noir-cm--badge .ptp-cm__head { display: flex !important; align-items: center; gap: 12px !important; padding: 10px 14px !important; }
      html.noir-cm--badge .ptp-cm__meta { display: grid; grid-template-columns: minmax(0, 1fr) auto; row-gap: 0; }
      html.noir-cm--badge .ptp-cm__acts { grid-column: 2; grid-row: 1 / 3; }
      html.noir-cm--badge .ptp-cm__who { grid-column: 1; grid-row: 1; }
      html.noir-cm--badge .ptp-cm__sub { grid-column: 1; grid-row: 2; line-height: 1.3; }
      html.noir-cm--badge .ptp-cm__vote { height: 26px; padding: 0 10px; border: 1px solid color-mix(in srgb, var(--accent) 38%, transparent); border-radius: var(--radius); background: color-mix(in srgb, var(--accent) 12%, transparent); font-size: 13px; }
      html.noir-cm--badge .ptp-cm__vote small { opacity: .8; }
      html.noir-cm--badge .ptp-cm .forum-post__body { padding: 12px 14px 14px calc(var(--cm-size) + 26px) !important; }

      /* Meter: a brass bar filled to the vote under the name line */
      html.noir-cm--meter .ptp-cm__head { display: flex !important; align-items: center; gap: 10px !important; padding: 10px 14px !important; background: none !important; border: 0 !important; }
      html.noir-cm--meter .ptp-cm > .ptp-cm__vote { display: flex; gap: 10px; margin: 0 14px 2px; padding: 8px 12px; border: 1px solid color-mix(in srgb, var(--accent) 25%, transparent); border-radius: var(--radius); background: color-mix(in srgb, var(--accent) 7%, transparent); }
      html.noir-cm--meter .ptp-cm > .ptp-cm__vote b { order: 3; min-width: 38px; text-align: right; font-size: 14px; }
      html.noir-cm--meter .ptp-cm > .ptp-cm__vote small { order: 1; }
      html.noir-cm--meter .ptp-cm > .ptp-cm__vote .ptp-cm__bar { order: 2; display: block; flex: 1; height: 6px; border-radius: 3px; background: rgba(255, 255, 255, .06); overflow: hidden; }
      html.noir-cm--meter .ptp-cm__bar > i { display: block; width: var(--v); height: 100%; background: var(--accent); }
      html.noir-cm--meter .ptp-cm .forum-post__body { padding: 10px 14px 14px calc(var(--cm-size) + 24px) !important; }

      /* Thread: no header bar, a solid brass chip on the name line, actions on hover */
      html.noir-cm--thread .ptp-cm { display: flex; gap: 12px; padding: 12px 14px; }
      html.noir-cm--thread .ptp-cm > .ptp-cm__head { display: none !important; }
      html.noir-cm--thread .ptp-cm__main { flex: 1; min-width: 0; }
      html.noir-cm--thread .ptp-cm__meta { margin-bottom: 4px; line-height: 1.4; }
      html.noir-cm--thread .ptp-cm .forum-post__body { padding: 0 !important; }
      html.noir-cm--thread .ptp-cm__vote { height: 22px; padding: 0 8px; border-radius: 5px; background: var(--accent); color: var(--accent-text, #0a0a0a); font-size: 12px; }
      html.noir-cm--thread .ptp-cm__vote small { display: none; }
      html.noir-cm--thread .ptp-cm__vote img { width: 15px !important; height: 15px !important; }
      html.noir-cm--thread .ptp-cm__acts { opacity: 0; transition: opacity .15s; }
      html.noir-cm--thread .ptp-cm:is(:hover, :focus-within) .ptp-cm__acts { opacity: 1; }

      @media (max-width: 760px) {
        html.noir-cm--rail .ptp-cm { grid-template-columns: 56px minmax(0, 1fr) 64px; }
        html.noir-cm--rail .ptp-cm .ptp-cm__av { --cm-av: 36px; margin: 12px 10px; }
        html.noir-cm--rail .ptp-cm__rail .ptp-cm__vote b { font-size: 18px; }
        html.noir-cm:is(.noir-cm--badge, .noir-cm--meter) .ptp-cm .forum-post__body { padding-left: 14px !important; }
        html.noir-cm .ptp-cm .forum-post__avatar { display: block !important; }
      }
    `));
    scan();
    onPageChange(scan);
  });

  // Movie cards in the cover grid: Noir's own hover in one of four styles (Noir Suite → Search → Movie Card Hover)
  safe(function movieCardHover() {
    const style = CONFIG.cardHover;
    if (!style || style === 'ptp') return;
    // Browse can switch to Cover view without a reload: set up each new grid as it appears
    if (!movieCardHover.watching && $('#browse_settings')) {
      movieCardHover.watching = true;
      let queued = false;
      new MutationObserver(() => {
        if (queued) return; queued = true;
        requestAnimationFrame(() => { queued = false; const l = $('.cover-movie-list'); if (l && !l.dataset.ptpMh) safe(movieCardHover); });
      }).observe($('#content') || document.body, { childList: true, subtree: true });
    }
    const grid = $('.cover-movie-list');
    if (!grid || grid.dataset.ptpMh) return;
    grid.dataset.ptpMh = '1';
    const data = () => (unsafeWindow.PageData?.Movies || []);
    const movieOf = (card) => {
      const id = $('a.cover-movie-list__movie__cover-link', card)?.getAttribute('href')?.match(/id=(\d+)/)?.[1];
      return id ? data().find((m) => String(m.GroupId) === id) : null;
    };
    const SVG = CLASSIC_ICONS ? {
      play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
      mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 4h12v16l-6-4-6 4z"/></svg>',
      star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4l2.4 5 5.6.8-4 3.9 1 5.5L12 16.6 7 19.2l1-5.5-4-3.9 5.6-.8z"/></svg>',
      x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>',
      out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5"/></svg>',
    } : {
      play: NSVG('play'),
      mark: NSVG('bookmark'),
      star: NSVG('star'),
      x: NSVG('x'),
      out: NSVG('external-link'),
    };
    const ico = (n) => { const s = h('span.ptp-mh__i'); s.innerHTML = SVG[n]; return s; };
    const esc = (s) => String(s ?? '').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"');

    // Trailer in a Noir lightbox
    function trailer(id) {
      const f = h('iframe', { src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true });
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      const dlg = h('dialog', { id: 'ptp-mh-trailer' }, h('button.ptp-mh-x', { type: 'button', 'aria-label': 'Close', onclick: () => dlg.close() }, ico('x')), f);
      dlg.addEventListener('close', () => dlg.remove());
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg); dlg.showModal();
    }
    function bookmark(m, btn) {
      const on = btn.classList.contains('is-on');
      const post = { action: on ? 'remove' : 'add', groupid: m.GroupId, type: 0 };
      const $j = unsafeWindow.$jq || unsafeWindow.jQuery;
      const sign = unsafeWindow.AddAntiCsrfTokenToPostData;
      if (!$j || !sign) { location.href = `torrents.php?id=${m.GroupId}`; return; }
      btn.disabled = true;
      $j.ajax({ url: 'bookmarks.php', type: 'POST', data: sign(post),
        success: () => { m.Bookmarked = !on; btn.classList.toggle('is-on', !on); btn.lastChild.textContent = !on ? 'Bookmarked' : 'Bookmark'; },
        complete: () => { btn.disabled = false; } });
    }
    const QUAL = [['Sd', 'SD'], ['Hd', 'HD'], ['Uhd', 'UHD']];
    // What is actually on offer in each quality: resolution plus source (WEB, Blu-ray, Remux, Disc …)
    const QNAME = { 'Standard Definition': 'Sd', 'High Definition': 'Hd', 'Ultra High Definition': 'Uhd' };
    const tmp = document.createElement('div');
    // Which torrent a quality label stands for: the first one of that kind in the movie's list
    const OFFER_IDS = new WeakMap();
    const remember = (out, key, label, id) => { if (!id) return; const ids = OFFER_IDS.get(out) || {}; ids[`${key}|${label}`] ??= id; OFFER_IDS.set(out, ids); };
    const offerLink = (m, q, key, label, cls = '') => {
      const id = OFFER_IDS.get(q)?.[`${key}|${label}`];
      return h(`a${cls}`, { href: `torrents.php?id=${m.GroupId}${id ? `&torrentid=${id}` : ''}`, title: id ? 'Open This Torrent' : 'Open This Movie' }, label);
    };
    const synText = (s) => esc(s).replace(/(<|&lt;)br\s*\/?(>|&gt;)/gi, ' ').replace(/\s{2,}/g, ' ').trim();
    function sortOffer(out) {
      const order = (x) => { const r = parseInt(x, 10) || (/PAL|NTSC/i.test(x) ? 576 : 0); return r * 10 + (/remux/i.test(x) ? 3 : /disc/i.test(x) ? 4 : /blu/i.test(x) ? 2 : /web/i.test(x) ? 1 : 0); };
      for (const k of Object.keys(out)) out[k].sort((a, b) => order(a) - order(b));
      return out;
    }
    function offer(m) {
      const out = { Sd: [], Hd: [], Uhd: [] };
      for (const g of m.GroupingQualities || []) {
        const key = QNAME[g.QualityName] || (/ultra/i.test(g.QualityName) ? 'Uhd' : /high/i.test(g.QualityName) ? 'Hd' : /standard/i.test(g.QualityName) ? 'Sd' : null);
        if (!key) continue;
        for (const t of g.Torrents || []) {
          tmp.innerHTML = t.Title || '';
          const text = ($('a.torrent-info-link', tmp) || tmp).textContent;
          const parts = text.split('/').map((x) => x.trim()).filter(Boolean);
          const low = parts.map((x) => x.toLowerCase());
          const res = parts.find((x) => /^\d{3,4}[pi]$|^(PAL|NTSC)$/i.test(x)) || '';
          const disc = low.some((x) => /^(m2ts|iso|vob ifo|bd25|bd50|bd66|bd100|dvd5|dvd9)$/.test(x));
          const remux = low.some((x) => x.includes('remux'));
          const srcRaw = parts.find((x) => /^(WEB|Blu-ray|HD-DVD|DVD|HDTV|TV|VHS|Laserdisc)$/i.test(x)) || '';
          const src = remux ? 'Remux' : disc ? (/dvd/i.test(srcRaw) ? 'DVD Disc' : 'Disc') : srcRaw.replace(/^Blu-ray$/i, 'Blu-ray');
          const label = [res, src].filter(Boolean).join(' ');
          if (label && !out[key].includes(label)) out[key].push(label);
          if (label) remember(out, key, label, t.TorrentId);
        }
      }
      sortOffer(out);
      const q = m.TorrentSummary || {};
      for (const [k] of QUAL) if (!out[k].length && q[k]?.length) out[k] = [...q[k]];   // Ungrouped lists only give resolutions
      return out;
    }
    function details(m, { synopsis = true, compact = false } = {}) {
      const url = `torrents.php?id=${m.GroupId}`;
      const dirs = (m.Directors || []).map((d, i) => [i ? ', ' : '', h('a', { href: `artist.php?id=${d.Id}` }, esc(d.Name))]);
      const ratings = h('div.ptp-mh__rt', {},
        m.ImdbRating ? [h('a.ptp-mh__imdb', { href: `https://www.imdb.com/title/${m.ImdbId}/`, target: '_blank', rel: 'noopener' }, 'IMDb'), h('b', {}, m.ImdbRating)] : null,
        m.PtpRating ? [h('span.ptp-mh__dot', {}, '·'), h('a.ptp-mh__ptp', { href: `torrents.php?action=ratings&id=${m.GroupId}` }, 'PTP'), h('b', {}, `${m.PtpRating}%`)] : null,
        !compact && m.Tags?.length ? [h('span.ptp-mh__dot', {}, '·'), h('span.ptp-mh__tags', {}, m.Tags.slice(0, 4).map((t, i) => [i ? ', ' : '', h('a', { href: `torrents.php?taglist=${encodeURIComponent(t)}` }, t)]))] : null);
      const q = offer(m);
      const formats = QUAL.filter(([k]) => q[k]?.length);
      const fmt = compact
        ? h('div.ptp-mh__chips', {}, formats.map(([, n]) => h('span', {}, n)))
        : h('div.ptp-mh__fmt', {}, formats.map(([k, n]) => h('div', {}, h('i', {}, n), q[k].flatMap((x, i) => [i ? ' · ' : '', offerLink(m, q, k, x)]))));
      const bm = h('button.ptp-mh__b', { type: 'button', className: `ptp-mh__b${m.Bookmarked ? ' is-on' : ''}`, onclick: (e) => { e.preventDefault(); bookmark(m, bm); } }, ico('mark'), compact ? '' : (m.Bookmarked ? 'Bookmarked' : 'Bookmark'));
      const btns = h(`div.ptp-mh__btns${compact ? '.ptp-mh__btns--icons' : ''}`, {},
        m.YoutubeId ? h('button.ptp-mh__b.ptp-mh__b--pri', { type: 'button', 'aria-label': 'Play Trailer', onclick: (e) => { e.preventDefault(); trailer(m.YoutubeId); } }, ico('play'), compact ? '' : 'Trailer') : null,
        bm, h('a.ptp-mh__b', { href: `${url}#ratings`, 'aria-label': 'Rate' }, ico('star'), compact ? '' : 'Rate'),
        m.ImdbId ? h('a.ptp-mh__b.ptp-mh__b--imdb', { href: `https://www.imdb.com/title/${m.ImdbId}/`, target: '_blank', rel: 'noopener', 'aria-label': 'Open On IMDb' }, h('span.ptp-mh__imdbmark', {}, 'IMDb'), compact ? '' : ico('out')) : null);
      return [
        h('a.ptp-mh__t', { href: url }, esc(m.Title), ' ', h('span.ptp-mh__yr', {}, m.Year)),
        dirs.length ? h('div.ptp-mh__by', {}, 'By ', dirs) : null,
        ratings,
        compact && m.Tags?.length ? h('div.ptp-mh__by', {}, m.Tags.slice(0, 3).join(', ')) : null,
        synopsis && m.Synopsis ? h('p.ptp-mh__syn', {}, synText(m.Synopsis)) : null,
        formats.length ? fmt : null,
        btns,
      ];
    }

    // Every torrent of a movie, not just the ones your browse filters let through (fetched once per movie, kept for the session)
    const FULL = new Map();
    const labelOf = (res, src, remaster, container, codec) => {
      const remux = /remux/i.test(remaster || '');
      const disc = /^(m2ts|iso|vob ifo)$/i.test(container || '') || /^(bd25|bd50|bd66|bd100|dvd5|dvd9)$/i.test(codec || '');
      const s = remux ? 'Remux' : disc ? (/dvd/i.test(src || '') ? 'DVD Disc' : 'Disc') : (src || '');
      return [res, s].filter(Boolean).join(' ');
    };
    function fullOffer(m) {
      if (FULL.has(m.GroupId)) return FULL.get(m.GroupId);
      const job = fetch(`torrents.php?id=${m.GroupId}&json=1`, { credentials: 'include', headers: { Accept: 'application/json' } })
        .then((r) => r.json()).then((j) => {
          const out = { Sd: [], Hd: [], Uhd: [] };
          for (const t of j.Torrents || []) {
            const key = QNAME[t.Quality] || (/ultra/i.test(t.Quality) ? 'Uhd' : /high/i.test(t.Quality) ? 'Hd' : 'Sd');
            const label = labelOf(t.Resolution, t.Source, t.RemasterTitle, t.Container, t.Codec);
            if (label && !out[key].includes(label)) out[key].push(label);
            if (label) remember(out, key, label, t.Id);
          }
          return sortOffer(out);
        }).catch(() => null);
      FULL.set(m.GroupId, job);
      return job;
    }

    // Expand In Place: ratings under the poster; title, genres, synopsis
    const buildStacks = (m, q, pref) => QUAL.filter(([k]) => q[k]?.length).map(([k, n]) => h('div.ptp-mh__stack', {}, h('i', {}, n),
      q[k].map((x) => offerLink(m, q, k, x, pref && pref[k]?.includes(x) ? '.is-pref' : ''))));
    function expandParts(m) {
      const url = `torrents.php?id=${m.GroupId}`;
      const all = details(m);   // [title, by, ratings, -, synopsis, formats, buttons]
      const stacks = buildStacks(m, offer(m));
      const big = (label, value, href) => h('a.ptp-mh__big', { href, ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) }, h('small', {}, label), h('b', {}, value));
      const ratings = h('div.ptp-mh__under', {},
        m.ImdbRating ? big('IMDb', m.ImdbRating, `https://www.imdb.com/title/${m.ImdbId}/`) : null,
        m.PtpRating ? big('PTP', `${m.PtpRating}%`, `torrents.php?action=ratings&id=${m.GroupId}`) : null);
      const body = h('div.ptp-mh__body', {},
        all[0], all[1],
        m.Tags?.length ? h('div.ptp-mh__genres', {}, m.Tags.slice(0, 4).map((t, i) => [i ? ', ' : '', h('a', { href: `torrents.php?taglist=${encodeURIComponent(t)}` }, t)])) : null,
        m.Synopsis ? h('p.ptp-mh__syn', {}, synText(m.Synopsis)) : null,
        h('div.ptp-mh__stacks', {}, stacks),
        all[6]);
      return { ratings, body, url };
    }

    const list = $('.cover-movie-list');
    let open = null, timer = 0, closeTimer = 0;
    const veil = h('div.ptp-mh-veil');   // One dark layer behind the open card instead of dimming every card
    document.body.append(veil);
    const close = () => {
      clearTimeout(timer);
      if (!open) return;
      const o = open; open = null;
      list.classList.remove('ptp-mh-dim');
      veil.classList.remove('is-on');
      o.card.classList.remove('ptp-mh-hot');
      if (o.el?.dataset.shut) { o.el.classList.remove('is-open'); o.el.classList.add('is-closing'); o.el.style.clipPath = o.el.dataset.shut; setTimeout(() => o.el.remove(), 240); }
      else if (o.el) { o.el.classList.add('is-out'); setTimeout(() => o.el.remove(), 160); }
    };
    const show = (card) => {
      const m = movieOf(card);
      if (!m) return;
      close();
      const cover = $('a.cover-movie-list__movie__cover-link', card);
      const r = card.getBoundingClientRect(), cr = cover.getBoundingClientRect();
      let el = null;
      if (style === 'expand') {
        // Exactly the movie card's box to begin with: same top, height, corners and poster spot, then it opens sideways
        const sameRow = (c) => { const b = c && c.offsetWidth ? c.getBoundingClientRect() : null; return b && Math.abs(b.top - r.top) < 2 ? b : null; };
        const nx = sameRow(card.nextElementSibling), pv = sameRow(card.previousElementSibling);
        const gap = nx ? nx.left - r.right : pv ? r.left - pv.right : parseFloat(getComputedStyle(list).columnGap) || 18;
        const vw = document.documentElement.clientWidth;
        // With rounded cards, reach a little past the third card so its corner never shows behind the panel's corner
        const cardRad = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0, over = cardRad ? Math.min(Math.max(gap - 2, 0), Math.max(4, cardRad)) : 0;
        const w = Math.min(r.width * 3 + gap * 2 + over, vw - 16);
        const toLeft = r.left + w > vw - 8;
        const ccs = getComputedStyle(card), pcs = getComputedStyle(cover);
        const radius = parseFloat(ccs.borderTopLeftRadius) || 0;
        const left = toLeft ? r.right - w : r.left;
        el = h('div.ptp-mh.ptp-mh--expand', { style: `width:${w}px;height:${r.height}px;top:${r.top}px;left:${left}px;border-radius:${radius}px;` },
          h('a.ptp-mh__poster', { href: `torrents.php?id=${m.GroupId}`, style: `position:absolute;top:${cr.top - r.top}px;${toLeft ? `right:${r.right - cr.right}px` : `left:${cr.left - r.left}px`};width:${cr.width}px;height:${cr.height}px;`
            + `border-radius:${pcs.borderTopLeftRadius};background:${pcs.backgroundColor} url("${m.Cover}") ${pcs.backgroundPosition} / ${pcs.backgroundSize} no-repeat;` }),
          ...(() => { const x = expandParts(m); x.body.style.cssText = `${toLeft ? 'right' : 'left'}:${r.width + 16}px;${toLeft ? 'left' : 'right'}:16px;top:${cr.top - r.top + 12}px;`;
            x.ratings.style.cssText = `${toLeft ? 'right' : 'left'}:${cr.left - r.left}px;top:${cr.bottom - r.top}px;width:${cr.width}px;`; return [x.ratings, x.body]; })());
        if (toLeft) el.classList.add('is-left');
        const shut = w - r.width;
        el.dataset.shut = toLeft ? `inset(0 0 0 ${shut}px round ${radius}px)` : `inset(0 ${shut}px 0 0 round ${radius}px)`;
        el.dataset.open = `inset(0 0 0 0 round ${radius}px)`;
        el.style.clipPath = el.dataset.shut;
        veil.classList.add('is-on');
      } else if (style === 'peek') {
        const w = 340, vw = document.documentElement.clientWidth;
        const right = r.right + 14 + w <= vw;
        el = h('div.ptp-mh.ptp-mh--peek', { className: `ptp-mh ptp-mh--peek ${right ? 'is-right' : 'is-left'}`, style: `width:${w}px;top:${cr.top - 6}px;left:${right ? r.right + 14 : r.left - 14 - w}px;` }, details(m));
      } else if (style === 'lift') {
        el = h('div.ptp-mh-lift', {}, details(m, { synopsis: false, compact: true }));
        cover.append(el);
      } else if (style === 'drawer') {
        const cards = $$('.cover-movie-list__movie', list);
        const last = cards.filter((c) => c.offsetTop === card.offsetTop).pop() || card;
        el = h('div.ptp-mh-drawer', {},
          h('a.ptp-mh__poster', { href: `torrents.php?id=${m.GroupId}`, style: `background-image:url("${m.Cover}")` }),
          h('div.ptp-mh__body', {}, details(m)),
          h('button.ptp-mh-x', { type: 'button', 'aria-label': 'Close', onclick: close }, ico('x')));
        const caret = r.left + r.width / 2 - list.getBoundingClientRect().left;
        el.style.setProperty('--caret', `${caret}px`);
        last.after(el);
      }
      if (style === 'expand' || style === 'peek') document.body.append(el);
      if (style === 'expand') {
        // The synopsis gives up whole lines until everything fits above the buttons
        const body = $('.ptp-mh__body', el), syn = $('.ptp-mh__syn', el);
        const fitSyn = () => { if (body && syn) { let n = 6; syn.style.webkitLineClamp = n; while (n > 1 && body.scrollHeight > body.clientHeight + 1) syn.style.webkitLineClamp = --n; } };
        fitSyn();
        // Then swap in every quality the movie has, with the ones your filters showed in brass
        const shown = offer(m);
        Promise.resolve(fullOffer(m)).then((full) => {
          if (!full || open?.el !== el) return;
          const more = Object.keys(full).some((k) => full[k].some((x) => !shown[k].includes(x)));
          const box = $('.ptp-mh__stacks', el);
          if (box) { box.replaceChildren(...buildStacks(m, full, more ? shown : null)); fitSyn(); }
        });
        // Start on the next frame so the browser has painted the closed state; then one smooth sweep
        requestAnimationFrame(() => requestAnimationFrame(() => { if (open?.el !== el) return; el.classList.add('is-open'); el.style.clipPath = el.dataset.open; }));
      }
      card.classList.add('ptp-mh-hot');
      open = { card, el };
      if (el && style !== 'drawer') {
        el.addEventListener('mouseleave', (e) => { if (!card.contains(e.relatedTarget)) scheduleClose(); });
        el.addEventListener('mouseenter', () => clearTimeout(closeTimer));
      }
    };
    const scheduleClose = () => { clearTimeout(closeTimer); closeTimer = setTimeout(close, style === 'peek' ? 180 : 60); };
    list.addEventListener('mouseover', (e) => {
      const card = e.target.closest('.cover-movie-list__movie');
      if (!card || (open && open.card === card)) { clearTimeout(closeTimer); return; }
      if (style === 'drawer') return;
      if (scrolledAt && performance.now() - scrolledAt < 220) return;
      clearTimeout(timer); clearTimeout(closeTimer);
      timer = setTimeout(() => show(card), open ? 60 : 260);
    });
    list.addEventListener('mouseleave', (e) => { clearTimeout(timer); if (style === 'drawer') return; if (open?.el && open.el.contains(e.relatedTarget)) return; scheduleClose(); });
    list.addEventListener('mouseout', (e) => {
      const card = e.target.closest('.cover-movie-list__movie');
      if (!card || card.contains(e.relatedTarget)) return;
      clearTimeout(timer);
      if (style !== 'drawer' && open?.card === card && !(open.el && open.el.contains(e.relatedTarget))) scheduleClose();
    });
    if (style === 'drawer') {
      // The drawer opens on click; the poster's own link still works with a second click or Ctrl/⌘-click
      list.addEventListener('click', (e) => {
        const card = e.target.closest('.cover-movie-list__movie');
        if (!card || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
        if (!e.target.closest('a.cover-movie-list__movie__cover-link')) return;
        if (open?.card === card) return;   // Second click: follow the link
        e.preventDefault();
        show(card);
        open?.el?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    }
    let scrolledAt = 0;
    window.addEventListener('scroll', () => {
      if (style !== 'expand' && style !== 'peek') return;
      scrolledAt = performance.now(); clearTimeout(timer); clearTimeout(closeTimer);
      const el = open?.el; close(); el?.remove();
    }, { passive: true });
    // The page moving under a still pointer is not a hover; the next real pointer move is
    list.addEventListener('mousemove', (e) => {
      if (style === 'drawer' || open || !scrolledAt || performance.now() - scrolledAt < 220) return;
      const card = e.target.closest('.cover-movie-list__movie'); if (!card) return;
      scrolledAt = 0; clearTimeout(timer); timer = setTimeout(() => show(card), 260);
    });
    window.addEventListener('resize', close);

    document.head.append(h('style', {}, `
      .qtip:has(.movie-tooltip__title-row) { display: none !important; }
      .cover-movie-list:is([data-mh="expand"], [data-mh="peek"], [data-mh="drawer"]) > .cover-movie-list__movie { transform: none !important; }   /* No hover nudge: the panel sits exactly on the card */
      /* The theme hides stray boxes inside the cover grid; these are ours */
      .cover-movie-list .ptp-mh-lift { display: flex !important; } .cover-movie-list .ptp-mh-drawer { display: grid !important; }
      .cover-movie-list :is(.ptp-mh__body, .ptp-mh__by, .ptp-mh__fmt > div) { display: block !important; }
      .cover-movie-list :is(.ptp-mh__rt, .ptp-mh__chips, .ptp-mh__btns) { display: flex !important; }
      .cover-movie-list .ptp-mh__fmt, .cover-movie-list .ptp-mh__btns--icons { display: grid !important; }
      .ptp-mh, .ptp-mh-lift, .ptp-mh-drawer { --mh-b: var(--border-strong, #333); color: var(--muted, #b8b7b2); font: 500 13px/1.45 var(--font, sans-serif); text-align: left; }
      .ptp-mh a { text-decoration: none; }
      .ptp-mh__i { display: inline-grid; place-items: center; width: 14px; height: 14px; flex: none; } .ptp-mh__i svg { width: 100%; height: 100%; }
      .ptp-mh__t { display: block; color: var(--text, #ecebe6) !important; font: 600 17px/1.25 var(--font-display, var(--font, sans-serif)); }
      .ptp-mh__t:hover { color: var(--accent, #c8a96a) !important; }
      .ptp-mh__yr { color: var(--faint, #62615d); font-weight: 500; font-size: .82em; }
      .ptp-mh__by { margin-top: 2px; color: var(--faint, #7a7975); font-size: 12px; }
      .ptp-mh__by a, .ptp-mh__tags a { color: var(--muted, #9b9a95) !important; } .ptp-mh__by a:hover, .ptp-mh__tags a:hover { color: var(--text) !important; }
      .ptp-mh__rt { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; font-size: 12.5px; }
      .ptp-mh__rt b { color: var(--text, #ecebe6); }
      .ptp-mh__imdb { padding: 1px 5px; border-radius: 3px; background: var(--accent, #c8a96a); color: #0a0a0a !important; font-size: 10px; font-weight: 700; }
      .ptp-mh__ptp { padding: 0 4px; border: 1px solid var(--mh-b); border-radius: 3px; color: var(--muted) !important; font-size: 10px; font-weight: 700; }
      .ptp-mh__dot { color: #444; }
      .ptp-mh__tags { color: var(--faint); }
      .ptp-mh__syn { margin: 10px 0 0; color: var(--muted, #b8b7b2); font-size: 12.5px; line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
      .ptp-mh__fmt { display: grid; gap: 3px; margin-top: 12px; font-size: 12px; color: var(--muted); }
      .ptp-mh__fmt i { display: inline-block; width: 38px; color: var(--faint); font-style: normal; font-weight: 700; font-size: 10px; letter-spacing: .1em; }
      .ptp-mh__chips { display: flex; flex-wrap: wrap; gap: 4px; }
      .ptp-mh__chips span { padding: 0 5px; border: 1px solid var(--mh-b); border-radius: 4px; color: var(--muted); font-size: 10px; font-weight: 700; letter-spacing: .06em; line-height: 16px; }
      .ptp-mh__btns { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
      html .ptp-mh__b { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; margin: 0; padding: 0 11px !important; border: 1px solid var(--mh-b) !important;
        border-radius: 6px !important; background: transparent !important; color: var(--muted) !important; font: 600 12.5px/1 var(--font, sans-serif) !important; box-shadow: none !important; cursor: pointer; }
      html .ptp-mh__b:hover { border-color: #4a4a4a !important; color: var(--text) !important; }
      html .ptp-mh__b--pri { border-color: var(--accent, #c8a96a) !important; background: var(--accent, #c8a96a) !important; color: #0a0a0a !important; }
      html .ptp-mh__b--pri:hover { background: var(--accent-hover, #dcc08a) !important; color: #0a0a0a !important; }
      html .ptp-mh__b.is-on { border-color: color-mix(in srgb, var(--accent, #c8a96a) 50%, transparent) !important; color: var(--accent, #c8a96a) !important; }
      html .ptp-mh__b.is-on .ptp-mh__i svg { fill: currentColor; }
      .ptp-mh__imdbmark { padding: 1px 4px; border-radius: 3px; background: #f5c518; color: #0a0a0a; font: 800 10px/1.2 var(--font, sans-serif); letter-spacing: .02em; }
      html .ptp-mh__b--imdb .ptp-mh__i { width: 12px; height: 12px; }
      .ptp-mh__btns--icons { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); margin-top: 2px; } html .ptp-mh__btns--icons .ptp-mh__b { padding: 0 !important; height: 28px; }
      .ptp-mh__poster { display: block; flex: none; border-radius: 6px; background: #1a1a1a center / cover no-repeat; }
      @keyframes ptp-mh-in { from { opacity: 0; transform: translateY(4px) scale(.985); } }
      /* A · Expand In Place */
      .ptp-mh { position: fixed; z-index: 900; display: flex; gap: 16px; padding: 10px; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 35%, transparent); border-radius: 10px;
        background: var(--panel, #0c0c0c); box-shadow: 0 30px 70px rgba(0, 0, 0, .75); animation: ptp-mh-in .18s var(--out, cubic-bezier(.2, .7, .2, 1)) both; transition: opacity .15s; }
      .ptp-mh.is-left { flex-direction: row-reverse; }
      .ptp-mh.is-out, .ptp-mh-lift.is-out, .ptp-mh-drawer.is-out { opacity: 0; }
      .ptp-mh__body { min-width: 0; flex: 1; padding: 4px 4px 4px 0; }
      .ptp-mh--expand .ptp-mh__body { position: absolute; bottom: 14px; display: flex; flex-direction: column; min-height: 0; padding: 0; overflow: hidden; }
      .ptp-mh--expand .ptp-mh__t { font-size: 18px; }
      .ptp-mh__genres { margin-top: 6px; color: var(--muted, #9b9a95); font-size: 12.5px; }
      .ptp-mh__genres a { color: var(--muted, #9b9a95) !important; } .ptp-mh__genres a:hover { color: var(--text) !important; }
      .ptp-mh--expand .ptp-mh__syn { flex: none; margin-top: 10px; color: #c9c8c3; font-size: 14px; line-height: 1.65; -webkit-line-clamp: 4; }
      .ptp-mh__stacks { display: flex; align-items: flex-start; gap: 8px; margin: auto 0 12px; padding-top: 12px; }
      .ptp-mh__stack { display: flex; flex-direction: column; gap: 4px; min-width: 64px; }
      .ptp-mh__stack i { margin: 0 0 1px 2px; color: var(--faint, #62615d); font-style: normal; font-weight: 700; font-size: 10px; letter-spacing: .12em; }
      .ptp-mh__stack a.is-pref { border-color: color-mix(in srgb, var(--accent, #c8a96a) 55%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 10%, var(--raised, #131313)); color: var(--text) !important; }
      .ptp-mh__stacks:empty { display: none; }
      .ptp-mh__fmt a { color: inherit !important; text-decoration: none !important; } .ptp-mh__fmt a:hover { color: var(--accent, #c8a96a) !important; }
      .ptp-mh__stack a:hover { border-color: var(--accent, #c8a96a); color: var(--text) !important; }
      .ptp-mh__stack a { display: block; text-decoration: none !important; cursor: pointer; padding: 2px 8px; border: 1px solid var(--mh-b); border-radius: 5px; background: var(--raised, #131313); color: var(--muted) !important; font-size: 12px; text-align: center; white-space: nowrap; }
      .ptp-mh--expand .ptp-mh__btns { margin-top: 0; flex-wrap: nowrap; }
      .ptp-mh--expand:not(:has(.ptp-mh__stacks)) .ptp-mh__btns { margin-top: auto; }
      .ptp-mh__under { position: absolute; bottom: 0; box-sizing: border-box; display: flex; align-items: center; gap: 18px; padding: 0 12px; }
      .ptp-mh__big { display: block; color: var(--text, #ecebe6) !important; text-decoration: none; }
      .ptp-mh__big small { display: block; color: var(--faint, #62615d); font: 700 10px/1.2 var(--font, sans-serif); letter-spacing: .12em; text-transform: uppercase; }
      .ptp-mh__big b { font: 600 22px/1.15 var(--font, sans-serif); }
      .ptp-mh__big:hover b { color: var(--accent, #c8a96a); }
      .ptp-mh--expand { display: block; padding: 0; overflow: hidden; box-sizing: border-box; border: 0 !important; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent, #c8a96a) 40%, transparent);
        align-items: flex-start; animation: none; will-change: clip-path; contain: layout paint; transition: clip-path .28s cubic-bezier(.22, .61, .36, 1); }
      .ptp-mh-veil { position: fixed; inset: 0; z-index: 899; background: rgba(0, 0, 0, .5); opacity: 0; pointer-events: none; transition: opacity .25s ease; }
      .ptp-mh-veil.is-on { opacity: 1; }
      .ptp-mh--expand .ptp-mh__body, .ptp-mh--expand .ptp-mh__under { opacity: 0; transform: translateX(-10px); transition: opacity .18s .1s, transform .28s .06s cubic-bezier(.22, .61, .36, 1); }
      .ptp-mh--expand.is-left :is(.ptp-mh__body, .ptp-mh__under) { transform: translateX(10px); }
      .ptp-mh--expand.is-open :is(.ptp-mh__body, .ptp-mh__under) { opacity: 1; transform: none; }
      .ptp-mh--expand.is-closing :is(.ptp-mh__body, .ptp-mh__under) { opacity: 0; transition: opacity .1s; }
      .ptp-mh--expand.is-closing { transition: clip-path .22s cubic-bezier(.4, 0, .6, 1); }
      @media (prefers-reduced-motion: reduce) { .ptp-mh--expand, .ptp-mh--expand :is(.ptp-mh__body, .ptp-mh__under), .ptp-mh-veil { transition: none !important; } }
      .cover-movie-list[data-mh="lift"] > .cover-movie-list__movie { transition: transform .2s var(--out, cubic-bezier(.2, .7, .2, 1)); }
      /* D · Noir Peek */
      .ptp-mh--peek { display: block; padding: 16px; border-color: var(--mh-b); }
      .ptp-mh--peek::before { content: ""; position: absolute; top: 56px; width: 12px; height: 12px; background: #121212; border: 1px solid var(--mh-b); transform: rotate(45deg); }
      .ptp-mh--peek.is-right::before { left: -7px; border-top: 0; border-right: 0; }
      .ptp-mh--peek.is-left::before { right: -7px; border-bottom: 0; border-left: 0; }
      .cover-movie-list__movie.ptp-mh-hot .cover-movie-list__movie__cover-link { outline: 2px solid var(--accent, #c8a96a); outline-offset: 3px; }
      /* B · Lift And Reveal */
      .cover-movie-list[data-mh="lift"] > .cover-movie-list__movie.ptp-mh-hot { z-index: 5; transform: scale(1.07); }
      .cover-movie-list[data-mh="lift"] > .cover-movie-list__movie.ptp-mh-hot .cover-movie-list__movie__cover-link { outline: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 60%, transparent); outline-offset: 0; box-shadow: 0 26px 60px rgba(0, 0, 0, .8); }
      .cover-movie-list[data-mh="lift"] > .cover-movie-list__movie.ptp-mh-hot .cover-movie-list__movie__undercover { visibility: hidden; }
      .cover-movie-list[data-mh="lift"] .cover-movie-list__movie__cover-link { position: relative; overflow: hidden; }
      .ptp-mh-lift { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; gap: 6px; padding: 14px 12px 12px; background: #0d0d0d; border-top: 1px solid rgba(255, 255, 255, .08);
        animation: ptp-mh-up .2s var(--out, cubic-bezier(.2, .7, .2, 1)) both; cursor: default; }
      @keyframes ptp-mh-up { from { transform: translateY(100%); } }
      .ptp-mh-lift .ptp-mh__t { font-size: 14px; } .ptp-mh-lift .ptp-mh__rt { margin: 0; font-size: 11.5px; } .ptp-mh-lift .ptp-mh__by { margin: 0; font-size: 11.5px; }
      /* C · Row Drawer */
      .ptp-mh-drawer { position: relative; grid-column: 1 / -1; display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 24px; padding: 20px; border: 1px solid var(--mh-b); border-radius: 10px; background: #121212;
        animation: ptp-mh-in .2s var(--out, cubic-bezier(.2, .7, .2, 1)) both; }
      .ptp-mh-drawer::before { content: ""; position: absolute; top: -8px; left: calc(var(--caret, 50%) - 7px); width: 13px; height: 13px; background: #121212; border-left: 1px solid var(--mh-b); border-top: 1px solid var(--mh-b); transform: rotate(45deg); }
      .ptp-mh-drawer .ptp-mh__poster { aspect-ratio: 2 / 3; }
      .ptp-mh-drawer .ptp-mh__t { font-size: 22px; } .ptp-mh-drawer .ptp-mh__syn { max-width: 760px; font-size: 13.5px; -webkit-line-clamp: 8; }
      html .ptp-mh-x { position: absolute; top: 12px; right: 12px; display: grid; place-items: center; width: 30px; height: 30px; padding: 0 !important; border: 0 !important; border-radius: 6px !important;
        background: none !important; color: var(--muted) !important; box-shadow: none !important; cursor: pointer; }
      html .ptp-mh-x:hover { background: rgba(255, 255, 255, .06) !important; color: var(--text) !important; } .ptp-mh-x .ptp-mh__i { width: 18px; height: 18px; }
      /* Trailer */
      #ptp-mh-trailer { width: min(1100px, calc(100vw - 32px)); padding: 0; border: 1px solid var(--mh-b, #333); border-radius: 12px; background: #000; overflow: hidden; box-shadow: 0 40px 100px rgba(0, 0, 0, .8); }
      #ptp-mh-trailer::backdrop { background: rgba(0, 0, 0, .75); }
      #ptp-mh-trailer iframe { display: block; width: 100%; aspect-ratio: 16 / 9; border: 0; }
      #ptp-mh-trailer .ptp-mh-x { z-index: 2; background: rgba(0, 0, 0, .55) !important; }
    `));
    list.dataset.mh = style;
  });

  // Noir tooltips: every title="…" on the site shows in the Noir style instead of the browser's plain box
  safe(function noirTitles() {
    if (CONFIG.pageTitles === 'classic') return;
    const thin = $('#content .thin') || $('#content');
    const t = thin && $(':scope > h2.page__title', thin);
    if (!t || t.closest('.ptp-ttl') || t.matches('.ptp-crumbs, .ptp-rates__title')) return;
    const path = location.pathname, q = new URLSearchParams(location.search), act = q.get('action');
    if ((/^\/(torrents|artist|collages)\.php$/.test(path) && q.has('id')) || (path === '/user.php' && q.has('id') && !act) || /^(viewthread|viewconv|view)$/.test(act || '')) return;
    const LINES = {
      '/collages.php': 'Lists of films gathered by theme, series, studio or award',
      '/requests.php': 'Films members are asking for, and the bounty for filling each one',
      '/forums.php': 'Talk about films, the site, encoding and everything in between',
      '/top10.php': 'The most active films, torrents and people on PTP',
      '/staff.php': 'Who looks after PTP, what each team handles, and how to reach them',
    };
    const line = (!act || act === 'search') ? LINES[path] : '';
    // The icon of the header link that leads here: the exact page first, then the highlighted menu item
    const url = (a) => { try { return new URL(a.href, location.href); } catch (e) { return null; } };
    const src = $$('#header a[href]').find((a) => { const u = url(a); return u && u.pathname === path && u.search === location.search && a.querySelector('svg'); });
    const main = h('div.ptp-ttl__main'), acts = h('div.ptp-ttl__acts'), ico = h('span.ptp-ttl__ico', { hidden: true });
    const band = h('div.ptp-ttl', {}, ico, main, acts);
    // The header's icons are drawn by a later part of the suite, so the icon is copied once everything is built
    afterBuild.push(function titleIcon() {
      if (ico.firstChild) return;
      const pick = src || $('#header .main-menu .ptp-cur a') || $$('#header a[href]').find((a) => a.querySelector('svg') && url(a)?.pathname === path);
      const svg = pick && $('svg', pick);
      if (svg) { ico.append(svg.cloneNode(true)); ico.hidden = false; }
    });
    t.before(band);
    main.append(t);
    for (let n = band.nextElementSibling; n && n.matches('.ptp-wk__meta, .linkbox');) { const next = n.nextElementSibling; (n.matches('.ptp-wk__meta') ? main : acts).append(n); n = next; }
    if (line && !$('.ptp-wk__meta', main)) main.append(h('div.ptp-ttl__line', {}, line));
    if (!acts.textContent.trim()) acts.remove();
    document.head.append(h('style', { id: 'ptp-noir-titles' }, `
      .ptp-ttl { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; min-width: 0; margin: 0 0 16px; padding: 10px 12px;
        border: 1px solid var(--hairline, rgba(255,255,255,.075)); border-radius: 8px; background: rgba(255,255,255,.018); }
      .ptp-ttl__ico { display: grid; place-items: center; flex: none; width: 34px; height: 34px; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 35%, transparent);
        border-radius: 7px; background: color-mix(in srgb, var(--accent, #c8a96a) 6%, transparent); color: var(--accent, #c8a96a); }
      .ptp-ttl__ico svg { width: 16px; height: 16px; } .ptp-ttl__ico[hidden] { display: none; }
      .ptp-ttl__main { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
      html .ptp-ttl h2.page__title { margin: 0 !important; font-size: 17px !important; font-weight: 600; line-height: 1.25; letter-spacing: 0; text-align: left; }
      html .ptp-ttl :is(.ptp-ttl__line, .ptp-wk__meta) { margin: 0 !important; color: var(--faint, #62615d); font-size: 12px; line-height: 1.4; }
      .ptp-ttl__acts { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-left: auto; }
      html .ptp-ttl .linkbox { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 !important; padding: 0 !important; text-align: left; }
      @media (max-width: 700px) { .ptp-ttl__acts { flex-basis: 100%; margin-left: 0; } }
    `));
  });

  safe(function noirTips() {
    const tip = h('div', { id: 'ptp-tip', role: 'tooltip' });
    document.body.append(tip);
    let cur = null, timer = 0;
    const hide = () => { clearTimeout(timer); cur = null; tip.classList.remove('is-on'); };
    const place = (el) => {
      const r = el.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
      tip.style.left = '0px'; tip.style.top = '0px';
      const t = tip.getBoundingClientRect();
      let x = r.left + r.width / 2 - t.width / 2, y = r.bottom + 8;
      if (y + t.height > vh - 6) y = r.top - t.height - 8;
      x = Math.max(6, Math.min(x, vw - t.width - 6));
      tip.style.left = `${Math.round(x)}px`; tip.style.top = `${Math.round(y)}px`;
    };
    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest?.('[title], [data-ptp-tip]');
      if (!el || el === cur) return;
      if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') return;
      if (el.matches('[data-hasqtip], [oldtitle], [aria-describedby^="qtip"]') || el.closest('.qtip')) return;   // PTP's own hover cards keep working
      const t = el.getAttribute('title');
      if (t !== null) {
        el.removeAttribute('title');
        if (t.trim()) el.dataset.ptpTip = t; else return;
        if (!el.hasAttribute('aria-label') && !el.textContent.trim()) el.setAttribute('aria-label', t);
      }
      hide(); cur = el;
      timer = setTimeout(() => {
        if (cur !== el || !el.isConnected) return;
        tip.textContent = el.dataset.ptpTip;
        place(el);
        tip.classList.add('is-on');
      }, 350);
    }, true);
    document.addEventListener('mouseout', (e) => { if (cur && !cur.contains(e.relatedTarget)) hide(); }, true);
    document.addEventListener('mousedown', hide, true);
    document.addEventListener('scroll', hide, { capture: true, passive: true });
    document.head.append(h('style', {}, `
      #ptp-tip { position: fixed; z-index: 100000; max-width: min(420px, calc(100vw - 12px)); padding: 6px 10px; border: 1px solid var(--border-strong, #2c2c2c);
        border-radius: 6px; background: #161616; color: var(--text, #ecebe6); font: 500 12px/1.35 var(--font, sans-serif); letter-spacing: 0; text-transform: none;
        white-space: pre-line; overflow-wrap: anywhere; pointer-events: none; box-shadow: 0 10px 24px rgba(0, 0, 0, .45);
        opacity: 0; transform: translateY(-3px); transition: opacity .15s, transform .15s; }
      #ptp-tip.is-on { opacity: 1; transform: none; }`));
  });

  // Header link styles: the main menu and the two link groups beside the search (Noir Suite → Appearance)
  safe(function steadyPagination() {
    const fix = () => $$('.pagination:not([data-ptp-steady])').forEach((bar) => {
      bar.dataset.ptpSteady = '1';
      const links = $$('a', bar);
      const has = (re) => links.some((a) => re.test(a.textContent));
      const back = has(/first/i) || has(/prev/i), fwd = has(/next/i) || has(/last/i);
      if (back === fwd) return;   // both ends there, or a single page
      const off = (t) => h('span.pagination__link.ptp-pg-off', { 'aria-hidden': 'true' }, t);
      if (!back) bar.prepend(off('<< First'), off('< Prev'));
      else bar.append(off('Next >'), off('Last >>'));
    });
    fix();
    onPageChange(fix);
    document.head.append(h('style', {}, `html .pagination .ptp-pg-off { opacity: .32; cursor: default; pointer-events: none; user-select: none; }`));
  });

  safe(function navLooks() {
    const menuStyle = ['icons', 'capsule', 'caps', 'underline'].includes(CONFIG.menuStyle) ? CONFIG.menuStyle : 'icons', linkStyle = CONFIG.linkStyle || 'account';
    const root = document.documentElement;
    const P = 'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';
    const SV = CLASSIC_ICONS ? {
      nav_index: '<path d="M4 11l8-6.5 8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
      nav_torrents: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3.5 9.7h4M3.5 14.3h4M16.5 9.7h4M16.5 14.3h4"/>',
      nav_collages: '<rect x="7.5" y="7.5" width="12.5" height="12.5" rx="2"/><path d="M4 16.5V6a2 2 0 0 1 2-2h10.5"/>',
      nav_requests: '<path d="M4 9.5v5h3l7.5 4.5v-14L7 9.5H4z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
      nav_forums: '<path d="M3.5 5h11v8H8l-4.5 3.5z"/><path d="M14.5 9h6v8.5L17 15h-6v-2"/>',
      nav_irc: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
      nav_top10: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.5a3 3 0 0 0 3 4M17 6h2.5a3 3 0 0 1-3 4M12 14v4M8.5 20h7"/>',
      nav_rules: '<path d="M6 3.5h9l3.5 3.5V20.5H6z"/><path d="M9 11h6M9 14.5h6M9 8h3"/>',
      nav_wiki: '<path d="M4 5.5c3-1 5.5-1 8 .8 2.5-1.8 5-1.8 8-.8v13c-3-1-5.5-1-8 .8-2.5-1.8-5-1.8-8-.8z"/><path d="M12 6.3v13"/>',
      nav_staff: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
      nav_userinfo: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
      nav_useredit: '<path d="M15 5l4 4L8 20H4v-4z"/>',
      nav_logout: '<path d="M10 5H5v14h5M15 8l4 4-4 4M19 12H9"/>',
      nav_upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
      nav_invite: '<path d="M4 7h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
      nav_bonus: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5c0-1.2 1.1-2 2.5-2s2.5.8 2.5 2-1.1 1.8-2.5 2.2-2.5 1-2.5 2.3 1.1 2 2.5 2 2.5-.8 2.5-2"/>',
      nav_donate: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
      nav_inbox: '<path d="M4 13l2.5-8h11L20 13v6H4z"/><path d="M4 13h4.5l1 2h5l1-2H20"/>',
      nav_uploaded: '<path d="M5 19h14M8 15V9M12 15V5M16 15v-4"/>',
      nav_bookmarks: '<path d="M6 4h12v16l-6-4-6 4z"/>',
      nav_notifications: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
      nav_posts: '<path d="M4 5h16v11H9l-5 4z"/>',
      nav_subscriptions: '<path d="M5 5h14v14H5z"/><path d="M9 9h6M9 12h6M9 15h3"/>',
      nav_more: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
      nav_comments: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8"/>',
      nav_staffinbox: '<path d="M4 13l2.5-8h11L20 13v6H4z"/><path d="M12 8v4"/>',
      chev: '<path d="M6 9l6 6 6-6"/>',
    } : {
      nav_index: NI('house'),
      nav_torrents: NI('film'),
      nav_collages: NI('stack'),
      nav_requests: NI('megaphone'),
      nav_forums: NI('chat-bubbles'),
      nav_irc: NI('chat-dots'),
      nav_top10: NI('trophy'),
      nav_rules: NI('document-lines'),
      nav_wiki: NI('book-open'),
      nav_staff: NI('shield'),
      nav_userinfo: NI('person'),
      nav_useredit: NI('pencil'),
      nav_logout: NI('door-exit'),
      nav_upload: NI('tray-up'),
      nav_invite: NI('envelope'),
      nav_bonus: NI('gift'),
      nav_donate: NI('heart'),
      nav_inbox: NI('inbox'),
      nav_uploaded: NI('arrow-up-circle'),
      nav_bookmarks: NI('bookmark'),
      nav_notifications: NI('bell'),
      nav_posts: NI('chat'),
      nav_subscriptions: NI('rss'),
      nav_more: NI('dots'),
      nav_comments: NI('chat-lines'),
      nav_staffinbox: NI('lifebuoy'),
      chev: NI('chevron-down'),
    };
    const svg = (k, cls = 'ptp-nico') => { const s = h('span.' + cls); s.innerHTML = `<svg viewBox="0 0 24 24" ${P}>${SV[k] || ''}</svg>`; return s; };
    const dress = (a, id) => {
      if (!a || a.dataset.ptpNav) return;
      a.dataset.ptpNav = '1';
      const label = a.textContent.replace(/\s+/g, ' ').trim();
      const m = label.match(/^(.*?)\s*\(([^)]*)\)\s*$/);   // Invite (1), Bonus (12,345), Donate (39%)
      a.replaceChildren(svg(id), h('span.ptp-nlab', {}, m ? [m[1], ' ', h('b.ptp-nnum', {}, m[2])] : label));
      a.dataset.ptpLabel = m ? `${m[1]} ${m[2]}` : label;
    };

    // Main menu
    $$('.main-menu__item').forEach((li) => dress($('.main-menu__link', li), li.id));
    const page = document.body.id;
    // Chat links to a wiki article, so PTP marks Wiki as the current page there
    const chatLink = $('#nav_irc a');
    const onChat = !!chatLink && (() => { try { const u = new URL(chatLink.href, location.href); return !!u.search && u.pathname === location.pathname && [...u.searchParams].every(([k, v]) => new URLSearchParams(location.search).get(k) === v); } catch { return false; } })();
    // The rules are wiki articles too; they all start with PTP's "Rules Sections" box
    const onRules = !onChat && page === 'wiki' && /rules sections/i.test($('#content .main-column blockquote')?.textContent || '');
    if (onChat || onRules) root.classList.add('ptp-on-chat');
    const cur = onChat ? $('#nav_irc') : onRules ? $('#nav_rules') : $(`#nav_${page === 'irc' ? 'irc' : page}`) || $('.main-menu__item--active');
    cur?.classList.add('ptp-cur');
    root.classList.add(`ptp-menu--${menuStyle}`);
    // Menu hover: Sweep colours the letters one after the other, Spotlight dims everything but the item. With a garland up, the lights above join in
    if (menuStyle === 'icons' && CONFIG.menuHover !== 'card') {
      const mode = ['sweep', 'spotlight'].includes(CONFIG.menuHover) ? CONFIG.menuHover : 'both';
      root.dataset.ptpMh = mode;
      const links = $$('.main-menu__link'), near = [];
      const rest = () => { near.splice(0).forEach((x) => x.classList.remove('is-near')); $('.ptp-fest')?.classList.remove('is-aim'); };
      links.forEach((a, n) => {
        const lab = $('.ptp-nlab', a);
        if (mode !== 'spotlight' && lab && !lab.children.length) {
          a.setAttribute('aria-label', lab.textContent);
          lab.replaceChildren(...[...lab.textContent].map((c, i) => h('span.ptp-ch', { 'aria-hidden': 'true', style: `--i:${i}` }, c)));
        }
        const aim = () => {
          rest();
          const look = root.dataset.ptpFestive, fest = $('.ptp-fest');
          if (!look || look === 'none' || !fest) { a.style.removeProperty('--mh'); return; }
          const pop = look === 'popcorn', all = $$(pop ? 'svg > :not(path:first-child)' : '.ptp-fest__b', fest), r = a.getBoundingClientRect(), mid = r.left + r.width / 2;
          let best = null, gap = 60;
          for (const x of all) {
            const q = x.getBoundingClientRect(), m = q.left + q.width / 2;
            if (Math.abs(m - mid) < gap) { gap = Math.abs(m - mid); best = x; }
            if (m > r.left + 4 && m < r.right - 4) near.push(x);
          }
          if (best && !near.includes(best)) near.push(best);
          near.forEach((x) => x.classList.add('is-near'));
          fest.classList.toggle('is-aim', mode !== 'sweep' && !!near.length);
          a.style.setProperty('--mh', pop ? '#f3dea0' : `color-mix(in srgb, ${best ? getComputedStyle(best).color : ['#c8a96a', '#c45e52', '#6aa585', '#6c9bd0', '#efe7d2'][n % 5]} 85%, #fff)`);
        };
        a.addEventListener('mouseenter', aim); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) aim(); });
        a.addEventListener('mouseleave', rest); a.addEventListener('blur', rest);
      });
    }
    root.dataset.ptpCrumbs = CRUMB_STYLES.includes(CONFIG.crumbStyle) ? CONFIG.crumbStyle : 'bar';
    root.classList.toggle('ptp-logo-mark', CONFIG.logoMark !== false);
    root.dataset.ptpLogoHover = ['run', 'step', 'glow', 'none'].includes(CONFIG.logoHover) ? CONFIG.logoHover : 'run';

    // Link groups
    const ids = ['nav_userinfo', 'nav_useredit', 'nav_logout', 'nav_upload', 'nav_invite', 'nav_bonus', 'nav_donate',
      'nav_inbox', 'nav_uploaded', 'nav_bookmarks', 'nav_notifications', 'nav_posts', 'nav_subscriptions', 'nav_more', 'nav_comments', 'nav_staffinbox'];
    for (const id of ids) {
      const li = document.getElementById(id);
      if (!li || li.closest('.user-info-bar__drop-down-menu')) continue;
      dress($(':scope > a', li), id);
    }
    const inbox = $('#nav_inbox > a');
    if (inbox && /\d/.test(inbox.dataset.ptpLabel || '')) inbox.classList.add('ptp-has-new');
    $$('#nav_subscriptions > a.user-info-bar__link--highlighted, #nav_notifications > a.user-info-bar__link--highlighted').forEach((a) => a.classList.add('ptp-has-new'));   // The same dot as the inbox
    root.classList.add(`ptp-ul--${linkStyle}`);

    if (linkStyle === 'account') {
      // Edit and Log Out live inside your name pill as two small icon buttons; the right group shows icons with Noir tooltips
      const me = $('#nav_userinfo'), edit = $('#nav_useredit'), out = $('#nav_logout');
      if (me && (edit || out)) {
        me.classList.add('ptp-acc');
        const tools = h('span.ptp-acc__tools', {}, h('span.ptp-acc__div'));
        for (const [li, id, tip] of [[edit, 'nav_useredit', 'Edit Profile'], [out, 'nav_logout', 'Log Out']]) {
          if (!li) continue;
          const src = $('a', li);
          const a = h('a.ptp-acc__btn', { href: src.getAttribute('href'), title: tip, 'aria-label': tip }, svg(id));
          if (src.getAttribute('onclick')) a.setAttribute('onclick', src.getAttribute('onclick'));
          if (id === 'nav_logout') a.classList.add('is-out');
          tools.append(a);
          li.classList.add('ptp-acc__moved');
        }
        me.append(tools);
      }
      // Invite, Bonus and Donate share one pill, split by hairlines
      const stats = ['nav_invite', 'nav_bonus', 'nav_donate'].map((id) => document.getElementById(id)).filter(Boolean);
      if (stats.length) {
        const pill = h('li.ptp-statpill');
        stats[0].before(pill);
        pill.append(...stats);
      }
      for (const id of ['nav_inbox', 'nav_uploaded', 'nav_bookmarks', 'nav_notifications', 'nav_posts', 'nav_subscriptions', 'nav_more', 'nav_comments', 'nav_staffinbox']) {
        const a = $(`#${id} > a`);
        if (a?.dataset.ptpLabel) { a.title = a.dataset.ptpLabel; a.setAttribute('aria-label', a.dataset.ptpLabel); }
      }
    }

    const brass = 'var(--accent, #c8a96a)';
    document.head.append(h('style', {}, `
      .ptp-nico { display: none; flex: none; width: 15px; height: 15px; } .ptp-nico svg { display: block; width: 100%; height: 100%; }
      .ptp-nlab { white-space: nowrap; } .ptp-nnum { font-weight: inherit; }
      html .main-menu__link, html #header .user-info-bar__link { display: inline-flex; align-items: center; gap: 7px; }

      /* Main menu ---------------------------------------------------------- */
      html .main-menu__item.ptp-cur .main-menu__link { color: var(--text) !important; }
      html.ptp-on-chat #nav_wiki .main-menu__link { color: var(--muted) !important; box-shadow: none !important; }
      html:not(.ptp-menu--underline) .main-menu__link { box-shadow: none !important; }
      /* A · Icons Beside Labels */
      html.ptp-menu--icons .main-menu__list { gap: 4px; align-items: center; }
      html.ptp-menu--icons .main-menu__link { height: 34px; padding: 0 11px !important; border-radius: 7px; color: var(--muted); transition: background-color .15s, color .15s; }
      html.ptp-menu--icons .main-menu__link .ptp-nico { display: block; color: var(--faint); transition: color .15s; }
      html.ptp-menu--icons .main-menu__link:hover { background: rgba(255, 255, 255, .04); color: var(--text); } html.ptp-menu--icons .main-menu__link:hover .ptp-nico { color: var(--muted); }
      html.ptp-menu--icons .ptp-cur .main-menu__link { background: #1d1d1d; } html.ptp-menu--icons .ptp-cur .main-menu__link .ptp-nico { color: ${brass}; }
      /* Menu hover without a card behind it */
      html[data-ptp-mh] .main-menu__item .main-menu__link, html[data-ptp-mh] .main-menu__item .main-menu__link:hover { background: none !important; }
      html[data-ptp-mh] .main-menu__item .main-menu__link { transition: color .3s ease, opacity .35s ease; }
      html[data-ptp-mh] .main-menu__item .main-menu__link .ptp-nico { transition: color .3s ease; }
      html[data-ptp-mh] .main-menu__item.ptp-cur .main-menu__link { color: ${brass} !important; }
      html[data-ptp-mh] .main-menu__item:not(.ptp-cur) .main-menu__link:is(:hover, :focus-visible) { color: var(--text) !important; }
      html[data-ptp-mh] .main-menu__item .main-menu__link:is(:hover, :focus-visible) .ptp-nico { color: ${brass}; }
      html[data-ptp-mh] .ptp-ch { transition: color .25s ease calc(var(--i) * 24ms); }
      html:is([data-ptp-mh="both"], [data-ptp-mh="sweep"]) .main-menu__item .main-menu__link:is(:hover, :focus-visible) :is(.ptp-ch, .ptp-nico) { color: var(--mh, ${brass}); }
      html:is([data-ptp-mh="both"], [data-ptp-mh="spotlight"]) .main-menu__list:has(.main-menu__link:is(:hover, :focus-visible)) .main-menu__link:not(:hover, :focus-visible) { opacity: .4; }
      .ptp-fest.is-tight { height: 24px !important; }
      .ptp-fest__b { transform-box: fill-box; transform-origin: 50% 0; }
      .ptp-fest svg > *, .ptp-fest__b { transition: scale .4s ease, opacity .4s ease; }
      .ptp-fest__b.is-near { scale: 1.5; animation: none !important; opacity: 1; }
      .ptp-fest.is-aim :is(.ptp-fest__b, .ptp-fest__g):not(.is-near), html[data-ptp-festive="popcorn"] .ptp-fest.is-aim svg > :not(path:first-child, .is-near) { animation: none !important; opacity: .22; }
      @media (prefers-reduced-motion: reduce) { html[data-ptp-mh] .ptp-ch, .ptp-fest svg > *, .ptp-fest__b { transition: none; } }
      /* B · Segmented Capsule */
      html.ptp-menu--capsule .main-menu__list { align-self: center; gap: 2px; padding: 3px; border: 1px solid var(--hairline, #262626); border-radius: 10px; background: #0c0c0c; width: max-content; }
      html.ptp-menu--capsule .main-menu__link { height: 30px; padding: 0 13px !important; border-radius: 7px; transition: background-color .15s, color .15s; }
      html.ptp-menu--capsule .main-menu__link:hover { background: #1c1c1c; color: var(--text); }
      html.ptp-menu--capsule .ptp-cur .main-menu__link { background: ${brass}; color: #0a0a0a !important; font-weight: 600; }
      /* C · Small Caps And A Brass Dot */
      html.ptp-menu--caps .main-menu__list { gap: 22px; }
      html.ptp-menu--caps .main-menu__link { position: relative; padding: 14px 0 !important; font: 600 11.5px/1 var(--font, inherit); letter-spacing: .18em; text-transform: uppercase; }
      html.ptp-menu--caps .ptp-cur .main-menu__link::after { content: ""; position: absolute; left: 50%; bottom: 0; width: 5px; height: 5px; border-radius: 50%; background: ${brass};
        transform: translateX(-50%); box-shadow: 0 0 10px ${brass}; }
      /* D · Clean Underline */
      html.ptp-menu--underline .main-menu__list { gap: 22px; }
      html.ptp-menu--underline .main-menu__link { position: relative; padding: 14px 0 !important; font-size: 14px; box-shadow: none !important; }
      html.ptp-menu--underline .main-menu__link::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 2px; border-radius: 2px; background: ${brass}; opacity: 0; transform: scaleX(.4); transition: opacity .2s, transform .25s var(--out, cubic-bezier(.2, .7, .2, 1)); }
      html.ptp-menu--underline .main-menu__link:hover::after { opacity: .35; transform: none; }
      html.ptp-menu--underline .ptp-cur .main-menu__link::after { opacity: 1; transform: none; }

      /* Your links --------------------------------------------------------- */
      html #header .user-info-bar__link .ptp-nnum { color: var(--text); }
      /* A · Icons Beside Labels */
      html.ptp-ul--icons #header .user-info-bar__link .ptp-nico { display: block; color: var(--faint); }
      html.ptp-ul--icons #header .user-info-bar__link { padding-top: 6px !important; padding-bottom: 6px !important; border-radius: 6px; }
      html.ptp-ul--icons #header .user-info-bar__link:hover { background: rgba(255, 255, 255, .04); }
      html.ptp-ul--icons #nav_userinfo > a .ptp-nico { color: ${brass}; }
      /* B · Two Capsules */
      html.ptp-ul--capsules .ptp-ubar__side { padding: 3px 3px !important; margin: 0 !important; border: 1px solid var(--hairline, #262626); border-radius: 9px; background: #0c0c0c; }
      html.ptp-ul--capsules #header .user-info-bar__link { height: 28px; padding: 0 10px !important; border-radius: 6px; }
      html.ptp-ul--capsules #header .user-info-bar__link:hover { background: #1f1f1f; }
      html.ptp-ul--capsules #nav_upload { margin-left: 9px !important; position: relative; }
      html.ptp-ul--capsules #nav_upload::before { content: ""; position: absolute; left: -5px; top: 50%; width: 1px; height: 16px; background: #2c2c2c; transform: translateY(-50%); }
      /* D · Small Caps */
      html.ptp-ul--caps #header .user-info-bar__link { font: 600 10.5px/1 var(--font, inherit) !important; letter-spacing: .16em; text-transform: uppercase; color: var(--faint) !important; }
      html.ptp-ul--caps #header .user-info-bar__link:hover { color: var(--text) !important; }
      html.ptp-ul--caps #nav_userinfo > a { color: ${brass} !important; }
      html.ptp-ul--caps #header .user-info-bar__link .ptp-nnum { letter-spacing: .04em; }
      /* C · Account Menu And Icon Buttons */
      html.ptp-ul--account .ptp-acc__moved { display: none !important; }
      /* Three shapes, all 32px tall and 8px round: your name, Upload, and one pill for Invite · Bonus · Donate */
      html.ptp-ul--account .ptp-ubar__side--l { gap: 10px !important; }
      html.ptp-ul--account #header :is(#nav_userinfo, #nav_upload, .ptp-statpill) { box-sizing: border-box; display: flex !important; align-items: center; height: 32px !important;
        margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 8px; list-style: none; }
      html.ptp-ul--account #header :is(#nav_userinfo, #nav_upload, #nav_invite, #nav_bonus, #nav_donate) > a,
      html.ptp-ul--account .ptp-acc__btn { box-sizing: border-box; display: inline-flex !important; align-items: center; justify-content: center; gap: 7px; height: 100%; line-height: 1 !important; margin: 0 !important; }
      html.ptp-ul--account #header :is(#nav_userinfo, #nav_upload, #nav_invite, #nav_bonus, #nav_donate) .ptp-nlab { display: block; line-height: 1; }
      /* Labels centre on their capitals, so text and icon line up whatever font the browser falls back to */
      html.ptp-hdr #header .ptp-nlab, a.ptp-lchip .ptp-lchip__l, .ptp-scope__label, .ptp-scope__name, .ptp-scope__tabname { text-box: trim-both cap alphabetic; }
      html.ptp-hdr #header > .main-menu { padding-top: 6px !important; padding-bottom: 6px !important; }
      html.ptp-ul--account #header .ptp-nico { flex: none; }
      html.ptp-ul--account #nav_userinfo { padding: 0 3px 0 4px !important; background: #1a1a1a; }
      html.ptp-ul--account #nav_userinfo > a { padding: 0 10px 0 0 !important; gap: 8px; color: var(--text) !important; font-weight: 600; }
      html.ptp-ul--account #nav_userinfo > a .ptp-nico { display: grid; place-items: center; width: 14px; height: 14px; margin-left: 8px; color: ${brass}; }
      html.ptp-ul--account #nav_userinfo > a .ptp-nico svg { width: 14px; height: 14px; }
      .ptp-acc__tools { display: flex; align-items: center; gap: 2px; height: 100%; }
      .ptp-acc__div { width: 1px; height: 16px; margin: 0 4px 0 0; background: #2c2c2c; }
      html .ptp-acc__btn { width: 28px; height: 26px !important; padding: 0 !important; border-radius: 6px; color: var(--faint) !important; transition: background-color .15s, color .15s; }
      html .ptp-acc__btn .ptp-nico { display: block; width: 14px; height: 14px; }
      html .ptp-acc__btn:hover { background: #262626; color: var(--text) !important; } html .ptp-acc__btn.is-out:hover { color: #e07a6a !important; }
      html.ptp-ul--account #nav_upload > a { padding: 0 13px !important; border-radius: 8px; background: ${brass}; color: #0a0a0a !important; font-weight: 600; }
      html.ptp-ul--account #nav_upload > a .ptp-nico { display: block; width: 14px; height: 14px; } html.ptp-ul--account #nav_upload > a:hover { background: var(--accent-hover, #dcc08a); }
      html.ptp-ul--account .ptp-statpill { flex: none; background: #181818; overflow: hidden; }   /* Never squeezed: on a narrow screen its row scrolls sideways instead */
      html.ptp-ul--account .ptp-statpill > li { display: flex !important; height: 100%; margin: 0 !important; padding: 0 !important; list-style: none; }
      html.ptp-ul--account .ptp-statpill > li + li { border-left: 1px solid #262626; }
      html.ptp-ul--account .ptp-statpill > li > a { padding: 0 11px !important; border-radius: 0; color: var(--muted) !important; font-size: 12.5px; }
      html.ptp-ul--account .ptp-statpill > li > a .ptp-nico { display: block; width: 13px; height: 13px; color: var(--faint); }
      html.ptp-ul--account .ptp-statpill > li > a:hover { background: #202020; color: var(--text) !important; }
      html.ptp-ul--account .ptp-ubar__side--r .user-info-bar__item > a.user-info-bar__link { position: relative; width: 34px; height: 34px; padding: 0 !important; justify-content: center; border-radius: 8px; }
      html.ptp-ul--account .ptp-ubar__side--r .user-info-bar__item > a.user-info-bar__link .ptp-nlab { display: none; }
      html.ptp-ul--account .ptp-ubar__side--r .user-info-bar__item > a.user-info-bar__link .ptp-nico { display: block; width: 17px; height: 17px; }
      html.ptp-ul--account .ptp-ubar__side--r .user-info-bar__item > a.user-info-bar__link:hover { background: rgba(255, 255, 255, .05); color: var(--text) !important; }
      html.ptp-ul--account .ptp-ubar__side--r a.ptp-has-new::after { content: ""; position: absolute; top: 6px; right: 6px; width: 7px; height: 7px; border-radius: 50%; background: ${brass}; box-shadow: 0 0 0 2px var(--bg, #111); }
      html.ptp-ul--account #nav_more > a::after { display: none !important; }
    `));
  });

  // Stylesheet settings page: your external stylesheet first, then every stylesheet as a card or a row (switch on the page)
  safe(function stylesheetPage() {
    if (!/action=edit_stylesheet/.test(location.search)) return;
    const first = $('input[name="stylesheet"]');
    const form = first?.form;
    const url = $('#styleurl', form);
    if (!form || !url) return;
    const radios = $$('input[name="stylesheet"]', form);
    const extRadio = radios.find((r) => r.value === '0') || url.closest('.grid__item')?.querySelector('input[type="radio"]');
    const ontop = $('select[name="loadontopof"]', form);
    const method = $('select[name="customloadmethod"]', form);
    const css = $('textarea[name="customstyletext"]', form);
    const submit = $('.generic-form__footer input[type="submit"], input[type="submit"]', form);
    const oldPanel = first.closest('.panel') || first.closest('.panel__body');
    const VIEW_KEY = 'ptp-noir-stylesheet-view';
    let view = 'cards';
    try { view = localStorage.getItem(VIEW_KEY) || CONFIG.stylesheetView || 'cards'; } catch { /* private mode */ }

    // Read every stylesheet from PTP's own list
    const sheets = radios.filter((r) => r !== extRadio).map((r) => {
      const item = r.closest('.grid__item');
      const label = r.closest('label') || item;
      const text = [...label.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').replace(/\(\s*\)?\s*$/, '').trim();
      const m = text.match(/^(.*?)\s+by\s+(.+?)\s*\(?$/i);
      const topic = $('a', label);
      const official = !topic && !m;
      return { radio: r, name: (m ? m[1] : text).replace(/\b\w/g, (c) => c.toUpperCase()), author: m ? m[2].trim() : '', topic: topic?.href || '', img: $('img', item)?.src || '', official };
    });
    const lastPicked = () => sheets.find((s) => s.radio.checked) || sheets.find((s) => /dark/i.test(s.name)) || sheets[0];
    let fallback = sheets.find((s) => s.radio.checked) || sheets.find((s) => /dark/i.test(s.name)) || sheets[0];

    const sw = h('input', { type: 'checkbox', role: 'switch', checked: !!extRadio?.checked, 'aria-label': 'Use An External Stylesheet' });
    const badge = h('span.ptp-ss__badge', {}, 'In Use');
    const choose = (s) => { s.radio.checked = true; fallback = s; sw.checked = false; paint(); };
    sw.addEventListener('change', () => {
      if (sw.checked) { extRadio.checked = true; if (!url.value.trim()) url.focus(); } else (fallback || lastPicked()).radio.checked = true;
      paint();
    });
    url.addEventListener('input', () => { if (url.value.trim() && !sw.checked) { sw.checked = true; extRadio.checked = true; paint(); } });

    const tile = (s) => h(`label.ptp-ss__item${s.radio.checked ? '.is-on' : ''}`, { dataset: { v: s.radio.value }, onclick: (e) => { if (e.target.closest('a')) return; e.preventDefault(); choose(s); } },
      h('span.ptp-ss__thumb', {}, s.img ? h('img', { src: s.img, alt: '', loading: 'lazy' }) : null),
      h('span.ptp-ss__meta', {}, h('b', {}, s.name),
        h('small', {}, s.official ? 'Official' : ['By ', s.author, s.topic ? [' · ', h('a', { href: s.topic }, 'Topic')] : null])),
      h('span.ptp-ss__radio'));
    const group = (title, list) => list.length ? h('section.ptp-ss__sec', {},
      h('div.ptp-ss__head', {}, h('span.ptp-ss__lab', {}, title), h('small', {}, String(list.length))),
      h('div.ptp-ss__list', {}, list.map(tile))) : null;

    const viewBtn = (v, label) => h('button', { type: 'button', className: v === view ? 'is-on' : '', onclick: () => { view = v; try { localStorage.setItem(VIEW_KEY, v); } catch { /* private mode */ } paint(); } }, label);
    const views = h('div.ptp-ss__views', { role: 'group', 'aria-label': 'Layout' }, viewBtn('cards', 'Cards'), viewBtn('rows', 'Rows'));
    const personal = h('details.ptp-ss__box.ptp-ss__personal', { open: !!css?.value.trim() },
      h('summary', {}, h('b', {}, 'Personal CSS'), h('small.ptp-ss__pstate'), h('span.ptp-ss__chev')),
      h('div.ptp-ss__pbody', {}, method, css));
    const ui = h('div.ptp-ss', {},
      h('div.ptp-ss__head', {}, h('span.ptp-ss__lab', {}, 'External Stylesheet'), views),
      h('div.ptp-ss__box.ptp-ss__ext', {},
        h('label.ptp-ss__sw', {}, sw, h('span')),
        h('div.ptp-ss__url', {}, url, badge),
        ontop,
        h('p.ptp-ss__hint', {}, 'While this is on, PTP loads this file instead of the stylesheets below. Turn it off to pick one of them.')),
      group('Official', sheets.filter((s) => s.official)),
      group('Community', sheets.filter((s) => !s.official)),
      personal,
      h('div.ptp-ss__bar', {}, h('span', {}, 'Changes apply after you save'), submit));
    url.placeholder = 'https://…/your-theme.css';
    if (submit) { submit.value = 'Save Stylesheet'; submit.classList.add('ptp-ss__save'); }
    function paint() {
      ui.dataset.view = view;
      $$('button', views).forEach((b) => b.classList.toggle('is-on', b.textContent.toLowerCase() === view));
      ui.classList.toggle('is-external', sw.checked);
      badge.hidden = !sw.checked;
      $$('.ptp-ss__item', ui).forEach((el) => el.classList.toggle('is-on', !sw.checked && sheets.find((s) => s.radio.value === el.dataset.v)?.radio.checked));
      $('.ptp-ss__pstate', ui).textContent = method ? ` · ${method.options[method.selectedIndex]?.text || ''}` : '';
    }
    method?.addEventListener('change', paint);
    oldPanel.before(ui);
    oldPanel.classList.add('ptp-ss__old');
    paint();

    document.head.append(h('style', {}, `
      .ptp-ss__old { display: none !important; }
      .ptp-ss { margin: 6px 0 24px; color: var(--muted); font-size: 13.5px; }
      .ptp-ss__head { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; }
      .ptp-ss__head small { color: var(--faint); }
      .ptp-ss__lab { color: var(--faint); font: 600 10.5px/1 var(--font, inherit); letter-spacing: .16em; text-transform: uppercase; }
      .ptp-ss__sec { margin-top: 26px; }
      .ptp-ss__box { border: 1px solid var(--hairline, #232323); border-radius: 10px; background: var(--surface, #111); }
      .ptp-ss__views { display: inline-flex; margin-left: auto; padding: 3px; border: 1px solid var(--border-strong, #333); border-radius: 7px; background: #0c0c0c; }
      html .ptp-ss__views button { height: 26px; margin: 0; padding: 0 12px !important; border: 0 !important; border-radius: 4px !important; background: none !important; color: var(--muted) !important;
        font: 600 12px/1 var(--font, inherit) !important; box-shadow: none !important; cursor: pointer; }
      html .ptp-ss__views button.is-on { background: #262626 !important; color: var(--text) !important; }
      .ptp-ss__ext { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 14px; padding: 18px; }
      .ptp-ss__sw { position: relative; width: 40px; height: 22px; margin: 0; cursor: pointer; }
      .ptp-ss__sw input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 1; }
      .ptp-ss__sw span { position: absolute; inset: 0; border-radius: 11px; background: #2a2a2a; transition: background-color .2s; }
      .ptp-ss__sw span::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #777; transition: left .2s var(--out, cubic-bezier(.2, .7, .2, 1)), background-color .2s; }
      .ptp-ss__sw input:checked + span { background: var(--accent); } .ptp-ss__sw input:checked + span::after { left: 21px; background: #0a0a0a; }
      .ptp-ss__sw input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
      .ptp-ss__url { position: relative; min-width: 0; }
      html .ptp-ss__url input { width: 100% !important; height: 40px !important; margin: 0 !important; padding: 0 86px 0 12px !important; border: 1px solid var(--border-strong, #333) !important; border-radius: 7px !important;
        background: #0c0c0c !important; color: var(--text) !important; font: 500 13px/1 var(--mono, ui-monospace, monospace) !important; }
      .ptp-ss.is-external .ptp-ss__url input { border-color: var(--accent) !important; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 12%, transparent) !important; }
      .ptp-ss__badge { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); color: #4cc38a; font: 700 10px/1 var(--font, inherit); letter-spacing: .12em; text-transform: uppercase; pointer-events: none; }
      html .ptp-ss__ext select { height: 40px !important; margin: 0 !important; }
      .ptp-ss__hint { grid-column: 2 / -1; margin: -4px 0 0; color: var(--faint); font-size: 12px; }
      .ptp-ss.is-external .ptp-ss__list { opacity: .55; }
      .ptp-ss__list { transition: opacity .2s; }
      .ptp-ss__item { position: relative; margin: 0; border: 1px solid var(--hairline, #232323); border-radius: 8px; background: #121212; overflow: hidden; cursor: pointer; transition: border-color .15s, background-color .15s; }
      .ptp-ss__item:hover { border-color: #444; }
      .ptp-ss__item.is-on { border-color: color-mix(in srgb, var(--accent) 60%, transparent); box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 25%, transparent); }
      .ptp-ss__thumb { display: block; overflow: hidden; background: #1a1a1a; }
      .ptp-ss__thumb img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top center; filter: none !important; }
      .ptp-ss__meta { min-width: 0; } .ptp-ss__meta b { display: block; overflow: hidden; color: var(--text); font-size: 12.5px; font-weight: 600; white-space: nowrap; text-overflow: ellipsis; }
      .ptp-ss__meta small { display: block; overflow: hidden; color: var(--faint); font-size: 11px; white-space: nowrap; text-overflow: ellipsis; }
      .ptp-ss__meta a { color: var(--muted) !important; } .ptp-ss__meta a:hover { color: var(--text) !important; }
      .ptp-ss__radio { flex: none; width: 15px; height: 15px; border: 1.5px solid #444; border-radius: 50%; }
      .ptp-ss__item.is-on .ptp-ss__radio { border-color: var(--accent); background: var(--accent); box-shadow: inset 0 0 0 3px #121212; }
      .ptp-ss[data-view="cards"] .ptp-ss__list { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
      .ptp-ss[data-view="cards"] .ptp-ss__item { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto auto; }
      .ptp-ss[data-view="cards"] .ptp-ss__thumb { grid-column: 1 / -1; aspect-ratio: 16 / 10; border-bottom: 1px solid var(--hairline, #232323); }
      .ptp-ss[data-view="cards"] .ptp-ss__radio { grid-row: 2; grid-column: 1; align-self: center; margin-left: 10px; }
      .ptp-ss[data-view="cards"] .ptp-ss__meta { grid-row: 2; grid-column: 2; padding: 9px 10px 10px 9px; }
      .ptp-ss[data-view="rows"] .ptp-ss__list { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 8px; }
      .ptp-ss[data-view="rows"] .ptp-ss__item { display: grid; grid-template-columns: 64px minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 6px 12px 6px 6px; }
      .ptp-ss[data-view="rows"] .ptp-ss__thumb { width: 64px; height: 40px; border-radius: 5px; }
      .ptp-ss[data-view="rows"] .ptp-ss__item.is-on { background: color-mix(in srgb, var(--accent) 6%, #121212); }
      .ptp-ss__personal { margin-top: 26px; }
      .ptp-ss__personal summary { display: flex; align-items: center; gap: 8px; padding: 16px 18px; color: var(--text); list-style: none; cursor: pointer; }
      .ptp-ss__personal summary::-webkit-details-marker { display: none; }
      .ptp-ss__personal summary small { color: var(--faint); font-weight: 500; }
      .ptp-ss__chev { margin-left: auto; width: 8px; height: 8px; border-right: 1.5px solid var(--faint); border-bottom: 1.5px solid var(--faint); transform: rotate(-45deg); transition: transform .2s; }
      .ptp-ss__personal[open] .ptp-ss__chev { transform: rotate(45deg); }
      .ptp-ss__pbody { display: grid; gap: 10px; padding: 0 18px 18px; }
      html .ptp-ss__pbody select { justify-self: start; }
      html .ptp-ss__pbody textarea { width: 100% !important; min-height: 180px; margin: 0 !important; font: 500 12.5px/1.5 var(--mono, ui-monospace, monospace) !important; }
      .ptp-ss__bar { position: sticky; bottom: 12px; z-index: 5; display: flex; align-items: center; gap: 12px; margin-top: 20px; padding: 12px 16px; border: 1px solid var(--hairline, #232323); border-radius: 10px;
        background: rgba(18, 18, 18, .94); backdrop-filter: blur(6px); color: var(--faint); font-size: 12.5px; box-shadow: 0 12px 30px rgba(0, 0, 0, .45); }
      html .ptp-ss__bar .ptp-ss__save { margin: 0 0 0 auto !important; height: 36px !important; padding: 0 18px !important; border: 0 !important; border-radius: 7px !important; background: var(--accent) !important;
        color: #0a0a0a !important; font: 600 13.5px/1 var(--font, inherit) !important; cursor: pointer; }
      html .ptp-ss__bar .ptp-ss__save:hover { background: var(--accent-hover, var(--accent)) !important; }
      @media (max-width: 720px) { .ptp-ss__ext { grid-template-columns: auto minmax(0, 1fr); } html .ptp-ss__ext select { grid-column: 1 / -1; } .ptp-ss__hint { grid-column: 1 / -1; } }
    `));
  });

  // A click anywhere on a torrent row opens its details, the same as clicking its name
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const row = e.target.closest('tr.group_torrent_header');
    if (row && !/^group_torrent_header_\d+$/.test(row.id)) return;   // A row another script added: its own links decide what a click does
    if (!row || e.target.closest('a, button, input, select, textarea, label, [role="button"], [onclick]')) return;
    if (String(window.getSelection?.() || '').trim()) return;   // Selecting text doesn't count as a click
    $('a.torrent-info-link', row)?.click();
  });
  document.head.append(h('style', {}, 'tr.group_torrent_header { cursor: pointer; } tr.group_torrent_header :is(a, button, input, label) { cursor: pointer; }'));

  // YouTube trailers: PTP asks browsers to send no referrer at all, and YouTube now refuses embeds without one (Error 153)
  const fixYouTube = () => $$('iframe[src*="youtube.com/embed"], iframe[src*="youtube-nocookie.com/embed"]').forEach((f) => {
    if (f.dataset.ptpRef) return;
    f.dataset.ptpRef = '1';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
    f.setAttribute('allowfullscreen', '');
    const src = f.getAttribute('src');
    f.setAttribute('src', 'about:blank');
    f.setAttribute('src', src);
  });
  fixYouTube();
  onPageChange(fixYouTube);

  if (CONFIG.alignSidebar) {
    afterBuild.push(alignSidebar);
    window.addEventListener('load', alignSidebar);
    onResize(alignSidebar);
  }

  // Tables wider than the page (on phones and small windows) scroll sideways inside a frame instead of pushing the whole page wider
  function fitTables() {
    for (const t of $$('.thin table.table, .thin table.torrent_table, .thin table.mediainfo, #request_table, table.ptp-rates__table')) {
      if (t.parentElement.classList.contains('ptp-xscroll') || !t.offsetParent) continue;
      const box = t.parentElement;
      if (t.scrollWidth > box.clientWidth + 2) {
        const name = (t.caption || t.closest('.panel')?.querySelector('.panel__heading__title'))?.textContent.replace(/\s+/g, ' ').trim() || pageMovie().title;
        const frame = h('div.ptp-xscroll', { tabIndex: 0, role: 'region', 'aria-label': (name ? name + ': ' : '') + 'Table, Scrolls Sideways' });
        t.before(frame);
        frame.append(t);
      }
    }
  }
  afterBuild.push(fitTables);
  window.addEventListener('load', fitTables);
  onResize(fitTables);
  onPageChange(fitTables);

  /* ==========================================================================
     5. Footer (every page)
     ========================================================================== */
  if (CONFIG.footerCredits && !$('#ptp-noir-footer')) {
    const footer = h('div', { id: 'ptp-noir-footer' },
      h('span.ptp-f-me', {}, `Noir ${(typeof GM_info !== 'undefined' && GM_info?.script?.version) || ''} · `.replace('  ', ' '), h('b', {}, 'ASSASSIN21')),
      h('span.ptp-f-sep', {}, '|'),
      h('span.ptp-f-me', {}, 'Film Data From IMDb & TMDB'));
    const siteFooter = $('#footer');
    // Inside the page frame either way: outside it, a short page would be one footer taller than the window and scroll
    if (siteFooter) siteFooter.before(footer); else ($('#wrapper') || document.body).append(footer);
  }

  /* ==========================================================================
     6. Home page: new movies, calendar, digital and physical releases
        (from PTP - Coming Soon; shared by bluecarpet)
     ========================================================================== */
  const isHome = path === '/' || path === '/index.php';
  if (CONFIG.upcoming.enabled && isHome && $('.main-column') && !$('#ptp-upcoming')) buildUpcoming();

  function gmRequest(url, { method = 'GET', data = null, headers = {} } = {}) {
    return new Promise((resolve, reject) => GM_xmlhttpRequest({
      method, url, data, headers, timeout: 20000,
      onload: (r) => (r.status >= 200 && r.status < 300 ? resolve(r) : reject(new Error(`HTTP ${r.status}`))),
      onerror: () => reject(new Error('Couldn’t Connect.')), ontimeout: () => reject(new Error('The Site Took Too Long.')),
    }));
  }

  // A tiny cache in Tampermonkey storage: { value, at }
  function cached(key, hours, load) {
    try {
      const hit = JSON.parse(GM_getValue(key, 'null'));
      if (hit && Date.now() - hit.at < hours * 3600000) return Promise.resolve(hit.value);
    } catch (e) {}
    return load().then((value) => { GM_setValue(key, JSON.stringify({ at: Date.now(), value })); return value; });
  }

  function buildUpcoming() {
    const U = CONFIG.upcoming;
    const VIEWS = { list: 'New Movie List', calendar: 'New Movie Calendar', digital: 'New Digital Releases', physical: 'New Physical Releases' };
    const tabs = U.tabs.filter((t) => VIEWS[t]);
    if (!tabs.length) return;

    const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
    const weekStart = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
    const fmt = (d, opts) => d.toLocaleDateString('en-US', opts);
    const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('ptp-noir-upcoming:' + k); localStorage.setItem('ptp-noir-upcoming:' + k, v); } catch (e) {} return null; };

    const state = {
      view: tabs.includes(store('view')) ? store('view') : (tabs.includes(U.defaultTab) ? U.defaultTab : tabs[0]),
      week: weekStart(new Date()),
      month: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      token: 0,
      autoAdvanced: false,
    };

    // Panel
    const p = panel('ptp-upcoming', '', { collapsible: false });   // Has its own fold
    const tabLinks = tabs.map((id) => h('a.ptp-up-tab', { href: '#', dataset: { view: id }, onclick: (e) => { e.preventDefault(); show(id); } }, VIEWS[id]));
    $('.panel__heading__title', p.head).replaceChildren(...tabLinks.flatMap((a, i) => (i ? [h('span.ptp-up-tabsep', {}, '|'), a] : [a])));
    const startHidden = store('hidden') === '1';
    const hide = foldButton(!startHidden);
    if (startHidden) p.box.classList.add('is-hidden');
    hide.addEventListener('click', () => {
      if (hide.dataset.busy) return;
      const open = !p.box.classList.contains('is-hidden');
      hide.dataset.busy = '1';
      foldPaint(hide, !open);
      store('hidden', open ? '1' : '0');
      if (open) slide(p.body, false, () => { p.box.classList.add('is-hidden'); delete hide.dataset.busy; });
      else { p.box.classList.remove('is-hidden'); slide(p.body, true, () => { delete hide.dataset.busy; }); }
    });
    p.head.insertBefore(hide, p.right);

    const prev = h('button.ptp-up-arrow', { type: 'button' });
    const next = h('button.ptp-up-arrow', { type: 'button' });
    const label = h('div.ptp-up-label');
    const nav = h('div.ptp-up-nav', {}, prev, label, next);
    const body = h('div.ptp-up-body');
    p.body.append(nav, body);
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    $('.main-column').prepend(p.box);

    function step(dir) {
      if (state.view === 'list' || state.view === 'calendar') state.week = addDays(state.week, 7 * dir);
      else state.month = new Date(state.month.getFullYear(), state.month.getMonth() + dir, 1);
      render();
    }

    function show(id) {
      state.view = id;
      store('view', id);
      render();
    }

    async function render() {
      const token = ++state.token;
      const isImdb = state.view === 'list' || state.view === 'calendar';
      tabLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.view === state.view));

      // Navigation bar
      if (isImdb) {
        const end = addDays(state.week, 6);
        prev.textContent = '‹ Previous Week';
        next.textContent = 'Next Week ›';
        label.replaceChildren(h('strong', {}, `${fmt(state.week, { month: 'long', day: 'numeric' })} – ${fmt(end, { month: 'long', day: 'numeric', year: 'numeric' })}`),
          h('a', { href: `https://www.imdb.com/calendar/?region=${U.country}&type=MOVIE`, target: '_blank', rel: 'noopener' }, 'IMDb Calendar'));
      } else {
        const m = state.month;
        const before = new Date(m.getFullYear(), m.getMonth() - 1, 1);
        const after = new Date(m.getFullYear(), m.getMonth() + 1, 1);
        prev.textContent = `‹ ${fmt(before, { month: 'long', year: 'numeric' })}`;
        next.textContent = `${fmt(after, { month: 'long', year: 'numeric' })} ›`;
        label.replaceChildren(h('strong', {}, fmt(m, { month: 'long', year: 'numeric' })),
          h('a', { href: `https://www.dvdsreleasedates.com/${state.view === 'digital' ? 'digital-releases' : 'releases'}/${m.getFullYear()}/${m.getMonth() + 1}/`, target: '_blank', rel: 'noopener' }, 'DVDsReleaseDates'));
      }

      body.replaceChildren(h('div.ptp-note.ptp-up-loading', {}, 'Loading…'));
      try {
        const movies = isImdb ? await imdbWeek(state.week) : await dvdMonth(state.view, state.month);
        if (token !== state.token) return;
        if (!movies.length) {
          // Nothing out yet this week: show next week instead (once)
          if (isImdb && !state.autoAdvanced) { state.autoAdvanced = true; state.week = addDays(state.week, 7); return render(); }
          body.replaceChildren(h('div.ptp-note.ptp-up-loading', {}, 'No Releases Found.'));
          return;
        }
        body.replaceChildren(state.view === 'list' ? listView(movies) : gridView(movies));
        checkPtp(token);
      } catch (err) {
        if (token !== state.token) return;
        body.replaceChildren(h('div.ptp-note.ptp-up-loading', {}, String(err.message || err), ' ',
          h('button', { type: 'button', onclick: render }, 'Retry')));
      }
    }

    /* ---- Data ---- */
    function imdbWeek(start) {
      const from = ymd(start);
      const to = ymd(addDays(start, 6));
      return cached(`upcoming_imdb_${U.country}_${from}`, U.cacheHours, async () => {
        const QUERY = `query PTPNoirComingSoon($after: ID, $first: Int!, $region: String!, $from: Date!) {
          comingSoon(comingSoonType: MOVIE, first: $first, after: $after, regionOverride: $region,
            disablePopularityFilter: true, releasingOnOrAfter: $from, sort: [{ sortBy: RELEASE_DATE, sortOrder: ASC }]) {
            edges { node {
              id titleText { text } releaseDate { day month year } plot { plotText { plainText } }
              genres { genres { text } } primaryImage { url }
              principalCredits { category { id } credits { name { nameText { text } } } }
              ratingsSummary { aggregateRating voteCount }
            } }
            pageInfo { endCursor hasNextPage }
          }
        }`;
        const out = new Map();
        let after = null;
        for (let page = 0; page < 12; page++) {
          // IMDb's date filter can be a few days off, so ask from a little earlier and filter here
          const data = await gql(QUERY, { after, first: 45, region: U.country, from: ymd(addDays(start, -3)) });
          const cs = data.comingSoon;
          let past = false;
          for (const { node: n } of cs?.edges || []) {
            const d = n?.releaseDate;
            if (!d?.year || !d.month || !d.day) continue;
            const date = `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
            if (date > to) { past = true; continue; }
            if (date < from || out.has(n.id)) continue;
            out.set(n.id, {
              imdbId: n.id, title: n.titleText?.text || n.id, date, image: n.primaryImage?.url || null,
              plot: n.plot?.plotText?.plainText || '', genres: (n.genres?.genres || []).map((g) => g.text),
              directors: (n.principalCredits || []).filter((c) => /^director/i.test(c.category?.id || '')).flatMap((c) => c.credits.map((x) => x.name?.nameText?.text)).filter(Boolean),
              rating: n.ratingsSummary?.aggregateRating || null, votes: n.ratingsSummary?.voteCount || 0,
            });
          }
          if (past || !cs?.pageInfo?.hasNextPage || !cs.pageInfo.endCursor || cs.pageInfo.endCursor === after) break;
          after = cs.pageInfo.endCursor;
        }
        return [...out.values()].sort((a, b) => a.date.localeCompare(b.date) || (b.votes - a.votes));
      });
    }

    function dvdMonth(kind, month) {
      const y = month.getFullYear();
      const m = month.getMonth() + 1;
      return cached(`upcoming_dvd_${kind}_${y}-${m}`, U.cacheHours, async () => {
        const base = 'https://www.dvdsreleasedates.com';
        const r = kind === 'digital'
          ? await gmRequest(`${base}/digital-releases/${y}/${m}/`)
          : await gmRequest(`${base}/releases/${y}/${m}/`, { method: 'POST', data: 'toggleShow=1', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
        const doc = new DOMParser().parseFromString(r.responseText, 'text/html');
        return $$('.dvdcell', doc).map((cell) => {
          const links = $$('a', cell);
          const title = links[1]?.textContent.trim();
          if (!title || /\bseason\b/i.test(title)) return null; // TV seasons
          const when = (cell.parentNode?.parentNode?.querySelector('td.reldate')?.textContent || '').match(/([A-Z][a-z]+ \d{1,2}, \d{4})/)?.[1];
          const date = when ? new Date(when) : null;
          const src = $('img', cell)?.getAttribute('src') || '';
          return {
            imdbId: (links[2]?.getAttribute('href') || '').match(/tt\d+/)?.[0] || null,
            dvdId: (links[0]?.getAttribute('href') || '').match(/\/movies\/(\d+)\//)?.[1] || null,
            title,
            date: date && !isNaN(date) ? ymd(date) : null,
            image: src ? base + src.replace('/110/', '/300/') : null,
            rating: parseFloat(links[2]?.textContent) || null,
            formats: kind === 'physical'
              ? ($('.celldiscs:last-child', cell)?.textContent.trim().split(/\s{2,}/).filter(Boolean).map((f) => (f === 'Blu-ray' ? 'BD' : f)) || [])
              : [],
          };
        }).filter(Boolean);
      });
    }

    /* ---- Views ---- */
    const dateText = (v) => (v ? fmt(new Date(v + 'T00:00:00'), { month: 'short', day: 'numeric' }) : '');
    const imdbLink = (id) => `https://www.imdb.com/title/${id}/`;
    const posterLink = (m) => (U.posterLinks === 'letterboxd' && m.imdbId ? `https://letterboxd.com/imdb/${m.imdbId}/`
      : m.imdbId ? imdbLink(m.imdbId) : m.dvdId ? `https://www.dvdsreleasedates.com/movies/${m.dvdId}/` : null);
    const ratingEl = (r, votes) => (r ? h('span.ptp-up-rating', { className: `ptp-up-rating ${r >= 7 ? 'is-good' : r >= 5 ? 'is-ok' : 'is-low'}`, title: votes ? `${votes.toLocaleString()} Votes` : null }, `★ ${Number(r).toFixed(1)}`) : null);
    const status = (m) => (m.imdbId ? h('span.ptp-up-status', { dataset: { imdb: m.imdbId } }, '…') : null);
    const poster = (m, width) => h(posterLink(m) ? 'a.ptp-up-poster' : 'span.ptp-up-poster', { href: posterLink(m), target: '_blank', rel: 'noopener', title: m.title },
      img(m.image && /media-amazon/.test(m.image) ? m.image : null, m.title, width, POSTER_PLACEHOLDER));

    function gridView(movies) {
      const grid = h('div.ptp-up-grid');
      for (const m of movies) {
        const pic = poster(m, 240);
        if (m.image && !/media-amazon/.test(m.image)) { const i = $('img', pic); i.classList.remove('is-placeholder'); i.src = m.image; }
        grid.append(h('div.ptp-up-item', {}, pic,
          h('span.ptp-up-title', { title: m.title }, m.title),
          h('span.ptp-up-meta', {}, [dateText(m.date), m.formats?.length ? m.formats.join(' · ') : null].filter(Boolean).join('  ·  ')),
          status(m)));
      }
      return grid;
    }

    function listView(movies) {
      const list = h('div.ptp-up-list');
      for (const m of movies) {
        const year = m.date?.slice(0, 4) || '';
        const links = [
          ['IMDb', imdbLink(m.imdbId)],
          ['TMDB', `https://www.themoviedb.org/search?query=${encodeURIComponent(m.title)}%20y:${year}`],
          ['Letterboxd', `https://letterboxd.com/imdb/${m.imdbId}/`],
          ['Blu-ray.com', `https://www.blu-ray.com/search/?quicksearch=1&quicksearch_country=all&quicksearch_keyword=${m.imdbId}&section=theatrical`],
          ['Trailer', `https://www.youtube.com/results?search_query=${encodeURIComponent(`"${m.title}" ${year} trailer`)}`],
        ];
        list.append(h('div.ptp-up-row', {},
          poster(m, 190),
          h('div.ptp-up-info', {},
            h('div.ptp-up-head', {}, h('strong', {}, m.title),
              m.directors.length ? [' by ', m.directors.map((d, i) => [i ? ', ' : '', h('a', { href: `/artist.php?artistname=${encodeURIComponent(d)}` }, d)])] : null),
            h('div.ptp-up-meta', {}, dateText(m.date),
              m.genres.length ? [' · ', m.genres.map((g, i) => [i ? ', ' : '', h('a', { href: `/torrents.php?taglist=${encodeURIComponent(g.toLowerCase())}` }, g)])] : null,
              m.rating ? [' · ', ratingEl(m.rating, m.votes)] : null),
            m.plot ? h('p.ptp-up-plot', {}, m.plot) : null),
          h('div.ptp-up-side', {}, status(m), h('div.ptp-up-links', {}, links.map(([t, u]) => chip(t, { href: u }))))));
      }
      return list;
    }

    /* ---- Is it on PTP? (one request at a time, cached for a day) ---- */
    async function checkPtp(token) {
      let cache = {};
      try { cache = JSON.parse(GM_getValue('upcoming_ptp', '{}')) || {}; } catch (e) {}
      const now = Date.now();
      for (const [id, v] of Object.entries(cache)) if (now - v.at > U.ptpCacheHours * 3600000) delete cache[id];

      const set = (id, link) => $$(`.ptp-up-status[data-imdb="${id}"]`, body).forEach((el) => {
        el.replaceChildren(link
          ? h('a', { href: link, className: 'is-on' }, 'On PTP')
          : h('a', { href: `/requests.php?search=${id}`, className: 'is-off', title: 'Search Requests' }, 'Not On PTP'));
      });

      const ids = [...new Set($$('.ptp-up-status', body).map((el) => el.dataset.imdb))];
      let fresh = 0;
      for (const id of ids) {
        if (token !== state.token) return; // The view changed
        if (cache[id]) { set(id, cache[id].link); continue; }
        try {
          const data = await (await fetch(`/torrents.php?action=autocomplete&searchstr=${id}`, { credentials: 'same-origin' })).json();
          const link = data?.[2]?.[0] ? '/' + String(data[2][0]).replace(/^\//, '') : null;
          cache[id] = { at: Date.now(), link };
          if (++fresh % 8 === 0) GM_setValue('upcoming_ptp', JSON.stringify(cache));
          set(id, link);
        } catch (e) { /* Try again next time */ }
        await new Promise((r) => setTimeout(r, U.ptpCheckDelayMs));
      }
      if (fresh) GM_setValue('upcoming_ptp', JSON.stringify(cache));
    }

    render();
  }

  // These run on every page, so they sit above the movie-page-only part
  safe(function noirVoteRows() {
    const label = (a) => a.textContent.replace(/[\s[\]]/g, '');
    const scan = () => {
      for (const d of $$('li > div:not(.ptp-votes)')) {
        if (d.closest('.box_tags, #similar_movies_list')) continue;
        const as = [...d.children];
        if (as.length !== 2 || !as.every((a) => a.tagName === 'A') || label(as[0]) !== '-' || label(as[1]) !== '+') continue;
        d.classList.add('ptp-votes'); d.parentElement.classList.add('ptp-vrow');
        if (!d.textContent.replace(/[-+\s[\]]/g, '')) {
          const n = d.parentElement.querySelector(':scope > [title]')?.getAttribute('title')?.trim();
          if (/^-?\d+$/.test(n || '')) as[0].after(h('span.ptp-vcount', { title: 'Score' }, n));
        }
      }
    };
    scan();
    onPageChange(scan);
  });

  // Movie lists (Browse and the pages built like it): the year in round brackets, as on movie pages
  safe(function noirListTitles() {
    const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const YEAR = /^\s*\[(\d{4})\]\s*$/;
    const KEY = 'imdbrt1', days = CONFIG.imdb?.cacheDays || 14;
    let cache = {};
    try { cache = JSON.parse(GM_getValue(KEY, '{}')) || {}; } catch { /* starts empty */ }
    const known = (tt) => cache[tt] && Date.now() - cache[tt][2] < days * 864e5;
    const votes = (v) => `${Number(String(v ?? 0).replace(/,/g, '')).toLocaleString('en-US')} Votes`;
    const pending = new Set();
    let busy = false;

    const movieOf = (row) => {
      const id = $('a.basic-movie-list__movie__title', row)?.getAttribute('href')?.match(/[?&]id=(\d+)/)?.[1];
      return id ? (W.PageData?.Movies || []).find((m) => String(m.GroupId) === id) : null;
    };
    const chip = (label, value, tip, href, miss) => {
      const el = h(href ? 'a.basic-movie-list__movie__rating-container.ptp-rt' : 'span.basic-movie-list__movie__rating-container.ptp-rt', href ? { title: tip, href, target: '_blank', rel: 'noopener' } : { title: tip },
        h('span.basic-movie-list__movie__rating__title', {}, label), h('span.basic-movie-list__movie__rating__rating', {}, value));
      if (miss) el.classList.add('ptp-rt--miss');
      return el;
    };
    const paint = (row, fade) => {
      const m = movieOf(row), box = $('.basic-movie-list__movie__ratings-and-tags', row);
      if (!m || !box) return;
      const tt = /^\d+$/.test(String(m.ImdbId || '')) ? 'tt' + String(m.ImdbId).padStart(7, '0') : null;
      let im = m.ImdbRating != null && m.ImdbRating !== '' ? [Number(m.ImdbRating), m.ImdbVoteCount] : null;
      if (!im && tt && known(tt) && cache[tt][0] != null) im = [cache[tt][0], cache[tt][1]];
      if (!im && tt && !known(tt)) pending.add(tt);
      const pr = m.PtpRating != null && m.PtpRating !== '' ? [m.PtpRating, m.PtpVoteCount] : null;
      const old = $$(':scope > .basic-movie-list__movie__rating-container', box);
      if (!row.dataset.ptpHref) row.dataset.ptpHref = old.map((c) => $('a', c)).find((a) => a && /ptp/i.test(a.textContent))?.getAttribute('href') || '';
      old.forEach((c) => c.remove());
      const first = box.firstChild;
      const a = chip('IMDb', im ? im[0].toFixed(1) : '–', im ? 'IMDb · ' + votes(im[1]) : tt ? 'No IMDb Score Yet' : 'Not Linked To IMDb', tt ? `https://www.imdb.com/title/${tt}/` : null, !im);
      const b = chip('PTP', pr ? String(pr[0]) : '–', pr ? 'PTP · ' + votes(pr[1]) : 'No PTP Votes Yet', row.dataset.ptpHref || null, !pr);
      if (fade && im) a.classList.add('ptp-rt--in');
      box.insertBefore(a, first); box.insertBefore(b, first);
      row.dataset.ptpRt = tt || '-';
    };
    const fetchMissing = async () => {
      if (busy || !pending.size || !CONFIG.imdb || typeof GM_xmlhttpRequest !== 'function') return;
      busy = true;
      const ids = [...pending].slice(0, 100);
      ids.forEach((id) => pending.delete(id));
      try {
        const d = await gql('query PTPNoirRatings($ids: [ID!]!) { titles(ids: $ids) { id ratingsSummary { aggregateRating voteCount } } }', { ids });
        // Answers come back in the order asked
        const list = d.titles || [];
        ids.forEach((id, i) => { const t = list.length === ids.length ? list[i] : list.find((x) => x?.id === id); if (t) cache[id] = [t.ratingsSummary?.aggregateRating ?? null, t.ratingsSummary?.voteCount ?? 0, Date.now()]; });
        for (const id of ids) if (!cache[id]) cache[id] = [null, 0, Date.now()];
        const keys = Object.keys(cache);
        if (keys.length > 4000) keys.sort((x, y) => cache[x][2] - cache[y][2]).slice(0, keys.length - 4000).forEach((k) => delete cache[k]);
        GM_setValue(KEY, JSON.stringify(cache));
        for (const row of $$('tr.basic-movie-list__details-row')) if (ids.includes(row.dataset.ptpRt)) paint(row, true);
      } catch (e) { console.info('[PTP Noir Suite] IMDb scores:', e.message); }
      busy = false;
      if (pending.size) fetchMissing();
    };
    const scan = () => {
      for (const y of $$('.basic-movie-list__movie__year, .cover-movie-list__movie__year, .huge-movie-list__movie__year, .release-name-movie-list__movie__year')) {
        const m = y.textContent.match(YEAR);
        if (m) y.textContent = `(${m[1]})`;
      }
      for (const li of $$('#similar_movies_list > li')) for (const n of li.childNodes) if (n.nodeType === 3 && /\[\d{4}\]/.test(n.textContent)) n.textContent = n.textContent.replace(/\[(\d{4})\]/, '($1)');
      if (!W.PageData?.Movies) return;
      for (const row of $$('tr.basic-movie-list__details-row:not([data-ptp-rt])')) paint(row, false);
      fetchMissing();
    };
    document.head.append(h('style', { id: 'ptp-noir-list-titles' }, `
      .ptp-rt--in { animation: ptp-rt-in .55s cubic-bezier(.2, .7, .2, 1) both; }
      @keyframes ptp-rt-in { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
      @media (prefers-reduced-motion: reduce) { .ptp-rt--in { animation: none; } }`));
    scan();
    onPageChange(scan);
  });

  // jsDelivr can keep serving an older theme for hours after a push. GitHub has the real current file, so when the
  // two differ the GitHub copy is used (and remembered, so the next pages get it straight away) until jsDelivr catches up
  // Installed the suite but the stylesheet never got saved: the page looks broken and the Noir Suite button is hard to find. Say so
  safe(function noirThemeMissing() {
    if (!$('#userinfo_stats')) return;   // Signed out
    const THEME = 'https://cdn.jsdelivr.net/gh/ASSASSIN21GIT/PTP-Noir@main/PTP%20Noir%20Theme.css';
    const check = () => {
      const on = $$('link[rel~="stylesheet"]').some(isNoirTheme) || $('#ptp-noir-fresh') || getComputedStyle(document.documentElement).getPropertyValue('--noir-theme-stamp').trim();
      if (on || $('#ptp-no-theme')) return;
      try { if (sessionStorage.getItem('ptpNoir.noTheme')) return; } catch { }
      const B = 'all:unset;box-sizing:border-box;display:inline-flex;align-items:center;height:32px;padding:0 13px;border-radius:6px;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';
      const url = h('input', { type: 'text', readOnly: true, value: THEME, 'aria-label': 'Theme Link', onfocus: (e) => e.target.select(),
        style: 'all:unset;box-sizing:border-box;display:block;width:100%;margin:10px 0 12px;padding:8px 10px;border:1px solid #333;border-radius:6px;background:#0b0b0b;color:#ecebe6;font:12px/1.4 ui-monospace,Consolas,monospace;' });
      const copy = h('button', { type: 'button', style: B + 'background:#c8a96a;color:#141414;', onclick: () => {
        const done = () => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy Link'; }, 1600); };
        (navigator.clipboard?.writeText(THEME) || Promise.reject()).then(done, () => { url.focus(); url.select(); try { document.execCommand('copy'); done(); } catch { } });
      } }, 'Copy Link');
      const box = h('div', { id: 'ptp-no-theme', role: 'alert', style: 'all:initial;position:fixed;right:18px;bottom:18px;z-index:2147483000;box-sizing:border-box;width:min(400px,calc(100vw - 36px));padding:16px 18px;border:1px solid #3a3325;border-radius:10px;background:#141414;color:#b9b8b3;font:13px/1.5 system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.6);' },
        h('div', { style: 'color:#ecebe6;font:600 15px/1.3 system-ui,sans-serif;margin-bottom:6px;' }, 'PTP Noir Theme Is Not Active'),
        h('div', {}, 'The suite is running, but this page is not using the Noir stylesheet, so the layout and the Noir Suite button will not look right. In your settings, set Stylesheet to External, paste this link, then click Save Profile at the bottom of the page. Without that click, the stylesheet is not kept.'),
        url,
        h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;' }, copy,
          h('a', { href: $('a[href*="user.php?action=edit"]')?.href || 'user.php?action=edit', style: B + 'border:1px solid #3a3a3a;color:#ecebe6;text-decoration:none;' }, 'Open Settings'),
          h('button', { type: 'button', style: B + 'color:#8d8c87;margin-left:auto;', onclick: () => { box.remove(); try { sessionStorage.setItem('ptpNoir.noTheme', '1'); } catch { } } }, 'Dismiss')));
      document.body.append(box);
    };
    if (document.readyState === 'complete') setTimeout(check, 900); else window.addEventListener('load', () => setTimeout(check, 900), { once: true });
  });

  safe(function noirThemeFresh() {
    const KEY = 'ptpNoir.themeChecked';
    try { if (Date.now() - (+localStorage.getItem(KEY) || 0) < 9e5) return; localStorage.setItem(KEY, String(Date.now())); } catch { return; }
    const link = $$('link[rel~="stylesheet"]').find(isNoirTheme);
    if (!link) return;
    const gh = link.href.match(/^https:\/\/cdn\.jsdelivr\.net\/gh\/([^/]+)\/([^/@]+)@([^/]+)\/([^?#]+)/);
    const norm = (v) => String(v || '').replace(/["'\s]/g, '');
    const stampOf = (css) => css.match(/--noir-theme-stamp:\s*"([^"]*)"/)?.[1] || '';
    const text = (url, cache) => fetch(url, { cache }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
    const run = () => Promise.all([text(link.href, 'reload'), gh ? text(`https://raw.githubusercontent.com/${gh[1]}/${gh[2]}/${gh[3]}/${gh[4]}`, 'no-store') : '']).then(([cdn, raw]) => {
      const live = raw || cdn, stamp = stampOf(live);
      if (!stamp) return;
      const shown = norm(document.getElementById('ptp-noir-fresh')?.dataset.stamp || getComputedStyle(document.documentElement).getPropertyValue('--noir-theme-stamp'));
      const behind = raw && norm(stampOf(cdn)) !== norm(stamp);
      if (behind) {
        try { localStorage.setItem(NOIR_THEME_CACHE, JSON.stringify({ stamp, css: noirThemeCss(live, link.href) })); } catch { }
        // Ask jsDelivr to fetch the new file; it answers within a minute or so
        fetch(`https://purge.jsdelivr.net/gh/${gh[1]}/${gh[2]}@${gh[3]}/${gh[4]}`, { mode: 'no-cors' }).catch(() => {});
      } else if (raw) {
        try { localStorage.removeItem(NOIR_THEME_CACHE); } catch { }
      }
      if (shown !== norm(stamp)) { useNoirTheme(link, noirThemeCss(live, link.href), stamp); console.info('[PTP Noir Suite] Newer theme loaded:', stamp); }
    });
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 4000 }); else setTimeout(run, 1500);
  });

  /* ==========================================================================
     Everything below is for movie pages only
     ========================================================================== */
  const table = $('#torrent-table');
  if (!isMoviePage || !table || document.documentElement.dataset.ptpNoir) return;
  document.documentElement.dataset.ptpNoir = '1';

  /* ==========================================================================
     7. Edition sections, highlighting, largest torrent, folding
     ========================================================================== */
  // PTP's own torrent rows; rows other userscripts add (releases from other trackers) have other ids
  const isOwnRow = (row) => /^group_torrent_header_\d+$/.test(row.id);
  const sections = [];
  for (const row of $$(':scope > tbody > tr', table)) {
    const sub = $('.basic-movie-list__torrent-edition__sub', row);
    if (sub) {
      sections.push({ row, main: ($('.basic-movie-list__torrent-edition__main', row)?.textContent || '').trim(), sub: sub.textContent.trim(), rows: [], torrents: [] });
    } else if (sections.length) {
      const sec = sections[sections.length - 1];
      sec.rows.push(row);
      if (row.classList.contains('group_torrent_header') && isOwnRow(row)) sec.torrents.push(row);
    }
  }
  const linkText = (row) => ($('a.torrent-info-link', row)?.textContent || '').toLowerCase();
  const isFullDisc = (row) => /\b(m2ts|vob ifo|iso|bd(25|50|66|100)|dvd[59])\b/i.test(linkText(row));

  // Remux and full Blu-ray discs in HD / UHD, with a Copy File Name button
  if (CONFIG.highlight.enabled) {
    const H = CONFIG.highlight;
    const film = pageMovie();
    const movieName = film.title || 'Movie';
    const movieYear = film.year || 'Year';

    for (const sec of sections) {
      if (sec.sub !== 'High Definition' && sec.sub !== 'Ultra High Definition') continue;
      const isUHD = sec.sub === 'Ultra High Definition';
      for (const row of sec.torrents) {
        const link = $('a.torrent-info-link', row);
        const text = linkText(row);
        const isRemux = text.includes('remux');
        const isDisc = text.includes('m2ts');
        if (!link) continue;
        if (!isRemux && !isDisc) { if (H.dimOthers) row.classList.add('ptp-dim'); continue; }

        row.classList.add('ptp-hl', isDisc ? 'ptp-hl--disc' : 'ptp-hl--remux');
        const fileName = H.fileNameTemplate
          .replace('{Title}', movieName).replace('{Year}', movieYear)
          .replace('{Resolution}', isUHD ? H.uhdRes : H.hdRes)
          .replace('{Type}', isDisc ? H.discType : H.remuxType)
          .replace('{Group}', row.dataset.releasegroup || 'Unknown')
          // Characters a file name can't have (< > : " / \ | ? *) become a space: "Mission
          .replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ')
          .replace(/\s{2,}/g, ' ').replace(/^\s+|[\s.]+$/g, '');
        const copy = h('a.ptp-hlb.ptp-hlb--copy', { title: fileName }, 'Copy');
        copy.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          (navigator.clipboard?.writeText(fileName) || Promise.reject()).then(() => {
            copy.textContent = 'Copied'; copy.classList.add('is-done');
          }, () => { window.prompt('Copy The File Name:', fileName); });
          setTimeout(() => { copy.textContent = 'Copy'; copy.classList.remove('is-done'); }, 1500);
        });
        link.after(h('span.ptp-hl-tools', {}, copy));   // No "4K Remux" badge: the tags before it already say so
      }
    }
  }

  // Largest torrent in each section (full discs don't count)
  if (CONFIG.markLargest) {
    const UNITS = { b: 1, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12 };
    const sizeOf = (row) => {
      for (const td of row.cells) {
        const m = td.textContent.trim().match(/^([\d.,]+)\s*([KMGT]i?B|B)$/i);
        if (m) return { td, bytes: parseFloat(m[1].replace(/,/g, '')) * (UNITS[m[2].toLowerCase()] || 1) };
      }
      return null;
    };
    for (const sec of sections) {
      const candidates = CONFIG.largestCountsDiscs ? sec.torrents : sec.torrents.filter((r) => !isFullDisc(r));
      if (candidates.length < 2) continue;
      let best = null;
      for (const row of candidates) {
        const s = sizeOf(row);
        if (s && (!best || s.bytes > best.bytes)) best = { row, ...s };
      }
      if (!best) continue;
      best.row.classList.add('ptp-largest');
      best.td.classList.add('ptp-size');
      best.td.title = 'Largest In ' + sec.sub;
      const anchor = $('.ptp-hl-tools', best.row) || $('a.torrent-info-link', best.row);
      anchor?.after(h('span.ptp-hlb.ptp-hlb--largest', {}, 'Largest'));
    }
  }

  // Folding sections
  const setFolded = (sec, folded) => {
    sec.row.toggleAttribute('data-folded', folded);   // An attribute, not a class: other scripts look for rows whose class is exactly PTP's
    sec.rows.forEach((r) => r.classList.toggle('ptp-folded', folded));
  };
  const dressSection = (sec) => {
    sec.row.setAttribute('data-ptp-section', '');
    $('td', sec.row)?.append(h('span.ptp-section__count', {}, plural(sec.torrents.length, 'Torrent') + ' Hidden'));
    sec.row.addEventListener('click', (e) => {
      if (!e.target.closest('a')) setFolded(sec, !sec.row.hasAttribute('data-folded'));
    });
  };
  sections.forEach(dressSection);
  // Rows and sections another script adds later: give them the Time cell so the columns line up, and fold them with their section
  const adoptRows = () => {
    const timed = !!$('th.ptp-time', table);
    let sec = null;
    for (const row of $$(':scope > tbody > tr', table)) {
      const edition = $(':scope > td.basic-movie-list__torrent-edition', row);
      if (edition) {
        sec = sections.find((s) => s.row === row) || null;
        if (!sec) { const cols = $$('thead th', table).length; if (cols && edition.colSpan !== cols) edition.colSpan = cols; }
        continue;
      }
      if (row.classList.contains('group_torrent_header') && row.cells.length && !isOwnRow(row) && !row.dataset.ptpGuest) {
        // A release from another tracker: no fixed width, and a badge saying where it is from unless the row already names it
        row.dataset.ptpGuest = '1';
        row.cells[0].style.width = '';
        const link = $('a.torrent-info-link', row), site = ([...row.classList].map((c) => c.match(/^([A-Za-z][A-Za-z0-9-]*)_\d+$/)).find(Boolean) || [])[1];
        if (link && site && !/^\s*\[/.test(link.textContent)) link.before(h('span.ptp-xt', { title: `From ${site}` }, site));
      }
      if (timed && row.classList.contains('group_torrent_header') && row.cells.length && !$(':scope > td.ptp-time', row)) row.cells[0].after(h('td.ptp-time', {}, h('span.time', {}, '—')));
      if (sec && !sec.rows.includes(row)) { sec.rows.push(row); row.classList.toggle('ptp-folded', sec.row.hasAttribute('data-folded')); }
    }
  };
  onPageChange(adoptRows);
  document.head.append(h('style', {}, `.ptp-xt { display: inline-block; margin: 0 7px 0 2px; padding: 1px 6px; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent); border-radius: 4px;
    color: var(--accent, #c8a96a); font: 600 11px/1.5 var(--font, sans-serif); letter-spacing: .04em; vertical-align: 1px; }`));
  const findSection = (main, sub) => sections.find((s) => s.main === main && s.sub === sub);
  for (const sec of sections) {
    if (CONFIG.foldSDWhen1080p && sec.sub === 'Standard Definition'
      && findSection(sec.main, 'High Definition')?.torrents.some((r) => /\b1080[pi]\b/.test(linkText(r)))) setFolded(sec, true);
    if (CONFIG.foldHDWhenUHDBluray && sec.sub === 'High Definition'
      && findSection(sec.main, 'Ultra High Definition')?.torrents.some((r) => /blu-?ray/.test(linkText(r)))) setFolded(sec, true);
  }
  // A link to one torrent (…&torrentid=N): its section is opened again if it was folded, and the page settles on that row
  const linkedId = new URLSearchParams(location.search).get('torrentid');
  const linkedRow = linkedId && /^\d+$/.test(linkedId) ? document.getElementById(`group_torrent_header_${linkedId}`) : null;
  if (linkedRow) {
    const home = sections.find((s) => s.torrents.includes(linkedRow) || s.rows.includes(linkedRow));
    if (home?.row.hasAttribute('data-folded')) setFolded(home, false);
    setTimeout(() => { const r = linkedRow.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) linkedRow.scrollIntoView({ block: 'center' }); }, 700);
  }

  // Reveal All / Close All
  const torrentPairs = () => $$('tr.group_torrent_header', table)
    .map((header) => ({ header, link: $('a.torrent-info-link', header), details: header.nextElementSibling }))
    .filter((p) => p.link && p.details?.classList.contains('torrent_info_row'));
  const button = (label, title, fn) => h('button', { type: 'button', title, onclick: (e) => { e.preventDefault(); e.stopPropagation(); fn(); } }, label);
  const opened = new Set();   // Sections Reveal All unfolded, folded again by Close All
  const revealEverything = CONFIG.revealAll !== 'unfolded';
  const bar = h('span', { id: 'ptp-rca-bar' },
    button('Reveal All', revealEverything ? 'Expand Every Torrent, Folded Sections Too' : 'Expand Every Torrent In The Open Sections', () => {
      if (revealEverything) for (const sec of sections) if (sec.row.hasAttribute('data-folded')) { setFolded(sec, false); opened.add(sec); }
      torrentPairs().forEach(({ header, link, details }) => { if (header.offsetParent && details.classList.contains('hidden')) link.click(); });
    }),
    button('Close All', 'Collapse Every Torrent', () => {
      torrentPairs().forEach(({ details }) => details.classList.add('hidden'));
      opened.forEach((sec) => setFolded(sec, true)); opened.clear();
    }));
  const headCell = $('thead th', table);
  if (headCell) headCell.append(bar); else table.before(bar);

  /* ==========================================================================
     8. Movie page panels from IMDb  (replaces iMDB Combined, cast photos,
        Parents Guide and Technical Specs scripts; one request per movie)
     ========================================================================== */
  const ttId = ($('#imdb-title-link')?.href || $('a[href*="imdb.com/title/tt"]')?.href || '').match(/tt\d{7,9}/)?.[0];
  /* Releases from other trackers: one request per tracker with a key, by IMDb id. What comes back is listed inside the SD / HD / UHD
     sections as rows of Noir's own (after Audionut's "Add releases from other trackers", MIT) */
  safe(function noirOtherTrackers() {
    const keys = noirTrackerKeys();
    const sites = Object.entries(NOIR_TRACKERS).filter(([id]) => typeof keys[id] === 'string' && keys[id].trim());
    if (!CONFIG.otherTrackers || !ttId || !sites.length || typeof GM_xmlhttpRequest !== 'function') return;
    const hostUrl = (u, host) => { try { const x = new URL(u); return x.protocol === 'https:' && (x.hostname === host || x.hostname.endsWith('.' + host)) ? x.href : ''; } catch { return ''; } };
    // BeyondHD and HDBits: their own list page, read with your sign-in. Only the releases on it are taken, and sizes come rounded to two decimals
    const PAGES = {
      BHD: {
        url: (n) => `https://beyond-hd.me/torrents?imdb=${ttId}&page=${n + 1}`, full: 25, row: 'a.torrent-name',
        read: (r, link, abs) => {
          if ($('a[href*="/categories/tv"]', r)) return null;
          const tip = (rx) => $$('[title], [data-original-title]', r).map((e) => e.getAttribute('title') || e.getAttribute('data-original-title') || '').find((x) => rx.test(x)) || '';
          const kind = $$('a.beta-link-blend[href*="/torrents"]', r).map((e) => e.textContent.trim()).find((x) => /^(UHD|BD|DVD)\b/i.test(x)) || '';
          const who = $('i[title="Uploaded By"], i[data-original-title="Uploaded By"]', r)?.parentElement, age = ($('.text-age', r)?.textContent || '').match(/(\d+)\s*(min|hour|day|week|month|year)/i);
          const free = tip(/freeleech/i), page = abs(link.getAttribute('href')), stat = tip(/^(seeding|leeching)$/i);
          return { key: (page.match(/\.(\d+)\/?$/) || [])[1], page, dl: abs($('a[href*="/download/"]', r)?.getAttribute('href')), size: $('.text-size', r)?.textContent,
            seed: $('span.torrent-seeders', r)?.textContent, leech: $('span.torrent-leechers', r)?.textContent, snatch: $('td.torrent-completes', r)?.textContent, type: /^(UHD|BD|DVD) ?\d/i.test(kind) ? 'Full Disc' : kind,
            by: who ? [...who.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent.trim()).find(Boolean) || $('a[href*="/profile"], a[href*="/user"]', who)?.textContent.trim() : '',
            free: free ? +(free.match(/(\d+)\s*%/) || [0, 100])[1] : 0, about: age ? Date.now() - age[1] * { min: 1, hour: 60, day: 1440, week: 10080, month: 43800, year: 525600 }[age[2].toLowerCase()] * 60000 : 0, stat };
        },
      },
      HDB: {
        url: (n) => `https://hdbits.org/browse.php?search=${ttId}${n ? `&page=${n}` : ''}`, full: 25, row: '#torrent-list td.browse_td_name_cell a[href*="details.php"]',
        read: (r, link, abs) => {
          if ($('.category2, .category6, .category7, .category8', r)) return null;   // TV, audio tracks and extras
          const c = r.cells, medium = ($('[class^="medium"]', r)?.className.match(/^medium(\d)/) || [])[1], key = (link.getAttribute('href').match(/[?&]id=(\d+)/) || [])[1];
          const off = link.title.match(/(\d+)\s*%\s*free/i), when = $('td:nth-child(5) span[title]', r)?.title || '', mark = $('.tag_seeding', r) ? 'Seeding' : $('.tag_leeching', r) ? 'Leeching' : '';
          return { key, page: key ? `https://hdbits.org/details.php?id=${key}` : '', dl: abs($('a[href*="download.php"]', r)?.getAttribute('href')), size: c[5]?.textContent, snatch: c[6]?.textContent, seed: c[7]?.textContent, leech: c[8]?.textContent,
            by: c[9]?.textContent.trim(), type: { 1: 'Full Disc', 4: 'HDTV', 5: 'Remux', 6: 'WEB-DL' }[medium] || '', free: off ? +off[1] : /free leech/i.test(link.title) ? 100 : 0, internal: !!$('.tag.internal', r),
            at: Date.parse(when.replace(' ', 'T') + 'Z') || 0, stat: mark };
        },
      },
    };
    const sizeOf = (x) => { const m = String(x || '').replace(/,/g, '').match(/([\d.]+)\s*([KMGT])i?B/i), u = m ? 1024 ** (' KMGT'.indexOf(m[2].toUpperCase())) : 0; return m ? { size: Math.round(m[1] * u), slack: u * 0.0051 } : { size: 0, slack: 0 }; };
    const count = (x) => parseInt(String(x || '').replace(/,/g, ''), 10) || 0;
    const askPage = ([id, site]) => new Promise((resolve) => {
      const how = PAGES[id], list = [], seen = new Set(), done = (error, why = '') => resolve({ id, site, error, why, list });
      const abs = (u) => { try { return u ? hostUrl(new URL(u, `https://${site.host}/`).href, site.host) : ''; } catch { return ''; } };
      const next = (n) => GM_xmlhttpRequest({
        method: 'GET', url: how.url(n), timeout: 20000, headers: { Accept: 'text/html' },
        onload: (r) => {
          if (r.status === 429) return n ? done() : done('Too Many Requests');
          if (r.status < 200 || r.status >= 300) return n ? done() : done(`Error ${r.status}`, r.status === 403 || r.status === 503 ? `Open ${site.name} In A Tab, It May Want To Check Your Browser` : '');
          const doc = new DOMParser().parseFromString(r.responseText || '', 'text/html');
          if ($('input[type="password"]', doc)) return n ? done() : done('Not Signed In', `Sign In To ${site.name} In This Browser`);
          const links = $$(how.row, doc).filter((a, i, all) => all.findIndex((b) => b.closest('tr') === a.closest('tr')) === i);
          let fresh = 0;
          for (const link of links) {
            const name = link.textContent.replace(/\s+/g, ' ').trim(); let t = null;
            try { t = how.read(link.closest('tr'), link, abs); } catch { /* a row it does not know */ }
            if (link.closest('tr') && !seen.has(link.getAttribute('href'))) { seen.add(link.getAttribute('href')); fresh++; } else continue;
            if (!t || !t.key || !name || /\bS\d{1,2}(E\d{1,3})?\b/i.test(name)) continue;
            list.push({ site: id, key: t.key, name, ...sizeOf(t.size), seed: count(t.seed), leech: count(t.leech), snatch: count(t.snatch), dl: t.dl, page: t.page, free: t.free || 0, internal: !!t.internal,
              at: t.at || t.about || 0, rough: !t.at, type: t.type || '', res: '', by: /^anonymous$/i.test(t.by || '') ? '' : t.by || '', files: 0, stat: t.stat || '' });
          }
          if (links.length >= how.full && fresh && n < 3) next(n + 1); else done();
        },
        onerror: () => (n ? done() : done('No Answer')), ontimeout: () => (n ? done() : done('Took Too Long')),
      });
      next(0);
    });
    const ask = ([id, site]) => (site.kind === 'session' ? askPage([id, site]) : askKey([id, site]));
    const askKey = ([id, site]) => new Promise((resolve) => {
      const fail = (error, why = '') => resolve({ id, site, error, why, list: [] });
      GM_xmlhttpRequest({
        method: 'GET', url: `https://${site.host}/api/torrents/filter?imdbId=${ttId.slice(2)}&perPage=100`, timeout: 15000, anonymous: true,
        headers: { Authorization: `Bearer ${keys[id].trim()}`, Accept: 'application/json' },
        onload: (r) => {
          if (r.status === 401 || r.status === 403) {
            // 401: the tracker does not know the key. 403: it knows it but will not let it search (a missing scope), or its bot check stepped in
            let said = ''; try { said = String(JSON.parse(r.responseText)?.message || ''); } catch { said = /<html|<!doctype/i.test(r.responseText || '') ? `The Tracker Answered With A Page: ${(String(r.responseText).match(/<title>([^<]{1,80})/i) || [])[1] || 'Untitled'}` : ''; }
            return fail(`Key Rejected · ${r.status}`, said.replace(/\s+/g, ' ').slice(0, 140));
          }
          if (r.status === 429) return fail('Too Many Requests');
          if (r.status < 200 || r.status >= 300) return fail(`Error ${r.status}`);
          let json; try { json = JSON.parse(r.responseText); } catch { return fail('Unreadable Answer'); }
          const list = (Array.isArray(json?.data) ? json.data : []).map((el) => {
            const a = el?.attributes || {}, name = (id === 'HUNO' ? String(a.name || '').replace(/[()]/g, '') : String(a.name || '')).trim();
            if (!name || /\bS\d{1,2}(E\d{1,3})?\b/i.test(name)) return null;   // Single episodes and seasons are not this movie
            return { site: id, key: String(el.id ?? name), name, size: +a.size || 0, seed: +a.seeders || 0, leech: +a.leechers || 0, snatch: +a.times_completed || 0,
              dl: hostUrl(a.download_link, site.host), page: hostUrl(a.details_link, site.host), free: parseInt(a.freeleech, 10) || 0, internal: a.internal === true || +a.internal === 1,
              at: Date.parse(a.created_at) || 0, type: String(a.type || ''), res: String(a.resolution || ''),
              by: String(a.uploader || ''), files: +a.num_file || (Array.isArray(a.files) ? a.files.length : 0) };
          }).filter(Boolean);
          resolve({ id, site, list });
        },
        onerror: () => fail('No Answer'), ontimeout: () => fail('Took Too Long'),
      });
    });
    // A release name, read the way PTP writes a torrent: codec / source / resolution / extras / group
    const read = (t) => {
      const n = t.name, both = `${t.type} ${n}`;
      const res = ((t.res.match(/\d{3,4}[pi]/i) || n.match(/\b(480|576|720|1080|2160|4320)[pi]\b/i) || [''])[0]).toLowerCase();
      const c = (n.match(/\b(x\.?264|x\.?265|h\.?264|h\.?265|hevc|avc|av1|vc-?1|mpeg-?2|xvid|divx)\b/i) || [''])[0].toLowerCase().replace(/[.-]/g, '');
      const codec = { x264: 'x264', x265: 'x265', h264: 'H.264', avc: 'H.264', h265: 'H.265', hevc: 'H.265', av1: 'AV1', vc1: 'VC-1', mpeg2: 'MPEG-2', xvid: 'XviD', divx: 'DivX' }[c] || '';
      const remux = /remux/i.test(both), disc = /full disc/i.test(t.type);
      const source = /\bweb/i.test(both) ? 'WEB' : /hdtv/i.test(both) ? 'HDTV' : /hd-?dvd/i.test(n) ? 'HD-DVD' : (/blu-?ray|\bbd(rip|remux)?\b|\buhd\b/i.test(n) || remux || disc) ? 'Blu-ray' : /\bdvd/i.test(both) ? 'DVD' : '';
      const hdr = [/\b(dv|dovi)\b|dolby.?vision/i.test(n) && 'Dolby Vision', /hdr10\+|hdr10plus/i.test(n) ? 'HDR10+' : /\bhdr(10)?\b/i.test(n) && 'HDR10'];
      const group = (n.replace(/\.(mkv|mp4|avi|iso|m2ts)$/i, '').match(/-\s?([A-Za-z0-9]+)$/) || [])[1] || '';
      const px = parseInt(res, 10) || 0;
      const box = disc ? '' : /\.mp4$/i.test(n) ? 'MP4' : /^(XviD|DivX)$/.test(codec) ? 'AVI' : 'MKV';   // PTP lists the container; the release group stays in the hover title
      return { group, parts: [codec, box, source, res, remux && 'Remux', ...hdr, t.free ? (t.free >= 100 ? 'Freeleech' : `${t.free}% Free`) : '', t.internal && 'Internal'].filter(Boolean), px, disc, remux, source, rip: /web-?rip/i.test(both), three: /\b3D\b/i.test(n), quality: px >= 2160 ? 'UHD' : px >= 720 ? 'HD' : px ? 'SD' : (remux || disc || source === 'Blu-ray' || source === 'WEB') ? 'HD' : 'SD' };
    };
    const sizeText = (b) => { const u = ['B', 'KiB', 'MiB', 'GiB', 'TiB']; let i = 0, v = b; while (v >= 1024 && i < 4) { v /= 1024; i++; } return `${v.toFixed(i > 1 ? 2 : 0)} ${u[i]}`; };
    const ago = (at) => {
      const m = Math.max(1, Math.round((Date.now() - at) / 60000)), say = (n, w) => `${n} ${w}${n === 1 ? '' : 's'} ago`;
      return m < 60 ? say(m, 'min') : m < 1440 ? say(Math.round(m / 60), 'hour') : m < 10080 ? say(Math.round(m / 1440), 'day') : m < 43200 ? say(Math.round(m / 10080), 'week')
        : m < 525600 ? say(Math.max(1, Math.round(m / 43800)), 'month') : say(Math.round(m / 525600), 'year');
    };
    const SUB = { SD: 'Standard Definition', HD: 'High Definition', UHD: 'Ultra High Definition' }, RANK = ['SD', 'HD', 'UHD'];
    const edition = (row) => $(':scope > td.basic-movie-list__torrent-edition', row);
    const qOf = (row) => row.dataset.ptpXq || RANK.find((q) => SUB[q] === sections.find((s) => s.row === row)?.sub) || '';
    const endOf = (row) => { let e = row; while (e.nextElementSibling && !edition(e.nextElementSibling)) e = e.nextElementSibling; return e; };
    // The section a release belongs in: PTP's own one for that quality, or (Layout: A Section Per Tracker) one named after the tracker
    const sectionFor = (a, q, three) => {
      if (!a) {
        const own = sections.filter((x) => !x.guest), pick = (sub) => own.find((x) => x.sub === sub && /^feature film$/i.test(x.main)) || own.find((x) => x.sub === sub);
        const home = (three && pick('3D')) || pick(SUB[q]) || sections.find((x) => x.guest === '*' && x.q === q);
        if (home) return home;
      }
      let sec = sections.find((x) => x.guest === (a ? a.id : '*') && x.q === q);
      if (sec) return sec;
      const main = a ? a.site.name : 'Feature Film';
      const row = h('tr.group_torrent', { dataset: { ...(a ? { ptpXsec: a.id } : {}), ptpXq: q } }, h('td.basic-movie-list__torrent-edition', { colSpan: $$('thead th', table).length || 5 },
        h('span.basic-movie-list__torrent-edition__main', {}, a && CONFIG.trackerLabel !== 'text' ? trackerIcon(a.id, 16) : null, main), ' - ', h('span.basic-movie-list__torrent-edition__sub', {}, SUB[q])));
      const heads = $$(':scope > tbody > tr', table).filter(edition), at = RANK.indexOf(q);
      const before = RANK.slice(0, at + 1).reverse().map((x) => heads.filter((r) => qOf(r) === x).pop()).find(Boolean);
      const after = RANK.slice(at + 1).map((x) => heads.find((r) => qOf(r) === x)).find(Boolean);
      if (before) endOf(before).after(row);
      else if (after) after.before(row);
      else (table.tBodies[0] || table).append(row);
      sec = { row, main, sub: SUB[q], rows: [], torrents: [], guest: a ? a.id : '*', q };
      sections.push(sec); dressSection(sec);
      if (a && sections.find((x) => !x.guest && x.sub === SUB[q])?.row.hasAttribute('data-folded')) setFolded(sec, true);
      return sec;
    };
    const timed = () => !!$('th.ptp-time', table);
    const LAYOUT = CONFIG.otherLayout, own = LAYOUT === 'sections';
    const NEW = { target: '_blank', rel: 'noopener noreferrer' };
    const facts = (t) => [sizeText(t.size), plural(t.seed, 'Seeder'), t.free ? (t.free >= 100 ? 'Freeleech' : `${t.free}% Free`) : ''].filter(Boolean).join(' · ');
    // The tracker, as a chip: icon and three-letter code, the full name on hover. It opens the release there
    const chipFor = (t, same) => {
      const site = NOIR_TRACKERS[t.site] || { name: t.site, code: t.site }, icon = CONFIG.trackerLabel !== 'text' ? trackerIcon(t.site, 14) : null;
      return h(`a.ptp-xc${same ? '.ptp-xc--same' : ''}`, { href: t.page || t.dl || '#', ...NEW, title: same ? `Same Release On ${site.name} · ${facts(t)}` : `Open On ${site.name}`, 'aria-label': site.name, dataset: { x: `${t.site}-${t.key}` } },
        icon, !icon || CONFIG.trackerLabel !== 'icon' ? h('span', {}, site.code) : null);
    };
    // Is it a release PTP already has? Trackers name things differently, so: the same group and resolution, and the same size give or take an info file
    const tidyGroup = (g) => { const v = normName(g); return /^(nogrp|nogroup|unknown|\d+|dl|ma)?$/.test(v) ? '' : v; };
    const mine = sections.flatMap((x) => (x.guest ? [] : x.torrents)).map((row) => {
      const name = (row.dataset.releasename || '').replace(/\.(mkv|mk3d|mp4|avi|iso|m2ts)$/i, '');
      const bytes = [...row.cells].map((td) => ($('span[title]', td)?.title.match(/^([\d,]+) bytes$/i) || td.title.match(/^([\d,]+) bytes$/i) || [])[1]).find(Boolean);
      return { row, bytes: bytes ? +bytes.replace(/,/g, '') : 0, key: normName(name), group: tidyGroup(row.dataset.releasegroup || (name.match(/-\s?([A-Za-z0-9]+)$/) || [])[1]),
        px: parseInt((linkText(row).match(/\b(\d{3,4})[pi]\b/) || name.match(/\b(\d{3,4})[pi]\b/) || [])[1], 10) || 0 };
    }).filter((m) => m.bytes);
    const twin = (t, info) => {
      const g = tidyGroup(info.group), key = normName(t.name.replace(/\.(mkv|mk3d|mp4|avi|iso|m2ts)$/i, ''));
      let best = null;
      for (const m of mine) {
        if (!t.size || (m.px && info.px && m.px !== info.px) || (g && m.group && g !== m.group)) continue;
        const off = Math.abs(m.bytes - t.size) / Math.max(m.bytes, t.size);
        // BeyondHD and HDBits round their sizes, so there it is the same group and a size that rounds to the same number
        if (t.slack) { if (Math.abs(m.bytes - t.size) <= t.slack && (m.key === key || (g && m.group)) && (!best || off < best.off)) best = { m, off }; continue; }
        if (off <= (m.key === key ? 0.002 : g && m.group ? 0.0005 : 0.0001) && (!best || off < best.off)) best = { m, off };
      }
      return best?.m.row || null;
    };
    // What follows a release's tags, behind a thin divider: the other trackers that have it, or your status there
    const tail = (row) => { const td = row.cells[0]; let el = $(':scope > .ptp-xon', td); if (!el) { el = h('span.ptp-xon'); td.append(el); } return el; };
    // Within a section: tracker by tracker, then 720p → 1080p → 2160p, HDTV → WEB → Blu-ray, encode → remux → disc
    const order = ([t, i]) => [i.px, { HDTV: 1, DVD: 3, 'HD-DVD': 4, 'Blu-ray': 5 }[i.source] || (i.source === 'WEB' ? (i.rip ? 2 : 2.5) : 0), i.disc ? 2 : i.remux ? 1 : 0, t.size];
    const byRule = (x, y) => (NOIR_TRACKERS[x[0].site]?.name || '').localeCompare(NOIR_TRACKERS[y[0].site]?.name || '') || order(x).map((v, k) => v - order(y)[k]).find(Boolean) || 0;
    const build = (t, info) => {
      const name = NOIR_TRACKERS[t.site]?.name || t.site, out = NEW;
      const link = h('a.torrent-info-link', { href: t.page || t.dl || '#', ...out, title: t.name }, info.parts.join(' / ') || t.name);
      const acts = [t.dl && h('a', { href: t.dl, title: `Download From ${name}` }, 'DL'), t.page && h('a', { href: t.page, ...out, title: `Open On ${name}` }, 'PL')].filter(Boolean);
      const first = h('td.basic-movie-list__torrent__action-and-name', {},
        acts.length ? h('span.basic-movie-list__torrent__action', {}, '[ ', ...acts.flatMap((x, i) => (i ? [' | ', x] : [x])), ' ]') : null, own ? ' ' : chipFor(t), link);
      const row = h('tr.group_torrent.group_torrent_header.ptp-xrow', { id: `nx-${t.site}-${t.key}`.replace(/[^\w-]/g, ''), dataset: { x: `${t.site}-${t.key}`, ptpGuest: '1', ptpNative: '1', ptpCk: '1' } }, first,
        timed() ? h('td.ptp-time', {}, t.at ? h('span.time', t.rough ? {} : { title: new Date(t.at).toLocaleString() }, ago(t.at)) : h('span.time', {}, '—')) : null,
        h('td.nobr', {}, h('span', t.slack ? {} : { title: `${t.size.toLocaleString('en-US')} bytes` }, sizeText(t.size))),
        h('td', {}, t.snatch.toLocaleString()), h('td', {}, t.seed.toLocaleString()), h('td', {}, t.leech.toLocaleString()));
      return row;
    };
    const status = h('span.ptp-xstat', {}, 'Other Trackers: Asking…');
    ($('#ptp-rca-bar') || $('thead th', table))?.after(status);
    Promise.all(sites.map(ask)).then((answers) => {
        // An opened release: who uploaded it, and the way to its page. The details stay on the tracker, so every tracker looks the same here
      const fill = (t, td) => {
        const site = NOIR_TRACKERS[t.site];
        td.append(h('div.movie-page__torrent__panel.ptp-xgo', {}, trackerIcon(t.site, 22), h('div', {}, h('b', {}, `Full Details Are On ${site.name}`),
          h('span', {}, [`Uploaded by ${t.by || 'Anonymous'}`, t.at ? ago(t.at) : '', t.files ? plural(t.files, 'File') : ''].filter(Boolean).join(' · '))),
          h('span.ptp-rel__sp'), t.page ? h('a.ptp-xgo__b', { href: t.page, ...NEW }, `Open On ${site.name}`, dicon('ext', 13)) : null));
      };
      const place = (sec, t, info, anchor) => {
        const id = `nx-${t.site}-${t.key}`.replace(/[^\w-]/g, '');
        if (document.getElementById(id)) return anchor;
        const row = build(t, info);
        if (anchor.nextElementSibling?.classList.contains('ptp-xinfo')) anchor = anchor.nextElementSibling;
        const cell = h('td', { colSpan: $$('thead th', table).length || 6 }), info2 = h('tr.torrent_info_row.ptp-xinfo.hidden', {}, cell);
        anchor.after(row, info2);
        $('a.torrent-info-link', row).addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); e.stopPropagation(); if (!cell.childNodes.length) fill(t, cell); info2.classList.toggle('hidden'); });
        row.addEventListener('click', (e) => { if (!e.target.closest('a, button') && !String(getSelection() || '').trim()) $('a.torrent-info-link', row).click(); });
        sec.rows.push(row, info2); sec.torrents.push(row);
        row.classList.toggle('ptp-folded', sec.row.hasAttribute('data-folded'));
        // Marked and dimmed by the same rule as PTP's own rows
        if (CONFIG.highlight.enabled && /^(Ultra )?High Definition$/.test(sec.sub)) { if (info.remux || info.disc) row.classList.add('ptp-hl', info.disc ? 'ptp-hl--disc' : 'ptp-hl--remux'); else if (CONFIG.highlight.dimOthers) row.classList.add('ptp-dim'); }
        return row;
      };
      const recount = (sec) => { const c = $('.ptp-section__count', sec.row); if (c) c.textContent = plural(sec.torrents.filter((r) => !r.classList.contains('ptp-xrow--same')).length, 'Torrent') + ' Hidden'; };
      const found = answers.flatMap((a) => a.list.map((t) => [t, read(t), a]));
      if (own) {
        for (const a of answers) for (const q of RANK) {
          const here = found.filter((f) => f[2] === a && f[1].quality === q).sort((x, y) => x[0].size - y[0].size);
          if (!here.length) continue;
          const sec = sectionFor(a, q);
          let anchor = sec.rows[sec.rows.length - 1] || sec.row;
          for (const [t, info] of here) anchor = place(sec, t, info, anchor);
          recount(sec);
        }
      } else {
        const same = new Map(), extra = new Map();
        for (const f of found.sort(byRule)) {
          const row = LAYOUT === 'rows' ? null : twin(f[0], f[1]);
          const map = row ? same : extra, key = row || sectionFor(null, f[1].quality, f[1].three);
          map.set(key, [...(map.get(key) || []), f]);
        }
        for (const [sec, list] of extra) { let anchor = endOf(sec.row); for (const [t, info] of list) anchor = place(sec, t, info, anchor); recount(sec); }
        for (const [row, list] of same) {
          if (LAYOUT !== 'fold') { tail(row).append(...list.map(([t]) => chipFor(t, true))); continue; }
          const sec = sections.find((x) => x.torrents.includes(row)), kids = [];
          let anchor = row.nextElementSibling?.classList.contains('torrent_info_row') ? row.nextElementSibling : row;
          for (const [t, info] of list) { anchor = place(sec, t, info, anchor); anchor.classList.add('ptp-xrow--same', 'ptp-xhid'); kids.push(anchor); }
          recount(sec);
          const names = list.map(([t]) => NOIR_TRACKERS[t.site]?.name).join(', ');
          const more = h('button.ptp-xmore', { type: 'button', 'aria-expanded': 'false', title: `Same Release On ${names}` }, `${list.length} More`);
          more.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); const on = more.classList.toggle('is-open'); more.setAttribute('aria-expanded', String(on)); kids.forEach((k) => k.classList.toggle('ptp-xhid', !on)); });
          tail(row).append(more);
        }
      }
      // The tags start in the same column as on PTP's rows: the tracker chip takes the room PTP gives RP, PL and the seal
      const line = () => {
        const row = sections.flatMap((x) => (x.guest ? [] : x.torrents)).find((r) => r.offsetParent && $('.basic-movie-list__torrent__action > a', r) && $('a.torrent-info-link', r));
        if (!row) return;
        const dl = $('.basic-movie-list__torrent__action > a', row).getBoundingClientRect(), tag = ($('.ptp-tag', row) || $('a.torrent-info-link', row)).getBoundingClientRect(), td = row.cells[0].getBoundingClientRect(), z = td.width / (row.cells[0].offsetWidth || td.width);
        const pl = $$('tr.ptp-xrow .basic-movie-list__torrent__action > a:nth-of-type(2)', table).find((x) => x.offsetWidth);
        const w = (tag.left - dl.right) / z - 8 - (pl ? pl.offsetWidth + 4 : 0);
        if (w > 40 && w < 240) table.style.setProperty('--ptp-xw', `${Math.floor(w * 10) / 10}px`);
        if (tag.left > td.left) table.style.setProperty('--ptp-xl', `${Math.round((tag.left - td.left) / z - parseFloat(getComputedStyle(row.cells[0]).paddingLeft))}px`);
      };
      requestAnimationFrame(line); setTimeout(line, 500);
      table.addEventListener('click', () => requestAnimationFrame(line));
      const mark = (a, id, state) => {
        const row = $(`tr.ptp-xrow[data-x="${a.id}-${id}"]`, table), chip = $(`a.ptp-xc--same[data-x="${a.id}-${id}"]`, table);
        if (row && !$('.ptp-xs', row)) tail(row).append(h('span.ptp-tag.ptp-xs', { dataset: { kind: 'status', tag: state }, title: `${state} On ${a.site.name}` }, state));
        if (chip) { chip.classList.add(`is-${state.toLowerCase()}`); const say = `${state} On ${a.site.name}`; if (chip.dataset.ptpTip) chip.dataset.ptpTip = say; else chip.title = say; chip.setAttribute('aria-label', say); }
      };
      // BeyondHD and HDBits already said it in their list
      if (CONFIG.otherSeeding) for (const a of answers) for (const t of a.list) if (t.stat) mark(a, t.key, /^seed/i.test(t.stat) ? 'Seeding' : 'Leeching');
      // Your own status there: the tracker's list page, read with your sign-in. Only the release numbers and their Seeding or Leeching mark are taken from it
      if (CONFIG.otherSeeding) for (const a of answers) if (a.list.length && a.site.kind !== 'session') GM_xmlhttpRequest({
        method: 'GET', url: `https://${a.site.host}/torrents?imdbId=${ttId.slice(2)}&perPage=100`, timeout: 20000, headers: { Accept: 'text/html' },
        onload: (r) => {
          if (r.status !== 200 || !/data-torrent-id/.test(r.responseText || '')) return;   // Signed out, or a page it does not know: no note
          const doc = new DOMParser().parseFromString(r.responseText, 'text/html');
          for (const el of doc.querySelectorAll('[data-torrent-id]')) {
            const marks = [el, ...el.querySelectorAll('[title], [class*="torrent-activity-indicator--"]')].map((x) => `${x.getAttribute('title') || ''} ${x.getAttribute('class') || ''}`).join(' ');
            const state = /currently seeding|activity-indicator--seeding/i.test(marks) ? 'Seeding' : /currently leeching|activity-indicator--leeching/i.test(marks) ? 'Leeching' : '';
            const id = el.getAttribute('data-torrent-id');
            if (!state || !/^\d+$/.test(id || '')) continue;
            mark(a, id, state);
          }
        },
      });
      if (CONFIG.tags.enabled) { try { improveTags(); } catch (e) { console.info('[PTP Noir Suite] Other trackers, tags:', e.message); } }
      for (const tag of $$('tr.ptp-xrow a.torrent-info-link .ptp-tag')) if (/^(Freeleech|\d+% Free)$/.test(tag.textContent.trim())) tag.classList.add('ptp-tag--xfree');
      // The sections say what was found. The line beside Reveal All stays only when a tracker has nothing or did not answer
      if (answers.every((a) => !a.error && a.list.length)) { status.remove(); return; }
      status.replaceChildren('Other Trackers: ', ...answers.flatMap((a, i) => [i ? ' · ' : '', h('b', { class: a.error ? 'is-bad' : '' }, a.site.code), ' ', a.error || plural(a.list.length, 'Release')]));
      status.title = answers.map((a) => `${a.site.name}: ${a.error || plural(a.list.length, 'Release')}${a.why ? ` (${a.why})` : ''}`).join('\n');
    });
    document.head.append(h('style', {}, `
      #torrent-table tr[data-ptp-xsec] .basic-movie-list__torrent-edition__main { color: var(--accent, #c8a96a) !important; }
      html .ptp-tag.ptp-tag--xfree { border-color: color-mix(in srgb, var(--green, #6fbf86) 40%, transparent) !important; color: var(--green, #6fbf86) !important; }
      tr.ptp-xrow a.torrent-info-link { cursor: pointer; }
      tr.ptp-xhid { display: none !important; }
      .movie-page__torrent__panel.ptp-xgo { display: flex; align-items: center; gap: 14px; padding: 12px 14px 12px 16px !important; }
      .ptp-xgo > div { display: grid; gap: 4px; min-width: 0; } .ptp-xgo b { color: var(--text, #ecebe6); font-size: 14px; font-weight: 600; line-height: 1.2; } .ptp-xgo > div > span { color: var(--muted, #9b9a95); font-size: 12.5px; line-height: 1.3; }
      a.ptp-xgo__b { display: inline-flex; flex: none; align-items: center; gap: 8px; height: 34px; padding: 0 14px; border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent); border-radius: var(--radius, 6px); background: color-mix(in srgb, var(--accent, #c8a96a) 8%, transparent); color: var(--accent, #c8a96a) !important; font-size: 13px; font-weight: 600; text-decoration: none !important; transition: border-color .24s, background-color .24s; }
      a.ptp-xgo__b:hover { border-color: var(--accent, #c8a96a); background: color-mix(in srgb, var(--accent, #c8a96a) 16%, transparent); }
      a.ptp-xc { display: inline-flex; align-items: center; justify-content: center; gap: 5px; box-sizing: border-box; width: var(--ptp-xw, 77px); height: 22px; margin: 0 4px 0 0; vertical-align: middle; white-space: nowrap;
        border: 1px solid color-mix(in srgb, var(--accent, #c8a96a) 34%, transparent); border-radius: var(--radius-sm, 4px); background: color-mix(in srgb, var(--accent, #c8a96a) 7%, transparent);
        color: var(--accent, #c8a96a) !important; font: 600 11.5px/1 var(--font, sans-serif); letter-spacing: .04em; text-decoration: none !important; transition: border-color .24s, background-color .24s; }
      a.ptp-xc:hover { border-color: color-mix(in srgb, var(--accent, #c8a96a) 70%, transparent); background: color-mix(in srgb, var(--accent, #c8a96a) 14%, transparent); }
      a.ptp-xc > img.ptp-xico { margin: 0; vertical-align: 0; } a.ptp-xc > span { text-box: trim-both cap alphabetic; }
      a.ptp-xc--same { width: ${{ both: 62, text: 44, icon: 30 }[CONFIG.trackerLabel] || 62}px; }
      a.ptp-xc--same.is-seeding { border-color: color-mix(in srgb, var(--green, #6fbf86) 55%, transparent); background: color-mix(in srgb, var(--green, #6fbf86) 10%, transparent); color: var(--green, #6fbf86) !important; }
      a.ptp-xc--same.is-leeching { border-color: color-mix(in srgb, var(--red, #c9776f) 55%, transparent); background: color-mix(in srgb, var(--red, #c9776f) 10%, transparent); color: var(--red, #c9776f) !important; }
      .ptp-xon { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; margin-left: 6px; padding-left: 10px; border-left: 1px solid var(--border-strong, #333); vertical-align: middle; }
      .ptp-xon > a.ptp-xc, html .ptp-xon > .ptp-tag { margin: 0; }
      ${LAYOUT === 'line' ? 'tr:not(.ptp-xrow) > td > .ptp-xon { display: flex; width: fit-content; margin: 4px 0 2px var(--ptp-xl, 188px); padding-left: 0; border-left: 0; }' : ''}
      button.ptp-xmore { height: 22px; margin: 0; padding: 0 8px; border: 1px solid var(--border-strong, #333); border-radius: var(--radius-sm, 4px); background: var(--raised, #131313); color: var(--muted, #9b9a95); font: 600 11.5px/1 var(--font, sans-serif); cursor: pointer; }
      button.ptp-xmore:is(:hover, .is-open) { border-color: color-mix(in srgb, var(--accent, #c8a96a) 45%, transparent); background: var(--raised, #131313); color: var(--accent, #c8a96a); }
      .ptp-xstat { margin-left: 14px; color: var(--faint, #62615d); font: 500 12px/1.4 var(--font, sans-serif); letter-spacing: 0; text-transform: none; white-space: nowrap; }
      .ptp-xstat b { color: var(--muted, #9a9994); font-weight: 600; } .ptp-xstat b.is-bad { color: var(--red, #c9776f); }
    `));
  });

  const mainColumn = $('.main-column');
  const sidebar = $('.sidebar');
  const I = CONFIG.imdb;

  // The site's cast table is turned into a photo grid straight away; photos arrive with IMDb data
  const cast = I.castPhotos ? buildCast() : null;

  // The site's ratings move into the Ratings & Parents Guide panel
  if (I.parentsGuide) placeParentsGuide(h('div.ptp-note', {}, ttId ? 'Loading Parents Guide…' : 'No IMDb Page Is Linked To This Title, So There Is No Parents Guide.'));

  if (ttId) {
    if (typeof GM_registerMenuCommand === 'function') GM_registerMenuCommand('Refresh IMDb Data For This Movie', () => { GM_deleteValue(cacheKey()); location.reload(); });
    if (cast) loadTmdbCast().then((people) => cast.addPhotos(people, 2)).catch((e) => console.info('[PTP Noir Suite] TMDB:', e.message));
    loadImdb().then(renderImdb).catch((err) => {
      console.warn('[PTP Noir Suite]', err);
      if (!I.parentsGuide) return;
      placeParentsGuide(h('div.ptp-note', {}, String(err.message || err),
        h('button', { type: 'button', onclick: () => { GM_deleteValue(cacheKey()); location.reload(); } }, 'Retry')));
    });
  }

  // TMDB has curated headshots; IMDb photos are the fallback (from PTP Add cast photos by Chameleon)
  function getPage(url) {
    return new Promise((resolve, reject) => GM_xmlhttpRequest({
      method: 'GET', url, timeout: 15000,
      onload: (r) => (r.status >= 200 && r.status < 300 ? resolve(r) : reject(new Error('TMDB HTTP ' + r.status))),
      onerror: () => reject(new Error('Couldn’t Reach TMDB.')), ontimeout: () => reject(new Error('TMDB Took Too Long.')),
    }));
  }
  async function loadTmdbCast() {
    const key = 'tmdb1_' + ttId;
    try {
      const cached = JSON.parse(GM_getValue(key, 'null'));
      if (cached && Date.now() - cached.at < I.cacheDays * 86400000) return cached.people;
    } catch (e) {}
    const r1 = await getPage(`https://www.themoviedb.org/redirect?external_source=imdb_id&external_id=${ttId}`);
    const movieUrl = (r1.finalUrl || '').split(/[?#]/)[0];
    if (!/themoviedb\.org\/(movie|tv)\/\d+/.test(movieUrl)) throw new Error('TMDB Doesn’t Know This Title.');
    const r2 = await getPage(movieUrl.replace(/\/$/, '') + '/cast');
    const doc = new DOMParser().parseFromString(r2.responseText, 'text/html');
    const list = $('ol.people.credits', doc) || $('.credits', doc);
    const people = $$(':scope > li', list || doc.createElement('ol')).map((li) => {
      const name = ($('.info a', li) || $('p a', li) || $('a[href*="/person/"]:not(:has(img))', li))?.textContent.trim();
      const pic = $('img', li);
      const src = pic && (pic.getAttribute('src') || pic.getAttribute('data-src') || '').concat(' ', pic.getAttribute('srcset') || '');
      const file = src?.match(/\/t\/p\/[^/]+\/([^/\s?#]+\.(?:jpe?g|png|webp))/i)?.[1];
      return name ? { name, photo: file ? `https://media.themoviedb.org/t/p/w276_and_h350_face/${file}` : null, role: $('.character', li)?.textContent.trim() || '' } : null;
    }).filter(Boolean);
    GM_setValue(key, JSON.stringify({ at: Date.now(), people }));
    return people;
  }

  function cacheKey() { return 'imdb4_' + ttId; }

  function gql(query, variables) {
    return new Promise((resolve, reject) => GM_xmlhttpRequest({
      method: 'POST',
      url: 'https://api.graphql.imdb.com/',
      headers: { 'Content-Type': 'application/json', 'x-imdb-client-name': 'imdb-web-next-localized' },
      data: JSON.stringify({ query, variables }),
      timeout: 15000,
      onload: (r) => {
        try {
          const json = JSON.parse(r.responseText);
          if (json.data) resolve(json.data);
          else reject(new Error(`IMDb Didn’t Return Data (HTTP ${r.status}).`));
        } catch (e) { reject(new Error(`IMDb Sent Something Unexpected (HTTP ${r.status}).`)); }
      },
      onerror: () => reject(new Error('Couldn’t Reach IMDb.')),
      ontimeout: () => reject(new Error('IMDb Took Too Long To Answer.')),
    }));
  }

  // The facts line under the movie title only shows what PTP has
  async function fillMovieFacts(head, tt) {
    const ORDER = ['who', 'runtime', 'lang', 'imdb'];
    const have = new Set($$('.ptp-mt__f', head).map((f) => f.dataset.k));
    if (ORDER.every((k) => have.has(k))) return;
    const key = 'imdbfacts1_' + tt, days = CONFIG.imdb?.cacheDays || 14;
    let t = null;
    try { const c = JSON.parse(GM_getValue(key, 'null')); if (c && Date.now() - c.at < days * 864e5) t = c.title; } catch (e) {}
    let facts = $('.ptp-mt__facts', head);
    if (!facts) { facts = h('span.ptp-mt__facts'); head.append(facts); }
    const fresh = !t;
    if (fresh && !facts.children.length) {
      facts.classList.add('ptp-mt__facts--wait');
      facts.append(...[132, 44, 54, 58].map((w) => h('span.ptp-mt__sk', { style: `width:${w}px` })));
    }
    const settle = () => { facts.classList.remove('ptp-mt__facts--wait'); $$('.ptp-mt__sk', facts).forEach((n) => n.remove()); if (!facts.children.length) facts.remove(); };
    if (fresh) {
      try {
        ({ title: t } = await gql(`query PTPNoirFacts($id: ID!) { title(id: $id) {
          directors: credits(first: 6, filter: { categories: ["director"] }) { edges { node { name { id nameText { text } } } } }
          runtime { seconds } spokenLanguages { spokenLanguages { text } } ratingsSummary { aggregateRating voteCount } } }`, { id: tt }));
      } catch (e) { settle(); throw e; }
      if (t) GM_setValue(key, JSON.stringify({ at: Date.now(), title: t }));
    }
    settle();
    if (!t) return;
    if (!facts.isConnected) head.append(facts);
    let n = 0;
    const add = (k, label, ...value) => {
      const el = h('span.ptp-mt__f', { dataset: { k, src: 'imdb' } }, label ? h('span.ptp-mt__k', {}, label) : null, ...value);
      if (fresh) { el.classList.add('ptp-mt__f--in'); el.style.setProperty('--i', n++); }
      facts.insertBefore(el, $$('.ptp-mt__f', facts).find((f) => ORDER.indexOf(f.dataset.k) > ORDER.indexOf(k)) || null);   // Keep the order
    };
    const people = (t.directors?.edges || []).map((e) => e.node?.name).filter((p) => p?.nameText?.text);
    if (!have.has('who') && people.length) {
      const who = h('span.ptp-mt__who');
      people.forEach((p, i) => {
        if (i) who.append(i === people.length - 1 ? ' & ' : ', ');
        who.append(h('a', { href: `https://www.imdb.com/name/${p.id}/`, target: '_blank', rel: 'noopener', title: 'Open On IMDb' }, p.nameText.text));
      });
      add('who', people.length > 1 ? 'Directors' : 'Director', who);
    }
    const sec = t.runtime?.seconds;
    if (!have.has('runtime') && sec > 0) { const m = Math.round(sec / 60); add('runtime', '', m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`); }
    const langs = (t.spokenLanguages?.spokenLanguages || []).map((l) => l.text).filter(Boolean);
    if (!have.has('lang') && langs.length) add('lang', '', noirLangs(langs));
    const score = t.ratingsSummary?.aggregateRating;
    if (!have.has('imdb') && score) {
      add('imdb', 'IMDb', h('a.ptp-mt__imdbl', { href: `https://www.imdb.com/title/${tt}/`, target: '_blank', rel: 'noopener', title: 'Open On IMDb' },
        h('span.ptp-mt__imdb', {}, score.toFixed(1))));
    }
    if (!facts.children.length) facts.remove();
  }

  // Any other list row ending in "- +" vote links (Similar Artists on artist pages, and whatever PTP adds later) gets the same control


  // The first three languages, and "+2" for the rest: clicking it adds them to the line
  function noirLangs(langs) {
    const el = h('span.ptp-mt__langs', {}, langs.slice(0, 3).join(', '));
    if (langs.length > 3) {
      const rest = langs.slice(3);
      const more = h('button.ptp-mt__more', { type: 'button', title: rest.join(', '), 'aria-label': `Show ${rest.length} More Languages` }, `+${rest.length}`);
      more.addEventListener('click', () => more.replaceWith(h('span.ptp-mt__rest', {}, ', ' + rest.join(', '))));
      el.append(' ', more);
    }
    return el;
  }


  async function loadImdb() {
    try {
      const cached = JSON.parse(GM_getValue(cacheKey(), 'null'));
      if (cached && Date.now() - cached.at < I.cacheDays * 86400000) return cached.title;
    } catch (e) {}

    const { title } = await gql(`query PTPNoir($id: ID!) {
      title(id: $id) {
        certificate { rating }
        certificates(first: 80) { edges { node { rating country { id } } } }
        parentsGuide {
          categories { category { id text } severity { text votedFor } totalSeverityVotes }
          guideItems(first: 200) { edges { node { category { id } text { plaidHtml } isSpoiler } } }
        }
        technicalSpecifications {
          soundMixes { items { text } } aspectRatios { items { aspectRatio } } colorations { items { text } }
          cameras { items { camera } } laboratories { items { laboratory } } negativeFormats { items { negativeFormat } }
          processes { items { process } } printedFormats { items { printedFormat } } filmLengths { items { filmLength } }
        }
        credits(first: 250, filter: { categories: ["actor", "actress"] }) {
          edges { node { name { id nameText { text } primaryImage { url width height } } ... on Cast { characters { name } } } }
        }
        soundtrack(first: 40) { edges { node { text comments { markdown } } } }
        alternateVersions(first: 50) { edges { node { text { plainText } } } }
        keywords(first: 60) { edges { node { keyword { text { text } } interestScore { usersInterested } } } }
        moreLikeThisTitles(first: 12) { edges { node { id titleText { text } releaseYear { year } primaryImage { url } ratingsSummary { aggregateRating } } } }
        productionBudget { budget { amount currency } }
        worldwideGross: rankedLifetimeGross(boxOfficeArea: WORLDWIDE) { total { amount currency } rank }
        domesticGross: rankedLifetimeGross(boxOfficeArea: DOMESTIC) { total { amount currency } rank }
        openingWeekendGross(boxOfficeArea: DOMESTIC) { gross { total { amount currency } } theaterCount weekendEndDate }
        prestigiousAwardSummary { wins nominations award { text } }
        awardWins: awardNominations(first: 100, filter: { wins: WINS_ONLY }) { total edges { node { award { text year event { text } } category { text } } } }
        awardAll: awardNominations(first: 1) { total }
      }
    }`, { id: ttId });
    if (!title) throw new Error('IMDb Has No Data For This Title.');

    // Soundtrack credits refer to people by id ("Performed by [link=nm0000123]"); look up their names
    const ids = [...new Set((title.soundtrack?.edges || []).flatMap((e) => (e.node.comments || []).flatMap((c) => c.markdown.match(/nm\d+/g) || [])))];
    title.names = {};
    if (ids.length) {
      try {
        const { names } = await gql('query PTPNoirNames($ids: [ID!]!) { names(ids: $ids) { id nameText { text } } }', { ids: ids.slice(0, 100) });
        for (const n of names || []) if (n) title.names[n.id] = n.nameText?.text;
      } catch (e) { /* Names are a nice-to-have */ }
    }
    GM_setValue(cacheKey(), JSON.stringify({ at: Date.now(), title }));
    return title;
  }

  function renderImdb(title) {
    if (I.parentsGuide) renderParentsGuide(title);
    if (cast) cast.addPhotos((title.credits?.edges || []).map((e) => e.node).filter((n) => n?.name).map((n) => ({
      name: n.name.nameText?.text, photo: imdbHeadshot(n.name.primaryImage), link: `https://www.imdb.com/name/${n.name.id}/`,
      role: (n.characters || []).map((c) => c.name).join(' / '),
    })), 1);

    // Right rail, under Movie Info
    let railAnchor = $('#imdb-cert-info') || $('#movieinfo');
    const toRail = (box) => { if (!box || !sidebar) return; if (railAnchor) railAnchor.after(box); else sidebar.append(box); railAnchor = box; };
    if (I.techSpecs) toRail(techSpecsPanel(title.technicalSpecifications));
    if (I.boxOffice) toRail(boxOfficePanel(title));
    if (I.awards) toRail(awardsPanel(title));
    if (I.keywords) toRail(keywordsPanel(title.keywords?.edges || []));

    // Main column, after the cast
    let mainAnchor = cast?.box || $('#synopsis-and-trailer');
    const toMain = (box) => { if (!box || !mainColumn) return; if (mainAnchor) mainAnchor.after(box); else mainColumn.append(box); mainAnchor = box; };
    if (I.alternateVersions) toMain(alternateVersionsPanel(title.alternateVersions?.edges || []));
    if (I.soundtrack) toMain(soundtrackPanel(title.soundtrack?.edges || [], title.names || {}));
    if (I.moreLikeThis) toMain(moreLikeThisPanel(title.moreLikeThisTitles?.edges || []));
  }

  /* ---- Ratings & Parents Guide --------------------------------------------- */
  function placeParentsGuide(content) {
    let box = $('#ptp-parents-guide');
    if (box && !box.dataset.ptpNoir) return null; // Another script owns it
    if (!box) {
      const ratings = $('#movie-ratings-table');
      const p = panel('ptp-parents-guide', ratings ? 'Ratings & Parents Guide' : 'Parents Guide');
      box = p.box;
      box.dataset.ptpNoir = '1';
      if (ratings) {
        const oldPanel = ratings.closest('.panel');
        p.body.append(h('div.ptp-rg-ratings', {}, ratings));
        oldPanel?.remove();
      }
      p.body.append(h('div.ptp-pg-content'));
      const synopsis = $('#synopsis-and-trailer');
      if (synopsis) synopsis.before(box); else mainColumn?.append(box);
    }
    $('.panel__body > .pg-items', box)?.remove();
    $('.ptp-pg-content', box).replaceChildren(content);
    return box;
  }

  function renderParentsGuide(title) {
    const pg = title.parentsGuide;
    const SEV = { None: ['#8fb59a', 0], Mild: ['#c8b56a', 1], Moderate: ['#d0915c', 2], Severe: ['#c9776f', 3] };
    const ORDER = ['NUDITY', 'VIOLENCE', 'PROFANITY', 'ALCOHOL', 'FRIGHTENING'];
    const SHORT = { NUDITY: 'Nudity', VIOLENCE: 'Violence', PROFANITY: 'Profanity', ALCOHOL: 'Substances', FRIGHTENING: 'Frightening' };
    const cats = (pg?.categories || []).filter((c) => c?.category?.id)
      .sort((a, b) => ORDER.indexOf(a.category.id) - ORDER.indexOf(b.category.id));
    if (!cats.length) { placeParentsGuide(h('div.ptp-note', {}, 'No Parents Guide On IMDb For This Title Yet.')); return; }

    const items = {};
    for (const e of pg.guideItems?.edges || []) {
      const n = e?.node;
      if (n?.category?.id && n.text?.plaidHtml) (items[n.category.id] = items[n.category.id] || []).push({ html: n.text.plaidHtml, spoiler: !!n.isSpoiler });
    }

    const drawer = h('ul.pg-items', { hidden: true });
    let openCard = null;
    let worst = null;
    const cards = cats.map((c) => {
      const level = c.severity?.text || null;
      const [color, rank] = SEV[level] || [C.faint, -1];
      if (level && (!worst || rank > SEV[worst][1])) worst = level;
      const total = c.totalSeverityVotes || 0;
      const pct = total ? Math.round(((c.severity?.votedFor || 0) / total) * 100) : 0;
      const notes = (items[c.category.id] || []).sort((a, b) => a.spoiler - b.spoiler);

      const card = h('div.pg-cat', {
        title: `${c.category.text} — ${total ? `${level}: ${pct}% Of ${plural(total, 'Vote')}` : 'No Votes Yet'}`
          + (notes.length ? `\nClick For ${plural(notes.length, 'Note')}` : ''),
      },
      h('div.pg-cat-head', {}, h('span.pg-cat-label', {}, SHORT[c.category.id] || c.category.text), notes.length ? h('span.pg-count', {}, notes.length) : null),
      h('div.pg-cat-foot', {}, h('span.pg-sev', {}, level || 'N/A'), h('div.pg-bar', {}, h('i', { style: `width:${pct}%` }))));
      card.style.setProperty('--sev', color);

      if (notes.length) {
        card.classList.add('has-notes');
        card.addEventListener('click', () => {
          if (openCard === card) { drawer.hidden = true; card.classList.remove('is-open'); openCard = null; return; }
          openCard?.classList.remove('is-open');
          openCard = card;
          card.classList.add('is-open');
          drawer.replaceChildren(...notes.map((n) => {
            const li = h('li');
            setSafeHTML(li, n.html);
            if (n.spoiler) { li.classList.add('is-spoiler'); li.title = 'Spoiler: Click To Reveal'; li.addEventListener('click', () => li.classList.toggle('is-revealed')); }
            return li;
          }));
          drawer.style.setProperty('--sev', color);
          drawer.hidden = false;
        });
      }
      return card;
    });

    const box = placeParentsGuide(h('div', { style: 'display:contents' }, cards));
    if (!box) return;
    $('.panel__body', box).append(drawer);
    const right = $('.ptp-panel-right', box);
    const cert = preferredCert(title);
    right.replaceChildren(
      cert ? chip(cert, { title: 'Age Rating' }) : '',
      worst ? chip('Overall: ' + worst, { style: `border-color:${SEV[worst][0]};color:${SEV[worst][0]}` }) : '',
      chip('Full Guide', { href: `https://www.imdb.com/title/${ttId}/parentalguide/` }));
  }

  function preferredCert(title) {
    const byCountry = {};
    for (const e of title.certificates?.edges || []) {
      const c = e?.node?.country?.id;
      if (c && e.node.rating && !byCountry[c]) byCountry[c] = e.node.rating;
    }
    const c = I.certCountries.find((x) => byCountry[x]);
    return c ? `${c} ${byCountry[c]}` : title.certificate?.rating || null;
  }

  // Selecting with the mouse inside a card grid: the drag stays in the one text it started on (or right beside), works on links too, and does not open the link when you let go
  function selectOneText(box, sel) {
    const gap = (r, x, y) => Math.max(r.left - x, x - r.right, r.top - y, y - r.bottom, 0);
    const caret = (el, x, y) => {
      const r = el.getBoundingClientRect(), cx = Math.min(Math.max(x, r.left + 1), r.right - 1), cy = Math.min(Math.max(y, r.top + 2), r.bottom - 2);
      const c = document.caretPositionFromPoint?.(cx, cy), o = c ? null : document.caretRangeFromPoint?.(cx, cy);
      const node = c ? c.offsetNode : o?.startContainer, off = c ? c.offset : o?.startOffset;
      return node?.nodeType === 3 && el.contains(node) ? [node, off] : [el, x <= r.left ? 0 : el.childNodes.length];
    };
    let dragged = false;
    box.addEventListener('mousedown', (e) => {
      dragged = false;
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.target.closest('.ptp-person__photo, button')) return;
      const el = e.target.closest(sel) || $$(sel, box).filter((x) => x.offsetParent && x.textContent).map((x) => [gap(x.getBoundingClientRect(), e.clientX, e.clientY), x]).filter(([d]) => d <= 10).sort((a, b) => a[0] - b[0])[0]?.[1];
      if (!el) return;
      e.preventDefault();   // No link drag and no selection running into the next card
      const s = getSelection();
      if (e.detail > 1) { s.selectAllChildren(el); dragged = true; return; }   // Double click: the whole name
      s.removeAllRanges();
      const from = caret(el, e.clientX, e.clientY), x0 = e.clientX, y0 = e.clientY;
      const move = (m) => {
        if (!(m.buttons & 1)) { stop(); return; }
        if (!dragged && Math.hypot(m.clientX - x0, m.clientY - y0) < 4) return;
        dragged = true; m.preventDefault();
        s.setBaseAndExtent(...from, ...caret(el, m.clientX, m.clientY));
      };
      const stop = () => { removeEventListener('mousemove', move, true); removeEventListener('mouseup', stop, true); };
      addEventListener('mousemove', move, true); addEventListener('mouseup', stop, true);
    });
    box.addEventListener('click', (e) => { if (dragged) { dragged = false; e.preventDefault(); e.stopPropagation(); } }, true);
  }

  /* ---- Cast photos  (from PTP Add cast photos by Chameleon) ----------------- */
  function buildCast() {
    const siteTable = $('td.movie-page__actor-column')?.closest('table');
    $$('.castRow').map((r) => r.closest('.panel')).forEach((p) => p?.remove()); // The old cast photos script

    const people = siteTable
      ? $$('tr', siteTable).map((tr) => {
          const td = $('td.movie-page__actor-column', tr);
          return td ? { name: td.textContent.trim(), link: $('a', td)?.href || null, role: td.nextElementSibling?.textContent.trim() || '' } : null;
        }).filter(Boolean)
      : [];

    const p = panel('ptp-cast', 'Cast');
    if (ttId) p.right.append(chip('Full Cast On IMDb', { href: `https://www.imdb.com/title/${ttId}/fullcredits` }));
    const more = h('button.ptp-cast-more', { type: 'button' });
    more.addEventListener('click', () => { p.box.classList.toggle('is-expanded'); label(); });
    p.box.append(more);

    const cards = [];
    const byKey = new Map();
    const addCard = (person) => {
      const photo = img(null, person.name, 300);
      const card = h('div.ptp-person', {},
        h(person.link ? 'a.ptp-person__photo' : 'span.ptp-person__photo', { href: person.link }, photo),
        h(person.link ? 'a.ptp-person__name' : 'span.ptp-person__name', { href: person.link }, person.name),
        h('span.ptp-person__role', {}, person.role));
      // A role longer than its two lines is the only text that still needs a tooltip
      const role = card.lastElementChild;
      role.addEventListener('pointerenter', () => { if (role.scrollHeight > role.clientHeight + 1) role.dataset.ptpTip = person.role; else delete role.dataset.ptpTip; });
      card.photo = photo;
      card.sources = {};   // rank → URL; 2 = TMDB, 1 = IMDb
      card.showBest = () => {
        const rank = Math.max(0, ...Object.keys(card.sources).map(Number));
        if (!rank || card.shown === rank) return;
        card.shown = rank;
        photo.classList.remove('is-placeholder');
        photo.src = card.sources[rank];
      };
      // If a photo fails, fall back to the next source (img() already showed the placeholder)
      photo.addEventListener('error', () => { delete card.sources[card.shown]; card.shown = 0; card.showBest(); });
      p.body.append(card);
      cards.push(card);
      nameKeys(person.name).forEach((k) => byKey.has(k) || byKey.set(k, card));
      return card;
    };
    people.forEach(addCard);
    selectOneText(p.body, '.ptp-person__name, .ptp-person__role');

    // Main cast: the first row(s), in billing order
    let mainCount = 0;
    const label = () => {
      const extra = cards.length - mainCount;
      more.textContent = p.box.classList.contains('is-expanded') ? 'Hide Supporting Cast' : `Supporting Cast (${extra})`;
    };
    const fold = () => {
      const cols = getComputedStyle(p.body).gridTemplateColumns.split(' ').length || 1;
      mainCount = cols * I.castMainRows;
      cards.forEach((c, i) => c.classList.toggle('is-extra', i >= mainCount));
      more.classList.toggle('ptp-hidden', cards.length <= mainCount);
      label();
    };

    if (siteTable) { siteTable.before(p.box); siteTable.classList.add('ptp-hidden'); }
    else ($('#synopsis-and-trailer') || mainColumn?.lastElementChild)?.after(p.box);
    if (!people.length && !ttId) { p.box.remove(); return null; }
    if (!people.length) p.box.classList.add('ptp-hidden'); // Waits for IMDb's cast
    requestAnimationFrame(fold);
    onResize(fold);

    return {
      box: p.box,
      // list: [{ name, photo, link, role }]. The best-ranked photo wins: TMDB (2) over IMDb (1)
      addPhotos(list, rank) {
        for (const person of list) {
          let card = nameKeys(person.name).map((k) => byKey.get(k)).find(Boolean);
          if (!card && !people.length && rank === 1) card = addCard(person); // The site lists no cast: use IMDb's
          if (!card || !person.photo || card.sources[rank]) continue;
          card.sources[rank] = person.photo;
          card.showBest();
        }
        if (!cards.length) { p.box.remove(); return; }
        p.box.classList.remove('ptp-hidden');
        fold();
      },
    };
  }

  /* ---- Right rail panels ------------------------------------------------------ */
  function techSpecsPanel(ts) {
    if (!ts || $('#imdb-tech-info')) return null;
    const rows = [
      ['Sound Mix', ts.soundMixes, 'text'], ['Aspect Ratio', ts.aspectRatios, 'aspectRatio'], ['Color', ts.colorations, 'text'],
      ['Camera', ts.cameras, 'camera'], ['Laboratory', ts.laboratories, 'laboratory'], ['Negative Format', ts.negativeFormats, 'negativeFormat'],
      ['Cinematographic Process', ts.processes, 'process'], ['Printed Film Format', ts.printedFormats, 'printedFormat'], ['Film Length', ts.filmLengths, 'filmLength'],
    ].map(([label, group, field]) => [label, (group?.items || []).map((i) => i[field]).filter(Boolean)]).filter(([, v]) => v.length);
    if (!rows.length) return null;
    const p = panel('imdb-tech-info', 'Technical Specs', { collapsible: true });
    p.body.classList.add('ptp-kv');
    rows.forEach(([label, vals]) => p.body.append(h('div', {}, h('strong', {}, label + ': '), vals.join(', '))));
    return p.box;
  }

  const money = (m) => m?.amount ? new Intl.NumberFormat('en-US', { style: 'currency', currency: m.currency || 'USD', maximumFractionDigits: 0 }).format(m.amount) : null;

  function boxOfficePanel(t) {
    const rows = [
      ['Budget', money(t.productionBudget?.budget)],
      ['Opening Weekend (US)', money(t.openingWeekendGross?.gross?.total),
        t.openingWeekendGross?.theaterCount ? plural(t.openingWeekendGross.theaterCount, 'Theater') : null],
      ['Domestic Gross', money(t.domesticGross?.total), t.domesticGross?.rank ? '#' + t.domesticGross.rank.toLocaleString() : null],
      ['Worldwide Gross', money(t.worldwideGross?.total), t.worldwideGross?.rank ? '#' + t.worldwideGross.rank.toLocaleString() : null],
    ].filter((r) => r[1]);
    if (!rows.length) return null;
    const p = panel('ptp-box-office', 'Box Office', { collapsible: true });
    p.body.classList.add('ptp-kv');
    rows.forEach(([label, value, extra]) => p.body.append(h('div', {}, h('strong', {}, label + ': '), value, extra ? h('span.ptp-rank', {}, extra) : null)));
    return p.box;
  }

  function awardsPanel(t) {
    const all = t.awardAll?.total || 0;
    const wins = t.awardWins?.total || 0;
    const top = t.prestigiousAwardSummary;
    if (!all && !top) return null;
    const p = panel('ptp-awards', 'Awards', { collapsible: true });
    p.right.append(chip('IMDb', { href: `https://www.imdb.com/title/${ttId}/awards/` }));
    const stat = (n, label, cls) => h('div', { className: cls || '' }, h('b', {}, n.toLocaleString()), h('span', {}, label));
    p.body.append(h('div.ptp-award-sum', {},
      top ? stat(top.wins, `${top.award?.text || 'Oscar'} ${top.wins === 1 ? 'Win' : 'Wins'}`, 'is-oscar') : null,
      top ? stat(top.nominations, `${top.award?.text || 'Oscar'} ${top.nominations === 1 ? 'Nom.' : 'Noms.'}`, 'is-oscar') : null,
      stat(wins, wins === 1 ? 'Win' : 'Wins'),
      stat(Math.max(all - wins, 0), 'Nominations')));

    const list = (t.awardWins?.edges || []).map((e) => e.node)
      .sort((a, b) => (b.award?.year || 0) - (a.award?.year || 0));
    if (list.length) {
      const SHOWN = 6;
      p.body.append(h('ul', {}, list.map((n, i) => h('li', { className: i >= SHOWN ? 'is-extra' : '' },
        h('b', {}, n.award?.event?.text || n.award?.text || 'Award'), ` ${n.award?.year || ''} · `, n.category?.text || n.award?.text || ''))));
      if (list.length > SHOWN) {
        const more = chip(`All ${list.length} Wins`, { className: 'ptp-chip ptp-chip--link' });
        more.addEventListener('click', () => { const x = p.box.classList.toggle('is-expanded'); more.textContent = x ? 'Fewer' : `All ${list.length} Wins`; });
        p.right.prepend(more);
      }
    }
    return p.box;
  }

  function keywordsPanel(edges) {
    const words = edges.map((e) => e.node).filter((n) => n?.keyword?.text?.text)
      .sort((a, b) => (b.interestScore?.usersInterested || 0) - (a.interestScore?.usersInterested || 0));
    if (!words.length) return null;
    const SHOWN = 16;
    const p = panel('ptp-keywords', 'Keywords', { collapsible: true, open: false });
    words.forEach((n, i) => {
      const text = n.keyword.text.text;
      p.body.append(h('a', { href: `https://www.imdb.com/search/keyword/?keywords=${encodeURIComponent(text.toLowerCase().replace(/\s+/g, '-'))}`,
        target: '_blank', rel: 'noopener', className: i >= SHOWN ? 'is-extra' : '' }, text));
    });
    if (words.length > SHOWN) {
      const more = chip(`All ${words.length}`, { className: 'ptp-chip ptp-chip--link' });
      more.addEventListener('click', () => { const x = p.box.classList.toggle('is-expanded'); more.textContent = x ? 'Fewer' : `All ${words.length}`; });
      p.right.append(more);
    }
    return p.box;
  }

  /* ---- Main column panels ----------------------------------------------------- */
  function alternateVersionsPanel(edges) {
    const list = edges.map((e) => e.node?.text?.plainText?.trim()).filter(Boolean);
    if (!list.length) return null;
    const p = panel('ptp-alt-versions', `Alternate Versions (${list.length})`, { collapsible: true, open: false });
    p.body.append(h('ul', {}, list.map((t) => h('li', {}, t))));
    return p.box;
  }

  function soundtrackPanel(edges, names) {
    const songs = edges.map((e) => e.node).filter((n) => n?.text);
    if (!songs.length) return null;
    const movie = pageMovie().title;
    const p = panel('ptp-soundtrack', `Soundtrack (${songs.length})`, { collapsible: true, open: false });
    p.right.append(chip('YouTube', { href: `https://www.youtube.com/results?search_query=${encodeURIComponent(movie + ' soundtrack')}` }),
      chip('IMDb', { href: `https://www.imdb.com/title/${ttId}/soundtrack/` }));

    // "Performed by [link=nm0000123]" → linked name
    const credit = (markdown) => {
      const out = [];
      let last = 0;
      for (const m of markdown.matchAll(/\[link=(nm\d+|tt\d+|ch\d+)\]/g)) {
        out.push(markdown.slice(last, m.index).replace(/[*_]/g, ''));
        const name = names[m[1]];
        out.push(m[1].startsWith('nm') && name ? h('a', { href: `https://www.imdb.com/name/${m[1]}/`, target: '_blank', rel: 'noopener' }, name) : '');
        last = m.index + m[0].length;
      }
      out.push(markdown.slice(last).replace(/[*_]/g, ''));
      return out;
    };
    songs.forEach((s) => {
      const q = encodeURIComponent(`${s.text} ${movie}`);
      p.body.append(h('div.ptp-song', {},
        h('div.ptp-song__title', {}, h('a', { href: `https://www.youtube.com/results?search_query=${q}`, target: '_blank', rel: 'noopener', title: 'Search On YouTube' }, s.text)),
        (s.comments || []).map((c) => h('div.ptp-song__credits', {}, credit(c.markdown)))));
    });
    return p.box;
  }

  function moreLikeThisPanel(edges) {
    const movies = edges.map((e) => e.node).filter((n) => n?.titleText?.text);
    if (!movies.length) return null;
    const p = panel('ptp-more-like-this', 'More Like This', { collapsible: true });
    movies.forEach((m) => {
      const rating = m.ratingsSummary?.aggregateRating;
      p.body.append(h('a', { href: `torrents.php?imdb=${m.id}`, title: `Find ${m.titleText.text} On PTP` },
        h('div.ptp-poster', {}, img(m.primaryImage?.url, m.titleText.text, 220, POSTER_PLACEHOLDER)),
        h('span.ptp-mlt__title', {}, m.titleText.text),
        h('span.ptp-mlt__meta', {}, [m.releaseYear?.year, rating ? `★ ${rating.toFixed(1)}` : null].filter(Boolean).join(' · '))));
    });
    return p.box;
  }
  }

  const CONFIG_ARRIVE = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const boot = () => {
    try { main(); } catch (e) { console.warn('[PTP Noir Suite]', e); }
    const measures = afterBuild.splice(0);
    const measure = () => { for (const f of measures) { try { f(); } catch (e) { console.warn('[PTP Noir Suite]', f.name, e); } } };
    measure();
    const root = document.documentElement;
    // The font decides how wide the header's parts are
    const fontIn = Promise.resolve().then(() => (BOOT.font ? BOOT.font() : document.fonts?.ready)).catch(() => {});
    Promise.race([fontIn, new Promise((r) => setTimeout(r, 350))]).then(() => { measure(); requestAnimationFrame(() => {
      // The finished page rises into place
      if (CONFIG_ARRIVE && document.getElementsByTagName('*').length < 12000) { root.classList.add('ptp-arrive'); setTimeout(() => root.classList.remove('ptp-arrive'), 700); }
      root.classList.remove('ptp-boot');
      root.classList.add('ptp-ready');
      // Animations come back once the finished page has been drawn
      requestAnimationFrame(() => setTimeout(() => root.classList.remove('ptp-still'), 60));
      try { performance.mark('ptp-noir-shown'); } catch (e) { /* timing marks are only for measuring */ }
    }); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
