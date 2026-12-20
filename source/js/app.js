/* ============================================================
   app.js
   Contents list, page switching, text helpers, exercises.
   Every chapter file calls chapter({...}) once.
   Turkish chapters call chapterTr({...}) and replace the English one.
   ============================================================ */
const CHAPTERS = [];
const chapter = c => CHAPTERS.push(c);
const chapterTr = c => { if (LANG === 'tr') CHAPTERS[CHAPTERS.findIndex(x => x.id === c.id)] = c; };

/* ---------- helpers used inside the chapter texts ---------- */
const H = String.raw;                                  // keeps the backslashes of LaTeX
const fig = id => `<div class="demo" data-demo="${id}"></div>`;
// a numbered box such as "Definition 3.1 (chart)"; the number is written by openChapter
const numbered = (cls, kind, name, body) => `<div class="box ${cls}"><span class="tag"><b>${UI[kind]} <span class="no"></span></b> — <i>${name}</i></span>${body}</div>`;
const defn = (name, body) => numbered('def', 'def', name, body);
const thm = (name, body) => numbered('thm', 'thm', name, body);
const lemma = (name, body) => numbered('thm', 'lemma', name, body);
const ex = (name, body) => numbered('ex', 'ex', name, body);
const warn = body => `<div class="box warn"><span class="tag">${UI.warn}</span>${body}</div>`;
const note = body => `<div class="box note"><span class="tag">${UI.note}</span>${body}</div>`;
const proof = (body, name = UI.proof) => `<details class="box proof"><summary>${name}</summary>${body}</details>`;

/* ---------- links to the illustrated lecture notes ---------- */
const NOTEBOOKS = {
  en: '../notes/Differentiable_Manifolds_Lecture_Notes.pdf',
  tr: '../notes/Diferansiyellenebilir_Manifoldlar_Ders_Notlari.pdf'
};
// '17.1' means section 17.1. Its pages and title come from js/notebook-pages.js.
// The printed number is one less than the page number in the PDF file, because of the cover.
const nb = section => {
  const [first, last, title] = NOTEBOOK_PAGES[LANG][section];
  return `<a href="${NOTEBOOKS[LANG]}#page=${first + 1}" target="_blank" rel="noopener" title="${title}">§${section}, ${UI.page} ${first}${last > first ? '–' + last : ''}</a>`;
};
const refs = (sections, book) => `<p class="refs">${UI.notebook}: ${sections.map(nb).join(' ')}${book ? `<br>Needham, <i>Visual Differential Geometry and Forms</i>: ${book}` : ''}</p>`;

/* ---------- exercises ---------- */
const QUIZ = [];
const quiz = list => `<h2>${UI.exercises}</h2>` + list.map(([q, options, right, why], k) => {
  const n = QUIZ.push({ right, why }) - 1;
  return `<div class="quiz" data-q="${n}"><b>${k + 1}.</b><div><p>${q}</p><div class="opts">${options.map((o, i) => `<button class="btn" type="button" data-i="${i}"><i>(${'abcd'[i]})</i><span>${o}</span></button>`).join('')}</div></div></div>`;
}).join('');
document.addEventListener('click', e => {
  const b = e.target.closest('.quiz button'); if (!b) return;
  const q = b.closest('.quiz'), { right, why } = QUIZ[q.dataset.q], ok = +b.dataset.i === right;
  b.classList.add(ok ? 'right' : 'wrong');
  q.querySelector('.why')?.remove();
  q.lastElementChild.insertAdjacentHTML('beforeend', `<p class="why"><b>${ok ? UI.right : UI.wrong}</b> ${ok ? math(why) : UI.again}</p>`);
});

/* ---------- finished chapters are remembered in the browser ---------- */
const store = {
  get done() { try { return JSON.parse(localStorage.getItem('dm-done') || '[]'); } catch { return []; } },
  set done(v) { try { localStorage.setItem('dm-done', JSON.stringify(v)); } catch {} }
};

/* ---------- page switching ---------- */
let live = [];                                         // figures of the open chapter
const currentChapter = () => CHAPTERS.find(c => '#' + c.id === location.hash) || CHAPTERS[0];

