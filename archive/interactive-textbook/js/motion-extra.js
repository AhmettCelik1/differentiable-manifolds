
motionLesson('atlasMotion',{
  title:'Two stereographic charts cover the whole sphere',
  stages:[
    ['Project from the north pole',H`(u_N,v_N)=\frac{(x,y)}{1-z}`,'The blue ray hits the equatorial plane. The northern chart excludes its own pole.'],
    ['Project the same point from the south pole',H`(u_S,v_S)=\frac{(x,y)}{1+z}`,'The orange ray gives the second chart and is defined at the north pole.'],
    ['Change coordinates on the overlap',H`(u_S,v_S)=\frac{(u_N,v_N)}{u_N^2+v_N^2}`,'The two projected points lie on the same ray from the origin. Their radii multiply to one.']
  ],
  observe:'A large radius in one chart corresponds to a small radius in the other. The coordinate change is planar inversion away from the origin.',
  attempt:'Put the point on the equator. Both projections agree there. Moving north sends the blue point farther from the origin.',
  parameter:{label:'Height $z$',min:-.82,max:.82,value:.64},
  setup(d){
    const v=d.view3({size:1.93,pitch:.47,yaw:.66}),o=d.read('$r_N r_S$');
    const N=[0,0,1],S=[0,0,-1],O=[0,0,0];
    return (i,t,z)=>{
      const a=TAU*(i+t)/3,r=Math.sqrt(1-z*z),p=[r*Math.cos(a),r*Math.sin(a),z];
      const n=[p[0]/(1-z),p[1]/(1-z),0],s=[p[0]/(1+z),p[1]/(1+z),0];
      v.size=1.43+.8*Math.max(len(n),len(s));
      v.begin();sphereSurface(v,{a:.63,wa:.14});
      v.poly([[-3,-3,0],[3,-3,0],[3,3,0],[-3,3,0]],{fill:'land',fa:.3,c:'muted',w:1,a:.5,lift:-9});   // the plane of both charts
      if(!v.ctx.hideGrid)for(const q of range(-3,3,12)){
        v.line([[q,-3,0],[q,3,0]],{c:'muted',w:.75,a:.32});
        v.line([[-3,q,0],[3,q,0]],{c:'muted',w:.75,a:.32});
      }
      if(i!==1){v.line([N,n],{c:'blue',w:2.3,top:true});marker(v,n,'blue','(u_N,v_N)');}
      if(i>=1){v.line([S,s],{c:'orange',w:2.3,top:true});marker(v,s,'orange','(u_S,v_S)');}
      if(i===2)v.line([O,len(n)>len(s)?n:s],{top:true,c:'muted',w:1.8,dash:[3,4]});
      marker(v,N,'blue','N');marker(v,S,'orange','S');marker(v,p,'magenta','p');v.end();
      o.el.hidden=i!==2;o.set(num(len(n)*len(s),3),'green');
    };
  }
});

