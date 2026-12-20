/* Chapters 2 and 3: topological manifolds, charts and atlases */

demo('zoom', {
  title: 'Zoom in on a point. Does it look flat?', say: true, ratio: 0.54,
  try: ['Zoom in on the circle: the arc becomes a straight line.', 'Zoom in on the crossing of the figure eight: the cross never becomes a line.', 'Remove the point and count the coloured pieces.'],
  setup(d) {
    const kind = d.select({ label: 'Space and point', options: [['circle', 'Circle'], ['eight', 'Figure eight, crossing point'], ['eight2', 'Figure eight, ordinary point'], ['sphere', 'Sphere'], ['cone', 'Double cone, vertex'], ['cone2', 'Double cone, ordinary point']] });
    const z = d.slider({ label: 'Zoom', min: 0, max: 1, value: 0.25, fmt: x => '×' + Math.round(40 ** x) });
    const cut = d.toggle({ label: 'Remove the point' });
    const o1 = d.read('Pieces after removing the point'), o2 = d.read('Pieces in flat space after removing a point');
    const L = d.view2({ box: [-1.6, 1.6, -1.3, 1.3], rect: [0, 0, 0.5, 1] }), R = d.view2({ box: [-1.2, 1.2, -1.2, 1.2], rect: [0.5, 0, 0.5, 1] });
    const A = d.view3({ size: 1.5, rect: [0, 0, 0.5, 1], yaw: 0.6, pitch: 0.25 }), B = d.view3({ size: 1.2, rect: [0.5, 0, 0.5, 1], yaw: 0.6, pitch: 0.25 });
    const cols = ['blue', 'orange', 'green', 'violet'];
    const curves = { circle: [t => [Math.cos(t), Math.sin(t)], [0.6]], eight: [t => [1.4 * Math.sin(t), 0.8 * Math.sin(2 * t)], [0, PI]], eight2: [t => [1.4 * Math.sin(t), 0.8 * Math.sin(2 * t)], [1.1]] };
    return () => {
      const k = kind.value, r = 0.55 / 40 ** z.value, flat = ['circle', 'eight', 'eight2'].includes(k);
      if (flat) {
        const [f, ts] = curves[k], p = f(ts[0]), n = ts.length * 2;
        L.begin(); L.grid(.5, { axes: false }); L.line(curve(f, 0, TAU, 200), { c: 'deep', w: 4 }); L.circle(p, Math.max(r, 0.03), { c: 'magenta', w: 2 }); L.dot(p, { c: 'magenta', r: 5, label: 'x', hollow: cut.value }); L.title('The whole space'); L.end();
        R.begin(); R.grid(.5, { axes: false }); R.circle([0, 0], 1.1, { c: 'magenta', w: 2, fill: 'bg' });
        ts.forEach((t0, i) => [-1, 1].forEach((s, j) => {
          const pts = []; for (let q = 0; q <= 300; q++) { const e = s * r * 1.6 * q / 300, x = mul(1.1 / r, sub(f(t0 + e), p)); if (len(x) > 1.1) break; pts.push(x); }
          R.line(pts, { c: cut.value ? cols[i * 2 + j] : 'deep', w: 5 });
        }));
        R.dot([0, 0], { c: 'magenta', r: 7, hollow: cut.value }); R.title(`Seen through the magnifier`); R.end();
        o1.set(String(n), n === 2 ? 'green' : 'magenta'); o2.set('2 (a line without a point)');
        d.say(k === 'eight' ? 'The neighbourhood of the crossing breaks into <b>4 pieces</b>, a line breaks into 2. A homeomorphism keeps the number of pieces, so the figure eight is <b>not a manifold</b>.'
          : k === 'circle' ? 'Near every point the circle is like an interval: $S^1$ is a <b>1-manifold</b>. As a whole it is not $\\R$.' : 'At an ordinary point the figure eight is fine. One bad point is enough to spoil the whole space.');
      } else {
        const sphere = k === 'sphere', f = sphere ? (a, b) => sph(a, b) : (a, b) => [a * Math.cos(b), a * Math.sin(b), a];
        const p = sphere ? sph(0.9, 0.5) : k === 'cone' ? [0, 0, 0] : f(0.62, 0.5);
        for (const [v, big] of [[A, false], [B, true]]) {
          v.center = big ? p : [0, 0, 0]; v.size = big ? r * 1.15 : 1.5; if (big) { v.yaw = A.yaw; v.pitch = A.pitch; } v.begin();
          const near = q => len(sub(q, p)) < r;
          if (!big) v.surface(f, sphere ? [0, PI, 18] : [-1, 1, 20], [0, TAU, 32], { paint: (a, b) => near(f(a, b)) ? 'magenta' : 'sea', a: 0.9 });
          else if (k === 'cone') v.surface((a, b) => f(a * r * 0.72, b), [-1, 1, 14], [0, TAU, 28], { paint: a => cut.value ? (a > 0 ? 'blue' : 'orange') : 'sea', a: 0.9 });
          else {
            const w = r * 1.0, g = sphere ? (s, t) => sph(0.9 + s * w, 0.5 + t * w / Math.sin(0.9)) : (s, t) => f(0.62 + s * w * 0.7, 0.5 + t * w / 0.62);
            v.surface((s, a) => g(s * Math.cos(a), s * Math.sin(a)), [0, 0.95, 8], [0, TAU, 28], { paint: () => cut.value ? 'blue' : 'sea', a: 0.95 });
          }
          v.dot(p, { c: 'magenta', r: big ? 7 : 5, hollow: cut.value, label: big ? '' : 'x' }); v.title(big ? 'Seen through the magnifier' : 'The whole space'); v.end();
        }
        o1.set(k === 'cone' ? '2' : '1', k === 'cone' ? 'magenta' : 'green'); o2.set('1 (a disc without a point)');
        d.say(k === 'cone' ? 'Without its vertex the cone falls into <b>2 pieces</b>, a disc without a point stays in 1 piece. The double cone is <b>not a manifold</b>.' : sphere ? 'A small patch of the sphere is a slightly bent disc: $S^2$ is a <b>2-manifold</b>.' : 'Away from the vertex the cone is locally a disc of $\\R^2$.');
      }
    };
  }
});