// contents list on the left; the open chapter also shows its sections
function buildSide() {
  const now = currentChapter(), done = store.done;
  const link = (c, cls, text) => `<a ${cls} href="#${c.id}" ${c === now ? 'aria-current="page"' : ''}>${text}</a>`;
  let part = '', html = link(CHAPTERS[0], 'class="home"', CHAPTERS[0].title);
  CHAPTERS.slice(1).forEach((c, k) => {
    if (c.part !== part) { html += `${part ? '</div>' : ''}<h4>${c.part}</h4><div class="chapters">`; part = c.part; }
    html += link(c, '', `<span>${k + 1}</span><span>${c.title}</span>${done.includes(c.id) ? '<span class="tick">✓</span>' : ''}`);
    if (c === now) html += '<div class="parts">' + [...document.querySelectorAll('main h2')].map((h, j) => `<a href="#${c.id}" data-sec="${j}">${h.innerHTML}</a>`).join('') + '</div>';
  });
  const list = document.getElementById('list'), menu = list.parentElement;
  list.innerHTML = html + '</div>';
  document.querySelector('.progress').innerHTML = `<span>${UI.progress}</span><progress max="${CHAPTERS.length - 1}" value="${done.length}"></progress><span>${done.length} / ${CHAPTERS.length - 1}</span>`;
  const active = list.querySelector('[aria-current]');
  if (active.offsetTop < menu.scrollTop || active.getBoundingClientRect().bottom > innerHeight - 80)
    menu.scrollTop = Math.max(0, active.offsetTop - 110);
}

// write "3.1", "3.2", ... into the boxes and the figure titles
function numberAll(main, chapterNumber) {
  main.querySelectorAll('.box .no').forEach((el, k) => { el.textContent = `${chapterNumber}.${k + 1}`; });
  main.querySelectorAll('.demo > h3').forEach((el, k) => el.insertAdjacentHTML('afterbegin', `<i>${UI.figure} ${chapterNumber ? chapterNumber + '.' : ''}${k + 1}</i>`));
}

function openChapter() {
  const c = currentChapter(), i = CHAPTERS.indexOf(c), main = document.querySelector('main');
  document.querySelectorAll('.side,.top').forEach(el=>el.inert=false);
  live.forEach(d => d.destroy()); live = [];
  const prev = CHAPTERS[i - 1], next = CHAPTERS[i + 1], done = store.done.includes(c.id);
  document.querySelector('.crumbs').innerHTML = (i ? [c.part, `${i}. ${c.title}`] : [c.title]).map(x => `<span>${x}</span>`).join('');
  main.innerHTML = math(c.html)
    + `<nav class="nextprev">${prev ? `<a href="#${prev.id}">« ${prev.title}</a>` : '<span></span>'}`
    + (i ? `<button class="btn" id="done" type="button" aria-pressed="${done}">${done ? UI.done : UI.mark}</button>` : '<span></span>')
    + `${next ? `<a href="#${next.id}">${next.title} »</a>` : '<span></span>'}</nav><p class="foot">${UI.credit}</p>`;
  document.title = i ? `${c.title} – ${UI.course}` : UI.course;
  main.querySelectorAll('[data-demo]').forEach(h => live.push(new Demo(h, DEMOS[h.dataset.demo])));
  main.querySelectorAll('[data-run]').forEach(h => WIDGETS[h.dataset.run](h));
  numberAll(main, i);
  prepareReading(main);
  document.getElementById('done')?.addEventListener('click', e => {
    const list = store.done, on = list.includes(c.id);
    store.done = on ? list.filter(x => x !== c.id) : [...list, c.id];
    e.target.setAttribute('aria-pressed', !on); e.target.textContent = on ? UI.mark : UI.done; buildSide();
  });
  // the language link keeps the open chapter
  document.querySelectorAll('.languages a').forEach(a => {
    a.href = PAGES[a.hreflang] + '#' + c.id;
    if (a.hreflang === LANG) a.setAttribute('aria-current','page');
    else a.id = 'lang';
  });


  buildSide(); document.body.classList.remove('menu-open'); scrollTo(0, 0);
}

/* small HTML widgets that are not canvas figures (term cancelling, cards) */
const WIDGETS = {};

function icon(name) {
  const paths = {
    moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
    sun:'M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',
    copy:'M8 8h12v13H8zM4 16V3h12',
    plus:'M5 12h14M12 5v14',minus:'M5 12h14',
    expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
    shrink:'M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6',
    play:'M7 4v16l13-8z',pause:'M8 5v14M16 5v14',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    download:'M12 3v12m-5-5l5 5 5-5M4 20h16',
    home:'M3 10l9-7 9 7v10h-6v-7H9v7H3z',
    menu:'M3 6h18M3 12h18M3 18h18',
    reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
    drag:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3'
  };
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
// The torus of the logo and of the first page, seen from the height angle e.
const TORUS = (() => {
  const R = 1, r = 0.43, e = 0.75;
  return {
    R, r, look: [0, -Math.cos(e), Math.sin(e)],                         // direction towards the reader
    at: (u, v) => [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)],
    normal: (u, v) => [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)],
    // unit tangent vectors in the directions of u and v
    tangents: (u, v) => [[-Math.sin(u), Math.cos(u), 0], [-Math.sin(v) * Math.cos(u), -Math.sin(v) * Math.sin(u), Math.cos(v)]],
    screen: p => [p[0], -(p[2] * Math.cos(e) + p[1] * Math.sin(e))],
    box: [-1.5, -1.38, 3, 2.62],                                        // left, top, width, height of the logo
    wide: [-1.78, -1.4, 3.56, 2.66]                                     // the same for the first page: room for the moving plane
  };
})();

