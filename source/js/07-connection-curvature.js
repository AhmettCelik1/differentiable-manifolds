/* Chapters 13, 14, 15: connection, torsion and curvature, Bianchi identities */

const deg = a => num(a * 180 / PI, 1) + '°';
// angle from a to b seen from the side of the normal n
const turnAngle = (a, b, n) => Math.atan2(dot(n, cross(a, b)), dot(a, b));

demo('flatDiff', {
  title: 'The covariant derivative in $\\E^2$: walk, bring back, compare', say: true, ratio: 0.6,
  setup(d) {
    const k = d.select({ label: 'Fields', options: ['rot2', 'gen', 'step', 'polar'].map(a => [a, PAIRS[a][0]]) }), h = d.slider({ label: 'Step $h$', min: 0.03, max: 1, value: 0.8 }), o1 = d.read('$\\frac1h\\big[Y(p+hX)-Y(p)\\big]$'), o2 = d.read('$\\nabla_XY=\\big(X[g^1],X[g^2]\\big)$'), v = d.view2({ box: [-1.6, 3.4, -1, 2.5] }); let p = [0.9, 0.5];
    d.handle(v, () => p, q => { p = v.from(q); });
    d.say('In flat space we can slide an arrow without changing it. Walk from $p$ along $X$, read $Y$ there, slide it back (dashed), and compare with $Y_p$. The standard connection just differentiates the components $g^i$ of $Y$.');
    return () => {
      const [, X, Y] = PAIRS[k.value], H = h.value, x = X(p), q = add(p, mul(H, x)), df = mul(1 / H, sub(Y(q), Y(p)));
      const points=[p,q,add(q,Y(q)),add(p,Y(p)),add(p,Y(q))];
      const bounds=i=>[Math.min(-.6,...points.map(q=>q[i]))-.6,Math.max(1.5,...points.map(q=>q[i]))+.6];
      v.box=[...bounds(0),...bounds(1)];v.begin(); v.grid(1); drawField(v, (a, b) => Y([a, b]), { R: 4.5, c: 'orange', a: 0.3, k: 0.18, w: 1.6 });
      v.arrow(p, mul(H, x), { c: 'blue', w: 4, label: 'hX' }); v.arrow(q, Y(q), { c: 'orange', w: 4, label: 'Y' }); v.arrow(p, Y(q), { c: 'orange', w: 3, dash: [8, 6] }); v.arrow(p, Y(p), { c: 'orange', w: 4, label: 'Y_p' }); if (len(df) > .02) v.arrow(add(p, Y(p)), mul(H, df), { c: 'magenta', w: 4.5, label: 'change' }); v.dot(p, { r: 7, label: 'p', ly: 16 }); v.end();
      o1.set(vecText(df), 'magenta'); o2.set(vecText(dField(Y, p, x)), 'magenta');
    };
  }
});

demo('covder', {
  title: 'On a surface: keep only the part you can see from inside', say: true, ratio: 0.6,
  try: ['Bring the circle to the equator ($\\theta=\\pi/2$). The magenta arrow disappears: the equator is a geodesic.'],
  setup(d) {
    const v = d.view3({ size: 1.65, yaw: -0.8, pitch: 0.38 }), a = d.slider({ label: '$\\theta$ of the circle of latitude', min: PI/9, max: PI*5/6, step: PI/180, value: .85, fmt:deg }); d.play(); const o1 = d.read("Change of $Y$ in $\\R^3$"), o2 = d.read('$|\\nabla_YY|=|\\cot\\theta|$');
    return t => {
      const th = a.value, ph = 0.5 * Math.sin(t * 0.5) + 0.15, P = sph(th, ph), Y = [-Math.sin(ph), Math.cos(ph), 0], A = mul(-1 / Math.sin(th), [Math.cos(ph), Math.sin(ph), 0]), n = P, tan = sub(A, mul(dot(A, n), n)), e1 = unit(cross(Y, n)), s = 0.5;
      v.begin(); sphereSurface(v, { a: 0.8 }); v.line(curve(b => sph(th, b), 0, TAU, 90), { c: 'blue', w: 3 }); v.plane(P, Y, e1, 0.5, { lift: 0.3, fa: 0.75 });
      v.arrow(P, mul(0.55, Y), { c: 'blue', w: 4, label: 'Y' }); v.arrow(P, mul(s, A), { c: 'muted', w: 3, label: 'dY' }); v.line([add(P, mul(s, A)), add(P, mul(s, tan))], { c: 'muted', w: 1.6, dash: [4, 4], top: true }); if (len(tan) > 1e-9) v.arrow(P, mul(s, tan), { c: 'magenta', w: 4.5, label: '∇_YY' }); v.dot(P, { r: 6 }); v.end();
      o1.set(`length ${num(len(A))}`); o2.set(num(len(tan)), 'magenta'); d.say(len(tan) < 1e-9 ? 'All of the change points out of the surface. Somebody living on the sphere sees no turning: the curve is as straight as possible.' : '$Y$ is the unit speed of the circle. Its change $dY$ points to the axis. Project it to the tangent plane: the result is $\\nabla_YY$, the turning that is visible inside the surface.');
    };
  }
});

