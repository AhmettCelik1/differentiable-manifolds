/* Chapters 4, 5, 6: smooth structure, derivative map, immersion / submersion */

demo('cylinder', {
  title: 'Two charts on the cylinder and the change between them', say: true, ratio: 0.72, max: 620,
  try: ["Move the point slowly past $u_1=0$. The second coordinate jumps, but the jump is at a place that is <b>not in the overlap</b>.", 'Find the two lines on the cylinder that one of the charts misses.'],
  setup(d) {
    const v = d.view3({ size: 1.75, rect: [0, 0, 1, 0.56], yaw: 0.5, pitch: 0.4 });
    const A = d.view2({ box: [-3.6, 3.6, -1.5, 1.5], rect: [0, 0.56, 0.5, 0.44] }), B = d.view2({ box: [-0.5, 6.7, -1.5, 1.5], rect: [0.5, 0.56, 0.5, 0.44] });
    const u = d.slider({ label: 'Angle of the point', min: -PI, max: PI, step: PI/180, value: -PI/3 }), h = d.slider({ label: 'Height $v$', min: -1, max: 1, value: 0.35 });
    const o1 = d.read("$\\psi_1^{-1}(p)=(u_1,v)$"), o2 = d.read('$\\psi_2^{-1}(p)=(u_2,v)$'), o3 = d.read('$\\phi_{12}=\\psi_2^{-1}\\circ\\psi_1$');
    d.handle(A, () => [u.value, h.value], q => { const p = A.from(q); u.value = clamp(p[0], -PI, PI); h.value = clamp(p[1], -1, 1); });
    d.handle(B,()=>[u.value<0?u.value+TAU:u.value,h.value],q=>{
      const [x,z]=B.from(q);u.value=x>PI?x-TAU:x;h.value=z;
    });
    d.button('$u=0$',()=>u.value=0);d.button('$u=\\pi$',()=>u.value=PI);
    const f = (a, z) => [Math.cos(a), Math.sin(a), z];
    return () => {
      const a = Math.abs(u.value)<1e-10?0:u.value, z = h.value, in1 = Math.abs(a) < PI - 1e-10, in2 = Math.abs(a) > 1e-10, a2 = a < 0 ? a + TAU : a;
      v.begin(); v.surface((b, s) => f(b, s), [-PI, PI, 48], [-1, 1, 8], { paint: b => b > 0 ? 'blue' : 'orange', a: 0.62, wa: 0.15, shade: 0.15 });
      v.line([f(PI, -1), f(PI, 1)], { c: 'magenta', w: 4 }); v.line([f(0, -1), f(0, 1)], { c: 'violet', w: 4 });
      v.text(f(PI, 1.25), 'missed by ψ₁', { c: 'magenta', align: 'center', size: 15 }); v.text(f(0, -1.22), 'missed by ψ₂', { c: 'violet', align: 'center', size: 15 }); v.dot(f(a, z), { r: 8, label: 'p' }); v.end();
      for (const [V, lo, hi, mid, x, ok, n, m, lab] of [[A, -PI, PI, 0, a, in1, '(u₁, v)', 'U₁', ['−π', 'π']], [B, 0, TAU, PI, a2, in2, '(u₂, v)', 'U₂', ['0', '2π']]]) {
        V.begin(); V.grid(.5, { axes: false }); const left = V === A ? 'orange' : 'blue', right = V === A ? 'blue' : 'orange', mc = V === A ? 'violet' : 'magenta', ec = V === A ? 'magenta' : 'violet';
        V.poly([[lo, -1], [mid, -1], [mid, 1], [lo, 1]], { fill: left, fa: 0.3, w: 0 }); V.poly([[mid, -1], [hi, -1], [hi, 1], [mid, 1]], { fill: right, fa: 0.3, w: 0 });
        for (const e of [lo, hi]) V.line([[e, -1.1], [e, 1.1]], { c: ec, w: 2.5, dash: [6, 5] }); V.line([[mid, -1], [mid, 1]], { c: mc, w: 3 });
        V.text([lo, -1.28], lab[0], { align: 'center' }); V.text([hi, -1.28], lab[1], { align: 'center' }); if (ok) V.dot([x, z], { r: 8, label: n }); V.text([mid, 1.28], m, { align: 'center', bold: true }); V.end();
      }
      o1.set(in1 ? vecText([a, z]) : 'not in this chart'); o2.set(in2 ? vecText([a2, z]) : 'not in this chart');
      o3.set(!in1 || !in2 ? 'p is not in the overlap' : a > 0 ? '(u, v) ↦ (u, v)' : '(u, v) ↦ (u + 2π, v)', !in1 || !in2 ? 'magenta' : a > 0 ? 'blue' : 'orange');
      d.say('The overlap $W_1\\cap W_2$ has <b>two separate halves</b>. On the <b class="c-x">blue half</b> the change of coordinates is the identity; on the <b class="c-y">orange half</b> it adds $2\\pi$. Both are smooth, so the cylinder is a differentiable manifold.');
    };
  }
});

