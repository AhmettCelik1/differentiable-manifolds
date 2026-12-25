/* The "seven layers on one surface" figure of the home page (taken from the old interactive textbook).
   One surface, seven buttons: point set, topology, charts, tangent plane, vector field, flow, parallel transport.
   Part 1: the few words and helpers the drawing engine needs.
   Part 2: the drawing engine of the old textbook (unchanged).
   Part 3: the figure itself.
   Part 4: start the figure and the animation. */
(function () {
'use strict';
/* ---------- Part 1 ---------- */
const LANG = document.documentElement.lang === 'tr' ? 'tr' : 'en';
const UI = LANG === 'tr' ? { play: 'Oynat', pause: 'Durdur', try: 'Dene' } : { play: 'Play', pause: 'Pause', try: 'Try this' };
const FIGURE_TEXT = { start: 'başlangıç', end: 'bitiş', 'coordinates of p': 'p koordinatları' };
const T = s => (LANG === 'tr' && typeof s === 'string' && s in FIGURE_TEXT) ? FIGURE_TEXT[s] : s;
const localize = (en, tr) => LANG === 'tr' ? tr : en;
let live = [];                                         // the running figures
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

/* ---------- Part 2 ---------- */
/* ============================================================
   engine.js
   Small drawing engine for the interactive figures.
   1. vector helpers   2. colours   3. text with math
   4. View2 (flat pictures)   5. View3 (3D pictures)
   6. Demo (canvas + controls + animation)
   No external library is used here except KaTeX for formulas.
   ============================================================ */

/* ---------- 1. Vector helpers (vectors are plain arrays) ---------- */
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (k, a) => a.map(x => k * x);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const len = a => Math.sqrt(dot(a, a));
const unit = a => mul(1 / (len(a) || 1), a);
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const lerp = (a, b, t) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * t) : a + (b - a) * t;
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const curve = (f, a, b, n = 80) => range(a, b, n).map(f);
const PI = Math.PI, TAU = 2 * Math.PI;
// number -> short text with a real minus sign
const num = (x, d = 2) => { const s = (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d); return s.replace('-', '\u2212'); };
const vecText = (v, d = 2) => '(' + v.map(x => num(x, d)).join(', ') + ')';
// rotate vector v around unit axis k by angle a (Rodrigues formula)
const rotate = (v, k, a) => add(add(mul(Math.cos(a), v), mul(Math.sin(a), cross(k, v))), mul(dot(k, v) * (1 - Math.cos(a)), k));

/* ---------- 2. Colours (read from the CSS variables, so the figures match the page) ---------- */
const C = {}, channels = {};
const COLOR_NAMES = ['bg', 'result', 'panel', 'ink', 'muted', 'line', 'sea', 'deep', 'land', 'magenta', 'blue', 'orange', 'green', 'violet'];
function readColors() {
  const probe = document.createElement('i');
  document.body.append(probe);
  for (const n of COLOR_NAMES) { probe.style.color = `var(--${n})`; C[n] = getComputedStyle(probe).color; channels[n]=parseRGB(C[n]); }
  probe.remove();
}
const rgb = c => channels[c] || parseRGB(c);
const parseRGB = c => c.match(/[\d.]+/g).slice(0, 3).map(Number);
const color = (c, a = 1) => { if (a >= 1) return C[c] || c; const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
const mix = (c1, c2, t) => { const p = lerp(rgb(c1), rgb(c2), t); return `rgb(${p.map(Math.round).join(',')})`; };

/* ---------- 3. Text ---------- */
// Replace $...$ and $$...$$ by KaTeX output
const MACROS = { '\\R': '\\mathbb{R}', '\\E': '\\mathbb{E}', '\\n': '\\nabla', '\\Lie': '\\mathcal{L}', '\\pd': '\\frac{\\partial #1}{\\partial #2}',
  '\\dd': '\\frac{\\partial}{\\partial #1}', '\\rank': '\\operatorname{rank}', '\\Span': '\\operatorname{Span}', '\\vf': '\\chi(M)', '\\Ad': '\\operatorname{Ad}' };
function math(html) {
  return html.replace(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g, (_, big, small) =>
    katex.renderToString(big || small, { displayMode: !!big, throwOnError: false, macros: { ...MACROS } }));
}
// Lay out annotations after the geometry, in the coordinate system of each
// viewport. Prefer the specified anchor, then try nearby clear space.
function beginLabels(ctx, rect) {
  ctx.labels={rect,queue:[],occupied:[]};
}
function finishLabels(ctx) {
  const {queue,rect,occupied}=ctx.labels;
  ctx.labels=null;
  for(const args of queue) paintLabel(ctx,...args,rect,occupied);
}
function richText(ctx,str,x,y,options={}) {
  if(ctx.hideLabels)return;
  if(ctx.labels)ctx.labels.queue.push([str,x,y,options]);
  else paintLabel(ctx,str,x,y,options);
}
function paintLabel(ctx,str,x,y,{c='ink',size=16,align='left',bold=false,halo=true,anchor},rect,occupied) {
  if(rect && rect[2]<320)size=Math.max(11,size*.85);
  const parts=[];
  T(str).replace(/([_^])\{([^}]*)\}|([_^])(.)|([^_^]+)/g, (_,k1,t1,k2,t2,plain)=>{
    parts.push({k:k1||k2||'',t:t1??t2??plain});
  });
  const font=k=>`${bold ? 700 : 400} ${k ? size*.74 : size}px Lato, KaTeX_Main, sans-serif`;
  const measure=()=>parts.reduce((sum,p)=>{
    ctx.font=font(p.k);p.w=ctx.measureText(p.t).width;return sum+p.w;
  },0);
  let width=measure();
  if(rect && width>rect[2]-14){size*=(rect[2]-14)/width;width=measure();}
  let px=x-(align==='center'?width/2:align==='right'?width:0);
  if(rect){
    const [l,t,w,h]=rect, height=size+4;
    const a=anchor||[x,y];
    if(a[0]<l-2||a[0]>l+w+2||a[1]<t-2||a[1]>t+h+2)return;
    const choices=[[px,y],[px,y-height],[px,y+height],[a[0]-width-10,a[1]-13],[a[0]+10,a[1]+13],[a[0]-width/2,a[1]-22],[a[0]-width/2,a[1]+23]];
    for(const [u,v] of choices){
      px=clamp(u,l+5,l+w-width-5);
      y=clamp(v,t+height*.6,t+h-height*.6);
      if(!occupied.some(([x0,y0,x1,y1])=>px<x1 && px+width>x0 && y-height/2<y1 && y+height/2>y0))break;
    }
    occupied.push([px-3,y-height/2,px+width+3,y+height/2]);
  }
  ctx.textBaseline='middle';ctx.textAlign='left';ctx.lineJoin='round';
  for(const p of parts){
    ctx.font=font(p.k);
    const dy=p.k==='_'?size*.28:p.k==='^'?-size*.34:0;
    if(halo){ctx.strokeStyle=color('bg',.9);ctx.lineWidth=3.6;ctx.strokeText(p.t,px,y+dy);}
    ctx.fillStyle=color(c);ctx.fillText(p.t,px,y+dy);px+=p.w;
  }
}

/* shared low-level drawing in pixels */
function strokePath(ctx, pts, { c = 'ink', w = 2, dash = null, a = 1, close = false, fill = null, fa = 1, glow = 0 } = {}) {
  if (pts.length < 2) return;
  if (glow) { ctx.save(); ctx.shadowColor = color(c, 0.85); ctx.shadowBlur = glow; }   // a soft light around the line
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  if (close) ctx.closePath();
  if (fill) { ctx.fillStyle = color(fill, fa); ctx.fill(); }
  if (w > 0) { ctx.strokeStyle = color(c, a); ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); }
  if (glow) ctx.restore();
}
function pixelArrow(ctx, p, q, { c = 'ink', w = 3, a = 1, dash = null, label = null, size = 17, lx = 0, ly = 0, glow = 0 } = {}) {
  if(ctx.hideVectors)return;
  const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
  if (L < 1.5) { strokePath(ctx, [p, [p[0] + .1, p[1]]], { c, w: w + 2, a }); }
  else {
    const ux = dx / L, uy = dy / L, h = Math.min(6 + w * 2.6, L * 0.6);
    strokePath(ctx, [p, [q[0] - ux * h * .8, q[1] - uy * h * .8]], { c, w, a, dash, glow });
    if (glow) { ctx.save(); ctx.shadowColor = color(c, 0.85); ctx.shadowBlur = glow; }
    ctx.beginPath(); ctx.moveTo(q[0], q[1]);
    ctx.lineTo(q[0] - ux * h - uy * h * .42, q[1] - uy * h + ux * h * .42);
    ctx.lineTo(q[0] - ux * h + uy * h * .42, q[1] - uy * h - ux * h * .42);
    ctx.closePath(); ctx.fillStyle = color(c, a); ctx.fill();
    if (glow) ctx.restore();
  }
  if (label) { const u = L < 1.5 ? [1, 0] : [dx / L, dy / L]; richText(ctx, label, q[0] + u[0] * 15 + lx, q[1] + u[1] * 15 + ly, { c, size, align: 'center', bold: true, anchor:q }); }
}
function pixelDot(ctx, p, { c = 'ink', r = 5, hollow = false, label = null, lx = 10, ly = -12, size = 17, a = 1, glow = 0 } = {}) {
  ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU);
  if (glow) { ctx.save(); ctx.shadowColor = color(c, 0.9); ctx.shadowBlur = glow; }
  ctx.fillStyle = color(hollow ? 'bg' : c, a); ctx.fill();
  if (glow) ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = color(hollow ? c : 'bg', a); ctx.stroke();
  if(ctx.labels && r>=4)ctx.labels.occupied.push([p[0]-r,p[1]-r,p[0]+r,p[1]+r]);
  if (label) richText(ctx, label, p[0] + lx, p[1] + ly, { c, size, bold: true, anchor:p });
}