demo('carry', {
  title: 'Parallel transport: take a step, project, repeat', say: true, ratio: 0.62,
  try: ['Start with 6 steps, then increase. The result settles to a definite angle.', 'Set the circle to the equator. Nothing turns.'],
  setup(d) {
    const v = d.view3({ size: 1.5, yaw: 0.4, pitch: 0.55 }), a = d.slider({ label: '$\\theta$ of the circle', min: PI/12, max: PI/2, step: PI/180,value:.9,fmt:deg }), n = d.slider({ label: 'Number of steps', min: 6, max: 240, step: 1, value: 60, fmt: String }); d.play(); const o1 = d.read('Measured turning after one trip'), o2 = d.read('$2\\pi(1-\\cos\\theta)$ = area of the cap');
    d.button(localize('Equator','Ekvator'),()=>a.value=PI/2);
    const progress=d.slider({label:localize('Circuit','Tur'),min:0,max:1,value:0,step:.001,fmt:x=>Math.round(100*x)+'%',change:x=>{
      if(d.playing)d.playButton.click();d.time=x/.14;
    }});
    d.button(localize('Finish circuit','Turu tamamla'),()=>{if(d.playing)d.playButton.click();progress.value=1;d.time=1/.14;});
    d.say('At each step the old arrow is pressed into the new tangent plane and keeps its length. This is transport "without turning". After one trip the arrow (magenta) has still turned against the start (blue).');
    return t => {
      if(d.playing)progress.value=Math.min(1,t*.14%1.3);
      const N = n.value, A = range(0, TAU, N), P = A.map(b => sph(a.value, b)), w0 = mul(0.42, [Math.cos(a.value), 0, -Math.sin(a.value)]), W = transport(P, P, w0), i = Math.round(progress.value*N), every = Math.max(1, Math.round(N / 24));
      v.begin(); sphereSurface(v, { a: 0.86 }); v.line(curve(b => sph(a.value, b), 0, TAU, 90), { c: 'ink', w: 2 }); for (let j = 0; j <= i; j += every) v.arrow(P[j], W[j], { c: 'orange', w: 2, top: false, lift: 0.1 });
      v.arrow(P[0], w0, { c: 'blue', w: 4, label: 'start' }); v.arrow(P[i], W[i], { c: 'magenta', w: 4.5, label: i === N ? 'end' : '' }); v.end();
      const ang = ((turnAngle(w0, W[N], P[0]) % TAU) + TAU) % TAU; o1.set(deg(ang>TAU-1e-8?0:ang), 'magenta'); o2.set(deg(TAU * (1 - Math.cos(a.value))));
    };
  }
});

demo('torsionFlat', {
  title: 'In $\\E^n$ the torsion is zero: a triangle that always closes', say: true, ratio: 0.58,
  setup(d) {
    const k = d.select({ label: 'Fields', options: ['gen', 'rot', 'rot2', 'polar'].map(a => [a, PAIRS[a][0]]) }), v = d.view2({ box: [-2.2, 2.8, -1.7, 1.9] }), o1 = d.read('$\\nabla_XY$'), o2 = d.read('$\\nabla_YX$'), o3 = d.read('$[X,Y]$'), o4 = d.read('$T(X,Y)=\\nabla_XY-\\nabla_YX-[X,Y]$'); let p = [1.2, 0.4];
    d.handle(v, () => p, q => { p = v.from(q); });
    d.say('Start at $p$. Go along $\\nabla_YX$, then along $[X,Y]$. You always arrive at the tip of $\\nabla_XY$. So $T(X,Y)=0$ at every point. Drag $p$ to test it.');
    return () => { const [, X, Y] = PAIRS[k.value], a = dField(Y, p, X(p)), b = dField(X, p, Y(p)), c = bracket(X, Y, p);
      const pts=[p,add(p,a),add(p,b)];
      const bounds=i=>[Math.min(-.25,...pts.map(q=>q[i]))-.6,Math.max(.8,...pts.map(q=>q[i]))+.6];
      v.box=[...bounds(0),...bounds(1)];v.begin(); v.grid(1); if (len(a) > .02) v.arrow(p, a, { c: 'blue', w: 4.5, label: '∇_XY' }); if (len(b) > .02) v.arrow(p, b, { c: 'orange', w: 4.5, label: '∇_YX' }); if (len(c) > .02) v.arrow(add(p, b), c, { c: 'magenta', w: 4.5, label: '[X, Y]' }); v.dot(p, { r: 7, label: 'p', ly: 16 }); v.end(); o1.set(vecText(a)); o2.set(vecText(b)); o3.set(vecText(c), 'magenta'); o4.set(vecText(sub(sub(a, b), c)), 'green'); };
  }
});

