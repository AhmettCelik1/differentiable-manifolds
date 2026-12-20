
motionLesson('pushMotion',{
  title:'From a point on M to a tangent vector on N',
  stages:[
    ['1. Select the source point',H`${pink('p')}=S(0,0)`,'Choose the marked origin of the source chart.'],
    ['2. Attach the tangent plane',H`T_pM=\operatorname{span}(S_x,S_y)`,'The tangent plane has the same first-order slopes as the surface.'],
    ['3. Choose a velocity',H`${blue('v')}=S_x+\tfrac12S_y`,'The blue arrow is the velocity of the blue curve through p.'],
    ['4. Map the base point',H`${pink('F(p)')}=G(0,0)`,'Send the base point and curve to the target surface.'],
    ['5. Compare a secant with the derivative',H`\frac{F(\gamma(h))-F(p)}{h}\longrightarrow ${orange('dF_p(v)')}`,'The gray arrow is the ambient difference quotient. Watch its tip approach the orange derivative.'],
    ['6. Read the target tangent vector',H`${orange('dF_p(v)')}=1.225G_x+\tfrac12G_y\in T_{F(p)}N`,'In coordinates the shear adds 0.45 times the second component to the first.']
  ],
  duration:2.35,
  observe:'The point map fixes where the new arrow starts. The derivative determines its direction and length. The error decreases as the sample on the curve moves toward p.',
  attempt:'Change the quadratic coefficient and replay steps 5 and 6. Compare the secant error while the limiting arrow keeps its direction.',
  mistake:'The ambient difference of two nearby points is a secant. Its scaled limit at the base point is tangent.',
  parameter:{label:'Quadratic coefficient $a$',min:-.6,max:.6,value:.45},
  setup(d){
    const [A,B]=halfViews.map(o=>d.view3({size:1.8,pitch:.45,yaw:.72,...o}));
    const S=(x,y)=>[x,y,.38*(x*x-y*y)], G=(x,y)=>[x,y,.28*(x*x+y*y)+.32*y];
    const p=S(0,0),q=G(0,0),v=[1,.5,0],w=[1.225,.5,.16];
    const err=d.read('Secant error');
    return (s,t,a)=>{
      const gamma=x=>S(x,.5*x), image=x=>G(1.225*x+a*x*x,.5*x);
      const h=lerp(.82,.025,motionEase(t));
      const sec=mul(1/h,sub(image(h),q));
      for(const [V,source] of [[A,true],[B,false]]){
        const base=source?p:q, color=source?'blue':'orange';
        V.begin();V.surface(source?S:G,[-1.25,1.25,20],[-1.25,1.25,20],{a:.62,wa:.22});
        V.title(source?'Source M':'Target N');
        if(source||s>=3)V.dot(base,{c:'magenta',label:source?'p':'F(p)',r:s===0?5+2*motionWave(t):6});
        if(source&&s>=1 || !source&&s>=5)V.plane(base,[1,0,0],[0,1,source?0:.32],.83*(s===1&&source?.2+.8*motionEase(t):1),{fa:.55});
        if(source&&s>=2 || !source&&s>=3)V.line(curve(source?gamma:image,-.92*(source&&s===2?motionEase(t):1),.91*(!source&&s===3?motionEase(t):1)),{c:color,top:true,w:3,a:.63});
        if(source&&s>=2 || !source&&s>=4)nearArrow(V,base,source&&s===2?mul(motionEase(t),v):source?v:w,color,source?'v':'dF(v)');
        if(!source&&s===4){
          V.dot(image(h),{c:'muted',r:4,label:'F(γ(h))'});
          nearArrow(V,q,sec,'muted');
        }
        V.end();
      }
      err.el.hidden=s!==4;err.set(num(len(sub(sec,w)),4));
    };
  }
});

