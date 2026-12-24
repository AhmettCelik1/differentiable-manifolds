// site.js  --  draws the formulas (KaTeX), opens the menu on small screens, searches the notes
// and switches between the light and the dark theme.
(function () {
  'use strict';

  // the notation commands of the lecture notes (preamble.tex)
  var macros = {
    '\\R': '\\mathbb{R}', '\\E': '\\mathbb{E}', '\\n': '\\nabla', '\\Lie': '\\mathcal{L}',
    '\\vf': '\\chi(M)', '\\Cinf': 'C^{\\infty}', '\\boy': '\\dim',
    '\\pd': '\\frac{\\partial #1}{\\partial #2}', '\\pdd': '\\frac{\\partial}{\\partial #1}',
    '\\at': '\\left.#1\\right|_{#2}', '\\ip': '\\langle #1,#2\\rangle',
    '\\rank': '\\operatorname{rank}', '\\Span': '\\operatorname{Span}', '\\codim': '\\operatorname{codim}',
    '\\cek': '\\operatorname{Ker}', '\\Log': '\\operatorname{Log}', '\\Exp': '\\operatorname{Exp}',
    '\\Ad': '\\operatorname{Ad}', '\\SO': '\\operatorname{SO}'
  };

  function drawMath() {
    if (!window.katex) return;
    var list = document.querySelectorAll('.math');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      katex.render(el.textContent, el, {
        displayMode: el.classList.contains('display'), macros: macros, throwOnError: false
      });
    }
  }

  function menu() {
    var button = document.getElementById('menu-button');
    if (!button) return;
    button.addEventListener('click', function (event) {
      var open = document.body.classList.toggle('nav-open');
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      event.stopPropagation();
    });
    document.addEventListener('click', function (event) {
      if (document.body.classList.contains('nav-open') && !event.target.closest('#sidebar')) {
        document.body.classList.remove('nav-open');
        button.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // lower case without accents, so that "turev" also finds "türev"
  function fold(text) {
    return text.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  function search() {
    var input = document.getElementById('search');
    var box = document.getElementById('search-results');
    if (!input || !window.SEARCH_INDEX) return;
    var root = input.getAttribute('data-root');
    // one entry for every box or heading; p is the title of its page
    var pages = window.SEARCH_INDEX.map(function (p) {
      return { page: p, text: fold(p.x), title: fold(p.t), where: fold(p.p || '') };
    });
    input.addEventListener('input', function () {
      var words = fold(input.value).split(/\s+/).filter(function (w) { return w.length > 1; });
      if (!words.length) { box.classList.remove('open'); box.innerHTML = ''; return; }
      var hits = [];
      pages.forEach(function (p) {
        var score = 0;
        for (var i = 0; i < words.length; i++) {
          var inTitle = p.title.indexOf(words[i]) >= 0, inPage = p.where.indexOf(words[i]) >= 0,
              inText = p.text.indexOf(words[i]) >= 0;
          if (!inTitle && !inPage && !inText) return;
          score += inTitle ? 10 : inPage ? 3 : 1;
        }
        var at = Math.max(0, p.text.indexOf(words[0]));
        var snippet = p.page.x.substring(Math.max(0, at - 40), at + 90);
        snippet = snippet.replace(/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/g, '');   // no half characters at the ends
        hits.push({ p: p.page, score: score, snippet: snippet });
      });
      hits.sort(function (a, b) { return b.score - a.score; });
      var perPage = {};                                   // at most three hits from one page
      hits = hits.filter(function (h) {
        var key = h.p.u.split('#')[0];
        perPage[key] = (perPage[key] || 0) + 1;
        return perPage[key] <= 3;
      });
      box.innerHTML = hits.length ? hits.slice(0, 12).map(function (h) {
        return '<a href="' + root + h.p.u + '"><b>' + escapeHtml(h.p.t) + '</b>' +
          (h.p.p ? '<em>' + escapeHtml(h.p.p) + '</em>' : '') + '<small>…' + escapeHtml(h.snippet) + '…</small></a>';
      }).join('') : '<p>' + input.getAttribute('data-empty') + '</p>';
      box.classList.add('open');
    });
  }

  // the "On this page" list at the right: the part being read is marked; cheap, on scroll only
  function onPage() {
    var rail = document.querySelector('.toc-rail');
    if (!rail) return;
    var links = Array.prototype.slice.call(rail.querySelectorAll('a'));
    var targets = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var current = null, waiting = false;
    function mark() {
      waiting = false;
      if (getComputedStyle(rail).display === 'none') return;
      var k = 0;
      for (var i = 0; i < targets.length; i++) if (targets[i] && targets[i].getBoundingClientRect().top < 120) k = i;
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) k = targets.length - 1;   // the end of the page
      if (links[k] === current) return;
      if (current) current.classList.remove('here');
      current = links[k]; current.classList.add('here');
      var top = current.offsetTop, h = rail.clientHeight;                 // keep the mark in view inside the list
      if (top < rail.scrollTop + 40 || top > rail.scrollTop + h - 40) rail.scrollTop = top - h / 3;
    }
    window.addEventListener('scroll', function () { if (!waiting) { waiting = true; requestAnimationFrame(mark); } }, { passive: true });
    window.addEventListener('resize', mark);
    mark();
  }

  // light / dark theme; the choice is kept in the browser (same key as the first version of the site)
  var ICONS = {
    moon: 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
    sun: 'M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0'
  };
  function theme() {
    var button = document.getElementById('theme');
    if (!button) return;
    var tr = document.documentElement.lang === 'tr';
    function show() {
      var dark = document.documentElement.dataset.theme === 'dark';
      button.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" '
        + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICONS[dark ? 'sun' : 'moon'] + '"/></svg>';
      button.title = dark ? (tr ? 'Açık temaya geç' : 'Use light mode') : (tr ? 'Koyu temaya geç' : 'Use dark mode');
      button.setAttribute('aria-label', button.title);
    }
    show();
    button.addEventListener('click', function () {
      var dark = document.documentElement.dataset.theme !== 'dark';
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      try { localStorage.setItem('dm-theme', dark ? 'dark' : 'light'); } catch (e) { /* private browsing */ }
      show();
      document.dispatchEvent(new Event('themechange'));      // the seven-layer figure reads its colours again
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    drawMath();
    menu();
    search();
    theme();
    onPage();
  });
})();
