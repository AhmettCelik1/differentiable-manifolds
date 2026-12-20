/* Chapter 1: topology, metric, Hausdorff, homeomorphism, stereographic projection */

demo('topo3', {
  title: 'Is this family of sets a topology on $X=\\{a,b,c\\}$?', say: true, ratio: 0.56,
  try: ['Choose "Union is missing", then repair it with one tick.', 'Start from "Only ∅ and X" and add sets. Can you find a topology with exactly 5 open sets?'],
  setup(d) {
    const name = m => m === 0 ? '∅' : m === 7 ? 'X' : '{' + ['a', 'b', 'c'].filter((_, i) => m >> i & 1).join(',') + '}';
    const presets = { chain: [0, 1, 3, 7], small: [0, 7], all: [0, 1, 2, 3, 4, 5, 6, 7], union: [0, 1, 2, 7], inter: [0, 3, 6, 7] };
    const order = [0, 1, 2, 4, 3, 5, 6, 7];
    const set = k => order.forEach((m, i) => { box[i].value = presets[k].includes(m); });
    const pick = d.select({ label: 'Start from (a tick means: the set is open)', options: [['chain', 'A nested family'], ['small', 'Only ∅ and X'], ['all', 'All subsets'], ['union', 'Union is missing'], ['inter', 'Intersection is missing']], change: set });
    const box = order.map(m => d.toggle({ label: name(m) }));
    set('chain');
    // The subset diagrams are toggle buttons as well as a visual check.
    d.canvas.addEventListener('click',event=>{
      const [x,y]=v.from([event.offsetX,event.offsetY]);
      if(x<0 || x>=4 || y<0 || y>2.3)return;
      const i=Math.floor(x)+(y<1.15?4:0);
      box[i].value=!box[i].value;d.dirty=true;
    });
    const v = d.view2({ box: [0, 4, 0, 2.3], pad: 10 });
    return () => {
      const open = order.filter((_, i) => box[i].value), has = m => open.includes(m); let bad = '', miss = -1;
      if (!has(0) || !has(7)) { bad = 'T1: ∅, X'; miss = has(0) ? 7 : 0; }
      for (const p of open) for (const q of open) {
        if (!bad && !has(p | q)) { bad = `T2: ${name(p)} ∪ ${name(q)} = ${name(p | q)}`; miss = p | q; }
        if (!bad && !has(p & q)) { bad = `T3: ${name(p)} ∩ ${name(q)} = ${name(p & q)}`; miss = p & q; }
      }
      if (bad) d.say('<b class="c-m">Not a topology.</b> This axiom fails, because the set is missing: ', bad);
      else d.say('<b class="c-g">This is a topology.</b> Unions and finite intersections never leave the family. Number of open sets: ', String(open.length));
      v.begin();
      order.forEach((m, i) => {
        const cx = i % 4 + 0.5, cy = i < 4 ? 1.72 : 0.58, on = has(m), pts = [[cx - 0.2, cy + 0.1], [cx + 0.2, cy + 0.1], [cx, cy - 0.22]];
        v.poly([[cx - .44, cy - .4], [cx + .44, cy - .4], [cx + .44, cy + .4], [cx - .44, cy + .4]], { fill: on ? 'result' : 'panel', c: m === miss ? 'magenta' : 'line', w: m === miss ? 4 : 1.5, dash: m === miss ? [7, 5] : null });
        pts.forEach((p, j) => { if (m >> j & 1) v.circle(p, 0.13, { fill: on ? 'blue' : 'muted', fa: on ? 0.35 : 0.15, w: 0 }); v.dot(p, { r: 4, c: on ? 'ink' : 'muted' }); v.text([p[0], p[1] - 0.12], 'abc'[j], { size: 14, align: 'center', c: 'muted' }); });
        v.text([cx, cy + 0.3], name(m), { align: 'center', bold: true, c: on ? 'blue' : 'muted' });
      });
      v.end();
    };
  }
});