demo('glue', {
  title: 'From a square to a torus: $T^2=S^1\\times S^1$', say: true, ratio: 0.6,
  try: ['Follow the moving point. When it leaves through the blue edge it returns at the other blue edge.'],
  setup(d) {
    const v = d.view3({ size: 3.7, yaw: 0.9, pitch: 0.55 });
    const s = d.slider({ label: 'Gluing', min: 0, max: 2, value: 1.35, fmt: x => x < 0.02 ? 'square' : x < 0.98 ? 'rolling up' : x < 1.02 ? 'cylinder' : x < 1.98 ? 'bending' : 'torus' });
    d.play();
    const sinc = (k, x) => Math.abs(k) < 1e-4 ? x : Math.sin(k * x) / k, cosc = (k, x) => Math.abs(k) < 1e-4 ? 0 : (Math.cos(k * x) - 1) / k;
    return t => {
      const k1 = clamp(s.value, 0, 1), k2 = clamp(s.value - 1, 0, 1), R = lerp(1, 2.3, k2);
      const f = (a, b) => { const z = sinc(k1, a), c = 1 + cosc(k1, a); return k2 < 1e-3 ? [R * b, c - 0.5, z] : [(R / k2 + c) * Math.sin(k2 * b), (R / k2 + c) * Math.cos(k2 * b) - R / k2 - 0.5, z]; };
      v.size=4.45;
      v.center = add(mul(0.25, add(f(0, -PI), f(0, PI))), mul(0.5, f(0, 0)));   // keep the sheet in the middle of the picture
      v.begin(); v.surface(f, [-PI, PI, 24], [-PI, PI, 44], { a: 0.82 });
      for (const a of [-PI, PI]) v.line(curve(b => f(a, b), -PI, PI, 60), { c: 'orange', w: 4 });
      for (const b of [-PI, PI]) v.line(curve(a => f(a, b), -PI, PI, 40), { c: 'blue', w: 4 });
      const wrap = x => ((x + PI) % TAU + TAU) % TAU - PI, pa = wrap(t * 1.1), pb = wrap(t * 0.7);
      for (let i = 1; i < 26; i++) v.dot(f(wrap(t * 1.1 - i * 0.06), wrap(t * 0.7 - i * 0.04)), { c: 'magenta', r: 3, a: 1 - i / 28, top: false, lift: 0.15 });
      v.dot(f(pa, pb), { c: 'magenta', r: 7 }); v.end();
      d.say(s.value < 1 ? 'Glue the two <b class="c-y">orange</b> edges: the square becomes a cylinder.' : 'Glue the two <b class="c-x">blue</b> edges, now circles: the cylinder becomes a torus. A point needs two angles, one from each $S^1$, so the dimension is $1+1=2$.');
    };
  }
});