demo('triangle', {
  title: 'Carry an arrow around a triangle', say: true, ratio: 0.62,
  try: ['On the sphere take $\\theta=\\pi/2$ and $90^\\circ$ between the sides: three right angles, and the arrow turns by $90^\\circ$.', 'Make the triangle small. The angle goes to $0$, but angle/area stays $1$.', 'Switch to the plane.'],
  setup(d) {
    const k = d.select({ label: 'Surface', options: [['s', 'Unit sphere'], ['p', 'Plane']] }), th = d.slider({ label: 'Length of the two sides $\\theta$', min: PI / 36, max: PI * 115 / 180, step: PI / 180, value: PI / 2, fmt: deg }), g = d.slider({ label: 'Angle between them', min: PI / 18, max: PI * 14 / 18, step: PI / 180, value: PI / 2, fmt: deg }); d.play();
    const o1 = d.read('Sum of the angles'), o2 = d.read('Turning of the arrow'), o3 = d.read('Area'), o4 = d.read('Turning / area = curvature $K$'), v = d.view3({ size: 1.45, yaw: 0.75, pitch: 0.5 }), V = d.view2({ box: [-0.4, 3, -0.4, 2.1] }); const keep = v.inside.bind(v); v.inside = q => k.value === 's' && keep(q);
    const path=d.slider({label:localize('Position on path','Yoldaki konum'),min:0,max:3,value:0,step:.01,change:x=>{
      if(d.playing)d.playButton.click();d.time=x/.66;
    }});
    for(const [i,name] of ['A','B','C','A′'].entries())d.button(name,()=>{
      if(d.playing)d.playButton.click();path.value=i;d.time=i/.66;
    });
    return t => {
      if(d.playing)path.value=Math.min(3,t*.22%1.35*3);
      const a = th.value, b = g.value, s = path.value, leg = Math.min(2, Math.floor(s)), f = s >= 3 ? 1 : s - leg;
      if (k.value === 's') {
        const Q = [[0, 0, 1], sph(a, 0), sph(a, b)], side = [0, 1, 2].map(i => { const p = Q[i], q = Q[(i + 1) % 3], ax = unit(cross(p, q)); return { p, ax, L: Math.acos(clamp(dot(p, q), -1, 1)) }; });
        const ang = i => { const p = Q[i], to = q => unit(sub(q, mul(dot(p, q), p))); return Math.acos(clamp(dot(to(Q[(i + 1) % 3]), to(Q[(i + 2) % 3])), -1, 1)); }, sum = ang(0) + ang(1) + ang(2), area = sum - PI;
        const at = (w, i, x) => rotate(w, side[i].ax, side[i].L * x), w0 = mul(0.42, [1, 0, 0]), starts = [w0]; for (let i = 0; i < 3; i++) starts.push(at(starts[i], i, 1));
        v.begin(); sphereSurface(v, { a: 0.85, wa: 0.15 }); side.forEach((e, i) => v.line(curve(x => rotate(e.p, e.ax, e.L * x), 0, 1, 40), { c: 'ink', w: 3.5, lift: 0.08 }));
        for (let i = 0; i <= leg; i++) for (let x = 0; x <= (i === leg ? f : 1) + 1e-9; x += 0.2) v.arrow(rotate(side[i].p, side[i].ax, side[i].L * x), at(starts[i], i, x), { c: 'orange', w: 2, top: false, lift: 0.12 });
        v.arrow(Q[0], w0, { c: 'blue', w: 4, label: 'start' }); v.arrow(rotate(side[leg].p, side[leg].ax, side[leg].L * f), at(starts[leg], leg, f), { c: 'magenta', w: 4.5, label: s >= 3 ? 'end' : '' }); Q.forEach((q, i) => v.dot(q, { r: 5, label: 'ABC'[i], lift: 0.1 })); v.end();
        const hol = ((turnAngle(w0, starts[3], Q[0]) % TAU) + TAU) % TAU; o1.set(deg(sum)); o2.set(`${deg(hol)} = ${num(hol, 3)} rad`, 'magenta'); o3.set(num(area, 3)); o4.set(num(hol / area, 3), 'magenta');
        d.say('Each side is a geodesic, so the arrow keeps its angle with the side. Still it comes back turned by exactly the <b>angle excess</b> of the triangle, which is its area times the curvature.');
      } else {
        const Q = [[0, 0], [a, 0], [a * Math.cos(b), a * Math.sin(b)]], w = [0.35, 0.25]; V.box = [Math.min(-0.4, Q[2][0] - .3), Math.max(1.2, Q[1][0], Q[2][0]) + 0.6, -0.4, Math.max(1, Q[2][1]) + 0.5]; V.begin(); V.grid(0.5, { axes: false }); V.poly(Q, { c: 'ink', w: 3.5, fill: 'sea' });
        for (let i = 0; i <= leg; i++) for (let x = 0; x <= (i === leg ? f : 1) + 1e-9; x += 0.2) V.arrow(lerp(Q[i], Q[(i + 1) % 3], x), w, { c: 'orange', w: 2 }); V.arrow(Q[0], w, { c: 'blue', w: 4, label: 'start' }); V.arrow(lerp(Q[leg], Q[(leg + 1) % 3], f), w, { c: 'magenta', w: 4.5 }); Q.forEach((q, i) => V.dot(q, { r: 5, label: 'ABC'[i], ly: 16 })); V.end();
        o1.set('180.0°'); o2.set('0.0°', 'green'); o3.set(num(0.5 * Math.abs(Q[1][0] * Q[2][1]), 3)); o4.set('0', 'green'); d.say('In the plane the arrow returns unchanged from every loop. This is what $R=0$, <b>flat</b>, means.');
      }
    };
  }
});

