/* Linked views use a common input. Each side of the picture computes its own
   output, so equality of the readouts is an observable mathematical check. */
demo('inverse', {
  title: localize('A smooth bijection can have a singular inverse','Düzgün bir bijeksiyonun tersi her zaman düzgün müdür?'),
  say:true, ratio:.56,
  setup(d) {
    const a=d.slider({label:'$a$',min:0,max:1,value:0});
    const x=d.slider({label:'$x$',min:-1.1,max:1.1,value:0});
    d.button('$a=0$',()=>{a.value=0;x.value=0;});
    d.button('$a=1$',()=>{a.value=1;x.value=0;});
    const slope=d.read("$F'(x)$"), inverse=d.read("$(F^{-1})'(F(x))$");
    const view=d.view2({box:[-1.8,1.8,-1.8,1.8],pad:28});
    const f=t=>t**3+a.value*t;
    d.handle(view,()=>[x.value,f(x.value)],p=>{x.value=view.from(p)[0];});
    return ()=>{
      const u=x.value,v=f(u),m=3*u*u+a.value;
      const p=[u,v],q=[v,u];
      view.box=[-1.85,1.85,-1.85,1.85].map(z=>z*Math.max(1,Math.abs(v)/1.65));
      view.begin();view.grid(1);
      view.line([[-3,-3],[3,3]],{c:'muted',dash:[5,5],w:1.3});
      view.line(curve(t=>[t,f(t)],-2,2,160),{c:'blue',w:3});
      view.line(curve(t=>[f(t),t],-2,2,160),{c:'orange',w:3});
      view.line([p,q],{c:'muted',dash:[3,4]});
      for(const [point,delta,c,label] of [[p,[1,m],'blue','F'],[q,[m,1],'orange','F⁻¹']]){
        const h=mul(.7,unit(delta));
        view.line([sub(point,h),add(point,h)],{c,w:2.3,dash:[6,4]});
        view.dot(point,{r:c==='blue'?8:5,c});
        view.text(add(point,h),label,{c,bold:true,align:'center'});
      }
      view.end();
      slope.set(num(m,4),'blue');
      inverse.set(m?num(1/m,3):localize('Undefined','Tanımsız'),'orange');
      d.say(m===0 ? localize('At the origin, the blue tangent is horizontal. Reflect it across $y=x$ and it becomes vertical. The cube root has no finite derivative here.', 'Başlangıçta mavi teğet yataydır. $y=x$ doğrusuna göre yansıması düşeydir. Küpkökün burada sonlu türevi yoktur.') :
        localize('The slopes at corresponding points multiply to one. ','Karşılıklı noktalardaki eğimlerin çarpımı birdir. '),
        a.value>0 ? localize('The blue slope stays positive everywhere.','Mavi eğim her yerde pozitiftir.') : u!==0 ? localize('Now try $x=0$.','Şimdi $x=0$ seçin.') : '');
    };
  }
});

demo('pairing',{
  title:localize('Push the vector forward or pull the form back','Vektörü ileri itme ve formu geri çekme'),
  say:true,ratio:.56,
  setup(d){
    const s=d.slider({label:localize('Shear $s$','Kayma $s$'),min:-1.5,max:1.5,value:.75});
    const a=d.slider({label:localize('Form angle','Form açısı'),min:-180,max:180,value:20,step:1,fmt:n=>n+'°'});
    const stage=d.slider({label:localize('Step','Adım'),min:1,max:3,step:1,value:3,fmt:n=>n+' / 3'});
    const prev=d.button(localize('Previous','Önceki'),()=>stage.value--);
    const next=d.button(localize('Next','Sonraki'),()=>stage.value++);
    const out=[d.read('$F_*v$'),d.read('$F^*\\omega$'),d.read('$\\omega(F_*v)$'),d.read('$(F^*\\omega)(v)$')];
    const [A,B]=[0,.5].map(x=>d.view2({rect:[x,0,.5,1],box:[-2,2,-2,2],pad:24}));
    let v=[1,.9];
    d.handle(A,()=>v,q=>{v=A.from(q).map(x=>clamp(x,-1.65,1.65));});
    function levels(view,form,r){
      const n=dot(form,form), t=mul(3*r,unit([-form[1],form[0]]));
      for(let i=-Math.ceil(2*r*Math.sqrt(n));i<=2*r*Math.sqrt(n);i++){
        const p=mul(i/n,form);
        view.line([sub(p,t),add(p,t)],{c:'orange',a:i ? .57 : 1,w:i?1.5:2.4});
      }
    }
    return ()=>{
      prev.disabled=stage.value===1;next.disabled=stage.value===3;
      const theta=a.value*PI/180,w=[Math.cos(theta),Math.sin(theta)];
      const pushed=[v[0]+s.value*v[1],v[1]], pulled=[w[0],s.value*w[0]+w[1]];
      const r=Math.max(2,...pushed.map(x=>Math.abs(x)+.4));
      for(const view of [A,B]){
        const left=view===A, vector=left?v:pushed;
        view.box=[-r,r,-r,r];view.begin();view.grid(1);
        if(stage.value>=(left?3:2))levels(view,left?pulled:w,r);
        view.arrow([0,0],vector,{c:'blue',w:4,ly:-16,label:left?'v':'F_{∗}v'});
        view.dot(vector,{c:'blue',r:left?7:4});
        view.title(left?'M':'N');view.end();
      }
      out[0].set(vecText(pushed),'blue');out[1].set(vecText(pulled),'orange');
      out[2].set(num(dot(w,pushed),3),'magenta');out[3].set(num(dot(pulled,v),3),'magenta');
      out.forEach((el,i)=>el.el.hidden=stage.value<[1,3,2,3][i]);
      d.say([
        localize('Drag the tip of $v$. The shear adds $s$ times its vertical component to its horizontal component.', 'Vektörün ucunu taşıyın. Yatay bileşene düşey bileşenin $s$ katı eklenir.'),
        localize('The orange lines mark integer levels of the form on $N$. Read the signed level at the tip of the blue arrow.', 'Turuncu doğrular formun tam sayı seviyeleridir. Mavi okun ucundaki işaretli değeri okuyun.'),
        localize('The two signed readings agree. Each orange line in $M$ is the preimage of the corresponding line in $N$. Rotate the form to test the equality.', 'İki ölçüm aynıdır. $M$ içindeki turuncu doğrular $N$ içindeki doğruların ters görüntüleridir. Formu döndürerek eşitliği sınayın.')
      ][stage.value-1]);
    };
  }
});

