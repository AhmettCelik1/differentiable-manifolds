/* A lesson is a sequence of mathematical states. Canvas and the equation
   below it receive the same phase, including when the reader seeks. */
const motionWave = x => (1 - Math.cos(TAU * x)) / 2;
const motionEase = x => { const y = clamp(x, 0, 1); return y*y*(3-2*y); };
const motionColor = (name, tex) => '{\\color{' + ({blue:'#357cdb',orange:'#ce6b23',magenta:'#c34477',green:'#258666',violet:'#8761c9'}[name]) + '}' + tex + '}';
const [blue, orange, pink, green, violet] = ['blue','orange','magenta','green','violet'].map(c => tex => motionColor(c,tex));
const circlePoint = t => [Math.cos(t),Math.sin(t)];
const halfViews = [{rect:[0,0,.5,1]},{rect:[.5,0,.5,1]}];
const squareView = (d,r=2,o={}) => d.view2({box:[-r,r,-r,r],...o});
const nearArrow = (view,p,v,c,label) => view.arrow(p,v,{c,label,w:3.5});
const marker = (view,p,c,label) => view.dot(p,{c,label,r:6});
const faint = {c:'muted',dash:[4,5],a:.5,w:1.4};

function motionLesson(id, {title, stages, observe, setup, duration=4, parameter, attempt, mistake, ratio=.55}) {
  demo(id,{
    title, say:true, ratio, motion:true,
    setup(d){
      const phaseCount=stages.length;
      let elapsed=0, last=-1;
      const amount=parameter && d.slider(parameter);
      const draw=setup(d);
      const paint=d.sayBox;
      paint.innerHTML='<p class="motion-observe">'+math(observe)+'</p>'
        + (attempt || mistake ? '<details class="motion-experiment"><summary>Experiment and common mistake</summary>'
          + [attempt,mistake].filter(Boolean).map(t=>'<p>'+math(t)+'</p>').join('')+'</details>' : '');
      const caption=document.createElement('div');
      caption.className='motion-current';
      const transcripts=stages.map(([name,equation,prose])=>math('<strong>'+name+'</strong><span class="motion-equation">$'+equation+'$</span><span>'+prose+'</span>'));
      const timeline=document.createElement('div');
      timeline.className='motion-timeline';
      timeline.innerHTML='<div class="motion-buttons"></div><label><span>Timeline</span><input aria-label="Animation timeline" type="range" min="0" max="'+(phaseCount*1000-1)+'" step="1" value="0"></label><output></output>';
      d.host.querySelector('.body').after(timeline,caption);
      const controls=timeline.firstElementChild, scrub=timeline.querySelector('input'), out=timeline.querySelector('output');
      const button=(text,fn)=>{
        const b=document.createElement('button');
        b.className='btn';b.type='button';b.textContent=text;b.onclick=fn;controls.append(b);return b;
      };
      const play=button('Pause',()=>{d.playing=!d.playing;sync();});
      d.playButton=play;
      d.hasPlay=true;
      d.playing=!calm.matches;
      function sync(){play.textContent=d.playing?'Pause':'Play';play.setAttribute('aria-pressed',String(d.playing));}
      function seek(value){
        elapsed=clamp(value,0,phaseCount-.001);
        d.playing=false;d.dirty=true;sync();
      }
      const restart=button('↺',()=>{elapsed=0;d.time=0;d.dirty=true;});
      restart.title=restart.ariaLabel='Restart animation';
      for(const [label,delta] of [['‹',-1],['›',1]]){
        const step=button(label,()=>seek(phaseCount===1 ? elapsed+delta*.1 : Math.floor(elapsed)+delta));
        step.title=step.ariaLabel=delta<0?'Step backward':'Step forward';
      }
      scrub.oninput=()=>seek(Number(scrub.value)/1000);
      const speed=document.createElement('select');
      speed.ariaLabel='Playback speed';
      for(const n of [.25,.5,1,1.5,2])speed.add(new Option(n+'×',n));
      speed.value='1';speed.onchange=()=>d.speed=+speed.value;controls.append(speed);
      controls.append(motionLayers(d,['pushMotion','sphereTangentMotion','connectionMotion','metricTransportMotion'].includes(id)));
      sync();
      return (_t,dt)=>{
        if(d.playing)elapsed=(elapsed+dt/duration)%phaseCount;
        const stage=Math.floor(elapsed);
        if(stage!==last){
          caption.innerHTML=transcripts[stage];
          out.textContent=(stage+1)+' / '+phaseCount;
          scrub.setAttribute('aria-valuetext', stages[stage][0]);
          last=stage;
        }
        scrub.value=Math.round(elapsed*1000);
        draw(stage,elapsed-stage,amount?.value);
      };
    }
  });
}

function motionLayers(d, hasTangentPlane=false) {
  const layers=document.createElement('details');
  layers.className='motion-layers';
  layers.innerHTML='<summary>Layers</summary>';
  for(const name of ['Labels','Vectors','Grid',...(hasTangentPlane?['Tangent planes']:[])]){
    const label=document.createElement('label'), check=document.createElement('input');
    check.type='checkbox';check.checked=true;
    check.onchange=()=>{d.ctx['hide'+name.replace(' ','')]=!check.checked;d.dirty=true;};
    label.append(check,name);layers.append(label);
  }
  return layers;
}

