/* The torus of the site (taken from the old interactive textbook).
   - Every page: a small moving torus as the logo in the sidebar: the tangent plane with the
     vector X_p travels along an integral curve (no field arrows, thicker lines).
     The tab icon is the still torus with its tangent plane.
   - Home page: a moving torus. The vector field X = d/du + 0.7 cos(2u) d/dv flows over it
     (white arrows) and the tangent plane with the vector X_p travels along an integral curve.
   Both stop when off screen or when the tab is hidden; with reduced motion they stand still. */
(function () {
  'use strict';
  var TAU = 2 * Math.PI;
  var add = function (a, b) { return a.map(function (x, i) { return x + b[i]; }); };
  var mul = function (k, a) { return a.map(function (x) { return k * x; }); };
  var dot = function (a, b) { return a.reduce(function (s, x, i) { return s + x * b[i]; }, 0); };
  var unit = function (a) { return mul(1 / (Math.hypot.apply(null, a) || 1), a); };
  var clamp = function (x, lo, hi) { return Math.max(lo, Math.min(hi, x)); };

  // torus with radii R and r, seen from the height angle e
  var R = 1, r = 0.43, e = 0.75;
  var look = [0, -Math.cos(e), Math.sin(e)];                       // direction towards the reader
  function at(u, v) { return [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)]; }
  function normal(u, v) { return [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)]; }
  function tangents(u, v) {                                         // unit tangent vectors in the u and v directions
    return [[-Math.sin(u), Math.cos(u), 0], [-Math.sin(v) * Math.cos(u), -Math.sin(v) * Math.sin(u), Math.cos(v)]];
  }
  function screen(p) { return [p[0], -(p[2] * Math.cos(e) + p[1] * Math.sin(e))]; }
  var LOGO_BOX = [-1.5, -1.38, 3, 2.62];                            // left, top, width, height
  var WIDE_BOX = [-1.78, -1.4, 3.56, 2.66];                         // room for the moving plane

  // the torus as an SVG picture; the logo also shows a tangent plane and a tangent vector
  function torusSvg(plane, box) {
    var N = 44, K = 20, light = unit([-0.45, -0.35, 0.9]), faces = [];
    var path = function (points, style) {
      return '<path d="M' + points.map(function (p) { return screen(p).map(function (x) { return x.toFixed(3); }).join(' '); }).join('L') + '" ' + style + '/>';
    };
    for (var i = 0; i < N; i++) for (var j = 0; j < K; j++) {
      var u = TAU * i / N, v = TAU * j / K, du = TAU / N, dv = TAU / K;
      var mid = at(u + du / 2, v + dv / 2), n = normal(u + du / 2, v + dv / 2);
      if (dot(n, look) < -0.12) continue;                           // this face looks away from us
      var s = 0.5 + 0.5 * Math.max(0, dot(n, light)), k = (mid[0] + R + r) / (2 * R + 2 * r);   // brightness, blue to violet
      var c = [[64, 163], [99, 88], [216, 196]].map(function (ab) {
        return Math.round(255 - (255 - (ab[0] + (ab[1] - ab[0]) * k)) * (1.22 - 0.55 * s)) * (0.55 + 0.45 * s) | 0;
      });
      faces.push([dot(mid, look), path([at(u, v), at(u + du, v), at(u + du, v + dv), at(u, v + dv)],
        'fill="rgb(' + c + ')" stroke="rgb(' + c + ')" stroke-width=".006"')]);
    }
    var top = '';
    if (plane) {
      var pu = -2.45, pv = 0.8, p = at(pu, pv), t = tangents(pu, pv), q = 0.4;
      var on = function (a, b) { return add(p, add(mul(a, t[0]), mul(b, t[1]))); }, tip = on(0.6, 0.2), xy = screen(p);
      top = path([on(-q, -q), on(q, -q), on(q, q), on(-q, q), on(-q, -q)], 'fill="#ffc861" fill-opacity=".82" stroke="#b9770e" stroke-width=".014" stroke-linejoin="round"')
        + path([p, tip], 'stroke="#222" stroke-width=".035" stroke-linecap="round"')
        + path([on(0.5, 0.24), tip, on(0.54, 0.09)], 'fill="none" stroke="#222" stroke-width=".035" stroke-linecap="round" stroke-linejoin="round"')
        + '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r=".045" fill="#222"/>';
    }
    faces.sort(function (f, g) { return f[0] - g[0]; });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box.join(' ') + '" aria-hidden="true">'
      + faces.map(function (f) { return f[1]; }).join('') + top + '</svg>';
  }

  // the moving torus; small = true is the sidebar logo (no field arrows, thicker lines)
  function flow(host, small) {
    host.innerHTML = torusSvg(false, WIDE_BOX) + '<canvas aria-hidden="true"></canvas>';
    var canvas = host.querySelector('canvas'), ctx = canvas.getContext('2d'), box = WIDE_BOX;
    var thick = small ? 1.9 : 1;                                           // line widths grow on the small logo
    // the canvas lies exactly on the picture; set here so it also holds with an old style sheet
    host.style.position = 'relative';
    canvas.style.position = 'absolute';
    var bend = function (c, u) { return c + 0.35 * Math.sin(2 * u); };   // the integral curves v = c + 0.35 sin(2u)
    var field = function (u, v) {                                          // unit vector in the direction of X
      var t = tangents(u, v);
      return unit(add(mul(R + r * Math.cos(v), t[0]), mul(r * 0.7 * Math.cos(2 * u), t[1])));
    };
    var scale = 1, time = 2.3, last = null, visible = true;
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var px = function (p) { var xy = screen(p); return [(xy[0] - box[0]) * scale, (xy[1] - box[1]) * scale]; };
    var line = function (points) { ctx.beginPath(); points.forEach(function (p) { ctx.lineTo.apply(ctx, px(p)); }); };
    function arrow(p, w, color, width, head) {                             // from p to p + w
      var a0 = px(p), a1 = px(add(p, w)), l = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), h = Math.min(head, l * 0.7);
      if (l < 1) return;
      var a = (a1[0] - a0[0]) / l, b = (a1[1] - a0[1]) / l;
      ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0] - a * h * 0.8, a1[1] - b * h * 0.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a1[0], a1[1]);
      ctx.lineTo(a1[0] - a * h - b * h * 0.5, a1[1] - b * h + a * h * 0.5);
      ctx.lineTo(a1[0] - a * h + b * h * 0.5, a1[1] - b * h - a * h * 0.5); ctx.fill();
    }
    function draw() {
      var w = host.querySelector('svg').getBoundingClientRect().width, k = Math.min(window.devicePixelRatio || 1, 2), h = w * box[3] / box[2];
      if (!w) return;
      if (canvas.width !== Math.round(w * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
      var pic = host.querySelector('svg').getBoundingClientRect(), frame = host.getBoundingClientRect();
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      canvas.style.left = (pic.left - frame.left) + 'px'; canvas.style.top = (pic.top - frame.top) + 'px';
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, w, h); scale = w / box[2];
      // the vector field: arrows fade out where the surface turns away from us
      for (var j = 0; j < 9 && !small; j++) for (var i = 0; i < 13; i++) {
        var u0 = TAU * (i + (j % 2) / 2) / 13 + time * 0.22, v0 = bend(TAU * j / 9, u0), seen = dot(normal(u0, v0), look);
        ctx.globalAlpha = clamp((seen - 0.08) * 3, 0, 0.9);
        if (ctx.globalAlpha > 0.02) arrow(at(u0, v0), mul(0.21, field(u0, v0)), '#fff', w * 0.0052, w * 0.024);
      }
      ctx.globalAlpha = 1;
      // the path of p, its tangent plane and the vector X_p
      var u = time * 0.36, v = bend(1.35, u), p = at(u, v), t = tangents(u, v), q = 0.36;
      var on = function (a, b) { return add(p, add(mul(a, t[0]), mul(b, t[1]))); };
      // the trail: 14 lines on top of each other, each one shorter, so it fades out behind p
      ctx.globalAlpha = 0.16; ctx.strokeStyle = '#ffc861'; ctx.lineWidth = w * 0.009 * thick; ctx.lineCap = 'butt';
      for (var n = 1; n <= 14; n++) {
        var pts = [];
        for (var m = 0; m <= 40; m++) { var s = u - 0.11 * n + 0.11 * n * m / 40; pts.push(at(s, bend(1.35, s))); }
        line(pts); ctx.stroke();
      }
      ctx.globalAlpha = 0.82; line([on(-q, -q), on(q, -q), on(q, q), on(-q, q)]); ctx.closePath(); ctx.fillStyle = '#ffc861'; ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = '#b9770e'; ctx.lineWidth = w * 0.005 * thick; ctx.lineJoin = 'round'; ctx.stroke();
      arrow(p, mul(0.6, field(u, v)), '#222', w * 0.011 * thick, w * 0.05 * (small ? 1.4 : 1));
      var c = px(p); ctx.beginPath(); ctx.arc(c[0], c[1], w * 0.0145 * (small ? 1.5 : 1), 0, TAU); ctx.fillStyle = '#222'; ctx.fill();
    }
    function frame(now) {
      if (last !== null && visible && !document.hidden && !calm.matches) time += Math.min((now - last) / 1000, 0.1);
      last = now;
      if (visible) draw();
      window.requestAnimationFrame(frame);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { visible = entries[entries.length - 1].isIntersecting; }).observe(host);
    }
    window.addEventListener('resize', draw);
    draw();
    window.requestAnimationFrame(frame);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var logo = torusSvg(true, LOGO_BOX);
    var slot = document.querySelector('.brand-logo');
    if (slot) flow(slot, true);
    var icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.href = 'data:image/svg+xml,' + encodeURIComponent(logo);
    var hero = document.querySelector('.hero-art');
    if (hero) flow(hero);
  });
})();