chapter({
  id: 'manifolds', part: 'Space', title: 'Topological manifolds', idea: 'Spaces that look like flat space near every point, and how to prove that one does not.',
  html: H`
<h1>Topological manifolds</h1>
${refs(['2', '4', '13', '17.1'])}
<p class="lead">Standing on the Earth you see a flat plane. The Earth is not a plane, but near every point it looks like one. A manifold is exactly this: locally $\R^n$, with a global shape that can differ greatly from its local model.</p>
${fig('zoom')}
${defn('topological n-manifold', H`<p>A topological space $M$ with</p><ul>
<li><b>M1</b> $M$ is Hausdorff.</li>
<li><b>M2</b> Every <b>point</b> of $M$ has an open <b>neighbourhood</b> homeomorphic to $\E^n$ or to an open subset of $\E^n$.</li>
<li><b>M3</b> $M$ can be covered by countably many such open sets (countable basis).</li></ul>`)}
${warn(H`<p>M2 does not say "every open subset of $M$ is homeomorphic to $\E^n$". On the sphere, the whole $S^2$ is an open subset of itself and it is not homeomorphic to a piece of the plane. The right words are: every point <b>has</b> such a neighbourhood.</p>`)}
${note(H`<p>The three conditions have different jobs: <b>M1</b> separates points (so that limits are unique), <b>M2</b> says that the space looks flat from close by (this is the main idea), <b>M3</b> keeps the space from being too large.</p>
<p><b>The method of removing a point:</b> to show that a space is not a manifold, remove the point from a neighbourhood and count the remaining pieces. A homeomorphism preserves the number of connected pieces. If the numbers differ, there is no homeomorphism.</p>`)}

<h2>Proving that a space is a manifold</h2>
${ex(H`the paraboloid $M=\{z=x^2+y^2\}$`, H`<ul>
<li><b>Hausdorff:</b> $\R^3$ is a metric space, so its subspace $M$ is a metric space, and every metric space is Hausdorff.</li>
<li><b>Homeomorphism:</b> $f:M\to\R^2$, $f(x,y,z)=(x,y)$. It is one-to-one because $z$ is fixed by $x,y$. It is onto because $f(u,v,u^2+v^2)=(u,v)$. Both $f$ and $f^{-1}(u,v)=(u,v,u^2+v^2)$ are polynomial, so continuous.</li>
<li><b>Countable cover:</b> one chart covers all of $M$, and one is countable.</li></ul><p>So $M$ is a 2-dimensional topological manifold.</p>`)}

<h2>New manifolds from old ones</h2>
<p>If $M_1^n$ and $M_2^m$ are manifolds, the product $M_1\times M_2$ is an $(n+m)$-manifold. Its charts use both coordinates side by side: $(\varphi_\alpha,\psi_\beta)(x,y)=(\varphi_\alpha(x),\psi_\beta(y))$. The $n$-torus is $T^n=S^1\times\dots\times S^1$.</p>
${fig('glue')}
<p>The $n$-sphere is $S^n=\{x\in\R^{n+1}\mid x_1^2+\dots+x_{n+1}^2=1\}$. Note the dimension: $S^1\subset\R^2$ is a curve, $S^2\subset\R^3$ is a surface.</p>
${quiz([
  ['Why is the double cone not a manifold?', ['It is not Hausdorff', 'Removing the vertex leaves 2 pieces, a disc without a point leaves 1', 'It has a sharp point'], 1, 'Sharpness alone is no problem for topology. A single cone is homeomorphic to a plane. The number of pieces is the real reason.'],
  ['What is the dimension of $S^2\\times S^1$?', ['2', '3', '6'], 1, 'Dimensions add: $2+1=3$.'],
  ['Is $S^1$ homeomorphic to $\\R$?', ['Yes, it is locally $\\R$', 'No'], 1, 'Locally yes, globally no. For example $S^1$ is compact and $\\R$ is not.']
])}`
});

/* ================= Chapter 3: charts and atlases ================= */

