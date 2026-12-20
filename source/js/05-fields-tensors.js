/* Chapters 8 and 9: vector fields, 1-forms, tensors */

const FIELDS = {
  rot: ['−y ∂/∂x + x ∂/∂y', (x, y) => [-y, x]], radial: ['x ∂/∂x + y ∂/∂y', (x, y) => [x, y]],
  saddle: ['x ∂/∂x − y ∂/∂y', (x, y) => [x, -y]], shear: ['y ∂/∂x', (x, y) => [y, 0]], ddx: ['∂/∂x', () => [1, 0]]
};
// arrows of a plane field on a grid
function drawField(v, F, { c = 'blue', step = 0.5, k = 0.22, R = 2, a = 1, w = 2 } = {}) {
  for (let x = -R; x <= R + 1e-6; x += step) for (let y = -R; y <= R + 1e-6; y += step) v.arrow([x, y], mul(k, F(x, y)), { c, w, a });
}

// A point on an integral curve and the value of f along that same curve.
demo('field', {
  title: LANG === 'tr' ? 'Bir fonksiyonun alan boyunca değişimi' : 'How a vector field changes a function',
  say: true, ratio: .87, min: 365,
  setup(d) {
    const tr = LANG === 'tr', local = (en, tur) => tr ? tur : en;
    const functions = {
      r: ['f = (x² + y²)/2', (x,y) => (x*x+y*y)/2, (x,y) => [x,y]],
      xy: ['f = xy', (x,y) => x*y, (x,y) => [y,x]],
      x: ['f = x', x => x, () => [1,0]]
    };
    const names = tr ? ['Dönme','Radyal','Eyer','Kayma','Öteleme'] : ['Rotation','Radial','Saddle','Shear','Translation'];
    let p = [1.1,.8], path, values, extent, clock = 0;
    const vector = q => FIELDS[field.value][1](...q);
    const field = d.select({label: 'Field $V$', options: Object.entries(FIELDS).map(([key,[formula]],i)=>[key,names[i]+' · '+formula]), change: rebuild});
    const fn = d.select({label: 'Function $f$', options:Object.entries(functions).map(([key,[s]])=>[key,s]), change:rebuild});
    const time = d.slider({label:local('Flow time $t$','Akış süresi $t$'), min:-1,max:1,value:0,change:v=>{clock=v;pause();}});
    const play = d.play(false);
    const pause = () => { d.playing=false; play.show(); };
    d.button('Start again',()=>{p=[1.1,.8];rebuild();});
    const levels = d.toggle({label:local('Level curves of $f$','Seviye eğrileri'),value:true});
    const grad = d.toggle({label:local('Gradient $\\nabla f$','Gradyan $\\nabla f$'),value:true});
    const heat = d.toggle({label:local('Shade by the sign of $V[f]$','Renkle $V[f]$ işaretini göster')});
    const outputs = ['$p$', '$V_p$', '$f(p)$', '$V[f](p)$'].map(label=>d.read(label));
    const plane = d.view2({box:[], rect:[0,0,1,.73],pad:22});
    const plot = d.view2({box:[],rect:[0,.73,1,.27],pad:20});
    function rebuild() {
      pause(); clock=0; time.value=0;
      const f = functions[fn.value][1];
      path = [...flowLine(vector,p,-1,100).reverse(), ...flowLine(vector,p,1,100).slice(1)];
      values = path.map(q=>f(...q));
      extent = Math.max(2.2,...path.map(q=>Math.max(...q.map(Math.abs)))) * 1.12;
      d.dirty = true;
    }
    rebuild();
    const move = q => {p=q.map(x=>clamp(x,-2,2)); rebuild();};
    d.handle(plane,()=>path[Math.round(time.value*100)+100],q=>move(plane.from(q)));
    d.canvas.tabIndex=0;
    d.canvas.addEventListener('keydown',e=>{
      const step = {ArrowUp:[0,.1],ArrowDown:[0,-.1],ArrowLeft:[-.1,0],ArrowRight:[.1,0]}[e.key];
      if(step){e.preventDefault();move(add(p,step));}
    });
    d.canvas.addEventListener('pointerdown',e=>{
      if(!plane.px)return;
      const r=d.canvas.getBoundingClientRect(), q=[e.clientX-r.left,e.clientY-r.top];
      if(plane.inside(q) && len(sub(q,plane.to(path[Math.round(time.value*100)+100])))>26) move(plane.from(q));
    });
    // Contours are exact for each of the three functions, including both branches of xy = c.
    function contour(c, active, R) {
      const style = {c:'deep',a:active ? .85 : .23,w:active?2:1,dash:active?[5,4]:null};
      if(fn.value==='r') plane.circle([0,0],Math.sqrt(Math.max(0,2*c)),style);
      else if(fn.value==='x') plane.line([[c,-R],[c,R]],style);
      else if(Math.abs(c)<1e-7) {
        plane.line([[-R,0],[R,0]],style); plane.line([[0,-R],[0,R]],style);
      } else for(const sign of [-1,1]) plane.line(curve(t=>[sign*t,sign*c/t],Math.abs(c)/R,R,120),style);
    }
    return (_,dt) => {
      if(d.playing) {
        if(clock>=1)clock=-1;
        clock=Math.min(1,clock+dt*.35);
        time.value=clock;
        if(clock===1)pause();
      }
      const i=Math.round(time.value*100)+100, q=path[i], V=vector(q), G=functions[fn.value][2](...q);
      const rate=dot(V,G), f=values[i], R=extent, step=R>3.5?1:.5;
      plane.box=[-R,R,-R,R]; plane.begin();
      if(heat.value){
        const gradient=functions[fn.value][2], ctx=d.ctx, w=7;
        for(let x=0;x<d.W;x+=w)for(let y=0;y<plane.px[3];y+=w){
          const point=plane.from([x+w/2,y+w/2]);
          const value=dot(vector(point),gradient(...point));
          ctx.fillStyle=color(value>0?'orange':'blue',.32*Math.tanh(Math.abs(value)/2));
          ctx.fillRect(x,y,w,w);
        }
      }
      plane.grid(step*2);
      if(levels.value){
        const interval=fn.value==='x'?step:R*R/12;
        for(let j=fn.value==='r'?1:-12;j<=12;j++)contour(j*interval,false,3*R);
        contour(f,true,3*R);
      }
      const limit=Math.ceil(Math.max(d.W,d.H)/(2*plane.s*step))*step;
      drawField(plane,FIELDS[field.value][1],{R:limit,step,k:.42*step/R,a:.64,w:1.65});
      plane.line(path,{c:'magenta',w:3,a:.65});
      plane.dot(p,{r:5,c:'magenta',hollow:true});
      const scale=Math.min(.55,.42*R/Math.max(.1,len(V),len(G)));
      if(grad.value)plane.arrow(q,mul(scale,G),{c:'orange',w:3.5,label:'∇f',ly:9});
      plane.arrow(q,mul(scale,V),{c:'blue',w:4,label:'V',ly:-9});
      plane.dot(q,{c:'magenta',r:7}); plane.end();
      // The plot has independent horizontal and vertical scales.
      const top=.73*d.H, mid=(Math.min(...values)+Math.max(...values))/2;
      const height=Math.max(.5,Math.max(...values)-mid)*1.3;
      const point=(t,y)=>[26+(t+1)*(d.W-52)/2, top+(d.H-top)*(.55-.32*(y-mid)/height)];
      const ctx=d.ctx;
      ctx.save();ctx.beginPath();ctx.rect(0,top,d.W,d.H-top);ctx.clip();
      ctx.fillStyle=color('panel');ctx.fillRect(0,top,d.W,d.H-top);
      richText(ctx,'f(γ(t))',14,15+top,{size:15,bold:true,c:'magenta'});
      for(const t of range(-1,1,16))strokePath(ctx,[[point(t,0)[0],top],[point(t,0)[0],d.H]],{c:'line',w:1,a:.5});
      for(const k of range(0,1,5))strokePath(ctx,[[0,top+k*(d.H-top)],[d.W,top+k*(d.H-top)]],{c:'line',w:1,a:.5});
      for(const t of [-1,0,1]) {
        const x=point(t,0)[0];
        strokePath(ctx,[[x,top+27],[x,d.H-18]],{c:'line',w:1});
        richText(ctx,String(t),x,d.H-10,{size:13,align:'center'});
      }
      richText(ctx,'t',d.W-12,d.H-10,{size:14});
      strokePath(ctx,values.map((y,j)=>point(j/100-1,y)),{c:'magenta',w:2.5});
      const at=time.value, marker=point(at,f);
      strokePath(ctx,[marker,[marker[0],d.H-19]],{c:'muted',dash:[4,4],w:1});
      strokePath(ctx,[-.36,.36].map(h=>point(at+h,f+h*rate)),{c:'blue',w:2.5});
      pixelDot(ctx,marker,{c:'magenta',r:5});ctx.restore();
      outputs[0].set(vecText(q));outputs[1].set(vecText(V),'blue');
      outputs[2].set(num(f),'magenta');outputs[3].set(num(rate),'blue');
      const constant = values.every(v=>Math.abs(v-f)<1e-7);
      const message=constant ? local('The path stays on one level of $f$, so the graph is flat.', 'Yol aynı seviyede kalıyor. Bu yüzden grafik yatay.')
        : Math.abs(rate)<1e-7 ? local('The slope is zero at this instant.', 'Bu anda eğim sıfır.')
        : rate>0 ? local('The value of $f$ is increasing.', '$f$ değeri artıyor.') : local('The value of $f$ is decreasing.', '$f$ değeri azalıyor.');
      d.say(local('Move the pink point or use the arrow keys. Press Play to follow the field. The blue tangent below has slope ', 'Pembe noktayı sürükleyin veya yön tuşlarını kullanın. Alanı izlemek için Oynat’a basın. Alttaki mavi teğetin eğimi '),
        '$V[f]=\\nabla f\\cdot V$. ',message,heat.value ? local(' Orange shading marks positive rates, blue shading negative rates.', ' Turuncu bölgede türev pozitif, mavi bölgede negatiftir.') : '');
    };
  }
});