demo('compat', {
  title: 'Is the transition map smooth?', say: true, ratio: 0.56,
  try: ['Choose the third pair and bring $t$ to $0$. The slope grows without limit.'],
  setup(d) {
    const T = { half: ['Circle: φ₃∘φ₁⁻¹(x) = √(1 − x²) on (0, 1)', t => Math.sqrt(1 - t * t), 0.04, 0.96, 'The slope is finite at every point of the open interval $(0,1)$. The ends are not in the overlap.', true], par: ['Paraboloid: s = (u + v)/2 along v = 0', t => t / 2, -1.4, 1.4, 'A linear map. All derivatives exist.', true], cube: ['Line with charts t and t³: φ(t) = ∛t', t => Math.cbrt(t), -1.4, 1.4, 'At $t=0$ the slope is infinite. Each chart alone is fine, but <b>together</b> they do not give a differentiable structure.', false] };
    const k = d.select({ label: 'Pair of charts', options: Object.entries(T).map(([a, b]) => [a, b[0]]), value: 'cube',change:key=>{
      const input=s.el.querySelector('input');
      input.min=T[key][2];input.max=T[key][3];s.value=.5;
    } });
    const s = d.slider({ label: '$t$', min: -1.4, max: 1.4, value: 0.5 }), out = d.read('Slope of the transition map');
    const v = d.view2({ box: [-1.8, 1.8, -1.3, 1.5] });
    return () => {
      const [, f, lo, hi, msg] = T[k.value], t = clamp(s.value, lo, hi);
      const m=k.value==='cube'?1/(3*Math.cbrt(t)**2):k.value==='half'?-t/f(t):.5;
      v.begin(); v.grid(0.5, { names: ['t', 'φ(t)'] }); v.line(curve(f, lo, hi, 400).map((y, i) => [lo + (hi - lo) * i / 400, y]), { c: 'blue', w: 4 });
      const L = 0.7 / Math.hypot(1, m); v.line(Number.isFinite(m)?[[t - L, f(t) - m * L], [t + L, f(t) + m * L]]:[[0,-.7],[0,.7]], { c: 'magenta', w: 3 }); v.dot([t, f(t)], { c: 'magenta', r: 7 }); v.end();
      out.set(Math.abs(m) > 60 ? 'infinite' : num(m), Math.abs(m) > 60 ? 'magenta' : ''); d.say(msg);
    };
  }
});

demo('slice', {
  title: 'A submanifold is a flat slice in good coordinates', say: true, ratio: 0.56,
  setup(d) {
    const s = d.slider({ label: 'Change to the good coordinates', min: 0, max: 1, value: 0 }); const b = d.play(false); const v = d.view2({ box: [-2.1, 2.1, -1.4, 1.9] });
    d.say("Around a point of $S^1\\subset\\E^2$ use $\\overline x_1=\\theta$ and $\\overline x_2=r-1$. In these coordinates the circle is just $\\overline x_2=0$, the way $\\E^2$ sits in $\\E^3$ as $z=0$.");
    return t => {
      if (d.playing) s.value = (1 - Math.cos(t * 0.8)) / 2; const k = 1 - s.value;
      const f = (a, r) => Math.abs(k) < 1e-3 ? [a * 1.1, r] : [(1 / k + r) * Math.sin(k * a) * lerp(1.1, 1, k), (1 / k + r) * Math.cos(k * a) - 1 / k + k * k];
      v.begin(); v.grid(.5, { axes: false }); if (k > 0.92) v.line(curve(a => f(a, 0), 1.2, 1.2 + (TAU - 2.4) * 1, 80), { c: 'muted', w: 2, dash: [6, 6], a: (k-.92)/.08 });
      for (const r of range(-0.4, 0.4, 8)) v.line(curve(a => f(a, r), -1.2, 1.2, 50), { c: 'orange', w: 1.3 }); for (const a of range(-1.2, 1.2, 12)) v.line([f(a, -0.4), f(a, 0.4)], { c: 'blue', w: 1.3 });
      v.line(curve(a => f(a, 0), -1.2, 1.2, 50), { c: 'magenta', w: 5 }); v.dot(f(0.3, 0), { label: 'p', r: 6 }); v.text(f(1.25, 0), k < 0.2 ? 'x̄₂ = 0' : 'S¹', { c: 'magenta', bold: true }); v.end();
    };
  }
});

