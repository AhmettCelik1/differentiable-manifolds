/* First page: the whole course built step by step on one surface. */
demo('whole', {
  title: LANG === 'tr' ? 'Yüzeyi keşfet' : 'Explore the surface', say: true, ratio: 0.6,
  setup(d) {
    const S = graphSurface((x, y) => 0.95 * Math.exp(-((x - 0.35) ** 2 + (y + 0.1) ** 2) / 0.45) - 0.35 * Math.exp(-((x + 0.9) ** 2 + (y - 0.6) ** 2) / 0.4));
    const v = d.view3({ size: 1.56, center: [0, 0, -0.1], yaw: 0.9, pitch: 0.5, spin: 0 });
    const tr = LANG === 'tr';
    const names = tr ? ['Nokta kümesi','Topoloji','Haritalar','Teğet düzlem','Vektör alanı','Akış','Paralel taşıma'] :
      ['Point set','Topology','Charts','Tangent plane','Vector field','Flow','Parallel transport'];
    const links = ['topology','topology','charts','tangent','fields','flows','connection'];
    const says = tr ? [
      'Bir nokta kümesiyle başlıyoruz. Hangi noktaların birbirine yakın olduğunu henüz tanımlamadık.',
      'Açık kümeler bir noktanın komşuluklarını belirler. Yüzeyin her küçük parçası düzlemde açık bir kümeye benzer.',
      'Bir harita yüzeydeki noktayı düzlemde iki koordinatla gösterir. Izgaradaki çizgileri izleyin.',
      '$p$ noktasından geçen eğrilerin hız vektörleri $T_pM$ teğet düzlemini oluşturur. Ok, eğrinin o andaki hız yönünü gösterir.',
      'Her noktaya bir teğet vektör atayın. Oklar, o noktadan yola çıkan parçacığın ilk hızını gösterir.',
      'Her parçacık bulunduğu yerdeki oku izler. Akış, başlangıç noktasını $t$ anında ulaşılan noktaya götürür.',
      'Vektörü eğri boyunca paralel taşıyın. Başlangıç noktasına döndüğünde yönündeki değişim yüzeyin eğriliğiyle ilişkilidir.'
    ] : [
      'Start with a set of points. We have yet to define what it means for two points to be near each other.',
      'Open sets determine the neighbourhoods of a point. Each small patch of this surface looks like an open disc.',
      'A chart gives each point in a patch two coordinates. Follow the grid lines down to the plane.',
      'The velocities of curves through $p$ fill the tangent plane $T_pM$. The arrow points along the curve at the moving point.',
      'Assign a tangent vector to every point. Each arrow gives the initial velocity of a particle released there.',
      'Each particle follows the arrow at its current position. The flow takes its starting point to its position at time $t$.',
      'Transport a vector around the loop. The change in direction when it returns is related to the curvature of the surface.'
    ];
    let layer = 4;
    d.controls.innerHTML = `<strong>${tr?'Katmanlar':'Surface layers'}</strong>`;
    const buttons = names.map((name,i) => {
      const b = document.createElement('button');
      b.innerHTML = `<span>0${i+1}</span>${name}`;
      d.controls.append(b);
      b.onclick = () => { layer=i+1; d.time=0; d.dirty=true; sync(); };
      return b;
    });
    const sync = () => {
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i+1===layer));
      d.say(says[layer-1], ` <a href="#${links[layer-1]}">${tr?'Bölümü aç':'Open chapter'} →</a>`);
    };
    sync();
    d.play();
    const tools = d.controls.lastElementChild;
    tools.className = 'scene-tools';
    d.host.querySelector('.body').append(tools);
    const playback=tools.querySelector('[aria-pressed]');
    buttons.forEach((button,i)=>button.addEventListener('click',()=>{playback.hidden=i===0;}));

    const rnd = i => { const x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); };
    const cloud = range(0, 420, 420).map(i => [rnd(i + 1) * 3 - 1.5, rnd(i + 999) * 3 - 1.5]);
    // Sample the surface once. Its geometry stays fixed as the camera turns.
    const mesh=range(-1.5,1.5,30).map(x=>range(-1.5,1.5,30).map(y=>S.at(x,y)));
    const heights=range(0,1,32).map(t=>mix('sea','deep',t*.68));
    const vertex=(i,j)=>mesh[i][j];
    const tint=(i,j)=>heights[Math.round(32*clamp((mesh[Math.floor(i)][Math.floor(j)][2]+.35)/1.3,0,1))];
    const X = p => [-(p[1] + 0.1) * 0.8, (p[0] - 0.35) * 0.8];       // rotation around the hill
    const push = (x, y, a) => add(mul(a[0], S.xu(x, y)), mul(a[1], S.xv(x, y)));
    return t => {
      const k = layer, floor = -1.02;
      v.size = Math.max(1.56, 2.28 * Math.min(d.W,d.H)/d.W);
      v.begin();
      if (k === 1) cloud.forEach(p => v.dot(S.at(...p), { c: 'deep', r: 3, top: false }));
      else {
        v.surface(vertex,[0,30,30],[0,30,30],{paint:tint,a:1,shade:.53,wa:k===3?.1:.32});
        v.text(S.at(-1.44,1.4),'M',{size:19,bold:true,c:'deep'});
      }
      const c = [0.35 + 0.75 * Math.cos(t * 0.5), -0.1 + 0.75 * Math.sin(t * 0.5)];
      if (k === 2) for (const r of [0.15, 0.3, 0.45]) v.line(curve(a => S.at(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)), 0, TAU), { c: 'magenta', w: 2.4 });
      if (k === 3) {
        const a0 = -0.35, a1 = 1.05, b0 = -0.8, b1 = 0.6;
        for (let i = 0; i <= 7; i++) {
          const a = lerp(a0, a1, i / 7), b = lerp(b0, b1, i / 7);
          v.line(curve(s => S.at(a, s), b0, b1, 24), { c: 'blue', w: 1.8 }); v.line(curve(s => S.at(s, b), a0, a1, 24), { c: 'orange', w: 1.8 });
          v.line([[a, b0, floor], [a, b1, floor]], { c: 'blue', w: 1.6 }); v.line([[a0, b, floor], [a1, b, floor]], { c: 'orange', w: 1.6 });
        }
        const q = [0.35 + 0.5 * Math.cos(t * 0.7), -0.1 + 0.5 * Math.sin(t * 0.7)];
        v.line([S.at(...q), [...q, floor]], { c: 'magenta', w: 2, dash: [5, 5], top: true });
        v.dot(S.at(...q), { c: 'magenta', label: 'p' }); v.dot([...q, floor], { c: 'magenta', label: 'coordinates of p', ly: 14 });
      }
      if (k === 4) {
        const p = S.at(...c), n = S.normal(...c), e1 = unit(S.xu(...c)), e2 = cross(n, e1);
        v.plane(p, e1, e2, 0.64, { lift: 0.4, fa: 0.84 });
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>add(p,add(mul(.64*a,e1),mul(.64*b,e2))));
        v.poly(corners,{c:'orange',w:1.5,top:true});
        v.text(corners[0],'T_{p}M',{c:'orange',align:'center',size:18,bold:true});
        v.line(curve(a => S.at(0.35 + 0.75 * Math.cos(a), -0.1 + 0.75 * Math.sin(a)), 0, TAU), { c: 'magenta', w: 2.5, top: true, a: 0.9 });
        v.arrow(p, mul(0.8, unit(push(...c, [-Math.sin(t * 0.5), Math.cos(t * 0.5)]))), { c: 'magenta', w: 3.5, label: 'v' }); v.dot(p, { label: 'p' });
      }
      if (k === 5 || k === 6) for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
        const x = -1.3 + i * 0.325, y = -1.3 + j * 0.325; v.arrow(S.at(x, y), mul(0.24, push(x, y, X([x, y]))), { c: 'blue', w: 1.8, a: k === 6 ? 0.4 : 1, top: false, lift: 0.12 });
      }
      if (k === 5) {
        const a=.8*t, q=[.35+.85*Math.cos(a),-.1+.85*Math.sin(a)], p=S.at(...q);
        v.arrow(p,mul(.75,push(...q,X(q))),{c:'magenta',w:3.6,label:'X_p'});
        v.dot(p,{r:5,label:'p'});
      }
      if (k === 6) for (let i = 0; i < 16; i++) {
        const r = 0.2 + 0.06 * i, a = i * 2.4 + t * 0.8, q = s => [0.35 + r * Math.cos(a - s), -0.1 + r * Math.sin(a - s)];
        v.line(curve(s => S.at(...q(s)), 0, 0.9, 12), { c: 'magenta', w: 2, a: 0.6, lift: 0.1 }); v.dot(S.at(...q(0)), { c: 'magenta', r: 4.5, top: false, lift: 0.2 });
      }
      if (k === 7) {
        const A = range(0, TAU, 240), q = a => [0.35 + 0.62 * Math.cos(a), -0.1 + 0.62 * Math.sin(a)];
        const P = A.map(a => S.at(...q(a))), N = A.map(a => S.normal(...q(a))), w0 = mul(0.55, unit(S.xv(...q(0)))), W = transport(P, N, w0);
        const i = Math.min(240, Math.floor((t * 0.16 % 1.25) * 240));
        v.line(P, { c: 'muted', w: 2, top: true });
        for (let j = 0; j < i; j += 16) v.arrow(P[j], W[j], { c: 'orange', w: 1.8, a: 0.55 });
        v.arrow(P[0], w0, { c: 'blue', w: 3, label: 'start' }); v.arrow(P[i], W[i], { c: 'magenta', w: 3.6, label: i === 240 ? 'end' : '' });
      }
      v.end();
    };
  }
});