demo('restrict', {
  title: 'Restricting a field of $\\R^3$ to the cylinder', say: true, ratio: 0.58,
  setup(d) {
    const tr = LANG==='tr';
    const v=d.view3({size:2.15,yaw:-.6,pitch:.34});
    const angle=d.slider({label:tr?'Silindirde açı':'Angle on cylinder', min:-3.14,max:3.14,value:.53});
    const height=d.slider({label:'$z$',min:-1.2,max:1.2,value:.95});
    const arrows=d.toggle({label:tr?'Alanı göster':'Show surrounding field',value:true});
    const normalOnly=d.toggle({label:'Show only the part that sticks out of the surface'});
    d.button(tr?'Teğet örnek':'Tangent example',()=>{angle.value=.6;height.value=0;});
    d.button(tr?'Normal örnek':'Normal example',()=>{angle.value=0;height.value=1;});
    const val=d.read('$V_p$'), test=d.read('$V_p\\cdot N$');
    const at=(a,z)=>[Math.cos(a),Math.sin(a),z];
    const field=([x,y,z])=>[x*z*z,x*y*z,y*y];
    return ()=>{
      const p=at(angle.value,height.value), N=at(angle.value,0), V=field(p);
      const m=dot(V,N), vn=mul(m,N), vt=sub(V,vn), k=.64;
      v.begin();
      v.surface(at,[0,TAU,40],[-1.2,1.2,12],{a:.68,wa:.15});
      if(arrows.value)for(let i=0;i<16;i++) for(let j=-3;j<=3;j++){
        const a=i*TAU/16,q=at(a,j*.36),n=at(a,0),f=field(q);
        v.arrow(q,mul(.34,normalOnly.value?mul(dot(f,n),n):f),{c:'deep',w:1.6,a:.5,top:false,lift:.08});
      }
      if(!normalOnly.value){
        if(len(vt)>.02)v.arrow(p,mul(k,vt),{c:'blue',w:4,label:'V_T'});
        if(len(vt)>.02 && len(vn)>.02){
          v.line([add(p,mul(k,vt)),add(p,mul(k,V)),add(p,mul(k,vn))],{top:true,c:'muted',dash:[5,4]});
          v.arrow(p,mul(k,V),{c:'ink',w:3,label:'V'});
        }
      }
      if(len(vn)>.02)v.arrow(p,mul(k,vn),{c:'magenta',w:4,label:'V_N'});
      v.dot(p,{label:'p',r:6,ly:16}); v.end();
      val.set(vecText(V)); test.set(num(m,4),Math.abs(m)<1e-8?'green':'magenta');
      d.say(tr?'Mavi bileşen yüzeye teğettir. Pembe bileşen yüzeye diktir. ':'Blue is tangent to the cylinder. Pink is normal to it. ',
        '$V_N=(V_p\\cdot N)N$, $V_T=V_p-V_N$. ',
        Math.abs(m)<1e-8 ? (tr?'Bu noktada normal bileşen sıfırdır.':'At this point the normal component vanishes.') :
        (tr?'Bu noktada alan silindire teğet değildir.':'Here the field points out of the tangent plane.'));
    };
  }
});
demo('oneform', {
  title: 'Reading a 1-form from its level lines', say: true, ratio: 0.6,
  try: ['Drag the tip of $v$ along one of the lines. The value does not change.', 'Set $\\omega=dx$ with the button. It reads off the first component.', 'Make $\\omega$ bigger: the lines come <b>closer</b>, so the arrow crosses more of them.'],
  setup(d) {
    const a = d.slider({ label: '$a$ in $\\omega=a\\,dx+b\\,dy$', min: -2, max: 2, value: 1.2, step: 0.1 }), b = d.slider({ label: '$b$', min: -2, max: 2, value: 0.8, step: 0.1 });
    d.button('$\\omega=dx$', () => { a.value = 1; b.value = 0; }); d.button('$\\omega=dy$', () => { a.value = 0; b.value = 1; });
    d.button(localize('Move into the kernel','Çekirdeğe taşı'),()=>{
      const e=[-b.value,a.value];if(len(e))w=mul(1.8,unit(e));
    });
    const o1 = d.read('$v$'), o2 = d.read('$\\omega(v)=a\\,v^1+b\\,v^2$'), v = d.view2({ box: [-3.2, 3.2, -2.4, 2.4] }); let w = [1.6, 1.2];
    d.handle(v, () => w, q => { w = v.from(q); });
    d.say('The lines are $\\omega=\\dots,-1,0,1,2,\\dots$ The arrow starts on the line $0$. The line at its tip is the number $\\omega(v)$.');
    return () => {
      const A = a.value, B = b.value, n = A * A + B * B, val = A * w[0] + B * w[1]; v.begin(); v.grid(1);
      if(n>0){
        const normal=mul(val/n,[A,B]);
        v.line([w,normal],{c:'magenta',w:1.8,dash:[5,4]});
        v.dot(normal,{c:'magenta',r:4});
      }
      d.say(n===0 ? localize('The zero form sends every vector to zero. Its kernel is the entire plane.', 'Sıfır formu her vektörü sıfıra gönderir. Çekirdeği tüm düzlemdir.') :
        localize('The heavy line is the kernel. Move the tip parallel to it and the reading stays fixed. The pink point has the same signed level as the tip.', 'Kalın doğru çekirdektir. Ucu bu doğruya paralel taşıyınca ölçüm değişmez. Pembe nokta ile okun ucu aynı seviyededir.'));
      if (n > 1e-3) for (let k = -18; k <= 18; k++) { const c = mul(k / n, [A, B]), t = mul(8 / Math.sqrt(n), [-B, A]); const hit = k > Math.min(0, val) - 1e-9 && k < Math.max(0, val) + 1e-9 && k !== 0; v.line([sub(c, t), add(c, t)], { c: k === 0 ? 'ink' : hit ? 'magenta' : 'deep', w: k === 0 ? 2.6 : hit ? 2.8 : 1.3, a: k === 0 || hit ? 1 : 0.55 }); if (len(c) < 3) v.text(add(c, mul(0.16, t)), String(k), { align: 'center', size: 15, c: hit ? 'magenta' : 'muted' }); }
      v.arrow([0, 0], w, { c: 'blue', w: 4.5, label: 'v' }); v.dot(w, { c: 'blue', r: 5 }); v.end(); o1.set(vecText(w)); o2.set(num(val), 'magenta');
    };
  }
});