motionLesson('dualMotion',{
  title:'The dual basis reads components in a skew grid',
  stages:[
    ['Choose a skew basis',H`e_1=(1,0),\quad e_2=(s,1)`,'An orange change in e₂ carries the grid and the decomposition with it.'],
    ['Find the first dual form',H`\omega^1=dx-s\,dy,\qquad \omega^1(e_2)=0`,'Blue level lines run parallel to e₂. Moving along orange leaves the blue reading fixed.'],
    ['Find the second dual form',H`\omega^2=dy,\qquad \omega^i(e_j)=\delta^i_j`,'Orange level lines run parallel to e₁. Both values give the coordinates of the pink vector in the skew basis.']
  ],
  observe:'A covector is determined by its values on the basis vectors. For a skew basis, the dual form’s level lines usually differ from those of the corresponding Euclidean dot product with a basis vector.',
  attempt:'Change the shear. The pink vector remains fixed while its first component changes.',
  parameter:{label:'Basis shear $s$',min:-1.1,max:1.1,value:.72},
  setup(d){
    const v=squareView(d,1.85), o=d.read('Dual readings'), p=[.82,.76], O=[0,0];
    return (i,t,base)=>{
      const s=base+.3*Math.sin(TAU*(i+t)/3), a=p[0]-s*p[1], b=p[1];
      v.begin();v.grid(.5);
      if(i>=1)for(const x of range(-2,2,8))v.line([[x-2*s,-2],[x+2*s,2]],{c:'blue',w:1,a:.4});
      if(i===2)for(const y of range(-2,2,8))v.line([[-2,y],[2,y]],{c:'orange',w:1,a:.4});
      nearArrow(v,O,[1,0],'blue','e₁');nearArrow(v,O,[s,1],'orange','e₂');
      v.line([O,[a,0],p],{c:'magenta',dash:[5,4],w:2});
      nearArrow(v,O,p,'magenta','v');v.end();
      o.set(vecText([a,b],3));
    };
  }
});

motionLesson('transportLoopMotion',{
  title:'Transport around a spherical triangle and compare with the plane',
  stages:[
    ['Travel from A to B',H`\nabla_{\dot\gamma}W=0`,'The orange arrow stays at a fixed angle to the great-circle direction.'],
    ['Travel from B to C',H`W_C=R_{BC}W_B`,'On each great-circle side, ordinary rotation about its normal gives the transported vector.'],
    ['Return to A',H`\Delta\vartheta=K\,\mathrm{Area}=\mathrm{Area}\quad(K=1)`,'At the north pole, the arriving orange arrow and initial blue arrow separate by the spherical angle at A.']
  ],
  observe:'The comparison closes the path on both surfaces. On the unit sphere the holonomy equals the area of the right triangle in radians. The plane on the right gives zero turning.',
  attempt:'Change the longitude gap. The spherical triangle has right angles at B and C, so its area equals the longitude gap.',
  parameter:{label:'Longitude gap',min:24,max:140,step:1,value:85,fmt:n=>n+'°'},
  setup(d){
    const A=d.view3({size:1.36,yaw:.68,pitch:.45,...halfViews[0]});
    const B=squareView(d,1.25,halfViews[1]),turn=d.read('Turning on the sphere');
    const p=[0,0,1], q=[1,0,0],w=[.48,0,0], poly=[[0,.77],[-.72,-.56],[.72,-.56]];
    return (i,t,deg)=>{
      const r=sph(PI/2,deg*PI/180), pts=[p,q,r,p],u=motionEase(t);
      const axes=pts.slice(0,3).map((P,j)=>unit(cross(P,pts[j+1])));
      const lengths=[PI/2,deg*PI/180,PI/2], pos=j=>rotate(pts[j],axes[j],lengths[j]*u);
      let arrow=w;
      for(let j=0;j<=i;j++)arrow=rotate(arrow,axes[j],lengths[j]*(i===j?u:1));
      A.begin();sphereSurface(A,{a:.62,wa:.15});
      for(let j=0;j<3;j++)A.line(curve(a=>rotate(pts[j],axes[j],lengths[j]*a),0,1,42),{c:'deep',w:2.2,top:true,a:.77});
      pts.slice(0,3).forEach((P,j)=>marker(A,P,'magenta','ABC'[j]));
      nearArrow(A,p,w,'blue','start');nearArrow(A,pos(i),arrow,'orange');
      A.title('Unit sphere');A.end();
      B.begin();B.grid(.5);B.poly(poly,{c:'deep',fill:'sea',fa:.28,w:2});
      nearArrow(B,poly[0],[.35,0],'blue','start');
      nearArrow(B,lerp(poly[i],poly[(i+1)%3],u),[.35,0],'orange');
      B.title('Plane');B.end();
      turn.set(i===2?deg+'° after the loop':'Loop in progress','orange');
    };
  }
});