// The moving torus of the first page.
// The vector field is X = d/du + 0.7 cos(2u) d/dv, so its integral curves are v = c + 0.35 sin(2u).
// The small arrows follow the flow. The tangent plane travels along the curve with c = 1.35.
WIDGETS.torusFlow = host => {
  host.innerHTML = torus(false, TORUS.wide) + '<canvas aria-hidden="true"></canvas>';
  const canvas = host.querySelector('canvas'), ctx = canvas.getContext('2d'), { R, r, look, at, normal, tangents, screen, wide: box } = TORUS;
  const bend = (c, u) => c + 0.35 * Math.sin(2 * u);                     // the integral curve
  const field = (u, v) => {                                              // unit vector in the direction of X
    const [a, b] = tangents(u, v);
    return unit(add(mul(R + r * Math.cos(v), a), mul(r * 0.7 * Math.cos(2 * u), b)));
  };
  let scale = 1, time = 2.3;
  const px = p => { const [x, y] = screen(p); return [(x - box[0]) * scale, (y - box[1]) * scale]; };
  const line = points => { ctx.beginPath(); points.forEach(p => ctx.lineTo(...px(p))); };
  function arrow(p, w, color, width, head) {                             // from p to p + w
    const [x, y] = px(p), [X, Y] = px(add(p, w)), l = Math.hypot(X - x, Y - y), h = Math.min(head, l * 0.7);
    if (l < 1) return;
    const a = (X - x) / l, b = (Y - y) / l;
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(X - a * h * 0.8, Y - b * h * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X - a * h - b * h * 0.5, Y - b * h + a * h * 0.5); ctx.lineTo(X - a * h + b * h * 0.5, Y - b * h - a * h * 0.5); ctx.fill();
  }
  function draw() {
    const w = host.querySelector('svg').getBoundingClientRect().width, k = Math.min(devicePixelRatio || 1, 2), h = w * box[3] / box[2];
    if (!w) return;
    if (canvas.width !== Math.round(w * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, w, h); scale = w / box[2];
    // the vector field: arrows fade out where the surface turns away from us
    for (let j = 0; j < 9; j++) for (let i = 0; i < 13; i++) {
      const u = TAU * (i + (j % 2) / 2) / 13 + time * 0.22, v = bend(TAU * j / 9, u), seen = dot(normal(u, v), look);
      ctx.globalAlpha = clamp((seen - 0.08) * 3, 0, 0.9);
      if (ctx.globalAlpha > 0.02) arrow(at(u, v), mul(0.21, field(u, v)), '#fff', w * 0.0052, w * 0.024);
    }
    ctx.globalAlpha = 1;
    // the path of p, its tangent plane and the vector X at p
    const u = time * 0.36, v = bend(1.35, u), p = at(u, v), [a, b] = tangents(u, v), q = 0.36;
    const on = (s, t) => add(p, add(mul(s, a), mul(t, b)));
    // the trail: 14 lines on top of each other, each one shorter, so it fades out smoothly behind p
    ctx.globalAlpha = 0.16; ctx.strokeStyle = '#ffc861'; ctx.lineWidth = w * 0.009; ctx.lineCap = 'butt';
    for (let i = 1; i <= 14; i++) { line(range(u - 0.11 * i, u, 40).map(s => at(s, bend(1.35, s)))); ctx.stroke(); }
    ctx.globalAlpha = 0.82; line([on(-q, -q), on(q, -q), on(q, q), on(-q, q)]); ctx.closePath(); ctx.fillStyle = '#ffc861'; ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = '#b9770e'; ctx.lineWidth = w * 0.005; ctx.lineJoin = 'round'; ctx.stroke();
    arrow(p, mul(0.6, field(u, v)), '#222', w * 0.011, w * 0.05);
    ctx.beginPath(); ctx.arc(...px(p), w * 0.0145, 0, TAU); ctx.fillStyle = '#222'; ctx.fill();
  }
  let visible=false, dirty=true;
  const intersection=new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting;
    dirty=true;
  });
  const resize=new ResizeObserver(()=>{dirty=true;});
  intersection.observe(host);
  resize.observe(host);
  live.push({
    destroy(){intersection.disconnect();resize.disconnect();},
    frame(dt){
      if(!visible || document.hidden)return;
      const moving=!calm.matches;
      if(moving)time+=dt;
      if(moving||dirty){draw();dirty=false;}
    }
  });
};