demo('sphereAtlas', {
  title: 'Six charts that cover the sphere', say: true, ratio: 0.56,
  try: ['Drag the point in the disc towards the rim. What happens to the grid squares on the sphere?', 'Switch off one chart. Which single point is lost?'],
  setup(d) {
    const S = (u, v) => Math.sqrt(Math.max(0, 1 - u * u - v * v));
    const charts = [['z > 0', (u, v) => [u, v, S(u, v)], p => p[2], [0, 0, 1], '(u, v, √)'], ['z < 0', (u, v) => [u, v, -S(u, v)], p => -p[2], [0, 0, -1]], ['y > 0', (u, v) => [u, S(u, v), v], p => p[1], [0, 1, 0]], ['y < 0', (u, v) => [u, -S(u, v), v], p => -p[1], [0, -1, 0]], ['x > 0', (u, v) => [S(u, v), u, v], p => p[0], [1, 0, 0]], ['x < 0', (u, v) => [-S(u, v), u, v], p => -p[0], [-1, 0, 0]]];
    const forms = ['$\\psi_1(u,v)=(u,v,\\sqrt{1-u^2-v^2})$', '$\\psi_2(u,v)=(u,v,-\\sqrt{1-u^2-v^2})$', '$\\psi_3(u,v)=(u,\\sqrt{1-u^2-v^2},v)$', '$\\psi_4(u,v)=(u,-\\sqrt{1-u^2-v^2},v)$', '$\\psi_5(u,v)=(\\sqrt{1-u^2-v^2},u,v)$', '$\\psi_6(u,v)=(-\\sqrt{1-u^2-v^2},u,v)$'];
    const D = d.view2({ box: [-1.25, 1.25, -1.25, 1.25], rect: [0, 0, 0.4, 1] }), v = d.view3({ size: 1.45, rect: [0.4, 0, 0.6, 1], yaw: 0.8, pitch: 0.4 });
    const act = d.select({ label: 'Active chart', options: charts.map((c, i) => [i, `ψ${'₁₂₃₄₅₆'[i]}: ${c[0]}`]) });
    const on = charts.map((c, i) => d.toggle({ label: `$W_${i + 1}$: $${c[0]}$`, value: true }));
    const input=d.read('$(u,v)$'), actual=d.read('$p$');
    const out = d.read('Charts that contain the point'); let q = [0.45, 0.3];
    d.handle(D, () => q, m => { q = D.from(m); const L = len(q); if (L > 0.985) q = mul(0.985 / L, q); });
    return () => {
      const i = +act.value, f = charts[i][1], P = f(...q);
      input.set(vecText(q));actual.set(vecText(P),'magenta');
      D.begin(); D.grid(.25, { axes: false }); D.circle([0, 0], 1, { fill: 'bg', c: 'deep', w: 2, dash: [7, 5] });
      for (let k = -4; k <= 4; k++) { const a = k / 4.5, h = Math.sqrt(1 - a * a); D.line([[a, -h], [a, h]], { c: 'blue', w: 1.5 }); D.line([[-h, a], [h, a]], { c: 'orange', w: 1.5 }); }
      D.dot(q, { c: 'magenta', r: 7, label: '(u, v)' }); D.title('D: u² + v² < 1'); D.end();
      v.begin(); v.surface((a, b) => sph(a, b), [0, PI, 24], [0, TAU, 48], { paint: (a, b) => { const p = sph(a, b); return charts.some((c, j) => on[j].value && c[2](p) > 0) ? (charts[i][2](p) > 0 && on[i].value ? 'sea' : 'land') : 'magenta'; }, a: 0.86, wa: 0.08 });
      if(on[i].value)for (let k = -4; k <= 4; k++) { const a = k / 4.5, h = Math.sqrt(1 - a * a) * 0.999; v.line(curve(s => f(a, h * Math.sin(s)), -PI / 2, PI / 2, 30), { c: 'blue', w: 1.7 }); v.line(curve(s => f(h * Math.sin(s), a), -PI / 2, PI / 2, 30), { c: 'orange', w: 1.7 }); }
      charts.forEach((c, j) => { if (!on[j].value) v.dot(c[3], { c: 'magenta', r: 7, hollow: true, label: 'not covered' }); });
      v.axes(1.23); v.dot(P, { c: 'magenta', r: 7, label: 'ψ(u, v)' }); v.end();
      out.set(charts.map((c, j) => on[j].value && c[2](P) > 1e-6 ? 'W' + '₁₂₃₄₅₆'[j] : '').filter(Boolean).join(', ') || 'none');
      const off = on.findIndex(o => !o.value);
      off < 0 ? d.say(forms[i], '. Its inverse just forgets one coordinate. All six charts are on, so $S^2=\\bigcup W_i$: this is an <b>atlas</b>.') : d.say(`$W_${off + 1}$, $(${charts[off][3].join(',')})$: `, 'without this chart the point lies in no chart, because two of its coordinates are $0$. This is <b>not an atlas</b>.');
    };
  }
});