demo('hausdorff', {
  title: 'Can two points be separated?', say: true, ratio: 0.5,
  try: ['Drag $p$ close to $q$. In a metric space a radius that works always exists: take half the distance.', 'Switch to the line with two origins and make the neighbourhoods as small as you like.'],
  setup(d) {
    const kind = d.select({ label: 'Space', options: [['plane', 'A metric space (the plane)'], ['line', 'The line with two origins']] });
    const r = d.slider({ label: 'Radius of the open sets', min: 0.001, max: 2.5, step:.001, value: 1.1 });
    d.button('Use half the distance', () => { if (kind.value === 'plane') r.value = Math.floor(dist()*500)/1000; });
    const out = d.read('Distance and sum of radii');
    const v = d.view2({ box: [-3, 3, -1.6, 1.6] }); let p = [-0.9, -0.2], q = [0.8, 0.3];
    const dist = () => len(sub(p, q));
    d.handle(v, () => kind.value === 'plane' ? p : null, m => { p = v.from(m).map(x=>clamp(x,-1.6,1.6)); }); d.handle(v, () => kind.value === 'plane' ? q : null, m => { q = v.from(m).map(x=>clamp(x,-1.6,1.6)); });
    return () => {
      const R = r.value;
      v.box=kind.value==='plane' ? [-3,3,-1.6,1.6].map((x,i)=>Math.sign(x)*Math.max(Math.abs(x),Math.abs(p[i>>1])+R+.3,Math.abs(q[i>>1])+R+.3)) : [-3,3,-1.6,1.6];
      v.begin(); v.grid(.5, { axes: false });
      if (kind.value === 'plane') {
        const ok = 2 * R <= dist() + 1e-9, c = ok ? 'green' : 'magenta';
        for (const [x, n, l] of [[p, 'p', 'A_p'], [q, 'q', 'A_q']]) { v.circle(x, R, { c, fill: c, fa: 0.16, dash: [7, 5] }); v.dot(x, { r: 7, label: n }); v.text([x[0], x[1] + R + 0.13], l, { align: 'center', c }); }
        out.set(`${num(dist())} and ${num(2 * R)}`);
        d.say(ok ? '<b class="c-g">Separated:</b> $A_p\\cap A_q=\\emptyset$. This works for every pair of points, so the space is Hausdorff.' : 'The two discs overlap. Make the radius smaller, or press the button.');
      } else {
        v.line([[-3, 0], [-0.08, 0]], { w: 3 }); v.line([[0.08, 0], [3, 0]], { w: 3 });
        v.line([[-R, 0.22], [-.08, .22]], { c: 'blue', w: 7, a: .6 }); v.line([[.08, .22], [R, .22]], { c: 'blue', w: 7, a: .6 });
        v.line([[-R, -.22], [-.08, -.22]], { c: 'orange', w: 7, a: .6 }); v.line([[.08, -.22], [R, -.22]], { c: 'orange', w: 7, a: .6 });
        v.line([[-R, 0], [-.08, 0]], { c: 'magenta', w: 5 }); v.line([[.08, 0], [R, 0]], { c: 'magenta', w: 5 });
        v.dot([0, 0.22], { c: 'blue', r: 7, label: 'first origin p' }); v.dot([0, -0.22], { c: 'orange', r: 7, label: 'second origin q', ly: 16 });
        out.set(`radius ${num(R)}: still overlap`);
        d.say('Both origins share the same punctured line around them. Every neighbourhood of $p$ meets every neighbourhood of $q$ (magenta). The space is locally like $\\R$ but <b>not Hausdorff</b>, so we do not accept it as a manifold.');
      }
      v.end();
    };
  }
});