/* ---------- 4. View2: a flat coordinate picture inside part of the canvas ---------- */
class View2 {
  // box = [xmin, xmax, ymin, ymax], rect = part of the canvas as fractions [left, top, width, height]
  constructor(demo, { box, rect = [0, 0, 1, 1], pad = 14 }) { Object.assign(this, { demo, box, rect, pad }); }
  get ctx() { return this.demo.ctx; }
  layout() {
    const { W, H } = this.demo, [l, t, w, h] = this.demo.viewport(this.rect), [x0, x1, y0, y1] = this.box, p = this.pad;
    this.px = [l * W, t * H, w * W, h * H];
    this.s = this.demo.zoom * Math.min((w * W - 2 * p) / (x1 - x0), (h * H - 2 * p) / (y1 - y0));
    this.ox = l * W + w * W / 2 - this.s * (x0 + x1) / 2;
    this.oy = t * H + h * H / 2 + this.s * (y0 + y1) / 2;
  }
  to(p) { return [this.ox + this.s * p[0], this.oy - this.s * p[1]]; }
  from(q) { return [(q[0] - this.ox) / this.s, (this.oy - q[1]) / this.s]; }
  inside(q) { const [l, t, w, h] = this.px; return q[0] >= l && q[0] <= l + w && q[1] >= t && q[1] <= t + h; }
  begin() { this.layout(); this.ctx.save(); this.ctx.beginPath(); this.ctx.rect(...this.px); this.ctx.clip(); beginLabels(this.ctx,this.px); }
  end() { finishLabels(this.ctx); this.ctx.restore(); }
  line(pts, o) { strokePath(this.ctx, pts.map(p => this.to(p)), o); }
  poly(pts, o) { this.line(pts, { close: true, ...o }); }
  circle(c, r, o) { this.poly(curve(a => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], 0, TAU, 72), o); }
  arrow(p, v, o) { pixelArrow(this.ctx, this.to(p), this.to(add(p, v)), o); }   // arrow from p with components v
  dot(p, o) { pixelDot(this.ctx, this.to(p), o); }
  text(p, str, o) { const q = this.to(p); richText(this.ctx, str, q[0], q[1], o); }
  // coordinate grid that fills the whole view
  grid(step = 1, { c = 'line', axes = true, names = ['x', 'y'] } = {}) {
    if(this.ctx.hideGrid)return;
    const a = this.from([this.px[0], this.px[1] + this.px[3]]), b = this.from([this.px[0] + this.px[2], this.px[1]]);
    const lines = (h, a1) => {
      for (let x = Math.ceil(a[0] / h) * h; x <= b[0]; x += h) this.line([[x, a[1]], [x, b[1]]], { c, w: 1, a: a1 });
      for (let y = Math.ceil(a[1] / h) * h; y <= b[1]; y += h) this.line([[a[0], y], [b[0], y]], { c, w: 1, a: a1 });
    };
    if (step * this.s > 70) lines(step / 2, 0.5);                          // wide squares get finer lines in between
    lines(step, 1);
    if (axes) {
      this.line([[a[0], 0], [b[0], 0]], { c: 'muted', w: 1.4 }); this.line([[0, a[1]], [0, b[1]]], { c: 'muted', w: 1.4 });
      const o = this.to([0, 0]);
      richText(this.ctx, names[0], this.px[0] + this.px[2] - 14, clamp(o[1] - 13, this.px[1] + 14, this.px[1] + this.px[3] - 14), { c: 'muted', align: 'right' });
      richText(this.ctx, names[1], clamp(o[0] + 8, this.px[0] + 8, this.px[0] + this.px[2] - 20), this.px[1] + 16, { c: 'muted' });
    }
  }
  title(str) { richText(this.ctx, str, this.px[0] + 14, this.px[1] + this.px[3] - 18, { c: 'ink', size: 17, bold: true }); }
}

