/* Chapter 16: derivatives on SO(3). Chapter 17: review */

demo('so3', {
  title: 'A small turn before $R_1$ is a turned small turn after $R_1$', say: true, ratio: 0.56,
  try: ['Change the angle of $R_1$. The axis $\\varepsilon$ turns with it.', 'Switch to the second case. Now $\\varepsilon=\\omega$ for every $R_1$.'],
  setup(d) {
    const k = d.select({ label: 'Disturb', options: [['0', 'R₀: the derivative ∂R₂/∂R₀'], ['1', 'R₁: the derivative ∂R₂/∂R₁']] }), a = d.slider({ label: 'Angle of $R_1$ (about the $z$ axis)', min: -PI, max: PI, value: 1.2, fmt: deg }), w = d.slider({ label: 'Size of the disturbance $|\\omega|$', min: 0, max: 0.9, value: 0.45 }), tl = d.slider({ label: 'Direction of $\\omega$', min: 0, max: TAU, value: 2.4, fmt: deg }); d.play(); const o1 = d.read('$\\omega$'), o2 = d.read('$\\varepsilon$'), o3 = d.read('$|\\exp(\\hat\\varepsilon)R_2-R_2^+|$');
    const phase=d.slider({label:localize('Fraction of the turn','Dönme oranı'),min:0,max:1,value:1,step:.01,fmt:x=>Math.round(x*100)+'%',change:x=>{
      if(d.playing)d.playButton.click();d.time=Math.acos(1-2*x)/2;
    }});
    d.button(localize('Full turn applied','Tam değişim'),()=>{if(d.playing)d.playButton.click();d.time=PI/2;phase.value=1;});
    const A = d.view3({ size: 1.5, rect: [0, 0, 0.5, 1], yaw: 0.6, pitch: 0.4 }), B = d.view3({ size: 1.5, rect: [0.5, 0, 0.5, 1], yaw: 0.6, pitch: 0.4 }), E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ax = unit([0.3, 1, 0.5]);
    // One sphere with three axes: faint = before (f), strong = after (g),
    // magenta arcs = the turn by the rotation vector r, magenta arrow = its axis.
    function drawFrames(V, f, g, r, axis, name, title) {
      V.begin();
      sphereSurface(V, { a: 0.35, wa: 0.1 });
      E.forEach((e, i) => {
        const c = ['blue', 'orange', 'green'][i];
        V.arrow([0, 0, 0], f(e), { c, w: 2.5, a: 0.4 });
        V.arrow([0, 0, 0], g(e), { c, w: 4.5 });
        V.line(curve(x => len(r) < 1e-9 ? f(e) : rotate(f(e), unit(r), x * len(r)), 0, 1, 12), { c: 'magenta', w: 2, top: true });
      });
      if(len(r)>1e-8)V.arrow([0, 0, 0], mul(1.25, axis), { c: 'magenta', w: 3.5, label: name });
      V.title(title);
      V.end();
    }
    return t => {
      if(d.playing)phase.value=(1-Math.cos(t*2))/2;
      const z = [0, 0, 1], R0 = v => rotate(v, ax, 0.6), R1 = v => rotate(v, z, a.value), s = w.value*phase.value, dir = unit([Math.cos(tl.value), Math.sin(tl.value), 0.5]), om = mul(s, dir), ex = (u, v) => len(u) < 1e-9 ? v : rotate(v, unit(u), len(u)), first = k.value === '0', ep = first ? R1(om) : om;
      const left = first ? R0 : R1, plus = first ? v => R1(ex(om, R0(v))) : v => ex(om, R1(R0(v))), err = Math.hypot(...E.map(e => len(sub(ex(ep, R1(R0(e))), plus(e)))));
      // left picture: the disturbed rotation; right picture: the product R₂ = R₁R₀
      const leftTitle = first ? 'R₀ before and after the small turn' : 'R₁ before and after the small turn';
      drawFrames(A, left, v => ex(om, left(v)), om, dir, 'ω', leftTitle);
      B.yaw = A.yaw; B.pitch = A.pitch;   // both pictures turn together
      drawFrames(B, v => R1(R0(v)), plus, ep, first ? R1(dir) : dir, 'ε', 'R₂ = R₁R₀ and the new R₂');
      o1.set(vecText(om)); o2.set(vecText(ep), 'magenta'); o3.set(num(err, 6), 'green');
      d.say(first ? '$R_2^+=R_1\\exp(\\hat\\omega)R_0=\\exp\\big((R_1\\omega)^\\wedge\\big)R_2$. The same small turn, seen after $R_1$, has the axis $\\varepsilon=R_1\\omega$. So $\\dfrac{\\partial R_2}{\\partial R_0}=R_1$.' : '$R_2^+=\\exp(\\hat\\omega)R_1R_0=\\exp(\\hat\\omega)R_2$. The small turn is already on the outside, so $\\varepsilon=\\omega$ and $\\dfrac{\\partial R_2}{\\partial R_1}=I$.');
    };
  }
});