motionLesson('pullMotion',{
  title:'The same measurement travels back through the map',
  stages:[
    ['Move a vector forward',H`F(x,y)=(x+sy,y),\qquad dF(v)=(v_x+sv_y,v_y)`,'Blue arrows show the vector and its image under the shear.'],
    ['Read the target level',H`${orange(H`\omega`)}=dx,\quad \omega(dFv)=v_x+sv_y`,'The orange lines mark constant x on the target. The highlighted line goes through the target tip.'],
    ['Pull the levels back',H`${orange(H`F^*\omega`)}=dx+s\,dy,\quad (F^*\omega)(v)=\omega(dFv)`,'The tilted line in the source maps to the vertical line in the target.']
  ],
  observe:'The same orange value is read at both blue tips. The lines visualize the level sets of linear functionals.',
  parameter:{label:'Shear $s$',min:-1.35,max:1.35,value:.8},
  setup(d){
    const [A,B]=halfViews.map(o=>squareView(d,2.15,o)), read=d.read('Common value');
    return (i,t,s)=>{
      const y=.85*Math.sin(TAU*(i+t)/3), x=.78, shifted=x+s*y;
      for(const V of [A,B]){
        const source=V===A,k=source?s:0;
        V.begin();V.grid(.5);
        if(source?i===2:i>=1){
          for(let c=-3;c<=3;c+=.5)V.line([[c+3*k,-3],[c-3*k,3]],{c:'orange',w:1,a:.35});
          V.line([[shifted+3*k,-3],[shifted-3*k,3]],{c:'orange',w:3});
        }
        nearArrow(V,[0,0],[source?x:shifted,y],'blue',source?'v':'dF(v)');
        V.title(source?'Source':'Target');V.end();
      }
      read.set(num(shifted,3),'orange');
    };
  }
});

motionLesson('secantMotion',{
  title:'Two curves approach the same tangent vector',
  stages:[
    ['Follow two nearby points',H`\gamma_\pm(h)=(h,\pm ah^2)`,'The blue and orange points follow different parabolas through the same base point.'],
    ['Divide the chords by h',H`\frac{\gamma_\pm(h)-\gamma_\pm(0)}{h}=(1,\pm ah)`,'The normalized arrows keep a horizontal component of 1 while the vertical components shrink.'],
    ['Compare the limits',H`\dot\gamma_+(0)=\dot\gamma_-(0)=(1,0)`,'Both curves define the same velocity at the marked point.']
  ],
  observe:'The second-order bending differs. Velocity depends on the first-order term.',
  parameter:{label:'Bending $a$',min:.1,max:1.5,value:.95},
  setup(d){
    const [A,B]=halfViews.map(o=>squareView(d,1.65,o));
    return (s,t,a)=>{
      const h=s===2?0:lerp(.95,.02,motionEase((s+t)/2));
      A.begin();A.grid(.5);
      for(const [sign,c] of [[1,'blue'],[-1,'orange']]){
        A.line(curve(x=>[x,sign*a*x*x],-1.4,1.4),{c,w:2.7});
        const q=[h,sign*a*h*h];A.line([[0,0],q],faint);if(h)marker(A,q,c);
      }
      marker(A,[0,0],'magenta','p');A.title('The actual curves');A.end();
      B.begin();B.grid(.5);
      if(s===2)nearArrow(B,[0,0],[1,0],'green','v');
      else for(const [sign,c] of [[1,'blue'],[-1,'orange']])nearArrow(B,[0,0],[1,sign*a*h],c);
      B.title('Normalized secants');B.end();
    };
  }
});

motionLesson('sphereTangentMotion',{
  title:'Carry a tangent plane around the sphere',
  stages:[
    ['Find the tangent plane',H`T_pS^2=\{v:p\cdot v=0\}`,'The radius is perpendicular to the plane attached to the pink point.'],
    ['Change the base point',H`p(t)\in S^2,\qquad p(t)\cdot\dot p(t)=0`,'Differentiate the constant squared radius to see why the blue velocity stays in the moving plane.']
  ],
  observe:'The sphere’s tangent planes rotate as the base point moves. In the tangent bundle the arrow and its base point belong together.',
  parameter:{label:'Colatitude',min:.4,max:2.65,value:1.1},
  setup(d){
    const v=d.view3({size:1.45,yaw:.65,pitch:.43});
    return (s,t,a)=>{
      const u=(s+t)*PI,p=sph(a,u),east=[-Math.sin(u),Math.cos(u),0],north=cross(p,east);
      v.begin();sphereSurface(v,{a:.68,wa:.17});
      v.line(curve(x=>sph(a,x),0,TAU),{c:'deep',w:2});
      v.plane(p,east,north,.52,{fa:.7,lift:.04});
      nearArrow(v,[0,0,0],p,'orange','p');
      nearArrow(v,p,mul(.65*Math.sin(a),east),'blue','ṗ');marker(v,p,'magenta');
      v.end();
    };
  }
});