demo('dual', {
  title: 'Basis and dual basis', say: true, ratio: 0.62,
  try: ['Make $E_1$ longer. The lines of $\\omega_1$ move apart, so $\\omega_1(E_1)$ stays $1$.', 'Turn only $E_2$. Then $\\omega_1$ changes, although $E_1$ did not move!'],
  setup(d) {
    const v = d.view2({ box: [-2.8, 2.8, -2, 2] }), which = d.select({ label: 'Show the lines of', options: [['1', 'ω₁'], ['2', 'ω₂'], ['both', 'both']], value: '1' });
    const o = d.read('Matrix $\\omega_i(E_j)$'), o1 = d.read('$\\omega_1$'), o2 = d.read('$\\omega_2$'), o3 = d.read('$v=\\omega_1(v)E_1+\\omega_2(v)E_2$'); let E1 = [1.2, 0.2], E2 = [0.5, 1.1], w = [1.9, 1.5];
    d.button('Standard basis', () => { E1 = [1, 0]; E2 = [0, 1]; });
    d.handle(v, () => E1, q => { E1 = v.from(q); }); d.handle(v, () => E2, q => { E2 = v.from(q); }); d.handle(v, () => w, q => { w = v.from(q); });
    d.say('$\\omega_1$ must give $1$ on $E_1$ and $0$ on $E_2$. So its zero line runs along $E_2$ and its line $1$ passes through the tip of $E_1$.');
    return () => {
      const D = E1[0]*E2[1]-E1[1]*E2[0];
      if(Math.abs(D)<1e-7){
        v.begin(); v.grid(1);
        v.arrow([0,0],E1,{c:'blue',label:'E₁'});
        v.arrow([0,0],E2,{c:'orange',label:'E₂'}); v.end();
        o.set(LANG==='tr'?'Lineer bağımlı':'Linearly dependent','magenta');
        [o1,o2,o3].forEach(output=>output.set('—'));
        return;
      }
      const f1 = [E2[1] / D, -E2[0] / D], f2 = [-E1[1] / D, E1[0] / D]; v.begin(); v.grid(1);
      for (const [f, c, s] of [[f1, 'blue', '1'], [f2, 'orange', '2']]) if (which.value === s || which.value === 'both') { const n = dot(f, f); for (let k = -8; k <= 8; k++) { const q = mul(k / n, f), t = mul(7 / Math.sqrt(n), [-f[1], f[0]]); v.line([sub(q, t), add(q, t)], { c, w: k === 0 ? 2.6 : 1.4, a: k === 0 ? 1 : 0.55 }); if (Math.abs(k) < 3 && (n<18||k===0)) v.text(add(q, mul(-0.2, t)), 'ω' + '₁₂'[s - 1] + '=' + k, { size: 14, c, align: 'center' }); } }
      const c1 = dot(f1, w), c2 = dot(f2, w); v.line([mul(c1, E1), w, mul(c2, E2)], { c: 'muted', w: 1.8, dash: [6, 5] });
      v.arrow([0, 0], E1, { c: 'blue', w: 4.5, label: 'E₁' }); v.arrow([0, 0], E2, { c: 'orange', w: 4.5, label: 'E₂' }); v.arrow([0, 0], w, { c: 'magenta', w: 3.5, label: 'v' }); v.end();
      o.set(`[${num(dot(f1, E1), 0)} ${num(dot(f1, E2), 0)}; ${num(dot(f2, E1), 0)} ${num(dot(f2, E2), 0)}]`); o1.set(`${num(f1[0])} dx + ${num(f1[1])} dy`); o2.set(`${num(f2[0])} dx + ${num(f2[1])} dy`); o3.set(`${num(c1)} E₁ + ${num(c2)} E₂`);
    };
  }
});

