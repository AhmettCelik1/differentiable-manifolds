/* figures.js  --  Small looping animations in the lecture notes.

   The LaTeX source of the notes marks the place of an animation with \animasyon[caption]{name}
   (empty in the PDF). build.py turns it into <figure class="anim" data-anim="name"><canvas>.
   Each animation below draws one frame for a phase s in [0, 1); the frames repeat.

     stereo    stereographic projection f(P) = (2p1/(2-p3), 2p2/(2-p3)) of x^2+y^2+(z-1)^2 = 1
     sekiz     a small disc slides along the figure eight; at the crossing it sees an X
     hiz       alpha(t) = phi(t, t^2) on phi(u,v) = (u, v, u^2+v^2): alpha' = phi_u + 2t phi_v
     akis      the flow phi_t(x,y) = (x e^t, y e^-t) of X = x d/dx - y d/dy
     atlas     six charts psi_i: D -> W_i (hemispheres) are added one by one; together an atlas of S^2
     parantez  X = d/dx, Y = x d/dy: going t along X, Y, -X, -Y leaves the gap t^2 [X,Y] = t^2 d/dy

   A click pauses or continues. An animation runs only while it is on the screen, and readers
   who ask for less motion see one still frame.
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
  function Pen(ctx, w, h) {
    this.ctx = ctx; this.w = w; this.h = h;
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
      var pieces = q[0].match(upright ? /[\s\S]+/g : /[A-Za-zα-ωφϕ]+|[^A-Za-zα-ωφϕ]+/g) || [];
      pieces.forEach(function (txt, j) {
        runs.push({ txt: txt, lev: q[1], letter: /^[A-Za-zα-ωφϕ]/.test(txt),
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

  // ------------------------------------------------------------------ the animations
  var ANIMS = {};

  // stereographic projection from N = (0,0,2) of the sphere x^2 + y^2 + (z-1)^2 = 1 onto z = 0
  ANIMS.stereo = {
    ratio: 0.56, seconds: 14,
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, cam = new Camera(0.55, 0.32, Math.min(w / 8.2, h / 4.6), w * 0.5, h * 0.74);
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
    ratio: 0.58, seconds: 12,
    draw: function (pen, s) {
      var w = pen.w, h = pen.h, k, j, Z = 0.42;          // heights drawn at 42%: a linear change, tangent stays tangent
      var L = function (q) { return [q[0], q[1], Z * q[2]]; };
      var cam = new Camera(-0.85, 0.42, Math.min(w / 6.4, h / 3.6), w * 0.63, h * 0.83);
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
    ratio: 0.56, seconds: 16, still: 0.95,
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
      var cx = w * 0.53, cy = h * 0.53, cam = new Camera(-2.25, 0.35, r, cx, cy);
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

  // ------------------------------------------------------------------ mounting
  var running = [];

  function mount(fig) {
    var spec = ANIMS[fig.dataset.anim];
    if (!spec) return;
    var canvas = fig.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    var item = { fig: fig, spec: spec, canvas: canvas, ctx: ctx, phase: still && spec.still !== undefined ? spec.still : 0.3, paused: still, visible: false, w: 0, h: 0 };
    function size() {
      var w = canvas.clientWidth, dpr = window.devicePixelRatio || 1;
      item.w = w; item.h = Math.round(w * spec.ratio);
      canvas.style.height = item.h + 'px';
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(item.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(item);
    }
    item.size = size;
    canvas.addEventListener('click', function () {
      item.paused = !item.paused;
      fig.classList.toggle('paused', item.paused);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { item.visible = entries[0].isIntersecting; }).observe(fig);
    } else item.visible = true;
    if (still) fig.classList.add('paused');
    running.push(item);
    size();
  }

  function draw(item) {
    var ctx = item.ctx;
    ctx.clearRect(0, 0, item.w, item.h);
    item.spec.draw(new Pen(ctx, item.w, item.h), item.phase % 1);
  }

  var last = 0;
  function tick(time) {
    var dt = last ? Math.min(0.1, (time - last) / 1000) : 0;
    last = time;
    running.forEach(function (item) {
      if (item.visible && !item.paused) {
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
    window.addEventListener('resize', function () { running.forEach(function (i) { i.size(); }); });
    document.addEventListener('themechange', function () { readColors(); running.forEach(draw); });
    // the math font may arrive after the first frame
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { running.forEach(draw); });
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