motionLesson('surfaceFieldMotion',{
  title:'Particles following a field of tangent arrows',
  stages:[
    ['Assign a tangent vector',H`X(x,y,z)=\omega(-y,x,0)`,'Each blue arrow points east along a circle of latitude.'],
    ['Follow the flow',H`\varphi_t(p)=R_z(\omega t)p`,'Pink particles advance together in angle while staying at their original heights.']
  ],
  observe:'Where a latitude is small, the same angular speed gives a shorter vector. Both poles are fixed points.',
  parameter:{label:'Angular speed $\\omega$',min:-2,max:2,value:1.2},
  setup(d){
    const v=d.view3({size:1.48,yaw:.54,pitch:.39});
    return (s,t,w)=>{
      v.begin();sphereSurface(v,{a:.66,wa:.18});
      for(const a of [.42,.95,1.57,2.2,2.72]){
        v.line(curve(x=>sph(a,x),0,TAU,64),{c:'deep',a:.44,w:1.35});
        for(let i=0;i<8;i++){
          const p=sph(a,i*TAU/8);v.arrow(p,mul(.17*w,[-p[1],p[0],0]),{c:'blue',w:2,top:false,lift:.08});
        }
        for(let j=0;j<3;j++){
          const delta=s===0?0:w*TAU*motionWave(t);
          v.dot(sph(a,j*TAU/3+a+delta),{c:'magenta',r:4.5,top:false,lift:.09});
        }
      }
      v.end();
    };
  }
});

motionLesson('formMotion',{
  title:'Read a covector by crossing its level lines',
  stages:[
    ['Orient the level lines',H`\alpha(x,y)=x\cos\theta+y\sin\theta`,'Orange lines mark constant signed readings.'],
    ['Measure two vectors',H`\alpha(u+v)=\alpha(u)+\alpha(v)`,'Translate the green arrow to the blue tip. Its change in level is independent of where it starts.'],
    ['Find the kernel',H`\ker\alpha=\{w:\alpha(w)=0\}`,'The violet arrow moves along the zero level throughout this stage.']
  ],
  observe:'The sign records the direction in which levels are crossed. Arrows along a level line contribute zero.',
  parameter:{label:'Form angle',min:-180,max:180,step:1,value:25,fmt:n=>n+'°'},
  setup(d){
    const v=squareView(d,2),reading=d.read('Signed reading');
    return (s,t,angle)=>{
      const a=circlePoint(angle*PI/180), n=[-a[1],a[0]];
      const u=mul(1.2,circlePoint(TAU*(s+t)/3)),w=[-.65,.77],q=add(u,w);
      v.begin();v.grid(.5);
      for(let i=-6;i<=6;i++){
        const p=mul(i*.5,a);v.line([sub(p,mul(4,n)),add(p,mul(4,n))],{c:'orange',w:i?1.1:2.4,a:i?.45:.93});
      }
      if(s===2)nearArrow(v,[0,0],mul(1.5*(2*motionWave(t)-1),n),'violet','ker α');
      else nearArrow(v,[0,0],u,'blue','u');
      if(s===1){
        nearArrow(v,u,w,'green','v');nearArrow(v,[0,0],q,'magenta','u+v');
      }
      reading.set(num(s===2?0:dot(a,s===1?q:u),3),'orange');v.end();
    };
  }
});

motionLesson('metricMotion',{
  title:'A metric measures the angle between two moving vectors',
  stages:[
    ['Choose vectors',H`g(u,v)=u^{\mathsf T}Gv,\quad G=\operatorname{diag}(1,\lambda^2)`,'The dashed ellipse represents unit length in this metric.'],
    ['Draw the isometry into Euclidean coordinates',H`L=\operatorname{diag}(1,\lambda),\qquad G=L^{\mathsf T}L`,'Compare the arrows with their vertically scaled images in the right window.'],
    ['Read the angle',H`\cos\angle_g(u,v)=\frac{Lu\cdot Lv}{\|Lu\|\|Lv\|}`,'The Euclidean angle on the right is the metric angle on the left.']
  ],
  observe:'Changing the metric changes the unit circle and can change the angle between the same pair of coordinate arrows.',
  parameter:{label:'Scale $\\lambda$',min:.52,max:1.9,value:1.42},
  setup(d){
    const [A,B]=halfViews.map(o=>squareView(d,2.05,o));
    const value=d.read('Metric angle');
    return (s,t,k)=>{
      const u=[.95,.2],w=circlePoint(.42+1.65*motionWave((s+t)/3));
      const L=([x,y])=>[x,k*y], I=([x,y])=>[x,y/k];
      for(const [v,f,g] of [[A,p=>p,I],[B,L,p=>p]]){
        v.begin();v.grid(.5);
        if(v===A||s>0){
          v.poly(curve(x=>g(circlePoint(x)),0,TAU),{...faint,fill:'sea',fa:.21});
          nearArrow(v,[0,0],f(u),'blue','u');nearArrow(v,[0,0],f(w),'magenta','v');
        }
        v.title(v===A?'Metric G':'Euclidean image');v.end();
      }
      value.set(num(Math.acos(clamp(dot(unit(L(u)),unit(L(w))),-1,1))*180/PI,1)+'°');
    };
  }
});

