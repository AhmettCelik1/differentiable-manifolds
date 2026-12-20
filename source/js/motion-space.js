
motionLesson('neighborhoodMotion',{
  title:'A neighborhood contains room to move',
  stages:[
    ['Interior point',H`B_r(${pink('p')})\subset U`,'The dashed circle bounds a ball inside the shaded set.'],
    ['Near the boundary',H`r<1-\|p\|`,'A point closer to the rim may need a smaller radius.'],
    ['On the boundary',H`B_r(p)\not\subset\overline U\quad(r>0)`,'Every positive radius reaches outside the closed disk.']
  ],
  observe:'Openness gives each point its own radius. The dashed outline of the open disk represents excluded points.',
  attempt:'Change the trial radius on the boundary. Then step back to an interior point and compare.',
  parameter:{label:'Trial radius',min:.04,max:.6,value:.24},
  setup(d){
    const v=squareView(d,1.7);
    return (s,t,r)=>{
      const p=s===0?[.32*motionWave(t),0]:s===1?[.35+.57*motionWave(t),0]:[1,0];
      v.begin();v.grid(.5);
      v.circle([0,0],1,{fill:'sea',fa:.36,c:'deep',w:2,dash:s===2?null:[6,5]});
      v.circle(p,s===1?Math.min(r,.78*(1-len(p))):r,{fill:'orange',fa:.19,c:'orange',w:2,dash:[4,4]});
      marker(v,p,'magenta','p');v.end();
    };
  }
});

motionLesson('localMotion',{
  title:'Zoom into a regular point and a crossing',
  stages:[
    ['Magnify the neighborhood',H`(x,y)\mapsto (x/h,y/h)`,'The two windows use the same scale about the origin.'],
    ['Count the branches',H`Y=hX^2`,'The parabola flattens as h decreases. Four branches still meet at the crossing.']
  ],
  observe:'Removing the marked point separates its small neighborhood into two pieces on the left and four on the right.',
  mistake:'The picture suggests a chart. Projection to the first coordinate gives the actual homeomorphism on the parabola.',
  parameter:{label:'Maximum magnification',min:2,max:24,value:12,step:1},
  setup(d){
    const [A,B]=halfViews.map(o=>squareView(d,1.6,o)), out=d.read('$1/h$');
    return (s,t,max)=>{
      const h=1/lerp(1,max,s===0?motionEase(t):1);
      for(const [v,label] of [[A,'Regular arc'],[B,'Crossing']]){
        v.begin();v.grid(.5);
        if(v===A)v.line(curve(x=>[x,h*x*x],-2,2),{c:'blue',w:3});
        else for(const m of [-1,1])v.line([[-2,-2*m],[2,2*m]],{c:m>0?'blue':'orange',w:3});
        marker(v,[0,0],'magenta','p');v.title(label);v.end();
      }
      out.set(num(1/h,1)+'×');
    };
  }
});

motionLesson('transitionMotion',{
  title:'One point in two overlapping sphere charts',
  stages:[
    ['Start in the blue disk',H`${blue('(u,v)')}=(x,y)`,'The first chart forgets z on the upper hemisphere.'],
    ['Lift back to the sphere',H`${pink('p')}=(u,v,\sqrt{1-u^2-v^2})`,'The moving dot recovers the point where x and z are positive.'],
    ['Project to orange coordinates',H`\psi_5^{-1}\psi_1(u,v)=${orange(H`(v,\sqrt{1-u^2-v^2})`)}`,'Chart 5 forgets x. Both pairs of coordinates refer to the same point.']
  ],
  observe:'The transition is a lift followed by a projection. Follow the green dot and compare the two coordinate pairs.',
  attempt:'Change $v$ and repeat the lift. The positive square root comes from the chosen hemisphere.',
  parameter:{label:'$v$',min:-.56,max:.56,value:.24},
  setup(d){
    const v=d.view3({size:1.49,pitch:.42,yaw:.85});
    return (s,t,y)=>{
      const x=.56, z=Math.sqrt(1-x*x-y*y);
      const p=[x,y,z], a=[x,y,0], b=[0,y,z];
      v.begin();sphereSurface(v,{a:.34,wa:.1});
      for(let k=-4;k<=4;k++){
        const u=k/4.5,m=Math.sqrt(1-u*u);
        for(const [project,c] of [[(a,b)=>[a,b,0],'blue'],[(a,b)=>[0,a,b],'orange']]){
          if(c==='orange' && s<2)continue;
          v.line([project(u,-m),project(u,m)],{c,w:1,a:.52,top:true});
          v.line([project(-m,u),project(m,u)],{c,w:1,a:.52,top:true});
        }
      }
      marker(v,a,'blue','(u,v)');
      if(s>=1){v.line([a,p],{...faint,top:true});marker(v,p,'magenta','p');}
      if(s===2){v.line([p,b],{...faint,top:true});marker(v,b,'orange','(v,z)');}
      v.dot(s===0?a:s===1?lerp(a,p,motionEase(t)):lerp(p,b,motionEase(t)),{r:3.5,c:'green'});v.end();
    };
  }
});