// The torus as an SVG picture. The logo also shows a tangent plane and a tangent vector.
function torus(plane = true, box = TORUS.box) {
  const { R, r, look, at, normal, tangents, screen } = TORUS, N = 44, K = 20, light = unit([-0.45, -0.35, 0.9]);
  const path = (points, style) => `<path d="M${points.map(p => screen(p).map(x => x.toFixed(3)).join(' ')).join('L')}" ${style}/>`;
  const faces = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) {
    const u = TAU * i / N, v = TAU * j / K, du = TAU / N, dv = TAU / K, mid = at(u + du / 2, v + dv / 2), n = normal(u + du / 2, v + dv / 2);
    if (dot(n, look) < -0.12) continue;                                  // this face looks away from us
    const s = 0.5 + 0.5 * Math.max(0, dot(n, light)), k = (mid[0] + R + r) / (2 * R + 2 * r);       // brightness, blue to violet
    const c = [[64, 163], [99, 88], [216, 196]].map(([a, b]) => Math.round(255 - (255 - (a + (b - a) * k)) * (1.22 - 0.55 * s)) * (0.55 + 0.45 * s) | 0);
    faces.push([dot(mid, look), path([at(u, v), at(u + du, v), at(u + du, v + dv), at(u, v + dv)], `fill="rgb(${c})" stroke="rgb(${c})" stroke-width=".006"`)]);
  }
  let top = '';
  if (plane) {
    const u = -2.45, v = 0.8, p = at(u, v), [a, b] = tangents(u, v);
    const on = (s, t) => add(p, add(mul(s, a), mul(t, b))), q = 0.4, tip = on(0.6, 0.2), [x, y] = screen(p);
    top = path([on(-q, -q), on(q, -q), on(q, q), on(-q, q), on(-q, -q)], 'fill="#ffc861" fill-opacity=".82" stroke="#b9770e" stroke-width=".014" stroke-linejoin="round"')
      + path([p, tip], 'stroke="#222" stroke-width=".035" stroke-linecap="round"')
      + path([on(0.5, 0.24), tip, on(0.54, 0.09)], 'fill="none" stroke="#222" stroke-width=".035" stroke-linecap="round" stroke-linejoin="round"')
      + `<circle cx="${x}" cy="${y}" r=".045" fill="#222"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" aria-hidden="true">${faces.sort((f, g) => f[0] - g[0]).map(f => f[1]).join('')}${top}</svg>`;
}

function start() {
  initReader();
  document.querySelector('.brand').innerHTML = torus() + UI.course;
  document.head.insertAdjacentHTML('beforeend', `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(torus())}">`);
  const github = document.querySelector('.github');
  github.title = 'GitHub';
  github.innerHTML = '<svg viewBox="0 0 16 16" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg><span class="word">GitHub</span>';
  // two download buttons; a small screen shows only "EN" or "TR" next to "PDF"
  document.querySelectorAll('.pdf').forEach(a => {
    const name = UI.pdf[a.hreflang];
    a.href = NOTEBOOKS[a.hreflang];
    a.title = UI.pdfTitle[a.hreflang];
    a.setAttribute('aria-label', a.title);
    a.innerHTML = `${icon('download')}<span class="long">${name}</span><span class="short">PDF ${a.hreflang.toUpperCase()}</span>`;
  });
  const menu = document.querySelector('.menu-btn');
  menu.innerHTML = icon('menu');
  menu.setAttribute('aria-label', UI.chapters);
  const close = () => document.body.classList.remove('menu-open');
  menu.onclick = () => document.body.classList.toggle('menu-open');
  document.querySelector('main').addEventListener('click', close);
  document.addEventListener('keydown', e => { if(e.key === 'Escape') close(); });
  document.getElementById('list').addEventListener('click', close);
  document.getElementById('list').addEventListener('click', e => {
    const a = e.target.closest('[data-sec]'); if (!a) return;
    e.preventDefault(); document.body.classList.remove('menu-open');
    document.querySelectorAll('main h2')[a.dataset.sec].scrollIntoView();
  });
  addEventListener('hashchange', openChapter); openChapter();
  let last = performance.now();
  const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; live.forEach(d => d.frame(dt)); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  // the canvas cannot wait for fonts by itself: load them, then draw again
  Promise.all(['16px Lato', 'bold 16px Lato', 'italic 16px KaTeX_Math', 'italic bold 16px KaTeX_Math'].map(f => document.fonts.load(f, 'φA'))).then(() => live.forEach(d => { d.dirty = true; }));
}