demo('bundle',{
  title:localize('From tangent lines to the cylinder $TS^1$','Teğet doğrularından $TS^1$ silindirine'),
  say:true,ratio:.59,
  setup(d){
    const angle=d.slider({label:'$\\theta$',min:-180,max:180,step:1,value:52,fmt:x=>x+'°'});
    const speed=d.slider({label:localize('Signed speed $a$','İşaretli hız $a$'),min:-1.3,max:1.3,value:.86});
    const section=d.toggle({label:localize('Section $a=\\sin(2\\theta)$','Kesit $a=\\sin(2\\theta)$')});
    d.button('$a=0$',()=>{section.value=false;speed.value=0;});
    const pos=d.read('$p$'), velocity=d.read('$v$'), A=d.view2({box:[-1.8,1.8,-1.8,1.8],rect:[0,0,.48,1]}),
      B=d.view3({size:1.95,rect:[.48,0,.52,1],yaw:.75,pitch:.33});
    const circle=t=>[Math.cos(t),Math.sin(t)],at=(t,z)=>[...circle(t),z];
    d.handle(A,()=>circle(angle.value*PI/180),q=>{const [x,y]=A.from(q);angle.value=Math.atan2(y,x)*180/PI;});
    return ()=>{
      const t=angle.value*PI/180,p=circle(t),e=[-p[1],p[0]],a=section.value?Math.sin(2*t):speed.value;
      speed.el.hidden=section.value;
      A.begin(); A.grid(.5, { axes: false });A.circle([0,0],1,{c:'deep',w:2.5});
      A.line([sub(p,mul(1.4,e)),add(p,mul(1.4,e))],{c:'orange',w:2});
      A.arrow(p,mul(a,e),{c:'blue',w:4,label:'v'});A.dot(p,{c:'magenta',r:7,label:'p'});
      A.title('S¹');A.end();
      B.begin();B.surface(at,[0,TAU,36],[-1.4,1.4,8],{a:.25,wa:.16});
      B.line(curve(u=>at(u,0),0,TAU),{c:'deep',w:2.6,top:true});
      if(section.value)B.line(curve(u=>at(u,Math.sin(2*u)),0,TAU,140),{c:'blue',w:3,top:true});
      B.line([at(t,-1.4),at(t,1.4)],{top:true,c:'orange',w:3});
      B.dot(at(t,0),{c:'magenta',r:5,label:'(p, 0)'});
      B.dot(at(t,a),{c:'blue',r:7,label:'(p, v)'});B.title('TS¹');B.end();
      pos.set(vecText(p),'magenta');velocity.set(vecText(mul(a,e)),'blue');
      d.say(section.value ? localize('A vector field is a section. The blue curve meets each vertical fibre exactly once.', 'Vektör alanı bir kesittir. Mavi eğri her düşey lifi tam bir kez keser.') :
        localize('Move $p$ around the circle, then change the speed. The same tangent vector appears as a point at height $a$ on the orange fibre.', 'Noktayı çemberde taşıyın, sonra hızı değiştirin. Aynı teğet vektör turuncu lif üzerinde $a$ yüksekliğinde bir nokta olur.'));
    };
  }
});