demo('twoConn', {
  title: 'Torsion or curvature? Two connections on the same sphere', say: true, ratio: 0.62,
  try: ['Compare all four combinations: two rules, two tests.', 'Make the size small. With the compass rule gap/size² goes to $|\\cot\\theta|$, with the usual rule it goes to $0$.', 'In the parallelogram test with the compass rule bring $\\theta$ to the equator. There $\\cot\\theta=0$ and the scaled gap tends to zero as the size shrinks.'],
  setup(d) {
    const c = d.select({ label: 'Rule for "parallel"', options: [['lc', 'Project into the tangent plane (usual rule)'], ['comp', 'Keep the compass direction']], value: 'comp' }), m = d.select({ label: 'Test', options: [['loop', 'Carry an arrow around a loop'], ['para', 'Build a small parallelogram']], value: 'para' });
    const th = d.slider({ label: '$\\theta$ of the place', min: PI/7, max: PI*4/7, step:PI/700, value: 0.7 }), s = d.slider({ label: 'Size', min: 0.1, max: 0.8, value: 0.6 }); d.play(); const o1 = d.read('Result'), v = d.view3({ size: 1.38, center: [0.12, 0.1, 0.15], yaw: 0.75, pitch: 0.5 });
    const south = (a, b) => [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), -Math.sin(a)], east = b => [-Math.sin(b), Math.cos(b), 0];
    return t => {
      const lc = c.value === 'lc', a0 = th.value, S = s.value, b0 = 0.45; v.begin(); sphereSurface(v, { a: 0.9, wa: 0.22 });
      if (m.value === 'loop') {
        const a1 = a0 + S, b1 = b0 + S * 1.3, N = 40, K = [...range(b0, b1, N).map(b => [a1, b]), ...range(a1, a0, N).slice(1).map(a => [a, b1]), ...range(b1, b0, N).slice(1).map(b => [a0, b]), ...range(a0, a1, N).slice(1).map(a => [a, b0])];
        const P = K.map(q => sph(...q)), w0 = mul(0.3, east(b0)), W = lc ? transport(P, P, w0) : K.map(q => mul(0.3, east(q[1]))), i = Math.min(160, Math.floor(t * 0.2 % 1.3 * 160)), hol = turnAngle(w0, W[160], P[0]), area = (Math.cos(a0) - Math.cos(a1)) * (b1 - b0);
        v.line(P, { c: 'ink', w: 3, top: true }); for (let j = 0; j <= i; j += 10) v.arrow(P[j], W[j], { c: 'orange', w: 2.2 }); v.arrow(P[0], w0, { c: 'blue', w: 4, label: 'start' }); v.arrow(P[i], W[i], { c: 'magenta', w: 4.5, label: i === 160 ? 'end' : '' });
        o1.set(`turned by ${num(hol, 3)} rad, area ${num(area, 3)}`, lc ? 'magenta' : 'green'); d.say(lc ? '<b>Curvature $R\\ne0$.</b> The arrow returns turned by the area of the loop.' : '<b>Curvature $R=0$.</b> East stays east. Every arrow returns unchanged, although the sphere is round. Curvature belongs to the connection, not only to the space.');
      } else {
        const P = sph(a0, b0), A = south(a0, b0), B = east(b0); let p1, p2;
        if (lc) { const go = (p, u, w) => { const ax = cross(p, u); return { path: curve(x => rotate(p, ax, S * x), 0, 1, 24), p: rotate(p, ax, S), w: rotate(w, ax, S) }; }; const x = go(P, A, B), y = go(x.p, x.w, A), z = go(P, B, A), q = go(z.p, z.w, B); p1 = [x.path, y.path]; p2 = [z.path, q.path]; }
        else { const a1 = a0 + S, bA = b0 + S / Math.sin(a1), bB = b0 + S / Math.sin(a0); p1 = [curve(a => sph(a, b0), a0, a1, 24), curve(b => sph(a1, b), b0, bA, 24)]; p2 = [curve(b => sph(a0, b), b0, bB, 24), curve(a => sph(a, bB), a0, a1, 24)]; }
        v.line(p1[0], { c: 'blue', w: 4, top: true }); v.line(p1[1], { c: 'orange', w: 4, top: true }); v.line(p2[0], { c: 'orange', w: 4, top: true, dash: [8, 6] }); v.line(p2[1], { c: 'blue', w: 4, top: true, dash: [8, 6] });
        const phase=Math.min(2,t*.55%2.6);
        for(const [paths,hollow] of [[p1,false],[p2,true]]){
          const leg=phase>=1?1:0;
          v.dot(paths[leg][Math.round((phase-leg)*24)],{r:5,hollow});
        }
        const e1 = p1[1].at(-1), e2 = p2[1].at(-1), gap = sub(e1, e2), g = len(gap); if (g > .01) v.arrow(e2, gap, { c: 'magenta', w: 5, label: 'gap' }); v.dot(P, { r: 6, label: 'P' });
        o1.set(`gap/size² = ${num(g / S / S)}` + (lc ? '' : `, |cot θ| = ${num(Math.abs(1 / Math.tan(a0)))}`), lc ? 'green' : 'magenta');
        d.say(!lc && Math.abs(Math.cos(a0))<1e-9 ? localize('At the equator the torsion vanishes at the base point. Shrink the step and the scaled gap tends to zero.', 'Ekvatorda başlangıç noktasında torsiyon sıfırdır. Adım küçülürken ölçekli fark sıfıra yaklaşır.') : lc ? '<b>Torsion $T=0$.</b> A small gap remains for a big figure, but it shrinks like size³. Divide by size² and it goes to $0$.' : '<b>Torsion $T\\ne0$.</b> South then east, or east then south, with equal lengths: the parallelogram does not close. The gap behaves like size², with $|T|=|\\cot\\theta|$.');
      }
      v.end();
    };
  }
});