chapter({
  id: 'fields', part: 'Vectors', title: 'Vector fields and 1-forms', idea: 'Arrows at every point, and the linear machines that measure them.',
  html: H`
<h1>Vector fields and 1-forms</h1>
${refs(['10', '17.6'], '§19.2 (fields), §32 (1-forms)')}
<p class="lead">A vector field assigns a velocity to each point. Follow that velocity and watch how a function changes. A 1-form measures the vector and returns a number.</p>
${fig('field')}
${defn('vector field', H`<p>A differentiable map $X:M\to TM=\coprod_pT_pM$ with $X_p\in T_pM$. In coordinates $V=\sum_iv^i\,\dd{x_i}$ with smooth functions $v^i$. The set of all fields is $\vf$. It acts on functions by</p>$$V[f]=\sum_iv^i\,\pd{f}{x_i},\qquad (V[f])(p)=V_p[f].$$`)}
${ex('From motion to a derivative', H`<p>For rotation $V=(-y,x)$ and $f=(x^2+y^2)/2$, the two products cancel. Switch to the radial field at the same point. The gradient now points along the velocity, so $V[f]=x^2+y^2$. For the saddle field try $f=xy$. Which quantity stays constant?</p>`)}
<h2>Is the field tangent to the cylinder?</h2>
<p>In example 10.2 of the lecture notes the field $V=(xz^2,xyz,y^2)$ is evaluated on $x^2+y^2=1$. Its dot product with the unit normal $N=(x,y,0)$ is $x^2z^2+xy^2z$. Compare the two presets. A field along the cylinder must be tangent everywhere to define a field on it.</p>
${fig('restrict')}
<h2>Covectors and 1-forms</h2>
${defn('dual space, covector, 1-form', H`<p>A <b>covector</b> is a linear map $\omega_p:T_pM\to\R$. All of them form the <b>dual</b> or <b>cotangent space</b> $T_p^*M$. A <b>1-form</b> gives smoothly one covector at every point: $\omega=\sum a_i(x)\,dx_i$.</p>`)}
${fig('oneform')}
${note(H`<p>A vector is an <b>arrow</b>. A nonzero 1-form at a point can be pictured as equally spaced <b>parallel lines</b> (planes in three dimensions). The signed level at the tip gives $\omega(v)$, including fractions between lines. When the 1-form gets bigger, the lines get closer. So drawing a 1-form as an arrow is misleading.</p><p>Do not think of $dx$ as "a small increase of $x$". $dx$ is a machine: it takes a vector and returns its first component. $dx(v)=v[x]=v^1$.</p>`)}
<p>The coordinate 1-forms satisfy $dx_i(X)=X[x_i]$ and $dx_i\big(\dd{x_j}\big)=\delta_{ij}$. Any function $f$ gives a 1-form $df$ with $df(X)=X[f]$.</p>
<h2>Dual basis</h2>
${defn('dual basis', H`<p>For a basis $\{E_1,\dots,E_n\}$ of $T_pM$ there is exactly one basis $\{\omega_1,\dots,\omega_n\}$ of $T_p^*M$ with $\omega_i(E_j)=\delta_{ij}$. Then $\omega=\sum_i\omega(E_i)\,\omega_i$.</p>`)}
${fig('dual')}
${ex(H`the dual of the standard basis of $\R^3$`, H`<p>A linear map has the form $f_i=a_{i1}x+a_{i2}y+a_{i3}z$. From $f_1(e_1)=1$, $f_1(e_2)=0$, $f_1(e_3)=0$ we get $a_{11}=1$, $a_{12}=0$, $a_{13}=0$, so $f_1=x$. In the same way $f_2=y$, $f_3=z$. The dual basis is $\{x,y,z\}$.</p>`)}
${warn(H`<p>The dual basis is a basis for the space of <b>linear functions</b>, not for the real numbers that they produce. Example: $g(a,b)=Aa+Bb$ is $g=Af_1+Bf_2$.</p>`)}
${quiz([
  ['$\\omega=3dx-dy$ and $v=(2,1)$. What is $\\omega(v)$?', ['$5$', '$7$', '$(6,-1)$'], 0, '$3\\cdot2-1=5$. The answer is a number, not a vector.'],
  ['$V=x\\frac{\\partial}{\\partial x}+y\\frac{\\partial}{\\partial y}$, $f=xy$. Then $V[f]=$', ['$xy$', '$2xy$', '$x+y$'], 1, '$x\\cdot y+y\\cdot x=2xy$.']
])}`
});