function addMotionLessons() {
  if(LANG!=='en')return;
  const placements={
    topology:[['Distance gives a topology','neighborhoodMotion']],
    manifolds:[['Proving that a space is a manifold','localMotion']],
    charts:[['Coordinates and coverage','transitionMotion'],['Coordinates and coverage','atlasMotion']],
    smooth:[['A smooth inverse','smoothMotion']],
    maps:[['Its matrix is the Jacobian','pushMotion'],['Pushforward and pullback','pullMotion']],
    immersion:[['The sphere, with the determinant trap','rankMotion']],
    tangent:[['Three descriptions of the same object','secantMotion'],['On a surface','sphereTangentMotion']],
    fields:[['Is the field tangent to the cylinder?','surfaceFieldMotion'],['Covectors and 1-forms','formMotion'],['Dual basis','dualMotion']],
    tensors:[['Types','metricMotion'],['Tensor product','tensorMotion']],
    flows:[['From the flow to the field and back','flowMotion']],
    bracket:[['Computing it','commutatorMotion'],['The bracket is not a tensor','bracketScaleMotion']],
    'lie-derivative':[['Properties','lieMotion']],
    connection:[['Parallel transport','connectionMotion'],['Tensors have a covariant derivative too','metricTransportMotion']],
    curvature:[['Two different defects','torsionMotion'],['Euclidean space has neither','transportLoopMotion']],
    bianchi:[['','cyclicMotion']],
    so3:[['','attitudeMotion'],['','rotationOrderMotion']],
    review:[['Mistakes to avoid','reviewMotion']]
  };
  for(const [id,figures] of Object.entries(placements)){
    const chapter=CHAPTERS.find(c=>c.id===id);
    for(const [heading,figure] of figures){
      const tag='<h2>'+heading+'</h2>';
      if(!heading){
        const index=chapter.html.search(/<h2>|<details|<div class="box/);
        chapter.html=index<0 ? chapter.html+fig(figure) : chapter.html.slice(0,index)+fig(figure)+chapter.html.slice(index);
      }else{
        if(!chapter.html.includes(tag))throw new Error('Missing heading for '+figure);
        chapter.html=chapter.html.replace(tag,tag+fig(figure));
      }
    }
  }
}

// Existing experiments keep their controls. These tracks drive the same
// mathematical slider values the reader can set manually.
function animateExistingFigures() {
  const wave=(lo,hi,phase)=>lerp(lo,hi,motionWave(phase));
  const tracks={
    homeo:(u,d)=>[[0,d.pick.value==='wrap'?1:motionWave(u)],[1,d.pick.value==='wrap'?1.55*Math.sin(TAU*u):1.1]],
    doubling:u=>[[0,1.45*Math.sin(TAU*u)]],
    immersion:u=>[[0,.002+.996*motionWave(u)]],
    curvevel:u=>[[0,1.2*Math.sin(TAU*u)]],
    flow:u=>[[0,1.1*Math.sin(TAU*u)]],
    stereo:(u)=>[[0,2.7*Math.cos(TAU*u)],[1,2.7*Math.sin(TAU*u)]],
    cusp:(u)=>[[0,1.1*Math.cos(TAU*u)]],
    zoom:(u)=>[[0,motionWave(u)]],
    glue:(u)=>[[0,2*motionWave(u)]],
    cylinder:(u)=>[[0,PI*Math.sin(TAU*u)]],
    compat:(u,d)=>[[0,d.pick.value==='half'?wave(.04,.96,u):1.35*Math.sin(TAU*u)]],
    slice:(u)=>[[0,motionWave(u)]],
    jacobian:(u)=>[[0,wave(1,.05,u)]],
    sphereRank:(u)=>[[0,PI*motionWave(u)]],
    fibre:(u,d)=>d.pick.value==='norm'?[[1,PI/2*motionWave(u)],[2,wave(.56,1.35,u)]]:[[0,.99*Math.sin(TAU*u)],[1,PI/2*motionWave(u)]],
    bundle:(u)=>[[0,360*u-180]],
    restrict:(u)=>[[0,TAU*u-PI],[1,.96*Math.cos(TAU*u)]],
    lieder:(u)=>[[0,wave(1.1,.02,u)]],
    flatDiff:(u)=>[[0,wave(1,.03,u)]],
    bracket:(u)=>[[1,Math.min(1,u*1.16)]],
    carry:(u)=>[[2,Math.min(1,u*1.16)]],
    triangle:(u)=>[[2,Math.min(3,u*3.48)]],
    cube:(u)=>[[0,Math.min(6,u*6.96)]],
    so3:(u)=>[[3,motionWave(u)]]
  };
  for(const [id,track] of Object.entries(tracks)){
    const setup=DEMOS[id].setup;
    DEMOS[id].setup=d=>{
      const render=setup(d);
      const ranges=[...d.controls.querySelectorAll('input[type=range]')];
      d.pick=d.controls.querySelector('select');
      if(!d.playButton)d.play();
      else if(!calm.matches && !d.playing)d.playButton.click();
      const {restart,prev,next,scrub}=existingTimeline(d,id==='carry');
      const stop=()=>{if(d.playing)d.playButton.click();};
      let phase=0;
      const assign=(i,x)=>{
        const e=ranges[i];
        if(!e)return;
        e.value=x;
        const out=e.parentElement.querySelector('output');
        if(out){
          const format={
            zoom:v=>'×'+Math.round(40**v),
            bundle:v=>v+'°',
            glue:v=>v<.02?'square':v<.98?'rolling up':v<1.02?'cylinder':v<1.98?'bending':'torus',
            carry:v=>Math.round(v*100)+'%',
            bracket:v=>Math.round(v*100)+'%',
            cube:v=>String(Math.floor(v)),
            so3:v=>Math.round(v*100)+'%'
          };
          out.textContent=format[id]?format[id](Number(e.value)):num(Number(e.value));
        }
      };
      const seek=(value,pause=true)=>{
        if(pause)stop();
        phase=clamp(value,0,1);
        track(phase,d).forEach(([i,x])=>assign(i,x));
        scrub.value=Math.round(phase*1000);
        d.dirty=true;
      };
      restart.onclick=()=>{d.time=0;seek(0,false);};
      prev.onclick=()=>seek(phase-.1);next.onclick=()=>seek(phase+.1);
      scrub.oninput=()=>seek(Number(scrub.value)/1000);
      d.controls.addEventListener('input',stop,true);
      d.controls.addEventListener('click',e=>{
        const button=e.target.closest('button');
        if(button && button!==d.playButton)stop();
      },true);
      d.canvas.addEventListener('pointerdown',e=>{
        if(d.handles.some(h=>{
          const p=h.view.px&&h.where(h.view);
          if(!p)return false;
          return len(sub(h.view.to(p).slice(0,2),[e.offsetX,e.offsetY]))<26;
        }))stop();
      });
      return (t,dt)=>{
        const playing=d.playing;
        if(playing)seek((phase+dt/(id==='glue'?12:8))%1,false);
        // Some experiments have their own autoplay. Only this track should
        // write to the scrubbed controls, while their renderer still runs.
        d.playing=false;
        try{render(t,dt);}
        finally{d.playing=playing;}
      };
    };
  }
}

function existingTimeline(d,plane) {
  const time=document.createElement('div');
  time.className='motion-timeline motion-existing';
  time.innerHTML='<div class="motion-buttons"><button class="btn" type="button" aria-label="Restart animation">↺</button><button class="btn" type="button" aria-label="Step backward">‹</button><button class="btn" type="button" aria-label="Step forward">›</button></div><label><span>Timeline</span><input aria-label="Animation timeline" type="range" min="0" max="1000" value="0"></label>';
  d.host.querySelector('.body').after(time);
  const [restart,prev,next]=time.querySelectorAll('button'), scrub=time.querySelector('input');
  time.firstElementChild.append(motionLayers(d,plane));
  return {restart,prev,next,scrub};
}

// These figures are already functions of time. Their seek controls move the
// same clock used by play, preserving their native parameter and step logic.
function addExistingClockControls() {
  const periods={
    whole:()=>18,
    derivation:()=>TAU,
    lieMetric:()=>TAU/.9,
    covder:()=>TAU/.5,
    twoConn:d=>d.controls.querySelectorAll('select')[1].value==='loop'?1.3/.2:2.6/.55,
    tensorBasis:d=>{
      const [m,n]=d.controls.querySelectorAll('input[type=range]');
      return Number(m.value)*Number(n.value)/.9;
    },
    field:()=>2
  };
  for(const [id,period] of Object.entries(periods)){
    const setup=DEMOS[id].setup;
    DEMOS[id].setup=d=>{
      const render=setup(d);
      const {restart,prev,next,scrub}=existingTimeline(d,id==='whole'||id==='covder');
      const field=id==='field'?d.controls.querySelector('input[type=range]'):null;
      if(field&&!calm.matches)d.playButton.click();
      function current(){
        return field ? (Number(field.value)+1)/2 : (d.time/period(d))%1;
      }
      function seek(value,pause=true){
        if(pause&&d.playing)d.playButton.click();
        const phase=clamp(value,0,.99999);
        if(field){
          const wasPlaying=d.playing;
          field.value=2*phase-1;
          field.dispatchEvent(new Event('input'));
          if(wasPlaying&&!d.playing)d.playButton.click();
        }else d.time=phase*period(d);
        scrub.value=Math.round(phase*1000);
        d.dirty=true;
      }
      restart.onclick=()=>seek(0,false);
      prev.onclick=()=>seek(current()-.1);next.onclick=()=>seek(current()+.1);
      scrub.oninput=()=>seek(Number(scrub.value)/1000);
      return (t,dt)=>{
        if(field && d.playing && Number(field.value)>=.99)seek(0,false);
        render(t,dt);
        scrub.value=Math.round(current()*1000);
      };
    };
  }
}