demo('bianchi1', {
  title: 'First Bianchi identity: three arrows that close', say: true, ratio: 0.56,
  setup(d) {
    const A = d.view3({ size: 1.5, rect: [0, 0, 0.48, 1], yaw: 0.7, pitch: 0.4, spin: 0.15 }), B = d.view3({ size: 1.7, rect: [0.48, 0, 0.52, 1], yaw: 0.7, pitch: 0.4, spin: 0.15 }); let X = [1, 0.1, 0.2], Y = [0.4, 1, -0.2], Z = [0.3, 0.6, 1];
    d.button('New random vectors', () => { [X, Y, Z] = [0, 1, 2].map(() => mul(0.7 + Math.random() * 0.5, unit([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 1.6 - 0.4]))); }); const o = ['$R(X,Y)Z$', '$R(Y,Z)X$', '$R(Z,X)Y$', 'Sum'].map(n => d.read(n));
    d.button(localize('Orthogonal basis','Dik baz'),()=>{X=[1,0,0];Y=[0,1,0];Z=[0,0,1];});
    d.say('A 3-dimensional space of constant curvature $1$ has $R(X,Y)Z=\\langle Y,Z\\rangle X-\\langle X,Z\\rangle Y$. Put the three results tip to tail. They always return to the start.');
    return () => { const R = (x, y, z) => sub(mul(dot(y, z), x), mul(dot(x, z), y)), r = [R(X, Y, Z), R(Y, Z, X), R(Z, X, Y)], p = [[0, 0, 0], r[0], add(r[0], r[1])], c = mul(1 / 3, p.reduce(add));
      A.begin(); A.axes(1.1); A.arrow([0, 0, 0], X, { c: 'blue', w: 4, label: 'X' }); A.arrow([0, 0, 0], Y, { c: 'orange', w: 4, label: 'Y' }); A.arrow([0, 0, 0], Z, { c: 'green', w: 4, label: 'Z' }); A.title('Input'); A.end();
      B.center = c; B.size = Math.max(0.5, ...p.map(q => len(sub(q, c)))) * 1.5; B.begin(); if(r.every(q=>len(q)<1e-9)){
        B.dot([0,0,0],{label:'0',r:6,c:'magenta'});B.end();
        r.forEach((x,i)=>o[i].set(vecText(x)));o[3].set(vecText(r.reduce(add)),'green');return;
      }
      B.poly(p, { fill: 'land', fa: 0.6, w: 0 }); ['blue', 'orange', 'green'].forEach((k, i) => B.arrow(p[i], r[i], { c: k, w: 4.5 })); ['R(X,Y)Z', 'R(Y,Z)X', 'R(Z,X)Y'].forEach((n, i) => B.text(add(add(p[i], mul(0.5, r[i])), mul(0.22, sub(add(p[i], mul(0.5, r[i])), c))), n, { align: 'center', c: ['blue', 'orange', 'green'][i], bold: true })); B.title('Output, tip to tail'); B.end();
      r.forEach((x, i) => o[i].set(vecText(x))); o[3].set(vecText(r.reduce(add)), 'green'); };
  }
});

demo('cube', {
  title: 'Second Bianchi identity: the six faces of a box', say: true, ratio: 0.62,
  setup(d) {
    const v = d.view3({ size: 1.9, yaw: 0.65, pitch: 0.42, spin: 0.12 }), n = d.slider({ label: 'Faces walked', min: 0, max: 6, step: 0.01, value: 2.4, fmt: x => String(Math.floor(x)) }); const pl = d.play(), o = d.read('Edges not yet cancelled');
    n.el.addEventListener('input', () => { d.playing = false; pl.show();d.time=n.value/.7; });
    d.button(localize('Next face','Sonraki yüz'),()=>{
      d.playing=false;pl.show();n.value=(Math.floor(n.value)+1)%7;d.time=n.value/.7;
    });
    const faces = []; for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const b = (a + 1) % 3, c = (a + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const p = [0, 0, 0]; p[a] = s; p[b] = x; p[c] = y; return p; }); faces.push({ a, pts: s > 0 ? q : q.reverse() }); }
    const key = (p, q) => [p.join(), q.join()].sort().join('|');
    return (t, dt) => {
      if (d.playing) n.value = t * 0.7 % 7.2 > 6 ? 6 : t * 0.7 % 7.2; const s = n.value, net = {}; v.begin();
      faces.forEach((f, i) => { const done = clamp(s - i, 0, 1), col = ['blue', 'orange', 'green'][f.a], c = mul(0.25, f.pts.reduce(add)); if (done <= 0) return;
        v.poly(f.pts, { fill: col, fa: 0.16, w: 0 }); const loop = [...f.pts, f.pts[0]].map(p => lerp(p, c, 0.13)), L = done * 4;
        for (let e = 0; e < 4 && e < L; e++) { const x = Math.min(1, L - e); v.arrow(loop[e], mul(x, sub(loop[e + 1], loop[e])), { c: col, w: 2.8, top: false, lift: 0.1 }); if (x >= 1) { const k = key(f.pts[e], f.pts[(e + 1) % 4]), sg = f.pts[e].join() < f.pts[(e + 1) % 4].join() ? 1 : -1; net[k] = (net[k] || 0) + sg; } } });
      let open = 0; for (let a = 0; a < 3; a++) for (const x of [-1, 1]) for (const y of [-1, 1]) { const p = [0, 0, 0], q = [0, 0, 0]; p[a] = -1; q[a] = 1; p[(a + 1) % 3] = q[(a + 1) % 3] = x; p[(a + 2) % 3] = q[(a + 2) % 3] = y; const k = key(p, q), z = net[k]; if (z) open++; v.line([p, q], { c: z ? 'magenta' : 'muted', w: z ? 4.5 : k in net ? 1.4 : 1, a: z ? 1 : 0.6 }); }
      v.text([0, 0, 1.35], 'Z', { c: 'green', bold: true }); v.text([1.35, 0, 0], 'X', { c: 'blue', bold: true }); v.text([0, 1.35, 0], 'Y', { c: 'orange', bold: true }); v.end();
      const stage=Math.min(2,Math.floor(s/2));
      const terms=[H`(\nabla_X R)(Y,Z)`,H`(\nabla_Y R)(Z,X)`,H`(\nabla_Z R)(X,Y)`];
      const cyclic=LANG==='en' ? (s>=6 ? H` $\sum_{\mathrm{cyc}}(\nabla_XR)(Y,Z)=0$.` :
        ' Currently comparing the '+['blue','orange','green'][stage]+' faces for $'+terms[stage]+'$.') : '';
      o.set(String(open), s >= 6 ? 'green' : 'magenta'); d.say(s >= 6 ? 'All six faces are done. Each edge was walked <b>twice, in opposite directions</b>, so all turnings cancel: the sum is $0$.' : 'Carry an arrow around each face, always the same way seen from outside. A magenta edge has been walked only in one direction so far. Opposite faces (same colour) differ by $(\\nabla_XR)(Y,Z)$ and its cyclic partners.', cyclic);
    };
  }
});

