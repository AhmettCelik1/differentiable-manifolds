/* Chapter 7: tangent vectors and the tangent space */

const PARAB = (u, v) => [u, v, u * u + v * v];
const low = p => [p[0], p[1], 0.45 * p[2]];            // heights are drawn at 45% so the bowl fits; a linear change, so tangent stays tangent
const bowl = (v, o = {}) => v.surface((r, a) => low(PARAB(r * Math.cos(a), r * Math.sin(a))), [0, 2.65, 16], [0, TAU, 40], { a: 0.8, ...o });

demo('tangent', {
  title: 'The tangent plane of the paraboloid $\\varphi(u,v)=(u,v,u^2+v^2)$', say: true, ratio: 0.66,
  try: ['Set $a=5$, $b=-2$ at the point from the notes. You get $(5,-2,2)$, so this vector is tangent.', 'Switch to the test vector and find the $k$ that puts it in the plane.', 'Move $u$ and $v$: each point has its <b>own</b> tangent plane.'],
  setup(d) {
    const v = d.view3({ size: 3.4, center: [0.3, 0.4, 2.1], yaw: -0.75, pitch: 0.3 });
    const mode = d.select({ label: 'Vector', options: [['ab', 'a φ_u + b φ_v'], ['k', 'Test vector w = (3, k − 2, k)']], change: m => { show(); } });
    const a = d.slider({ label: '$a$', min: -5, max: 5, value: 5, step: 0.1 }), b = d.slider({ label: '$b$', min: -5, max: 5, value: -2, step: 0.1 }), k = d.slider({ label: '$k$', min: -3, max: 4, value: 2.5, step: 1/300,fmt:x=>Math.abs(x-2/3)<1e-9?'2/3':num(x,3) });
    const u = d.slider({ label: '$u$', min: -1.8, max: 1.8, value: 1 }), w = d.slider({ label: '$v$', min: -2, max: 2, value: 2 });
    d.button('Point from the notes $(1,2)$', () => { u.value = 1; w.value = 2; });
    const solve=d.button(localize('Solve for k','k değerini bul'),()=>{
      const k0=(6*u.value-4*w.value)/(1-2*w.value);
      if(Number.isFinite(k0)) {
        const input=k.el.querySelector('input');
        input.min=Math.min(-3,Math.floor(k0));input.max=Math.max(4,Math.ceil(k0));
        input.step='any';k.value=k0;
      }
    });
    const o1 = d.read('$\\varphi_u$ and $\\varphi_v$'), o2 = d.read('Vector'), o3 = d.read('$\\langle N,\\text{vector}\\rangle$, zero means tangent');
    const show = () => { a.el.hidden = b.el.hidden = mode.value !== 'ab'; solve.hidden=k.el.hidden = mode.value !== 'k'; }; show();
    return () => {
      const U = u.value, V = w.value, P = PARAB(U, V), xu = [1, 0, 2 * U], xv = [0, 1, 2 * V], N = [-2 * U, -2 * V, 1];
      const X = mode.value === 'ab' ? add(mul(a.value, xu), mul(b.value, xv)) : [3, k.value - 2, k.value], t = dot(N, X), q = Math.min(.34,1.6/Math.max(.01,len(low(X)))), ok = Math.abs(t) < 1e-8;
      solve.disabled=Math.abs(1-2*V)<1e-10;
      v.size=Math.max(3.7,len(sub(low(P),v.center))+1.7);
      v.begin(); bowl(v); v.plane(low(P), low(xu), low(xv), 0.95, { lift: 0.3 });
      v.line(curve(s => low(PARAB(s, V)), U - 0.9, U + 0.9, 40), { c: 'blue', w: 2, top: true, a: .6 }); v.line(curve(s => low(PARAB(U, s)), V - 0.9, V + 0.9, 40), { c: 'orange', w: 2, top: true, a: .6 });
      v.arrow(low(P), low(xu), { c: 'blue', w: 3.5, label: 'φ_u' }); v.arrow(low(P), low(xv), { c: 'orange', w: 3.5, label: 'φ_v' });
      v.arrow(low(P), low(mul(q, X)), { c: ok ? 'green' : 'magenta', w: 4.5, label: mode.value === 'ab' ? 'v' : 'w' }); v.dot(low(P), { r: 7, label: 'P' }); v.end();
      o1.set(`${vecText(xu)}, ${vecText(xv)}`); o2.set(vecText(X)); o3.set(num(t,Math.abs(t)<.01 && !ok?5:2), ok ? 'green' : 'magenta');
      d.say(mode.value==='k' && solve.disabled ? localize('Solve the scalar equation $(1-2v)k=6u-4v$. If the left coefficient vanishes, check whether the right side also vanishes.', '$(1-2v)k=6u-4v$ eşitliğinde sol katsayı sıfırsa sağ tarafı da inceleyin.') : mode.value === 'ab' ? 'Every combination $a\\varphi_u+b\\varphi_v=(a,\\,b,\\,2ua+2vb)$ stays in the plane. These are all the tangent vectors at $P$.'
        : ok ? 'Now $w\\in T_PM$. At the point from the notes the condition $-2x-4y+z=0$ gives $2-3k=0$, so $k=\\tfrac23$.' : 'The arrow sticks out of the plane, so it is not a tangent vector. Change $k$.');
    };
  }
});