/* ================= Chapter 9: tensors ================= */

demo('bilinear', {
  title: 'Fill one slot of a tensor, and a 1-form is left', say: true, ratio: 0.62,
  try: ['Choose the last one, $|v|\\,|w|$. The level lines bend, so it is not linear and <b>not a tensor</b>.', 'For the determinant push $v$ parallel to $w$: the area and the value stay the same.'],
  setup(d) {
    const T = { dot: ['Inner product v₁w₁ + v₂w₂', (v, w) => dot(v, w)], det: ['Determinant v₁w₂ − v₂w₁', (v, w) => v[0] * w[1] - v[1] * w[0]], prod: ['α⊗β with α = dx, β = dy', (v, w) => v[0] * w[1]], bad: ['|v| · |w|', (v, w) => len(v) * len(w)] };
    const k = d.select({ label: 'Machine $T(v,w)$', options: Object.entries(T).map(([a, b]) => [a, b[0]]) }), o = d.read('$T(v,w)$'), o2 = d.read('$T(v+u,w)$'), o3 = d.read('$T(v,w)+T(u,w)$');
    const V = d.view2({ box: [-3, 3, -2.2, 2.2] }); let v = [1.1, 1.3], w = [1.6, -0.3], u = [-1.3, 0.5];
    d.handle(V, () => v, q => { v = V.from(q); }); d.handle(V, () => w, q => { w = V.from(q); }); d.handle(V, () => u, q => { u = V.from(q); });
    return () => {
      const f = T[k.value][1], val = f(v, w), l = f(add(v, u), w), r = val + f(u, w), ok = Math.abs(l - r) < 1e-6; const radius=Math.max(2.6,...add(v,u).map(x=>Math.abs(x)+.4));
      V.box=[-radius,radius,-radius,radius];V.begin(); V.grid(1);
      for (let c = -12; c <= 12; c++) {     // level lines of v -> T(v, w)
        if (k.value === 'bad') { if (c > 0 && len(w) > .05) V.circle([0, 0], c / len(w), { c: 'deep', w: 1.4, a: 0.6 }); continue; }
        const g = [f([1, 0], w), f([0, 1], w)], n = dot(g, g); if (n < 1e-3) break; const q = mul(c / n, g), t = mul(8 / Math.sqrt(n), [-g[1], g[0]]); V.line([sub(q, t), add(q, t)], { c: 'deep', w: c === 0 ? 2.6 : 1.4, a: c === 0 ? 0.9 : 0.5 }); if (len(q) < 2.6 && c!==0) V.text(q, String(c), { c: 'muted', size: 14, align: 'center' });
      }
      if (k.value === 'det') V.poly([[0, 0], w, add(v, w), v], { fill: 'magenta', fa: 0.2, c: 'magenta', w: 1.5 });
      V.line([v, add(v, u), u], { c: 'muted', w: 1.6, dash: [5, 5] }); V.arrow([0, 0], u, { c: 'green', w: 3, label: 'u' }); V.arrow([0, 0], add(v, u), { c: 'muted', w: 2.5, label: 'v + u' }); V.arrow([0, 0], w, { c: 'orange', w: 4.5, label: 'w' }); V.arrow([0, 0], v, { c: 'blue', w: 4.5, label: 'v' }); V.end();
      o.set(num(val)); o2.set(num(l), ok ? 'green' : 'magenta'); o3.set(num(r), ok ? 'green' : 'magenta');
      d.say(k.value==='bad' && ok ? localize('These vectors happen to give equality. Try opposite vectors of equal length and a nonzero second argument.', 'Bu seçimde eşitlik sağlandı. Eşit uzunlukta zıt vektörleri ve sıfırdan farklı bir ikinci girişi deneyin.') : k.value === 'bad' ? '$T(v+u,w)\\ne T(v,w)+T(u,w)$. This takes two vectors and gives a number, but it is <b>not bilinear</b>.' : 'Keep $w$ fixed. The lines show $T(\\,\\cdot\\,,w)$: straight and equally spaced, exactly a 1-form. This is what "linear in each slot" looks like.');
    };
  }
});