demo('homeo', {
  title: 'When are two curves the same for topology?', say: true, ratio: 0.58,
  try: ['Parabola: slide the deformation from 0 to 1. No point is lost, doubled or torn away.', 'Interval and circle: move the point on the circle slowly through the seam and watch its partner jump.'],
  setup(d) {
    const kind = d.select({ label: 'Example', options: [['par', 'Parabola y = x² to the x-axis'], ['wrap', 'Interval [0, 2π) to the circle']] });
    const s = d.slider({ label: 'Deformation', min: 0, max: 1, value: 0.35 });
    const a = d.slider({ label: 'Position of the point', min: -1.6, max: 1.6, value: 1.1 });
    const out = d.read('Point and its image');
    const v = d.view2({ box: [-2.2, 2.2, -0.86, 2.85] });
    d.handle(v,()=>kind.value==='par'?[a.value,(1-s.value)*a.value**2]:null,q=>{a.value=v.from(q)[0];});
    d.button(localize('At the seam','Birleşme noktası'),()=>{kind.value='wrap';a.value=0;s.value=1;});
    return () => {
      v.begin();
      if (kind.value === 'par') {
        const k = 1 - s.value, x = a.value; v.grid(1);
        v.line(curve(x => [x, x * x], -1.65, 1.65), { c: 'muted', w: 2, dash: [6, 6] }); v.line([[-2.2, 0], [2.2, 0]], { c: 'blue', w: 3 });
        v.line(curve(x => [x, k * x * x], -1.65, 1.65), { c: 'magenta', w: 4 });
        for (const [u, n] of [[x, 'P'], [0.75, 'Q'], [-1.25, 'R']]) { v.line([[u, u * u], [u, 0]], { c: 'muted', w: 1.2, dash: [4, 5] }); v.dot([u, u * u], { r: 4, c: 'muted' }); v.dot([u, k * u * u], { c: 'magenta', r: 6, label: n }); v.dot([u, 0], { c: 'blue', r: 4, label: n + '′', ly: 15 }); }
        out.set(`(${num(x)}, ${num(x * x)}) ↦ (${num(x)}, 0)`);
        d.say('$f(x,x^2)=(x,0)$ and $f^{-1}(x,0)=(x,x^2)$. Both are polynomial, so both are continuous: $f$ is a <b>homeomorphism</b>.');
      } else {
        const t = ((a.value / 1.6 * 0.5 + 1) % 1) * TAU, k = 1 - s.value, X = u => -1.9 + 3.8 * u / TAU;
        const bend = (u, w = 1 - k) => lerp([X(u), 0.1], [0.9 * Math.sin(u) * 1, 1.35 - 0.9 * Math.cos(u)], w);
        v.line([[X(0), -0.35], [X(TAU), -0.35]], { c: 'blue', w: 3 }); v.dot([X(0), -0.35], { c: 'blue', r: 5 }); v.dot([X(TAU), -0.35], { c: 'blue', r: 5, hollow: true });
        v.text([X(0), -0.6], '0', { align: 'center' }); v.text([X(TAU), -0.6], '2π (not included)', { align: 'right' });
        v.line(curve(u => bend(u), 0, TAU), { c: 'magenta', w: 3.5 });
        for (const e of range(-0.35, 0.35, 10)) { const u = (t + e + TAU) % TAU; v.dot([X(u), -0.35], { c: 'orange', r: 4 }); v.dot(bend(u), { c: 'orange', r: 4 }); }
        v.dot([X(t), -0.35], { c: 'ink', r: 6 }); v.dot(bend(t), { c: 'ink', r: 6 });
        out.set(`t = ${num(t)}`);
        const split = s.value===1 && (t < 0.35 || t > TAU - 0.35);
        d.say(split ? 'The orange neighbourhood is in one piece on the circle but in <b>two far pieces</b> on the interval. The inverse map tears the circle here: it is <b>not continuous</b>.' : '$t\\mapsto(\\cos t,\\sin t)$ is one-to-one, onto and continuous. Is that enough? Move the point through the centre of the slider at deformation 1 to cross the seam.');
      }
      v.end();
    };
  }
});