chapter({
  id: 'so3', part: 'Extra', title: 'Derivatives on SO(3)', idea: 'The derivative map at work on a Lie group: rotations.',
  html: H`
<h1>Derivatives on SO(3)</h1>
${refs(['5'])}
<p class="lead">$SO(3)$ is a 3-dimensional manifold whose points are rotations. You cannot add a small number to a rotation, the sum is not a rotation. You multiply by a small rotation $\exp(\hat\omega)$, where $\omega\in\R^3$ represents a tangent vector at the identity via the skew matrix $\hat\omega$.</p>
<p>Follow a single axis. The faint frame shows the original orientation, the solid frame the changed one. The magenta arrow marks the rotation axis. Compare both panels after changing $R_1$.</p>
${fig('so3')}
<p>The error readout is the Frobenius norm of the difference of the two rotation matrices. A zero reading means that all three output basis vectors agree to the displayed precision.</p>
${ex(H`$\partial R_2/\partial R_0$ for $R_2=R_1R_0$`, H`<ol><li><b>Disturb the input</b> from the left: $R_0^+=\exp(\hat\omega)R_0$, so $R_2^+=R_1\exp(\hat\omega)R_0$.</li><li><b>Define the output change:</b> $R_2^+=\exp(\hat\varepsilon)R_2$.</li><li><b>Solve:</b> $\exp(\hat\varepsilon)=R_1\exp(\hat\omega)R_0(R_1R_0)^{-1}=R_1\exp(\hat\omega)R_1^{-1}$.</li><li><b>Adjoint identity:</b> $R_1\exp(\hat\omega)R_1^{-1}=\exp\big((\Ad_{R_1}\omega)^\wedge\big)$, so $\varepsilon=\Ad_{R_1}\omega$ for small perturbations, where the exponential is injective.</li><li>For $SO(3)$, $\Ad_R=R$. Hence</li></ol>$$\pd{R_2}{R_0}=\pd{\varepsilon}{\omega}\Big|_{\omega=0}=R_1 .$$`)}
${ex(H`$\partial R_2/\partial R_1$`, H`<p>$R_2^+=\exp(\hat\omega_1)R_1R_0=\exp(\hat\omega_1)R_2$. So $\varepsilon=\omega_1$ and $\pd{R_2}{R_1}=I$.</p>`)}
<p>In the language of Chapter 5: the derivative of a map between manifolds is the derivative of the <b>output tangent coordinates</b> with respect to the <b>input tangent coordinates</b>.</p>
${note(H`<p>$\hat\omega$ (or $[\omega]_\times$) is the skew-symmetric matrix of the vector $\omega$: $\hat\omega v=\omega\times v$. $\exp(\hat\omega)$ is the rotation about the axis $\omega$ by the angle $|\omega|$. So the tangent space is flat like $\R^3$, and $\exp$ leads from this flat space to the set of rotations.</p><p>Do not mix left and right multiplication: the results ($R_1$ and $I$) look like this because we disturb <b>from the left</b>.</p>`)}
${warn(H`<p>Write the hats. It is $R_2^+=\exp(\hat\varepsilon)R_2$ and $R_1\exp(\hat\omega)=\exp\big((\Ad_{R_1}\omega)^\wedge\big)R_1$. The exponential needs a matrix, not a vector.</p>`)}`
});