/* ---------- 5. View3: 3D picture, parallel projection, drag to rotate ---------- */
class View3 {
  constructor(demo, { size = 2, center = [0, 0, 0], yaw = 0.7, pitch = 0.45, rect = [0, 0, 1, 1], spin = 0 }) {
    Object.assign(this, { demo, size, center, yaw, pitch, rect, spin }); this.items = []; this.over = [];
    this.home = center; this.step = [0.25, 0.5, 1, 2].find(h => h >= size / 4) || 2;       // fixed square size of the space grid
  }
  get ctx() { return this.demo.ctx; }
  camera() {
    const { yaw: a, pitch: b } = this;
    this.right = [-Math.sin(a), Math.cos(a), 0];
    this.eye = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];   // direction towards the viewer
    this.up = cross(this.eye, this.right);
  }
  layout() {
    const { W, H } = this.demo, [l, t, w, h] = this.demo.viewport(this.rect);
    this.px = [l * W, t * H, w * W, h * H];
    this.s = this.demo.zoom * Math.min(w * W, h * H) / (2 * this.size);
    this.ox = (l + w / 2) * W; this.oy = (t + h / 2) * H;
  }
  inside(q) { const [l, t, w, h] = this.px; return q[0] >= l && q[0] <= l + w && q[1] >= t && q[1] <= t + h; }
  to(p) { const d = sub(p, this.center); return [this.ox + this.s * dot(d, this.right), this.oy - this.s * dot(d, this.up), dot(d, this.eye)]; }
  // point of the picture plane under a pixel; ray direction is this.eye
  ray(q) { return add(this.center, add(mul((q[0] - this.ox) / this.s, this.right), mul((this.oy - q[1]) / this.s, this.up))); }
  // where the ray through pixel q meets the sphere (visible side); outside the disc it returns the rim
  pickSphere(q, c = [0, 0, 0], r = 1) {
    const o = sub(this.ray(q), c), b = dot(o, this.eye), flat = sub(o, mul(b, this.eye)), L = len(flat);
    if (L >= r) return add(c, mul(r / L, flat));
    return add(c, add(flat, mul(Math.sqrt(r * r - L * L), this.eye)));
  }
  // where the ray meets the horizontal plane z = h
  pickPlane(q, h = 0) { const o = this.ray(q), t = (h - o[2]) / (this.eye[2] || 1e-6); return add(o, mul(t, this.eye)); }
  facing(p, n) { return dot(n, this.eye) > 0; }   // is a surface point with normal n turned to the viewer?

  begin() { this.camera(); this.layout(); this.items = []; this.over = []; }
  // The space around the object: a grid on the three far sides of a big box (a floor and two walls).
  // The grid lines are the planes x, y, z = multiples of the step, so they stay still while the object moves.
  space() {
    const ctx = this.ctx, [, , w, h] = this.px, o = this.home, names = [0, 1, 2];
    if (ctx.hideGrid) return;
    const L = (Math.max(1.5, 1.05 * Math.max(w, h) / Math.min(w, h)) * this.size + len(sub(this.center, o))) / Math.min(1, this.demo.zoom);
    const far = names.map(i => o[i] - L * (this.eye[i] < 0 ? -1 : 1));     // the side that is turned away from the reader
    for (const k of names) {
      const [i, j] = names.filter(n => n !== k), seen = clamp(4 * Math.abs(this.eye[k]), 0, 1);   // a side seen from its edge fades out
      const at = (s, t) => { const p = []; p[k] = far[k]; p[i] = s; p[j] = t; return this.to(p); };
      const [s0, s1, t0, t1] = [o[i] - L, o[i] + L, o[j] - L, o[j] + L];
      strokePath(ctx, [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], { close: true, fill: 'panel', fa: [0.35, 0, 0.9][k] * seen, c: 'muted', w: 1, a: 0.3 * seen });
      ctx.beginPath();
      for (let s = Math.ceil(s0 / this.step) * this.step; s <= s1; s += this.step) { ctx.moveTo(...at(s, t0).slice(0, 2)); ctx.lineTo(...at(s, t1).slice(0, 2)); }
      for (let t = Math.ceil(t0 / this.step) * this.step; t <= t1; t += this.step) { ctx.moveTo(...at(s0, t).slice(0, 2)); ctx.lineTo(...at(s1, t).slice(0, 2)); }
      ctx.strokeStyle = color('line', seen); ctx.lineWidth = 1; ctx.stroke();
    }
  }
  push(z, fn, top) { (top ? this.over : this.items).push({ z, fn }); }
  end() {
    const ctx = this.ctx; ctx.save(); ctx.beginPath(); ctx.rect(...this.px); ctx.clip(); this.space(); beginLabels(ctx,this.px);
    this.items.sort((a, b) => a.z - b.z).forEach(i => i.fn(ctx));   // far things first
    this.over.forEach(i => i.fn(ctx)); finishLabels(ctx);
    ctx.restore();
  }
  // surface f(u,v) -> [x,y,z], drawn as shaded patches
  surface(f, [u0, u1, nu], [v0, v1, nv], { c = 'sea', a = 0.88, wire = true, wc = 'deep', wa = 0.28, paint = null, shade = 0.34 } = {}) {
    const us = range(u0, u1, nu), vs = range(v0, v1, nv);
    const P = us.map(u => vs.map(v => f(u, v)));
    const light = unit(add(this.eye, add(mul(-0.5, this.right), mul(0.9, this.up))));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]];
      const n = unit(cross(sub(q[2], q[0]), sub(q[3], q[1])));
      const base = paint ? paint((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2) : c;
      if (!base) continue;
      const fill = mix(base, 'deep', shade * (1 - Math.abs(dot(n, light))));
      const s = q.map(p => this.to(p)), z = (s[0][2] + s[1][2] + s[2][2] + s[3][2]) / 4;
      this.push(z, ctx => strokePath(ctx, s, { close: true, fill, fa: a, c: wire ? wc : fill, a: wire ? wa : a, w: wire ? 0.8 : 0.6 }));
    }
  }
  line(pts, { top = false, lift = 0.02, ...o } = {}) {
    const s = pts.map(p => this.to(p));
    if (top) { this.push(0, ctx => strokePath(ctx, s, o), true); return; }
    for (let i = 0; i + 1 < s.length; i++) {
      if (o.dash && Math.floor(i / 2) % 2) continue;   // dashes made from skipped pieces
      this.push((s[i][2] + s[i + 1][2]) / 2 + lift, ctx => strokePath(ctx, [s[i], s[i + 1]], { ...o, dash: null }));
    }
  }
  poly(pts, { top = false, lift = 0, ...o } = {}) {
    const s = pts.map(p => this.to(p));
    this.push(s.reduce((m, p) => m + p[2], 0) / s.length + lift, ctx => strokePath(ctx, s, { close: true, ...o }), top);
  }
  arrow(p, v, { top = true, lift = 0.05, ...o } = {}) { const a = this.to(p), b = this.to(add(p, v)); this.push((a[2] + b[2]) / 2 + lift, ctx => pixelArrow(ctx, a, b, o), top); }
  dot(p, { top = true, lift = 0.06, ...o } = {}) { const a = this.to(p); this.push(a[2] + lift, ctx => pixelDot(ctx, a, o), top); }
  text(p, str, o) { const a = this.to(p); this.push(0, ctx => richText(ctx, str, a[0], a[1], o), true); }
  axes(L = 1.5, names = ['x', 'y', 'z']) {
    [[L, 0, 0], [0, L, 0], [0, 0, L]].forEach((e, i) => this.arrow([0, 0, 0], e, { c: 'muted', w: 1.4, label: names[i], size: 15, top: false }));
  }
  // flat square patch with centre p spanned by a, b (used for tangent planes)
  plane(p, a, b, r = 1, { c = 'land', fa = 0.8, n = 6, lift = 0.01 } = {}) {
    if(this.ctx.hideTangentplanes)return;
    const at = (s, t) => add(p, add(mul(s * r, a), mul(t * r, b)));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const g = k => -1 + 2 * k / n;
      this.poly([at(g(i), g(j)), at(g(i + 1), g(j)), at(g(i + 1), g(j + 1)), at(g(i), g(j + 1))], { fill: c, fa, c: 'muted', w: 0.6, a: 0.5, lift });
    }
  }
  title(str) { this.push(0, ctx => richText(ctx, str, this.px[0] + 14, this.px[1] + this.px[3] - 18, { size: 17, bold: true }), true); }
}