demo('stereo', {
  title: 'Stereographic projection: a sphere without one point is a plane', say: true, ratio: 0.66,
  try: ["Drag the point $P'$ in the plane far away. Where does $P$ go?", localize('Turn on the grid. Straight lines of the plane become circles with the projection point deleted.','Izgarayı açın. Düzlemdeki doğrular, izdüşüm noktası çıkarılmış çemberlere dönüşür.'), localize('When $R>0$, compare $t$ with the ratio $r/R$. At the south pole the ratio is undefined, but the line parameter is $t=1$.','$R>0$ iken $t$ ile $r/R$ oranını karşılaştırın. Güney kutbunda oran tanımsızdır ve doğru parametresi $t=1$ olur.')],
  setup(d) {
    const v = d.view3({ size: 2.5, center: [0.2, 0, 0.75], yaw: 0.55, pitch: 0.32 });
    const a = d.slider({ label: '$a$', min: -4, max: 4, value: -1.3 }), b = d.slider({ label: '$b$', min: -4, max: 4, value: 2.2 });
    const grid = d.toggle({ label: 'Carry the plane grid to the sphere', value: true });
    const mv = d.play(false);
    const o1 = d.read("$t=\\dfrac{4}{a^2+b^2+4}$"), o2 = d.read('$P=f^{-1}(a,b)$'), o3 = d.read('Check: $x^2+y^2+(z-1)^2$');
    const inv = (a, b) => { const q = a * a + b * b + 4; return [4 * a / q, 4 * b / q, 2 * (a * a + b * b) / q]; };
    d.handle(v, () => [a.value, b.value, 0], q => { const p = v.pickPlane(q, 0); a.value = clamp(p[0], -4, 4); b.value = clamp(p[1], -4, 4); d.playing = false; mv.show(); });
    d.say("Every line from the plane through the top point $N=(0,0,2)$ meets the sphere once more at $P$ and the plane once at $P'$. This pairs them one-to-one. Only $N$ has no partner.");
    return (t, dt) => {
      if (d.playing) { const R = 1.6 + 1.2 * Math.sin(t * 0.35); a.value = R * Math.cos(t * 0.8); b.value = R * Math.sin(t * 0.8); }
      const A = a.value, B = b.value, N = [0, 0, 2], P = inv(A, B), Q = [A, B, 0], T = 4 / (A * A + B * B + 4);
      v.size=Math.max(2.6,1.18*Math.hypot(A,B));
      v.begin();
      const g = 3; for (let i = -g; i < g; i++) for (let j = -g; j < g; j++) v.poly([[i, j, 0], [i + 1, j, 0], [i + 1, j + 1, 0], [i, j + 1, 0]], { fill: 'land', fa: 0.75, c: 'muted', w: 0.8, a: 0.5, lift: -3 });
      v.surface((x, y) => add(sph(x, y), [0, 0, 1]), [0, PI, 18], [0, TAU, 36], { a: 0.72, wa: grid.value ? 0.06 : 0.22 });
      if (grid.value) for (let k = -3; k <= 3; k++) { v.line(curve(s => inv(k, Math.tan(s)), -1.5, 1.5, 70), { c: 'blue', w: 1.6 }); v.line(curve(s => inv(Math.tan(s), k), -1.5, 1.5, 70), { c: 'orange', w: 1.6 }); }
      v.line([N, Q], { c: 'magenta', w: 2.5, top: true }); v.line([P, [0, 0, P[2]]], { c: 'ink', w: 1.4, top: true, dash: [5, 4] }); v.line([Q, [0, 0, 0]], { c: 'ink', w: 1.4, top: true, dash: [5, 4] });
      v.dot(N, { hollow: true, r: 6, label: 'N = (0,0,2) removed' }); v.dot(P, { c: 'magenta', r: 7, label: 'P' }); v.dot(Q, { c: 'magenta', r: 7, label: 'P′ = (a, b)' });
      v.text(mul(0.5, add(P, [0, 0, P[2]])), 'r', { size: 15 }); v.text(mul(0.5, Q), 'R', { size: 15 });
      v.end();
      o1.set(num(T, 3)); o2.set(vecText(P)); o3.set(num(P[0] ** 2 + P[1] ** 2 + (P[2] - 1) ** 2, 3));
    };
  }
});