WIDGETS.bianchi2 = h => cancelTerms(h, [
  [H`$\n_X R(Y,Z)$`, [['+', H`\n_X\n_Y\n_Z`], ['-', H`\n_X\n_Z\n_Y`], ['-', H`\n_X\n_{[Y,Z]}`]]], [H`$\n_Y R(Z,X)$`, [['+', H`\n_Y\n_Z\n_X`], ['-', H`\n_Y\n_X\n_Z`], ['-', H`\n_Y\n_{[Z,X]}`]]], [H`$\n_Z R(X,Y)$`, [['+', H`\n_Z\n_X\n_Y`], ['-', H`\n_Z\n_Y\n_X`], ['-', H`\n_Z\n_{[X,Y]}`]]],
  [H`$-R(Y,Z)\n_X$`, [['-', H`\n_Y\n_Z\n_X`], ['+', H`\n_Z\n_Y\n_X`], ['+', H`\n_{[Y,Z]}\n_X`]]], [H`$-R(Z,X)\n_Y$`, [['-', H`\n_Z\n_X\n_Y`], ['+', H`\n_X\n_Z\n_Y`], ['+', H`\n_{[Z,X]}\n_Y`]]], [H`$-R(X,Y)\n_Z$`, [['-', H`\n_X\n_Y\n_Z`], ['+', H`\n_Y\n_X\n_Z`], ['+', H`\n_{[X,Y]}\n_Z`]]],
  [H`$-R([X,Y],Z)$`, [['-', H`\n_{[X,Y]}\n_Z`], ['+', H`\n_Z\n_{[X,Y]}`], ['+', H`\n_{[[X,Y],Z]}`]]], [H`$+R(Y,[Z,X])$`, [['+', H`\n_Y\n_{[Z,X]}`], ['-', H`\n_{[Z,X]}\n_Y`], ['-', H`\n_{[Y,[Z,X]]}`]]], [H`$-R([Y,Z],X)$`, [['-', H`\n_{[Y,Z]}\n_X`], ['+', H`\n_X\n_{[Y,Z]}`], ['+', H`\n_{[[Y,Z],X]}`]]]
], H`Three terms are left: $\n_{[[X,Y],Z]}-\n_{[Y,[Z,X]]}+\n_{[[Y,Z],X]}=-\n_{[Z,[X,Y]]+[Y,[Z,X]]+[X,[Y,Z]]}=0$ by the Jacobi identity.`);

chapter({
  id: 'connection', part: 'Curvature', title: 'Affine connection', idea: 'A rule for comparing arrows at neighbouring points.',
  html: H`
<h1>Affine connection</h1>
${refs(['17.8', '18.2'], '§22.1 (project into the surface as you go), §23, §29.4')}
<p class="lead">Is this arrow here "the same" as that arrow there? On a curved space nobody tells us. A connection is our choice of an answer, and with it we can differentiate vector fields.</p>
${fig('flatDiff')}${fig('covder')}
${defn('affine (linear) connection', H`<p>A map $\n:\vf\times\vf\to\vf$, $(X,Y)\mapsto\n_XY$ with</p><ol><li>$\n_{X+Y}Z=\n_XZ+\n_YZ$</li><li>$\n_X(Y+Z)=\n_XY+\n_XZ$</li><li>$\n_{fX}Y=f\,\n_XY$</li><li>$\n_X(fY)=X[f]\,Y+f\,\n_XY$</li></ol><p>$\n_XY$ is the <b>covariant derivative</b> of $Y$ along $X$.</p>`)}
<p>Rule 3 says that only the arrow $X_p$ matters, not the field $X$ around $p$. Rule 4 is the product rule: $Y$ is really being differentiated.</p>
<div class="scroll"><table><tr><th></th><th>$\Lie_XY=[X,Y]$</th><th>$\n_XY$</th></tr>
<tr><td>Arrow is carried by</td><td>the flow of $X$</td><td>parallel transport</td></tr><tr><td>Extra structure needed</td><td>none</td><td>a chosen connection</td></tr>
<tr><td>Replace $X$ by $fX$</td><td>$f[X,Y]-Y[f]\,X$</td><td>$f\,\n_XY$</td></tr><tr><td>Replace $Y$ by $fY$</td><td>$X[f]\,Y+f[X,Y]$</td><td>$X[f]\,Y+f\,\n_XY$</td></tr><tr><td>Is it a connection?</td><td><b>No</b>, rule 3 fails</td><td>Yes</td></tr></table></div>
${note(H`<p>The word <b>connection</b> is meant literally: it connects the tangent spaces at neighbouring points. In Euclidean space this connection is free, because we can slide an arrow as it is. In a curved space we must <b>choose</b> the rule. The same manifold can have many connections.</p><p>The most natural choice on a surface: differentiate the arrow in $\R^3$, then take the part that is tangent to the surface. Somebody who lives on the surface can see only this part.</p>`)}
${ex(H`the standard connection of $\E^n$`, H`<p>For $X=\sum f^i\dd{x_i}$ and $Y=\sum g^j\dd{x_j}$ define</p>$$\n_XY=\sum_iX[g^i]\,\dd{x_i}=\sum_{i,j}f^j\,\pd{g^i}{x_j}\,\dd{x_i}.$$<p>It satisfies all four rules. Example for rule 4: $X[f\,g^i]=X[f]\,g^i+f\,X[g^i]$.</p>`)}
<h2>Parallel transport</h2>
<p>An arrow $Y$ is carried <b>parallel</b> along a curve with velocity $X$ if $\n_XY=0$. Then nothing changes that can be seen from inside.</p>
${fig('carry')}
<p>The orange arrows approximate parallel transport by successive projections. Compare the measured final angle with the spherical cap area in radians, modulo $2\pi$. At the equator a full $360^\circ$ and zero describe the same final orientation.</p>
<h2>Tensors have a covariant derivative too</h2>
$$(\n_XK_1)(X_1,\dots,X_r)=X\big(K_1(X_1,\dots,X_r)\big)-\sum_iK_1(X_1,\dots,\n_XX_i,\dots,X_r)$$
$$(\n_XK_2)(X_1,\dots,X_r)=\n_X\big(K_2(X_1,\dots,X_r)\big)-\sum_iK_2(X_1,\dots,\n_XX_i,\dots,X_r)$$
<p>$K_1$ gives a number, $K_2$ gives a vector. The pattern is the product rule again: the change of the result, minus the change that comes from the inputs. If $\n K=0$, the tensor field is called <b>parallel</b>.</p>
${quiz([
  [H`Which rule does the Lie bracket break as a candidate for $\n_XY$?`.replace('\\n_', '\\nabla_'), [H`$\nabla_{X+Y}Z=\nabla_XZ+\nabla_YZ$`, H`$\nabla_{fX}Y=f\nabla_XY$`, H`$\nabla_X(fY)=X[f]Y+f\nabla_XY$`], 1, H`$[fX,Y]=f[X,Y]-Y[f]X$.`],
  [H`In $\mathbb E^2$, $X=\frac{\partial}{\partial x}$ and $Y=x^2\frac{\partial}{\partial y}$. Then $\nabla_XY=$`, [H`$2x\frac{\partial}{\partial y}$`, H`$x^2\frac{\partial}{\partial x}$`, '$0$'], 0, H`Differentiate the components $(0,x^2)$ along $x$.`]
])}`
});