/* ---------- 6. Demo: one interactive figure ---------- */
const DEMOS = {};                                     // id -> description
const demo = (id, spec) => { DEMOS[id] = spec; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

class Demo {
  constructor(host, spec) {
    this.zoom=1; this.speed=1; this.spec = spec; this.views = []; this.handles = []; this.time = 0; this.playing = false; this.dirty = true; this.visible = false;
    host.innerHTML = `<h3>${math(T(spec.title))}</h3><div class="body"><canvas role="img" ></canvas><div class="controls"></div></div>`
      + (spec.say ? '<div class="say" aria-live="off"></div>' : '')
      + (spec.try ? `<div class="try"><b>${UI.try}</b><ul>${spec.try.map(s => `<li>${math(T(s))}</li>`).join('')}</ul></div>` : '');
    this.host = host; this.canvas = host.querySelector('canvas'); this.ctx = this.canvas.getContext('2d');
    this.canvas.setAttribute('aria-label', host.querySelector('h3').textContent);
    this.controls = host.querySelector('.controls'); this.sayBox = host.querySelector('.say');
    this.draw = spec.setup(this);
    if(spec.motion)this.host.classList.add('motion-lesson');
    if(!this.hasPlay && this.views.some(v=>v.spin))this.play();
    this.toolbar();
    if (!this.controls.children.length) { this.controls.remove(); host.querySelector('.body').style.gridTemplateColumns = 'minmax(0,1fr)'; }
    if (this.handles.length || this.views.some(v => v instanceof View3)) this.canvas.classList.add('handles');
    this.resize = new ResizeObserver(() => this.fit()); this.resize.observe(this.canvas.parentElement);
    this.seen = new IntersectionObserver(e => { this.visible = e[e.length - 1].isIntersecting; this.dirty = true; }, { threshold: .08 });
    this.seen.observe(this.canvas);
    this.pointer(); this.fit();
  }
  // All figures use the same viewport controls. Rebuilding just this instance
  // resets local variables, event listeners, model time, and camera together.
  toolbar() {
    const host=this.host, strip=document.createElement('div');
    strip.className='tools';
    host.querySelector('.body').before(strip);
    const canTurn=this.views.some(v=>v instanceof View3);
    const hint=document.createElement('small');
    hint.textContent=this.handles.length ?
      (canTurn ? localize('Drag a point or rotate','Noktayı taşı veya döndür') : localize('Drag a marked point','İşaretli noktayı taşı')) :
      canTurn ? localize('Drag to rotate','Döndürmek için sürükle') : '';
    this.hint=hint;
    this.defaultHint=hint.textContent;
    strip.append(hint);
    const playback=host.querySelector('.scene-tools');
    if(playback)strip.prepend(playback);
    const make=(name,title,action)=>{
      const b=document.createElement('button');b.type='button';b.className='tool '+name;
      b.title=title;b.setAttribute('aria-label',title);b.innerHTML=icon(name);
      b.onclick=action;strip.append(b);return b;
    };
    if(!['topo3','tensorBasis'].includes(host.dataset.demo)){
      const smaller=make('minus',localize('Zoom out','Uzaklaştır'),()=>scale(-1));
      const value=document.createElement('output');strip.append(value);
      const larger=make('plus',localize('Zoom in','Yakınlaştır'),()=>scale(1));
      let level=0;
      const scale=step=>{
        level=clamp(level+step,-4,5);
        this.zoom=Math.pow(1.2,level);this.dirty=true;
        value.textContent=Math.round(this.zoom*100)+'%';
        smaller.disabled=level===-4;larger.disabled=level===5;
      };
      scale(0);
      this.canvas.addEventListener('keydown',e=>{
        if(e.key==='+'||e.key==='=')scale(1);
        if(e.key==='-')scale(-1);
        if(e.key==='0')scale(-level);
      });
    }
    make('reset',localize('Reset figure','Şekli sıfırla'),()=>{
      const i=live.indexOf(this);
      if(i===-1)return;
      const number=host.querySelector('h3 i')?.cloneNode(true), titleId=host.querySelector('h3').id;
      this.destroy();
      live[i]=new Demo(host,this.spec);
      if(number)host.querySelector('h3').prepend(number);
      host.querySelector('h3').id=titleId;
      host.querySelector('.reset').focus({preventScroll:true});
    });
    const expand=make('expand','',()=>{
      const on=host.classList.toggle('expanded');
      for(const sibling of [...document.querySelectorAll('.top,.side,main > *')]){
        if(!sibling.contains(host))sibling.inert=on;
      }
      host.scrollTop=0;
      this.fit();sync();
      expand.focus({preventScroll:true});
    });
    function sync(){
      const on=host.classList.contains('expanded');
      expand.title=on?localize('Close expanded view','Kapat'):localize('Expand figure','Şekli büyüt');
      expand.setAttribute('aria-label',expand.title);
      expand.setAttribute('aria-expanded',on);
      expand.innerHTML=icon(on?'shrink':'expand');
    }
    sync();
    host.onkeydown=e=>{if(e.key==='Escape'&&host.classList.contains('expanded'))expand.click();};
    this.canvas.tabIndex=0;
    this.canvas.addEventListener('keydown',e=>{
      if(e.target!==this.canvas)return;
      if(e.key===' ' && this.playButton){e.preventDefault();this.playButton.click();}
      const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!move||host.dataset.demo==='field')return;
      const handle=this.handles.find(h=>h.view.px && h.where(h.view));
      const camera=this.views.find(v=>v instanceof View3 && v.px);
      if(!handle&&!camera)return;
      e.preventDefault();
      if(handle && !e.shiftKey){
        const xy=handle.view.to(handle.where(handle.view)).slice(0,2);
        handle.moved(add(xy,mul(5,move)),handle.view);
      }else if(camera)this.turn(camera,...mul(12,move));
      this.dirty=true;
    });
  }
  turn(view,dx,dy){
    const linked=['so3','zoom','bianchi1'].includes(this.host.dataset.demo);
    for(const v of this.views)if(v===view || (linked && v instanceof View3)){
      v.touched=true;v.yaw-=dx*.008;v.pitch=clamp(v.pitch+dy*.008,-1.52,1.52);
    }
  }
  // Stack linked diagrams on narrow screens so each gets a legible scale.
  viewport(rect){
    if(!this.stacked)return rect;
    const [l,t,w,h]=rect;
    if(this.host.dataset.demo==='cylinder')return [0,w===1?0:l===0?.44:.72,1,w===1?.44:.28];
    return [0,l===0?0:.5,1,.5];
  }
  fit() {
    const w = Math.round(this.canvas.clientWidth), k = Math.min(devicePixelRatio || 1, 2);
    let h = Math.round(clamp(w * (this.spec.ratio || 0.64), this.spec.min || 300, this.spec.max || 560));
    this.stacked=w<485 && this.views.some(v=>v.rect[2]<1);
    if(this.stacked)h=Math.round(clamp(w*1.48,464,630));
    if(this.host.classList.contains('expanded') && w>600)h=Math.max(h,Math.min(innerHeight*.68,800));
    // controls beside the picture: make the picture at least as tall as they are
    const c = this.controls, last = [...c.children].findLast(el=>!el.hidden);
    if (last && c.isConnected && c.offsetLeft > this.canvas.offsetLeft + 10) h = Math.max(h, Math.ceil(last.getBoundingClientRect().bottom - c.getBoundingClientRect().top + 14));
    if (w === this.W && h === this.H) return;
    this.W = w; this.H = h; this.canvas.width = w * k; this.canvas.height = h * k; this.canvas.style.height = h + 'px';
    this.ctx.setTransform(k, 0, 0, k, 0, 0); this.dirty = true;
  }
  frame(dt) {
    if (!this.visible || !this.W || document.hidden || this.host.inert) return;
    if (this.playing) { this.time += dt*this.speed; this.dirty = true; }
    for (const v of this.views) if (v.spin && (!this.hasPlay || this.playing) && !v.touched && (!calm.matches || this.playing)) { v.yaw += v.spin * dt * (this.speed||1); this.dirty = true; }
    if (!this.dirty) return;
    this.dirty = false;
    this.ctx.clearRect(0, 0, this.W, this.H);
    // Inactive views cannot receive drags when switching between a curve and a surface.
    for(const view of this.views)view.px=null;
    this.draw(this.time, dt*(this.speed||1));
    const active=this.views.filter(v=>v.px);
    const turnable=active.some(v=>v instanceof View3);
    const movable=this.handles.some(h=>h.view.px && h.where(h.view));
    const hint=this.host.dataset.demo==='topo3' ? localize('Select a subset','Bir alt küme seç') :
      movable ? (turnable ? this.defaultHint : localize('Drag a marked point','İşaretli noktayı taşı')) :
      turnable ? localize('Drag to rotate','Döndürmek için sürükle') : '';
    if(this.hint.textContent!==hint)this.hint.textContent=hint;
    this.canvas.classList.toggle('handles',!!(turnable||movable));
    // A narrow gutter keeps the grids of neighbouring pictures distinct.
    if(active.length>1)for(const [c,w] of [['panel',7],['line',1]])for(const {px:[l,t,wide,high]} of active){
      if(l>1)strokePath(this.ctx,[[l,t],[l,t+high]],{c,w});
      if(t>1)strokePath(this.ctx,[[l,t],[l+wide,t]],{c,w});
    }
  }
  destroy() { this.resize.disconnect(); this.seen.disconnect(); }

  // ----- views -----
  view2(o) { const v = new View2(this, o); this.views.push(v); return v; }
  view3(o) { const v = new View3(this, o); this.views.push(v); return v; }
  // draggable point: where(view) gives its place, moved(q, view) receives the pixel
  handle(view, where, moved) { this.handles.push({ view, where, moved }); }
  pointer() {
    const cv = this.canvas; let grab = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const near = q => this.handles.map(h => { const p = h.where(h.view), s = p && h.view.px && h.view.to(p); return { h, d: s ? Math.hypot(s[0] - q[0], s[1] - q[1]) : 1e9 }; }).filter(x => x.d < 26).sort((a, b) => a.d - b.d)[0];
    cv.addEventListener('pointerdown', e => {
      const q = pos(e), hit = near(q);
      if (hit) grab = hit.h;
      else { const v = this.views.find(v => v instanceof View3 && v.px && v.inside(q)); if (v) { grab = v; v.touched = true; if(v.spin && this.playing && this.host.dataset.demo==='bianchi1')this.playButton.click(); } }
      if (grab) { cv.setPointerCapture(e.pointerId); this.last = q; cv.style.cursor = 'grabbing'; }
    });
    cv.addEventListener('pointermove', e => {
      const q = pos(e);
      if (!grab) { cv.style.cursor = near(q) ? 'pointer' : this.views.some(v => v instanceof View3 && v.px && v.inside(q)) ? 'grab' : this.host.dataset.demo==='topo3' ? 'pointer' : 'default'; return; }
      if (grab instanceof View3) { this.turn(grab,q[0]-this.last[0],q[1]-this.last[1]); }
      else {
        const [l,t,w,h]=grab.view.px;
        grab.moved([clamp(q[0],l+10,l+w-10),clamp(q[1],t+10,t+h-10)], grab.view);
      }
      this.last = q; this.dirty = true;
    });
    const stop = () => { grab = null; cv.style.cursor = ''; };
    cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
  }

  // ----- controls -----
  slider({ label, min, max, step = 0.01, value, fmt = x => num(x), change }) {
    const el = document.createElement('label');
    el.innerHTML = `<span class="row"><span>${math(T(label))}</span><output></output></span><input type="range" min="${min}" max="${max}" step="${step}">`;
    this.controls.append(el);
    const input = el.querySelector('input'), out = el.querySelector('output'), self = this;
    const api = { get value() { return +input.value; }, set value(v) { input.value = v; out.textContent = T(fmt(+input.value)); self.dirty = true; }, el };
    input.setAttribute('aria-label',el.querySelector('.row>span').textContent);
    input.addEventListener('input', () => {
      if(this.playButton && this.playing && ['stereo','doubling','slice','immersion','curvevel','flow','cube'].includes(this.host.dataset.demo))this.playButton.click();
      out.textContent = T(fmt(+input.value)); this.dirty = true; change?.(+input.value); });
    api.value = value; return api;
  }
  select({ label, options, value, change }) {
    const el = document.createElement('label');
    el.innerHTML = `<span>${math(T(label))}</span><select>${options.map(([v, t]) => `<option value="${v}">${T(t)}</option>`).join('')}</select>`;
    this.controls.append(el); const s = el.querySelector('select'); if (value !== undefined) s.value = value;
    s.addEventListener('change', () => { this.dirty = true; change?.(s.value); });
    return { get value() { return s.value; }, set value(v) { s.value = v; } };
  }
  toggle({ label, value = false, change }) {
    const el = document.createElement('label'); el.className = 'check';
    el.innerHTML = `<input type="checkbox"><span>${math(T(label))}</span>`; this.controls.append(el);
    const i = el.querySelector('input'); i.checked = value; i.addEventListener('change', () => { this.dirty = true; change?.(i.checked); });
    return { get value() { return i.checked; }, set value(v) { i.checked = v; } };
  }
  button(label, fn) {
    let row = this.controls.lastElementChild;
    if (!row || !row.classList.contains('btns')) { row = document.createElement('div'); row.className = 'btns'; this.controls.append(row); }
    const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.innerHTML = math(T(label));
    b.addEventListener('click', () => { fn(b); this.dirty = true; }); row.append(b); return b;
  }
  // play / pause button; motion starts by itself unless the system asks for calm
  play(start = true) {
    this.speed=1; this.hasPlay = true;
    const b = this.button('', () => { this.playing = !this.playing; if(this.playing)this.views.forEach(v=>v.touched=false);show(); });
    const show = () => { b.textContent = this.playing ? UI.pause : UI.play; b.setAttribute('aria-pressed', this.playing); };
    this.playButton=b; this.playing = start && !calm.matches; show();
    if(this.host.dataset.demo!=='whole'){
      const speed=document.createElement('select');
      speed.className='speed';speed.setAttribute('aria-label',localize('Playback speed','Oynatma hızı'));
      speed.innerHTML=[.25,.5,1,1.5,2].map(x=>`<option value="${x}">${x}×</option>`).join('');
      speed.value='1';speed.onchange=()=>this.speed=+speed.value;b.after(speed);
    }
    return { show };
  }
  read(name) {
    const el = document.createElement('div'); el.className = 'read'; el.innerHTML = `<span class="name">${math(T(name))}</span><b></b>`; this.controls.append(el);
    const b = el.querySelector('b'); let old = '';
    return { set(t, c) { t = t.replace(/\+ \u2212/g, '\u2212 '); if (t + c !== old) { b.textContent = T(t); b.style.color = c ? `var(--${c})` : ''; old = t + c; } }, el };
  }
  // explanation under the picture; several pieces are translated one by one and joined
  say(...parts) { const html = parts.join(''); if (html !== this.oldSay) { this.oldSay = html; this.sayBox.innerHTML = parts.map(p => math(T(p))).join(''); } }
}