/* ---------- review cards ---------- */
let CARDS = [
  ['Define a topology on $X$.', H`$\emptyset,X\in\tau$; any union of open sets is open; any <b>finite</b> intersection of open sets is open.`],
  ['Define a homeomorphism.', 'One-to-one, onto, continuous, and the inverse is continuous.'],
  ['Define a topological $n$-manifold.', H`Hausdorff; every point has an open neighbourhood homeomorphic to an open subset of $\E^n$; covered by countably many of them.`],
  ['Define a differentiable manifold.', H`A topological manifold with an atlas whose transition maps $\psi_\beta^{-1}\circ\psi_\alpha$ are all $C^\infty$ in both directions.`],
  ['Define the derivative map and show it is linear.', H`$F_*(v_p)[g]=v_p[g\circ F]$. Linear, because $(av+bw)[g\circ F]=a\,v[g\circ F]+b\,w[g\circ F]$.`],
  ['Immersion, submersion, embedding?', H`Rank $J=m$ everywhere; rank $J=n$ everywhere; immersion that is a homeomorphism onto its image.`],
  ['Define a tangent vector in two ways.', H`Velocity: $\alpha'(0)f=\frac{d}{dt}f(\alpha(t))|_0$. Algebraic: a linear map $v_p:C^\infty(M,\R)\to\R$ with the Leibniz rule.`],
  ['Give a basis of $V_1\\otimes V_2$ and its dimension.', H`$\{\alpha_i\otimes\beta_j\}$, dimension $m\cdot n$.`],
  ['State the local formula of $[X,Y]$.', H`$[X,Y]=\sum_{i,j}\big(u^j\pd{v^i}{x_j}-v^j\pd{u^i}{x_j}\big)\dd{x_i}$.`],
  ['State the Jacobi identity.', H`$[X,[Y,Z]]+[Y,[Z,X]]+[Z,[X,Y]]=0$.`],
  ['Define a 1-parameter group. What is $\\varphi_t^{-1}$?', H`$\varphi_0=\text{id}$, $\varphi_s\circ\varphi_t=\varphi_{s+t}$. The inverse is $\varphi_{-t}$.`],
  ['Define the Lie derivative. What is it on $f$ and on $Y$?', H`$\Lie_X\Phi=\lim\frac1t[\Phi-\widetilde\varphi_t\Phi]$; $\Lie_Xf=X[f]$, $\Lie_XY=[X,Y]$.`],
  ['State the four rules of an affine connection.', H`Additive in $X$, additive in $Y$, $\n_{fX}Y=f\n_XY$, $\n_X(fY)=X[f]Y+f\n_XY$.`],
  ['Define $T$ and $R$.', H`$T(X,Y)=\n_XY-\n_YX-[X,Y]$, $\ R(X,Y)Z=\n_X\n_YZ-\n_Y\n_XZ-\n_{[X,Y]}Z$.`],
  ['State both Bianchi identities ($T=0$).', H`$R(X,Y)Z+R(Y,Z)X+R(Z,X)Y=0$ and $(\n_XR)(Y,Z)+(\n_YR)(Z,X)+(\n_ZR)(X,Y)=0$.`]
];
WIDGETS.cards = h => {
  let i = 0, open = false; h.className = 'box thm';
  const show = () => { h.innerHTML = `<p>${i + 1} / ${CARDS.length}</p><h3 style="margin-top:0">${math(CARDS[i][0])}</h3><div style="min-height:92px">${open ? `<p>${math(CARDS[i][1])}</p>` : ''}</div><div class="btns"><button class="btn main" type="button" data-a="flip">${open ? T('Hide the answer') : T('Show the answer')}</button> <button class="btn" type="button" data-a="prev">${UI.back}</button> <button class="btn" type="button" data-a="next">${UI.next}</button></div>`; };
  h.onclick = e => { const a = e.target.dataset.a; if (!a) return; if (a === 'flip') open = !open; else { i = (i + (a === 'next' ? 1 : CARDS.length - 1)) % CARDS.length; open = false; } show(); h.querySelector(`[data-a="${a}"]`).focus(); }; show();
};