demo('tensorBasis', {
  title: 'The basis of $V_1\\otimes V_2$ is a table', say: true, ratio: 0.56,
  try: ['Change $m$ and $n$. The number of cells is the dimension.'],
  setup(d) {
    const m = d.slider({ label: '$m=\\dim V_1$', min: 1, max: 5, step: 1, value: 2, fmt: String }), n = d.slider({ label: '$n=\\dim V_2$', min: 1, max: 5, step: 1, value: 3, fmt: String }), o = d.read('$\\dim(V_1\\otimes V_2)=m\\cdot n$'); d.play(); const v = d.view2({ box: [0, 10, 0, 5.8], pad: 8 }), sub1 = i => '₁₂₃₄₅'[i];
    const step=dir=>{
      if(d.playing)d.playButton.click();
      const count=m.value*n.value;
      d.time=((Math.floor(d.time*.9+1e-6)+dir+count)%count)/.9;
    };
    d.button(localize('Previous cell','Önceki hücre'),()=>step(-1));
    d.button(localize('Next cell','Sonraki hücre'),()=>step(1));
    return t => {
      const M = m.value, N = n.value, hot = Math.floor(d.time * 0.9+1e-6) % (M * N), I = Math.floor(hot / N), J = hot % N, W = 8.6 / N, K = 4.7 / M; v.begin();
      for (let j = 0; j < N; j++) v.text([1.3 + W * (j + .5), 5.35], 'β' + sub1(j), { align: 'center', bold: true, c: 'orange', size: 19 });
      for (let i = 0; i < M; i++) { v.text([0.6, 5 - K * (i + .5)], 'α' + sub1(i), { align: 'center', bold: true, c: 'blue', size: 19 }); for (let j = 0; j < N; j++) { const on = i === I && j === J, x = 1.3 + W * j, y = 5 - K * i; v.poly([[x + .05, y - .05], [x + W - .05, y - .05], [x + W - .05, y - K + .05], [x + .05, y - K + .05]], { fill: on ? 'magenta' : 'bg', fa: on ? 0.28 : 1, c: on ? 'magenta' : 'line', w: on ? 3 : 1.5 }); v.text([x + W / 2, y - K / 2 + (K > .85 ? .18 : 0)], `α${sub1(i)}⊗β${sub1(j)}`, { align: 'center', size: Math.min(17, W*v.s/4.5) }); if (K > .85 && K*v.s>34) v.text([x + W / 2, y - K / 2 - .25], on ? '1' : '0', { align: 'center', size: 15, c: on ? 'magenta' : 'muted' }); } }
      v.end(); o.set(`${M} · ${N} = ${M * N}`); d.say(`$(\\alpha_i\\otimes\\beta_j)(\\alpha_${I + 1}^*,\\beta_${J + 1}^*)=\\delta_{i${I + 1}}\\,\\delta_{j${J + 1}}$: `, 'this is the small number in each cell. Only one cell answers $1$. This is why the cells are linearly independent.');
    };
  }
});

