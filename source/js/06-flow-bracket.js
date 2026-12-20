/* Chapters 10, 11, 12: flows, Lie bracket, Lie derivative */

// derivative matrix of a plane field, applied to a vector: (DF at p) v
const dField = (F, p, v) => { const e = 1e-4; return mul(1 / (2 * e), sub(F(add(p, mul(e, v))), F(sub(p, mul(e, v))))); };
// [X,Y] = DY(X) - DX(Y), the local formula in the illustrated lecture notes (§15)
const bracket = (X, Y, p) => sub(dField(Y, p, X(p)), dField(X, p, Y(p)));

// Closed-form solutions keep the entire shape responsive while scrubbing.
function planeFlow(kind,[x,y],t) {
  switch(kind){
    case 'ddx': return [x+t,y];
    case 'saddle': return [x*Math.exp(t),y*Math.exp(-t)];
    case 'rot': return [x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)];
    case 'radial': return mul(Math.exp(t),[x,y]);
    case 'shear': return [x+t*y,y];
  }
}

demo('flow', {
  title: 'A field produces a flow', say: true, ratio: 0.62,
  try: ['Use the saddle $X=x\\partial_x-y\\partial_y$ from the notebook: $\\varphi_t(x,y)=(xe^t,ye^{-t})$. The shape gets thin but keeps its area.', 'Set $s=-t$. The last shape returns to the first one, because $\\varphi_{-t}=\\varphi_t^{-1}$.'],
  setup(d) {
    const k = d.select({ label: 'Field $X$', options: ['saddle', 'rot', 'radial', 'shear'].map(a => [a, FIELDS[a][0]]) }), t1 = d.slider({ label: '$t$', min: -1.2, max: 1.2, value: 0.7 }), s = d.slider({ label: '$s$', min: -1.2, max: 1.2, value: 0.35 }), arr = d.toggle({ label: 'Carry the arrow $X_p$ with the flow', value: true }), pl = d.play(false);
    const o1 = d.read('$p$'), o2 = d.read('$\\varphi_t(p)$'), o3 = d.read('$\\varphi_s(\\varphi_t(p))$'), o4 = d.read('$\\varphi_{s+t}(p)$'), v = d.view2({ box: [-3, 3, -2.1, 2.1] }); let c = [0.8, 1.1];
    d.handle(v, () => c, q => { c = v.from(q).map(x=>clamp(x,-2,2)); });
    const shape = curve(a => { const r = 0.42 + 0.1 * Math.cos(3 * a); return [r * Math.cos(a), r * Math.sin(a)]; }, 0, TAU, 60);
    d.say('Every point follows the arrows for the time $t$. Doing $t$ and then $s$ is the same as doing $s+t$ at once: $\\varphi_s\\circ\\varphi_t=\\varphi_{s+t}$, and $\\varphi_0$ does nothing. This is a <b>1-parameter group</b>.');
    const at=(q,t)=>planeFlow(k.value,q,t);
    const gap=d.read('$\\|\\varphi_s(\\varphi_t(p))-\\varphi_{s+t}(p)\\|$');
    d.button(LANG==='tr'?'Geri sar':'Reverse time',()=>{d.playing=false;pl.show();s.value=-t1.value;});
    d.button('Start again',()=>{d.playing=false;pl.show();t1.value=.7;s.value=.35;c=[.8,1.1];});
    return T=>{
      if(d.playing)t1.value=1.1*Math.sin(T*.7);
      const t=t1.value, S=s.value, P=at(c,t), Q=at(P,S), direct=at(c,t+S), F=FIELDS[k.value][1];
      const frames=[[0,'blue'],[t,'magenta'],[t+S,'orange']].map(([u,col])=>({
        col,center:at(c,u),outline:shape.map(q=>at(add(c,q),u))
      }));
      const bound = Math.max(2.4,...frames.flatMap(f=>f.outline.map(q=>Math.max(Math.abs(q[0]),Math.abs(q[1])))));
      const R=bound*1.1, step=Math.ceil(R/4);
      const points=frames.flatMap(f=>[...f.outline,add(f.center,mul(.45,F(...f.center)))]);
      const bounds=i=>[Math.min(-.48,...points.map(q=>q[i]))-.36,Math.max(.65,...points.map(q=>q[i]))+.36];
      v.box=[...bounds(0),...bounds(1)];v.begin();v.grid(step);
      drawField(v,F,{R:Math.ceil(R/step)*step*2,step:step/2,c:'deep',a:.35,k:.30*step/R,w:1.6});
      v.line(curve(u=>at(c,u),Math.min(-.4,t,t+S)-.2,Math.max(.4,t,t+S)+.2),{c:'muted',dash:[5,4]});
      frames.forEach(({col,center,outline})=>{
        v.poly(outline,{c:col,fill:col,fa:.15,w:2.4});
        if(arr.value)v.arrow(center,mul(.45,F(...center)),{c:col,w:3});
      });
      v.dot(c,{c:'blue',r:7,label:'p',ly:-13,lx:-18});
      v.dot(P,{c:'magenta',r:5,label:'φ_t',ly:-23});
      v.dot(Q,{c:'orange',r:4,label:'φ_{t+s}',lx:-32,ly:14});v.end();
      o1.set(vecText(c),'blue');o2.set(vecText(P),'magenta');o3.set(vecText(Q),'orange');o4.set(vecText(direct));
      gap.set(num(len(sub(Q,direct)),5),'green');
    };
  }
});
const PAIRS = {
  step: ['X = ∂/∂x,  Y = x ∂/∂y', ([x, y]) => [1, 0], ([x, y]) => [0, x], '$[X,Y]=\\frac{\\partial}{\\partial y}$. $Y$ gets stronger as we move along $X$, so it matters who goes first.'],
  rot: ['X = −y ∂/∂x + x ∂/∂y,  Y = ∂/∂x', ([x, y]) => [-y, x], () => [1, 0], '$[X,Y]=-\\frac{\\partial}{\\partial y}$. Turning and then walking is not the same as walking and then turning.'],
  rot2: ['X = ∂/∂x,  Y = −y ∂/∂x + x ∂/∂y', () => [1, 0], ([x, y]) => [-y, x], '$[X,Y]=\\frac{\\partial}{\\partial y}$.'],
  gen: ['X = −y ∂/∂x + x ∂/∂y,  Y = x ∂/∂x', ([x, y]) => [-y, x], ([x, y]) => [x, 0], '$[X,Y]=-y\\frac{\\partial}{\\partial x}-x\\frac{\\partial}{\\partial y}$.'],
  zero: ['X = ∂/∂x,  Y = ∂/∂y', () => [1, 0], () => [0, 1], 'Coordinate fields always commute: $[X,Y]=0$ and the path closes.'],
  polar: ['X = x ∂/∂x + y ∂/∂y,  Y = −y ∂/∂x + x ∂/∂y', ([x, y]) => [x, y], ([x, y]) => [-y, x], 'Stretching and turning commute: $[X,Y]=0$, although neither field is constant.'],
  nb: ['§12, p. 27, in the (x, z) plane: X = z ∂/∂z,  Y = x ∂/∂z', ([x, z]) => [0, z], ([x, z]) => [0, x], '$[X,Y]=-x\\frac{\\partial}{\\partial z}=-Y$. Both fields are vertical, but the stretching $X$ also stretches the step made by $Y$.'],
  tens: ['§17.8, p. 50: X = x ∂/∂x,  Y = ∂/∂x', ([x, y]) => [x, 0], () => [1, 0], 'Here $X=f\\,Y$ with $f=x$. $[Y,Y]=0$ but $[fY,Y]=-\\frac{\\partial}{\\partial x}\\ne f[Y,Y]$. So the bracket is <b>not a tensor</b>.']
};