chapter({
  id: 'review', part: 'Extra', title: 'Review for the exam', idea: 'Question cards, all formulas on one page, and the mistakes to avoid.',
  html: H`
<h1>Review for the exam</h1>
${refs(['13', '14', '17'])}
<p class="lead">Answer each card aloud or on paper before you open it.</p>
<div data-run="cards"></div>
<h2>All formulas</h2>
<div class="scroll"><table><tr><th>Object</th><th>Formula</th><th>Chapter</th></tr>
<tr><td>Transition map</td><td>$\phi_{\alpha\beta}=\psi_\beta^{-1}\circ\psi_\alpha$</td><td><a href="#smooth">4</a></td></tr>
<tr><td>Map in charts</td><td>$G=\varphi\circ F\circ\psi^{-1}$</td><td><a href="#maps">5</a></td></tr>
<tr><td>Derivative map</td><td>$F_*(v_p)[g]=v_p[g\circ F]$, matrix $\big[\pd{f_j}{x_i}\big]_{n\times m}$</td><td><a href="#maps">5</a></td></tr>
<tr><td>Codimension, fibre</td><td>$n-m$ for an immersion; fibres of a submersion have dimension $m-n$</td><td><a href="#immersion">6</a></td></tr>
<tr><td>Tangent vector</td><td>$\alpha'(0)=\sum x_i'(0)\,\dd{x_i}|_p$</td><td><a href="#tangent">7</a></td></tr>
<tr><td>Dual basis</td><td>$\omega_i(E_j)=\delta_{ij}$, $\ \omega=\sum\omega(E_i)\,\omega_i$</td><td><a href="#fields">8</a></td></tr>
<tr><td>Tensor product</td><td>$(f\otimes g)(\alpha,\beta)=f(\alpha)\,g(\beta)$</td><td><a href="#tensors">9</a></td></tr>
<tr><td>Field of a flow</td><td>$X_pf=\frac{d}{dt}f(\varphi_t(p))|_{t=0}$, $\ (\varphi_s)_*X_p=X_{\varphi_s(p)}$</td><td><a href="#flows">10</a></td></tr>
<tr><td>Lie bracket</td><td>$[X,Y]=\lim_{t\to0}\frac1t[Y-(\varphi_t)_*Y]$</td><td><a href="#bracket">11</a></td></tr>
<tr><td>Bracket with functions</td><td>$[fX,gY]=fg[X,Y]+fX[g]Y-gY[f]X$</td><td><a href="#bracket">11</a></td></tr>
<tr><td>Lie derivative</td><td>$\Lie_{[X,Y]}=[\Lie_X,\Lie_Y]$</td><td><a href="#lie-derivative">12</a></td></tr>
<tr><td>Torsion, curvature</td><td>$\n_XY-\n_YX-[X,Y]$, $\ \n_X\n_YZ-\n_Y\n_XZ-\n_{[X,Y]}Z$</td><td><a href="#curvature">14</a></td></tr></table></div>
<h2>Mistakes to avoid</h2>
<p>These are easy to make. Read the left column, say what is wrong, then look at the right column.</p>
<div class="scroll"><table><tr><th>Wrong</th><th>Right</th></tr>
<tr><td>Every open subset of $M$ is homeomorphic to $\E^n$</td><td>Every <b>point</b> has an open neighbourhood homeomorphic to an open subset of $\E^n$</td></tr>
<tr><td>Hausdorff definition without $A_p\cap A_q=\emptyset$</td><td>This condition is the whole point</td></tr>
<tr><td>$u=\sqrt x$ for $x(u,v)=(u^2,u^3,v)$</td><td>$u=\sqrt[3]{y}$</td></tr>
<tr><td>$u=\arctan(y/x)$ on the whole chart</td><td>$u=2\arctan\frac{y}{1+x}$</td></tr>
<tr><td>Submersion needs $n\ge m$</td><td>$m\ge n$</td></tr>
<tr><td>The helix lies on a sphere, codimension 1</td><td>It lies on a cylinder, codimension $3-1=2$</td></tr>
<tr><td>$\sin\theta\cos\theta\ne0$, so rank 2</td><td>It is $0$ at $\theta=\pi/2$; use all three minors</td></tr>
<tr><td>$\alpha'(0)f=\sum x_i(0)\,\partial f/\partial x_i$</td><td>$\sum x_i'(0)\,\partial f/\partial x_i$</td></tr>
<tr><td>$[X,Y](fg)=[X,Y](f)\,g-f\,[X,Y](g)$</td><td>The sign is $+$</td></tr>
<tr><td>$\widetilde X(g)=X(g\circ\phi)$</td><td>$\widetilde X(g)\circ\phi=X(g\circ\phi)$</td></tr>
<tr><td>Plane at $(1,2,5)$: $-2x-4y+z=0$</td><td>$-2x-4y+z+5=0$ (the first is for vectors)</td></tr>
<tr><td>The Lie bracket is an affine connection</td><td>It fails $\n_{fX}Y=f\n_XY$</td></tr></table></div>
<h2>Questions to practise</h2>
<ul><li>Show that the cylinder is a differentiable manifold with two charts. <a href="#smooth">Chapter 4</a></li><li>Show that the sphere parametrization is an immersion. <a href="#immersion">Chapter 6</a></li><li>The qualification question on the paraboloid, parts a, b, c. <a href="#tangent">Chapter 7</a></li><li>Find the dual of the standard basis of $\R^3$. <a href="#fields">Chapter 8</a></li><li>Show that $\E^n$ is torsion-free and flat. <a href="#curvature">Chapter 14</a></li><li>State and prove the Bianchi identity. <a href="#bianchi">Chapter 15</a></li></ul>`
});