demo('cusp', {
  title: 'The folded sheet $x(u,v)=(u^2,u^3,v)$', say: true, ratio: 0.56,
  try: ['Move $u$ through $0$ and watch the speed arrow $x_u$ shrink to nothing at the edge.', 'Turn on the wrong inverse $u=\\sqrt{x}$ and go to negative $u$.'],
  setup(d) {
    const A = d.view2({ box: [-1.3, 1.3, -1.3, 1.3], rect: [0, 0, 0.36, 1] }), v = d.view3({ size: 2, center: [0.6, 0, 0], yaw: 2.83, pitch: 0.5, rect: [0.36, 0, 0.64, 1] });
    const u = d.slider({ label: '$u$', min: -1.15, max: 1.15, value: -0.8 }), w = d.slider({ label: '$v$', min: -1, max: 1, value: 0.3 });
    const wrong = d.toggle({ label: 'Show the wrong inverse $u=\\sqrt{x}$' });
    const o1 = d.read('Point $(x,y,z)$'), o2 = d.read('Correct inverse $(\\sqrt[3]{y},\\,z)$'), o3 = d.read('Speed $|x_u|=|(2u,3u^2,0)|$');
    d.handle(A, () => [u.value, w.value], q => { const p = A.from(q); u.value = clamp(p[0], -1.15, 1.15); w.value = clamp(p[1], -1, 1); });
    const f = (u, v) => [u * u, u ** 3, v];
    return () => {
      const U = u.value, V = w.value, P = f(U, V);
      A.begin(); A.grid(0.5, { names: ['u', 'v'] }); A.poly([[-1.15, -1], [0, -1], [0, 1], [-1.15, 1]], { fill: 'orange', fa: 0.22, w: 0 }); A.poly([[1.15, -1], [0, -1], [0, 1], [1.15, 1]], { fill: 'blue', fa: 0.2, w: 0 });
      A.dot([U, V], { c: 'magenta', r: 7, label: '(u, v)' }); if (wrong.value) A.dot([Math.abs(U), V], { c: 'violet', r: 6, label: '√x' , ly: 18 }); A.title('Plane'); A.end();
      v.begin(); v.surface(f, [-1.15, 1.15, 34], [-1, 1, 12], { paint: s => s < 0 ? 'orange' : 'blue', a: 0.75, shade: 0.2,wa:.36 });
      v.line([[0, 0, -1], [0, 0, 1]], { c: 'ink', w: 3 }); v.dot(P, { c: 'magenta', r: 7, label: 'x(u, v)' }); v.arrow(P, mul(0.35, [2 * U, 3 * U * U, 0]), { c: 'magenta', label: 'x_u' }); v.title('M = image of the plane'); v.end();
      o1.set(vecText(P)); o2.set(vecText([Math.cbrt(P[1]), P[2]])); o3.set(num(Math.hypot(2 * U, 3 * U * U)));
      d.say(wrong.value && U < 0 ? '$\\sqrt{x}=|u|$ returns the point on the <b>wrong half</b>. The sign of $u$ is stored in $y=u^3$, so the inverse must use $\\sqrt[3]{y}$.'
        : U === 0 ? 'At the edge $x_u=0$. The sheet is still homeomorphic to the plane, but this map is <b>not an immersion</b> here (Chapter 6).' : 'One point of the plane, one point of $M$, both directions continuous: $M\\cong\\E^2$, so $M$ is a 2-dimensional topological manifold.');
    };
  }
});