demo('bracket', {
  title: 'Does the order of two flows matter?', say: true, ratio: 0.64,
  try: ['Make $\\varepsilon$ small and compare the two numbers: gap$/\\varepsilon^2$ and $[X,Y]$.', 'Choose the stretching and turning pair. The path closes for every $\\varepsilon$.', 'Drag $p$ to another place.'],
  setup(d) {
    const k = d.select({ label: 'Pair of fields', options: Object.entries(PAIRS).map(([a, b]) => [a, b[0]]) }), e = d.slider({ label: '$\\varepsilon$', min: 0.05, max: 1.2, value: 0.9 }); d.play();
    const progress=d.slider({label:localize('Path progress','Yol üzerinde ilerleme'),min:0,max:1,value:0,fmt:x=>Math.round(x*100)+'%',change:value=>{
      if(d.playing)d.playButton.click();
      d.time=value/.45;
    }});
    d.button(localize('First leg','İlk adım'),()=>{if(d.playing)d.playButton.click();progress.value=.5;d.time=.5/.45;});
    d.button(localize('Compare ends','Uçları karşılaştır'),()=>{if(d.playing)d.playButton.click();progress.value=1;d.time=1/.45;});
    const o1 = d.read('Gap vector $/\\,\\varepsilon^2$'), o2 = d.read('$[X,Y]_p$ from the formula'), v = d.view2({ box: [-2.6, 3.4, -1.9, 2.4] }); let p = [0.4, 0.2];
    d.handle(v, () => p, q => { p = v.from(q); });
    return t => {
      const [, X, Y, msg] = PAIRS[k.value], E = e.value, a = flowLine(X, p, E), b = flowLine(Y, a.at(-1), E), c = flowLine(Y, p, E), g = flowLine(X, c.at(-1), E), A = [...a, ...b], B = [...c, ...g], gap = sub(b.at(-1), g.at(-1));
      const bounds=j=>[Math.min(-.4,...A.concat(B).map(q=>q[j]))-.5,Math.max(1.2,...A.concat(B).map(q=>q[j]))+.5];
      v.box=[...bounds(0),...bounds(1)];
      v.begin(); v.grid(1,{names:k.value==='nb'?['x','z']:['x','y']}); drawField(v, (x, y) => X([x, y]), { R: 4.5, c: 'blue', a: 0.28, k: 0.17, w: 1.5 }); drawField(v, (x, y) => Y([x, y]), { R: 4.5, c: 'orange', a: 0.28, k: 0.17, w: 1.5 });
      v.line(a, { c: 'blue', w: 4 }); v.line(b, { c: 'orange', w: 4 }); v.line(c, { c: 'orange', w: 4, dash: [9, 7] }); v.line(g, { c: 'blue', w: 4, dash: [9, 7] });
      if(d.playing)progress.value=Math.min(1,t*.45%1.3);
      const i=Math.round(progress.value*81); v.dot(A[i], { r: 6, c: 'ink' }); v.dot(B[i], { r: 6, c: 'ink', hollow: true });
      if (len(gap) > 0.015) v.arrow(g.at(-1), gap, { c: 'magenta', w: 5, label: 'gap' }); v.dot(b.at(-1), { c: 'ink', r: 4 }); v.dot(g.at(-1), { c: 'ink', r: 4, hollow: true }); v.dot(p, { r: 8, label: 'p', ly: 16 }); v.end();
      o1.set(vecText(mul(1 / E / E, gap)), 'magenta'); o2.set(vecText(bracket(X, Y, p)), 'magenta'); d.say('<b>Full line:</b> first <span class="c-x">X</span>, then <span class="c-y">Y</span>. <b>Dashed:</b> first Y, then X. ', msg);
    };
  }
});