chapter({
  id: 'tensors', part: 'Vectors', title: 'Tensors', idea: 'Machines with several slots, linear in each slot.',
  html: H`
<h1>Tensors</h1>
${refs(['11', '17.7'], '§33')}
<p class="lead">A 1-form takes one vector. A tensor may take several vectors and covectors. The only rule: it must be linear in each slot when the other slots are kept fixed.</p>
${fig('bilinear')}
${defn('r-linear function, tensor', H`<p>$L:V_1\times\dots\times V_r\to\R$ is <b>$r$-linear</b> if for every slot $i$</p>$$L(\dots,a\alpha_i+b\beta_i,\dots)=a\,L(\dots,\alpha_i,\dots)+b\,L(\dots,\beta_i,\dots).$$<p>Such an $L$ is a <b>tensor of order $r$</b>. They form the vector space $L(V_1,\dots,V_r;\R)=V_1^*\otimes\dots\otimes V_r^*$.</p>`)}
${warn(H`<p>Only the $i$-th slot changes. In the second term all other entries stay $\alpha_j$. Writing $b\,L(\beta_1,\beta_2,\dots,\beta_r)$ is wrong.</p>`)}
<h2>Types</h2>
<div class="scroll"><table><tr><th>Type $(r,s)$</th><th>Input</th><th>Name</th><th>Examples</th></tr>
<tr><td>$(1,0)$</td><td>one vector</td><td>covector, covariant of order 1</td><td>$dx_i$, $df$</td></tr>
<tr><td>$(0,1)$</td><td>one covector</td><td>vector, <b>contra</b>variant of order 1</td><td>$v(\alpha):=\alpha(v)$</td></tr>
<tr><td>$(2,0)$</td><td>two vectors</td><td>covariant of order 2</td><td>inner product, metric $g$</td></tr>
<tr><td>$(n,0)$</td><td>$n$ vectors</td><td>covariant of order $n$</td><td>determinant</td></tr>
<tr><td>$(2,1)$</td><td>two vectors, gives a vector</td><td>mixed</td><td>torsion $T(X,Y)$</td></tr>
<tr><td>$(3,1)$</td><td>three vectors, gives a vector</td><td>mixed</td><td>curvature $R(X,Y)Z$</td></tr></table></div>
<p class="refs">The lecture notes count covariant slots first: $T^r_s(V)=T^r(V^*)\otimes T_s(V)$. Some books write the pair the other way round.</p>
${note(H`<p>If you mix up <b>covariant and contravariant</b>, look at the input: if the input is a <b>vector</b>, it is covariant; if the input is a <b>covector</b>, it is contravariant. Why is a vector itself a tensor? Because $v(\alpha):=\alpha(v)$ is a linear machine that takes a covector and returns a number ($V\cong V^{**}$).</p><p>A machine that "takes vectors and returns a vector" can be changed into a machine that returns a number: apply a covector to the result. This is why $R(X,Y)Z$ has type $(3,1)$.</p>`)}
<h2>Tensor product</h2>
${defn('tensor product', H`$$(f\otimes g)(\alpha_1,\dots,\alpha_n,\beta_1,\dots,\beta_m)=f(\alpha_1,\dots,\alpha_n)\;g(\beta_1,\dots,\beta_m)$$<p>Give the first vectors to $f$, the rest to $g$, and multiply the two numbers.</p>`)}
<p>Example: $\alpha(x,y)=x$, $\beta(x,y)=y$, $v=(1,2)$, $w=(3,4)$. Then $(\alpha\otimes\beta)(v,w)=1\cdot4=4$ but $(\beta\otimes\alpha)(v,w)=2\cdot3=6$. The order matters.</p>
<p>Rules: $(f_1+f_2)\otimes f_3=f_1\otimes f_3+f_2\otimes f_3$, the same on the right side, $f_1\otimes(f_2\otimes f_3)=(f_1\otimes f_2)\otimes f_3$, and $\lambda(f_1\otimes f_2)=(\lambda f_1)\otimes f_2=f_1\otimes(\lambda f_2)$.</p>
${proof(H`<p>Write $\alpha,\beta,\gamma$ for the groups of vectors.</p><p>Right sum: $f_1(\alpha)[f_2(\beta)+f_3(\beta)]=f_1(\alpha)f_2(\beta)+f_1(\alpha)f_3(\beta)$.</p><p>Associative: $f_1(\alpha)[f_2(\beta)f_3(\gamma)]=[f_1(\alpha)f_2(\beta)]f_3(\gamma)$.</p><p>Scalar: $\lambda f_1(\alpha)f_2(\beta)=[\lambda f_1(\alpha)]f_2(\beta)=f_1(\alpha)[\lambda f_2(\beta)]$.</p><p>All three are rules for real numbers.</p>`, 'Proof of the rules (homework)')}
${fig('tensorBasis')}
${thm(H`basis of $V_1\otimes V_2$`, H`<p>If $\{\alpha_1,\dots,\alpha_m\}$ is a basis of $V_1$ and $\{\beta_1,\dots,\beta_n\}$ a basis of $V_2$, then $\{\alpha_i\otimes\beta_j\}$ is a basis of $V_1\otimes V_2$, and $\dim(V_1\otimes V_2)=m\cdot n$.</p>`)}
${proof(H`<p><b>Independent.</b> Let $\sum\lambda_{ij}\,\alpha_i\otimes\beta_j=0$. Apply it to $(\alpha_k^*,\beta_l^*)$:</p>$$\sum_{i,j}\lambda_{ij}\,\delta_{ik}\,\delta_{jl}=\lambda_{kl}=0\quad\text{for all }k,l.$$<p><b>Spans.</b> For $\alpha=\sum a_i\alpha_i^*$ and $\beta=\sum b_j\beta_j^*$ bilinearity gives $L(\alpha,\beta)=\sum a_ib_j\,L(\alpha_i^*,\beta_j^*)$. But $(\alpha_i\otimes\beta_j)(\alpha,\beta)=a_ib_j$. So with $\lambda_{ij}=L(\alpha_i^*,\beta_j^*)$ we have $L=\sum\lambda_{ij}\,\alpha_i\otimes\beta_j$.</p>`)}
${quiz([
  ['What is the dimension of $V^*\\otimes V^*\\otimes V$ when $\\dim V=3$?', ['$9$', '$27$', '$6$'], 1, 'Dimensions multiply: $3\\cdot3\\cdot3$.'],
  ['The determinant of $n$ vectors in $\\R^n$ is a tensor of type', ['$(n,0)$', '$(0,n)$', '$(1,1)$'], 0, 'It takes $n$ vectors and is linear in each of them.']
])}`
});