chapter({
  id: 'curvature', part: 'Curvature', title: 'Torsion and curvature', idea: 'Does the parallelogram close? Does the arrow come back unchanged?',
  html: H`
<h1>Torsion and curvature</h1>
${refs(['18.3'], '§24.1–24.2 (holonomy), §29.5 (the Riemann tensor)')}
<p class="lead">A connection can differ from flat space in two ways. <b>Torsion:</b> small parallelograms do not close. <b>Curvature:</b> an arrow carried around a loop comes back turned.</p>
${defn('torsion and curvature tensors', H`$$T(X,Y)=\n_XY-\n_YX-[X,Y]$$$$R(X,Y)Z=\n_X\n_YZ-\n_Y\n_XZ-\n_{[X,Y]}Z$$<p>$T$ has type $(2,1)$, $R$ has type $(3,1)$. If $T=0$, the connection is <b>torsion-free</b>. If $R=0$, it is <b>flat</b>.</p>`)}
${fig('triangle')}
<p>Where is $R$ in this picture? For a very small loop with sides $\varepsilon X$ and $\varepsilon Y$, the arrow $Z$ comes back as $Z-\varepsilon^2R(X,Y)Z+\dots$ On the unit sphere $R(X,Y)Z=\langle Y,Z\rangle X-\langle X,Z\rangle Y$, an infinitesimal rotation in the oriented tangent plane. For a geodesic triangle on this sphere the net rotation angle equals the enclosed area modulo $2\pi$.</p>
${note(H`<p><b>How to read the formula for $R(X,Y)Z$:</b> $\n_X\n_YZ$ and $\n_Y\n_XZ$ differentiate in two different orders. In general the two paths do not end at the same point; the gap $[X,Y]$ is left between them. The term $\n_{[X,Y]}Z$ closes this gap. What remains is only the curvature of the space (of the connection).</p><p><b>Try it on the Earth:</b> stretch out your arm at the North Pole. Walk down to the equator, go 90° east, and walk back to the pole. You never turned your arm, but it has turned by 90°.</p>`)}
<h2>Two different defects</h2>
${fig('twoConn')}
<p class="refs">The compass rule is an extra example, not from the lecture notes. It is defined on the sphere without the two poles.</p>
<div class="scroll"><table><tr><th>Connection on the sphere</th><th>Loop test</th><th>Parallelogram test</th></tr><tr><td>Project into the tangent plane</td><td>turns: $R\ne0$</td><td>no quadratic gap, $T=0$</td></tr><tr><td>Keep the compass direction</td><td>returns unchanged: $R=0$</td><td>gap: $T\ne0$</td></tr></table></div>
<h2>Euclidean space has neither</h2>
${fig('torsionFlat')}
${ex(H`$\E^n$ is torsion-free and flat (exam question)`, H`<p>Let $X=\sum\lambda_i\dd{x_i}$, $Y=\sum\mu_j\dd{x_j}$, $Z=\sum\gamma_k\dd{x_k}$ and $\n$ the standard connection.</p>
<p><b>Torsion.</b></p>$$\n_XY-\n_YX=\sum_{i,j}\Big(\lambda_i\pd{\mu_j}{x_i}\dd{x_j}-\mu_j\pd{\lambda_i}{x_j}\dd{x_i}\Big)=[X,Y]\ \Rightarrow\ T=0 .$$
<p><b>Curvature.</b></p>$$\begin{aligned}
\n_X\n_YZ-\n_Y\n_XZ
&=\sum_k\big(X[Y[\gamma_k]]-Y[X[\gamma_k]]\big)\dd{x_k}\\
&=\sum_k[X,Y][\gamma_k]\,\dd{x_k}\\
&=\n_{[X,Y]}Z.
\end{aligned}$$<p>The bracket accounts for the entire difference. Subtracting it leaves $R=0$.</p>`)}
<h2>Why they are tensors</h2>
<p>$T$ and $R$ depend only on the values $X_p,Y_p,Z_p$ at the point. The bracket terms are there exactly for this reason. Also $T(X,Y)=-T(Y,X)$ and $R(X,Y)Z=-R(Y,X)Z$.</p>
${proof(H`$$T(fX,Y)=f\n_XY-\big(Y[f]X+f\n_YX\big)-\big(f[X,Y]-Y[f]X\big)=f\,T(X,Y).$$<p>The two terms $Y[f]X$ cancel. Without $[X,Y]$ the result would not be a tensor. The computation for $R$ works in the same way.</p>`, 'Proof for the torsion')}
${quiz([
  ['A triangle on the unit sphere has the angles $90^\\circ,90^\\circ,60^\\circ$. By what angle does a carried arrow turn?', ['$0^\\circ$', '$60^\\circ$', '$240^\\circ$'], 1, 'The angle excess is $240^\\circ-180^\\circ=60^\\circ$.'],
  [H`$\nabla$ is torsion-free and $[X,Y]=0$. Then`, [H`$\nabla_XY=0$`, H`$\nabla_XY=\nabla_YX$`], 1, H`$0=T=\nabla_XY-\nabla_YX-[X,Y]$.`]
])}`
});

