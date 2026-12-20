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
const numbered = (cls, kind, name, body) => `<div class="box ${cls}"><span class="tag">${UI[kind]} <span class="no"></span> <i>(${name})</i></span>${body}</div>`;
const defn = (name, body) => numbered('def', 'def', name, body);
const thm = (name, body) => numbered('thm', 'thm', name, body);
const lemma = (name, body) => numbered('thm', 'lemma', name, body);
const ex = (name, body) => numbered('ex', 'ex', name, body);
const warn = body => `<div class="box warn"><span class="tag">${UI.warn}</span>${body}</div>`;
const note = body => `<div class="box note"><span class="tag">${UI.note}</span>${body}</div>`;
const proof = (body, name = UI.proof) => `<details class="box proof"><summary>${name}</summary>${body}</details>`;

/* ---------- links to the digital notebook ---------- */
const NOTEBOOKS = {
  en: '../notes/Digital_Notebook.pdf',
  tr: '../notes/Dijital_Defter.pdf'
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
  const now = currentChapter(), done = store.done; let part = '', html = '';
  CHAPTERS.forEach((c, i) => {
    if (c.part !== part) { part = c.part; html += `<h4>${part}</h4>`; }
    const fin = done.includes(c.id);
    html += `<a href="#${c.id}" ${c === now ? 'aria-current="page"' : ''}><span>${i ? String(i).padStart(2,'0') : icon('home')}</span><span>${c.title}</span><span>${fin ? '✓' : ''}</span></a>`;
    if (c === now && i) html += '<div class="parts">' + [...document.querySelectorAll('main h2')].map((h, k) => `<a href="#${c.id}" data-sec="${k}">${h.innerHTML}</a>`).join('') + '</div>';
  });
  const list = document.getElementById('list');
  list.innerHTML = `<div class="progress"><span>${LANG === 'tr' ? 'İlerleme' : 'Course progress'}</span><b>${done.length} / ${CHAPTERS.length - 1}</b>
  <progress max="${CHAPTERS.length - 1}" value="${done.length}"></progress></div>` + html;
  const active = list.querySelector('[aria-current]');
  if (active.offsetTop < list.parentElement.scrollTop || active.getBoundingClientRect().bottom > innerHeight)
    list.parentElement.scrollTop = Math.max(0, active.offsetTop - 110);
}

// write "3.1", "3.2", ... into the boxes and the figure titles
function numberAll(main, chapterNumber) {
  main.querySelectorAll('.box .no').forEach((el, k) => { el.textContent = `${chapterNumber}.${k + 1}`; });
  main.querySelectorAll('.demo > h3').forEach((el, k) => el.insertAdjacentHTML('afterbegin', `<i>${UI.figure} ${chapterNumber ? chapterNumber + '.' : ''}${k + 1}.</i>`));
}

function openChapter() {
  const c = currentChapter(), i = CHAPTERS.indexOf(c), main = document.querySelector('main');
  document.querySelectorAll('.side,.top').forEach(el=>el.inert=false);
  live.forEach(d => d.destroy()); live = [];
  const prev = CHAPTERS[i - 1], next = CHAPTERS[i + 1], done = store.done.includes(c.id);
  main.innerHTML = (i ? `<p class="chap">${c.part} &nbsp; / &nbsp; ${UI.chapter} ${String(i).padStart(2,"0")}</p>` : '') + math(c.html)
    + `<nav class="nextprev">${prev ? `<a class="btn" href="#${prev.id}">${UI.back}: ${prev.title}</a>` : '<span></span>'}`
    + (i ? `<button class="btn" id="done" type="button" aria-pressed="${done}">${done ? UI.done : UI.mark}</button>` : '')
    + `${next ? `<a class="btn main" href="#${next.id}">${UI.next}: ${next.title}</a>` : '<span></span>'}</nav>`
    + `<p class="foot"><span>${UI.course}</span><span>${i ? c.title : ''}</span><span>${i} / ${CHAPTERS.length - 1}</span></p>`;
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
function start() {
  initReader();
  document.querySelector('.brand').innerHTML = `<svg viewBox="0 0 42 36" width="42" height="36" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true">${range(0,5,5).map(i=>`<path d="M2 ${11+3*i} C17 ${-9+6*i} 23 ${36-6*i} 40 ${9+3*i}"/>`).join('')}</svg>${UI.course}`;
  // two download buttons; a small screen shows only "EN" or "TR" next to "PDF"
  document.querySelectorAll('.pdf').forEach(a => {
    const name = UI.pdf[a.hreflang];
    a.href = NOTEBOOKS[a.hreflang];
    a.title = name + ' (PDF)';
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
  Promise.all(['16px "LM Sans"', 'bold 16px "LM Sans"', 'italic 16px KaTeX_Math', 'italic bold 16px KaTeX_Math'].map(f => document.fonts.load(f, 'φA'))).then(() => live.forEach(d => { d.dirty = true; }));
}