/* ---------- 7. Geometry shared by several chapters ---------- */
// graph surface z = h(x,y): point, tangent basis, normal (derivatives by small differences)
function graphSurface(h) {
  const e = 1e-4;
  const at = (x, y) => [x, y, h(x, y)];
  const xu = (x, y) => [1, 0, (h(x + e, y) - h(x - e, y)) / (2 * e)];
  const xv = (x, y) => [0, 1, (h(x, y + e) - h(x, y - e)) / (2 * e)];
  const normal = (x, y) => unit(cross(xu(x, y), xv(x, y)));
  return { at, xu, xv, normal };
}
// parallel transport along a list of surface points: project into each next tangent plane, keep the length
function transport(points, normals, w) {
  const L = len(w), out = [w];
  for (let i = 1; i < points.length; i++) {
    w = sub(w, mul(dot(w, normals[i]), normals[i]));
    w = mul(L / (len(w) || 1), w); out.push(w);
  }
  return out;
}
const sph = (th, ph, r = 1) => [r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), r * Math.cos(th)];
const sphereSurface = (v, o = {}, r = 1) => v.surface((a, b) => sph(a, b, r), [0, PI, 18], [0, TAU, 36], o);
// one step of the integral curve of a field F (Runge-Kutta)
function flowStep(F, p, h) {
  const k1 = F(p), k2 = F(add(p, mul(h / 2, k1))), k3 = F(add(p, mul(h / 2, k2))), k4 = F(add(p, mul(h, k3)));
  return add(p, mul(h / 6, add(add(k1, k4), mul(2, add(k2, k3)))));
}
function flow(F, p, t, n = 40) { for (let i = 0; i < n; i++) p = flowStep(F, p, t / n); return p; }
const flowLine = (F, p, t, n = 40) => { const out = [p]; for (let i = 0; i < n; i++) out.push(p = flowStep(F, p, t / n)); return out; };