chapter({
  id: 'bianchi', part: 'Curvature', title: 'Bianchi identities', idea: 'Rules that every curvature must obey, proved by cancelling.',
  html: H`
<h1>Bianchi identities</h1>
${refs(['18.4'], '§29.5.7 (symmetries of the Riemann tensor)')}
<p class="lead">Curvature cannot be anything it likes. Two identities hold for every torsion-free connection. Both proofs are long, but the idea is short: everything cancels, and the rest is the Jacobi identity.</p>
${thm('first Bianchi identity, torsion-free', H`$$R(X,Y)Z+R(Y,Z)X+R(Z,X)Y=0$$`)}
${fig('bianchi1')}
<h3>The proof in four moves</h3>
<ol>
<li><b>Write out</b> all nine terms.$$\begin{aligned}&\n_X\n_YZ-\n_Y\n_XZ-\n_{[X,Y]}Z\\+\,&\n_Y\n_ZX-\n_Z\n_YX-\n_{[Y,Z]}X\\+\,&\n_Z\n_XY-\n_X\n_ZY-\n_{[Z,X]}Y\end{aligned}$$</li>
<li><b>Group</b> by the outer derivative: $\n_X(\n_YZ-\n_ZY)+\n_Y(\n_ZX-\n_XZ)+\n_Z(\n_XY-\n_YX)-\dots$</li>
<li><b>Use $T=0$:</b> $\n_YZ-\n_ZY=[Y,Z]$ and so on. We get three pairs such as $\n_X[Y,Z]-\n_{[Y,Z]}X$. By $T=0$ again, this is $[X,[Y,Z]]$.</li>
<li><b>Jacobi:</b> $[X,[Y,Z]]+[Y,[Z,X]]+[Z,[X,Y]]=0$. ∎</li></ol>
${note(H`<p>For the exam, do not memorize the proof. Remember this sentence: <b>"Expand, group by the outer derivative, use torsion-free twice, finish with Jacobi."</b> Torsion-free is used in two different places: first to change the inner differences into $[Y,Z]$, then for $\n_X[Y,Z]-\n_{[Y,Z]}X=[X,[Y,Z]]$.</p>`)}
${thm('second Bianchi identity, torsion-free', H`$$(\n_XR)(Y,Z)+(\n_YR)(Z,X)+(\n_ZR)(X,Y)=0$$`)}
${fig('cube')}
<p>This is the idea of the second identity: <b>the boundary of a boundary is empty</b>. The figure shows the idea. It represents cancellation of oriented edges at the infinitesimal level. Finite rotations generally do not commute. The proof is the calculation below.</p>
<h3>The calculation</h3>
<p>Let everything act on a field $V$. Use $(\n_XR)(Y,Z)V=\n_X(R(Y,Z)V)-R(\n_XY,Z)V-R(Y,\n_XZ)V-R(Y,Z)\n_XV$ for all three terms. Pairs such as $-R(\n_XY,Z)V-R(Z,\n_YX)V=-R([X,Y],Z)V$ come together by $T=0$. Then insert the definition of $R$ in all nine rows:</p>
<div data-run="bianchi2"></div>
<h2>With torsion</h2>
<p>Let $\mathfrak S$ mean the cyclic sum over $X,Y,Z$. For any affine connection</p>
$$\mathfrak S\{R(X,Y)Z\}=\mathfrak S\{T(T(X,Y),Z)+(\n_XT)(Y,Z)\},\qquad\mathfrak S\{(\n_XR)(Y,Z)+R(T(X,Y),Z)\}=0 .$$
<p>For $T=0$ they become the two identities above.</p>
${quiz([
  ['How many times is $T=0$ used in the proof of the first identity?', ['Never', 'Once', 'Twice (in two different steps)'], 2, 'First inside the brackets, then for the three remaining pairs.'],
  ['Which identity finishes both proofs?', ['Leibniz rule', 'Jacobi identity', 'Triangle inequality'], 1, 'In both cases the last terms are the Jacobi sum.']
])}`
});