// top of the first page: title, short text, two buttons and the picture
const hero = (title, text, first, notebook) => `<section class="hero"><div><h1><span>${UI.course}</span>${title}</h1><p class="lead">${text}</p>
<div class="btns"><a class="btn main" href="#topology">${first}</a><a class="btn" href="${NOTEBOOKS[LANG]}" target="_blank" rel="noopener">${notebook}</a></div></div><div class="art" data-run="torusFlow"></div></section>`;

// one card for every part of the course
const PART_SIGNS = ['\\tau', '\\psi', 'T_pM', '\\varphi_t', '\\nabla', 'SO(3)'];
const tocHtml = () => {
  const parts = [...new Set(CHAPTERS.slice(1).map(c => c.part))];
  return '<div class="parts-grid">' + parts.map((part, k) => `<div class="card"><span class="sign">$${PART_SIGNS[k]}$</span><h3>${part}</h3>`
    + CHAPTERS.filter(c => c.part === part).map(c => `<p><a href="#${c.id}">${CHAPTERS.indexOf(c)}. ${c.title}</a>${c.idea}</p>`).join('') + '</div>').join('') + '</div>';
};

chapter({
  id: 'home', part: '', title: 'Home',
  get html() { return H`
${hero('Calculus on curved spaces', 'Lecture notes with figures you can move, from a set of points to parallel transport.', 'Start with Chapter 1', 'Read the digital notebook')}
${tocHtml()}
<h2>One surface in seven layers</h2>
<p>Choose a layer to see what each part of the course adds to the same surface.</p>
${fig('whole')}
<h2>How to use these notes</h2>
<p>The chapters follow the digital notebook of the course, with the same order and the same symbols. Under each title you find links to the matching sections of the notebook. Read the short idea first, play with the figure, and only then read the definition.</p>
<p>In the figures <span class="c-x">blue is the first field or direction</span>, <span class="c-y">orange is the second</span>, and <span class="c-m">magenta is the result</span>. You can turn every 3D picture and move the marked points with the mouse.</p>
<h2>The course in six sentences</h2>
<ol>
<li>A <b>topology</b> says what "near" means, and a <b>homeomorphism</b> says when two spaces are the same for topology.</li>
<li>A <b>manifold</b> is near every point the same as $\R^n$. <b>Charts</b> give it coordinates, and smooth <b>transition maps</b> make calculus possible.</li>
<li>The best flat approximation at a point is the <b>tangent space</b>. The best linear approximation of a map is its <b>derivative map</b> $F_*$.</li>
<li><b>Vector fields</b> move points, <b>1-forms</b> measure vectors, and <b>tensors</b> measure several vectors at once.</li>
<li>The <b>Lie bracket</b> measures whether two flows commute. A <b>connection</b> tells us how to differentiate one field along another.</li>
<li><b>Torsion</b> and <b>curvature</b> are the two ways in which this differentiation can differ from flat space, and the <b>Bianchi identities</b> are the rules they must obey.</li>
</ol>
`; }
});
