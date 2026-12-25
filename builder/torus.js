/* The torus of the site (taken from the old interactive textbook).
   - Every page: the sphere S^2 as the logo in the sidebar, in the colours of the torus. It turns
     slowly about its axis and carries a chart; the tangent plane T_pS^2 with a tangent vector X_p
     goes round a circle on its front half.
     The tab icon is the still torus with its tangent plane.
   - Home page: a tour of the course on the same torus. Ten short scenes, one topic each, in the
     order of the chapters: Hausdorff, charts and atlas, SO(3), embedding, tangent space, 1-forms,
     Lie bracket, flow, parallel transport, curvature. Under the picture: the topic with a link to
     its chapter, its formula, and one dot per scene (a dot jumps to its scene). A click on the
     picture, or the pause button, stops and continues the tour.
   Both stop when off screen or when the tab is hidden; with reduced motion they stand still
   (the tour then changes scene only by its dots). */
(function () {
  'use strict';
  var TAU = 2 * Math.PI, TR = document.documentElement.lang === 'tr';
  var add = function (a, b) { return a.map(function (x, i) { return x + b[i]; }); };
  var mul = function (k, a) { return a.map(function (x) { return k * x; }); };
  var dot = function (a, b) { return a.reduce(function (s, x, i) { return s + x * b[i]; }, 0); };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var unit = function (a) { return mul(1 / (Math.hypot.apply(null, a) || 1), a); };
  var clamp = function (x, lo, hi) { return Math.max(lo, Math.min(hi, x)); };
  var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // torus with radii R and r, seen from the height angle e
  var R = 1, r = 0.43, e = 0.75;
  var look = [0, -Math.cos(e), Math.sin(e)];                       // direction towards the reader
  function at(u, v) { return [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)]; }
  function normal(u, v) { return [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)]; }
  function tangents(u, v) {                                         // unit tangent vectors in the u and v directions
    return [[-Math.sin(u), Math.cos(u), 0], [-Math.sin(v) * Math.cos(u), -Math.sin(v) * Math.sin(u), Math.cos(v)]];
  }
  function screen(p) { return [p[0], -(p[2] * Math.cos(e) + p[1] * Math.sin(e))]; }
  // how well the point (u, v) is seen: 0 on the far side of the tube, 1 when it faces us
  function vis(u, v) { return clamp((dot(normal(u, v), look) + 0.05) * 5, 0, 1); }
  var LOGO_BOX = [-1.5, -1.38, 3, 2.62];                            // left, top, width, height
  var WIDE_BOX = [-1.78, -1.4, 3.56, 2.66];                         // room for the moving plane
  var LIGHT = unit([-0.45, -0.35, 0.9]);

  // the colour of the torus: blue to violet from left to right, lit from the upper left
  function brightness(n) { return 0.5 + 0.5 * Math.max(0, dot(n, LIGHT)); }
  function faceColor(mid, n) {
    var s = brightness(n), k = (mid[0] + R + r) / (2 * R + 2 * r);
    return [[64, 163], [99, 88], [216, 196]].map(function (ab) {
      return Math.round(255 - (255 - (ab[0] + (ab[1] - ab[0]) * k)) * (1.22 - 0.55 * s)) * (0.55 + 0.45 * s) | 0;
    });
  }
  // the faces of the torus that can be seen, far ones first
  var FACES = [];
  (function () {
    var N = 44, K = 20;
    for (var i = 0; i < N; i++) for (var j = 0; j < K; j++) {
      var u = TAU * i / N, v = TAU * j / K, du = TAU / N, dv = TAU / K;
      var mid = at(u + du / 2, v + dv / 2), n = normal(u + du / 2, v + dv / 2);
      if (dot(n, look) < -0.12) continue;                          // this face looks away from us
      FACES.push({ u: u + du / 2, v: v + dv / 2, depth: dot(mid, look), n: n, color: faceColor(mid, n),
                   corners: [at(u, v), at(u + du, v), at(u + du, v + dv), at(u, v + dv)] });
    }
    FACES.sort(function (f, g) { return f.depth - g.depth; });
  })();

  // the torus as an SVG picture; the logo also shows a tangent plane and a tangent vector
  function torusSvg(plane, box) {
    var path = function (points, style) {
      return '<path d="M' + points.map(function (p) { return screen(p).map(function (x) { return x.toFixed(3); }).join(' '); }).join('L') + '" ' + style + '/>';
    };
    var faces = FACES.map(function (f) {
      return path(f.corners, 'fill="rgb(' + f.color + ')" stroke="rgb(' + f.color + ')" stroke-width=".006"');
    });
    var top = '';
    if (plane) {
      var pu = -2.45, pv = 0.8, p = at(pu, pv), t = tangents(pu, pv), q = 0.4;
      var on = function (a, b) { return add(p, add(mul(a, t[0]), mul(b, t[1]))); }, tip = on(0.6, 0.2), xy = screen(p);
      top = path([on(-q, -q), on(q, -q), on(q, q), on(-q, q), on(-q, -q)], 'fill="#fff" fill-opacity=".8" stroke="#5f3dc4" stroke-width=".014" stroke-linejoin="round"')
        + path([p, tip], 'stroke="#222" stroke-width=".035" stroke-linecap="round"')
        + path([on(0.5, 0.24), tip, on(0.54, 0.09)], 'fill="none" stroke="#222" stroke-width=".035" stroke-linecap="round" stroke-linejoin="round"')
        + '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r=".045" fill="#222"/>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box.join(' ') + '" aria-hidden="true">' + faces.join('') + top + '</svg>';
  }

  // ------------------------------------------------------------------ a canvas lying on the torus picture
  function stage(host, picture) {
    host.innerHTML = (picture || torusSvg(false, WIDE_BOX)) + '<canvas aria-hidden="true"></canvas>';
    var S = { svg: host.querySelector('svg'), canvas: host.querySelector('canvas'), box: WIDE_BOX, w: 0, scale: 1 };
    var ctx = S.ctx = S.canvas.getContext('2d');
    // the canvas lies exactly on the picture; set here so it also holds with an old style sheet
    host.style.position = 'relative';
    S.canvas.style.position = 'absolute';
    S.px = function (p) { var xy = screen(p); return [(xy[0] - S.box[0]) * S.scale, (xy[1] - S.box[1]) * S.scale]; };
    S.bx = function (x, y) { return [(x - S.box[0]) * S.scale, (y - S.box[1]) * S.scale]; };   // a point of the picture box
    S.fit = function () {                                           // size the canvas, clear it; false when hidden
      var pic = S.svg.getBoundingClientRect(), frame = host.getBoundingClientRect(), w = pic.width;
      if (!w) return false;
      var k = Math.min(window.devicePixelRatio || 1, 2), h = w * S.box[3] / S.box[2];
      if (S.canvas.width !== Math.round(w * k)) { S.canvas.width = Math.round(w * k); S.canvas.height = Math.round(h * k); }
      S.canvas.style.width = w + 'px'; S.canvas.style.height = h + 'px';
      S.canvas.style.left = (pic.left - frame.left) + 'px'; S.canvas.style.top = (pic.top - frame.top) + 'px';
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, w, h); ctx.globalAlpha = 1;
      S.w = w; S.h = h; S.k = k; S.scale = w / S.box[2];
      return true;
    };
    S.line = function (points) { ctx.beginPath(); points.forEach(function (p) { ctx.lineTo.apply(ctx, S.px(p)); }); };
    S.arrow2 = function (a0, a1, color, width, head) {               // in canvas pixels
      var l = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), h = Math.min(head, l * 0.7);
      if (l < 1) return;
      var a = (a1[0] - a0[0]) / l, b = (a1[1] - a0[1]) / l;
      ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0] - a * h * 0.8, a1[1] - b * h * 0.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a1[0], a1[1]);
      ctx.lineTo(a1[0] - a * h - b * h * 0.5, a1[1] - b * h + a * h * 0.5);
      ctx.lineTo(a1[0] - a * h + b * h * 0.5, a1[1] - b * h - a * h * 0.5); ctx.fill();
    };
    S.arrow = function (p, w, color, width, head) { S.arrow2(S.px(p), S.px(add(p, w)), color, width, head); };   // from p to p + w
    S.dot = function (p, color, rad) {
      var c = S.px(p); ctx.beginPath(); ctx.arc(c[0], c[1], rad, 0, TAU); ctx.fillStyle = color; ctx.fill();
    };
    return S;
  }

  // run step(dt) on every frame while the picture is on the screen and the tab is shown
  function run(host, step) {
    var last = null, visible = true;
    function frame(now) {
      var dt = last === null ? 0 : Math.min((now - last) / 1000, 0.1);
      last = now;
      if (visible && !document.hidden) step(dt);
      window.requestAnimationFrame(frame);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { visible = entries[entries.length - 1].isIntersecting; }).observe(host);
    }
    window.addEventListener('resize', function () { step(0); });
    step(0);
    window.requestAnimationFrame(frame);
  }
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ------------------------------------------------------------------ the flow X = d/du + 0.7 cos(2u) d/dv
  var bend = function (c, u) { return c + 0.35 * Math.sin(2 * u); };   // its integral curves v = c + 0.35 sin(2u)
  var field = function (u, v) {                                          // unit vector in the direction of X
    var t = tangents(u, v);
    return unit(add(mul(R + r * Math.cos(v), t[0]), mul(r * 0.7 * Math.cos(2 * u), t[1])));
  };
  // small = the sidebar logo: no field arrows and thicker lines; fade multiplies every opacity
  function paintFlow(S, time, small, fade) {
    var ctx = S.ctx, w = S.w, thick = small ? 1.5 : 1, i, j;
    // the vector field: arrows fade out where the surface turns away from us
    for (j = 0; j < 9 && !small; j++) for (i = 0; i < 13; i++) {
      var u0 = TAU * (i + (j % 2) / 2) / 13 + time * 0.22, v0 = bend(TAU * j / 9, u0), seen = dot(normal(u0, v0), look);
      ctx.globalAlpha = clamp((seen - 0.08) * 3, 0, 0.9) * fade;
      if (ctx.globalAlpha > 0.02) S.arrow(at(u0, v0), mul(0.21, field(u0, v0)), '#fff', w * 0.0052, w * 0.024);
    }
    // the path of p, its tangent plane and the vector X_p
    var u = time * 0.36, v = bend(1.35, u), p = at(u, v), t = tangents(u, v), q = 0.36;
    var on = function (a, b) { return add(p, add(mul(a, t[0]), mul(b, t[1]))); };
    // the trail: 14 lines on top of each other, each one shorter, so it fades out behind p
    ctx.globalAlpha = 0.16 * fade; ctx.strokeStyle = '#fff'; ctx.lineWidth = w * 0.009 * thick; ctx.lineCap = 'butt'; ctx.setLineDash([]);
    for (var n = 1; n <= 14; n++) {
      var pts = [];
      for (var m = 0; m <= 40; m++) { var s = u - 0.11 * n + 0.11 * n * m / 40; pts.push(at(s, bend(1.35, s))); }
      S.line(pts); ctx.stroke();
    }
    ctx.globalAlpha = 0.82 * fade; S.line([on(-q, -q), on(q, -q), on(q, q), on(-q, q)]); ctx.closePath(); ctx.fillStyle = PLANE; ctx.fill();
    ctx.globalAlpha = fade; ctx.strokeStyle = PEDGE; ctx.lineWidth = w * 0.005 * thick; ctx.lineJoin = 'round'; ctx.stroke();
    S.arrow(p, mul(0.6, field(u, v)), '#222', w * 0.011 * thick, w * 0.05 * (small ? 1.4 : 1));
    S.dot(p, '#222', w * 0.0145 * (small ? 1.5 : 1));
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ the sidebar logo: the sphere S^2
  // Made like the torus: flat faces, blue on the left and violet on the right, lit from the upper left.
  // The sphere turns slowly about its axis and carries a chart (a small grid in blue and orange).
  // The tangent plane T_pS^2 (frosted glass with a violet edge, as on the torus) with a tangent vector
  // X_p goes round a dashed circle and leaves a trail. Under the picture: the definition of S^2 (KaTeX).
  var RHO = 1.22, SPHERE_BOX = [-1.78, -1.56, 3.56, 3.12];         // radius, picture box (240 x 210 px)
  function onSphere(d) { return mul(RHO, d); }                       // the point of S^2 in the direction d
  function sphDir(th, ph) { return [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]; }
  function sphereColor(d) {                                          // the torus colours, from left to right
    var s = brightness(d), k = (d[0] + 1) / 2;
    return [[64, 163], [99, 88], [216, 196]].map(function (ab) {
      return Math.round(255 - (255 - (ab[0] + (ab[1] - ab[0]) * k)) * (1.22 - 0.55 * s)) * (0.55 + 0.45 * s) | 0;
    });
  }
  // the circle of the point p: angular radius 0.85 around a direction c near the viewer
  var CIRC = (function () {
    var c = unit(add(look, [-0.12, 0, 0.1])), e1 = unit(cross(c, [0, 0, 1])), e2 = cross(c, e1);
    return { c: c, e1: e1, e2: e2, a: 0.85 };
  })();
  function circlePoint(s) {                                          // direction of p and of its velocity
    var C = CIRC, ca = Math.cos(C.a), sa = Math.sin(C.a);
    var d = add(mul(ca, C.c), mul(sa, add(mul(Math.cos(s), C.e1), mul(Math.sin(s), C.e2))));
    var v = add(mul(-Math.sin(s), C.e1), mul(Math.cos(s), C.e2));
    return [d, v];
  }
  var NT = 14, NP = 28;                                              // faces: 14 rows from pole to pole, 28 around
  var CHART = [0.6, 1.4, -0.5, 0.5];                             // the chart: theta and phi ranges (it turns with the sphere)
  function paintSphere(S, time) {
    var ctx = S.ctx, w = S.w, s = time * 0.55, turn = calm.matches ? -1.75 : -2.2 + time * 0.16, i, j, pts;
    var lw = w * 0.0042;
    // a curve on the sphere: only its parts on the front half are drawn
    var curve = function (dirs, color, alpha, width, dash) {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = dash ? 'butt' : 'round'; ctx.setLineDash(dash || []);
      for (var m = 0; m + 1 < dirs.length; m++) {
        var a = clamp(dot(add(dirs[m], dirs[m + 1]), look) * 2.2, 0, 1) * alpha;
        if (a < 0.02) continue;
        var p0 = S.px(onSphere(dirs[m])), p1 = S.px(onSphere(dirs[m + 1]));
        ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      }
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    };
    // the axis below the sphere (the part above is drawn last)
    var north = onSphere([0, 0, 1]);
    ctx.strokeStyle = S.ink; ctx.lineWidth = lw * 1.3; ctx.lineCap = 'round'; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.moveTo.apply(ctx, S.bx(0, RHO * 0.98)); ctx.lineTo.apply(ctx, S.bx(0, RHO + 0.12)); ctx.stroke();
    // the faces that look at us, far ones first; those of the chart are lighter
    var faces = [];
    for (i = 0; i < NT; i++) for (j = 0; j < NP; j++) {
      var t0 = Math.PI * i / NT, t1 = Math.PI * (i + 1) / NT, f0 = TAU * j / NP, f1 = TAU * (j + 1) / NP;
      var mid = sphDir((t0 + t1) / 2, (f0 + f1) / 2 + turn), seen = dot(mid, look);
      if (seen < -0.08) continue;
      var fm = ((f0 + f1) / 2 + Math.PI) % TAU - Math.PI, th = (t0 + t1) / 2;
      var inChart = th > CHART[0] && th < CHART[1] && fm > CHART[2] && fm < CHART[3];
      faces.push({ seen: seen, mid: mid, chart: inChart,
                   corners: [sphDir(t0, f0 + turn), sphDir(t0, f1 + turn), sphDir(t1, f1 + turn), sphDir(t1, f0 + turn)].map(onSphere) });
    }
    faces.sort(function (a, b) { return a.seen - b.seen; });
    ctx.lineJoin = 'round'; ctx.globalAlpha = 1;
    faces.forEach(function (f) {
      var c = sphereColor(f.mid);
      if (f.chart) c = c.map(function (x) { return Math.round(x + (255 - x) * 0.22); });
      ctx.fillStyle = ctx.strokeStyle = 'rgb(' + c + ')'; ctx.lineWidth = 0.8;
      S.line(f.corners); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    // the equator, and the grid of the chart: blue lines of constant phi, orange lines of constant theta
    pts = []; for (i = 0; i <= 96; i++) pts.push(sphDir(Math.PI / 2, TAU * i / 96));
    curve(pts, '#fff', 0.35, lw * 0.8);
    for (i = 0; i <= 4; i++) {
      var ph = CHART[2] + (CHART[3] - CHART[2]) * i / 4 + turn, the = CHART[0] + (CHART[1] - CHART[0]) * i / 4;
      pts = []; for (j = 0; j <= 16; j++) pts.push(sphDir(CHART[0] + (CHART[1] - CHART[0]) * j / 16, ph));
      curve(pts, BLUE, 1, lw * (i % 4 ? 1.1 : 1.8));
      pts = []; for (j = 0; j <= 16; j++) pts.push(sphDir(the, CHART[2] + (CHART[3] - CHART[2]) * j / 16 + turn));
      curve(pts, ORANGE, 1, lw * (i % 4 ? 1.1 : 1.8));
    }
    // the dashed circle of p, and the trail: lines on top of each other, each one shorter
    pts = []; for (i = 0; i <= 96; i++) pts.push(circlePoint(TAU * i / 96)[0]);
    curve(pts, '#fff', 0.6, lw * 0.9, [w * 0.012, w * 0.012]);
    ctx.globalAlpha = 0.16; ctx.strokeStyle = '#fff'; ctx.lineWidth = w * 0.013; ctx.lineCap = 'butt';
    for (var n = 1; n <= 14; n++) {
      pts = [];
      for (i = 0; i <= 40; i++) pts.push(onSphere(circlePoint(s - 0.11 * n + 0.11 * n * i / 40)[0]));
      S.line(pts); ctx.stroke();
    }
    // the tangent plane, the vector X_p and the point p (as on the torus)
    var P = circlePoint(s), d = P[0], p = onSphere(d), v1 = P[1], v2 = cross(d, v1), q = 0.32;
    var on = function (a, b) { return add(p, add(mul(a, v1), mul(b, v2))); };
    ctx.globalAlpha = 0.82; S.line([on(-q, -q), on(q, -q), on(q, q), on(-q, q)]); ctx.closePath(); ctx.fillStyle = PLANE; ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = PEDGE; ctx.lineWidth = w * 0.0075; ctx.stroke();
    S.arrow(p, mul(0.5, v1), DARK, w * 0.016, w * 0.07);
    S.dot(p, DARK, w * 0.021);
    // the axis above the north pole
    ctx.strokeStyle = S.ink; ctx.lineWidth = lw * 1.3; ctx.lineCap = 'round'; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.moveTo.apply(ctx, S.px(north)); ctx.lineTo.apply(ctx, S.bx(0, -RHO - 0.24)); ctx.stroke();
    ctx.globalAlpha = 1; S.dot(north, S.ink, w * 0.011);
  }
  function logo(host) {
    var S = stage(host, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + SPHERE_BOX.join(' ') + '" aria-hidden="true"></svg>'), time = 0;
    S.box = SPHERE_BOX;
    var readInk = function () { S.ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#222'; };
    readInk(); document.addEventListener('themechange', readInk);
    run(host, function (dt) {
      if (!calm.matches) time += dt;
      if (S.fit()) paintSphere(S, time);
    });
  }

  // ------------------------------------------------------------------ drawing on the surface (for the tour)
  var GOLD = '#ffc861', PLANE = 'rgba(255, 255, 255, 0.78)', PEDGE = '#5f3dc4',            // tangent planes: frosted glass, violet edge
      BLUE = '#74c0fc', ORANGE = '#ffa94d', MAG = '#f06595', GREEN = '#69db7c', DARK = '#222';
  // a curve of (u, v) points on the torus; its parts on the far side of the tube are not drawn
  function surfPath(S, uv, color, width, alpha, dash) {
    var c = S.ctx, run = 0;
    c.save(); c.strokeStyle = color; c.lineWidth = width; c.lineCap = dash ? 'butt' : 'round'; c.setLineDash(dash || []);
    for (var i = 0; i + 1 < uv.length; i++) {
      var p0 = S.px(at(uv[i][0], uv[i][1])), p1 = S.px(at(uv[i + 1][0], uv[i + 1][1]));
      var a = vis((uv[i][0] + uv[i + 1][0]) / 2, (uv[i][1] + uv[i + 1][1]) / 2) * alpha;
      c.lineDashOffset = -run; run += Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (a < 0.02) continue;
      c.globalAlpha = a; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
    }
    c.restore();
  }
  function fillUV(S, uv, color, alpha) {                            // a region of the torus given by its border
    var c = S.ctx;
    c.save(); c.globalAlpha = alpha; c.fillStyle = color;
    S.line(uv.map(function (q) { return at(q[0], q[1]); })); c.closePath(); c.fill(); c.restore();
  }
  function border(u0, u1, v0, v1) {                                 // the border of a (u, v) rectangle
    var b = [], k;
    for (k = 0; k <= 12; k++) b.push([u0 + (u1 - u0) * k / 12, v0]);
    for (k = 0; k <= 12; k++) b.push([u1, v0 + (v1 - v0) * k / 12]);
    for (k = 0; k <= 12; k++) b.push([u1 - (u1 - u0) * k / 12, v1]);
    for (k = 0; k <= 12; k++) b.push([u0, v1 - (v1 - v0) * k / 12]);
    return b;
  }
  function uvLine(a, b, n) { var l = []; for (var k = 0; k <= n; k++) l.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); return l; }
  // text with simple math: 'A_p', 'ψ_β^{−1}'; letters italic as in KaTeX; halo = a dark glow, for text on the torus
  function mtext(S, s, x, y, color, size, align, halo) {
    var c = S.ctx, parts = [], m, re = /([_^])(\{[^}]*\}|.)/g, last = 0, runs = [], width = 0;
    while ((m = re.exec(s))) {
      if (m.index > last) parts.push([s.slice(last, m.index), 0]);
      parts.push([m[2].replace(/[{}]/g, ''), m[1] === '_' ? 1 : -1]);
      last = re.lastIndex;
    }
    if (last < s.length) parts.push([s.slice(last), 0]);
    parts.forEach(function (q) { (q[0].match(/[A-Za-zα-ωϕ]+|[^A-Za-zα-ωϕ]+/g) || []).forEach(function (t) { runs.push({ t: t, lev: q[1] }); }); });
    var font = function (q) {
      var px = Math.round(q.lev ? size * 0.7 : size) + 'px ';
      return /^[A-Za-zα-ωϕ]/.test(q.t) && !/^(exp|cos|sin|SO)$/.test(q.t) ? 'italic ' + px + 'KaTeX_Math, "Times New Roman", serif' : px + 'KaTeX_Main, "Times New Roman", serif';
    };
    runs.forEach(function (q) { c.font = font(q); q.w = c.measureText(q.t).width; width += q.w; });
    if (align === 'center') x -= width / 2; else if (align === 'right') x -= width;
    c.save(); c.textBaseline = 'middle'; c.fillStyle = color;
    if (halo) { c.shadowColor = halo === 'light' ? 'rgba(255, 255, 255, .95)' : 'rgba(25, 10, 50, .85)'; c.shadowBlur = 5; }   // 'light': for dark text
    runs.forEach(function (q) { c.font = font(q); c.fillText(q.t, x, y + q.lev * size * 0.38); x += q.w; });
    c.restore();
  }
  function num(x, d) { var s = x.toFixed(d); if (/^-0[.,]?0*$/.test(s)) s = s.slice(1); return (TR ? s.replace('.', ',') : s).replace('-', '−'); }

  // ------------------------------------------------------------------ the ten scenes; t = 0..1 in the scene, a = fade
  // 1. Hausdorff: two points and two disjoint open sets around them, also when the points come nearer
  function sHausdorff(S, t, a) {
    var w = S.w, fs = S.fs, v0 = 0.85, grow = ease(t / 0.35), near = ease((t - 0.45) / 0.35);
    var p = [-2.15, v0], q = [-0.9 - 0.45 * near, v0], rho = 0.44 * (q[0] - p[0]) * (R + r * Math.cos(v0)) * grow;
    [[p, BLUE, 'A_p', 'p'], [q, ORANGE, 'A_q', 'q']].forEach(function (P) {
      var ring = [];
      for (var k = 0; k <= 60; k++) { var th = TAU * k / 60; ring.push([P[0][0] + rho * Math.cos(th) / (R + r * Math.cos(v0)), P[0][1] + rho * Math.sin(th) / r]); }
      if (rho > 0.01) {
        fillUV(S, ring, P[1], 0.38 * a);
        surfPath(S, ring, P[1], w * 0.006, a, [w * 0.014, w * 0.01]);
        var top = S.px(at(P[0][0], P[0][1] + rho / r));
        S.ctx.globalAlpha = a * grow; mtext(S, P[2], top[0], top[1] - fs * 0.8, '#fff', fs, 'center', true);
      }
      S.ctx.globalAlpha = a; S.dot(at(P[0][0], P[0][1]), '#fff', w * 0.012);
      var c = S.px(at(P[0][0], P[0][1])); mtext(S, P[3], c[0] + w * 0.018, c[1] + fs * 0.4, '#fff', fs, 'left', true);
    });
    S.ctx.globalAlpha = 1;
  }
  // 2. charts and atlas: two charts, their coordinate squares, the overlap and the change of coordinates
  function sCharts(S, t, a) {
    var ctx = S.ctx, w = S.w, fs = S.fs, i;
    var PA = [-2.45, -1.55, 0.15, 1.25], PB = [-1.95, -1.05, 0.55, 1.65];
    var a1 = ease(t / 0.22) * a, a2 = ease((t - 0.28) / 0.22) * a, a3 = ease((t - 0.58) / 0.18) * a;
    var patch = function (P, col, al) {
      if (al < 0.01) return;
      fillUV(S, border(P[0], P[1], P[2], P[3]), col, 0.3 * al);
      for (i = 0; i <= 5; i++) {
        surfPath(S, uvLine([P[0] + (P[1] - P[0]) * i / 5, P[2]], [P[0] + (P[1] - P[0]) * i / 5, P[3]], 16), col, w * 0.004, al);
        surfPath(S, uvLine([P[0], P[2] + (P[3] - P[2]) * i / 5], [P[1], P[2] + (P[3] - P[2]) * i / 5], 16), col, w * 0.004, al);
      }
    };
    var side = 0.42, sq = function (x0, col, al, name) {             // a coordinate square at the top of the picture
      if (al < 0.01) return null;
      var o = S.bx(x0, -1.34), s = side * S.scale;
      ctx.fillStyle = col; ctx.globalAlpha = 0.2 * al; ctx.fillRect(o[0], o[1], s, s);
      ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([]);
      for (i = 0; i <= 5; i++) {
        ctx.beginPath(); ctx.moveTo(o[0] + s * i / 5, o[1]); ctx.lineTo(o[0] + s * i / 5, o[1] + s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(o[0], o[1] + s * i / 5); ctx.lineTo(o[0] + s, o[1] + s * i / 5); ctx.stroke();
      }
      mtext(S, name, o[0] + s / 2, o[1] + s + fs * 0.85, S.ink, fs, 'center');
      return { o: o, s: s };
    };
    var link = function (box, P, col, al, name, side_) {            // the chart map from the square to the surface
      if (!box || al < 0.01) return;
      var from = [box.o[0] + box.s / 2, box.o[1] + box.s + fs * 1.5], to = S.px(at((P[0] + P[1]) / 2, P[3] + 0.05));
      var mid = [(from[0] + to[0]) / 2 + side_ * w * 0.08, Math.min(from[1], to[1]) - w * 0.02];
      ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = w * 0.005; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.quadraticCurveTo(mid[0], mid[1], to[0], to[1]); ctx.stroke();
      S.arrow2([to[0] - (to[0] - mid[0]) * 0.08, to[1] - (to[1] - mid[1]) * 0.08], to, col, w * 0.005, w * 0.03);
      mtext(S, name, mid[0] + side_ * fs * 0.4, mid[1] + fs * 0.4, col, fs, side_ < 0 ? 'right' : 'left', true);
    };
    patch(PA, BLUE, a1); patch(PB, ORANGE, a2);
    var bA = sq(-1.72, BLUE, a1, 'U_α'), bB = sq(1.30, ORANGE, a2, 'U_β');
    link(bA, PA, BLUE, a1, 'ψ_α', -1); link(bB, PB, ORANGE, a2, 'ψ_β', 1);
    if (a3 > 0.01 && bA && bB) {
      fillUV(S, border(PB[0], PA[1], PB[2], PA[3]), '#d0bfff', 0.55 * a3);   // the overlap
      var s = (t - 0.58) / 0.42, u = -1.75 + 0.13 * Math.cos(TAU * s), v = 0.9 + 0.25 * Math.sin(TAU * s);
      ctx.globalAlpha = a3; S.dot(at(u, v), '#fff', w * 0.011);
      var inSq = function (box, P) { return [box.o[0] + box.s * (u - P[0]) / (P[1] - P[0]), box.o[1] + box.s * (1 - (v - P[2]) / (P[3] - P[2]))]; };
      [[bA, PA], [bB, PB]].forEach(function (B) { var d = inSq(B[0], B[1]); ctx.beginPath(); ctx.arc(d[0], d[1], w * 0.009, 0, TAU); ctx.fillStyle = MAG; ctx.fill(); });
      var y = bA.o[1] + bA.s * 0.5, x0 = bA.o[0] + bA.s + w * 0.02, x1 = bB.o[0] - w * 0.02;
      S.arrow2([x0, y], [x1, y], MAG, w * 0.005, w * 0.03);
      mtext(S, 'ψ_β^{−1}∘ψ_α', (x0 + x1) / 2, y - fs * 0.9, MAG, fs, 'center');
    }
    ctx.globalAlpha = 1;
  }
  // 3. the Lie group SO(3): a frame turning by R(t) = exp(t [w]x) about the axis w
  function sSO3(S, t, a) {
    var ctx = S.ctx, w = S.w, fs = S.fs, ax = unit([0.35, -0.55, 1]), o = [0, 0, 0.1], L = 0.56, ang = TAU * 1.15 * t;
    var rot = function (x, th) { var c = Math.cos(th), s = Math.sin(th); return add(add(mul(c, x), mul(s, cross(ax, x))), mul((1 - c) * dot(ax, x), ax)); };
    ctx.globalAlpha = 0.75 * a; ctx.strokeStyle = '#fff'; ctx.lineWidth = w * 0.004; ctx.setLineDash([w * 0.012, w * 0.01]);
    S.line([add(o, mul(-0.7, ax)), add(o, mul(0.8, ax))]); ctx.stroke(); ctx.setLineDash([]);
    var tip = S.px(add(o, mul(0.86, ax)));
    ctx.globalAlpha = a; mtext(S, 'ω', tip[0], tip[1] - fs * 0.3, '#fff', fs, 'center', true);
    [[[1, 0, 0], MAG], [[0, 1, 0], GREEN], [[0, 0, 1], BLUE]].forEach(function (E) {
      var trail = [], from = Math.max(0, ang - 1.6);
      for (var k = 0; k <= 40; k++) trail.push(add(o, mul(L, rot(E[0], from + (ang - from) * k / 40))));
      ctx.globalAlpha = 0.45 * a; ctx.strokeStyle = E[1]; ctx.lineWidth = w * 0.004; S.line(trail); ctx.stroke();
      ctx.globalAlpha = a; S.arrow(o, mul(L, rot(E[0], ang)), E[1], w * 0.011, w * 0.045);
    });
    ctx.globalAlpha = a; S.dot(o, '#fff', w * 0.01);
    var d = S.bx(0, 0.62); mtext(S, 'R(t) e_1,  R(t) e_2,  R(t) e_3', d[0], d[1], '#fff', fs * 0.9, 'center', true);
    ctx.globalAlpha = 1;
  }
  // 4. an embedding of the circle: the (2, 3) torus knot (u, v) = (2t, 3t), its velocity never zero
  function sKnot(S, t, a) {
    var w = S.w, n = 300, grow = ease(t / 0.6), uv = [], k;
    var c = function (s) { return [2 * s + 0.3, 3 * s]; };
    for (k = 0; k <= Math.round(n * grow); k++) uv.push(c(TAU * k / n));
    surfPath(S, uv, GOLD, w * 0.012, a);
    var s = TAU * t / 0.6, q = c(s), T = tangents(q[0], q[1]);
    var vel = add(mul(2 * (R + r * Math.cos(q[1])), T[0]), mul(3 * r, T[1])), al = vis(q[0], q[1]) * a;
    S.ctx.globalAlpha = al; S.arrow(at(q[0], q[1]), mul(0.16, vel), '#fff', w * 0.01, w * 0.04);
    S.dot(at(q[0], q[1]), DARK, w * 0.012);
    var pt = S.px(add(at(q[0], q[1]), mul(0.2, vel)));
    mtext(S, 'F′(t)', pt[0] + S.fs * 0.3, pt[1] - S.fs * 0.5, '#fff', S.fs, 'left', true);
    S.ctx.globalAlpha = 1;
  }
  // 5. the tangent space: a curve through p, the plane T_pM spanned by x_u and x_v, and the velocity
  function sTangent(S, t, a) {
    var ctx = S.ctx, w = S.w, fs = S.fs, cv = function (u) { return 0.95 + 0.28 * Math.sin(2 * u); }, line = [], k;
    for (k = 0; k <= 80; k++) { var uu = -3.4 + 3.7 * k / 80; line.push([uu, cv(uu)]); }
    surfPath(S, line, GOLD, w * 0.007, 0.8 * a);
    var u = -2.85 + 2.5 * ease(t), v = cv(u), p = at(u, v), T = tangents(u, v), q = 0.38;
    var on = function (x, y) { return add(p, add(mul(x, T[0]), mul(y, T[1]))); };
    ctx.globalAlpha = 0.85 * a; S.line([on(-q, -q), on(q, -q), on(q, q), on(-q, q)]); ctx.closePath(); ctx.fillStyle = PLANE; ctx.fill();
    ctx.globalAlpha = a; ctx.strokeStyle = PEDGE; ctx.lineWidth = w * 0.004; ctx.stroke();
    var vel = mul(0.62, unit(add(mul(R + r * Math.cos(v), T[0]), mul(r * 0.56 * Math.cos(2 * u), T[1]))));
    S.arrow(p, mul(0.4, T[0]), '#c2255c', w * 0.008, w * 0.035);
    S.arrow(p, mul(0.4, T[1]), '#1c7ed6', w * 0.008, w * 0.035);
    S.arrow(p, vel, DARK, w * 0.011, w * 0.045);
    S.dot(p, DARK, w * 0.012);
    // dark labels with a light halo: they stand on the light plane
    var lab = function (x, s, color) { var c = S.px(add(p, x)); mtext(S, s, c[0], c[1], color, fs, 'center', 'light'); };
    lab(mul(0.52, T[0]), 'x_u', '#c2255c'); lab(mul(0.5, T[1]), 'x_v', '#1864ab'); lab(mul(1.22, vel), 'α′(0)', DARK);
    lab(on(-q * 0.75, -q * 1.25), 'T_pM', PEDGE);
    ctx.globalAlpha = 1;
  }
  // 6. a 1-form: the level curves of the height f = z and df(X_p) = X_p[f] for a turning vector X_p
  function sForm(S, t, a) {
    var w = S.w, fs = S.fs, k, levels = [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2];
    levels.forEach(function (c, i) {
      var col = 'hsl(' + (205 - 165 * i / (levels.length - 1)) + ', 90%, 72%)';
      [c, Math.PI - c].forEach(function (v) { var l = []; for (k = 0; k <= 90; k++) l.push([TAU * k / 90, v]); surfPath(S, l, col, w * 0.005, 0.9 * a * ease(t / 0.2)); });
    });
    var u = -1.5, v = 0.42, p = at(u, v), T = tangents(u, v), ang = TAU * t + 0.5;
    var X = mul(0.5, add(mul(Math.cos(ang), T[0]), mul(Math.sin(ang), T[1]))), val = X[2];
    S.ctx.globalAlpha = a; S.arrow(p, X, '#fff', w * 0.011, w * 0.045); S.dot(p, DARK, w * 0.011);
    var c = S.px(p), tip = S.px(add(p, mul(1.18, X)));
    mtext(S, 'X_p', tip[0], tip[1], '#fff', fs, 'center', true);
    mtext(S, 'df(X_p) = ' + num(val, 2), c[0] + w * 0.03, c[1] + fs * 1.6, '#fff', fs, 'left', true);
    S.ctx.globalAlpha = 1;
  }
  // 7. the Lie bracket: X = d/du and Y = 0.6 (1.2 - sin 2u) d/dv; going along X, Y, -X, -Y does not close
  //    (the end is h (Y(u0 + h) - Y(u0)) above the start, about h^2 [X, Y] = h^2 (-1.2 cos 2u) d/dv)
  function sBracket(S, t, a) {
    var w = S.w, fs = S.fs, u0 = -2.0, h = 0.8, v0 = 0.2, Y = function (u) { return 0.6 * (1.2 - Math.sin(2 * u)) * h; };
    var p1 = [u0 + h, v0], p2 = [u0 + h, v0 + Y(u0 + h)], p3 = [u0, p2[1]], p4 = [u0, p2[1] - Y(u0)];
    var legs = [[[u0, v0], p1, BLUE, 'X'], [p1, p2, ORANGE, 'Y'], [p2, p3, BLUE, '−X'], [p3, p4, ORANGE, '−Y']];
    legs.forEach(function (L, i) {
      var g = clamp((t * 1.45 - i * 0.16) / 0.16, 0, 1);
      if (g <= 0) return;
      var end = [L[0][0] + (L[1][0] - L[0][0]) * g, L[0][1] + (L[1][1] - L[0][1]) * g];
      surfPath(S, uvLine(L[0], end, 24), L[2], w * 0.011, a);
      var e0 = S.px(at(L[0][0] + (end[0] - L[0][0]) * 0.85, L[0][1] + (end[1] - L[0][1]) * 0.85)), e1 = S.px(at(end[0], end[1]));
      S.ctx.globalAlpha = a; S.arrow2(e0, e1, L[2], w * 0.011, w * 0.04);
      var m = S.px(at((L[0][0] + L[1][0]) / 2, (L[0][1] + L[1][1]) / 2));
      mtext(S, L[3], m[0] + (i % 2 ? w * 0.035 : 0), m[1] + (i % 2 ? 0 : (i === 0 ? fs * 0.9 : -fs * 0.9)), L[2], fs, 'center', true);
    });
    S.ctx.globalAlpha = a; S.dot(at(u0, v0), '#fff', w * 0.012);
    var s0 = S.px(at(u0, v0)); mtext(S, 'p', s0[0] - w * 0.03, s0[1], '#fff', fs, 'center', true);
    var gap = ease((t - 0.7) / 0.12);
    if (gap > 0) {
      surfPath(S, uvLine(p4, [u0, v0], 16), '#ff6b6b', w * 0.009, a * gap * (0.7 + 0.3 * Math.sin(TAU * t * 4)), [w * 0.012, w * 0.009]);
      var g0 = S.px(at(u0 + 0.12, (p4[1] + v0) / 2)); S.ctx.globalAlpha = a * gap;
      mtext(S, '≈ h^2[X, Y]_p', g0[0], g0[1], '#ffc9c9', fs, 'left', true);
    }
    S.ctx.globalAlpha = 1;
  }
  // 8. the flow of X = d/du + 0.7 cos(2u) d/dv (the former picture of the home page)
  function sFlow(S, t, a, clock) { paintFlow(S, clock, false, a); }
  // 9. parallel transport along the circle v = 0.75: the angle to d/du changes at the rate -sin v
  //    (for this metric the transport equations give d(angle)/du = -sin v on a circle v = const)
  function sParallel(S, t, a) {
    var w = S.w, fs = S.fs, v0 = 0.75, us = -3.05, ue = us + 3.0 * ease(t / 0.85), phi0 = 1.0, k;
    var W = function (u) { var T = tangents(u, v0), f = phi0 - (u - us) * Math.sin(v0); return mul(0.42, add(mul(Math.cos(f), T[0]), mul(Math.sin(f), T[1]))); };
    var all = []; for (k = 0; k <= 120; k++) all.push([TAU * k / 120, v0]);
    surfPath(S, all, '#fff', w * 0.004, 0.55 * a, [w * 0.012, w * 0.01]);
    var done = []; for (k = 0; k <= 60; k++) done.push([us + (ue - us) * k / 60, v0]);
    surfPath(S, done, GOLD, w * 0.01, a);
    S.ctx.globalAlpha = 0.5 * a;
    for (var u = us; u < ue - 0.2; u += 0.43) S.arrow(at(u, v0), W(u), '#fff', w * 0.007, w * 0.03);
    S.ctx.globalAlpha = a;
    var p = at(ue, v0); S.arrow(p, W(ue), GOLD, w * 0.012, w * 0.05); S.dot(p, DARK, w * 0.012);
    var tip = S.px(add(p, mul(1.2, W(ue)))); mtext(S, 'W', tip[0], tip[1], '#fff', fs, 'center', true);
    var deg = (phi0 - (ue - us) * Math.sin(v0)) * 180 / Math.PI, c = S.bx(0, -0.05);
    mtext(S, '∠(W, ∂_u) = ' + num(deg, 0) + '°', c[0], c[1], '#fff', fs, 'center', true);
    S.ctx.globalAlpha = 1;
  }
  // 10. the Gauss curvature K = cos v / (r (R + r cos v)): warm where K > 0, cool where K < 0
  var paper = null;
  function sCurvature(S, t, a) {
    if (!paper) paper = document.createElement('canvas');
    if (paper.width !== S.canvas.width || paper.height !== S.canvas.height) { paper.width = S.canvas.width; paper.height = S.canvas.height; }
    var c = paper.getContext('2d'), sweep = Math.PI * ease(t / 0.55) + 0.01, w = S.w, fs = S.fs, ctx = S.ctx;
    c.setTransform(S.k, 0, 0, S.k, 0, 0); c.clearRect(0, 0, S.w, S.h); c.lineWidth = 0.8;
    FACES.forEach(function (f) {
      var d = Math.abs(((f.u + Math.PI / 2) % TAU + TAU + Math.PI) % TAU - Math.PI), col = f.color;
      if (d < sweep) {                                              // the colour spreads from the front
        var K = Math.cos(f.v) / (r * (R + r * Math.cos(f.v))), q = K > 0 ? Math.sqrt(K * r * (R + r)) : -Math.sqrt(-K * r * (R - r));
        var hue = q > 0 ? [255, 120, 50] : [40, 190, 220], s = brightness(f.n), m = Math.abs(q) * 0.85 + 0.1;
        col = col.map(function (x, i) { return Math.round(x * (1 - m) + hue[i] * m * (0.6 + 0.4 * s)); });
      }
      c.fillStyle = c.strokeStyle = 'rgb(' + col + ')';
      c.beginPath(); f.corners.forEach(function (p) { c.lineTo.apply(c, S.px(p)); }); c.closePath(); c.fill(); c.stroke();
    });
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.drawImage(paper, 0, 0); ctx.restore();
    // K = 0 on the top and bottom circles v = +-pi/2
    [Math.PI / 2, -Math.PI / 2].forEach(function (v) { var l = []; for (var k = 0; k <= 90; k++) l.push([TAU * k / 90, v]); surfPath(S, l, '#fff', w * 0.004, 0.8 * a * ease((t - 0.5) / 0.15), [w * 0.012, w * 0.01]); });
    var p1 = S.px(at(-1.25, 0.15)), p2 = S.px(at(Math.PI / 2, Math.PI)), p3 = S.px(at(-0.6, Math.PI / 2));
    ctx.globalAlpha = ease((t - 0.55) / 0.15) * a;
    mtext(S, 'K > 0', p1[0], p1[1], '#fff', fs, 'center', true);
    mtext(S, 'K < 0', p2[0], p2[1], '#fff', fs, 'center', true);
    mtext(S, 'K = 0', p3[0] + w * 0.02, p3[1] - fs * 0.7, '#fff', fs * 0.9, 'left', true);
    ctx.globalAlpha = 1;
  }

  // the scenes: chapter, title, formula (TeX for KaTeX), drawing
  var SCENES = [
    { ch: 1, tr: 'Topolojik uzay ve Hausdorff', en: 'Topological spaces and Hausdorff',
      tex: 'p\\neq q\\ \\Rightarrow\\ A_p\\cap A_q=\\emptyset', draw: sHausdorff },
    { ch: 3, tr: 'Harita ve atlas', en: 'Charts and atlases',
      tex: '\\psi_\\beta^{-1}\\circ\\psi_\\alpha\\in C^\\infty', draw: sCharts },
    { ch: 5, tr: 'Lie grubu SO(3)', en: 'The Lie group SO(3)',
      tex: 'R(t)=\\exp(t\\,[\\omega]_\\times)\\in SO(3)', draw: sSO3 },
    { ch: 8, tr: 'İmmersiyon ve gömme', en: 'Immersion and embedding',
      tex: 'F(t)=(2t,\\,3t):\\ S^1\\to T^2,\\quad F\'(t)\\neq0', draw: sKnot },
    { ch: 9, tr: 'Teğet vektör ve teğet uzay', en: 'Tangent vectors and the tangent space',
      tex: '\\alpha\'(0)=u\'\\,x_u+v\'\\,x_v\\in T_pM', draw: sTangent },
    { ch: 10, tr: '1-formlar', en: '1-forms',
      tex: 'df(X_p)=X_p[f],\\quad f=z', draw: sForm },
    { ch: 12, tr: 'Lie parantezi', en: 'The Lie bracket',
      tex: '[X,Y]=XY-YX\\neq0', draw: sBracket },
    { ch: 16, tr: 'Vektör alanının akışı', en: 'The flow of a vector field',
      tex: TR ? 'X=\\partial_u+0{,}7\\cos 2u\\,\\partial_v' : 'X=\\partial_u+0.7\\cos 2u\\,\\partial_v', draw: sFlow },
    { ch: 18, tr: 'Paralel taşıma', en: 'Parallel transport',
      tex: '\\nabla_{\\gamma\'}W=0', draw: sParallel },
    { ch: 18, tr: 'Gauss eğriliği', en: 'Gauss curvature',
      tex: 'K=\\frac{\\cos v}{r\\,(R+r\\cos v)}', draw: sCurvature }
  ];
  var START = 7, SECONDS = 7;                                       // the tour starts with the flow

  function tour(host) {
    var S = stage(host), n = SCENES.length, clock = START * SECONDS + 0.5, paused = false, shown = -1;
    host.removeAttribute('aria-hidden');                            // the caption under the picture is read
    var bar = document.createElement('div');
    bar.className = 'tour';
    bar.innerHTML = '<p class="tour-title"><span class="tour-num"></span><a></a></p><p class="tour-math"></p><p class="tour-dots"></p>';
    host.appendChild(bar);
    var numBox = bar.querySelector('.tour-num'), link = bar.querySelector('a'), math = bar.querySelector('.tour-math'), dots = bar.querySelector('.tour-dots');
    var buttons = SCENES.map(function (sc, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.title = sc[TR ? 'tr' : 'en'];
      b.setAttribute('aria-label', b.title);
      b.addEventListener('click', function () { clock = i * SECONDS + 0.5; step(0); });
      dots.appendChild(b);
      return b;
    });
    var pause = document.createElement('button');
    pause.type = 'button'; pause.className = 'tour-pause';
    dots.appendChild(pause);
    var setPaused = function (p) {
      paused = p;
      pause.textContent = p ? '▶' : '❚❚';
      pause.title = p ? (TR ? 'Turu sürdür' : 'Continue the tour') : (TR ? 'Turu duraklat' : 'Pause the tour');
      pause.setAttribute('aria-label', pause.title);
    };
    setPaused(false);
    pause.addEventListener('click', function () { setPaused(!paused); });
    S.canvas.addEventListener('click', function () { setPaused(!paused); });
    S.canvas.style.cursor = 'pointer';
    var readInk = function () { S.ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#222'; };
    readInk(); document.addEventListener('themechange', readInk);
    function show(i) {
      var sc = SCENES[i], ch = document.querySelector('.sidebar a[data-ch="' + sc.ch + '"]');
      shown = i;
      numBox.textContent = sc.ch;
      link.textContent = sc[TR ? 'tr' : 'en'];
      if (ch) link.href = ch.getAttribute('href');
      if (window.katex) window.katex.render(sc.tex, math, { throwOnError: false });
      buttons.forEach(function (b, j) { b.setAttribute('aria-current', j === i ? 'true' : 'false'); });
    }
    function step(dt) {
      if (!paused && !calm.matches) clock += dt;
      var i = Math.floor(clock / SECONDS) % n, t = calm.matches ? 0.75 : (clock % SECONDS) / SECONDS;
      if (i !== shown) show(i);
      if (!S.fit()) return;
      S.fs = clamp(S.w * 0.04, 11, 17);
      var a = calm.matches ? 1 : ease(Math.min(t / 0.06, (1 - t) / 0.06, 1));
      SCENES[i].draw(S, t, a, clock);
    }
    run(host, step);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var slot = document.querySelector('.brand-logo'), def = document.querySelector('.brand-formula');
    if (slot) logo(slot);
    // the definition of the sphere under the logo
    if (def && window.katex) window.katex.render('S^2=\\{(x,y,z)\\in\\mathbb{R}^3 \\mid x^2+y^2+z^2=1\\}', def, { throwOnError: false });
    var icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.href = 'data:image/svg+xml,' + encodeURIComponent(torusSvg(true, LOGO_BOX));
    var hero = document.querySelector('.hero-art');
    if (hero) tour(hero);
  });
})();