demo('curvevel', {
  title: 'Velocity of $\\alpha(t)=\\varphi(t,t^2)$', say: true, ratio: 0.54,
  setup(d) {
    const A = d.view2({ box: [-1.7, 1.7, -0.5, 2.6], rect: [0, 0, 0.36, 1] }), v = d.view3({ size: 3.35, center: [0.1, 0.5, 1.5], rect: [0.36, 0, 0.64, 1], yaw: -0.9, pitch: 0.35 });
    const s = d.slider({ label: '$t$', min: -1.25, max: 1.25, value: 0.8 }); d.play(); const o1 = d.read("$u'(t)$ and $v'(t)$"), o2 = d.read("$\\alpha'(t)$");
    d.say("The curve in the parameter plane has velocity $(u',v')=(1,2t)$. The same two numbers are the coefficients on the surface: $\\alpha'(t)=u'\\varphi_u+v'\\varphi_v=\\varphi_u+2t\\,\\varphi_v$.");
    return t => {
      if (d.playing) s.value = 1.2 * Math.sin(t * 0.6); const x = s.value, P = PARAB(x, x * x), xu = [1, 0, 2 * x], xv = [0, 1, 2 * x * x], q = .38;
      A.begin(); A.grid(0.5, { names: ['u', 'v'] }); A.line(curve(x => [x, x * x], -1.5, 1.5), { c: 'magenta', w: 3 }); A.arrow([x, x * x], [q, 0], { c: 'blue', w: 3 }); A.arrow([x + q, x * x], [0, 2 * x * q], { c: 'orange', w: 3 }); A.arrow([x, x * x], [q, 2 * x * q], { c: 'magenta', w: 4 }); A.dot([x, x * x], { r: 6 }); A.title('v = u²'); A.end();
      v.begin(); bowl(v); v.line(curve(x => low(PARAB(x, x * x)), -1.45, 1.45, 60), { c: 'magenta', w: 3, top: true, a: .75 });
      v.arrow(low(P), low(mul(q, xu)), { c: 'blue', w: 3, label: "u′φ_u" }); v.arrow(low(add(P, mul(q, xu))), low(mul(q * 2 * x, xv)), { c: 'orange', w: 3, label: "v′φ_v", lx: 26, ly: 10 }); v.arrow(low(P), low(mul(q, add(xu, mul(2 * x, xv)))), { c: 'magenta', w: 4.5, label: "α′", lx: -16, ly: -8 }); v.dot(low(P), { r: 6 }); v.end();
      o1.set(`1 and ${num(2 * x)}`); o2.set(vecText([1, 2 * x, 2 * x + 4 * x ** 3]));
    };
  }
});