chapter({
  id: 'charts', part: 'Space', title: 'Charts and atlases', idea: 'Maps that give coordinates to a region, and a collection of maps that covers everything.',
  html: H`
<h1>Charts and atlases</h1>
${refs(['3', '4', '14', '17.3'], '§4.1 and §4.3')}
<p class="lead">A map of a city gives every street corner two numbers. A chart does the same for a piece of a manifold. One flat map can never show the whole Earth, so we use a book of maps: an atlas.</p>
${fig('sphereAtlas')}
<h2>Coordinates and coverage</h2>
${defn('chart', H`<p>Let $M$ be a topological $n$-manifold and $W\subset M$ an open set that is homeomorphic to an open subset of $\E^n$. A homeomorphism $\psi:U\subset\E^n\to W\subset M$ with $\psi(U)=W$ gives a <b>chart</b> $(\psi,W)$. The functions $x_i=u_i\circ\psi^{-1}:W\to\R$ are the <b>local coordinates</b>:</p>$$\psi^{-1}(Q)=(x_1(Q),\dots,x_n(Q)).$$`)}
${defn('atlas', H`<p>A collection of charts $\{(\psi_\alpha,W_\alpha)\}_{\alpha\in I}$ with $M=\bigcup_\alpha W_\alpha$. No point may be left out.</p>`)}
<p>Near the rim of the disc the grid on the sphere is badly stretched. This is normal. A chart does not have to keep lengths or angles; it only has to name the points continuously in both directions.</p>
${ex('four charts for the circle', H`<div class="scroll"><table><tr><th>Region of $S^1$</th><th>Coordinate</th><th>Inverse</th></tr>
<tr><td>$U_1:\ y>0$</td><td>$\varphi_1(x,y)=x$</td><td>$(x,\sqrt{1-x^2})$</td></tr><tr><td>$U_2:\ y<0$</td><td>$\varphi_2(x,y)=x$</td><td>$(x,-\sqrt{1-x^2})$</td></tr>
<tr><td>$U_3:\ x>0$</td><td>$\varphi_3(x,y)=y$</td><td>$(\sqrt{1-y^2},y)$</td></tr><tr><td>$U_4:\ x<0$</td><td>$\varphi_4(x,y)=y$</td><td>$(-\sqrt{1-y^2},y)$</td></tr></table></div><p>Where $U_1$ and $U_3$ overlap, $\varphi_3\circ\varphi_1^{-1}(x)=\sqrt{1-x^2}$ on $(0,1)$. This is smooth, and the next chapter explains why that matters.</p>`)}
${warn(H`<p>Two directions are in use. In most of the lecture notes $\psi$ goes <b>from</b> $\E^n$ <b>to</b> $M$. In §4 and in part of §7 the letters $\varphi,\psi$ go from $M$ to $\E^n$. Both are correct; always write the domain and the target.</p>`)}
${note(H`<p>A chart is <b>not</b> the manifold. It is a system of addresses for a region of the manifold. The same point can have two different addresses in two charts. The real objects on a manifold (points, tangent vectors, curvature) must not depend on the address. This is the meaning of "independent of coordinates" in the whole course.</p><p>One chart is not enough for the sphere: $S^2$ is compact, and a non-empty open subset of $\E^2$ is not compact. We need at least two charts, for example two stereographic projections.</p>`)}
${quiz([
  ['What is the smallest number of charts in an atlas of $S^2$?', ['1', '2', '6'], 1, 'Two stereographic projections, from the north and from the south pole, are enough. Six is just a convenient choice.'],
  ['What is $\\psi_3^{-1}(x,y,z)$ for the chart $y>0$?', ['$(x,y)$', '$(y,z)$', '$(x,z)$'], 2, '$\\psi_3(u,v)=(u,\\sqrt{1-u^2-v^2},v)$, so $u=x$ and $v=z$.']
])}`
});
