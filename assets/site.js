// site.js  --  draws the formulas (KaTeX), opens the menu on small screens and searches the notes.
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
    var pages = window.SEARCH_INDEX.map(function (p) { return { page: p, text: fold(p.x), title: fold(p.t) }; });
    input.addEventListener('input', function () {
      var words = fold(input.value).split(/\s+/).filter(function (w) { return w.length > 1; });
      if (!words.length) { box.classList.remove('open'); box.innerHTML = ''; return; }
      var hits = [];
      pages.forEach(function (p) {
        var score = 0;
        for (var i = 0; i < words.length; i++) {
          var inTitle = p.title.indexOf(words[i]) >= 0, inText = p.text.indexOf(words[i]) >= 0;
          if (!inTitle && !inText) return;
          score += inTitle ? 10 : 1;
        }
        var at = p.text.indexOf(words[0]);
        var snippet = p.page.x.substring(Math.max(0, at - 40), at + 90);
        hits.push({ p: p.page, score: score, snippet: snippet });
      });
      hits.sort(function (a, b) { return b.score - a.score; });
      box.innerHTML = hits.length ? hits.slice(0, 12).map(function (h) {
        return '<a href="' + root + h.p.u + '"><b>' + escapeHtml(h.p.t) + '</b><small>…' +
          escapeHtml(h.snippet) + '…</small></a>';
      }).join('') : '<p>' + input.getAttribute('data-empty') + '</p>';
      box.classList.add('open');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    drawMath();
    menu();
    search();
  });
})();