demo('derivation', {
  title: 'A tangent vector eats a function and returns a number', say: true, ratio: 0.52,
  try: ['Change the curve. The derivative at $t=0$ does not change, because only the velocity counts.', 'Turn $v$ along a level line of $f$. Then $v_p[f]=0$.'],
  setup(d) {
    const fs = { xy: ['f = x y', (x, y) => x * y], r: ['f = (x² + y²)/2', (x, y) => (x * x + y * y) / 2], lin: ['f = x + y/2', (x, y) => x + y / 2] };
    const A = d.view2({ box: [-2, 2, -2, 2], rect: [0, 0, 0.52, 1] }), B = d.view2({ box: [-1.25, 1.25, -1.7, 1.7], rect: [0.52, 0, 0.48, 1] });
    const k = d.select({ label: 'Function', options: Object.entries(fs).map(([a, b]) => [a, b[0]]) }), bend = d.slider({ label: 'Choose another curve with the same velocity', min: -1.4, max: 1.4, value: 0.9, fmt: x => x === 0 ? 'straight' : 'bent' });
    d.play(); const o1 = d.read('$v_p$'), o2 = d.read("$v_p[f]=\\frac{d}{dt}f(\\alpha(t))\\big|_{0}$"), o3 = d.read('$v^1f_x(p)+v^2f_y(p)$'); let p = [0.8, 0.5], w = [0.7, 0.8];
    d.handle(A, () => add(p, w), q => { w = sub(A.from(q), p); }); d.handle(A, () => p, q => { p = A.from(q); });
    d.say("A vector $v=\\alpha'(0)$ <b>is</b> the instruction \"differentiate along me\". Right: the values of $f$ met along the curve, and their slope at $t=0$.");
    return t => {
      const f = fs[k.value][1], n = [-w[1], w[0]], al = s => add(p, add(mul(s, w), mul(bend.value * s * s, n))), e = 1e-4, g = s => f(...al(s)), m = (g(e) - g(-e)) / (2 * e), fx = (f(p[0] + e, p[1]) - f(p[0] - e, p[1])) / (2 * e), fy = (f(p[0], p[1] + e) - f(p[0], p[1] - e)) / (2 * e), s = Math.sin(t);
      A.begin(); A.grid(.5, { axes: false }); const N = 48; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = 4 / N, x = -2 + i * a, y = -2 + j * a, z = clamp(f(x + a / 2, y + a / 2) / 2.2, -1, 1); A.poly([[x, y], [x + a, y], [x + a, y + a], [x, y + a]], { fill: z > 0 ? 'orange' : 'blue', fa: Math.abs(z)*.47, w: 0 }); }
      A.line(curve(al, -1, 1), { c: 'ink', w: 2.5 }); A.arrow(p, w, { c: 'magenta', w: 4.5, label: 'v' }); A.dot(al(s), { r: 5 }); A.dot(p, { r: 7, label: 'p', ly: 16 }); A.title('M, coloured by f'); A.end();
      const f0 = g(0);
      const reach=Math.max(1.55,...range(-1,1,30).map(u=>Math.abs(g(u)-f0)+.25));
      B.box=[-1.25,1.25,-reach,reach]; B.begin(); B.grid(0.5, { names: ['t', 'f(α(t)) − f(p)'] }); B.line(curve(s => [s, g(s) - f0], -1, 1), { c: 'ink', w: 2.5 }); B.line([[-1, -m], [1, m]], { c: 'magenta', w: 3 }); B.dot([s, g(s) - f0], { r: 5 }); B.dot([0, 0], { r: 6, c: 'magenta' }); B.end();
      o1.set(`${num(w[0])} ∂/∂x + ${num(w[1])} ∂/∂y`); o2.set(num(m)); o3.set(num(w[0] * fx + w[1] * fy));
    };
  }
});