motionLesson('smoothMotion',{
  title:'Watch the inverse gain a vertical tangent',
  stages:[
    ['Positive derivative',H`F_a(x)=x^3+ax,\quad ${blue("F'_a(x)")}=3x^2+a`,'Positive a keeps the forward derivative positive.'],
    ['Approach the singular case',H`${orange("(F_a^{-1})'(0)")}=\frac1a\quad(a>0)`,'Reflect the blue curve across the diagonal to obtain the orange inverse.'],
    ['The cubic at zero',H`F_0^{-1}(y)=\sqrt[3]{y}`,'The reflected tangent is vertical and the inverse has no finite derivative.']
  ],
  observe:'Each blue curve defines a homeomorphism. At a = 0 the inverse loses differentiability.',
  parameter:{label:'Initial $a$',min:.12,max:1.4,value:.85},
  setup(d){
    const v=squareView(d,1.65),out=d.read('$a$');
    return (s,t,initial)=>{
      const a=s===0?initial:s===1?initial*(1-motionEase(t)):0;
      const f=x=>x*x*x+a*x;
      v.begin();v.grid(.5);v.line([[-3,-3],[3,3]],faint);
      for(const [c,g] of [['blue',x=>[x,f(x)]],['orange',x=>[f(x),x]]]){
        v.line(curve(g,-1.8,1.8,120),{c,w:3});
        const direction=mul(.75,unit(c==='blue'?[1,a]:[a,1]));
        v.line([mul(-1,direction),direction],{c,w:2,dash:[5,4]});
      }
      marker(v,[0,0],'magenta','0');out.set(num(a,3));v.end();
    };
  }
});

motionLesson('rankMotion',{
  title:'A curve can cross itself at full rank',
  stages:[
    ['Embedding',H`e(t)=(t,\lambda t^2)`,'The x coordinate recovers t continuously. The first component of velocity is 1.'],
    ['Immersion with a double point',H`i(t)=(\sin t,\lambda\sin 2t)`,'Two particles reach the origin with different nonzero velocities.'],
    ['Rank loss at a cusp',H`c'(0)=0,\quad c(t)=(t^2,\lambda t^3)`,'Both particles slow to zero as their parameters converge to zero.']
  ],
  observe:'Injectivity compares distinct parameters. Immersion rank depends on the derivative at a single parameter.',
  attempt:'Change the vertical scale. Positive scaling preserves the coincidences and the ranks.',
  parameter:{label:'Vertical scale $\\lambda$',min:.3,max:1.25,value:.8},
  setup(d){
    const [A,B]=halfViews.map(o=>squareView(d,1.6,o));
    return (s,t,k)=>{
      const F=[x=>[x,k*x*x],x=>[Math.sin(x),k*Math.sin(2*x)],x=>[x*x,k*x*x*x]];
      const df=[x=>[1,2*k*x],x=>[Math.cos(x),2*k*Math.cos(2*x)],x=>[2*x,3*k*x*x]];
      for(const [v,j] of [[A,0],[B,s===2?2:1]]){
        const u=(1-motionWave(t))*.84;
        v.begin();v.grid(.5);v.line(curve(F[j],j===1?-PI:-1.1,j===1?PI:1.1),{c:'deep',w:3});
        for(const [x,c] of [[u,'blue'],[j===1?PI-u:-u,'orange']]){
          marker(v,F[j](x),c);nearArrow(v,F[j](x),mul(.24,df[j](x)),c);
        }
        v.title(['Embedding','Crossing','Cusp'][j]);v.end();
      }
    };
  }
});