/* Widget: rows of terms that cancel in pairs. Terms with the same key and opposite sign belong together. */
function cancelTerms(host, rows, endText) {
  const all = rows.flatMap((r, i) => r[1].map(([s, key]) => ({ s, key, row: i })));
  host.className = 'box ex';
  host.innerHTML = rows.map((r, i) => `<div><span>${math(r[0])}</span><div class="terms">${all.map((t, n) => t.row === i ? `<button type="button" data-n="${n}">${math(`$${t.s}${t.key}$`)}</button>` : '').join('')}</div></div>`).join('') + '<p class="end" aria-live="polite">' + T('Click a term to find its partner.') + '</p><div class="btns"><button class="btn main" type="button" data-all>' + T('Cancel all pairs') + '</button> <button class="btn" type="button" data-reset>' + T('Start again') + '</button></div>';
  const B = [...host.querySelectorAll('.terms button')], end = host.querySelector('.end'); let timer, generation=0;
  const pair = n => B.filter(b => all[b.dataset.n].key === all[n].key);
  const left = () => B.filter(b => !b.classList.contains('gone') && pair(b.dataset.n).length === 2);
  const kill = n => { const batch=generation; const P = pair(n); if (P.length < 2) { P[0].classList.add('on'); return; } B.forEach(b => b.classList.remove('on')); P.forEach(b => b.classList.add('on')); setTimeout(() => { if(batch!==generation)return; P.forEach(b => { b.classList.remove('on'); b.classList.add('gone'); }); end.innerHTML = left().length ? T(`${left().length / 2} pairs left.`) : math(T(endText)); }, 420); };
  host.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.n) kill(b.dataset.n);
    else { clearInterval(timer); if ('reset' in b.dataset) { generation++; B.forEach(x => x.classList.remove('on', 'gone')); end.textContent = T('Click a term to find its partner.'); } else timer = setInterval(() => { const L = left(); if (!L.length || !host.isConnected) clearInterval(timer); else kill(L[0].dataset.n); }, 480); }
  };
}
WIDGETS.jacobi = h => cancelTerms(h, [
  ['$[X,[Y,Z]]$', [['+', 'XYZ'], ['-', 'XZY'], ['-', 'YZX'], ['+', 'ZYX']]],
  ['$-[Y,[X,Z]]$', [['-', 'YXZ'], ['+', 'YZX'], ['+', 'XZY'], ['-', 'ZXY']]],
  ['$+[Z,[X,Y]]$', [['+', 'ZXY'], ['-', 'ZYX'], ['-', 'XYZ'], ['+', 'YXZ']]]
], '<b>Nothing is left.</b> The sum is $0$: the Jacobi identity is proved.');

