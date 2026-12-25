/* figures.js  --  Small looping animations in the lecture notes.

   The LaTeX source of the notes marks the place of an animation with \animasyon[caption]{name}
   (empty in the PDF). build.py turns it into <figure class="anim" data-anim="name"><canvas>.
   Each animation below draws one frame for a phase s in [0, 1); the frames repeat.

     notes     yuvar (an open ball is open), homeo (circle and square), stereo (stereographic projection), sekiz (figure eight), hiz (velocity on a surface),
               akis (a flow), parantez (Lie bracket as a gap), atlas (six charts of S^2), hausdorff,
               parabol (a homeomorphism), silindir (charts and transition of the cylinder),
               kureimm (sphere immersion), teget9 (tangent plane, k = 2/3), form (dx, dy),
               det (signed area), adjoint (derivative on SO(3)), itme (phi-related fields),
               turev (derivative map of the polar map), lieakis (bracket of two flows in E^3),
               lietur (Lie derivative), kovaryant (connection of E^2), torsiyon (T = 0 in E^2), bianchi (first Bianchi identity on S^2, extra), geri (pullback of dx, dy), holonomi (parallel transport, extra)
     exercises eyer (saddle chart), sivri (x_u = 0), cember (charts of S^1), teget (k = 2) and some of the above
     review    paraboloid (graph chart), paraharita (two charts of the paraboloid), kasp (F(t) = (t, t^2), H(t) = (t^2, t^3)),
               helis (helix, an immersion), lif (fibres of F(x, y, z) = (x, y)) and some of the above
     project   kkt, gimbal3d, so3exp, pertur, manevra, manevraA/B/C: numbers from the solver output (assets/project/project_data.js)

   A click pauses or continues; 3D pictures turn when dragged and have zoom, reset and full screen buttons.
   An animation runs only while it is on the screen, and readers who ask for less motion see one still frame.
*/
(function () {
  'use strict';
  var TAU = 2 * Math.PI;
  var TR = document.documentElement.lang === 'tr';
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = {};

  function readColors() {
    var css = getComputedStyle(document.documentElement);
    ['ink', 'muted', 'line', 'bg', 'blue', 'orange', 'magenta', 'green', 'violet', 'panel'].forEach(function (k) {
      C[k] = css.getPropertyValue('--' + k).trim() || '#444';
    });
  }

  // ------------------------------------------------------------------ drawing helpers
  function Pen(ctx, w, h, view) {
    this.ctx = ctx; this.w = w; this.h = h;
    this.view = view || { yaw: 0, pitch: 0, zoom: 1 };
    this.f = Math.max(0.72, Math.min(1, w / 600));   // smaller text on a phone
  }
  Pen.prototype.line = function (pts, color, width, dash, alpha) {
    var c = this.ctx;
    if (pts.length < 2) return;
    c.save();
    c.strokeStyle = color; c.lineWidth = width || 1.5; c.globalAlpha = alpha === undefined ? 1 : alpha;
    c.setLineDash(dash || []); c.lineJoin = c.lineCap = 'round';
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.stroke(); c.restore();
  };
  Pen.prototype.fill = function (pts, color, alpha) {
    var c = this.ctx;
    c.save(); c.fillStyle = color; c.globalAlpha = alpha === undefined ? 1 : alpha;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); c.fill(); c.restore();
  };
  Pen.prototype.dot = function (p, color, r, hollow) {
    var c = this.ctx;
    c.save(); c.beginPath(); c.arc(p[0], p[1], r || 4.5, 0, TAU);
    if (hollow) { c.fillStyle = C.bg; c.fill(); c.strokeStyle = color; c.lineWidth = 1.6; c.stroke(); }
    else { c.fillStyle = color; c.fill(); }
    c.restore();
  };
  Pen.prototype.arrow = function (a, b, color, width, alpha) {
    var dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy);
    if (n < 1) return;
    var ux = dx / n, uy = dy / n, head = Math.min(11, 0.45 * n);
    var base = [b[0] - head * ux, b[1] - head * uy];
    this.line([a, base], color, width || 2.4, null, alpha);
    this.fill([b, [base[0] - 0.45 * head * uy, base[1] + 0.45 * head * ux],
               [base[0] + 0.45 * head * uy, base[1] - 0.45 * head * ux]], color, alpha);
  };
  // text with simple math: 'phi_u', 't^2', 'phi^X_t'. In math, letters are italic (KaTeX_Math) and
  // digits and signs upright (KaTeX_Main), as KaTeX sets them; upright = plain words (Lato).
  // box = a light background behind the text, so that it stays readable over the drawing.
  Pen.prototype.text = function (s, p, color, size, align, upright, box) {
    var c = this.ctx, fs = (size || 15) * this.f, parts = [], m, re = /([_^])(\{[^}]*\}|.)/g, last = 0;
    if (!upright) s = s.replace(/′/g, '^′');            // a prime is a raised sign, as in TeX
    while ((m = re.exec(s))) {
      if (m.index > last) parts.push([s.slice(last, m.index), 0]);
      parts.push([m[2].replace(/[{}]/g, ''), m[1] === '_' ? 1 : -1]);
      last = re.lastIndex;
    }
    if (last < s.length) parts.push([s.slice(last), 0]);
    // cut each part into runs of letters and of other signs
    var runs = [];
    parts.forEach(function (q, i) {
      var stack = q[1] === 1 && i > 0 && parts[i - 1][1] === -1;   // a subscript right under a superscript
      var pieces = q[0].match(upright ? /[\s\S]+/g : /[A-Za-zα-ωφϕ\u0300-\u036f]+|[^A-Za-zα-ωφϕ\u0300-\u036f]+/g) || [];
      pieces.forEach(function (txt, j) {
        runs.push({ txt: txt, lev: q[1], letter: /^[A-Za-zα-ωφϕ]/.test(txt) && !/^(sin|cos|tan|exp|log|det|rank|dim|lim|max|SO)$/.test(txt),
                    stack: stack && j === 0, unstack: stack && j === pieces.length - 1 });
      });
    });
    var face = function (r) {
      var px = Math.round(r.lev ? fs * 0.72 : fs) + 'px ';
      if (upright) return px + 'Lato, "Helvetica Neue", Arial, sans-serif';
      return r.letter ? 'italic ' + px + 'KaTeX_Math, "Times New Roman", serif' : px + 'KaTeX_Main, "Times New Roman", serif';
    };
    // positions: a stacked subscript starts where the superscript before it started
    var x = 0, from = 0, top = 0, width = 0;
    runs.forEach(function (r, i) {
      c.font = face(r);
      if (r.lev === -1 && (i === 0 || runs[i - 1].lev !== -1)) from = x;
      if (r.stack) { top = x; x = from; }
      r.x = x; x += c.measureText(r.txt).width;
      if (r.unstack) x = Math.max(x, top);
      width = Math.max(width, x);
    });
    var x0 = p[0];
    if (align === 'center') x0 -= width / 2; else if (align === 'right') x0 -= width;
    x0 = Math.max(4, Math.min(x0, this.w - width - 4));            // keep it inside the canvas
    c.save();
    if (box) {
      c.fillStyle = C.bg; c.globalAlpha = 0.85;
      c.fillRect(x0 - 4, p[1] - fs * 0.75, width + 8, fs * 1.5);
      c.globalAlpha = 1;
    }
    c.fillStyle = color || C.ink; c.textBaseline = 'middle';
    runs.forEach(function (r) {
      c.font = face(r);
      c.fillText(r.txt, x0 + r.x, p[1] + r.lev * fs * 0.32);
    });
    c.restore();
    return x0 + width;
  };
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function num(x) { var s = Number.isInteger(x) ? String(x) : x.toFixed(2); if (s === '-0.00') s = '0.00'; return (TR ? s.replace('.', ',') : s).replace('-', '−'); }
  // a point (a, b, c); Turkish writes the decimal comma, so its coordinates are separated by ';'
  function point(xs) { return '(' + xs.map(num).join(TR ? '; ' : ', ') + ')'; }

  // a fixed camera for the 3D pictures: turn about z by yaw, then look from the direction
  // (0, -cos pitch, sin pitch), i.e. from the front and a little above. Screen right = X,
  // screen up = (0, sin pitch, cos pitch): a right-handed view, not a mirror image.
  function Camera(yaw, pitch, scale, cx, cy) {
    this.ca = Math.cos(yaw); this.sa = Math.sin(yaw); this.ce = Math.cos(pitch); this.se = Math.sin(pitch);
    this.k = scale; this.cx = cx; this.cy = cy;
  }
  Camera.prototype.p = function (q) {
    var X = this.ca * q[0] - this.sa * q[1], Y = this.sa * q[0] + this.ca * q[1];
    return [this.cx + this.k * X, this.cy - this.k * (q[2] * this.ce + Y * this.se)];
  };
  Camera.prototype.depth = function (q) {      // larger = nearer to the viewer
    var Y = this.sa * q[0] + this.ca * q[1];
    return -Y * this.ce + q[2] * this.se;
  };
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  // the camera of a 3D picture: its own angles, plus the turn and zoom the reader gave it
  Pen.prototype.camera = function (yaw, pitch, scale, cx, cy) {
    var v = this.view;
    return new Camera(yaw + v.yaw, clamp(pitch + v.pitch, -1.5, 1.5), scale * v.zoom, cx, cy);
  };

  // ------------------------------------------------------------------ the animations
  var ANIMS = {};

  // stereographic projection from N = (0,0,2) of the sphere x^2 + y^2 + (z-1)^2 = 1 onto z = 0
  ANIMS.stereo = {
    ratio: 0.56, seconds: 14, turn: true,
    label: ['stereografik izdüşüm', 'stereographic projection'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, cam = pen.camera(0.55, 0.32, Math.min(w / 8.2, h / 4.6), w * 0.5, h * 0.74);
      var P = function (q) { return cam.p(q); };
      var k, j;
      // plane z = 0 with a grid
      for (k = -4; k <= 4; k++) {
        pen.line([P([k, -4, 0]), P([k, 4, 0])], C.line, 1);
        pen.line([P([-4, k, 0]), P([4, k, 0])], C.line, 1);
      }
      pen.text(TR ? 'xOy düzlemi' : 'the xOy plane', P([-3.6, -1.2, 0]), C.muted, 13, 'left', true);
      // sphere: circles of latitude and longitude, far halves faint
      function sphere(a, b) { return [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), 1 + Math.cos(a)]; }
      var ring = function (f) {
        for (var i = 0; i < 48; i++) {
          var A = f(i / 48), B = f((i + 1) / 48);
          var front = cam.depth([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2 - 1]) > 0;
          pen.line([P(A), P(B)], C.muted, 1, null, front ? 0.75 : 0.22);
        }
      };
      for (k = 1; k < 6; k++) ring(function (u) { return sphere(k * Math.PI / 6, u * TAU); });
      for (j = 0; j < 6; j++) ring(function (u) { return sphere(u * TAU, j * Math.PI / 6); });
      // the moving point P and its image f(P)
      var path = function (t) { return sphere(1.95 + 0.95 * Math.sin(TAU * t), TAU * t + 0.6); };
      var image = function (q) { return [2 * q[0] / (2 - q[2]), 2 * q[1] / (2 - q[2]), 0]; };
      var trail = [], shadow = [];
      for (k = 0; k <= 60; k++) {
        var t = s - 0.5 + 0.5 * k / 60;
        trail.push(P(path(t))); shadow.push(P(image(path(t))));
      }
      pen.line(trail, C.blue, 2, null, 0.35);
      pen.line(shadow, C.orange, 2, null, 0.35);
      var q = path(s), f = image(q), N = [0, 0, 2];
      pen.line([P(N), P(q)], C.magenta, 1.6, [5, 4]);
      pen.line([P(q), P(f)], C.magenta, 2);
      pen.dot(P(N), C.ink, 5, true);
      pen.text('N = (0, 0, 2)', [P(N)[0] + 10, P(N)[1] - 12], C.ink, 14);
      pen.dot(P(q), C.blue, 5.5);
      pen.text('P', [P(q)[0] + 9, P(q)[1] - 10], C.blue, 16);
      pen.dot(P(f), C.orange, 5.5);
      pen.text('f(P)', [P(f)[0] + 9, P(f)[1] + 13], C.orange, 16);
      pen.text('P = ' + point(q), [14, 22], C.blue, 14, 'left', false, true);
      pen.text('f(P) = ' + point([f[0], f[1]]), [14, 44], C.orange, 14, 'left', false, true);
    }
  };

  // figure eight: a small disc slides along the curve
  ANIMS.sekiz = {
    ratio: 0.46, seconds: 12,
    label: ['sekiz eğrisi üzerinde kayan disk', 'a disc sliding along the figure eight'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, sc = Math.min(w * 0.2, h * 0.6);
      var cx = w * 0.32, cy = h * 0.5, r = 0.3;             // curve and disc stay in x < 0.62 w
      var g = function (u) { return [1.2 * Math.sin(u), 0.7 * Math.sin(2 * u)]; };
      var P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; };
      var curve = [];
      for (k = 0; k <= 240; k++) curve.push(P(g(TAU * k / 240)));
      pen.line(curve, C.muted, 2);
      var c = g(TAU * s);
      // the parts of the curve inside the disc
      var pieces = [], piece = [];
      for (k = 0; k <= 720; k++) {
        var q = g(TAU * k / 720);
        if (Math.hypot(q[0] - c[0], q[1] - c[1]) < r) piece.push(q);
        else if (piece.length) { pieces.push(piece); piece = []; }
      }
      if (piece.length) pieces.push(piece);
      var cross = Math.hypot(c[0], c[1]) < r * 0.98;
      var color = cross ? C.magenta : C.green;
      var disc = [];
      for (k = 0; k <= 60; k++) disc.push(P([c[0] + r * Math.cos(TAU * k / 60), c[1] + r * Math.sin(TAU * k / 60)]));
      pen.fill(disc, color, 0.12);
      pen.line(disc, color, 1.6);
      pieces.forEach(function (pc) { pen.line(pc.map(P), color, 4); });
      pen.dot(P([0, 0]), C.ink, 3.5);
      // what the disc sees, enlarged on the right
      var ix = w * 0.83, iy = h * 0.47, ir = Math.min(w * 0.13, h * 0.34);
      var ring = [];
      for (k = 0; k <= 60; k++) ring.push([ix + ir * Math.cos(TAU * k / 60), iy + ir * Math.sin(TAU * k / 60)]);
      pen.fill(ring, color, 0.08);
      pen.line(ring, color, 1.6, [5, 4]);
      pieces.forEach(function (pc) {
        pen.line(pc.map(function (q) { return [ix + ir * (q[0] - c[0]) / r, iy - ir * (q[1] - c[1]) / r]; }), color, 4);
      });
      pen.arrow([w * 0.635, iy], [w * 0.685, iy], C.muted, 1.6);
      var say = cross ? (TR ? '× : ℝ\'ye homeomorf değil' : '× : not homeomorphic to ℝ')
                      : (TR ? 'bir yay ≅ açık aralık' : 'an arc ≅ an open interval');
      pen.text(say, [ix, iy + ir + 20], color, 14, 'center', true);
    }
  };

  // alpha(t) = phi(t, t^2) on the paraboloid phi(u,v) = (u, v, u^2 + v^2)
  ANIMS.hiz = {
    ratio: 0.58, seconds: 12, turn: true,
    label: ['paraboloit üzerindeki eğrinin hız vektörü', 'velocity of a curve on the paraboloid'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, j, Z = 0.42;          // heights drawn at 42%: a linear change, tangent stays tangent
      var L = function (q) { return [q[0], q[1], Z * q[2]]; };
      var cam = pen.camera(-0.85, 0.42, Math.min(w / 6.4, h / 3.6), w * 0.63, h * 0.83);
      var P = function (q) { return cam.p(L(q)); };
      var phi = function (u, v) { return [u, v, u * u + v * v]; };
      // surface: parameter lines u = const and v = const
      for (k = -6; k <= 6; k++) {
        var a = [], b = [];
        for (j = -30; j <= 30; j++) { a.push(P(phi(k * 0.25, j * 0.05))); b.push(P(phi(j * 0.05, k * 0.25))); }
        pen.line(a, C.muted, 1, null, 0.35); pen.line(b, C.muted, 1, null, 0.35);
      }
      var t = 0.9 * Math.sin(TAU * s);
      var curve = [];
      for (k = -60; k <= 60; k++) { var x = 1.2 * k / 60; curve.push(P(phi(x, x * x))); }
      pen.line(curve, C.magenta, 2.6, null, 0.75);
      var p = phi(t, t * t), fu = [1, 0, 2 * t], fv = [0, 1, 2 * t * t], q = 0.3;
      var add = function (A, B, m) { return [A[0] + m * B[0], A[1] + m * B[1], A[2] + m * B[2]]; };
      // tangent plane at p
      var corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (c) {
        return P(add(add(p, fu, 0.42 * c[0]), fv, 0.42 * c[1]));
      });
      pen.fill(corners, C.blue, 0.1);
      pen.line(corners.concat([corners[0]]), C.blue, 1, null, 0.4);
      var tipU = add(p, fu, q), tip = add(tipU, fv, q * 2 * t);
      pen.arrow(P(p), P(tipU), C.blue, 2.6);
      pen.arrow(P(tipU), P(tip), C.orange, 2.6);
      pen.arrow(P(p), P(tip), C.magenta, 3.2);
      pen.dot(P(p), C.ink, 4.5);
      // phi_v is short near t = 0: then its label would sit on the others
      var orange = Math.hypot(P(tip)[0] - P(tipU)[0], P(tip)[1] - P(tipU)[1]);
      pen.text('φ_u', [P(tipU)[0] + 4, P(tipU)[1] + 16], C.blue, 15);
      if (orange > 22) pen.text('2t φ_v', [P(tip)[0] + 10, P(tip)[1] + 2], C.orange, 15);
      pen.text('α′(t)', [P(tip)[0] - 10, P(tip)[1] - 14], C.magenta, 15, 'right');
      // parameter plane (u, v) on the left
      var ox = w * 0.04, oy = h * 0.1, sz = Math.min(w * 0.26, h * 0.62);
      var Q = function (u, v) { return [ox + sz * (u + 1.3) / 2.6, oy + sz * (1 - (v + 0.2) / 1.8)]; };
      pen.line([Q(-1.3, 0), Q(1.3, 0)], C.line, 1); pen.line([Q(0, -0.2), Q(0, 1.6)], C.line, 1);
      pen.text('u', [Q(1.3, 0)[0] - 4, Q(1.3, 0)[1] + 12], C.muted, 14); pen.text('v', [Q(0, 1.6)[0] + 8, Q(0, 1.6)[1] + 4], C.muted, 14);
      var par = [];
      for (k = -60; k <= 60; k++) { var y = 1.2 * k / 60; par.push(Q(y, y * y)); }
      pen.line(par, C.magenta, 2.2, null, 0.75);
      var m = 0.3;
      pen.arrow(Q(t, t * t), Q(t + m, t * t), C.blue, 2.2);
      pen.arrow(Q(t + m, t * t), Q(t + m, t * t + 2 * t * m), C.orange, 2.2);
      pen.dot(Q(t, t * t), C.ink, 4);
      pen.text(TR ? '(u′, v′) = (1; 2t)' : '(u′, v′) = (1, 2t)', [ox, oy + sz + 18], C.ink, 14);
      pen.text('t = ' + num(t), [ox, oy + sz + 40], C.ink, 14);
      pen.text('α′(t) = ' + point([1, 2 * t, 2 * t + 4 * t * t * t]), [w - 12, 22], C.magenta, 14, 'right', false, true);
    }
  };

  // the flow phi_t(x, y) = (x e^t, y e^-t); t goes 0 -> 1 -> 0 -> -1 -> 0
  ANIMS.akis = {
    ratio: 0.6, seconds: 12,
    label: ['bir vektör alanının akışı', 'the flow of a vector field'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, j, R = 2.6;
      var sc = Math.min(w, h) / (2 * R) * 0.98, cx = w / 2, cy = h / 2;
      var P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; };
      pen.line([P([-R * w / h, 0]), P([R * w / h, 0])], C.line, 1);
      pen.line([P([0, -R]), P([0, R])], C.line, 1);
      // orbits: the hyperbolas xy = c
      [0.2, 0.6, 1.2, 2].forEach(function (c) {
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (sg) {
          var pts = [];
          for (k = 0; k <= 50; k++) { var x = c / R + (R * 1.4 - c / R) * k / 50; pts.push(P([sg[0] * x, sg[1] * c / x])); }
          pen.line(pts, C.muted, 1, null, 0.3);
        });
      });
      // the field X = x d/dx - y d/dy
      for (k = -5; k <= 5; k++) for (j = -4; j <= 4; j++) {
        var x0 = k * 0.55, y0 = j * 0.55, n = Math.hypot(x0, y0);
        if (n < 0.1) continue;
        var m = 0.22 / Math.max(n, 0.8);
        pen.arrow(P([x0, y0]), P([x0 + m * x0, y0 - m * y0]), C.muted, 1.2);
      }
      var t = Math.sin(TAU * s), r0 = 0.9;                 // 0.9 e = 2.45 < 2.55: the ellipse stays inside
      var flow = function (q, tt) { return [q[0] * Math.exp(tt), q[1] * Math.exp(-tt)]; };
      var circle = [], ellipse = [];
      for (k = 0; k <= 80; k++) {
        var c0 = [r0 * Math.cos(TAU * k / 80), r0 * Math.sin(TAU * k / 80)];
        circle.push(P(c0)); ellipse.push(P(flow(c0, t)));
      }
      pen.line(circle, C.muted, 1.2, [5, 4]);
      pen.fill(ellipse, C.green, 0.12);
      pen.line(ellipse, C.green, 2);
      for (k = 0; k < 8; k++) {
        var a = TAU * (k + 0.5) / 8, q = [r0 * Math.cos(a), r0 * Math.sin(a)];
        var path = [];
        for (j = 0; j <= 30; j++) path.push(P(flow(q, t * j / 30)));
        pen.line(path, C.blue, 1.6, null, 0.5);
        pen.dot(P(q), C.muted, 2.5);
        pen.dot(P(flow(q, t)), C.blue, 4.5);
      }
      var p = flow([r0 * Math.cos(TAU / 16), r0 * Math.sin(TAU / 16)], t);
      pen.arrow(P(p), P([p[0] + 0.45 * p[0], p[1] - 0.45 * p[1]]), C.orange, 2.4);
      pen.text('X', [P([p[0] * 1.45, p[1] * 0.55])[0] + 6, P([p[0] * 1.45, p[1] * 0.55])[1] - 10], C.orange, 15);
      pen.text('t = ' + num(t), [14, 22], C.ink, 15, 'left', false, true);
      pen.text(TR ? 'ϕ_t(x, y) = (xe^t; ye^{−t})' : 'ϕ_t(x, y) = (xe^t, ye^{−t})', [14, 46], C.green, 15, 'left', false, true);
    }
  };

  // the Lie bracket as the gap of a loop of flows: X = d/dx, Y = x d/dy, [X, Y] = d/dy
  ANIMS.parantez = {
    ratio: 0.6, seconds: 10,
    label: ['Lie parantezi: akışlardan oluşan döngünün açıklığı', 'the Lie bracket as the gap of a loop of flows'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, j, t = 1;
      var x0 = 0.3, y0 = 0.25;
      var sc = Math.min(w / 3.6, h / 2.2), ox = w * 0.5 - sc * 0.8, oy = h * 0.88;
      var P = function (q) { return [ox + sc * q[0], oy - sc * q[1]]; };
      // the two fields, faint
      for (k = -1; k <= 6; k++) for (j = 0; j <= 4; j++) {
        var x = k * 0.35, y = j * 0.42 - 0.05;
        pen.arrow(P([x, y]), P([x + 0.16, y]), C.blue, 1.1, 0.35);
        if (Math.abs(x) > 0.05 && P([x, y + 0.16 * x])[1] > 6) pen.arrow(P([x + 0.04, y]), P([x + 0.04, y + 0.16 * x]), C.orange, 1.1, 0.35);
      }
      // the four legs of the loop
      var A = [x0, y0], B = [x0 + t, y0], Cc = [x0 + t, y0 + t * (x0 + t)], D = [x0, y0 + t * (x0 + t)], E = [x0, y0 + t * t];
      var legs = [[A, B, C.blue, 'φ^X_t'], [B, Cc, C.orange, 'φ^Y_t'], [Cc, D, C.blue, 'φ^X_{−t}'], [D, E, C.orange, 'φ^Y_{−t}']];
      var T = s / 0.72;                                  // the legs take 72% of the loop, then the gap is shown
      for (k = 0; k < 4; k++) {
        var part = ease(Math.max(0, Math.min(1, T * 4 - k)));
        if (part <= 0) break;
        var a = legs[k][0], b = legs[k][1], end = [lerp(a[0], b[0], part), lerp(a[1], b[1], part)];
        pen.line([P(a), P(end)], legs[k][2], 3);
        if (part > 0.6) {
          var mid = P([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
          var shift = [[0, 16], [12, 0], [0, -14], [-12, 0]][k];
          pen.text(legs[k][3], [mid[0] + shift[0], mid[1] + shift[1]], legs[k][2], 15, k === 3 ? 'right' : (k === 1 ? 'left' : 'center'), false, true);
        }
        if (part < 1 || k === 3) pen.dot(P(end), C.ink, 4.5);
      }
      pen.dot(P(A), C.ink, 4.5);
      pen.text('p', [P(A)[0] - 10, P(A)[1] + 12], C.ink, 16);
      if (T >= 1) {
        var o = Math.min(1, (s - 0.72) / 0.1);
        pen.ctx.save(); pen.ctx.globalAlpha = o;
        pen.arrow(P(A), P(E), C.magenta, 3.2);
        pen.text('t^2[X, Y]_p = t^2 ∂_y', [P(E)[0] - 14, P(A)[1] - (P(A)[1] - P(E)[1]) / 2], C.magenta, 16, 'right', false, true);
        pen.ctx.restore();
      }
      pen.text('X = ∂_x,   Y = x ∂_y,   [X, Y] = ∂_y', [14, 22], C.ink, 15, 'left', false, true);
      pen.text('t = 1', [14, 46], C.ink, 15, 'left', false, true);
    }
  };

  // the atlas of S^2 from six hemispheres (Example 3.3): the charts are added one after the other.
  // psi_i(u, v) = u a + v b + sqrt(1 - u^2 - v^2) n maps the disc D onto W_i; psi_i^-1 is the
  // projection onto the plane of a and b, so the disc is drawn rising from that plane.
  ANIMS.atlas = {
    ratio: 0.56, seconds: 16, still: 0.95, turn: true,
    label: ['küre için altı haritalı atlas', 'an atlas of six charts on the sphere'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, j, i;
      var ex = [1, 0, 0], ey = [0, 1, 0], ez = [0, 0, 1];
      var neg = function (v) { return [-v[0], -v[1], -v[2]]; };
      var sq = '√(1 − u^2 − v^2)';
      var charts = [
        { a: ex, b: ey, n: ez,      set: 'z > 0', f: '(u, v, ' + sq + ')' },
        { a: ex, b: ey, n: neg(ez), set: 'z < 0', f: '(u, v, −' + sq + ')' },
        { a: ex, b: ez, n: ey,      set: 'y > 0', f: '(u, ' + sq + ', v)' },
        { a: ex, b: ez, n: neg(ey), set: 'y < 0', f: '(u, −' + sq + ', v)' },
        { a: ey, b: ez, n: ex,      set: 'x > 0', f: '(' + sq + ', u, v)' },
        { a: ey, b: ez, n: neg(ex), set: 'x < 0', f: '(−' + sq + ', u, v)' }
      ];
      var colors = [C.blue, C.blue, C.orange, C.orange, C.green, C.green];   // one colour per axis
      var slot = 0.8 / 6;                              // six charts in 80% of the loop, then the whole atlas
      var cur = Math.min(5, Math.floor(s / slot)), lift = ease((s - cur * slot) / (slot * 0.45));
      var done = s >= 0.8;
      // sphere on the right of the disc; the same view as the figure in the notes (z up, y right, x to the front)
      var r = Math.min(w * 0.19, h * 0.36);
      var cx = w * 0.53, cy = h * 0.53, cam = pen.camera(-2.25, 0.35, r, cx, cy);
      r = cam.k;                                       // the outline follows the zoom
      var P = function (q) { return cam.p(q); };
      var point = function (c, u, v, l) {
        var t = l * Math.sqrt(Math.max(0, 1 - u * u - v * v));
        return [u * c.a[0] + v * c.b[0] + t * c.n[0], u * c.a[1] + v * c.b[1] + t * c.n[1], u * c.a[2] + v * c.b[2] + t * c.n[2]];
      };
      // outline of the sphere and the axes
      var out = [];
      for (k = 0; k <= 72; k++) out.push([cx + r * Math.cos(TAU * k / 72), cy + r * Math.sin(TAU * k / 72)]);
      pen.line(out, C.muted, 1.2, null, 0.6);
      [[ex, 'x'], [ey, 'y'], [ez, 'z']].forEach(function (A) {
        var tip = [A[0][0] * 1.6, A[0][1] * 1.6, A[0][2] * 1.6], o = P([0, 0, 0]), T = P(tip);
        var d = Math.hypot(T[0] - o[0], T[1] - o[1]) || 1;
        pen.arrow(o, T, C.muted, 1.2, 0.7);
        pen.text(A[1], [T[0] + 12 * (T[0] - o[0]) / d, T[1] + 12 * (T[1] - o[1]) / d], C.muted, 14, 'center');
      });
      // one hemisphere: a polar grid of the disc, lifted by l
      function hemisphere(c, l, color, strong) {
        var R = 6, S = 28, quads = [];
        for (k = 0; k < R; k++) for (j = 0; j < S; j++) {
          var r0 = k / R, r1 = (k + 1) / R * 0.999, a0 = TAU * j / S, a1 = TAU * (j + 1) / S;
          var q = [point(c, r0 * Math.cos(a0), r0 * Math.sin(a0), l), point(c, r1 * Math.cos(a0), r1 * Math.sin(a0), l),
                   point(c, r1 * Math.cos(a1), r1 * Math.sin(a1), l), point(c, r0 * Math.cos(a1), r0 * Math.sin(a1), l)];
          var m = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2, (q[0][2] + q[2][2]) / 2];
          quads.push({ q: q, d: cam.depth(m) });
        }
        quads.sort(function (A, B) { return A.d - B.d; });
        quads.forEach(function (Q) {
          var front = Q.d > -0.05;
          pen.fill(Q.q.map(P), color, strong ? (front ? 0.2 : 0.08) : (front ? 0.08 : 0.03));
          if (strong) pen.line([P(Q.q[1]), P(Q.q[2])], color, 1, null, front ? 0.7 : 0.2);   // circles r = const
        });
        if (strong) for (j = 0; j < 12; j++) {                                                   // radial lines
          var line = [];
          for (k = 0; k <= 12; k++) { var rr = k / 12 * 0.999; line.push(point(c, rr * Math.cos(TAU * j / 12), rr * Math.sin(TAU * j / 12), l)); }
          var front2 = cam.depth(line[8]) > -0.05;
          pen.line(line.map(P), color, 1, null, front2 ? 0.7 : 0.2);
        }
      }
      var upto = done ? 6 : cur + 1;
      if (!done) for (i = 0; i <= cur; i++) hemisphere(charts[i], i === cur ? lift : 1, colors[i], i === cur);
      else {
        // the whole atlas: S^2 lightly filled, the boundaries of the W_i are the great circles z = 0, y = 0, x = 0
        pen.fill(out, C.blue, 0.06);
        [[ex, ey, 0], [ex, ez, 2], [ey, ez, 4]].forEach(function (g) {
          for (k = 0; k < 72; k++) {
            var a0 = TAU * k / 72, a1 = TAU * (k + 1) / 72;
            var A0 = [g[0][0] * Math.cos(a0) + g[1][0] * Math.sin(a0), g[0][1] * Math.cos(a0) + g[1][1] * Math.sin(a0), g[0][2] * Math.cos(a0) + g[1][2] * Math.sin(a0)];
            var A1 = [g[0][0] * Math.cos(a1) + g[1][0] * Math.sin(a1), g[0][1] * Math.cos(a1) + g[1][1] * Math.sin(a1), g[0][2] * Math.cos(a1) + g[1][2] * Math.sin(a1)];
            var mid = [(A0[0] + A1[0]) / 2, (A0[1] + A1[1]) / 2, (A0[2] + A1[2]) / 2];
            pen.line([P(A0), P(A1)], colors[g[2]], 2, null, cam.depth(mid) > 0 ? 0.9 : 0.25);
          }
        });
      }
      // a label at the pole of every chart added so far
      for (i = 0; i < upto; i++) {
        var n = charts[i].n, pole = P([n[0], n[1], n[2]]), back = cam.depth(n) < 0;
        if (!done && i === cur && lift < 0.6) continue;
        pen.dot(pole, colors[i], 3, back);
        pen.text('W_' + (i + 1), [pole[0] + 7, pole[1] - 9], colors[i], done || i === cur ? 16 : 14, 'left', false, true);
      }
      // the disc D on the left with the same grid
      var dx = w * 0.13, dy = h * 0.55, dr = Math.min(w * 0.1, h * 0.24), col = done ? C.muted : colors[cur];
      for (k = 1; k <= 6; k++) {
        var ring = [];
        for (j = 0; j <= 48; j++) ring.push([dx + dr * k / 6 * Math.cos(TAU * j / 48), dy + dr * k / 6 * Math.sin(TAU * j / 48)]);
        pen.line(ring, col, k === 6 ? 1.6 : 1, k === 6 ? [5, 4] : null, k === 6 ? 1 : 0.5);   // dashed: D is open
      }
      for (j = 0; j < 12; j++) pen.line([[dx, dy], [dx + dr * Math.cos(TAU * j / 12), dy + dr * Math.sin(TAU * j / 12)]], col, 1, null, 0.5);
      pen.fill((function () { var a = []; for (j = 0; j <= 48; j++) a.push([dx + dr * Math.cos(TAU * j / 48), dy + dr * Math.sin(TAU * j / 48)]); return a; })(), col, 0.1);
      pen.text('u', [dx + dr + 10, dy], C.muted, 14); pen.text('v', [dx, dy - dr - 10], C.muted, 14);
      pen.text('D ⊂ E^2', [dx, dy + dr + 20], C.ink, 15, 'center');
      if (!done) {
        var a0 = dx + dr + 10, a1 = cx - r - 10;
        if (a1 - a0 > 16) pen.arrow([a0, dy - 8], [a1, dy - 8], colors[cur], 2.2);
        pen.text('ψ_' + (cur + 1), [(a0 + a1) / 2, dy - 24], colors[cur], 17, 'center');
        pen.text('W_' + (cur + 1) + ' = {(x, y, z) ∈ S^2 | ' + charts[cur].set + '}', [14, 22], colors[cur], 15, 'left', false, true);
        pen.text('ψ_' + (cur + 1) + '(u, v) = ' + charts[cur].f, [14, 46], colors[cur], 15, 'left', false, true);
      } else {
        pen.text('S^2 = W_1 ∪ W_2 ∪ ⋯ ∪ W_6', [14, 22], C.ink, 15, 'left', false, true);
        var end = pen.text('{(ψ_i, W_i)}_{i=1,…,6}', [14, 46], C.ink, 15, 'left', false, true);
        pen.text(TR ? ' bir atlastır.' : ' is an atlas.', [end + 6, 46], C.ink, 15, 'left', true, true);
      }
      // the collection on the right grows chart by chart
      var lx = w - 14, ly = h * 0.2;
      pen.text(TR ? 'haritalar' : 'charts', [lx, ly], C.muted, 13, 'right', true);
      for (i = 0; i < upto; i++) {
        pen.text('(ψ_' + (i + 1) + ', W_' + (i + 1) + ')', [lx, ly + 24 * (i + 1)], colors[i], 15, 'right', false, !done && i === cur);
      }
    }
  };

  // ------------------------------------------------------------------ helpers for the newer pictures
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { return Math.sqrt(dot(a, a)); }
  function col(M, j) { return [M[0][j], M[1][j], M[2][j]]; }
  function mv(M, v) { return [dot(M[0], v), dot(M[1], v), dot(M[2], v)]; }
  function mm(A, B) {
    return [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]; }); });
  }
  function madd(A, B, k) { return [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return A[i][j] + k * B[i][j]; }); }); }
  function tr(M) { return [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]]; }
  function det3(M) { return dot(col(M, 0), cross(col(M, 1), col(M, 2))); }
  var I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  // [w]x : the skew-symmetric matrix with [w]x v = w x v
  function hat(w) { return [[0, -w[2], w[1]], [w[2], 0, -w[0]], [-w[1], w[0], 0]]; }
  // exp([w]x) by the Rodrigues formula
  function expm(w) {
    var a = norm(w), W = hat(w), A = a < 1e-8 ? 1 : Math.sin(a) / a, B = a < 1e-8 ? 0.5 : (1 - Math.cos(a)) / (a * a);
    return madd(madd(I3, W, A), mm(W, W), B);
  }
  function Rx(a) { var c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }
  function Ry(a) { var c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }
  function Rz(a) { var c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; }
  var DEG = Math.PI / 180;
  function euler(phi, theta, psi) { return mm(Rz(psi), mm(Ry(theta), Rx(phi))); }   // R = Rz(psi) Ry(theta) Rx(phi)
  // angle between two rotations (radians); also fine for nearly orthogonal matrices
  function angleBetween(A, B) {
    var M = mm(tr(A), B);
    return Math.acos(clamp((M[0][0] + M[1][1] + M[2][2] - 1) / 2, -1, 1));
  }
  function fix(x, d) {                                 // x with d decimals, Turkish decimal comma, true minus
    var s = x.toFixed(d);
    if (/^-0[.,]?0*$/.test(s)) s = s.slice(1);
    return (TR ? s.replace('.', ',') : s).replace('-', '−');
  }
  function pts2(f, n) { var a = []; for (var k = 0; k <= n; k++) a.push(f(k / n)); return a; }
  // a polyline in space; the parts behind the centre c are faint
  function line3(pen, cam, pts, color, width, c, front, back, dash) {
    for (var i = 0; i + 1 < pts.length; i++) {
      var m = [(pts[i][0] + pts[i + 1][0]) / 2 - c[0], (pts[i][1] + pts[i + 1][1]) / 2 - c[1], (pts[i][2] + pts[i + 1][2]) / 2 - c[2]];
      pen.line([cam.p(pts[i]), cam.p(pts[i + 1])], color, width, dash, cam.depth(m) >= 0 ? front : back);
    }
  }
  // a unit sphere at c: outline and a few circles, the back half faint
  function sphere(pen, cam, c, rings) {
    pen.line(pts2(function (u) { var o = cam.p(c); return [o[0] + cam.k * Math.cos(TAU * u), o[1] + cam.k * Math.sin(TAU * u)]; }, 72), C.muted, 1.1, null, 0.55);
    for (var k = 1; k < (rings || 0); k++) {
      var a = Math.PI * k / rings;
      line3(pen, cam, pts2(function (u) { return add(c, [Math.sin(a) * Math.cos(TAU * u), Math.sin(a) * Math.sin(TAU * u), Math.cos(a)]); }, 60), C.muted, 0.8, c, 0.4, 0.12);
      line3(pen, cam, pts2(function (u) { return add(c, [Math.sin(TAU * u) * Math.cos(a), Math.sin(TAU * u) * Math.sin(a), Math.cos(TAU * u)]); }, 60), C.muted, 0.8, c, 0.4, 0.12);
    }
  }
  // the axes of a frame M (its columns) from o: x, y, z in magenta, green, blue, as in the project figures
  function frame3(pen, cam, M, o, len, dashed, names) {
    var colors = [C.magenta, C.green, C.blue];
    for (var j = 0; j < 3; j++) {
      var tip = add(o, mul(col(M, j), len));
      if (dashed) pen.line([cam.p(o), cam.p(tip)], C.muted, 1.4, [5, 4], 0.8);
      else pen.arrow(cam.p(o), cam.p(tip), colors[j], 2.4);
      if (names) {
        var q = cam.p(add(o, mul(col(M, j), len * 1.14)));
        pen.text(names[j], q, dashed ? C.muted : colors[j], 14, 'center');
      }
    }
  }
  // a small airplane (the same shape as in the slides), nose along the body x-axis; M need not be a rotation
  var PLANE = {
    body: [[0.60, 0, 0], [0.42, 0.06, 0], [-0.45, 0.04, 0], [-0.45, -0.04, 0], [0.42, -0.06, 0]],
    wing: [[0.18, 0.05, 0], [-0.10, 0.50, 0], [-0.22, 0.50, 0], [-0.12, 0.05, 0]],
    tail: [[-0.32, 0.04, 0], [-0.44, 0.20, 0], [-0.52, 0.20, 0], [-0.46, 0.04, 0]],
    fin: [[-0.28, 0, 0.02], [-0.46, 0, 0.24], [-0.54, 0, 0.24], [-0.48, 0, 0.02]]
  };
  function airplane(pen, cam, M, o, size) {
    var flip = function (p) { return p.map(function (q) { return [q[0], -q[1], q[2]]; }); };
    var parts = [[PLANE.wing, 0.45], [flip(PLANE.wing), 0.45], [PLANE.tail, 0.45], [flip(PLANE.tail), 0.45], [PLANE.body, 0.8], [PLANE.fin, 0.6]];
    parts = parts.map(function (part) {
      var q = part[0].map(function (v) { return add(o, mul(mv(M, v), size)); });
      var m = q.reduce(add, [0, 0, 0]);
      return { q: q, d: cam.depth(mul(m, 1 / q.length)), a: part[1] };
    }).sort(function (A, B) { return A.d - B.d; });
    parts.forEach(function (part) {
      var flat = part.q.map(function (v) { return cam.p(v); });
      pen.fill(flat, C.ink, part.a * 0.55);
      pen.line(flat.concat([flat[0]]), C.ink, 0.8, null, 0.5);
    });
  }
  // a matrix of strings with brackets, centred on the height y; returns the right end
  Pen.prototype.matrix = function (rows, x, y, color, size) {
    var c = this.ctx, fs = (size || 13) * this.f, widths = [0, 0, 0], i, j;
    c.save(); c.font = Math.round(fs) + 'px KaTeX_Main, "Times New Roman", serif';
    for (i = 0; i < rows.length; i++) for (j = 0; j < rows[i].length; j++) widths[j] = Math.max(widths[j], c.measureText(rows[i][j]).width);
    var gap = fs * 0.9, lh = fs * 1.3, H = lh * rows.length, W = widths[0] + widths[1] + widths[2] + 2 * gap, top = y - H / 2;
    c.fillStyle = color || C.ink; c.strokeStyle = color || C.ink; c.lineWidth = 1.2; c.textBaseline = 'middle'; c.textAlign = 'right';
    c.beginPath(); c.moveTo(x + 5, top); c.lineTo(x, top); c.lineTo(x, top + H); c.lineTo(x + 5, top + H);
    c.moveTo(x + W + 11, top); c.lineTo(x + W + 16, top); c.lineTo(x + W + 16, top + H); c.lineTo(x + W + 11, top + H); c.stroke();
    for (i = 0; i < rows.length; i++) {
      var xx = x + 8;
      for (j = 0; j < rows[i].length; j++) { xx += widths[j]; c.fillText(rows[i][j], xx, top + lh * (i + 0.5)); xx += gap; }
    }
    c.restore();
    return x + W + 16;
  };
  // project data (solver output, assets/project/project_data.js): only on the project page
  function data() { return window.PROJECT_DATA; }
  function noData(pen) { pen.text(TR ? 'Veri yüklenemedi.' : 'The data could not be loaded.', [pen.w / 2, pen.h / 2], C.muted, 15, 'center', true); }

  // ================================================================== lecture notes and exercises

  // an open ball is an open set: around every y in B(x, r) the ball of radius r - d(x, y) stays inside
  ANIMS.yuvar = {
    ratio: 0.46, seconds: 16, still: 0.2,
    label: ['açık yuvarın her noktasının etrafında daha küçük bir yuvar vardır', 'every point of an open ball has a smaller ball around it'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, sc = Math.min(w / 6.4, h / 3.9), cx = w * 0.7, cy = h * 0.52, r = 1.6;
      var P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; };
      var ring = function (c, rad) { return pts2(function (u) { return P([c[0] + rad * Math.cos(TAU * u), c[1] + rad * Math.sin(TAU * u)]); }, 80); };
      var big = ring([0, 0], r);
      pen.fill(big, C.blue, 0.1); pen.line(big, C.blue, 1.6, [6, 5]);                     // dashed: the boundary is not in the ball
      pen.text('B(x, r)', P([-1.25, 1.35]), C.blue, 15, 'center', false, true);
      // y walks inside the ball, sometimes close to the boundary
      var a = TAU * s, y = [1.25 * Math.cos(a) * (0.75 + 0.25 * Math.cos(3 * a)), 1.1 * Math.sin(2 * a) * 0.9];
      var dxy = Math.hypot(y[0], y[1]), e = r - dxy;
      var small = ring(y, e);
      pen.fill(small, C.orange, 0.16); pen.line(small, C.orange, 1.6, [4, 4]);
      // the radius of the big ball through y: d(x, y) + ε = r
      var dir = dxy > 1e-6 ? [y[0] / dxy, y[1] / dxy] : [1, 0], edge = [r * dir[0], r * dir[1]];
      pen.line([P([0, 0]), P(y)], C.ink, 1.4);
      pen.line([P(y), P(edge)], C.green, 2.6);
      // a point z of the small ball: d(x, z) <= d(x, y) + d(y, z) < r
      var b = a * 3 + 1, z = [y[0] + 0.7 * e * Math.cos(b), y[1] + 0.7 * e * Math.sin(b)];
      pen.line([P(y), P(z)], C.orange, 1.2, [3, 3]); pen.line([P([0, 0]), P(z)], C.violet, 1.2, [3, 3]);
      pen.dot(P(z), C.violet, 3.6); pen.text('z', [P(z)[0] + 7, P(z)[1] - 6], C.violet, 15);
      pen.dot(P([0, 0]), C.blue, 4.5); pen.text('x', [P([0, 0])[0], P([0, 0])[1] + 18], C.blue, 16, 'center');
      pen.dot(P(y), C.orange, 4.5); pen.text('y', [P(y)[0] - 7, P(y)[1] - 8], C.orange, 16, 'right');
      pen.text('r = ' + fix(r, 2) + ',   d(x, y) = ' + fix(dxy, 2), [14, 22], C.ink, 15, 'left', false, true);
      pen.text('ε = r − d(x, y) = ' + fix(e, 2), [14, 46], C.green, 15, 'left', false, true);
      pen.text('z ∈ B(y, ε):', [14, 76], C.violet, 15, 'left', false, true);
      pen.text('d(x, z) ≤ d(x, y) + d(y, z)', [14, 100], C.ink, 15, 'left', false, true);
      pen.text('< d(x, y) + ε = r', [44, 124], C.ink, 15, 'left', false, true);
      pen.text(TR ? 'B(y, ε) ⊂ B(x, r)  ⇒  açık küme' : 'B(y, ε) ⊂ B(x, r)  ⇒  open set', [14, h - 16], C.muted, 14, 'left', true, true);
    }
  };

  // a homeomorphism: the circle is pushed along the rays onto the square, f(p) = p / |p|_inf
  ANIMS.homeo = {
    ratio: 0.46, seconds: 12, still: 0.5,
    label: ['çemberden kareye homeomorfizm', 'a homeomorphism from the circle to the square'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, sc = Math.min(w / 6, h / 3.0), cx = w * 0.68, cy = h * 0.52, k;
      var P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; };
      var circle = function (u) { return [Math.cos(TAU * u), Math.sin(TAU * u)]; };
      var square = function (u) { var c = circle(u), m = Math.max(Math.abs(c[0]), Math.abs(c[1])); return [c[0] / m, c[1] / m]; };
      var t = ease(2.2 * (0.5 - Math.abs(s - 0.5)) - 0.05);                 // 0 -> 1 -> 0, with a short rest at both ends
      var at = function (u) { var a = circle(u), b = square(u); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
      pen.line(pts2(function (u) { return P(circle(u)); }, 120), C.blue, 1, [4, 4], 0.45);
      pen.line(pts2(function (u) { return P(square(u)); }, 120), C.orange, 1, [4, 4], 0.45);
      for (k = 0; k < 16; k++) pen.line([P([0, 0]), P(square(k / 16))], C.line, 0.8, null, 0.6);   // the rays
      pen.line(pts2(function (u) { return P(at(u)); }, 200), C.ink, 2.4);
      var colors = [C.blue, C.orange, C.green, C.magenta, C.violet];
      for (k = 0; k < 10; k++) pen.dot(P(at(k / 10 + 0.03)), colors[k % 5], 4.2);       // the same points all the time
      pen.dot(P([0, 0]), C.muted, 2.5);
      pen.text('S^1', P([-0.75, 0.82]), C.blue, 15, 'center');
      pen.text(TR ? 'kare' : 'square', P([1.25, 1.15]), C.orange, 14, 'center', true);
      pen.text('f(p) = p / max(|p_1|, |p_2|)', [14, 22], C.ink, 15, 'left', false, true);
      pen.text('f^{−1}(q) = q / ‖q‖', [14, 46], C.ink, 15, 'left', false, true);
      pen.text(TR ? '1–1, örten, sürekli, tersi sürekli' : 'one-to-one, onto, continuous,', [14, 76], C.green, 14, 'left', true, true);
      if (!TR) pen.text('continuous inverse', [14, 98], C.green, 14, 'left', true, true);
      pen.text(TR ? 'köşeli, ama topolojik olarak çemberle aynı' : 'it has corners, yet topologically it is the circle', [14, h - 16], C.muted, 13, 'left', true, true);
    }
  };

  // the derivative map of the polar map F(r, theta) = (r cos theta, r sin theta): the basis vectors
  // d/dr and d/dtheta at p go to the columns of J(F, p); a vector v_p goes to J(F, p) v_p
  ANIMS.turev = {
    ratio: 0.56, seconds: 18, still: 0.15,
    label: ['kutupsal dönüşümün türev dönüşümü', 'the derivative map of the polar map'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, PI = Math.PI;
      var s1 = Math.min(w * 0.36 / 1.75, h * 0.56 / 1.75), x1 = w * 0.04, y1 = h * 0.70;
      var L = function (q) { return [x1 + s1 * (q[0] - 0.3), y1 - s1 * q[1]]; };          // (r, theta) plane
      var s2 = Math.min(w * 0.42 / 2.15, h * 0.8 / 2.15), x2 = w * 0.53, y2 = h * 0.92;
      var F = function (q) { return [q[0] * Math.cos(q[1]), q[0] * Math.sin(q[1])]; };
      var R = function (q) { return [x2 + s2 * q[0], y2 - s2 * q[1]]; };                   // (x, y) plane
      for (k = 0; k <= 6; k++) {                                                            // the grid and its image
        var r = 0.5 + 0.25 * k, th = PI / 2 * k / 6;
        pen.line([L([r, 0]), L([r, PI / 2])], C.line, 1); pen.line([L([0.5, th]), L([2, th])], C.line, 1);
        pen.line(pts2(function (u) { return R(F([r, PI / 2 * u])); }, 40), C.line, 1);
        pen.line([R(F([0.5, th])), R(F([2, th]))], C.line, 1);
      }
      pen.text('r', [L([2, 0])[0] + 8, L([2, 0])[1] + 4], C.muted, 15);
      pen.text('θ', [L([0.5, PI / 2])[0] - 6, L([0.5, PI / 2])[1] - 8], C.muted, 15, 'right');
      pen.text('x', [R([2.1, 0])[0], R([2.1, 0])[1] - 6], C.muted, 15);
      pen.text('y', [R([0, 2.1])[0] + 8, R([0, 2.1])[1] + 6], C.muted, 15);
      // F carries the left picture to the right one
      var mid = [(L([2, 1.2])[0] + R([0.15, 1.6])[0]) / 2, L([2, 1.2])[1]];
      pen.arrow([mid[0] - 22, mid[1]], [mid[0] + 22, mid[1]], C.muted, 1.6);
      pen.text('F', [mid[0], mid[1] - 10], C.muted, 16, 'center');
      // the point p and a vector v_p that turns slowly
      var p = [1.25 + 0.4 * Math.sin(TAU * s), 0.78 + 0.3 * Math.sin(TAU * 2 * s + 1)], a = TAU * 3 * s, e = 0.32;
      var v = [e * Math.cos(a), e * Math.sin(a)], c = Math.cos(p[1]), sn = Math.sin(p[1]);
      var J = function (q) { return [c * q[0] - p[0] * sn * q[1], sn * q[0] + p[0] * c * q[1]]; };
      var plus = function (A, B) { return [A[0] + B[0], A[1] + B[1]]; };
      // the curve gamma(t) = p + t v and its image F(gamma(t)): the image is curved, its velocity at t = 0 is J v
      pen.line(pts2(function (u) { var t = 2 * u - 1; return L(plus(p, [t * v[0], t * v[1]])); }, 2), C.green, 1.2, [4, 4]);
      pen.line(pts2(function (u) { var t = 2 * u - 1; return R(F(plus(p, [t * v[0], t * v[1]]))); }, 40), C.green, 1.2, [4, 4]);
      var Fp = F(p);
      [[[e, 0], C.blue], [[0, e], C.orange], [v, C.green]].forEach(function (b) {
        pen.arrow(L(p), L(plus(p, b[0])), b[1], 2.4);
        pen.arrow(R(Fp), R(plus(Fp, J(b[0]))), b[1], 2.4);
      });
      pen.dot(L(p), C.ink, 4); pen.dot(R(Fp), C.ink, 4);
      pen.text('p', [L(p)[0] - 7, L(p)[1] + 15], C.ink, 15, 'right');
      pen.text('F(p)', [R(Fp)[0] - 7, R(Fp)[1] + 15], C.ink, 15, 'right');
      pen.text('∂/∂r', L(plus(p, [e + 0.12, -0.06])), C.blue, 14, 'left', false, true);
      pen.text('∂/∂θ', L(plus(p, [0.03, e + 0.1])), C.orange, 14, 'left', false, true);
      pen.text('v_p', L(plus(p, [v[0] * 1.35, v[1] * 1.35])), C.green, 14, 'center', false, true);
      pen.text('F_*(v_p)', R(plus(Fp, J([v[0] * 1.5, v[1] * 1.5]))), C.green, 14, 'center', false, true);
      // the matrix with the numbers of this moment
      pen.text('F(r, θ) = (r cos θ, r sin θ)', [14, 22], C.ink, 15, 'left', false, true);
      var y = h - 34, xm = pen.text('J(F, p) =', [14, y], C.ink, 15, 'left', false, true);
      xm = pen.matrix([[fix(c, 2), fix(-p[0] * sn, 2)], [fix(sn, 2), fix(p[0] * c, 2)]], xm + 8, y, C.ink, 14);
      pen.text(TR ? '1. sütun = F_*(∂/∂r),  2. sütun = F_*(∂/∂θ)' : 'column 1 = F_*(∂/∂r),  column 2 = F_*(∂/∂θ)', [xm + 14, y], C.muted, 13, 'left', false, true);
    }
  };

  // the bracket of u = x d/dx + y d/dz and v = y d/dy as a gap: flow along u, v, -u, -v for the time h.
  // The loop does not close; the gap is (0, 0, h(1 - e^h)) and gap / h^2 -> -y = -1, the z-part of [u, v] = -y d/dz at p = (1, 1, 0)
  ANIMS.lieakis = {
    ratio: 0.6, seconds: 24, turn: true, still: 0.3,
    label: ['Lie parantezi: dört akış adımından sonra kalan açık', 'the Lie bracket: the gap left after four flow steps'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, HS = [0.7, 0.5, 0.3];
      var round = Math.min(2, Math.floor(s * 3)), f = s * 3 - round, hh = HS[round], E = Math.exp(hh);
      var cam0 = pen.camera(-0.55, 0.3, Math.min(w / 5.6, h / 3.0), w * 0.6, h * 0.5);
      var cam = { p: function (q) { return cam0.p(sub(q, [1.2, 1.2, 0])); } };          // the scene around (1.2, 1.2, 0)
      // axes
      [[[2.4, 0, 0], 'x'], [[0, 2.4, 0], 'y'], [[0, 0, 1.1], 'z']].forEach(function (A) {
        pen.line([cam.p([0, 0, 0]), cam.p(A[0])], C.line, 1);
        pen.text(A[1], cam.p(mul(A[0], 1.07)), C.muted, 14, 'center');
      });
      pen.line([cam.p([0, 0, 0]), cam.p([0, 0, -0.9])], C.line, 1);
      // the four legs: t in [0, h]
      var legs = [
        function (t) { return [Math.exp(t), 1, t]; },                         // flow of u
        function (t) { return [E, Math.exp(t), hh]; },                        // flow of v
        function (t) { return [E * Math.exp(-t), E, hh - E * t]; },           // flow of u backwards (y = e^h now)
        function (t) { return [1, E * Math.exp(-t), hh - E * hh]; }          // flow of v backwards
      ];
      var names = ['φ^u_h', 'φ^v_h', 'φ^u_{−h}', 'φ^v_{−h}'], colors = [C.blue, C.orange, C.blue, C.orange];
      var g = Math.min(4, f / 0.18), now = null;                              // legs done, then a rest
      for (k = 0; k < 4 && k < g; k++) {
        var part = Math.min(1, g - k), leg = legs[k];
        var P = pts2(function (u) { return leg(u * part * hh); }, 30);
        pen.line(P.map(function (q) { return cam.p(q); }), colors[k], 2.6, k > 1 ? [6, 4] : null);
        now = P[P.length - 1];
        if (part === 1) {
          var m = leg(hh / 2);
          pen.text(names[k], cam.p(add(m, [0, 0, 0.16])), colors[k], 14, 'center', false, true);
        }
      }
      var p0 = [1, 1, 0], end = [1, 1, hh * (1 - E)];
      pen.dot(cam.p(p0), C.ink, 4.5); pen.text('p', [cam.p(p0)[0] - 8, cam.p(p0)[1] + 4], C.ink, 16, 'right');
      if (now) pen.dot(cam.p(now), C.ink, 4, true);
      // the field [u, v] = -y d/dz at p, times h^2, and the gap itself
      pen.arrow(cam.p(p0), cam.p([1, 1, -hh * hh]), C.green, 1.6, 0.8);
      pen.text('h^2 [u, v]_p', cam.p([1.08, 1, -hh * hh * 0.5]), C.green, 13, 'left', false, true);
      var done = g >= 4;
      if (done) {
        pen.line([cam.p(p0), cam.p(end)], C.magenta, 3);
        pen.dot(cam.p(end), C.magenta, 4.5);
      }
      pen.text('u = x ∂/∂x + y ∂/∂z,   v = y ∂/∂y', [14, 22], C.ink, 15, 'left', false, true);
      pen.text('[u, v] = −y ∂/∂z', [14, 46], C.green, 15, 'left', false, true);
      pen.text('p = (1, 1, 0)', [14, 70], C.ink, 15, 'left', false, true);
      for (k = 0; k <= round; k++) {                                             // the table grows round by round
        var H = HS[k], gap = H * (1 - Math.exp(H)), show = k < round || done;
        var line = 'h = ' + fix(H, 1) + ':   ' + (TR ? 'açık' : 'gap') + ' = ' + (show ? fix(gap, 3) : '…') +
                   (show ? ',   ' + (TR ? 'açık' : 'gap') + ' / h^2 = ' + fix(gap / (H * H), 2) : '');
        pen.text(line, [14, h - 82 + 24 * k], k === round ? C.magenta : C.muted, 14, 'left', false, true);
      }
      pen.text('h → 0:  ' + (TR ? 'açık' : 'gap') + ' / h^2 → −y = −1', [w - 12, h - 16], C.ink, 14, 'right', false, true);
    }
  };

  // E^2 is torsion free: for X = x d/dx + d/dy, Y = xy d/dx + y^2 d/dy the three vectors
  // nabla_Y X, [X, Y] and nabla_X Y close a triangle at every point, i.e. T(X, Y) = 0
  ANIMS.torsiyon = {
    ratio: 0.62, seconds: 18, still: 0.1,
    label: ['torsiyonsuzluk: kapanan vektör üçgeni', 'torsion free: a vector triangle that closes'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, sc = Math.min(w * 0.5 / 2.6, h * 0.84 / 2.55), i, j;
      var cx = w * 0.47, cy = h * 0.08;
      var P = function (q) { return [cx + sc * (q[0] + 0.2), cy - sc * (q[1] - 0.7)]; };
      var Xf = function (x, y) { return [x, 1]; }, Yf = function (x, y) { return [x * y, y * y]; };
      // the two fields, faint
      for (i = 0; i <= 4; i++) for (j = 0; j <= 4; j++) {
        var x = -0.1 + 0.55 * i, y = -1.4 + 0.5 * j, a = Xf(x, y), b = Yf(x, y), k = 0.09;
        pen.arrow(P([x, y]), P([x + k * a[0], y + k * a[1]]), C.violet, 1, 0.3);
        pen.arrow(P([x, y]), P([x + k * b[0], y + k * b[1]]), C.muted, 1, 0.3);
      }
      pen.line([P([-0.2, 0]), P([2.3, 0])], C.line, 1); pen.line([P([0, -1.5]), P([0, 0.7])], C.line, 1);
      pen.text('x', [P([2.3, 0])[0] - 4, P([2.3, 0])[1] + 14], C.muted, 14);
      pen.text('y', [P([0, 0.7])[0] + 8, P([0, 0.7])[1] + 4], C.muted, 14);
      // the point p walks on an ellipse
      var t = TAU * s, p = [1.05 + 0.6 * Math.cos(t), -0.55 + 0.4 * Math.sin(t)], x0 = p[0], y0 = p[1];
      var nXY = [x0 * y0 + x0, 2 * y0], nYX = [x0 * y0, 0], br = [x0, 2 * y0], L = 0.42;
      var tip = function (v) { return [p[0] + L * v[0], p[1] + L * v[1]]; };
      var mid = tip(nYX);
      pen.arrow(P(p), P(tip(nXY)), C.blue, 2.6);
      pen.arrow(P(p), P(mid), C.orange, 2.6);
      pen.arrow(P(mid), P([mid[0] + L * br[0], mid[1] + L * br[1]]), C.green, 2.6);
      pen.dot(P(p), C.ink, 4.5); pen.text('p', [P(p)[0] - 8, P(p)[1] - 8], C.ink, 16, 'right');
      // the words of the picture
      var row = function (str, y, color) { pen.text(str, [14, y], color, 15, 'left', false, true); };
      row('X = x ∂/∂x + ∂/∂y', 22, C.violet);
      row('Y = xy ∂/∂x + y^2 ∂/∂y', 46, C.muted);
      row('p = ' + point([+x0.toFixed(2), +y0.toFixed(2)]), 76, C.ink);
      row('∇_X Y = ' + point([+nXY[0].toFixed(2), +nXY[1].toFixed(2)]), 106, C.blue);
      row('∇_Y X = ' + point([+nYX[0].toFixed(2), 0]), 130, C.orange);
      row('[X, Y] = ' + point([+br[0].toFixed(2), +br[1].toFixed(2)]), 154, C.green);
      row('T(X, Y) = ∇_X Y − ∇_Y X − [X, Y] = 0', h - 16, C.ink);
    }
  };

  // the pullback of a 1-form by the polar map: the lines x = c (the 1-form dx) are pulled back to the
  // curves r cos(theta) = c (the 1-form F*dx = d(x o F)); (F*dx)(v_p) = dx(F_* v_p). Second half: dy.
  ANIMS.geri = {
    ratio: 0.56, seconds: 24, still: 0.2,
    label: ['bir 1-formun geri çekilmesi (pullback)', 'the pullback of a 1-form'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, PI = Math.PI, second = s >= 0.5, q = second ? s - 0.5 : s;
      var s1 = Math.min(w * 0.36 / 1.75, h * 0.56 / 1.75), x1 = w * 0.04, y1 = h * 0.74;
      var L = function (a) { return [x1 + s1 * (a[0] - 0.3), y1 - s1 * a[1]]; };            // (r, theta) plane
      var s2 = Math.min(w * 0.42 / 2.15, h * 0.8 / 2.15), x2 = w * 0.53, y2 = h * 0.92;
      var F = function (a) { return [a[0] * Math.cos(a[1]), a[0] * Math.sin(a[1])]; };
      var R = function (a) { return [x2 + s2 * a[0], y2 - s2 * a[1]]; };                      // (x, y) plane
      var col = second ? C.orange : C.blue, name = second ? 'dy' : 'dx', coord = second ? 'y' : 'x';
      // the domain: 0.5 <= r <= 2, 0 <= theta <= pi/2, and its image (a quarter ring)
      pen.line([L([0.5, 0]), L([2, 0]), L([2, PI / 2]), L([0.5, PI / 2]), L([0.5, 0])], C.line, 1);
      pen.line(pts2(function (u) { return R(F([2, PI / 2 * u])); }, 40).concat(pts2(function (u) { return R(F([0.5, PI / 2 * (1 - u)])); }, 20), [R([2, 0])]), C.line, 1);
      pen.text('r', [L([2, 0])[0] + 8, L([2, 0])[1] + 4], C.muted, 15);
      pen.text('θ', [L([0.5, PI / 2])[0] - 6, L([0.5, PI / 2])[1] - 8], C.muted, 15, 'right');
      pen.text('x', [R([2.1, 0])[0], R([2.1, 0])[1] - 6], C.muted, 15);
      pen.text('y', [R([0, 2.1])[0] + 8, R([0, 2.1])[1] + 6], C.muted, 15);
      // the level lines of the coordinate (= the 1-form) inside the ring, and the same sets on the left
      var g = function (a) { var f = F(a); return second ? f[1] : f[0]; };                     // x o F or y o F
      for (k = 1; k <= 7; k++) {
        var c = 0.25 * k, left = [], right = [];
        for (var i = 0; i <= 80; i++) {
          var th = PI / 2 * i / 80, r = c / (second ? Math.sin(th) : Math.cos(th));
          if (r >= 0.5 && r <= 2 && isFinite(r)) { left.push(L([r, th])); right.push(R(F([r, th]))); }
          else if (left.length) break;
        }
        if (left.length > 1) { pen.line(left, col, 1.4, null, 0.75); pen.line(right, col, 1.4, null, 0.75); }
      }
      var mid = [(L([2, 1.2])[0] + R([0.15, 1.6])[0]) / 2, L([2, 1.2])[1]];
      pen.arrow([mid[0] + 22, mid[1]], [mid[0] - 22, mid[1]], col, 1.6);                         // pulled back: from right to left
      pen.text('F^*', [mid[0], mid[1] - 10], col, 16, 'center');
      // a point and a turning vector
      var p = [1.3 + 0.35 * Math.sin(TAU * 2 * q), 0.8 + 0.3 * Math.cos(TAU * 2 * q)], a = TAU * 4 * q, e = 0.3;
      var v = [e * Math.cos(a), e * Math.sin(a)], cs = Math.cos(p[1]), sn = Math.sin(p[1]);
      var Fv = [cs * v[0] - p[0] * sn * v[1], sn * v[0] + p[0] * cs * v[1]], Fp = F(p);
      pen.arrow(L(p), L([p[0] + v[0], p[1] + v[1]]), C.green, 2.4);
      pen.arrow(R(Fp), R([Fp[0] + Fv[0], Fp[1] + Fv[1]]), C.green, 2.4);
      pen.dot(L(p), C.ink, 4); pen.dot(R(Fp), C.ink, 4);
      pen.text('v_p', L([p[0] + v[0] * 1.4, p[1] + v[1] * 1.4]), C.green, 14, 'center', false, true);
      pen.text('F_*(v_p)', R([Fp[0] + Fv[0] * 1.5, Fp[1] + Fv[1] * 1.5]), C.green, 14, 'center', false, true);
      // the two numbers are the same
      var vr = v[0], vt = v[1], lhs = second ? sn * vr + p[0] * cs * vt : cs * vr - p[0] * sn * vt, rhs = second ? Fv[1] : Fv[0];
      pen.text(second ? 'F^*dy = d(r sin θ) = sin θ dr + r cos θ dθ' : 'F^*dx = d(r cos θ) = cos θ dr − r sin θ dθ', [14, 22], col, 15, 'left', false, true);
      pen.text('(F^*' + name + ')(v_p) = ' + fix(lhs, 3), [14, h - 40], C.ink, 15, 'left', false, true);
      pen.text(name + '(F_*v_p) = ' + fix(rhs, 3), [w - 12, h - 40], C.ink, 15, 'right', false, true);
      pen.text(TR ? 'eşit: ' + coord + ' = sabit çizgileri ↔ ' + coord + '∘F = sabit eğrileri' : 'equal: lines ' + coord + ' = const ↔ curves ' + coord + '∘F = const',
               [14, h - 14], C.muted, 13, 'left', true, true);
    }
  };

  // the first Bianchi identity on the unit sphere (an extra picture): there R(X, Y)Z = <Y, Z>X - <X, Z>Y.
  // X, Y, Z turn in the tangent plane T_pS^2; the three terms placed end to end always close a triangle
  ANIMS.bianchi = {
    ratio: 0.56, seconds: 24, still: 0.13,
    label: ['birinci Bianchi özdeşliği: kapanan üçgen', 'the first Bianchi identity: a triangle that closes'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k;
      var dot2 = function (a, b) { return a[0] * b[0] + a[1] * b[1]; };
      var lin = function (a, A, b, B) { return [a * A[0] + b * B[0], a * A[1] + b * B[1]]; };
      var Rm = function (A, B, Cv) { return lin(dot2(B, Cv), A, -dot2(A, Cv), B); };         // R(A, B)C on the unit sphere
      var t = TAU * s;
      var X = [Math.cos(t), Math.sin(t)].map(function (z) { return z * (1 + 0.15 * Math.sin(2 * t)); });
      var Y = [Math.cos(-2 * t + 1.9), Math.sin(-2 * t + 1.9)].map(function (z) { return z * 0.95; });
      var Z = [Math.cos(3 * t + 3.8), Math.sin(3 * t + 3.8)].map(function (z) { return z * (1.05 + 0.15 * Math.cos(t)); });
      var T1 = Rm(X, Y, Z), T2 = Rm(Y, Z, X), T3 = Rm(Z, X, Y);
      // left: a small sphere with the tangent plane at p (north pole), then the plane itself with X, Y, Z
      var cam = pen.camera(0.3, 0.35, Math.min(w, h) * 0.12, w * 0.12, h * 0.5);
      sphere(pen, cam, [0, 0, 0], 3);
      var sq = [[-0.8, -0.8, 1], [0.8, -0.8, 1], [0.8, 0.8, 1], [-0.8, 0.8, 1], [-0.8, -0.8, 1]];
      pen.fill(sq.map(function (v) { return cam.p(v); }), C.blue, 0.12); pen.line(sq.map(function (v) { return cam.p(v); }), C.blue, 1);
      pen.dot(cam.p([0, 0, 1]), C.ink, 3.5); pen.text('p', [cam.p([0, 0, 1])[0] + 6, cam.p([0, 0, 1])[1] - 6], C.ink, 14);
      pen.text('T_pS^2', [cam.p([0.8, 0.8, 1])[0] + 4, cam.p([0.8, 0.8, 1])[1] - 4], C.blue, 13);
      var sa = Math.min(w * 0.11, h * 0.2), ca = [w * 0.37, h * 0.5];
      var A = function (v) { return [ca[0] + sa * v[0], ca[1] - sa * v[1]]; };
      pen.line([A([-1.5, 0]), A([1.5, 0])], C.line, 1); pen.line([A([0, -1.5]), A([0, 1.5])], C.line, 1);
      [[X, 'X', C.magenta], [Y, 'Y', C.violet], [Z, 'Z', C.muted]].forEach(function (b) {
        pen.arrow(A([0, 0]), A(b[0]), b[2], 2.2);
        pen.text(b[1], A([b[0][0] * 1.22, b[0][1] * 1.22]), b[2], 15, 'center');
      });
      // right: the three terms end to end
      // the triangle is drawn as large as it fits, centred in the right part
      var c1 = T1, c2 = [T1[0] + T2[0], T1[1] + T2[1]], xs = [0, c1[0], c2[0]], ys = [0, c1[1], c2[1]];
      var bw = Math.max.apply(null, xs) - Math.min.apply(null, xs), bh = Math.max.apply(null, ys) - Math.min.apply(null, ys);
      var sb = Math.min(w * 0.26 / Math.max(bw, 0.8), h * 0.5 / Math.max(bh, 0.8)), o = [0, 0];
      var mx = (Math.max.apply(null, xs) + Math.min.apply(null, xs)) / 2, my = (Math.max.apply(null, ys) + Math.min.apply(null, ys)) / 2;
      var cb = [w * 0.78, h * 0.55];
      var B = function (v) { return [cb[0] + sb * (v[0] - mx), cb[1] - sb * (v[1] - my)]; };
      var terms = [[T1, 'R(X, Y)Z', C.blue], [T2, 'R(Y, Z)X', C.orange], [T3, 'R(Z, X)Y', C.green]];
      terms.forEach(function (T) {
        var next = [o[0] + T[0][0], o[1] + T[0][1]];
        pen.arrow(B(o), B(next), T[2], 2.6);
        o = next;
      });
      pen.dot(B([0, 0]), C.ink, 4);
      if (w > 520) pen.text(TR ? 'uç uca eklenir, kapanır' : 'end to end: it closes', [cb[0], h * 0.2], C.muted, 13, 'center', true, true);
      var sum = [T1[0] + T2[0] + T3[0], T1[1] + T2[1] + T3[1]];
      for (k = 0; k < 3; k++) pen.text(terms[k][1] + ' = ' + point([+terms[k][0][0].toFixed(2), +terms[k][0][1].toFixed(2)]), [w - 12, 22 + 24 * k], terms[k][2], 14, 'right', false, true);
      pen.text((TR ? 'toplam = ' : 'sum = ') + point([+sum[0].toFixed(2) || 0, +sum[1].toFixed(2) || 0]), [w - 12, h - 16], C.ink, 15, 'right', true, true);
      pen.text('R(X, Y)Z = ⟨Y, Z⟩X − ⟨X, Z⟩Y', [14, 22], C.ink, 15, 'left', false, true);
      pen.text(TR ? '(birim küre, ek görsel)' : '(unit sphere, extra picture)', [14, 46], C.muted, 13, 'left', true, true);
    }
  };

  // every metric space is Hausdorff: the balls of radius d(p,q)/2 do not meet
  ANIMS.hausdorff = {
    ratio: 0.46, seconds: 12, still: 0.25,
    label: ['metrik uzayda iki noktayı ayıran yuvarlar', 'balls that separate two points of a metric space'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, sc = Math.min(w / 8.4, h / 3.5), cx = w * 0.62, cy = h * 0.56;
      var P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; };
      var blob = pts2(function (u) { return P([2.75 * Math.cos(TAU * u), 1.4 * Math.sin(TAU * u)]); }, 90);
      pen.fill(blob, C.panel, 1); pen.line(blob, C.muted, 1.2);
      pen.text('X', P([2.45, 1.2]), C.muted, 17);
      var p = [-0.9, -0.15], d = 0.3 + 1.8 * (0.5 + 0.5 * Math.cos(TAU * s)), a = 0.35 * Math.sin(TAU * s);
      var q = [p[0] + d * Math.cos(a), p[1] + d * Math.sin(a)], r = d / 2, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      [[p, C.blue, 'B(p, r)'], [q, C.orange, 'B(q, r)']].forEach(function (b, i) {
        var ring = pts2(function (u) { return P([b[0][0] + r * Math.cos(TAU * u), b[0][1] + r * Math.sin(TAU * u)]); }, 60);
        pen.fill(ring, b[1], 0.14); pen.line(ring, b[1], 1.6, [5, 4]);                  // dashed: an open ball
        var lab = P([b[0][0] + (i ? 0.25 : -0.25) * r, b[0][1] + r + 0.12]);
        pen.text(b[2], lab, b[1], 14, 'center', false, true);
      });
      pen.line([P(p), P(q)], C.ink, 1.2);
      pen.dot(P(p), C.blue, 4.5); pen.text('p', [P(p)[0] - 6, P(p)[1] + 14], C.blue, 16, 'right');
      pen.dot(P(q), C.orange, 4.5); pen.text('q', [P(q)[0] + 6, P(q)[1] + 14], C.orange, 16);
      pen.dot(P(m), C.ink, 3.5, true);                                                     // on both boundaries, in neither ball
      pen.text('d(p, q) = ' + fix(d, 2), [14, 22], C.ink, 15, 'left', false, true);
      pen.text('r = d(p, q)/2 = ' + fix(r, 2), [14, 46], C.ink, 15, 'left', false, true);
      pen.text('B(p, r) ∩ B(q, r) = ∅', [14, 70], C.green, 15, 'left', false, true);
    }
  };

  // the parabola y = x^2 and the x-axis: vertical projection is a homeomorphism
  ANIMS.parabol = {
    ratio: 0.46, seconds: 12,
    label: ['parabol ile x-ekseni arasında homeomorfizm', 'a homeomorphism between the parabola and the x-axis'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, sc = Math.min(w / 5.2, h / 3.1), cx = w * 0.5, cy = h * 0.82, k;
      var P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; };
      pen.line([P([-2.4, 0]), P([2.4, 0])], C.line, 1); pen.line([P([0, -0.2]), P([0, 2.7])], C.line, 1);
      pen.text('x', [P([2.4, 0])[0] - 4, P([2.4, 0])[1] + 14], C.muted, 14);
      pen.text('y', [P([0, 2.7])[0] + 8, P([0, 2.7])[1] + 4], C.muted, 14);
      pen.line(pts2(function (u) { var x = -1.6 + 3.2 * u; return P([x, x * x]); }, 80), C.blue, 2.4, null, 0.8);
      pen.line([P([-2.3, 0]), P([2.3, 0])], C.orange, 2.4, null, 0.8);
      var t = 1.25 * Math.sin(TAU * s), e = 0.3;
      // an open arc around P and its image, an open interval around P'
      var arc = pts2(function (u) { var x = t - e + 2 * e * u; return P([x, x * x]); }, 30);
      pen.line(arc, C.green, 5, null, 0.6);
      pen.line([P([t - e, 0]), P([t + e, 0])], C.green, 5, null, 0.6);
      [t - e, t + e].forEach(function (x) { pen.dot(P([x, x * x]), C.green, 3.2, true); pen.dot(P([x, 0]), C.green, 3.2, true); });
      for (k = -1; k <= 1; k += 2) pen.line([P([t + k * e, (t + k * e) * (t + k * e)]), P([t + k * e, 0])], C.green, 1, [3, 4], 0.5);
      pen.line([P([t, t * t]), P([t, 0])], C.ink, 1.3, [5, 4]);
      pen.dot(P([t, t * t]), C.blue, 5); pen.text('P', [P([t, t * t])[0] + 9, P([t, t * t])[1] - 8], C.blue, 16);
      pen.dot(P([t, 0]), C.orange, 5); pen.text('P′', [P([t, 0])[0] + 9, P([t, 0])[1] + 14], C.orange, 16);
      pen.text('f(x, x^2) = (x, 0)', [14, 22], C.ink, 15, 'left', false, true);
      pen.text('f^{−1}(x, 0) = (x, x^2)', [14, 46], C.ink, 15, 'left', false, true);
      pen.text('P = ' + point([+t.toFixed(2), +(t * t).toFixed(2)]) + ',  P′ = f(P) = ' + point([+t.toFixed(2), 0]), [w - 12, 22], C.ink, 14, 'right', false, true);
    }
  };

  // the graph chart psi(u, v) = (u, v, u^2 - v^2) of the saddle: the grid of the plane is carried up
  // a graph chart: the grid of a square of E^2 is lifted to the graph z = f(u, v) and back;
  // the dashed line is the inverse chart, the vertical projection (x, y, z) -> (x, y)
  function graphChart(o) {
    return {
      ratio: 0.58, seconds: 14, turn: true, still: 0.5, label: o.label,
      draw: function (pen, s) {
        var w = pen.w, h = pen.h, k, j;
        var cam = pen.camera(-0.6, 0.42, Math.min(w / 7.2, h / o.fit), w * 0.58, h * o.cy);
        var P = function (q) { return cam.p(q); };
        var lift = s < 0.22 ? ease(s / 0.22) : s < 0.78 ? 1 : 1 - ease((s - 0.78) / 0.18);
        var psi = function (u, v, l) { return [u, v, l * o.f(u, v)]; };
        // the domain E^2 (a square of it) and its grid
        for (k = -4; k <= 4; k++) {
          pen.line([P([k / 4, -1, 0]), P([k / 4, 1, 0])], C.line, 1);
          pen.line([P([-1, k / 4, 0]), P([1, k / 4, 0])], C.line, 1);
        }
        [[[1.35, 0, 0], 'x'], [[0, 1.35, 0], 'y'], [[0, 0, o.zAxis], 'z']].forEach(function (A) {
          pen.arrow(P([0, 0, 0]), P(A[0]), C.muted, 1.2, 0.7); pen.text(A[1], P(mul(A[0], 1.1)), C.muted, 14, 'center');
        });
        // the image grid
        for (k = -4; k <= 4; k++) {
          var a = [], b = [];
          for (j = 0; j <= 32; j++) { a.push(P(psi(k / 4, -1 + j / 16, lift))); b.push(P(psi(-1 + j / 16, k / 4, lift))); }
          pen.line(a, C.blue, 1.2, null, 0.65); pen.line(b, C.blue, 1.2, null, 0.65);
        }
        // a point (u, v) and its image
        var g = clamp((s - 0.24) / 0.5, 0, 1), u = 0.62 * Math.cos(TAU * g + 0.4), v = 0.62 * Math.sin(TAU * g + 0.4);
        if (lift > 0.05) pen.line([P([u, v, 0]), P(psi(u, v, lift))], C.magenta, 1.3, [5, 4]);
        pen.dot(P([u, v, 0]), C.ink, 4);
        pen.dot(P(psi(u, v, lift)), C.magenta, 5);
        pen.text('(u, v)', [P([u, v, 0])[0] + 8, P([u, v, 0])[1] + 14], C.ink, 14);
        if (lift > 0.5) pen.text(o.name, [P(psi(u, v, lift))[0] + 9, P(psi(u, v, lift))[1] - 10], C.magenta, 15, 'left', false, o.box);
        pen.text(o.up, [14, 22], C.blue, 15, 'left', false, true);
        pen.text(o.down, [14, 46], C.magenta, 15, 'left', false, true);
      }
    };
  }
  ANIMS.eyer = graphChart({
    label: ['eyer yüzeyinin grafik haritası', 'the graph chart of the saddle surface'],
    f: function (u, v) { return u * u - v * v; }, fit: 4.3, cy: 0.56, zAxis: 1.25, name: 'ψ(u, v)',
    up: 'ψ(u, v) = (u, v, u^2 − v^2)', down: 'ψ^{−1}(x, y, z) = (x, y)'
  });
  // Review Notes (I): the paraboloid z = x^2 + y^2 and f(x, y, z) = (x, y)
  ANIMS.paraboloid = graphChart({
    label: ['paraboloidin grafik haritası', 'the graph chart of the paraboloid'],
    f: function (u, v) { return u * u + v * v; }, fit: 4.4, cy: 0.82, zAxis: 2.3, name: 'f^{−1}(u, v)', box: true,
    up: 'f^{−1}(u, v) = (u, v, u^2 + v^2)', down: 'f(x, y, z) = (x, y)'
  });

  // x(u, v) = (u^2, u^3, v): a topological manifold, but x_u = 0 at u = 0
  ANIMS.sivri = {
    ratio: 0.6, seconds: 14, turn: true, still: 0.0,
    label: ['sivri kenarlı yüzey: u = 0 da x_u sıfır olur', 'a surface with a cusp: x_u vanishes at u = 0'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, j;
      var cam = pen.camera(0.25, 1.12, Math.min(w / 4.6, h / 3.1), w * 0.5, h * 0.55);
      var X = function (u, v) { return [u * u, u * u * u, v]; };
      var P = function (q) { return cam.p(sub(q, [0.45, 0, 0])); };
      for (k = -4; k <= 4; k++) {                                       // u = const and v = const lines
        pen.line(pts2(function (t) { return P(X(k / 4, -0.8 + 1.6 * t)); }, 2), C.muted, 1, null, 0.4);
        pen.line(pts2(function (t) { return P(X(-1 + 2 * t, k / 5)); }, 60), C.muted, 1, null, k === 0 ? 0.8 : 0.35);
      }
      var wv = Math.sin(TAU * s), hold = 0.18;
      var u = Math.abs(wv) < hold ? 0 : 0.9 * Math.sign(wv) * (Math.abs(wv) - hold) / (1 - hold);
      var p = X(u, 0), xu = [2 * u, 3 * u * u, 0], xv = [0, 0, 1], q = 0.42;
      var A = add(p, mul(xu, q)), B = add(p, mul(xv, q)), D = add(A, mul(xv, q));
      pen.fill([P(p), P(A), P(D), P(B)], C.blue, 0.16);
      pen.arrow(P(p), P(B), C.blue, 2.6);
      if (norm(xu) * q * cam.k > 4) pen.arrow(P(p), P(A), C.orange, 2.6);
      pen.dot(P(p), C.ink, 4.5);
      pen.text('x_v', [P(B)[0] + 8, P(B)[1] - 6], C.blue, 15);
      if (norm(xu) * q * cam.k > 14) pen.text('x_u', [P(A)[0] + 8, P(A)[1] + 12], C.orange, 15);
      pen.text('x(u, v) = (u^2, u^3, v)', [14, 22], C.ink, 15, 'left', false, true);
      pen.text('x_u = (2u, 3u^2, 0) = ' + point([+(2 * u).toFixed(2), +(3 * u * u).toFixed(2), 0]), [14, 46], C.orange, 15, 'left', false, true);
      pen.text('|x_u × x_v| = ' + fix(norm(xu), 2), [14, 70], C.blue, 15, 'left', false, true);
      if (u === 0) pen.text(TR ? 'u = 0:  x_u = 0,  rank J = 1' : 'u = 0:  x_u = 0,  rank J = 1', [w - 12, h - 18], C.magenta, 15, 'right', false, true);
      else pen.text('u = ' + fix(u, 2) + ':  rank J = 2', [w - 12, h - 18], C.green, 15, 'right', false, true);
    }
  };

  // the cylinder with the charts U1 = (-pi, pi) x R and U2 = (0, 2pi) x R (the example in the notes)
  ANIMS.silindir = {
    ratio: 0.62, seconds: 16, turn: true, still: 0.3,
    label: ['silindirin iki haritası ve geçiş dönüşümü', 'the two charts of the cylinder and the transition map'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, PI = Math.PI;
      var ang = -PI + TAU * s, v = 0.55 * Math.sin(TAU * s * 2);
      var u1 = ang, u2 = ang < 0 ? ang + TAU : ang;
      var in1 = Math.abs(Math.abs(ang) - PI) > 0.04, in2 = Math.abs(ang) > 0.04;
      // left: the two parameter strips on one u-axis
      var x0 = 14, x1 = w * 0.47, U = function (u) { return x0 + (x1 - x0) * (u + PI + 0.3) / (3 * PI + 0.6); };
      var strip = function (y, a, b, color, name, uu, on) {
        var ht = h * 0.16, top = y - ht / 2;
        pen.fill([[U(a), top], [U(b), top], [U(b), top + ht], [U(a), top + ht]], color, 0.12);
        pen.line([[U(a), top], [U(a), top + ht]], color, 1.4, [4, 4]); pen.line([[U(b), top], [U(b), top + ht]], color, 1.4, [4, 4]);
        pen.line([[U(-PI - 0.3), y], [U(2 * PI + 0.3), y]], C.line, 1);
        pen.text(name, [U(a) + 6, top - 10], color, 15);
        [[-PI, '−π'], [0, '0'], [PI, 'π'], [TAU, '2π']].forEach(function (m) {
          pen.line([[U(m[0]), y - 3], [U(m[0]), y + 3]], C.muted, 1);
          pen.text(m[1], [U(m[0]), top + ht + 12], C.muted, 12, 'center');
        });
        var dot = [U(uu), y - v * ht * 0.8];
        if (on) pen.dot(dot, color, 5); else pen.dot(dot, color, 5, true);
        return dot;
      };
      var d1 = strip(h * 0.3, -PI, PI, C.blue, 'U_1', u1, in1);
      var d2 = strip(h * 0.72, 0, TAU, C.orange, 'U_2', u2, in2);
      if (in1 && in2) {
        pen.arrow([d1[0], d1[1] + 8], [d2[0], d2[1] - 8], C.magenta, 1.8);
        pen.text('φ_{12}', [Math.max(d1[0], d2[0]) + 8, (d1[1] + d2[1]) / 2], C.magenta, 15);
      }
      var rule = !in1 ? (TR ? 'p ∉ W_1  (x = −1)' : 'p ∉ W_1  (x = −1)') : !in2 ? (TR ? 'p ∉ W_2  (x = 1)' : 'p ∉ W_2  (x = 1)')
               : ang > 0 ? 'φ_{12}(u, v) = (u, v)' : 'φ_{12}(u, v) = (u + 2π, v)';
      pen.text(rule, [14, h - 16], in1 && in2 ? C.magenta : C.muted, 15, 'left', false, true);
      // right: the cylinder x^2 + y^2 = 1, |z| <= 1
      var cam = pen.camera(-0.5, 0.32, Math.min(w / 6.2, h / 3.2), w * 0.76, h * 0.5);
      for (k = -1; k <= 1; k += 2) line3(pen, cam, pts2(function (t) { return [Math.cos(TAU * t), Math.sin(TAU * t), k]; }, 72), C.muted, 1.2, [0, 0, k], 0.8, 0.25);
      for (k = 0; k < 12; k++) {
        var a = TAU * k / 12, A = [Math.cos(a), Math.sin(a), 0];
        pen.line([cam.p([A[0], A[1], -1]), cam.p([A[0], A[1], 1])], C.muted, 1, null, cam.depth(A) >= 0 ? 0.45 : 0.12);
      }
      // the lines left out of W1 (x = -1) and of W2 (x = 1)
      [[[-1, 0], C.blue, 'W_1'], [[1, 0], C.orange, 'W_2']].forEach(function (L) {
        var A3 = [L[0][0], L[0][1], 0], al = cam.depth(A3) >= 0 ? 1 : 0.35;
        pen.line([cam.p([L[0][0], 0, -1.15]), cam.p([L[0][0], 0, 1.15])], L[1], 2.2, [6, 4], al);
        var t = cam.p([L[0][0], 0, -1.3]);
        var wl = pen.text(L[2], [t[0] - 22, t[1]], L[1], 13, 'left', false, true);
        pen.text(TR ? "'de yok" : ' misses', [wl + 1, t[1]], L[1], 13, 'left', true, true);
      });
      var p3 = [Math.cos(ang), Math.sin(ang), v];
      pen.dot(cam.p(p3), C.ink, 5, cam.depth([p3[0], p3[1], 0]) < 0);
      pen.text('p', [cam.p(p3)[0] + 9, cam.p(p3)[1] - 8], C.ink, 16);
      pen.text('ψ_i(u, v) = (cos u, sin u, v)', [w - 12, 22], C.ink, 15, 'right', false, true);
    }
  };

  // the sphere F(theta, phi): F_theta and F_phi span the tangent plane; |F_phi| = sin theta
  ANIMS.kureimm = {
    ratio: 0.58, seconds: 16, turn: true, still: 0.6,
    label: ['küre parametrizasyonunun kısmi türevleri', 'the partial derivatives of the sphere parametrization'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h;
      var th = Math.PI / 2 + (Math.PI / 2 - 0.14) * Math.sin(TAU * s), ph = 0.9 + 4.4 * (0.5 - 0.5 * Math.cos(Math.PI * s));
      var F = function (t, f) { return [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)]; };
      var Ft = [Math.cos(th) * Math.cos(ph), Math.cos(th) * Math.sin(ph), -Math.sin(th)];
      var Fp = [-Math.sin(th) * Math.sin(ph), Math.sin(th) * Math.cos(ph), 0];
      // left: the parameter rectangle V = (0, pi) x (0, 2 pi)
      var x0 = 30, y0 = 60, W = w * 0.3, H = Math.min(h - 110, W * 0.6);
      var Q = function (t, f) { return [x0 + W * f / TAU, y0 + H * t / Math.PI]; };
      pen.fill([Q(0, 0), Q(0, TAU), Q(Math.PI, TAU), Q(Math.PI, 0)], C.blue, 0.08);
      pen.line([Q(0, 0), Q(0, TAU), Q(Math.PI, TAU), Q(Math.PI, 0), Q(0, 0)], C.blue, 1.2, [5, 4]);
      pen.text('φ', [x0 + W + 10, y0 + H + 2], C.muted, 14); pen.text('θ', [x0 - 4, y0 + H + 16], C.muted, 14, 'right');
      pen.text('0', [x0 - 6, y0 - 2], C.muted, 12, 'right'); pen.text('π', [x0 - 6, y0 + H], C.muted, 12, 'right');
      pen.text('2π', [x0 + W, y0 - 10], C.muted, 12, 'center');
      pen.text('V', [x0 + 8, y0 + H - 12], C.blue, 15);
      var q = Q(th, ph);
      pen.arrow(q, [q[0], q[1] + 26], C.blue, 2); pen.arrow(q, [q[0] + 26, q[1]], C.orange, 2);
      pen.dot(q, C.ink, 4);
      pen.text('∂_θ', [q[0] + 6, q[1] + 32], C.blue, 13); pen.text('∂_φ', [q[0] + 30, q[1] - 8], C.orange, 13);
      // right: the sphere, the meridian phi = 0 that is not in F(V), the point and its tangent plane
      var cam = pen.camera(-0.9, 0.35, Math.min(w / 4.9, h / 2.6), w * 0.68, h * 0.53), O = [0, 0, 0];
      sphere(pen, cam, O, 6);
      line3(pen, cam, pts2(function (t) { return F(Math.PI * t, 0); }, 40), C.magenta, 2.2, O, 0.9, 0.3, [6, 4]);
      var p = F(th, ph), k = 0.6;
      var A = add(p, mul(Ft, k)), B = add(p, mul(Fp, k)), D = add(A, mul(Fp, k));
      var back = cam.depth(p) < 0, al = back ? 0.35 : 1;
      pen.fill([cam.p(p), cam.p(A), cam.p(D), cam.p(B)], C.blue, back ? 0.06 : 0.14);
      pen.arrow(cam.p(p), cam.p(A), C.blue, 2.6, al);
      pen.arrow(cam.p(p), cam.p(B), C.orange, 2.6, al);
      pen.dot(cam.p(p), C.ink, 4.5, back);
      pen.text('F_θ', [cam.p(A)[0] + 8, cam.p(A)[1] + 10], C.blue, 15);
      pen.text('F_φ', [cam.p(B)[0] + 8, cam.p(B)[1] - 8], C.orange, 15);
      pen.text('θ = ' + fix(th, 2) + ',  |F_φ| = sin θ = ' + fix(Math.sin(th), 2), [14, 22], C.orange, 14, 'left', false, true);
      pen.text('D_{12}^2 + D_{13}^2 + D_{23}^2 = sin^2θ = ' + fix(Math.sin(th) * Math.sin(th), 2), [w - 12, 22], C.ink, 14, 'right', false, true);
      pen.text('rank J(F) = 2', [w - 12, h - 16], C.green, 14, 'right', false, true);
    }
  };

  // Is a vector tangent?  The vector w(k) leaves the plane T_P M unless <N, w> = 0.
  function tangentScene(o) {
    return {
      ratio: 0.6, seconds: 14, turn: true, still: 0.5,
      label: ['teğet düzlem ve k parametresi', 'the tangent plane and the parameter k'],
      draw: function (pen, s) {
        var w = pen.w, h = pen.h, k, j, P0 = o.phi(o.u0, o.v0), Z = o.Z;
        var L = function (q) { return [q[0] - P0[0], q[1] - P0[1], Z * (q[2] - P0[2])]; };
        var cam = pen.camera(o.yaw, 0.38, Math.min(w / 7, h / 4.2), w * 0.5, h * 0.58);
        var P = function (q) { return cam.p(L(q)); };
        for (k = -4; k <= 4; k++) {
          pen.line(pts2(function (t) { return P(o.phi(o.u0 + k * 0.22, o.v0 - 0.9 + 1.8 * t)); }, 24), C.muted, 1, null, 0.35);
          pen.line(pts2(function (t) { return P(o.phi(o.u0 - 0.9 + 1.8 * t, o.v0 + k * 0.22)); }, 24), C.muted, 1, null, 0.35);
        }
        var fu = o.du, fv = o.dv, N = cross(fu, fv), n = norm(N), q = o.q;
        var corner = function (a, b) { return P(add(add(P0, mul(fu, a)), mul(fv, b))); };
        var plane = [corner(-0.95, -0.95), corner(0.95, -0.95), corner(0.95, 0.95), corner(-0.95, 0.95)];
        pen.fill(plane, C.blue, 0.1); pen.line(plane.concat([plane[0]]), C.blue, 1, null, 0.45);
        pen.arrow(P(P0), P(add(P0, mul(fu, q * 2.2))), C.blue, 2.2);
        pen.arrow(P(P0), P(add(P0, mul(fv, q * 2.2))), C.blue, 2.2);
        pen.arrow(P(P0), P(add(P0, mul(N, 1.1 / n))), C.muted, 1.6);
        pen.text('φ_u', P(add(P0, mul(fu, q * 2.5))), C.blue, 15, 'center');
        pen.text('φ_v', P(add(P0, mul(fv, q * 2.5))), C.blue, 15, 'center');
        pen.text('N', P(add(P0, mul(N, 1.3 / n))), C.muted, 15, 'center');
        var kk = o.kStar + o.kAmp * Math.pow(Math.sin(TAU * s), 3);
        var wv = o.w(kk), off = dot(N, wv), inside = Math.abs(off) < 0.06 * n;
        var tip = add(P0, mul(wv, q)), foot = sub(tip, mul(N, q * off / (n * n)));
        if (!inside) { pen.line([P(tip), P(foot)], C.magenta, 1.3, [4, 4]); pen.line([P(P0), P(foot)], C.muted, 1, [2, 4]); }
        pen.arrow(P(P0), P(tip), inside ? C.green : C.magenta, 3);
        pen.dot(P(P0), C.ink, 4.5);
        pen.text('P', [P(P0)[0] - 8, P(P0)[1] + 14], C.ink, 15, 'right');
        pen.text(o.name, [P(tip)[0] + 9, P(tip)[1] - 8], inside ? C.green : C.magenta, 15);
        pen.text(o.name + ' = ' + o.wText, [14, 22], C.ink, 15, 'left', false, true);
        pen.text('k = ' + (inside ? o.kText : fix(kk, 2)), [14, 46], C.ink, 15, 'left', false, true);
        pen.text('⟨N, ' + o.name + '⟩ = ' + o.dotText + ' = ' + (inside ? '0' : fix(off, 2)), [14, 70], inside ? C.green : C.magenta, 15, 'left', false, true);
        if (inside) pen.text(o.name + ' ∈ T_PM  ⇔  k = ' + o.kText, [w - 12, h - 16], C.green, 15, 'right', false, true);
        pen.text('T_PM: ' + o.plane, [w - 12, 22], C.blue, 14, 'right', false, true);
        void j;
      }
    };
  }
  // the exercise: phi = (u, v, uv), P = phi(2, 1), w = (k, 1, 4)
  ANIMS.teget = tangentScene({
    phi: function (u, v) { return [u, v, u * v]; }, u0: 2, v0: 1, du: [1, 0, 1], dv: [0, 1, 2], Z: 0.55, q: 0.32, yaw: -0.75,
    w: function (k) { return [k, 1, 4]; }, kStar: 2, kAmp: 3, kText: '2', name: 'w_P', wText: '(k, 1, 4)',
    dotText: '−k − 2 + 4', plane: 'x + 2y − z = 0'
  });
  // the notes (Example 9.5): phi = (u, v, u^2 + v^2), P = phi(1, 2), u = (3, k - 2, k)
  ANIMS.teget9 = tangentScene({
    phi: function (u, v) { return [u, v, u * u + v * v]; }, u0: 1, v0: 2, du: [1, 0, 2], dv: [0, 1, 4], Z: 0.32, q: 0.38, yaw: -0.65,
    w: function (k) { return [3, k - 2, k]; }, kStar: 2 / 3, kAmp: 2, kText: '2/3', name: 'u_P', wText: '(3, k − 2, k)',
    dotText: '2 − 3k', plane: '−2x − 4y + z = 0'
  });

  // the 1-forms dx and dy: lines x = const and y = const; dx(X_p) counts the lines that X_p crosses
  ANIMS.form = {
    ratio: 0.5, seconds: 14,
    label: ['dx ve dy 1-formlarının bir vektöre uygulanması', 'the 1-forms dx and dy applied to a vector'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, a = TAU * s + 0.5, r = 2.1, X = [r * Math.cos(a), r * Math.sin(a)];
      var sc = Math.min(w / 13.5, h / 6.2);
      [[0, w * 0.27, C.blue, 'dx', 'X_p[x] = X^1'], [1, w * 0.73, C.orange, 'dy', 'X_p[y] = X^2']].forEach(function (D) {
        var cx = D[1], cy = h * 0.53, P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; }, n;
        for (n = -3; n <= 3; n++) {
          var crossed = (X[D[0]] >= 0 ? n > 0 && n <= X[D[0]] : n < 0 && n >= X[D[0]]);
          if (D[0] === 1 && Math.abs(n) > 2) continue;
          var line = D[0] === 0 ? [P([n, -2.3]), P([n, 2.3])] : [P([-3.3, n]), P([3.3, n])];
          pen.line(line, D[2], crossed ? 2.4 : 1.2, null, crossed ? 0.95 : 0.4);
          var lab = D[0] === 0 ? 'x = ' + n : 'y = ' + n;
          if (Math.abs(n) <= 2) pen.text(lab.replace('-', '−'), D[0] === 0 ? [P([n, 2.3])[0], P([n, 2.3])[1] - 9] : [P([3.3, n])[0] + 4, P([3.3, n])[1]], C.muted, 11, D[0] === 0 ? 'center' : 'left');
        }
        var tip = P(X), foot = D[0] === 0 ? P([X[0], 0]) : P([0, X[1]]);
        pen.line([tip, foot], C.muted, 1.1, [4, 4]);
        pen.arrow(P([0, 0]), tip, C.ink, 2.8);
        pen.dot(P([0, 0]), C.ink, 4);
        pen.text('X_p', [tip[0] + 8, tip[1] - 8], C.ink, 15);
        pen.text(D[3] + '(X_p) = ' + D[4] + ' = ' + fix(X[D[0]], 2), [cx, h - 14], D[2], 14, 'center', false, true);
      });
      pen.text('X_p = X^1 ∂_x + X^2 ∂_y = ' + point([+X[0].toFixed(2), +X[1].toFixed(2)]), [14, 20], C.ink, 14, 'left', false, true);
    }
  };

  // det(u, w) = u1 w2 - u2 w1: the signed area of the parallelogram; it is linear in u
  ANIMS.det = {
    ratio: 0.5, seconds: 16, still: 0.1,
    label: ['determinant: işaretli alan ve lineerlik', 'the determinant: signed area and linearity'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, sc = Math.min(w / 8, h / 4.4), cx = w * 0.52, cy = h * 0.6;
      var P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; };
      var first = s < 0.62, a0 = 1.2, a = first ? a0 + TAU * s / 0.62 : a0;
      var lam = first ? 1 : 1 + Math.sin(Math.PI * (s - 0.62) / 0.38);
      var u = [1.4 * lam, 0.35 * lam], v = [1.3 * Math.cos(a), 1.3 * Math.sin(a)], d = u[0] * v[1] - u[1] * v[0];
      pen.line([P([-3.4, 0]), P([3.6, 0])], C.line, 1); pen.line([P([0, -1.7]), P([0, 1.9])], C.line, 1);
      var color = d >= 0 ? C.blue : C.orange;
      pen.fill([P([0, 0]), P(u), P([u[0] + v[0], u[1] + v[1]]), P(v)], color, 0.22);
      pen.line([P(u), P([u[0] + v[0], u[1] + v[1]]), P(v)], color, 1, [4, 4]);
      pen.arrow(P([0, 0]), P(u), C.ink, 2.8);
      pen.arrow(P([0, 0]), P(v), C.violet, 2.8);
      pen.text(first ? 'u' : 'λu', [P(u)[0] + 8, P(u)[1] + 10], C.ink, 16);
      pen.text('w', [P(v)[0] + (v[0] >= 0 ? 8 : -8), P(v)[1] - 8], C.violet, 16, v[0] >= 0 ? 'left' : 'right');
      if (first) {
        pen.text('det(u, w) = u_1w_2 − u_2w_1 = ' + fix(d, 2), [14, 22], color, 15, 'left', false, true);
        pen.text(TR ? (d >= 0 ? 'pozitif yön: alan > 0' : 'negatif yön: alan < 0') : (d >= 0 ? 'positive orientation: area > 0' : 'negative orientation: area < 0'),
                 [14, 46], color, 14, 'left', true, true);
      } else {
        pen.text('λ = ' + fix(lam, 2), [14, 22], C.ink, 15, 'left', false, true);
        pen.text('det(λu, w) = λ det(u, w) = ' + fix(d, 2), [14, 46], color, 15, 'left', false, true);
      }
      pen.text('det = dx ⊗ dy − dy ⊗ dx', [w - 12, h - 16], C.ink, 15, 'right', false, true);
    }
  };

  // S^1 with the stereographic charts from N and S: on the overlap sigma_S = 1 / sigma_N
  ANIMS.cember = {
    ratio: 0.55, seconds: 14, still: 0.08,
    label: ['çemberin iki stereografik haritası', 'the two stereographic charts of the circle'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, sc = Math.min(w / 7.5, h / 3.1), cx = w * 0.5, cy = h * 0.55;
      var P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; }, lim = (w / 2 - 10) / sc;
      pen.line([P([-lim, 0]), P([lim, 0])], C.line, 1.2);
      pen.line(pts2(function (t) { return P([Math.cos(TAU * t), Math.sin(TAU * t)]); }, 90), C.ink, 1.8);
      var a = TAU * s - Math.PI / 2 + 0.35, x = Math.cos(a), y = Math.sin(a);
      var uN = 1 - y > 1e-6 ? x / (1 - y) : Infinity, uS = 1 + y > 1e-6 ? x / (1 + y) : Infinity;
      var N = [0, 1], S = [0, -1];
      var ray = function (A, u, color) {
        if (Math.abs(u) < lim) { pen.line([P(A), P([u, 0])], color, 1.5); pen.dot(P([u, 0]), color, 5); }
        else { var e = [x - A[0], y - A[1]], m = (lim * 1.2) / Math.hypot(e[0], e[1]); pen.line([P(A), P([A[0] + m * e[0], A[1] + m * e[1]])], color, 1.5, null, 0.6); }
      };
      ray(N, uN, C.blue); ray(S, uS, C.orange);
      pen.dot(P(N), C.blue, 4.5, true); pen.text('N', [P(N)[0] + 8, P(N)[1] - 8], C.blue, 15);
      pen.dot(P(S), C.orange, 4.5, true); pen.text('S', [P(S)[0] + 8, P(S)[1] + 12], C.orange, 15);
      pen.dot(P([x, y]), C.ink, 5); pen.text('(x, y)', [P([x, y])[0] + 9, P([x, y])[1] - 9], C.ink, 14);
      var f = function (u) { return Math.abs(u) > 99 ? '∞' : fix(u, 2); };
      pen.text('u = σ_N(x, y) = x/(1 − y) = ' + f(uN), [14, 22], C.blue, 14, 'left', false, true);
      pen.text('σ_S(x, y) = x/(1 + y) = ' + f(uS), [14, 46], C.orange, 14, 'left', false, true);
      var ok = Math.abs(x) > 0.02;
      pen.text(ok ? 'σ_S ∘ ψ_N(u) = 1/u = ' + f(1 / uN) : (y > 0 ? '(x, y) → N' : '(x, y) → S'), [w - 12, h - 16], ok ? C.magenta : C.muted, 15, 'right', false, true);
    }
  };

  // phi(x, y) = (x, y + x^2) carries X = d/dx to phi_* X = d/du + 2u d/dv (phi-related fields)
  ANIMS.itme = {
    ratio: 0.52, seconds: 12,
    label: ['bir dönüşümün vektör alanını taşıması', 'a map carrying a vector field'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, j, y0 = 0.2;
      var sx = Math.min(w * 0.38 / 2.8, h / 4.2), lx = w * 0.24, ly = h * 0.62, rx = w * 0.76, ry = h * 0.78, sy2 = Math.min(sx, h * 0.62 / 3.3);
      var L = function (q) { return [lx + sx * q[0], ly - sx * q[1]]; };
      var R = function (q) { return [rx + sx * q[0], ry - sy2 * q[1]]; };
      var phi = function (q) { return [q[0], q[1] + q[0] * q[0]]; };
      for (k = -6; k <= 6; k++) {                                   // grid x = const, y = const and its image
        var xk = k * 0.22;
        pen.line([L([xk, -0.8]), L([xk, 1.1])], C.line, 1); pen.line([R([xk, -0.8 + xk * xk]), R([xk, 1.1 + xk * xk])], C.line, 1);
      }
      for (j = -2; j <= 3; j++) {
        var yj = j * 0.38;
        pen.line([L([-1.32, yj]), L([1.32, yj])], C.line, 1);
        pen.line(pts2(function (t) { return R(phi([-1.32 + 2.64 * t, yj])); }, 40), C.line, 1);
      }
      for (k = -2; k <= 2; k++) for (j = -1; j <= 2; j++) {        // the fields, faint
        var p = [k * 0.55, j * 0.38];
        pen.arrow(L(p), L([p[0] + 0.25, p[1]]), C.blue, 1.2, 0.35);
        var q = phi(p);
        pen.arrow(R(q), R([q[0] + 0.25, q[1] + 0.5 * q[0]]), C.blue, 1.2, 0.35);
      }
      var x = -1.1 + 2.2 * ease(s < 0.85 ? s / 0.85 : 1), cur = [x, y0], img = phi(cur);
      pen.line(pts2(function (t) { return L([-1.1 + (x + 1.1) * t, y0]); }, 2), C.magenta, 2, null, 0.5);
      pen.line(pts2(function (t) { var u = -1.1 + (x + 1.1) * t; return R(phi([u, y0])); }, 40), C.magenta, 2, null, 0.5);
      pen.arrow(L(cur), L([x + 0.45, y0]), C.blue, 2.8);
      pen.arrow(R(img), R([x + 0.45, img[1] + 0.45 * 2 * x]), C.blue, 2.8);
      pen.dot(L(cur), C.ink, 4.5); pen.dot(R(img), C.ink, 4.5);
      pen.text('p', [L(cur)[0] - 4, L(cur)[1] + 15], C.ink, 15, 'right');
      pen.text('φ(p)', [R(img)[0] - 6, R(img)[1] + 16], C.ink, 15, 'right');
      pen.arrow([w * 0.46, h * 0.2], [w * 0.54, h * 0.2], C.muted, 1.8);
      pen.text('φ', [w * 0.5, h * 0.2 - 12], C.ink, 16, 'center');
      pen.text('X = ∂_x', [14, 22], C.blue, 15, 'left', false, true);
      pen.text('φ(x, y) = (x, y + x^2)', [14, 46], C.ink, 14, 'left', false, true);
      pen.text('φ_*X = ∂_u + 2u ∂_v', [w - 12, 22], C.blue, 15, 'right', false, true);
      pen.text('2u = ' + fix(2 * x, 2), [w - 12, 46], C.ink, 14, 'right', false, true);
    }
  };

  // L_X Y = lim (1/t)[Y_p - ((phi_t)_* Y)_p] for X = d/dx (phi_t: shift by t) and Y = x d/dy
  ANIMS.lietur = {
    ratio: 0.55, seconds: 14, still: 0.9,
    label: ['Lie türevi: geri taşınan vektörün farkı', 'the Lie derivative: the difference with the carried vector'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, j, m = 0.55;
      var sc = Math.min(w / 4.4, h / 2.5), ox = w * 0.1, oy = h * 0.86;
      var P = function (q) { return [ox + sc * q[0], oy - sc * q[1]]; };
      for (k = 0; k <= 6; k++) for (j = 0; j <= 2; j++) {          // Y = x d/dy, faint
        var g = [k * 0.4, j * 0.5];
        if (g[0] > 0.05) pen.arrow(P(g), P([g[0], g[1] + m * g[0] * 0.5]), C.orange, 1.1, 0.28);
      }
      var p = [1.6, 0.25], t = s < 0.78 ? 0.1 + 1.1 * (1 - ease(s / 0.78)) : 0.1, qx = p[0] - t;
      pen.line([P([0, p[1]]), P([2.6, p[1]])], C.blue, 1.4, [6, 4], 0.7);            // the integral curve of X
      pen.text(TR ? 'X = ∂_x akışı' : 'flow of X = ∂_x', P([0.05, p[1] - 0.16]), C.blue, 13, 'left', true);
      var q = [qx, p[1]];
      pen.arrow(P(q), P([qx, p[1] + m * qx]), C.orange, 2.4, 0.8);                 // Y at phi_-t(p)
      pen.dot(P(q), C.ink, 3.5);
      pen.text('φ_{−t}(p)', [P(q)[0] - 6, P(q)[1] + 16], C.ink, 13, 'right');
      pen.arrow(P(q), P(p), C.blue, 1.4, 0.6);
      var e = 0.05;
      pen.arrow(P([p[0] - e, p[1]]), P([p[0] - e, p[1] + m * qx]), C.green, 2.6);   // carried to p
      pen.arrow(P([p[0] + e, p[1]]), P([p[0] + e, p[1] + m * p[0]]), C.orange, 2.6); // Y_p
      pen.line([P([p[0] - e, p[1] + m * qx]), P([p[0] + e, p[1] + m * p[0]])], C.magenta, 2.2);
      pen.dot(P(p), C.ink, 4.5);
      pen.text('p', [P(p)[0] + 6, P(p)[1] + 15], C.ink, 15);
      var D = [p[0] + 0.55, p[1]];
      pen.arrow(P(D), P([D[0], D[1] + m]), C.magenta, 3.2);                          // (1/t)(difference) = d/dy
      pen.text('(1/t)[Y_p − ((φ_t)_*Y)_p]', [P(D)[0] + 10, P([0, D[1] + m * 0.55])[1]], C.magenta, 14, 'left', false, true);
      pen.text('t = ' + fix(t, 2), [14, 22], C.ink, 15, 'left', false, true);
      pen.text('Y_p = ' + fix(p[0], 2).replace(/0$/, '') + ' ∂_y', [14, 46], C.orange, 14, 'left', false, true);
      pen.text('((φ_t)_*Y)_p = (x − t) ∂_y = ' + fix(qx, 2) + ' ∂_y', [14, 70], C.green, 14, 'left', false, true);
      pen.text(s < 0.78 ? '(1/t)[ … ] = (t/t) ∂_y = ∂_y' : (TR ? 't → 0:  ' : 't → 0:  ') + 'ℒ_XY = [X, Y] = ∂_y', [w - 12, 22], C.magenta, 15, 'right', false, true);
    }
  };

  // the standard connection of E^2: nabla_X Y = lim (Y(gamma(h)) - Y(p)) / h, the vectors simply shifted to p
  ANIMS.kovaryant = {
    ratio: 0.58, seconds: 14, still: 0.9,
    label: ['Öklid uzayında kovaryant türev', 'the covariant derivative in Euclidean space'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, m = 0.5;
      var sc = Math.min(w / 3.2, h / 2.3);
      var P = function (q) { return [w * 0.42 + sc * (q[0] - 1.3), h * 0.6 - sc * (q[1] + 0.35)]; };
      var Y = function (q) { return [q[0] * q[1], q[1] * q[1]]; };
      var gam = function (u) { return [Math.exp(u), -0.5 + u]; };
      var p = [1, -0.5], hh = s < 0.78 ? 0.06 + 0.5 * (1 - ease(s / 0.78)) : 0.06, g = gam(hh);
      pen.line(pts2(function (t) { return P(gam(-0.35 + 1 * t)); }, 40), C.blue, 1.6, [6, 4], 0.7);
      var tipOf = function (a, v) { return [a[0] + m * v[0], a[1] + m * v[1]]; };
      var Yp = Y(p), Yg = Y(g);
      pen.arrow(P(g), P(tipOf(g, Yg)), C.orange, 2.4);                                 // Y at gamma(h)
      pen.arrow(P(p), P(tipOf(p, Yg)), C.orange, 1.8, 0.45);                           // the same vector at p
      pen.arrow(P(p), P(tipOf(p, Yp)), C.orange, 2.6);                                 // Y_p
      pen.line([P(tipOf(p, Yp)), P(tipOf(p, Yg))], C.magenta, 2);
      var Q = [(Yg[0] - Yp[0]) / hh, (Yg[1] - Yp[1]) / hh];
      pen.line([P(p), P(tipOf(p, [0.5, -1]))], C.magenta, 1.2, [3, 4], 0.7);           // the limit nabla_X Y = (1/2, -1)
      pen.arrow(P(p), P(tipOf(p, Q)), C.magenta, 3);
      pen.dot(P(p), C.ink, 4.5); pen.dot(P(g), C.ink, 3.5);
      pen.text('p', [P(p)[0] - 8, P(p)[1] - 10], C.ink, 15, 'right');
      pen.text('γ(h)', [P(g)[0] + 8, P(g)[1] + 14], C.ink, 14);
      pen.text('X = x ∂_x + ∂_y,   Y = xy ∂_x + y^2 ∂_y', [14, 22], C.ink, 14, 'left', false, true);
      pen.text('h = ' + fix(hh, 2) + ':   (Y_{γ(h)} − Y_p)/h = ' + point([+Q[0].toFixed(2), +Q[1].toFixed(2)]), [14, 46], C.magenta, 14, 'left', false, true);
      pen.text('∇_XY|_p = (xy + x, 2y)|_p = ' + point([0.5, -1]) + ',  p = ' + point([1, -0.5]), [w - 12, h - 16], C.magenta, 14, 'right', false, true);
    }
  };

  // supplementary: parallel transport on the unit sphere around the triangle N -> A -> B -> N
  ANIMS.holonomi = {
    ratio: 0.6, seconds: 16, turn: true, still: 0.97,
    label: ['küre üzerinde paralel taşıma (ek görsel)', 'parallel transport on the sphere (supplementary)'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, O = [0, 0, 0], H = Math.PI / 2;
      // the path: three quarter great circles; gamma(t), t in [0, 3 pi/2], unit speed
      var gam = function (t) {
        if (t <= H) return [Math.sin(t), 0, Math.cos(t)];                                  // N -> A = (1,0,0)
        if (t <= 2 * H) { var a = t - H; return [Math.cos(a), Math.sin(a), 0]; }           // A -> B = (0,1,0)
        var b = t - 2 * H; return [0, Math.cos(b), Math.sin(b)];                           // B -> N
      };
      var vel = function (t) {
        if (t <= H) return [Math.cos(t), 0, -Math.sin(t)];
        if (t <= 2 * H) { var a = t - H; return [-Math.sin(a), Math.cos(a), 0]; }
        var b = t - 2 * H; return [0, -Math.sin(b), Math.cos(b)];
      };
      // v' = -<v, gamma'> gamma keeps v tangent and parallel (Levi-Civita connection of the unit sphere)
      var T = 3 * H * clamp(s / 0.8, 0, 1), n = Math.max(1, Math.ceil(T / 0.01)), dt = T / n, v = [1, 0, 0], k, marks = [];
      for (k = 0; k < n; k++) {
        var t0 = k * dt, g = gam(t0 + dt / 2);
        v = add(v, mul(g, -dot(v, vel(t0 + dt / 2)) * dt));
        var g1 = gam(t0 + dt); v = sub(v, mul(g1, dot(v, g1))); v = mul(v, 1 / norm(v));
        if ((k + 1) % Math.round(0.35 / dt || 1) === 0) marks.push([g1, v]);
      }
      var cam = pen.camera(-2.36, 0.42, Math.min(w / 4.6, h / 2.5), w * 0.62, h * 0.55);
      sphere(pen, cam, O, 0);
      line3(pen, cam, pts2(function (t) { return [Math.cos(TAU * t), Math.sin(TAU * t), 0]; }, 72), C.muted, 0.9, O, 0.45, 0.15);
      line3(pen, cam, pts2(function (t) { return gam(3 * H * t); }, 90), C.magenta, 1.4, O, 0.45, 0.2);
      line3(pen, cam, pts2(function (t) { return gam(T * t); }, 60), C.magenta, 3, O, 1, 0.35);
      var L = 0.42;
      marks.forEach(function (mk) { pen.arrow(cam.p(mk[0]), cam.p(add(mk[0], mul(mk[1], L))), C.green, 1.4, 0.35); });
      var p = gam(T);
      pen.arrow(cam.p([0, 0, 1]), cam.p([L, 0, 1]), C.ink, 1.6, 0.8);
      pen.arrow(cam.p(p), cam.p(add(p, mul(v, L))), C.green, 3);
      pen.dot(cam.p(p), C.ink, 4.5);
      [[[0, 0, 1], 'N'], [[1, 0, 0], 'A'], [[0, 1, 0], 'B']].forEach(function (Q) {
        var o = cam.p(mul(Q[0], 1.13)); pen.text(Q[1], o, C.ink, 15, 'center');
      });
      // a flat triangle for comparison: the vector comes back unchanged (R = 0)
      var fx = w * 0.05, fy = h * 0.83, fs = Math.min(w * 0.2, h * 0.42), tri = [[0, 0], [1, 0], [0.5, 0.85]];
      var F = function (q) { return [fx + fs * q[0], fy - fs * q[1]]; };
      pen.line(tri.concat([tri[0]]).map(F), C.muted, 1.4);
      tri.forEach(function (q) { pen.arrow(F(q), [F(q)[0] + 26, F(q)[1]], C.green, 1.8, 0.75); });
      var e3 = pen.text('E^2 (R = 0):', [fx, fy + 18], C.muted, 13, 'left', false);
      pen.text(TR ? 'aynı vektör' : 'the same vector', [e3 + 6, fy + 18], C.muted, 13, 'left', true);
      var done = s >= 0.8;
      if (done) {
        pen.text(TR ? 'küre: vektör 90° dönmüş olarak döner' : 'sphere: the vector comes back turned by 90°', [w - 12, 22], C.green, 15, 'right', true, true);
        pen.text(TR ? '90° = π/2 = üçgenin alanı (K = 1)' : '90° = π/2 = area of the triangle (K = 1)', [w - 12, 46], C.ink, 14, 'right', true, true);
      } else {
        pen.text(TR ? 'paralel taşıma' : 'parallel transport', [w - 12, 22], C.ink, 15, 'right', true, true);
        pen.text('∇_{γ′}V = 0', [w - 12, 46], C.ink, 15, 'right', false, true);
      }
    }
  };

  // Lie group derivative (notes, Section 5): a left change exp(s w^) of R0 becomes exp(s eps^) R2 with eps = R1 w
  ANIMS.adjoint = {
    ratio: 0.56, seconds: 14, turn: true, still: 0.25,
    label: ['SO(3) üzerinde türev: ε = Ad_{R1} ω = R1 ω', 'a derivative on SO(3): ε = Ad_{R1} ω = R1 ω'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, O = [0, 0, 0];
      var R0 = euler(15 * DEG, -10 * DEG, 20 * DEG), R1 = mm(Rz(75 * DEG), Rx(40 * DEG));
      var om = [0.15, 0.55, 0.82], a = 0.75 * Math.sin(TAU * s);
      var eps = mv(R1, om), R2 = mm(R1, R0);
      var R0p = mm(expm(mul(om, a)), R0), R2p = mm(R1, mm(expm(mul(om, a)), R0));
      var panel = function (cx, R, Rp, axis, name, axisName, formula) {
        var cam = pen.camera(-0.6, 0.3, Math.min(w / 6.4, h / 2.9), cx, h * 0.56);
        sphere(pen, cam, O, 0);
        pen.line([cam.p(mul(axis, -1.25)), cam.p(mul(axis, 1.25))], C.violet, 2, [6, 4]);
        pen.text(axisName, cam.p(mul(axis, 1.42)), C.violet, 15, 'center');
        frame3(pen, cam, R, O, 1, true);
        frame3(pen, cam, Rp, O, 1, false, ['x', 'y', 'z']);
        pen.text(name, [cx, 22], C.ink, 15, 'center', false, true);
        pen.text(formula, [cx, h - 16], C.ink, 14, 'center', false, true);
      };
      panel(w * 0.25, R0, R0p, om, 'R_0', 'ω', 'R_0^+ = exp(sω^∧) R_0');
      panel(w * 0.75, R2, R2p, eps, 'R_2 = R_1R_0', 'ε = R_1ω', 'R_2^+ = R_1 exp(sω^∧) R_0 = exp(sε^∧) R_2');
      pen.text('s = ' + fix(a, 2), [w * 0.5, 22], C.muted, 14, 'center', false);
    }
  };

  // ================================================================== course project (data: project_data.js)

  // the R^2 example: SQP iterates (solver output) and, at x*, the KKT stationarity grad f + lambda grad g = 0
  ANIMS.kkt = {
    ratio: 0.58, seconds: 14, still: 0.95,
    label: ['R^2 örneğinde SQP iterasyonları ve KKT koşulu', 'SQP iterations and the KKT condition in the R^2 example'],
    draw: function (pen, s) {
      var D = data(); if (!D) return noData(pen);
      var w = pen.w, h = pen.h, sc = Math.min(w / 6.0, h / 4.3), cx = w * 0.3, cy = h * 0.6;
      var P = function (q) { return [cx + sc * q[0], cy - sc * q[1]]; };
      var f = function (q) { return (q[0] - 2) * (q[0] - 2) + 2 * (q[1] - 1.5) * (q[1] - 1.5); };
      var path = [];
      D.r2.path.forEach(function (q, i) { if (!i || Math.hypot(q[0] - path[path.length - 1][0], q[1] - path[path.length - 1][1]) > 1e-9) path.push(q); });
      var xs = path[path.length - 1], lam = D.r2.lam[D.r2.lam.length - 1];
      pen.line([P([-1.6, 0]), P([3.1, 0])], C.line, 1); pen.line([P([0, -1.4]), P([0, 2.2])], C.line, 1);
      var disc = pts2(function (t) { return P([Math.cos(TAU * t), Math.sin(TAU * t)]); }, 90);
      pen.fill(disc, C.green, 0.12); pen.line(disc, C.green, 1.8);
      pen.text('g(x) ≤ 0', P([0.15, -0.72]), C.green, 14);
      [0.25, 1, 2, 4, 6, 9].concat([f(xs)]).forEach(function (c, i) {          // level sets of f, f(x*) in blue
        var e = pts2(function (t) { return P([2 + Math.sqrt(c) * Math.cos(TAU * t), 1.5 + Math.sqrt(c / 2) * Math.sin(TAU * t)]); }, 90);
        pen.line(e, i === 6 ? C.blue : C.muted, i === 6 ? 1.6 : 1, i === 6 ? [5, 4] : null, i === 6 ? 0.9 : 0.4);
      });
      pen.dot(P([2, 1.5]), C.muted, 3); pen.text('(2; 1,5)'.replace('; 1,5', TR ? '; 1,5' : ', 1.5'), [P([2, 1.5])[0] + 6, P([2, 1.5])[1] - 10], C.muted, 12);
      var n = path.length - 1, shown = s < 0.62 ? s / 0.62 * n : n, k = Math.floor(shown), part = shown - k, i;
      for (i = 0; i < Math.min(k, n); i++) {
        pen.arrow(P(path[i]), P(path[i + 1]), C.orange, 1.8, 0.85);
        pen.dot(P(path[i]), C.orange, 3.2);
      }
      if (k < n) {
        var a = path[k], b = path[k + 1], cur = [lerp(a[0], b[0], ease(part)), lerp(a[1], b[1], ease(part))];
        pen.line([P(a), P(cur)], C.orange, 1.8);
        pen.dot(P(cur), C.orange, 4.5);
      }
      pen.dot(P(path[0]), C.ink, 4); pen.text('x_0', [P(path[0])[0] - 6, P(path[0])[1] + 14], C.ink, 14, 'right');
      var j = Math.min(k, n), xj = path[j], g = xj[0] * xj[0] + xj[1] * xj[1] - 1;
      pen.text('k = ' + j + ':  x_k = ' + point([+xj[0].toFixed(3), +xj[1].toFixed(3)]), [w - 12, 22], C.orange, 14, 'right', false, true);
      pen.text('f(x_k) = ' + fix(f(xj), 3) + ',   g(x_k) = ' + fix(g, 3), [w - 12, 46], C.orange, 14, 'right', false, true);
      if (s >= 0.62) {
        var o = clamp((s - 0.62) / 0.08, 0, 1), gf = [2 * (xs[0] - 2), 4 * (xs[1] - 1.5)], gg = [2 * xs[0], 2 * xs[1]], m = 0.28;
        pen.ctx.save(); pen.ctx.globalAlpha = o;
        pen.arrow(P(xs), P([xs[0] + m * gf[0], xs[1] + m * gf[1]]), C.blue, 2.8);
        pen.arrow(P(xs), P([xs[0] + m * lam * gg[0], xs[1] + m * lam * gg[1]]), C.magenta, 2.8);
        pen.text('∇f(x^*)', P([xs[0] + m * gf[0] - 0.08, xs[1] + m * gf[1]]), C.blue, 14, 'right', false, true);
        pen.text('λ∇g(x^*)', P([xs[0] + m * lam * gg[0] + 0.06, xs[1] + m * lam * gg[1]]), C.magenta, 14);
        pen.text('∇f + λ∇g = 0,   λ = ' + fix(lam, 3) + ' ≥ 0,   g(x^*) = 0', [14, h - 16], C.ink, 14, 'left', false, true);
        pen.ctx.restore();
      }
      pen.dot(P(xs), C.ink, 4.5);
      pen.text('x^*', [P(xs)[0] - 8, P(xs)[1] - 10], C.ink, 15, 'right');
    }
  };

  // gimbal lock: the axes a_phi, a_theta, a_psi of the three angle rates; det [a_phi a_theta a_psi] = cos theta
  ANIMS.gimbal3d = {
    ratio: 0.62, seconds: 16, turn: true, still: 0.5,
    label: ['gimbal lock: üç dönme ekseni bir düzleme düşer', 'gimbal lock: the three rotation axes fall into a plane'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, O = [0, 0, 0];
      var th = 90 * DEG * (s < 0.38 ? ease(s / 0.38) : s < 0.62 ? 1 : 1 - ease((s - 0.62) / 0.38));
      var ph = 25 * DEG, ps = 35 * DEG, Rp = Rz(ps);
      var aPsi = [0, 0, 1], aTh = mv(Rp, [0, 1, 0]), aPh = mv(mm(Rp, Ry(th)), [1, 0, 0]);
      var cam = pen.camera(-0.45, 0.32, Math.min(w / 5.6, h / 3.0), w * 0.38, h * 0.56);
      var P = function (q) { return cam.p(q); };
      // a ring around each axis: the motion that angle produces
      var ring = function (a, r, color) {
        var u = norm(cross(a, [0, 0, 1])) > 0.1 ? cross(a, [0, 0, 1]) : cross(a, [1, 0, 0]);
        u = mul(u, 1 / norm(u)); var v = cross(a, u);
        line3(pen, cam, pts2(function (t) { return add(mul(u, r * Math.cos(TAU * t)), mul(v, r * Math.sin(TAU * t))); }, 80), color, 2, O, 0.9, 0.3);
      };
      ring(aPsi, 1.25, C.blue); ring(aTh, 1.02, C.green); ring(aPh, 0.8, C.magenta);
      // the parallelepiped spanned by the three axes (volume |cos theta|)
      var q = 0.75, A = mul(aPh, q), B = mul(aTh, q), Cc = mul(aPsi, q), box = [O, A, add(A, B), B, Cc, add(A, Cc), add(add(A, B), Cc), add(B, Cc)];
      [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) {
        pen.line([P(box[e[0]]), P(box[e[1]])], C.violet, 1.2, null, 0.55);
      });
      pen.fill([P(O), P(A), P(add(A, B)), P(B)], C.violet, 0.08);
      airplane(pen, cam, euler(ph, th, ps), O, 0.75);
      [[aPh, C.magenta, 'a_φ'], [aTh, C.green, 'a_θ'], [aPsi, C.blue, 'a_ψ']].forEach(function (A2) {
        pen.arrow(P(O), P(mul(A2[0], 1.5)), A2[1], 3);
        pen.text(A2[2], P(mul(A2[0], 1.68)), A2[1], 16, 'center', false, true);
      });
      var c = Math.cos(th), locked = Math.abs(c) < 0.01;
      pen.text('θ = ' + fix(th / DEG, 1) + '°', [w - 12, 22], C.ink, 15, 'right', false, true);
      pen.text('ω = φ′ a_φ + θ′ a_θ + ψ′ a_ψ', [w - 12, 48], C.ink, 15, 'right', false, true);
      pen.text('det[a_φ a_θ a_ψ] = cos θ = ' + fix(c, 3), [w - 12, 74], C.violet, 15, 'right', false, true);
      pen.text(locked ? (TR ? 'a_φ = −a_ψ:  rank F_* = 2' : 'a_φ = −a_ψ:  rank F_* = 2') : 'rank F_* = 3',
               [w - 12, h - 16], locked ? C.magenta : C.green, 16, 'right', false, true);
    }
  };

  // the integral curve R(t) = R0 exp(t [w]x) of X(R) = R [w]x; exact exp steps versus additive steps
  ANIMS.so3exp = {
    ratio: 0.6, seconds: 18, turn: true, still: 0.42,
    label: ['SO(3) üzerinde integral eğrisi ve üstel dönüşüm', 'an integral curve on SO(3) and the exponential map'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, O = [0, 0, 0], j, k;
      var R0 = euler(20 * DEG, -15 * DEG, 30 * DEG), om = [0.35, -0.25, 0.9], speed = norm(om);
      var Tfull = TAU / speed, t = Tfull * s, R = mm(R0, expm(mul(om, t)));
      var axis = mv(R0, om);
      var cam = pen.camera(-0.55, 0.3, Math.min(w / 5.2, h / 2.6), w * 0.38, h * 0.54);
      var P = function (q) { return cam.p(q); };
      sphere(pen, cam, O, 0);
      pen.line([P(mul(axis, -1.35 / speed)), P(mul(axis, 1.35 / speed))], C.violet, 1.8, [6, 4]);
      pen.text('R_0ω', P(mul(axis, 1.5 / speed)), C.violet, 15, 'center');
      var colors = [C.magenta, C.green, C.blue];
      for (j = 0; j < 3; j++) {                                        // the circles traced by the axis tips
        var circle = pts2(function (u) { return col(mm(R0, expm(mul(om, Tfull * u))), j); }, 90);
        line3(pen, cam, circle, colors[j], 1, O, 0.35, 0.12);
        line3(pen, cam, pts2(function (u) { return col(mm(R0, expm(mul(om, t * u))), j); }, 60), colors[j], 2.4, O, 0.9, 0.35);
      }
      // ten steps along the x-axis tip: exp steps stay on the circle, additive steps leave the sphere
      var dt = Tfull / 10, Re = R0, Ra = R0, nstep = Math.floor(t / dt + 1e-9);
      for (k = 0; k <= 10; k++) {
        pen.dot(P(col(Re, 0)), C.magenta, k <= nstep ? 3.5 : 2.2, k > nstep);
        if (k <= nstep) {
          var nx = mm(Ra, madd(I3, hat(om), dt)), a0 = col(Ra, 0), a1 = col(nx, 0);
          if (k < nstep) pen.line([P(a0), P(a1)], C.muted, 1.2, [3, 3], 0.8);
          pen.dot(P(a0), C.muted, 3);
          if (k < nstep) Ra = nx;
        }
        Re = mm(Re, expm(mul(om, dt)));
      }
      frame3(pen, cam, R, O, 1, false, ['x', 'y', 'z']);
      for (j = 0; j < 3; j++) {                                        // velocities R [w]x e_j = (R0 w) x (R e_j)
        var e = col(R, j), vel = cross(axis, e);
        pen.arrow(P(e), P(add(e, mul(vel, 0.45))), C.orange, 2, 0.9);
      }
      var x0 = w * 0.7, y0 = h * 0.2;
      pen.text('R(t) = R_0 exp(t[ω]_×)', [x0, y0], C.ink, 15, 'left', false, true);
      pen.text('Ṙ = R[ω]_× ∈ T_RSO(3)', [x0, y0 + 26], C.orange, 15, 'left', false, true);
      var end = pen.text('[ω]_× = ', [x0, y0 + 74], C.ink, 15, 'left', false);
      pen.matrix(hat(om).map(function (r) { return r.map(function (x) { return fix(x, 2); }); }), end + 4, y0 + 74, C.ink, 13);
      pen.text('ω = [ω]_×^∨ = ' + point(om), [x0, y0 + 122], C.ink, 14, 'left', false);
      var e1 = pen.text(TR ? 'pembe:' : 'pink:', [x0, h - 40], C.magenta, 13, 'left', true, true);
      pen.text('R_k exp(Δt[ω]_×)', [e1 + 8, h - 40], C.magenta, 13, 'left', false, true);
      var dA = Math.pow(1 + dt * dt * speed * speed, Math.min(nstep, 10));
      var e2 = pen.text(TR ? 'gri:' : 'grey:', [x0, h - 16], C.muted, 13, 'left', true, true);
      pen.text('R_k + ΔtR_k[ω]_×,  det = ' + fix(dA, 2), [e2 + 8, h - 16], C.muted, 13, 'left', false, true);
    }
  };

  // additive versus multiplicative change of R by delta = (20, 20, 50) degrees, side by side
  ANIMS.pertur = {
    ratio: 0.6, seconds: 14, turn: true, still: 0.55,
    label: ['toplamsal ve çarpımsal öteleme', 'additive and multiplicative perturbation'],
    draw: function (pen, s) {
      var D = data(); if (!D) return noData(pen);
      var w = pen.w, h = pen.h, O = [0, 0, 0];
      var R0 = D.perturbation.R0, d = D.perturbation.delta.map(function (x) { return x * DEG; });
      var u = s < 0.4 ? ease(s / 0.4) : s < 0.75 ? 1 : 1 - ease((s - 0.75) / 0.25);
      var Madd = madd(R0, mm(R0, hat(d)), u), Mmul = mm(R0, expm(mul(d, u)));
      var panel = function (cx, M, title, color) {
        var cam = pen.camera(-0.55, 0.3, Math.min(w / 6.6, h / 3.4), cx, h * 0.5);
        sphere(pen, cam, O, 0);
        line3(pen, cam, pts2(function (t) { return [Math.cos(TAU * t), Math.sin(TAU * t), 0]; }, 72), C.muted, 0.8, O, 0.4, 0.12);
        frame3(pen, cam, R0, O, 1, true);
        airplane(pen, cam, M, O, 0.85);
        frame3(pen, cam, M, O, 1, false, ['x', 'y', 'z']);
        var L = [0, 1, 2].map(function (j) { return norm(col(M, j)); });
        var ang = function (i, j) { return Math.acos(clamp(dot(col(M, i), col(M, j)) / (L[i] * L[j]), -1, 1)) / DEG; };
        pen.text(title, [cx, 22], color, 15, 'center', false, true);
        pen.text('det = ' + fix(det3(M), 2), [cx, h - 62], C.ink, 14, 'center', false, true);
        pen.text((TR ? 'boylar: ' : 'lengths: ') + L.map(function (x) { return fix(x, 2); }).join(TR ? '; ' : ', '), [cx, h - 40], C.ink, 13, 'center', true, true);
        pen.text((TR ? 'açılar: ' : 'angles: ') + [ang(0, 1), ang(0, 2), ang(1, 2)].map(function (x) { return fix(x, 1) + '°'; }).join(TR ? '; ' : ', '), [cx, h - 18], C.ink, 13, 'center', true, true);
      };
      panel(w * 0.25, Madd, 'R + s R[δ]_×', C.magenta);
      panel(w * 0.75, Mmul, 'R exp(s[δ]_×)', C.green);
      pen.text('s = ' + fix(u, 2), [w * 0.5, 48], C.muted, 14, 'center', false);
    }
  };

  // maneuvers A, B, C: the SO(3) and the Euler solutions replayed together (rates applied from the start)
  // one maneuver: the two solutions side by side (rates of the solver applied from the start), and
  // below (plot = true) the angles of the Euler plan with the line theta = 90 deg; u in [0, 1] is the time of the play
  function drawManeuver(pen, D, name, u, top, bottom, plot) {
    var w = pen.w, h = pen.h, O = [0, 0, 0], M = D.maneuvers[name], play = 0.72;
    var N = M.SO3.replay.length - 1, x = u < play ? ease(u / play) * N : N, k = Math.min(N - 1, Math.floor(x)), f = x - k;
    var at = function (rep) { return madd(rep[k], madd(rep[k + 1], rep[k], -1), f); };
    var deg = function (v) { return v.map(function (a) { return fix(a, 0) + '°'; }).join(TR ? '; ' : ', '); };
    var done = u >= play;
    pen.text((TR ? 'Manevra ' : 'Maneuver ') + name + ':  (' + deg(M.start) + ') → (' + deg(M.end) + ')', [w / 2, 20], C.ink, 15, 'center', true, true);
    pen.text('t = ' + fix(x * D.dt, 2) + ' s', [w / 2, 44], C.muted, 14, 'center', false);
    var hh = bottom - top;
    [['SO3', w * 0.25, 'SO(3): Pymanopt'], ['Euler', w * 0.75, 'Euler: CasADi + IPOPT']].forEach(function (p) {
      var sol = M[p[0]], R = at(sol.replay), cam = pen.camera(-0.55, 0.32, Math.min(w / 6.8, hh / 3.6), p[1], top + hh * 0.5);
      sphere(pen, cam, O, 0);
      line3(pen, cam, pts2(function (t) { return [Math.cos(TAU * t), Math.sin(TAU * t), 0]; }, 72), C.muted, 0.8, O, 0.4, 0.12);
      frame3(pen, cam, M.target, O, 1, true);
      var trail = sol.replay.slice(0, k + 1).map(function (r) { return col(r, 0); }).concat([col(R, 0)]);
      line3(pen, cam, trail, C.magenta, 2, O, 0.8, 0.3);
      airplane(pen, cam, R, O, 0.85);
      frame3(pen, cam, R, O, 1, false);
      var err = angleBetween(R, M.target) / DEG, bad = done && sol.miss > 1;
      pen.text(p[2], [p[1], top + 6], C.ink, 14, 'center', true);
      pen.text((TR ? 'hedefe uzaklık: ' : 'distance to target: ') + fix(done ? sol.miss : err, 1) + '°', [p[1], bottom - 24], bad ? C.magenta : done ? C.green : C.ink, 14, 'center', true, true);
      pen.text('J = ' + fix(sol.cost, 2) + ',  ' + sol.iterations + (TR ? ' iterasyon' : ' iterations'), [p[1], bottom - 2], C.muted, 13, 'center', true);
    });
    if (!plot) return;
    // the angles of the Euler plan; roll, pitch, yaw in the colours of the x, y, z axes
    var narrow = w < 520, A = M.Euler.angles, x0 = narrow ? 44 : 64, x1 = w - 16, y0 = bottom + (narrow ? 52 : 34), y1 = h - 28, lo = 90, hi = 90, j, c;
    for (j = 0; j < A.length; j++) for (c = 0; c < 3; c++) { lo = Math.min(lo, A[j][c]); hi = Math.max(hi, A[j][c]); }
    var pad = 0.08 * (hi - lo || 1); lo -= pad; hi += pad;
    var X = function (n) { return x0 + (x1 - x0) * n / N; }, Y = function (a) { return y1 - (y1 - y0) * (a - lo) / (hi - lo); };
    pen.text(TR ? 'Euler planının açıları' : 'angles of the Euler plan', [narrow ? 12 : x0, y0 - (narrow ? 32 : 14)], C.ink, 13, 'left', true);
    pen.line([[x0, y0], [x0, y1], [x1, y1]], C.line, 1);
    [lo + pad, hi - pad].forEach(function (a) { pen.text(fix(a, 0) + '°', [x0 - 6, Y(a) + 4], C.muted, 12, 'right'); });
    pen.line([[x0, Y(90)], [x1, Y(90)]], C.muted, 1, [5, 4]);
    pen.text('θ = 90°', [x0 + 6, Y(90) - 5], C.muted, 12, 'left');
    if (lo < -pad && hi > pad) { pen.line([[x0, Y(0)], [x1, Y(0)]], C.line, 1, [2, 4]); pen.text('0°', [x0 - 6, Y(0) + 4], C.muted, 12, 'right'); }
    var colors = [C.magenta, C.green, C.blue], names = ['ϕ', 'θ', 'ψ'];
    for (c = 0; c < 3; c++) {
      pen.line(A.map(function (a, n) { return [X(n), Y(a[c])]; }), colors[c], 1.8, null, 0.85);
      var a = A[k][c] + (A[k + 1][c] - A[k][c]) * f;
      pen.dot([X(x), Y(a)], colors[c], 3.5);
      pen.text(names[c] + ' = ' + fix(a, 0) + '°', narrow ? [12 + (w - 24) * c / 3, y0 - 12] : [x0 + 150 + 105 * c, y0 - 14], colors[c], 13, 'left');
    }
    pen.line([[X(x), y0], [X(x), y1]], C.ink, 1, [2, 3], 0.6);
    pen.text('t', [x1 + 2, y1 + 14], C.muted, 12, 'right');
  }

  // the three maneuvers one after the other (comparison section)
  ANIMS.manevra = {
    ratio: 0.62, narrow: 0.95, seconds: 27, turn: true, still: 0.97,
    label: ['A, B, C manevraları: iki çözüm yan yana', 'maneuvers A, B, C: the two solutions side by side'],
    draw: function (pen, s) {
      var D = data(); if (!D) return noData(pen);
      var seg = Math.min(2, Math.floor(s * 3));
      drawManeuver(pen, D, ['A', 'B', 'C'][seg], (s * 3 - seg) * 0.72 / 0.62 > 1 ? 1 : (s * 3 - seg) * 0.72 / 0.62, 70, pen.h - 16, false);
    }
  };
  // one maneuver each, under its own section, with the angles of the Euler plan
  ['A', 'B', 'C'].forEach(function (name) {
    ANIMS['manevra' + name] = {
      ratio: 0.84, narrow: 1.35, seconds: 12, turn: true, still: 0.97,
      label: ['Manevra ' + name + ': iki çözüm ve Euler açıları', 'maneuver ' + name + ': the two solutions and the Euler angles'],
      draw: function (pen, s) {
        var D = data(); if (!D) return noData(pen);
        drawManeuver(pen, D, name, s, 66, pen.h * 0.6, true);
      }
    };
  });

  // ================================================================== Review Notes (II)

  // two charts of the paraboloid: psi1(u, v) = (u, v, u^2 + v^2), psi2(s, t) = (s + t, s - t, 2s^2 + 2t^2);
  // the same point p gets the coordinates (u, v) and (s, t) = ((u + v)/2, (u - v)/2)
  ANIMS.paraharita = {
    ratio: 0.66, narrow: 1.45, seconds: 16, turn: true, still: 0.12,
    label: ['paraboloidin iki haritası ve koordinat geçişi', 'two charts of the paraboloid and the change of coordinates'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, small = w < 520, top = 86 * pen.f;
      // the place of the surface and of the two coordinate planes
      var k3, cx, cy, S, box1, box2;
      if (small) {
        k3 = Math.min(w / 3.1, (h * 0.6 - top) / 2.7); cx = w / 2; cy = h * 0.6 - 0.3 * k3;
        S = Math.min(w * 0.38, h * 0.3); box1 = [w * 0.27 - S / 2, h - S - 12]; box2 = [w * 0.73 - S / 2, h - S - 12];
      } else {
        k3 = Math.min(w * 0.6 / 3.1, (h - top - 10) / 2.85); cx = w * 0.3; cy = h - 12 - 0.3 * k3;
        S = Math.min(w * 0.24, h * 0.3); box1 = [w * 0.78 - S / 2, top + 4]; box2 = [w * 0.78 - S / 2, h - S - 14];
      }
      var cam = pen.camera(-0.6, 0.42, k3, cx, cy), P = function (q) { return cam.p(q); };
      var psi1 = function (u, v) { return [u, v, u * u + v * v]; };
      var psi2 = function (a, b) { return [a + b, a - b, 2 * a * a + 2 * b * b]; };
      // the grids of both charts on the same square of M: psi2 lines turn by 45 degrees
      for (k = -4; k <= 4; k++) {
        var c = k / 4;
        pen.line(pts2(function (t) { return P(psi1(c, -1 + 2 * t)); }, 30), C.blue, 1.1, null, 0.5);
        pen.line(pts2(function (t) { return P(psi1(-1 + 2 * t, c)); }, 30), C.blue, 1.1, null, 0.5);
      }
      for (k = -4; k <= 4; k++) {                    // s = const and t = const, inside the square |s| + |t| <= 1
        var a0 = k / 4, half = 1 - Math.abs(a0);
        if (half < 0.01) continue;
        pen.line(pts2(function (t) { return P(psi2(a0, -half + 2 * half * t)); }, 30), C.orange, 1.1, [4, 3], 0.7);
        pen.line(pts2(function (t) { return P(psi2(-half + 2 * half * t, a0)); }, 30), C.orange, 1.1, [4, 3], 0.7);
      }
      // the moving point
      var u = 0.7 * Math.cos(TAU * s), v = 0.5 * Math.sin(2 * TAU * s), ss = (u + v) / 2, tt = (u - v) / 2, p = psi1(u, v);
      pen.dot(P(p), C.magenta, 5.5);
      pen.text('p', [P(p)[0] + 9, P(p)[1] - 10], C.magenta, 15);
      // a coordinate plane: its grid, the image of the square (dashed in the second one) and the point
      var plane = function (b, tint, names, q, other) {
        var X = function (x) { return b[0] + S * (x + 1) / 2; }, Y = function (y) { return b[1] + S * (1 - y) / 2; };
        pen.fill([[X(-1), Y(-1)], [X(1), Y(-1)], [X(1), Y(1)], [X(-1), Y(1)]], tint, 0.07);
        for (var i = -4; i <= 4; i++) {
          pen.line([[X(i / 4), Y(-1)], [X(i / 4), Y(1)]], tint, 1, null, i === 0 ? 0.7 : 0.3);
          pen.line([[X(-1), Y(i / 4)], [X(1), Y(i / 4)]], tint, 1, null, i === 0 ? 0.7 : 0.3);
        }
        if (other) pen.line([[X(0), Y(1)], [X(1), Y(0)], [X(0), Y(-1)], [X(-1), Y(0)], [X(0), Y(1)]], C.muted, 1.2, [5, 4]);
        pen.text(names[0], [X(1) - 6, Y(0) + 12], tint, 13);
        pen.text(names[1], [X(0) + 10, Y(1) + 8], tint, 13);
        pen.dot([X(q[0]), Y(q[1])], C.magenta, 5);
        pen.text(names[2] + ' = ' + point([+q[0].toFixed(2), +q[1].toFixed(2)]), [b[0], b[1] - 11], tint, 13);
      };
      plane(box1, C.blue, ['u', 'v', '(u, v)'], [u, v], false);
      plane(box2, C.orange, ['s', 't', '(s, t)'], [ss, tt], true);
      // the change of coordinates between the two planes
      if (small) {
        pen.arrow([box1[0] + S + 4, box1[1] + S * 0.5], [box2[0] - 4, box2[1] + S * 0.5], C.magenta, 1.8);
      } else {
        pen.arrow([box1[0] - 10, box1[1] + S + 4], [box2[0] - 10, box2[1] - 22], C.magenta, 1.8);
        pen.text('ψ_2^{−1}∘ψ_1', [box1[0] - 16, (box1[1] + S + box2[1]) / 2 - 8], C.magenta, 15, 'right');
      }
      pen.text('ψ_1(u, v) = (u, v, u^2 + v^2)', [14, 20 * pen.f + 2], C.blue, 15, 'left', false, true);
      pen.text('ψ_2(s, t) = (s + t, s − t, 2s^2 + 2t^2)', [14, 44 * pen.f + 2], C.orange, 15, 'left', false, true);
      pen.text('(ψ_2^{−1}∘ψ_1)(u, v) = ((u + v)/2, (u − v)/2)', [14, 68 * pen.f + 2], C.magenta, 15, 'left', false, true);
    }
  };

  // F(t) = (t, t^2) is an immersion, H(t) = (t^2, t^3) is not one at t = 0: there H'(0) = 0
  ANIMS.kasp = {
    ratio: 0.5, narrow: 1.1, seconds: 12, still: 0.25,
    label: ['eğrilerde immersiyon: F′(t) ≠ 0, ama H′(0) = 0', 'immersions among curves: F′(t) ≠ 0, but H′(0) = 0'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, small = w < 520;
      var wv = Math.sin(TAU * s), hold = 0.16;
      var t = Math.abs(wv) < hold ? 0 : 1.15 * Math.sign(wv) * (Math.abs(wv) - hold) / (1 - hold);
      // one picture: the curve c on [-1.2, 1.2], the point c(t) and the velocity c'(t)
      var panel = function (x0, y0, W, H, c, d, xr, yr, col, name, formula) {
        var sc = Math.min(W / (xr[1] - xr[0]), (H - 70) / (yr[1] - yr[0]));
        var ox = x0 + (W - sc * (xr[1] - xr[0])) / 2 - sc * xr[0], oy = y0 + 64 + sc * yr[1];
        var Q = function (q) { return [ox + sc * q[0], oy - sc * q[1]]; };
        pen.line([Q([xr[0], 0]), Q([xr[1], 0])], C.line, 1); pen.line([Q([0, yr[0]]), Q([0, yr[1]])], C.line, 1);
        pen.line(pts2(function (r) { return Q(c(-1.2 + 2.4 * r)); }, 80), col, 2);
        var p = c(t), v = d(t), q = 0.25;
        pen.dot(Q(p), C.ink, 4.5);
        if (Math.hypot(v[0], v[1]) * q * sc > 4) pen.arrow(Q(p), Q([p[0] + q * v[0], p[1] + q * v[1]]), C.magenta, 2.4);
        else pen.dot(Q(p), C.magenta, 7, true);
        pen.text(formula, [x0 + 6, y0 + 16], col, 15, 'left', false, true);
        pen.text(name + '′(t) = ' + point([+v[0].toFixed(2), +v[1].toFixed(2)]), [x0 + 6, y0 + 40], C.magenta, 15, 'left', false, true);
      };
      var F = function (r) { return [r, r * r]; }, dF = function (r) { return [1, 2 * r]; };
      var H = function (r) { return [r * r, r * r * r]; }, dH = function (r) { return [2 * r, 3 * r * r]; };
      var W = small ? w : w / 2, Hh = small ? h / 2 : h;
      panel(0, 0, W - 8, Hh, F, dF, [-1.3, 1.3], [-0.2, 1.5], C.blue, 'F', 'F(t) = (t, t^2)');
      panel(small ? 0 : W + 8, small ? Hh : 0, W - 8, Hh, H, dH, [-0.2, 1.5], [-1.8, 1.8], C.orange, 'H', 'H(t) = (t^2, t^3)');
      var msg = t === 0 ? (TR ? 't = 0:  H′(0) = (0, 0), immersiyon değil' : 't = 0:  H′(0) = (0, 0), not an immersion')
                        : 't = ' + fix(t, 2);
      pen.text(msg, [w - 10, h - 14], t === 0 ? C.magenta : C.muted, 14, 'right', true, true);
    }
  };

  // the helix F(t) = (cos 2 pi t, sin 2 pi t, t): F'(t) is never zero, so rank J_F = 1 = m
  ANIMS.helis = {
    ratio: 0.62, narrow: 1.05, seconds: 14, turn: true, still: 0.3,
    label: ['helis bir immersiyondur: F′(t) hiç sıfır olmaz', 'the helix is an immersion: F′(t) is never zero'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, small = w < 520, top = 80 * pen.f, i;
      var k3 = Math.min(w / (small ? 3 : 4.6), (h - top - 16) / 2.5);
      var cam = pen.camera(0.3, 0.32, k3, small ? w / 2 : w * 0.62, top + (h - top) / 2 + 4), P = function (q) { return cam.p(q); };
      var F = function (t) { return [Math.cos(TAU * t), Math.sin(TAU * t), t]; };
      var dF = function (t) { return [-TAU * Math.sin(TAU * t), TAU * Math.cos(TAU * t), 1]; };
      pen.line([P([0, 0, -1.25]), P([0, 0, 1.3])], C.muted, 1, [4, 4], 0.7);
      pen.text('z', [P([0, 0, 1.42])[0], P([0, 0, 1.42])[1]], C.muted, 14, 'center');
      // the helix, its back half faint
      for (i = 0; i < 200; i++) {
        var a = -1 + 2 * i / 200, b = -1 + 2 * (i + 1) / 200, m = F((a + b) / 2);
        pen.line([P(F(a)), P(F(b))], C.blue, 2, null, cam.depth([m[0], m[1], 0]) >= 0 ? 1 : 0.3);
      }
      var t = -1 + 2 * s, p = F(t), v = dF(t), q = 0.11;
      pen.arrow(P(p), P(add(p, mul(v, q))), C.magenta, 2.6);
      pen.dot(P(p), C.ink, 4.5);
      pen.text('F′(t)', [P(add(p, mul(v, q * 1.12)))[0], P(add(p, mul(v, q * 1.12)))[1] - 10], C.magenta, 15, 'center', false, true);
      pen.text('F(t) = (cos 2πt, sin 2πt, t)', [14, 20 * pen.f + 2], C.blue, 15, 'left', false, true);
      pen.text('F′(t) = (−2π sin 2πt, 2π cos 2πt, 1)', [14, 44 * pen.f + 2], C.magenta, 15, 'left', false, true);
      pen.text(TR ? 'üçüncü bileşen 1 ≠ 0  ⇒  rank J_F = 1 = m' : 'third component 1 ≠ 0  ⇒  rank J_F = 1 = m', [14, 68 * pen.f + 2], C.green, 14, 'left', true, true);
      pen.text('t = ' + fix(t, 2) + ',   |F′(t)| = ' + fix(norm(v), 2), [w - 10, h - 14], C.muted, 14, 'right', false, true);
      pen.text(TR ? 'boyut 1, eş boyut 3 − 1 = 2' : 'dimension 1, codimension 3 − 1 = 2', [14, h - 14], C.ink, 14, 'left', true, true);
    }
  };

  // the submersion F(x, y, z) = (x, y): the fiber over (a, b) is the vertical line {(a, b, z)}
  ANIMS.lif = {
    ratio: 0.62, narrow: 1.05, seconds: 16, turn: true, still: 0.2,
    label: ['submersiyon F(x, y, z) = (x, y) ve lifleri', 'the submersion F(x, y, z) = (x, y) and its fibers'],
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, small = w < 520, top = 80 * pen.f, k, j;
      var k3 = Math.min(w / (small ? 3.2 : 5), (h - top - 30) / 2.45);
      var cam = pen.camera(-0.55, 0.38, k3, small ? w / 2 : w * 0.64, h - 14 - 0.55 * k3), P = function (q) { return cam.p(q); };
      // the target plane E^2 (z = 0) and some fibers
      for (k = -4; k <= 4; k++) {
        pen.line([P([k / 4, -1, 0]), P([k / 4, 1, 0])], C.line, 1);
        pen.line([P([-1, k / 4, 0]), P([1, k / 4, 0])], C.line, 1);
      }
      for (k = -2; k <= 2; k++) for (j = -2; j <= 2; j++) pen.line([P([k / 2.5, j / 2.5, 0]), P([k / 2.5, j / 2.5, 1.45])], C.muted, 1, null, 0.22);
      pen.text('E^2', P([1.15, 1.05, 0]), C.muted, 14, 'center');
      // a point q = (a, b) moves slowly in the plane; p moves fast up and down its fiber
      var a = 0.6 * Math.cos(TAU * s + 0.6), b = 0.6 * Math.sin(TAU * s + 0.6), z = 0.75 + 0.6 * Math.sin(3 * TAU * s);
      pen.line([P([a, b, -0.05]), P([a, b, 1.5])], C.magenta, 2.4);
      pen.line([P([a, b, z]), P([a, b, 0])], C.ink, 1.2, [4, 4]);
      pen.dot(P([a, b, 0]), C.orange, 5.5);
      pen.dot(P([a, b, z]), C.blue, 5);
      pen.text('F(p) = q', [P([a, b, 0])[0] + 10, P([a, b, 0])[1] + 14], C.orange, 14);
      pen.text('p', [P([a, b, z])[0] + 10, P([a, b, z])[1] - 6], C.blue, 15);
      pen.text('F^{−1}(q)', [P([a, b, 1.5])[0] + 8, P([a, b, 1.5])[1] + 2], C.magenta, 15, 'left', false, true);
      pen.text('F(x, y, z) = (x, y),   q = (a, b) = ' + point([+a.toFixed(2), +b.toFixed(2)]), [14, 20 * pen.f + 2], C.orange, 15, 'left', false, true);
      pen.text('F^{−1}({q}) = {(a, b, z) : z ∈ ℝ}', [14, 44 * pen.f + 2], C.magenta, 15, 'left', false, true);
      pen.text(TR ? 'rank J_F = 2 = n  ⇒  submersiyon;  lifin boyutu 3 − 2 = 1' : 'rank J_F = 2 = n  ⇒  submersion;  fiber dimension 3 − 2 = 1',
               [14, 68 * pen.f + 2], C.green, 14, 'left', true, true);
    }
  };

  // ------------------------------------------------------------------ mounting
  // A strip above each canvas: pause / play and restart; for a 3D picture also zoom, reset view and
  // full screen. Dragging turns a 3D picture (the camera only; the mathematics keeps running).
  var running = [], count = 0;
  var ICON = {
    play: 'M7 4v16l13-8z', pause: 'M8 5v14M16 5v14', restart: 'M19 5v14L8 12zM5 5v14',
    plus: 'M5 12h14M12 5v14', minus: 'M5 12h14', reset: 'M4 11a8 8 0 1 1 2 7M4 4v7h7',
    expand: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6', shrink: 'M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICON[name] + '"/></svg>';
  }
  function button(strip, name, title, action) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tool'; b.innerHTML = icon(name); b.title = title; b.setAttribute('aria-label', title);
    b.addEventListener('click', action); strip.appendChild(b);
    return b;
  }
  function fullElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }

  function mount(fig) {
    var spec = ANIMS[fig.dataset.anim];
    if (!spec) return;
    var canvas = fig.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    var item = { fig: fig, spec: spec, canvas: canvas, ctx: ctx, phase: still && spec.still !== undefined ? spec.still : 0.3, paused: still,
                 visible: false, w: 0, h: 0, view: { yaw: 0, pitch: 0, zoom: 1 } };
    // a name for screen readers; the caption under the picture is its description
    if (spec.label) canvas.setAttribute('aria-label', (TR ? 'Animasyon: ' : 'Animation: ') + spec.label[TR ? 0 : 1]);
    var cap = fig.querySelector('figcaption');
    if (cap) { cap.id = cap.id || 'anim-caption-' + (++count); canvas.setAttribute('aria-describedby', cap.id); }
    canvas.tabIndex = 0;
    if (spec.turn) canvas.classList.add('turn');

    var strip = document.createElement('div');
    strip.className = 'anim-tools';
    var play = button(strip, 'pause', '', function () { setPaused(!item.paused); });
    button(strip, 'restart', TR ? 'Baştan başlat' : 'Restart', function () { item.phase = 0; setPaused(false); draw(item); });
    var space = document.createElement('small');
    strip.appendChild(space);
    var level = 0, out;
    function zoom(step) {
      level = clamp(level + step, -3, 4);
      item.view.zoom = Math.pow(1.2, level);
      out.textContent = Math.round(item.view.zoom * 100) + '%';
      draw(item);
    }
    if (spec.turn) {
      space.textContent = TR ? 'Döndürmek için sürükleyin' : 'Drag to rotate';
      button(strip, 'minus', TR ? 'Uzaklaştır' : 'Zoom out', function () { zoom(-1); });
      out = document.createElement('output'); strip.appendChild(out);
      button(strip, 'plus', TR ? 'Yakınlaştır' : 'Zoom in', function () { zoom(1); });
      button(strip, 'reset', TR ? 'Görünümü sıfırla' : 'Reset view', function () { item.view.yaw = 0; item.view.pitch = 0; zoom(-level); });
      zoom(0);
    }
    var full = null;
    if (fig.requestFullscreen || fig.webkitRequestFullscreen) {
      full = button(strip, 'expand', TR ? 'Tam ekran' : 'Full screen', function () {
        if (fullElement() === fig) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else (fig.requestFullscreen || fig.webkitRequestFullscreen).call(fig);
      });
    }
    fig.insertBefore(strip, canvas);

    function setPaused(p) {
      item.paused = p;
      fig.classList.toggle('paused', p);
      var t = p ? (TR ? 'Oynat' : 'Play') : (TR ? 'Duraklat' : 'Pause');
      play.innerHTML = icon(p ? 'play' : 'pause'); play.title = t; play.setAttribute('aria-label', t);
    }
    setPaused(item.paused);

    // drag to turn (3D); a click without a drag pauses or plays
    var drag = null;
    canvas.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, moved: false };
      if (spec.turn && canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag || !spec.turn) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true; drag.x = e.clientX; drag.y = e.clientY;
      item.view.yaw += dx * 0.01;
      item.view.pitch = clamp(item.view.pitch + dy * 0.01, -2, 2);
      draw(item);
    });
    canvas.addEventListener('pointerup', function () { if (drag && !drag.moved) setPaused(!item.paused); drag = null; });
    canvas.addEventListener('pointercancel', function () { drag = null; });
    canvas.addEventListener('wheel', function (e) {                // only in full screen: the page keeps its scrolling
      if (!spec.turn || fullElement() !== fig) return;
      e.preventDefault(); zoom(e.deltaY < 0 ? 1 : -1);
    }, { passive: false });
    canvas.addEventListener('keydown', function (e) {
      var k = e.key, turn = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[k];
      if (k === ' ' || k === 'k') { setPaused(!item.paused); e.preventDefault(); }
      else if (spec.turn && turn) { item.view.yaw += turn[0]; item.view.pitch = clamp(item.view.pitch + turn[1], -2, 2); draw(item); e.preventDefault(); }
      else if (spec.turn && (k === '+' || k === '=')) zoom(1);
      else if (spec.turn && k === '-') zoom(-1);
      else if (spec.turn && k === '0') { item.view.yaw = 0; item.view.pitch = 0; zoom(-level); }
    });

    function size() {
      var big = fullElement() === fig;
      if (big) {
        var room = window.innerHeight - strip.offsetHeight - (cap ? cap.offsetHeight : 0) - 56;
        var W = Math.floor(Math.min(window.innerWidth - 48, room / spec.ratio));
        canvas.style.width = strip.style.width = W + 'px';
      } else canvas.style.width = strip.style.width = '';
      if (full) { var t = big ? (TR ? 'Tam ekrandan çık' : 'Exit full screen') : (TR ? 'Tam ekran' : 'Full screen'); full.innerHTML = icon(big ? 'shrink' : 'expand'); full.title = t; full.setAttribute('aria-label', t); }
      var w = canvas.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w) return;                                    // inside a closed solution: sized when it opens
      item.w = w; item.h = Math.round(w * (w < 520 && spec.narrow ? spec.narrow : spec.ratio));   // narrow: a taller picture on phones
      canvas.style.height = item.h + 'px';
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(item.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(item);
    }
    item.size = size;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { item.visible = entries[0].isIntersecting; }).observe(fig);
    } else item.visible = true;
    running.push(item);
    size();
  }

  function draw(item) {
    if (!item.w) return;
    var ctx = item.ctx;
    ctx.clearRect(0, 0, item.w, item.h);
    item.spec.draw(new Pen(ctx, item.w, item.h, item.view), item.phase % 1);
  }

  var last = 0;
  function tick(time) {
    var dt = last ? Math.min(0.1, (time - last) / 1000) : 0;
    last = time;
    running.forEach(function (item) {
      if (item.visible && !item.paused && item.w) {           // off the screen: no drawing at all
        item.phase = (item.phase + dt / item.spec.seconds) % 1;
        draw(item);
      }
    });
    requestAnimationFrame(tick);
  }

  function start() {
    var figs = document.querySelectorAll('figure.anim');
    if (!figs.length) return;
    readColors();
    figs.forEach(mount);
    var resize = function () { running.forEach(function (i) { i.size(); }); };
    window.addEventListener('resize', resize);
    document.addEventListener('fullscreenchange', resize);
    document.addEventListener('webkitfullscreenchange', resize);
    // a solution box that opens: size the animations inside it
    document.addEventListener('toggle', function (e) {
      if (e.target.tagName === 'DETAILS' && e.target.open) running.forEach(function (i) { if (e.target.contains(i.fig)) i.size(); });
    }, true);
    document.addEventListener('themechange', function () { readColors(); running.forEach(draw); });
    // the math font may arrive after the first frame
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { running.forEach(draw); });
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