chapter({
  id: 'topology', part: 'Space', title: 'Topology and homeomorphism', idea: 'What "near" and "the same shape" mean before any distance or angle.',
  html: H`
<h1>Topology and homeomorphism</h1>
${refs(['1', '2', '13', '17.1'], '§4.7–4.8 (stereographic projection)')}
<p class="lead">Topology keeps only one piece of information about a space: which sets are open. From this alone we can say what a neighbourhood is, what continuity is, and when two spaces are the same.</p>

${defn('topology', H`<p>Let $\tau$ be a family of subsets of $X$. It is a <b>topology</b> on $X$, and $(X,\tau)$ is a <b>topological space</b>, if</p>
<ul><li><b>T1</b> $\emptyset\in\tau$ and $X\in\tau$.</li><li><b>T2</b> Any union of sets of $\tau$ is in $\tau$, even infinitely many.</li><li><b>T3</b> Any <b>finite</b> intersection of sets of $\tau$ is in $\tau$.</li></ul>
<p>The sets in $\tau$ are called <b>open</b>. Any set $N$ that contains an open set $U$ with $x\in U$ is a <b>neighbourhood</b> of $x$.</p>`)}
${fig('topo3')}
<p>Why only finite intersections? On the real line $\bigcap_{n}(-\tfrac1n,\tfrac1n)=\{0\}$. Infinitely many open intervals can shrink to a single point, and a single point should not be open.</p>
${warn(H`<p>$\tau$ is the topology. The pair $(X,\tau)$ is the topological space. Do not call the pair a topology.</p>`)}

<h2>Distance gives a topology</h2>
${defn('metric', H`<p>$d:X\times X\to\R$ is a <b>metric</b> if for all $x,y,z$: $d(x,y)\ge0$, with $d(x,y)=0$ only for $x=y$; $d(x,y)=d(y,x)$; and $d(x,y)\le d(x,z)+d(z,y)$.</p>`)}
<p>The open balls $B(x,r)=\{y\mid d(x,y)<r\}$ generate a topology. So <b>every metric space is a topological space</b>. In $\R^m$ we use $d(x,y)=\sqrt{\sum(x_i-y_i)^2}$. The opposite is not true: many topologies do not come from any distance.</p>
${defn('Hausdorff space', H`<p>For any two different points $p\ne q$ there are open sets $A_p\ni p$ and $A_q\ni q$ with $A_p\cap A_q=\emptyset$.</p>`)}
${fig('hausdorff')}
<p>Every metric space is Hausdorff. Take balls of radius $\tfrac12d(p,q)$; by the triangle inequality they cannot meet.</p>
${note(H`<p>The <b>Hausdorff</b> condition says: "I can separate two different points by two open sets that do not touch." Without it a sequence may have two different limits. On the line with two origins in the figure, the sequence $1/n$ converges to the first origin and also to the second. This is why the definition of a manifold asks for the Hausdorff condition.</p><p>Do not forget $A_p\cap A_q=\emptyset$ when you write the definition. It carries the whole content.</p>`)}

<h2>The same shape: homeomorphism</h2>
${defn('homeomorphism', H`<p>$f:X\to Y$ is a <b>homeomorphism</b> if it is one-to-one, onto, continuous, and its inverse $f^{-1}$ is also continuous. Then $X$ and $Y$ are topologically equivalent.</p>`)}
${fig('homeo')}
<p>All four conditions are needed. The second example in the figure satisfies the first three and fails the last one.</p>
${ex('the parabola is a line (the five steps for an exam)', H`<p>$X=\{(x,x^2)\}$, $Y=\{(x,0)\}$.</p>
<ol><li><b>Define</b> $f(x,x^2)=(x,0)$.</li><li><b>One-to-one:</b> $(x_1,0)=(x_2,0)\Rightarrow x_1=x_2\Rightarrow x_1^2=x_2^2$.</li><li><b>Onto:</b> for $(a,0)\in Y$ take $(a,a^2)\in X$; then $f(a,a^2)=(a,0)$.</li><li><b>Inverse:</b> $f^{-1}(a,0)=(a,a^2)$.</li><li><b>Continuity:</b> the coordinates of $f$ and $f^{-1}$ are polynomials.</li></ol>`)}

<h2>A sphere minus a point is a plane</h2>
${fig('stereo')}
${ex('the formulas', H`<p>Sphere $x^2+y^2+(z-1)^2=1$, removed point $N=(0,0,2)$. The line through $N$ and $(a,b,0)$ is $(at,\,bt,\,2-2t)$. If $P=(p_1,p_2,p_3)$ is on it, then $t=\dfrac{2-p_3}{2}$ and</p>
$$f(p_1,p_2,p_3)=\Big(\frac{2p_1}{2-p_3},\ \frac{2p_2}{2-p_3}\Big).$$
<p>For the inverse put the line in the sphere equation: $(a^2+b^2+4)t^2-4t=0$. The solution $t=0$ is the removed point, so $t=\dfrac{4}{a^2+b^2+4}$ and</p>
$$f^{-1}(a,b)=\Big(\frac{4a}{a^2+b^2+4},\ \frac{4b}{a^2+b^2+4},\ \frac{2(a^2+b^2)}{a^2+b^2+4}\Big).$$
<p>Both are continuous where they are defined, so $S^2\setminus\{N\}\cong\E^2$.</p>`)}
${warn(H`<p>The domain is $S^2\setminus\{(0,0,2)\}$, not $S^2$. The whole sphere is compact and can never be homeomorphic to the plane.</p>`)}

<h2>A sharp edge can still be a topological manifold</h2>
${fig('cusp')}
${note(H`<p>Topology does <b>not see</b> the difference between "sharp" and "smooth". The surface $(u^2,u^3,v)$ has a sharp edge, but it is homeomorphic to the plane, because we can flatten it without tearing or gluing. To detect sharpness we need derivatives. This is why the rest of the course builds a "differentiable" structure.</p><p>Do not write $u=\sqrt{x}$ for the inverse: for $u<0$ we have $\sqrt{u^2}=|u|$. The correct inverse is $u=\sqrt[3]{y}$.</p>`)}
${quiz([
  ['Which condition fails for $t\\mapsto(\\cos t,\\sin t)$ from $[0,2\\pi)$ to $S^1$?', ['One-to-one', 'Onto', 'Continuity of the inverse'], 2, 'Points just below the seam go to values near $2\\pi$, and points just above go to values near $0$.'],
  ['Is the family $\\{\\emptyset,\\{a\\},\\{b\\},\\{a,b,c\\}\\}$ a topology on $\\{a,b,c\\}$?', ['Yes', 'No, a union is missing', 'No, an intersection is missing'], 1, '$\\{a\\}\\cup\\{b\\}=\\{a,b\\}$ is not in the family.'],
  ["In stereographic projection, where does $P$ go when $P'$ runs to infinity?", ['To the removed point $N$', 'To the lowest point', 'It also runs to infinity'], 0, '$t\\to0$, so $P=(at,bt,2-2t)\\to(0,0,2)$.']
])}`
});