demo('lieder', {
  title: 'The Lie derivative: let the flow bring $Y$ to you', say: true, ratio: 0.62,
  try: ['Let $t$ go to $0$. The quotient becomes the bracket $[X,Y]$.'],
  setup(d) {
    const k = d.select({ label: 'Pair of fields', options: ['step', 'rot', 'polar', 'zero'].map(a => [a, PAIRS[a][0]]), value: 'rot' }), s = d.slider({ label: '$t$', min: 0.02, max: 1.2, value: 0.8 }), o1 = d.read('$\\frac1t\\big[Y-(\\varphi_t)_*Y\\big]_p$'), o2 = d.read('$[X,Y]_p$'), v = d.view2({ box: [-2.6, 2.9, -1.7, 2.3] }); let p = [0.5, 1.1];
    d.handle(v, () => p, q => { p = v.from(q); });
    d.button(localize('Near the limit','Limite yaklaş'),()=>s.value=.02);
    d.say('Go back along the flow of $X$ to $\\varphi_{-t}(p)$. Take $Y$ there (green) and let the flow carry it to $p$ (dashed green). Compare it with the local $Y_p$ (orange). The difference divided by $t$ is magenta.');
    return () => {
      const [, X, Y] = PAIRS[k.value], t = s.value, q = flow(X, p, -t), h = 1e-3, w = Y(q), push = mul(1 / h, sub(flow(X, add(q, mul(h, w)), t), flow(X, q, t))), diff = mul(1 / t, sub(Y(p), push));
      v.begin(); v.grid(1,{names:k.value==='nb'?['x','z']:['x','y']}); drawField(v, (x, y) => X([x, y]), { R: 4.5, c: 'blue', a: 0.3, k: 0.18, w: 1.5 }); v.line(flowLine(X, q, t), { c: 'blue', w: 3 });
      v.arrow(q, w, { c: 'green', w: 4, label: 'Y' }); v.arrow(p, push, { c: 'green', w: 4, dash: [8, 6], label: '(φ_t)_{∗}Y' }); v.arrow(p, Y(p), { c: 'orange', w: 4, label: 'Y_p' }); if (len(diff) > .02) v.arrow(p, diff, { c: 'magenta', w: 4.5, label: 'quotient' }); v.dot(q, { c: 'blue', r: 6, label: 'φ_{−t}(p)', ly: 16 }); v.dot(p, { r: 7, label: 'p', ly: 16 }); v.end();
      o1.set(vecText(diff), 'magenta'); o2.set(vecText(bracket(X, Y, p)), 'magenta');
    };
  }
});

demo('lieMetric', {
  title: 'Which flows keep distances? $\\mathcal L_Xg$ answers', say: true, ratio: 0.54,
  setup(d) {
    const k = d.select({ label: 'Field $X$', options: ['rot', 'ddx', 'radial', 'saddle', 'shear'].map(a => [a, FIELDS[a][0]]) }); d.play(); const o = d.read('Matrix of $\\mathcal L_Xg$'), v = d.view2({ box: [-2.8, 2.8, -1.9, 1.9] });
    return T => {
      const F = q => FIELDS[k.value][1](...q), t = 0.6 * Math.sin(T * 0.9), c = [0.4, 0.3], a = dField(F, c, [1, 0]), b = dField(F, c, [0, 1]), L = [2 * a[0], a[1] + b[0], 2 * b[1]], zero = L.every(x => Math.abs(x) < 1e-3);
      const moved=q=>planeFlow(k.value,q,t);
      v.box=[-2.8,2.8,-2.5,2.5];
      v.begin(); v.grid(1); drawField(v, FIELDS[k.value][1], { R: 4.5, c: 'blue', a: 0.35, k: 0.18, w: 1.6 }); const g = range(-0.8, 0.8, 8);
      for (const s of g) { v.line(curve(u => moved(add(c, [s, u])), -0.8, 0.8, 16), { c: 'deep', w: 1.3 }); v.line(curve(u => moved(add(c, [u, s])), -0.8, 0.8, 16), { c: 'deep', w: 1.3 }); } v.circle(c, 0.6, { c: 'muted', w: 2, dash: [6, 5] }); v.poly(curve(u => moved(add(c, [0.6 * Math.cos(u), 0.6 * Math.sin(u)])), 0, TAU, 60), { c: 'magenta', w: 4, fill: 'magenta', fa: 0.12 });
      const centre=moved(c);
      for(const [vec,col] of [[[.6,0],'blue'],[[0,.6],'orange']])v.arrow(centre,sub(moved(add(c,vec)),centre),{c:col,w:3});
      v.end();o.set(`[${num(L[0], 0)} ${num(L[1], 0)}; ${num(L[1], 0)} ${num(L[2], 0)}]`, zero ? 'green' : 'magenta'); d.say(zero ? '$\\mathcal L_Xg=0$: the circle stays a circle of the same size. The flow is a rigid motion.' : '$\\mathcal L_Xg\\ne0$: the flow changes lengths or angles. The diagonal entries give initial rates of change of squared lengths. The off-diagonal entries track the inner product.');
    };
  }
});