/* ---------- Part 3 ---------- */
/* First page: the whole course built step by step on one surface. */
demo('whole', {
  title: LANG === 'tr' ? 'Yüzeyi keşfet' : 'Explore the surface', say: true, ratio: 0.6,
  setup(d) {
    const S = graphSurface((x, y) => 0.95 * Math.exp(-((x - 0.35) ** 2 + (y + 0.1) ** 2) / 0.45) - 0.35 * Math.exp(-((x + 0.9) ** 2 + (y - 0.6) ** 2) / 0.4));
    const v = d.view3({ size: 1.56, center: [0, 0, -0.1], yaw: 0.9, pitch: 0.5, spin: 0 });
    const tr = LANG === 'tr';
    const names = tr ? ['Nokta kümesi','Topoloji','Haritalar','Teğet düzlem','Vektör alanı','Akış','Paralel taşıma'] :
      ['Point set','Topology','Charts','Tangent plane','Vector field','Flow','Parallel transport'];
    const links = JSON.parse(d.host.dataset.links);           // the pages of the lecture notes, written by build.py
    const says = tr ? [
      'Bir nokta kümesiyle başlıyoruz. Hangi noktaların birbirine yakın olduğunu henüz tanımlamadık.',
      'Açık kümeler bir noktanın komşuluklarını belirler. Yüzeyin her küçük parçası düzlemde açık bir kümeye benzer.',
      'Bir harita yüzeydeki noktayı düzlemde iki koordinatla gösterir. Izgaradaki çizgileri izleyin.',
      '$p$ noktasından geçen eğrilerin hız vektörleri $T_pM$ teğet düzlemini oluşturur. Ok, eğrinin o andaki hız yönünü gösterir.',
      'Her noktaya bir teğet vektör atayın. Oklar, o noktadan yola çıkan parçacığın ilk hızını gösterir.',
      'Her parçacık bulunduğu yerdeki oku izler. Akış, başlangıç noktasını $t$ anında ulaşılan noktaya götürür.',
      'Vektörü eğri boyunca paralel taşıyın. Başlangıç noktasına döndüğünde yönündeki değişim yüzeyin eğriliğiyle ilişkilidir.'
    ] : [
      'Start with a set of points. We have yet to define what it means for two points to be near each other.',
      'Open sets determine the neighbourhoods of a point. Each small patch of this surface looks like an open disc.',
      'A chart gives each point in a patch two coordinates. Follow the grid lines down to the plane.',
      'The velocities of curves through $p$ fill the tangent plane $T_pM$. The arrow points along the curve at the moving point.',
      'Assign a tangent vector to every point. Each arrow gives the initial velocity of a particle released there.',
      'Each particle follows the arrow at its current position. The flow takes its starting point to its position at time $t$.',
      'Transport a vector around the loop. The change in direction when it returns is related to the curvature of the surface.'
    ];
    let layer = 4;
    d.controls.innerHTML = `<strong>${tr?'Katmanlar':'Surface layers'}</strong>`;
    const buttons = names.map((name,i) => {
      const b = document.createElement('button');
      b.innerHTML = `<span>0${i+1}</span>${name}`;
      d.controls.append(b);
      b.onclick = () => { layer=i+1; d.time=0; d.dirty=true; sync(); };
      return b;
    });
    const sync = () => {
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i+1===layer));
      d.say(says[layer-1], ` <a href="${links[layer-1]}">${tr?'Bölümü aç':'Open chapter'} →</a>`);
    };
    sync();
    d.play();
    const tools = d.controls.lastElementChild;
    tools.className = 'scene-tools';
    d.host.querySelector('.body').append(tools);
    const playback=tools.querySelector('[aria-pressed]');
    buttons.forEach((button,i)=>button.addEventListener('click',()=>{playback.hidden=i===0;}));

    const rnd = i => { const x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); };
    const cloud = range(0, 420, 420).map(i => [rnd(i + 1) * 3 - 1.5, rnd(i + 999) * 3 - 1.5]);
    // Sample the surface once. Its geometry stays fixed as the camera turns.
    const NM = 36, mesh=range(-1.5,1.5,NM).map(x=>range(-1.5,1.5,NM).map(y=>S.at(x,y)));
    const vertex=(i,j)=>mesh[i][j];
    // colours by height: indigo valleys, blue, violet, orchid, a light peach summit
    const STOPS = [[0, [38, 40, 120]], [0.3, [52, 104, 214]], [0.55, [112, 92, 214]], [0.8, [196, 110, 196]], [1, [255, 214, 170]]];
    const ramp = z => {
      const h = clamp((z + 0.35) / 1.3, 0, 1); let k = 1;
      while (k < STOPS.length - 1 && STOPS[k][0] < h) k++;
      const [h0, c0] = STOPS[k - 1], [h1, c1] = STOPS[k], f = (h - h0) / (h1 - h0 || 1);
      return c0.map((x, i) => x + (c1[i] - x) * f);
    };
    const rgbText = c => `rgb(${c.map(x => Math.round(clamp(x, 0, 255))).join(',')})`;
    // each patch: its height colour, lit from the upper left of the camera, with a small shine
    const tint=(u,w)=>{
      const i=Math.floor(u), j=Math.floor(w), P=mesh[i][j], Q=mesh[i+1][j+1], A=mesh[i+1][j], B=mesh[i][j+1];
      let n=unit(cross(sub(Q,P),sub(B,A))); if(n[2]<0)n=mul(-1,n);
      const L=unit(add(mul(.6,v.eye),add(mul(.8,v.up),mul(-.5,v.right)))), H=unit(add(L,v.eye));
      const diff=Math.max(0,dot(n,L)), spec=Math.pow(Math.max(0,dot(n,H)),36)*.55;
      return rgbText(ramp((P[2]+Q[2]+A[2]+B[2])/4).map(x=>x*(.42+.62*diff)+255*spec));
    };
    // the height lines of the surface, drawn on the floor (marching squares on the mesh)
    const floorZ = -1.02, xs = range(-1.5, 1.5, NM), contours = [];
    for (let lv = -0.3; lv <= 0.86; lv += 0.08) {
      const col = rgbText(ramp(lv));
      for (let i = 0; i < NM; i++) for (let j = 0; j < NM; j++) {
        const c = [[xs[i], xs[j]], [xs[i + 1], xs[j]], [xs[i + 1], xs[j + 1]], [xs[i], xs[j + 1]]];
        const h = [mesh[i][j][2], mesh[i + 1][j][2], mesh[i + 1][j + 1][2], mesh[i][j + 1][2]], cut = [];
        for (let e = 0; e < 4; e++) {
          const a = h[e] - lv, b = h[(e + 1) % 4] - lv;
          if ((a < 0) !== (b < 0)) { const f = a / (a - b), p = c[e], q = c[(e + 1) % 4]; cut.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, floorZ]); }
        }
        for (let e = 0; e + 1 < cut.length; e += 2) contours.push([cut[e], cut[e + 1], col]);
      }
    }
    // behind everything: a soft backdrop, a glow, and the floor with its height lines
    const backdrop = (k) => v.push(-1e9, ctx => {
      const [l, t, w, h] = v.px;
      let g = ctx.createRadialGradient(l + w * .45, t + h * .38, 0, l + w * .45, t + h * .38, Math.max(w, h) * .8);
      g.addColorStop(0, color('bg')); g.addColorStop(1, color('panel'));
      ctx.fillStyle = g; ctx.fillRect(l, t, w, h);
      g = ctx.createRadialGradient(l + w * .5, t + h * .5, 0, l + w * .5, t + h * .5, Math.min(w, h) * .62);
      g.addColorStop(0, 'rgba(118, 92, 230, .16)'); g.addColorStop(1, 'rgba(118, 92, 230, 0)');
      ctx.fillStyle = g; ctx.fillRect(l, t, w, h);
      strokePath(ctx, [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].map(q => v.to([...q, floorZ])), { close: true, fill: 'panel', fa: .55, c: 'line', w: 1, a: .8 });
      ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      for (const [a, b, col] of contours) {
        const p = v.to(a), q = v.to(b);
        ctx.strokeStyle = col; ctx.globalAlpha = k === 3 ? .25 : .6;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
    d.ctx.hideGrid = true;                                   // the floor with height lines replaces the grid walls
    let lastT = 0, sway = 0;
    const X = p => [-(p[1] + 0.1) * 0.8, (p[0] - 0.35) * 0.8];       // rotation around the hill
    const push = (x, y, a) => add(mul(a[0], S.xu(x, y)), mul(a[1], S.xv(x, y)));
    return t => {
      const k = layer, floor = -1.02;
      // the camera sways slowly while the figure plays and nobody has turned it
      const step = t >= lastT ? t - lastT : 0; lastT = t;
      if (d.playing && !v.touched && !calm.matches) { sway += step; v.yaw += 0.3 * 0.16 * Math.cos(0.16 * sway) * step; }
      v.size = Math.max(1.56, 2.28 * Math.min(d.W,d.H)/d.W);
      v.begin();
      backdrop(k);
      if (k === 1) cloud.forEach(p => { const q = S.at(...p); v.dot(q, { c: rgbText(ramp(q[2])), r: 3.2, top: false, glow: 4 }); });
      else {
        v.surface(vertex,[0,NM,NM],[0,NM,NM],{paint:tint,a:1,shade:0,wc:'rgb(255,255,255)',wa:k===3?.06:.16});
        v.text(S.at(-1.44,1.4),'M',{size:19,bold:true,c:'deep'});
      }
      const c = [0.35 + 0.75 * Math.cos(t * 0.5), -0.1 + 0.75 * Math.sin(t * 0.5)];
      if (k === 2) for (const r of [0.15, 0.3, 0.45]) v.line(curve(a => S.at(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)), 0, TAU), { c: 'magenta', w: 2.4, glow: 8 });
      if (k === 3) {
        const a0 = -0.35, a1 = 1.05, b0 = -0.8, b1 = 0.6;
        for (let i = 0; i <= 7; i++) {
          const a = lerp(a0, a1, i / 7), b = lerp(b0, b1, i / 7);
          v.line(curve(s => S.at(a, s), b0, b1, 24), { c: 'blue', w: 1.8 }); v.line(curve(s => S.at(s, b), a0, a1, 24), { c: 'orange', w: 1.8 });
          v.line([[a, b0, floor], [a, b1, floor]], { c: 'blue', w: 1.6 }); v.line([[a0, b, floor], [a1, b, floor]], { c: 'orange', w: 1.6 });
        }
        const q = [0.35 + 0.5 * Math.cos(t * 0.7), -0.1 + 0.5 * Math.sin(t * 0.7)];
        v.line([S.at(...q), [...q, floor]], { c: 'magenta', w: 2, dash: [5, 5], top: true });
        v.dot(S.at(...q), { c: 'magenta', label: 'p' }); v.dot([...q, floor], { c: 'magenta', label: 'coordinates of p', ly: 14 });
      }
      if (k === 4) {
        const p = S.at(...c), n = S.normal(...c), e1 = unit(S.xu(...c)), e2 = cross(n, e1);
        v.plane(p, e1, e2, 0.64, { c: 'rgb(99,230,190)', lift: 0.4, fa: 0.8 });
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>add(p,add(mul(.64*a,e1),mul(.64*b,e2))));
        v.poly(corners,{c:'rgb(18,184,134)',w:2,top:true,glow:12});
        v.text(corners[0],'T_{p}M',{c:'rgb(18,184,134)',align:'center',size:18,bold:true});
        v.line(curve(a => S.at(0.35 + 0.75 * Math.cos(a), -0.1 + 0.75 * Math.sin(a)), 0, TAU), { c: 'magenta', w: 2.5, top: true, a: 0.9, glow: 8 });
        v.arrow(p, mul(0.8, unit(push(...c, [-Math.sin(t * 0.5), Math.cos(t * 0.5)]))), { c: 'magenta', w: 3.5, label: 'v', glow: 10 }); v.dot(p, { label: 'p' });
      }
      if (k === 5 || k === 6) for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
        const x = -1.3 + i * 0.325, y = -1.3 + j * 0.325; v.arrow(S.at(x, y), mul(0.24, push(x, y, X([x, y]))), { c: 'rgb(255,255,255)', w: 1.8, a: k === 6 ? 0.45 : 0.95, top: false, lift: 0.12, glow: 4 });
      }
      if (k === 5) {
        const a=.8*t, q=[.35+.85*Math.cos(a),-.1+.85*Math.sin(a)], p=S.at(...q);
        v.arrow(p,mul(.75,push(...q,X(q))),{c:'magenta',w:3.6,label:'X_p',glow:10});
        v.dot(p,{r:5,label:'p'});
      }
      if (k === 6) for (let i = 0; i < 16; i++) {
        const r = 0.2 + 0.06 * i, a = i * 2.4 + t * 0.8, q = s => [0.35 + r * Math.cos(a - s), -0.1 + r * Math.sin(a - s)];
        v.line(curve(s => S.at(...q(s)), 0, 0.9, 12), { c: 'magenta', w: 2, a: 0.6, lift: 0.1 }); v.dot(S.at(...q(0)), { c: 'magenta', r: 4.5, top: false, lift: 0.2, glow: 8 });
      }
      if (k === 7) {
        const A = range(0, TAU, 240), q = a => [0.35 + 0.62 * Math.cos(a), -0.1 + 0.62 * Math.sin(a)];
        const P = A.map(a => S.at(...q(a))), N = A.map(a => S.normal(...q(a))), w0 = mul(0.55, unit(S.xv(...q(0)))), W = transport(P, N, w0);
        const i = Math.min(240, Math.floor((t * 0.16 % 1.25) * 240));
        v.line(P, { c: 'rgb(255,255,255)', w: 2.2, top: true, a: .85, glow: 6 });
        for (let j = 0; j < i; j += 16) v.arrow(P[j], W[j], { c: 'rgb(255,255,255)', w: 1.8, a: 0.7 });
        v.arrow(P[0], w0, { c: 'orange', w: 3.2, label: 'start', glow: 8 }); v.arrow(P[i], W[i], { c: 'magenta', w: 3.6, label: i === 240 ? 'end' : '', glow: 10 });
      }
      v.end();
    };
  }
});

/* ---------- Part 4 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const hosts = document.querySelectorAll('[data-demo=whole]');
  if (!hosts.length || !window.katex) return;
  readColors();
  hosts.forEach(h => live.push(new Demo(h, DEMOS.whole)));
  document.addEventListener('themechange', () => { readColors(); live.forEach(d => { d.dirty = true; }); });
  let last = performance.now();
  const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; live.forEach(d => d.frame(dt)); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  // the canvas cannot wait for the fonts by itself: load them, then draw again
  Promise.all(['16px Lato', 'bold 16px Lato', 'italic 16px KaTeX_Math'].map(f => document.fonts.load(f, 'φA'))).then(() => live.forEach(d => { d.dirty = true; }));
});
})();