chapter({
  id: 'tangent', part: 'Vectors', title: 'Tangent vectors and tangent space', idea: 'All possible velocities at one point form a flat space.',
  html: H`
<h1>Tangent vectors and tangent space</h1>
${refs(['9', '17.5'], '§15.1 (directional derivatives)')}
<p class="lead">On a curved space there is no arrow "from $p$ to $q$". But a moving point always has a velocity. Collect all possible velocities at $p$ and you get the tangent space $T_pM$.</p>
${fig('tangent')}
<p class="refs">Heights and the long vector are drawn shorter so that everything fits. The numbers on the right are exact.</p>
<h2>Three descriptions of the same object</h2>
<div class="two"><div><h3>1. Velocity of a curve</h3><p>$\alpha:(-\varepsilon,\varepsilon)\to M$ with $\alpha(0)=p$. The vector is $\alpha'(0)$.</p></div><div><h3>2. Components in a chart</h3>$$\alpha'(0)=\sum_i x_i'(0)\,\dd{x_i}\Big|_p$$</div><div><h3>3. A derivation</h3><p>A map $v_p:C^\infty(M,\R)\to\R$ that is linear and satisfies the Leibniz rule.</p></div></div>
${fig('derivation')}
${defn('tangent vector (algebraic)', H`<p>$v_p:C^\infty(M,\R)\to\R$ with</p><ul><li>$v_p[af+bg]=a\,v_p[f]+b\,v_p[g]$</li><li>$v_p[fg]=v_p[f]\,g(p)+f(p)\,v_p[g]$</li></ul>`)}
${proof(H`<p>Take a chart and write $\alpha(t)=(x_1(t),\dots,x_n(t))$. By the chain rule</p>$$\alpha'(0)f=\frac{d}{dt}f(x_1(t),\dots,x_n(t))\Big|_{t=0}=\sum_i x_i'(0)\,\pd{f}{x_i}(p)=\Big(\sum_i x_i'(0)\dd{x_i}\Big|_p\Big)f.$$<p>It holds for every $f$, so the two operators are equal. Curves with the same $x_i'(0)$ give the same vector.</p>`, 'Why 1 and 2 agree')}
${note(H`<p>Why do we write $\frac{\partial}{\partial x}$ as a vector? Because a direction and the operation "differentiate in that direction" correspond one-to-one. $v=2\frac{\partial}{\partial x}+3\frac{\partial}{\partial y}$ means both "the arrow (2,3)" and "compute $2f_x+3f_y$". An abstract manifold has no outer space in which we could draw the arrow, so the second view is used as the definition.</p>`)}
${defn('tangent space', H`$$T_pM=\Span\Big\{\dd{x_1}\Big|_p,\dots,\dd{x_n}\Big|_p\Big\},\qquad\dim T_pM=\dim M=n .$$`)}
<p>One tangent vector is one velocity. The tangent space is the set of all possible velocities at that point.</p>
<h2>The tangent bundle</h2>
<p>At the point $p=(\cos\theta,\sin\theta)$ on a circle, every velocity has the form $v=a(-\sin\theta,\cos\theta)$. Record the signed speed $a$ as a height above the circle. Now velocities based at different points stay separate.</p>
${fig('bundle')}
${defn('tangent bundle',H`$$TM=\coprod_{p\in M}T_pM,\qquad \pi(p,v)=p.$$
<p>The fibre $\pi^{-1}(p)$ is the full tangent space at $p$. Locally a point of $TM$ needs $n$ coordinates for position and $n$ for velocity, so $\dim TM=2n$. A change of coordinates $y=y(x)$ sends $(x,v)$ to $(y(x),Dy_xv)$.</p>`)}
${note(H`<p>On the circle a global unit tangent gives $TS^1\cong S^1\times\R$. A general tangent bundle need only look like a product locally. A vector field $X$ selects one velocity over each base point, so $\pi\circ X=\mathrm{id}_M$.</p>`)}
<h2>On a surface</h2>
<p>For $r(u,v)$ the two parameter directions give $r_u$ and $r_v$. A curve $\alpha(t)=r(u(t),v(t))$ has $\alpha'(t)=u'(t)\,r_u+v'(t)\,r_v$.</p>
${fig('curvevel')}
${ex('the qualification question', H`<p>$\varphi(u,v)=(u,v,u^2+v^2)$, $P=\varphi(1,2)=(1,2,5)$. So $\varphi_u=(1,0,2)$ and $\varphi_v=(0,1,4)$.</p>
<p><b>(a)</b> Is $(5,-2,2)$ tangent? Solve $(5,-2,2)=(a,\,b,\,2a+4b)$: $a=5$, $b=-2$, and $2a+4b=2$ ✓.</p>
<p><b>(b)</b> Tangent <b>vectors</b>: $\begin{vmatrix}x&y&z\\1&0&2\\0&1&4\end{vmatrix}=-2x-4y+z=0$. The tangent <b>plane through $P$</b>: $-2(x-1)-4(y-2)+(z-5)=0$, that is $-2x-4y+z+5=0$.</p>
<p><b>(c)</b> $(3,k-2,k)\in T_PM$: $-6-4(k-2)+k=0\Rightarrow k=\tfrac23$.</p>`)}
${warn(H`<p>$-2x-4y+z=0$ is the equation for the components of tangent <b>vectors</b>. The plane that touches the surface at $(1,2,5)$ has the extra $+5$.</p>`)}
${quiz([
  ['$v_p=2\\dd{x}+3\\dd{y}$ and $f=xy$ at $p=(1,4)$. What is $v_p[f]$?', ['$8+3=11$', '$2+12=14$', '$5$'], 0, '$2f_x+3f_y=2\\cdot4+3\\cdot1=11$.'],
  ['Two curves have the same point and the same velocity at $t=0$ but different curvature. Their tangent vectors at $0$ are', ['equal', 'different'], 0, 'Only the first derivative counts.']
].map(q => [q[0].replace(/\\dd\{(\w)\}/g, '\\frac{\\partial}{\\partial $1}'), ...q.slice(1)]))}`
});