chapter({
  id: 'flows', part: 'Motion', title: 'Flows and 1-parameter groups', idea: 'A vector field is a wind. The flow is where the wind carries you.',
  html: H`
<h1>Flows and 1-parameter groups</h1>
${refs(['16'], '§19.2')}
<p class="lead">A vector field tells every point which velocity to take. If all points obey for the time $t$, the whole manifold moves. This motion $\varphi_t$ and the field $X$ contain the same information.</p>
${fig('flow')}
${defn('1-parameter group of diffeomorphisms', H`<p>A smooth map $\varphi:\R\times M\to M$, $(t,p)\mapsto\varphi_t(p)$ with</p><ul><li>$\varphi_0(p)=p$,</li><li>$\varphi_s\circ\varphi_t=\varphi_{s+t}$.</li></ul><p>Then $\varphi_t^{-1}=\varphi_{-t}$, so every $\varphi_t$ is a diffeomorphism. A <b>local flow</b> is defined on an open subset of $\R\times M$ containing $\{0\}\times M$. Its group law holds wherever both sides are defined.</p>`)}
<h2>From the flow to the field and back</h2>
$$X_pf=\frac{d}{dt}f(\varphi_t(p))\Big|_{t=0}=\lim_{t\to0}\frac1t\big[f(\varphi_t(p))-f(p)\big]$$
<p>The path $\gamma_p(t)=\varphi_t(p)$ is the <b>orbit</b> of $p$. It is an <b>integral curve</b> of $X$: $\gamma_p'(t)=X(\gamma_p(t))$. In the other direction, every field $X$ has a local flow around each point.</p>
${thm('the flow carries its own field to itself', H`$$(\varphi_s)_*(X_p)=X_{\gamma_p(s)}$$<p>In the figure, the carried arrows always lie on the field again.</p>`)}
${proof(H`<p>Let $q=\varphi_s(p)$. Then</p>$$\begin{aligned}
X_qf&=\lim_{t\to0}\frac{f(\varphi_t\varphi_s(p))-f(\varphi_s(p))}{t}\\[4pt]
&=\lim_{t\to0}\frac{(f\circ\varphi_s)(\varphi_t(p))-(f\circ\varphi_s)(p)}{t}\\[4pt]
&=X_p(f\circ\varphi_s)=(\varphi_s)_*(X_p)f .
\end{aligned}$$<p>In the middle step the same flow acts twice, so the order of the two time intervals can be exchanged.</p>`)}
${ex(H`$\phi_t(x,y)=(xe^t,\,ye^{-t})$`, H`<ol><li><b>One-to-one and onto:</b> the inverse is $\phi_t^{-1}(x,y)=(xe^{-t},ye^{t})$, also smooth. So $\phi_t$ is a diffeomorphism.</li><li><b>Group:</b> $\phi_0=\text{id}$ and $\phi_t(\phi_s(x,y))=(xe^{s}e^{t},ye^{-s}e^{-t})=\phi_{t+s}(x,y)$.</li><li><b>Field:</b> for $p=(u_0,v_0)$, $\alpha(t)=(u_0e^t,v_0e^{-t})$ gives $\alpha'(0)=(u_0,-v_0)$. So $X=x\,\dd{x}-y\,\dd{y}$.</li></ol>`)}
${note(H`<p>Think of a vector field as <b>wind</b>, and of the flow as "dust that drifts for $t$ seconds in the wind". $\varphi_t$ does not describe one point. It tells where <b>all points</b> go at the same time.</p><p>$\varphi_s\circ\varphi_t=\varphi_{s+t}$: drifting for 2 seconds and then for 3 seconds is the same as drifting for 5 seconds. This is true only if the wind does not change with time.</p>`)}
${lemma('∗, used in the next proofs', H`<p>If $f(0,p)=0$ for all $p$, there is a smooth $g$ with $f(t,p)=t\,g(t,p)$ and $g(0,p)=f'(0,p)$, where $f'=\pd ft$.</p>`)}
${proof(H`<p>Take $g(t,p)=\int_0^1f'(ts,p)\,ds$. Then $t\,g(t,p)=\int_0^1\frac{d}{ds}f(ts,p)\,ds=f(t,p)-f(0,p)=f(t,p)$, and $g(0,p)=f'(0,p)$.</p>`)}
${quiz([
  ['What is the flow of $X=\\frac{\\partial}{\\partial x}$ on $\\R^2$?', ['$(x+t,\\,y)$', '$(xe^t,\\,y)$', '$(tx,\\,y)$'], 0, 'Constant velocity $(1,0)$ for the time $t$.'],
  ['Is $\\varphi_t(x)=x+t^2$ a 1-parameter group on $\\R$?', ['Yes', 'No'], 1, '$\\varphi_s\\varphi_t(x)=x+t^2+s^2$, but $\\varphi_{s+t}(x)=x+(s+t)^2$.']
])}`
});

chapter({
  id: 'bracket', part: 'Motion', title: 'The Lie bracket', idea: 'Compare two orders of motion as the step size shrinks.',
  html: H`
<h1>The Lie bracket</h1>
${refs(['12', '15', '17.8'], '§29.5.2 (closing the parallelogram with the vector commutator)')}
<p class="lead">Walk a short time along $X$ and then along $Y$. Now do it in the other order. Usually you arrive at two different points. To second order, the gap is $\varepsilon^2[X,Y]_p$.</p>
${fig('bracket')}
${defn('Lie bracket', H`$$[X,Y](f)=X[Y[f]]-Y[X[f]],\qquad X,Y\in\vf .$$<p>In local coordinates, with $X=\sum u^i\dd{x_i}$ and $Y=\sum v^j\dd{x_j}$:</p>$$[X,Y]=\sum_{i,j}\Big(u^j\,\pd{v^i}{x_j}-v^j\,\pd{u^i}{x_j}\Big)\dd{x_i}.$$`)}
${note(H`<p>$X[Y[f]]$ contains second derivatives, so alone it is <b>not</b> a vector field. In the difference the second derivatives cancel, because $\frac{\partial^2f}{\partial x_i\partial x_j}$ is symmetric. Only first derivatives remain. This is why $[X,Y]$ is again a vector field.</p><p><b>An example with a car:</b> "drive forward" and "turn the steering wheel" do not commute. You can park sideways only because this difference is not zero.</p>`)}
${proof(H`<p>Use $f(\varphi(p))$ along the paths. Going first along $X$ for $\varepsilon$ and then along $Y$ gives $f=\big(1+\varepsilon X+\tfrac{\varepsilon^2}2X^2\big)\big(1+\varepsilon Y+\tfrac{\varepsilon^2}2Y^2\big)f+O(\varepsilon^3)$ at $p$. The other order exchanges $X$ and $Y$. In the difference only the mixed terms stay: $\varepsilon^2(XY-YX)f$.</p>`, 'Why the gap is the bracket')}
<h2>Computing it</h2>
${ex(H`$u=z\dd z$, $v=x\dd z$`, H`$$[u,v](f)=z\dd z\Big(x\pd fz\Big)-x\dd z\Big(z\pd fz\Big)=xz\frac{\partial^2f}{\partial z^2}-x\pd fz-xz\frac{\partial^2f}{\partial z^2}=-x\pd fz .$$<p>So $[u,v]=-v$. Here $\pd xz=0$ because $x$ and $z$ are independent coordinates.</p>`)}
${ex(H`$u=x\dd x+y\dd z$, $v=y\dd y$, $f=xy$`, H`<p>$u[v[f]]=u[xy]=xy$ and $v[u[f]]=v[xy]=xy$. So $[u,v](f)=0$ <b>for this $f$</b>. The field itself is not zero: by the local formula $[u,v]=-y\,\dd z$. It gives $0$ only because $f=xy$ does not depend on $z$.</p>`)}
<h2>Rules</h2>
<ul><li>$[X,Y]=-[Y,X]$, so $[X,X]=0$.</li><li>$[X,Y](af+bg)=a[X,Y](f)+b[X,Y](g)$ for numbers $a,b$.</li><li>$[X,Y](fg)=[X,Y](f)\,g+f\,[X,Y](g)$. The sign is <b>plus</b>.</li><li>$[fX,gY]=fg\,[X,Y]+f\,X[g]\,Y-g\,Y[f]\,X$.</li><li><b>Jacobi identity:</b> $[X,[Y,Z]]-[Y,[X,Z]]+[Z,[X,Y]]=0$.</li></ul>
${proof(H`<p><b>Product rule.</b> $X[Y[fg]]=X[Y[f]]\,g+Y[f]X[g]+X[f]Y[g]+f\,X[Y[g]]$. Exchange $X,Y$ and subtract. The two middle terms cancel.</p><p><b>With functions.</b> For every $h$:</p>$$\begin{aligned}[fX,gY](h)&=f\big(X[g]\,Y[h]+g\,X[Y[h]]\big)-g\big(Y[f]\,X[h]+f\,Y[X[h]]\big)\\&=fg\,[X,Y](h)+f\,X[g]\,Y[h]-g\,Y[f]\,X[h].\end{aligned}$$`)}
<h3>Jacobi identity by cancelling</h3>
<p>Write $XYZ$ for $X[Y[Z[f]]]$. Choose any term to reveal the same composition with opposite sign. Each pair contributes zero.</p>
<div data-run="jacobi"></div>
<h2>The bracket is not a tensor</h2>
<p>A tensor must satisfy $T(fX,Y)=f\,T(X,Y)$. But $[fX,Y]=f[X,Y]-Y[f]\,X$. The extra term is not zero in general. Choose the pair "§17.8, p. 50" in the figure. So $[X,Y]_p$ depends not only on $X_p$ and $Y_p$, but on the fields <b>around</b> $p$.</p>
<h2>Related fields</h2>
${defn(H`$\phi$-related`, H`<p>For $\phi:M\to N$, the fields $X\in\chi(M)$ and $\widetilde X\in\chi(N)$ are <b>$\phi$-related</b> if $\phi_*(X_p)=\widetilde X_{\phi(p)}$ for all $p$. Equivalent: $\widetilde X(g)\circ\phi=X(g\circ\phi)$ for all $g$.</p>`)}
${lemma('brackets of related fields', H`<p>If $X\sim\widetilde X$ and $Y\sim\widetilde Y$, then $[X,Y]\sim[\widetilde X,\widetilde Y]$.</p>`)}
${proof(H`$$\begin{aligned}\big([\widetilde X,\widetilde Y]g\big)\circ\phi&=X\big(\widetilde Y(g)\circ\phi\big)-Y\big(\widetilde X(g)\circ\phi\big)\\&=X\big(Y(g\circ\phi)\big)-Y\big(X(g\circ\phi)\big)=[X,Y](g\circ\phi)=\phi_*([X,Y])(g).\end{aligned}$$`)}
<p>A use: for the polar map $\phi(r,\theta)=(r\cos\theta,r\sin\theta)$ the field $r\dd r$ is related to stretching and $\dd\theta$ to turning. In $(r,\theta)$ clearly $[r\dd r,\dd\theta]=0$. So stretching and turning commute, without any further computation.</p>
${quiz([
  ['$X=\\frac{\\partial}{\\partial x}$, $Y=x\\frac{\\partial}{\\partial y}$. Then $[X,Y]=$', ['$0$', '$\\frac{\\partial}{\\partial y}$', '$x\\frac{\\partial}{\\partial x}$'], 1, '$u=(1,0)$, $v=(0,x)$: the second component is $u^1\\,\\partial v^2/\\partial x=1$.'],
  ['$[X,Y](f)=0$ for one function $f$. Does $[X,Y]=0$ follow?', ['Yes', 'No'], 1, 'It must hold for every $f$. See the second worked example.']
])}`
});

chapter({
  id: 'lie-derivative', part: 'Motion', title: 'The Lie derivative', idea: 'Differentiate any tensor along a flow.',
  html: H`
<h1>The Lie derivative</h1>
${refs(['16', '18', '18.1'])}
<p class="lead">To differentiate a vector field we must compare arrows at two different points, and these live in two different tangent spaces. First solution: let the flow of $X$ carry one arrow to the other point.</p>
${fig('lieder')}
${defn('Lie derivative', H`<p>Let $\varphi_t$ be the flow of $X$ and $\Phi$ a tensor field. With $\widetilde\varphi_t$ the induced map that carries tensors from $\varphi_t^{-1}(p)$ to $p$:</p>$$(\Lie_X\Phi)_p=\lim_{t\to0}\frac1t\big[\Phi_p-(\widetilde\varphi_t\Phi)_p\big].$$`)}
${thm('values on functions and on fields', H`<div class="two"><div><p>On functions: $\Lie_Xf=X[f]$</p></div><div><p>On vector fields: $\Lie_XY=[X,Y]$</p></div></div>`)}
${proof(H`<p>$f(\varphi_t(p))-f(p)$ is $0$ at $t=0$, so by Lemma (∗) $f\circ\varphi_t=f+t\,g_t$ with $g_0=Xf$. Put $p(t)=\varphi_t^{-1}(p)$. Then $((\varphi_t)_*Y)_pf=(Yf)_{p(t)}+t\,(Yg_t)_{p(t)}$ and</p>$$\lim_{t\to0}\frac1t\big[Y-(\varphi_t)_*Y\big]_pf=\underbrace{\lim_{t\to0}\frac1t\big[(Yf)_p-(Yf)_{p(t)}\big]}_{X_p(Yf)}-Y_p(Xf)=[X,Y]_pf .$$`, H`Why $\Lie_XY=[X,Y]$`)}
${note(H`<p>We cannot subtract two vectors at different points directly, because one is in $T_qM$ and the other in $T_pM$. There are two solutions:</p><ul><li><b>Lie derivative:</b> carry the vector with the <b>flow</b> of $X$. No extra structure is needed, but the value of $X$ at $p$ alone is not enough; we need $X$ in a neighbourhood.</li><li><b>Covariant derivative:</b> carry the vector by <b>parallel transport</b>. For this we must choose a new structure (a connection). In return, $X_p$ alone is enough.</li></ul>`)}
<h2>Properties</h2>
<ol><li>$\Lie_X$ is linear and $\Lie_X(\Phi\otimes\Omega)=\Lie_X\Phi\otimes\Omega+\Phi\otimes\Lie_X\Omega$.</li><li>It keeps the type $(r,s)$ of the tensor.</li><li>It commutes with contraction.</li><li>$\Lie_{[X,Y]}=[\Lie_X,\Lie_Y]$.</li></ol>
${proof(H`<p><b>1.</b> Add and subtract $\widetilde\varphi_t(\Phi)\otimes\Omega$:</p>$$\lim\frac1t\big[\Phi-\widetilde\varphi_t\Phi\big]\otimes\Omega+\lim\widetilde\varphi_t\Phi\otimes\frac1t\big[\Omega-\widetilde\varphi_t\Omega\big]=\Lie_X\Phi\otimes\Omega+\Phi\otimes\Lie_X\Omega .$$<p><b>4. On functions:</b> $\Lie_X\Lie_Yf-\Lie_Y\Lie_Xf=X[Y[f]]-Y[X[f]]=[X,Y]f$. <b>On fields:</b> $[X,[Y,Z]]-[Y,[X,Z]]=[[X,Y],Z]$, which is the Jacobi identity.</p>`)}
<h2>Forms, metrics and linear maps</h2>
$$(\Lie_X\omega)(X_1,\dots,X_r)=X\big(\omega(X_1,\dots,X_r)\big)-\sum_{i}\omega(X_1,\dots,[X,X_i],\dots,X_r)$$
$$(\Lie_Xg)(Y,Z)=X\,g(Y,Z)-g([X,Y],Z)-g(Y,[X,Z]),\qquad(\Lie_XT)(Y)=[X,TY]-T[X,Y]$$
<p>You do not need to memorize three formulas. Each is the product rule solved for the term you want.</p>
${fig('lieMetric')}
<p class="refs">A field with $\Lie_Xg=0$ is called a Killing field. The name is not in the notebook, but it is the standard one.</p>
${quiz([
  ['$\\Lie_XX=$', ['$X$', '$0$', '$2X$'], 1, '$[X,X]=0$. The flow of $X$ carries $X$ to itself.'],
  ['$\\Lie_{fX}Y$ equals', ['$f\\,\\Lie_XY$', '$f\\,\\Lie_XY-Y[f]\\,X$'], 1, 'This is $[fX,Y]$. The Lie derivative is not linear over functions in $X$.']
].map(q => [q[0].replace(/\\Lie/g, '\\mathcal L'), q[1].map(o => o.replace(/\\Lie/g, '\\mathcal L')), q[2], q[3]]))}`
});