motionLesson('tensorMotion',{
  title:'Build a tensor product and change its coordinates',
  stages:[
    ['Evaluate the two factors',H`${blue(H`\alpha(u)`)}=u_x,\qquad ${orange(H`\beta(v)`)}=v_y`,'The blue and orange bars show signed readings for each input.'],
    ['Multiply the readings',H`(\alpha\otimes\beta)(u,v)=\alpha(u)\,\beta(v)`,'The area of the shaded rectangle has the magnitude of the product. Its quadrant records the signs.'],
    ['Rotate the basis',H`u'=Q^{\mathsf T}u,\quad \alpha'=Q^{\mathsf T}\alpha,\quad (\alpha')^{\mathsf T}u'=\alpha^{\mathsf T}u`,'The axes rotate. The vectors and the product stay fixed during this stage.']
  ],
  observe:'The tensor product acts on an ordered pair of inputs. A basis change updates both the coordinates and the component arrays.',
  parameter:{label:'First input scale',min:.25,max:1.55,value:1},
  setup(d){
    const [A,B]=halfViews.map(o=>squareView(d,2,o));
    const a=d.read('$\\alpha\\otimes\\beta$ evaluated on $(u,v)$');
    return (s,t,k)=>{
      const x=k*(s===2?.64:Math.cos(TAU*(s+t)/4)),y=s===2?-.78:Math.sin(TAU*(s+t)/4+.6);
      const u=[x,.65],v=[.45,y],theta=s===2?1.4*motionWave(t):0;
      A.begin();A.grid(.5,{axes:false});
      for(const w of [circlePoint(theta),circlePoint(theta+PI/2)])A.line([mul(-2,w),mul(2,w)],faint);
      nearArrow(A,[0,0],u,'blue','u');nearArrow(A,[0,0],v,'orange','v');A.title('Inputs and basis');A.end();
      B.begin();B.grid(.5);
      if(s>=1)B.poly([[0,0],[x,0],[x,y],[0,y]],{c:'magenta',fill:'magenta',fa:.19,w:1.5});
      B.line([[0,0],[x,0]],{c:'blue',w:5});B.line([[0,0],[0,y]],{c:'orange',w:5});
      B.title('Signed product');B.end();a.set(s===0?'—':num(x*y,3),'magenta');
    };
  }
});

motionLesson('flowMotion',{
  title:'Compose flow times and then run backward',
  stages:[
    ['Forward flow',H`\varphi_t(x,y)=(e^tx,e^{-t}y)`,'The initial circle stretches horizontally and contracts vertically.'],
    ['Compose a second flow',H`\varphi_s\circ\varphi_t=\varphi_{s+t}`,'The orange orbit begins at the state reached by the blue flow.'],
    ['Apply the negative time',H`\varphi_{-(s+t)}\circ\varphi_{s+t}=\mathrm{id}`,'Each marked particle returns to its original location.']
  ],
  observe:'All three legs use the same vector field. The sign of elapsed flow time determines which way along the orbit a particle moves.',
  parameter:{label:'Second time $s$',min:-.55,max:.65,value:.34},
  setup(d){
    const v=d.view2({box:[-3.45,3.45,-1.45,1.45]}), out=d.read('Total flow time');
    const initial=range(0,TAU,24).slice(0,-1).map(a=>mul(.82,circlePoint(a)));
    return (i,t,s)=>{
      const u=motionEase(t), time=i===0?.7*u:i===1?.7+s*u:(.7+s)*(1-u);
      const moved=initial.map(([x,y])=>[x*Math.exp(time),y*Math.exp(-time)]);
      v.begin();v.grid(.5);v.poly(initial,faint);
      v.poly(moved,{c:i===0?'blue':i===1?'orange':'green',fill:'sea',fa:.2,w:2.5});
      moved.forEach((p,j)=>v.dot(p,{c:j===2?'magenta':'deep',r:j===2?6:2.8}));
      v.end();out.set(num(time,3));
    };
  }
});