chapter({
  id: 'smooth', part: 'Smoothness', title: 'Smooth structure', idea: 'When two maps of the same region agree well enough to do calculus.',
  html: H`
<h1>Smooth structure</h1>
${refs(['4', '6', '17.2', '17.3'])}
<p class="lead">We want to differentiate on $M$, but only $\R^n$ has derivatives. So we differentiate in a chart. If two people use two different charts they must agree on what is differentiable. This is the only job of the transition maps.</p>
${defn('differentiable structure', H`<p>Let $\{(\psi_\alpha,W_\alpha)\}$ be an atlas. Where two charts overlap, the <b>transition maps</b> are</p>$$\phi_{\alpha\beta}=\psi_\beta^{-1}\circ\psi_\alpha:\ \psi_\alpha^{-1}(W_\alpha\cap W_\beta)\to\psi_\beta^{-1}(W_\alpha\cap W_\beta).$$<p>If all transition maps (in both directions) are $C^\infty$, the atlas determines a <b>differentiable structure</b> by including all compatible charts and $M$ is a <b>differentiable manifold</b>.</p>`)}
<p>Read the composition from right to left: go up to the manifold with $\psi_\alpha$, come down with $\psi_\beta^{-1}$:</p>
$$q_\alpha\xrightarrow{\ \psi_\alpha\ }p\xrightarrow{\ \psi_\beta^{-1}\ }q_\beta .$$
${fig('cylinder')}
${warn(H`<p>Writing $\phi_{12}(u,v)=(u,v)$ everywhere is wrong. It holds only for $0<u<\pi$. For $-\pi<u<0$ the result is $(u+2\pi,v)$.</p><p>Also $u=\arctan(y/x)$ is correct only for $x>0$. For all $-\pi<u<\pi$ use $u=2\arctan\dfrac{y}{1+x}$.</p>`)}
${note(H`<p>The transition map $\psi_\beta^{-1}\circ\psi_\alpha$ is a function from $\R^n$ to $\R^n$. So we can differentiate it with ordinary calculus. We do not differentiate directly on the manifold; we check the "translation" between two charts.</p><p>Why do we want $C^\infty$? If $f\circ\psi_\beta$ is differentiable, then $f\circ\psi_\alpha=(f\circ\psi_\beta)\circ(\psi_\beta^{-1}\circ\psi_\alpha)$ is differentiable by the chain rule. So the sentence "$f$ is differentiable" does not depend on the chart.</p>`)}
<h2>When it fails</h2>
${fig('compat')}
<h2>A smooth inverse</h2>
<p>Reflect the graph of $F(x)=x^3+ax$ in the diagonal. The reflected curve is the graph of the inverse. What happens at the origin as $a$ decreases to zero?</p>
${fig('inverse')}
${defn('diffeomorphism',H`<p>A smooth bijection with a smooth inverse is a diffeomorphism. For $a\ge0$ our map is strictly increasing and onto, so it is a homeomorphism. The extra condition becomes visible in the chain rule.</p>$$\begin{aligned} F^{-1}(F(x))&=x,\\ (F^{-1})'(F(x))\,(3x^2+a)&=1.\end{aligned}$$<p>For $a>0$ the derivative never vanishes, so the inverse function theorem gives a smooth inverse everywhere. For $a=0$ the second line would be impossible at $x=0$.</p>`)}
<p class="refs">The pair $t$, $t^3$ is an extra example, not from the lecture notes.</p>
${ex(H`two charts on the paraboloid`, H`<p>$\psi_1(u,v)=(u,v,u^2+v^2)$ and $\psi_2(s,t)=(s+t,\ s-t,\ 2s^2+2t^2)$ on $M=\{z=x^2+y^2\}$.</p>
<ol><li><b>The image is in $M$:</b> $(s+t)^2+(s-t)^2=2s^2+2t^2$.</li><li><b>Inverses:</b> $\psi_1^{-1}(x,y,z)=(x,y)$ and $\psi_2^{-1}(x,y,z)=\big(\tfrac{x+y}2,\tfrac{x-y}2\big)$. Both are continuous, so both are homeomorphisms.</li><li><b>Cover:</b> $W_1=W_2=M$.</li><li><b>Transitions:</b> $\psi_2^{-1}\circ\psi_1(u,v)=\big(\tfrac{u+v}2,\tfrac{u-v}2\big)$ and $\psi_1^{-1}\circ\psi_2(s,t)=(s+t,s-t)$. Polynomials, so $C^\infty$.</li></ol>`)}
<h2>Submanifolds</h2>
${defn('submanifold', H`<p>$M^k\subset\overline M^n$ is a <b>submanifold</b> if around every $p\in M$ there are coordinates $\overline x_1,\dots,\overline x_n$ of $\overline M$ on an open set $\overline U$ with</p>$$\overline U\cap M=\{Q\in\overline U\mid\overline x_{k+1}(Q)=\dots=\overline x_n(Q)=0\}.$$`)}
${fig('slice')}
<p>Examples: $\E^2\subset\E^3$, $S^1\subset\E^2$, $S^2\subset\E^3$.</p>
${quiz([
  ['Where is the transition map defined?', ['On all of $M$', 'On the coordinates of the overlap $W_\\alpha\\cap W_\\beta$', 'On $W_\\alpha\\cup W_\\beta$'], 1, 'Both charts must know the point. The domain is $\\psi_\\alpha^{-1}(W_\\alpha\\cap W_\\beta)\\subset\\R^n$.'],
  ['$\\psi_2^{-1}\\circ\\psi_1$ is smooth. Is the check finished?', ['Yes', 'No, also check $\\psi_1^{-1}\\circ\\psi_2$'], 1, 'The map $t\\mapsto t^3$ is smooth, but its inverse $\\sqrt[3]{t}$ is not. Both directions are needed.']
])}`
});

/* ================= Chapter 5: maps and the derivative map ================= */

demo('doubling', {
  title: 'A map between manifolds, seen in charts: $G=\\varphi\\circ F\\circ\\psi^{-1}$', say: true, ratio: 0.52,
  setup(d) {
    const u = d.slider({ label: 'Coordinate $u$ of $p$', min: -1.5, max: 1.5, value: 0.6 }); d.play(); const o = d.read('$G(u)$');
    const v = d.view2({ box: [-3.2, 3.2, -2, 1.5] });
    d.say('$F:S^1\\to S^1$ doubles the angle. In angle coordinates $F$ is just $G(u)=2u$. $F$ is called smooth when all such $G$ are smooth.');
    return t => {
      if (d.playing) u.value = 1.45 * Math.sin(t * 0.7); const a = u.value, M = [-1.8, 0.35], N = [1.8, 0.35]; v.begin(); v.grid(.5, { axes: false });
      for (const [c, lim, n] of [[M, 1.5, 'M'], [N, 3, 'N']]) { v.circle(c, 0.85, { c: 'line', w: 3 }); v.line(curve(s => add(c, [0.85 * Math.cos(s), 0.85 * Math.sin(s)]), -lim, lim), { c: 'deep', w: 4 }); v.text(add(c, [0, 0]), n, { align: 'center', bold: true, size: 20 }); }
      for(const [centre,angle,col] of [[M,a,'blue'],[N,2*a,'orange']]){
        const point=t=>add(centre,[.85*Math.cos(t),.85*Math.sin(t)]);
        v.line([point(0),centre,point(angle)],{c:col,w:1.5,dash:[4,4]});
        v.line(curve(point,0,angle,48),{c:col,w:5});
      }
      const P = add(M, [0.85 * Math.cos(a), 0.85 * Math.sin(a)]), Q = add(N, [0.85 * Math.cos(2 * a), 0.85 * Math.sin(2 * a)]), y = -1.45, k = 0.38;
      v.line([[-1.8 - 1.5 * k, y], [-1.8 + 1.5 * k, y]], { c: 'deep', w: 4 }); v.line([[1.8 - 3 * k, y], [1.8 + 3 * k, y]], { c: 'deep', w: 4 });
      v.arrow([-0.7, 0.5], [1.4, 0], { c: 'ink', w: 2 }); v.text([0, 0.68], 'F', { align: 'center', bold: true }); v.arrow([-0.95, y], [1.35, 0], { c: 'magenta', w: 2 }); v.text([-0.25, y + 0.2], 'G(u) = 2u', { align: 'center', c: 'magenta', bold: true });
      v.arrow([-1.8, y + 0.15], [0, 0.6], { c: 'muted', w: 2 }); v.text([-2.05, y + 0.42], 'ψ^{−1}', { align: 'right' }); v.arrow([1.8, -0.72], [0, -0.5], { c: 'muted', w: 2 }); v.text([1.92, -0.95], 'φ', {});
      v.dot(P, { c: 'magenta', r: 7, label: 'p' }); v.dot(Q, { c: 'magenta', r: 7, label: 'F(p)' }); v.dot([-1.8 + a * k, y], { c: 'magenta', r: 6, label: 'u', ly: 16 }); v.dot([1.8 + 2 * a * k, y], { c: 'magenta', r: 6, label: '2u', ly: 16 }); v.end(); o.set(num(2 * a));
    };
  }
});

demo('jacobian', {
  title: 'The derivative map $F_*$ carries arrows', say: true, ratio: 0.52,
  try: ['Make $h$ small: the true image of the step (grey) and the linear image $F_*v$ (magenta) become the same.', 'Choose the fold and put $p$ on the line $x=0$. Horizontal arrows are crushed to zero.', 'Follow the small circle: $F_*$ turns it into an ellipse.'],
  setup(d) {
    const maps = { polar: ['Polar: (r, θ) ↦ (r cos θ, r sin θ)', (x, y) => [x * Math.cos(y), x * Math.sin(y)], [1.2, 0.5]], sq: ['Squaring: (x² − y², 2xy)/2', (x, y) => [(x * x - y * y) / 2, x * y], [1.1, 0.6]], shear: ['Shear: (x + y/2, y)', (x, y) => [x + y / 2, y], [0.6, 0.5]], fold: ['Fold: (x², y)', (x, y) => [x * x, y], [0.9, 0.4]] };
    const A = d.view2({ box: [-2.1, 2.1, -2.1, 2.1], rect: [0, 0, 0.5, 1] }), B = d.view2({ box: [-2.6, 2.6, -2.6, 2.6], rect: [0.5, 0, 0.5, 1] });
    let p = [1.1, 0.6], w = [0.7, 0.5];
    const k = d.select({ label: 'Map $F$', options: Object.entries(maps).map(([a, b]) => [a, b[0]]), value: 'sq', change: m => { p = maps[m][2].slice(); } });
    const h = d.slider({ label: 'Step length $h$', min: 0.05, max: 1, value: 1 });
    const o1 = d.read('Jacobian matrix $J(F,p)$'), o2 = d.read('Determinant and rank'), o3 = d.read('$F_*v=J\\,v$');
    d.button(localize('Fold at zero','Sıfırda katla'),()=>{k.value='fold';p=[0,.5];w=[1,0];});
    d.handle(A, () => add(p, w), q => { w = sub(A.from(q), p); }); d.handle(A, () => p, q => { p = A.from(q).map(x => Math.abs(x)<.04 ? 0 : clamp(x, -1.9, 1.9)); });
    return () => {
      const F = (a) => maps[k.value][1](...a), e = 1e-4, c1 = mul(1 / (2 * e), sub(F(add(p, [e, 0])), F(sub(p, [e, 0])))), c2 = mul(1 / (2 * e), sub(F(add(p, [0, e])), F(sub(p, [0, e]))));
      const J = x => add(mul(x[0], c1), mul(x[1], c2)), P = F(p), det = c1[0] * c2[1] - c1[1] * c2[0], H = h.value;
      const reach=Math.max(2.6,...[P,add(P,J(w)),add(P,mul(1/H,sub(F(add(p,mul(H,w))),P)))].flat().map(x=>Math.abs(x)+.4));
      B.box=[-reach,reach,-reach,reach];
      A.begin(); A.grid(.5, { axes: false });
      const g = range(-2, 2, 16);
      for (const s of g) { A.line([[s, -2], [s, 2]], { c: 'blue', w: 1, a: 0.5 }); A.line([[-2, s], [2, s]], { c: 'orange', w: 1, a: 0.5 }); }
      A.circle(p, 0.3, { c: 'green', w: 2.5 }); A.arrow(p, w, { c: 'magenta', w: 4, label: 'v' }); A.dot(add(p, w), { c: 'magenta', r: 5 }); A.dot(p, { r: 7, label: 'p', ly: 16 }); A.title('M'); A.end();
      B.begin(); B.grid(.5, { axes: false });
      for (const s of g) { B.line(curve(t => F([s, t]), -2, 2, 40), { c: 'blue', w: 1, a: 0.5 }); B.line(curve(t => F([t, s]), -2, 2, 40), { c: 'orange', w: 1, a: 0.5 }); }
      B.poly(curve(a => add(P, J([0.3 * Math.cos(a), 0.3 * Math.sin(a)])), 0, TAU, 60), { c: 'green', w: 2.5 });
      B.line(curve(s => F(add(p, mul(s, w))), 0, H, 30), { c: 'muted', w: 2.5 }); B.arrow(P, mul(1 / H, sub(F(add(p, mul(H, w))), P)), { c: 'muted', w: 2.5, a: 0.8 });
      B.arrow(P, J(w), { c: 'magenta', w: 4, label: 'F_{∗}v' }); B.dot(P, { r: 7, label: 'F(p)', ly: 16 }); B.title('N'); B.end();
      const rank = Math.abs(det) > 1e-10 ? 2 : len(c1) + len(c2) > 1e-10 ? 1 : 0;
      o1.set(`[ ${num(c1[0])}  ${num(c2[0])} ;  ${num(c1[1])}  ${num(c2[1])} ]`); o2.set(`det = ${num(det)}, rank = ${rank}`, rank < 2 ? 'magenta' : ''); o3.set(vecText(J(w)));
      d.say(rank===0?localize('The derivative is zero. Every tangent vector maps to the origin.','Türev sıfırdır. Bütün teğet vektörler sıfıra gider.'):rank < 2 ? 'The Jacobian has lost rank here: some non-zero arrow goes to zero, and the green circle is squashed to a segment.' : 'The grey arrow is $\\frac1h\\big(F(p+hv)-F(p)\\big)$. For $h\\to0$ it becomes $F_*v$.');
    };
  }
});

chapter({
  id: 'maps', part: 'Smoothness', title: 'Maps and the derivative map', idea: 'A map moves points. Its derivative moves arrows, and it is always linear.',
  html: H`
<h1>Maps and the derivative map</h1>
${refs(['4', '7', '17.4'], '§15.4 (what a linear map does to a circle)')}
<p class="lead">A smooth map $F:M\to N$ can bend and stretch. But look at a very small region: there it acts like a matrix. That matrix is the derivative map $F_*$, and it carries tangent vectors of $M$ to tangent vectors of $N$.</p>
${fig('doubling')}
${defn('smooth map', H`<p>$F:M\to N$ is <b>smooth</b> if each local expression in coordinate charts, $G=\varphi\circ F\circ\psi^{-1}$, is smooth. Here $\psi$ and $\varphi$ go from the manifolds to coordinates, the inverse direction to the parametrizations of Chapter 3. The functions $f_i=y_i\circ F$ are its <b>coordinate functions</b>. If $F$ is one-to-one and onto, and $F$ and $F^{-1}$ are both smooth, $F$ is a <b>diffeomorphism</b>.</p>`)}
<p>Do not mix the two compositions: $\psi_\beta^{-1}\circ\psi_\alpha$ changes coordinates on <b>one</b> manifold; $\varphi\circ F\circ\psi^{-1}$ describes a map between <b>two</b> manifolds.</p>
${fig('jacobian')}
${defn('derivative map', H`$$F_*|_p:T_pM\to T_{F(p)}N,\qquad F_*(v_p)[g]=v_p[g\circ F]\quad\text{for all }g\in C^\infty(N,\R).$$`)}
${note(H`<p>What does $F_*(v_p)[g]=v_p[g\circ F]$ say? I want to differentiate the function $g$ on $N$ in the direction $F_*v$. But I do not know $F_*v$ yet. So I bring $g$ back to $M$ with $F$ (this is $g\circ F$) and differentiate it there with the vector $v_p$ that I know. The definition makes the two numbers equal.</p><p>In practice: if $v=\alpha'(0)$ for a curve $\alpha$, then $F_*v=(F\circ\alpha)'(0)$. In words: "carry the curve, then take its velocity".</p>`)}
${thm('the derivative map is linear', H`$$F_*(a\,v_p+b\,w_p)=a\,F_*(v_p)+b\,F_*(w_p).$$`)}
${proof(H`<p>For every $g\in C^\infty(N,\R)$:</p>$$\begin{aligned}F_*(av_p+bw_p)[g]&=(av_p+bw_p)[g\circ F]=a\,v_p[g\circ F]+b\,w_p[g\circ F]\\&=\big(aF_*(v_p)+bF_*(w_p)\big)[g].\end{aligned}$$<p>It is true for all $g$, so the two vectors are equal.</p>`)}
<h2>Its matrix is the Jacobian</h2>
<p>Write $F_*\big(\dd{x_i}|_p\big)=\sum_j a_{ij}\,\dd{y_j}|_{F(p)}$ and apply both sides to the coordinate function $y_j$. The left side gives $\dd{x_i}[y_j\circ F]=\pd{f_j}{x_i}$, the right side gives $a_{ij}$. So</p>
$$F_*\Big(\dd{x_i}\Big|_p\Big)=\sum_{j=1}^n\pd{f_j}{x_i}(p)\,\dd{y_j}\Big|_{F(p)},\qquad J(F,p)=\Big[\pd{f_j}{x_i}\Big]_{n\times m}.$$
<p>Column $i$ of $J$ is the image of the $i$-th coordinate arrow. There are $n$ rows (target) and $m$ columns (source).</p>
<h2>Pushforward and pullback</h2>
<p>A vector describes motion. A covector is a linear measurement of motion. For the shear $F(x,y)=(x+sy,y)$, send the motion forward and measure it in $N$. Can you get the same reading without leaving $M$?</p>
${fig('pairing')}
${defn('pullback of a 1-form', H`<p>At $p$ the pullback takes the measurement at $F(p)$ and applies it to the pushed vector.</p>
$$\begin{aligned}
(F^*\omega)_p(v)&=\omega_{F(p)}(F_{*p}v)\\
&=\omega^\top Jv=(J^\top\omega)^\top v .
\end{aligned}$$
<p>Here covector coefficients are columns. Write $\omega=(a,b)^\top$. Then $F^*\omega=(a,sa+b)^\top$. A transpose appears because the measurement acts after the matrix. The formula works even when $J$ is singular.</p>`)}
<p>In particular, $F^*(dg)=d(g\circ F)$. Return to this picture when you study <a href="#fields">1-forms</a>.</p>
${quiz([
  ['$F:M^2\\to N^3$. What is the size of $J(F,p)$?', ['$2\\times3$', '$3\\times2$', '$3\\times3$'], 1, 'Target dimension first: $n\\times m=3\\times2$.'],
  ['$F(x,y)=(x^2,y)$ at $p=(0,1)$. What is $F_*(1,0)$?', ['$(0,0)$', '$(1,0)$', '$(0,1)$'], 0, 'The first column of $J$ is $(2x,0)=(0,0)$ at $x=0$.']
])}`
});

/* ================= Chapter 6: immersion, embedding, submersion ================= */

demo('immersion', {
  title: 'Immersion, one-to-one, embedding: three different questions', say: true, ratio: 0.56,
  try: ['Cusp: move $t$ through $0$. The velocity dies.', 'Open eight: compare the points $t$ near $0$ and $t$ near the ends.'],
  setup(d) {
    const K = {
      par: ['Parabola (t, t²)', t => [t, t * t, 0], -1.4, 1.4, ['yes', 'yes', 'yes'], "$F'(t)=(1,2t)\\ne0$ always. One-to-one, and the image has the usual line topology: an <b>embedding</b>."],
      cusp: ['Cusp (t², t³)', t => [t * t, t ** 3, 0], -1.15, 1.15, ['no, at t = 0', 'yes', 'no'], "$F'(0)=(0,0)$. The map stops at the tip, so it is <b>not an immersion</b> at $0$, although it is one-to-one."],
      node: ['Closed eight (sin t, sin 2t), all t', t => [Math.sin(t), Math.sin(2 * t), 0], -PI, PI, ['yes', 'no', 'no'], "The velocity never vanishes, so this <b>is an immersion</b>. It is not one-to-one: the curve crosses itself. An immersion does not have to be one-to-one."],
      open: ['Open eight, only −π < t < π', t => [Math.sin(t), Math.sin(2*t), 0], -PI, PI, ['yes', 'yes', 'no'], "One-to-one and an immersion, but <b>not an embedding</b>. Points with $t$ near $\\pm\\pi$ come arbitrarily close to $F(0)$, so $F^{-1}$ is not continuous there."],
      helix: ['Helix (cos 2πt, sin 2πt, t)', t => [Math.cos(TAU * t), Math.sin(TAU * t), t], -1.3, 1.3, ['yes', 'yes', 'yes'], "The last component of $F'(t)$ is always $1$, so rank $J=1$. Dimension $1$ in $\\R^3$: codimension $3-1=2$."]
    };
    const k = d.select({ label: 'Map $F$', options: Object.entries(K).map(([a, b]) => [a, b[0]]), value: 'node' });
    const s = d.slider({ label: 'Position of $t$ in its interval', min: 0.002, max: 0.998, step: 0.002, value: 0.35, fmt: x => num(x) }); d.play();
    const o = ['Immersion?', 'One-to-one?', 'Embedding?'].map(n => d.read(n)), o4 = d.read("$F'(t)$");
    const V2 = d.view2({ box: [-1.8, 2.2, -1.6, 2] }), V3 = d.view3({ size: 1.8, yaw: 0.4, pitch: 0.3 });
    d.button('$t=0$',()=>{if(d.playing)d.playButton.click();s.value=.5;});
    let phase=s.value;
    s.el.addEventListener('input',()=>phase=s.value);
    const keep = V3.inside.bind(V3); V3.inside = q => k.value === 'helix' && keep(q);
    return (t, dt) => {
      const [, f, a, b, ans, msg] = K[k.value]; if (d.playing){phase=.002+(phase-.002+dt*.09)%.996;s.value=phase;}else phase=s.value;
      const u = lerp(a, b, s.value), e = 1e-4, P = f(u), w = mul(1 / (2 * e), sub(f(u + e), f(u - e))), helix = k.value === 'helix';
      const scale=helix ? .13:.3;
      V2.box=k.value==='par'||k.value==='cusp'?[-2.2,2.2,-2.8,3.1]:[-1.9,1.9,-1.9,1.9];
      if (helix) { V3.begin(); V3.surface((p, z) => [Math.cos(p), Math.sin(p), z], [0, TAU, 32], [-1.3, 1.3, 8], { a: 0.45, wa: 0.1 }); V3.line(curve(f, a, b, 260), { c: 'blue', w: 4 }); V3.axes(1.6); V3.arrow(P, mul(scale, w), { c: 'magenta', w: 4, label: "F′(t)" }); V3.dot(P, { r: 7 }); V3.end(); }
      else { V2.begin(); V2.grid(0.5); V2.line(curve(f, a, b, 300), { c: 'blue', w: 4 }); if (k.value === 'open') { V2.dot([0, 0], { c: 'orange', r: 6, label: 'F(0), and the limit for t → ±π' }); } V2.arrow(P, mul(scale, w), { c: 'magenta', w: 4, label: k.value==='cusp' && Math.abs(u)<1e-10 ? 'stops' : "F′(t)" }); V2.dot(P, { r: 7 }); V2.end(); }
      o.forEach((r, i) => r.set(ans[i], ans[i] === 'yes' ? 'green' : 'magenta')); o4.set(`t = ${num(u)}:  ` + vecText(helix ? w : w.slice(0, 2))); d.say(msg);
    };
  }
});

demo('sphereRank', {
  title: 'Why the sphere parametrization is an immersion', say: true, ratio: 0.52,
  try: ['Set $\\theta=\\pi/2$. The first determinant is $0$, but the rank is still $2$.', 'Push $\\theta$ to $0$: now the orange arrow dies and the rank falls to $1$.'],
  setup(d) {
    const v = d.view3({ size: 1.62, rect: [0, 0, 0.58, 1], yaw: 0.7, pitch: 0.35 }), B = d.view2({ box: [-0.2, 4.2, -1.25, 1.35], rect: [0.58, 0, 0.42, 1] });
    const a = d.slider({ label: '$\\theta$', min: 0, max: PI, step:PI/180, value: PI / 2 }), b = d.slider({ label: '$\\phi$', min: 0, max: TAU, value: 0.9 }); const o = d.read('$D_{12}^2+D_{13}^2+D_{23}^2=\\sin^2\\theta$'), r = d.read('Rank of $J(F)$');
    d.button(localize('North pole','Kuzey kutbu'),()=>a.value=0);
    d.button(localize('Equator','Ekvator'),()=>a.value=PI/2);
    return () => {
      const s = Math.sin(a.value), c = Math.cos(a.value), S = Math.sin(b.value), K = Math.cos(b.value), P = sph(a.value, b.value), e1 = [c * K, c * S, -s], e2 = [-s * S, s * K, 0], D = [s * c, -s * s * S, s * s * K, s * s], ok = Math.abs(s) > 1e-10;
      v.begin(); sphereSurface(v); v.axes(1.22); v.arrow(P, mul(0.6, e1), { c: 'blue', w: 4, label: 'F_θ' }); v.arrow(P, mul(0.6, e2), { c: 'orange', w: 4, label: 'F_φ' }); v.dot(P, { r: 6 }); v.end();
      B.begin(); B.grid(.5, { axes: false }); B.line([[0, 0], [4, 0]], { c: 'muted', w: 1.5 }); ['D₁₂', 'D₁₃', 'D₂₃', 'sum of squares'].forEach((n, i) => { const h = D[i]; B.poly([[i + .2, 0], [i + .8, 0], [i + .8, h], [i + .2, h]], { fill: i === 3 ? 'magenta' : 'deep', fa: 0.75, w: 0 }); B.text([i + .5, h >= 0 ? -0.13 : 0.13], i === 3 ? 'Σ D²' : n, { align: 'center', size: 15 }); B.text([i + .5, h + (h >= 0 ? .12 : -.12)], num(h), { align: 'center', size: 14, c: 'muted' }); }); B.end();
      o.set(num(s * s, ok && s*s<.01 ? 5 : 2)); r.set(ok ? '2, immersion' : '1, not an immersion here', ok ? 'green' : 'magenta');
      d.say(Math.abs(c) < 1e-10 ? 'On the equator $D_{12}=\\sin\\theta\\cos\\theta=0$. One zero minor proves nothing; another minor is not zero, so the rank is $2$.' : ok ? 'The two arrows are never parallel for $0<\\theta<\\pi$: two independent directions stay independent.' : 'At the pole all $\\phi$ give the same point. That is why the domain is $0<\\theta<\\pi$.');
    };
  }
});

demo('fibre', {
  title: 'A submersion and its fibres', say: true, ratio: 0.58,
  try: ['Drag the point $q$ in the base and watch the fibre move.', 'Turn the orange arrow until it is vertical: $F_*$ sends it to zero.'],
  setup(d) {
    const k = d.select({ label: 'Map $F$', options: [['proj', 'F(x, y, z) = (x, y)'], ['norm', 'F(p) = |p| on R³ without 0']] });
    const x = d.slider({ label: '$q_1$', min: -1.2, max: 1.2, value: 0.5 }), tilt = d.slider({ label: 'Turn the vector', min: 0, max: PI / 2, step:PI/180, value: 0.5 });
    const radius=d.slider({label:localize('Radius $q$','Yarıçap $q$'),min:.25,max:1.4,value:1});
    d.button(localize('Along the fibre','Lif boyunca'),()=>tilt.value=PI/2);
    const o1 = d.read('Dimension of the fibre $m-n$'), o2 = d.read('Length of $F_*v$');
    const v = d.view3({ size: 2, center: [0, 0, -0.1], yaw: 0.6, pitch: 0.3 }); let y = 0.4;
    d.handle(v, () => k.value === 'proj' ? [x.value, y, -1.5] : null, q => { const p = v.pickPlane(q, -1.5); x.value = clamp(p[0], -1.2, 1.2); y = clamp(p[1], -1.2, 1.2); });
    return () => {
      const a = tilt.value;radius.el.hidden=k.value==='proj';x.el.hidden=!radius.el.hidden;v.begin();
      if (k.value === 'proj') {
        const X = x.value, p = [X, y, 0.4], w = [0.8 * Math.cos(a), 0, 0.8 * Math.sin(a)];
        for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) v.poly([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(q => [q[0] * 0.45, q[1] * 0.45, -1.5]), { fill: 'land', c: 'muted', w: 0.8 });
        for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) v.line([[i * .5, j * .5, -0.9], [i * .5, j * .5, 1.5]], { c: 'deep', w: 1.2, a: 0.35 });
        v.line([[X, y, -0.9], [X, y, 1.5]], { c: 'magenta', w: 5 }); v.line([[X, y, -0.9], [X, y, -1.5]], { c: 'magenta', w: 1.5, dash: [4, 4], top: true }); v.arrow(p, w, { c: 'orange', w: 4, label: 'v' }); v.arrow([X, y, -1.5], [w[0], 0, 0], { c: 'orange', w: 4, label: 'F_{∗}v' }); v.dot(p, { r: 6, label: 'p' }); v.dot([X, y, -1.5], { c: 'magenta', r: 7, label: 'q' });
        o1.set('3 − 2 = 1: a line'); o2.set(num(.8*Math.cos(a)), Math.abs(Math.cos(a))<1e-9 ? 'magenta' : '');
        d.say(Math.abs(Math.cos(a))<1e-9 ? 'The vector points along the fibre. It is <b>vertical</b>: $F_*v=0$, so $v\\in\\ker F_*$.' : '$F^{-1}(a,b)=\\{(a,b,z)\\}$ is a line. $\\R^3$ is sliced into parallel fibres, one over every point of the base.');
      } else {
        const R = radius.value, p = sph(1.0, 0.5, R), n = unit(p), e = unit(cross([0, 0, 1], n)), w = add(mul(0.8 * Math.cos(a), n), mul(0.8 * Math.sin(a), e));
        sphereSurface(v, { c: 'magenta', a: 0.35, wa: 0.2 }, R); sphereSurface(v, { c: 'sea', a: 0.25, wa: 0.1 }, R * 0.55);
        v.arrow(p, w, { c: 'orange', w: 4, label: 'v' }); v.arrow([-1.6, 0, -1.6], [0, 3, 0], { w: 2, c: 'ink', label: 'N = (0, ∞)' }); v.dot([-1.6, R-1.5, -1.6], { c: 'magenta', r: 7, label: 'q' }); v.dot(p, { r: 6, label: 'p' });
        o1.set('3 − 1 = 2: a sphere'); o2.set(num(.8*Math.cos(a)), Math.abs(Math.cos(a))<1e-9 ? 'magenta' : ''); d.say('The fibre over $q$ is the sphere of radius $q$. $F_*$ only sees the radial part of $v$; vectors tangent to the sphere go to $0$.');
      }
      v.end();
    };
  }
});

chapter({
  id: 'immersion', part: 'Smoothness', title: 'Immersion, embedding, submersion', idea: 'Read the rank of the Jacobian: nothing is lost, or everything is reached.',
  html: H`
<h1>Immersion, embedding, submersion</h1>
${refs(['8', '17.4'])}
<p class="lead">The rank of the Jacobian tells us how a map treats directions. An immersion loses no direction of the source. A submersion reaches every direction of the target.</p>
<div class="scroll"><table><tr><th>Name</th><th>$F_*|_p$ is</th><th>Rank of $J$ at every $p$</th><th>Needs</th><th>Meaning</th></tr>
<tr><td><b>Immersion</b></td><td>one-to-one</td><td>$m$ (dimension of the source)</td><td>$m\le n$</td><td>independent arrows stay independent</td></tr>
<tr><td><b>Submersion</b></td><td>onto</td><td>$n$ (dimension of the target)</td><td>$m\ge n$</td><td>every target arrow is hit</td></tr>
<tr><td><b>Embedding</b></td><td>one-to-one</td><td>$m$</td><td>$m\le n$</td><td>immersion, and $F:M\to F(M)$ is a homeomorphism</td></tr></table></div>
${fig('immersion')}
${warn(H`<p>An immersion needs $F_*|_p$ to be one-to-one, not $F$ itself. For curves this means only: $F'(t)\ne0$ for all $t$.</p>`)}
<p>Every immersion is <b>locally</b> an embedding: each $p$ has a neighbourhood $U$ on which $F|_U$ is an embedding. The difference $n-m$ is the <b>codimension</b>.</p>
${note(H`<p>Ask three separate questions:</p><ol><li><b>Is it an immersion?</b> Look only at the derivative: is the velocity never zero, is the rank equal to the dimension of the source?</li><li><b>Is it one-to-one?</b> Does the curve cross itself?</li><li><b>Is it an embedding?</b> Are points that are close in the image also close in the source? In the "open eight" the ends come as close as you like to the middle point, but they are far away in the source. So the inverse map is not continuous.</li></ol>`)}
<h2>The sphere, with the determinant trap</h2>
${fig('sphereRank')}
${ex('the computation', H`<p>$F(\theta,\phi)=(\sin\theta\cos\phi,\sin\theta\sin\phi,\cos\theta)$ on $0<\theta<\pi$, $0<\phi<2\pi$.</p>$$J(F)=\begin{bmatrix}\cos\theta\cos\phi&-\sin\theta\sin\phi\\\cos\theta\sin\phi&\sin\theta\cos\phi\\-\sin\theta&0\end{bmatrix}.$$
<p>Choose two rows at a time. Each determinant measures signed area after projection onto the corresponding coordinate plane.</p>
$$\begin{aligned}
D_{12}&=\sin\theta\cos\theta,\\
D_{13}&=-\sin^2\theta\sin\phi,\\
D_{23}&=\sin^2\theta\cos\phi.
\end{aligned}$$<p>$D_{12}^2+D_{13}^2+D_{23}^2=\sin^2\theta\ne0$, so at every point at least one minor is not zero and the rank is $2$. Codimension $3-2=1$.</p>`)}
<h2>Submersions and fibres</h2>
${fig('fibre')}
<p>For a submersion each non-empty <b>fibre</b> $F^{-1}(q)$ is a submanifold of dimension $m-n$. Vectors tangent to the fibre are <b>vertical</b>: they form $\ker F_*$.</p>
${ex(H`$F:\R^4\to\R^2$, $F(x)=\frac1{\sqrt2}(x_1+x_3,\ x_2+x_4)$`, H`$$J(F)=\frac1{\sqrt2}\begin{bmatrix}1&0&1&0\\0&1&0&1\end{bmatrix},\qquad\rank J(F)=2=n .$$<p>So $F$ is a submersion. $Jv=0$ means $v_3=-v_1$ and $v_4=-v_2$, so</p>$$\begin{aligned}
\ker F_* &=\Span\{(1,0,-1,0),(0,1,0,-1)\}\\
&=\Span\Big\{\dd{x_1}-\dd{x_3},\ \dd{x_2}-\dd{x_4}\Big\},\\
\dim\ker F_* &=4-2=2.
\end{aligned}$$`)}
<h3>The method for every exam question of this type</h3>
<ol><li>Compute the Jacobian, size $n\times m$.</li><li>Find the points where the rank could fall.</li><li>Compare the rank with $m$ for an immersion, with $n$ for a submersion.</li></ol>
${quiz([
  ['$H(t)=(t^2,t^3)$ is one-to-one. Is it an immersion?', ['Yes', 'No'], 1, "$H'(0)=(0,0)$."],
  ['Can a map $\\R^3\\to\\R^2$ be an immersion?', ['Yes', 'Never'], 1, 'The rank is at most $2$, and an immersion would need rank $3$.'],
  ['Fibres of a submersion $\\R^5\\to\\R^2$ have dimension', ['2', '3', '7'], 1, '$m-n=5-2=3$.']
])}`
});
