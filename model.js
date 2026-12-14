// A navigational illustration, built in metres. X runs from nose to hatch.
function makeJazz(T) {
  const car = new T.Group(), V = (...p) => new T.Vector3(...p);
  const {PI,sin,cos,sqrt,pow,abs,max,min} = Math;
  const lerp=(a,b,t)=>a+(b-a)*t;
  function curve(data,x) {
    let j=1;
    while(j<data.length-1 && data[j][0]<x)j++;
    const [a,b]=data[j-1], [c,d]=data[j];
    return lerp(b,d,max(0,min(1,(x-a)/(c-a))));
  }
  // A wraparound photographic studio with overhead softboxes and a dark horizon.
  const env=document.createElement('canvas');env.width=1024;env.height=512;
  const ctx=env.getContext('2d'), grad=ctx.createLinearGradient(0,0,0,512);
  for(const [p,c] of [[0,'#eef2ff'],[.19,'#bdc7d5'],[.32,'#909eba'],[.34,'#fff'],[.39,'#fff'],[.395,'#a3a9b5'],[.47,'#687287'],[.5,'#242831'],[.55,'#161b25'],[.59,'#737783'],[.74,'#c5c8cc'],[1,'#27282c']]) {
    grad.addColorStop(p,c);
  }
  ctx.fillStyle=grad;ctx.fillRect(0,0,1024,512);
  for(const x of [35,300,505,804]){
    ctx.fillStyle='#fdfefe';ctx.fillRect(x,66,150,84);ctx.fillRect(x+18,207,85,10);
    ctx.fillStyle='#303643';ctx.fillRect(x-12,142,22,120);
    ctx.fillStyle='#cad4e6';ctx.fillRect(x+16,231,110,16);
  }
  const room=new T.CanvasTexture(env);room.mapping=T.EquirectangularReflectionMapping;room.colorSpace=T.SRGBColorSpace;
  function material(color,metalness=0,roughness=.45,strength=1){
    return new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,envMap:room,envMapIntensity:strength});
  }
  const paint=material(0xc6c9cb,.72,.225,1.26), glass=material(0x19212b,.58,.135,.43),
    trim=material(0x13161a,.15,.45,.4), black=material(0x090a0c,.05,.7,.28),
    chrome=material(0xfafaff,.93,.13,1.55),rim=material(0xe8eaef,.74,.25,1.25),
    red=material(0xb2091d,.33,.21,.84),ruby=material(0x630419,.46,.18,.73),
    lens=material(0x79848f,.78,.16,1.2),white=material(0xfaffff,.33,.15),
    tire=material(0x202125,.04,.72,.41),blue=material(0x225bd6,.45,.22);
  function add(g,m,parent=car,p=[0,0,0]){
    const mesh=new T.Mesh(g,m);mesh.position.set(...p);parent.add(mesh);return mesh;
  }
  function oval(p,d,m,parent){
    const a=add(new T.SphereGeometry(1,32,16),m,parent,p);a.scale.set(...d);return a;
  }
  function block(p,d,m,parent){return add(new T.BoxGeometry(...d),m,parent,p)}
  function grid(nx,ny,fn,m,parent=car){
    const pos=[],idx=[];
    for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
      pos.push(...fn(i/nx,j/ny));
      if(i&&j){let a=i*(ny+1)+j;idx.push(a-ny-2,a-1,a,a-ny-2,a,a-ny-1)}
    }
    const g=new T.BufferGeometry();
    g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return add(g,m,parent);
  }
  function line(points,r,m=trim,parent=car,closed=false){
    const path=new T.CatmullRomCurve3(points.map(p=>V(...p)),closed,'centripetal');
    return add(new T.TubeGeometry(path,max(12,points.length*3),r,6,closed),m,parent);
  }
  const range=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const wx=[-1.231,1.296], waist=x=>.934+.049*x;
  const arch=x=>min(...wx.map(w=>abs(x-w)));
  const bottom=x=>{
    const a=arch(x);
    return a<=.347?.302+sqrt(max(0,.347**2-a*a)):a<.364?lerp(.302,.157,(a-.347)/.017):.157+.015*abs(x);
  };
  const breadth=x=>curve([[-1.96,.70],[-1.89,.772],[-1.74,.825],[-1.48,.851],[-.92,.847],[0,.842],[1.34,.854],[1.77,.83],[1.93,.79],[1.98,.731]],x);
  function side(x,y){
    const b=waist(x),a=arch(x);
    const flare=max(0,1-abs(Math.hypot(a,y-.302)-.352)*13)*.011;
    return breadth(x)+curve([[.15,-.045],[.215,-.022],[.25,-.024],[.29,-.012],[.53,-.006],[b-.136,.006],[b-.118,.013],[b-.071,.01],[b,-.012]],y)+flare;
  }
  const top=[[-1.96,.86],[-1.82,.902],[-1.4,.97],[-1.15,1.006],[-.87,1.181],[-.5,1.386],[-.28,1.477],[.02,1.521],[.36,1.539],[.9,1.534],[1.36,1.508],[1.59,1.476],[1.696,1.428],[1.84,1.235],[1.98,1.032]];
  const crown=x=>curve(top,x);
  const half=x=>curve([[-1.96,.686],[-1.45,.743],[-1.15,.764],[-.64,.70],[-.21,.646],[.6,.647],[1.39,.625],[1.72,.60],[1.98,.717]],x);
  const edge=x=>max(waist(x)+.002,crown(x)-min(.066,(crown(x)-waist(x))*.42));
  const surf=(x,t,h=0)=>[x,crown(x)-(crown(x)-edge(x))*t*t+h,half(x)*t];
  const cab=(x,t,s,d=0)=>[x,lerp(waist(x),edge(x),t),s*(lerp(side(x,waist(x)),half(x),t)+.026*sin(t*PI)+d)];
  const from=-1.96,to=1.98;
  grid(170,32,(u,v)=>surf(lerp(from,to,u),v*2-1),paint);
  block([0,.184,0],[3.74,.06,1.27],black);
  for(const s of [-1,1]){
    const sp=(x,y,d=0)=>[x,y,s*(side(x,y)+d)];
    grid(410,46,(u,v)=>{
      let x=lerp(from,to,u);return sp(x,lerp(bottom(x),waist(x),v));
    },paint);
    grid(150,12,(u,v)=>cab(lerp(from,to,u),v,s),paint);
    grid(410,1,(u,v)=>{let x=lerp(from,to,u),y=bottom(x);return [x,y,s*lerp(.56,side(x,y),v)]},black);
    line(range(32,t=>sp(lerp(-.87,.93,t),.19,.008)),.014,paint);
    line(range(32,t=>sp(lerp(-.87,.93,t),.161,.004)),.009,trim);
    // Side windows, black pillars and weatherstrips.
    function pane(x0,x1,y0,y1,m,d,slant=0){
      const f=(u,v)=>{
        const t=lerp(y0,y1,v);
        const x=lerp(x0+slant*t,x1-.052*t,u);
        return cab(x,t,s,d);
      };
      grid(32,12,f,m);
      if(m===trim)line([...range(30,t=>f(t,0)),...range(15,t=>f(1,t)),...range(30,t=>f(1-t,1)),...range(15,t=>f(0,1-t))],.009,black,car,true);
    }
    pane(-1.015,1.536,.018,.934,trim,.009,.244);
    pane(-.994,-.611,.061,.823,glass,.016,.28);
    pane(-.587,.201,.055,.898,glass,.017,.077);
    pane(.283,1.177,.055,.895,glass,.017,-.045);
    pane(1.20,1.513,.129,.842,glass,.016,-.034);
    line(range(30,t=>cab(lerp(-1,1.19,t),.025,s,.015)),.006,chrome);
    line(range(30,t=>surf(lerp(-.24,1.64,t),s*.944,.004)),.007,trim);
    // Door shut lines, handles and mirrors.
    for(const coords of [
      [[-.873,.892],[-.872,.693],[-.844,.4],[-.79,.221],[-.53,.21],[.16,.21],[.65,.222],[.78,.252],[.92,.54],[1.144,.781],[1.192,.89],[1.192,.992]],
      [[.234,.946],[.241,.775],[.209,.47],[.158,.212]],
      [[-1.77,.747],[-1.699,.611],[-1.536,.454]],
      [[1.78,.798],[1.724,.712],[1.591,.491]]]){
      const seam=new T.CatmullRomCurve3(coords.map(([x,y])=>V(x,y,0)));
      line(range(54,t=>{const p=seam.getPoint(t);return sp(p.x,p.y,.004)}),.0034,trim);
    }
    for(const x of [.048,.996]){
      let y=waist(x)-.091;
      oval(sp(x,y,.001),[.106,.033,.009],lens);
      oval(sp(x,y,.023),[.098,.019,.021],paint).rotation.z=.061;
      oval(sp(x+.057,y+.003,.044),[.006,.006,.003],trim);
    }
    if(s===1)line(range(30,t=>sp(1.363+.093*cos(2*PI*t),.894+.093*sin(2*PI*t),.005)),.003,trim);
    line([[-.65,.927,s*.811],[-.69,.955,s*.903],[-.66,.993,s*.954]],.036,trim);
    oval([-.669,1.018,s*.969],[.091,.072,.133],trim);
    oval([-.68,1.034,s*.969],[.086,.065,.136],paint);
    oval([-.601,1.023,s*.973],[.018,.053,.109],lens);
    oval([-.715,1.008,s*1.047],[.043,.007,.058],white);
    block(sp(-1.021,.786,.006),[.113,.021,.008],chrome).rotation.z=.054;
    block(sp(-1.062,.784,.012),[.032,.019,.009],blue);
    oval(sp(-1.027,.732,.005),[.031,.012,.01],white);
    line(range(18,t=>surf(lerp(-1.93,-1.16,t),s*(.65+.26*t),.004)),.006,paint);
    for(const x of wx){
      const wheel=new T.Group();car.add(wheel);wheel.position.set(x,.303,s*.744);if(s<0)wheel.rotation.y=PI;
      function disc(r,w,z,m){
        const a=add(new T.CylinderGeometry(r,r,w,56),m,wheel,[0,0,z]);a.rotation.x=PI/2;return a;
      }
      function loop(r,w,z,m){add(new T.TorusGeometry(r,w,10,64),m,wheel,[0,0,z])}
      disc(.341,.03,-.143,black);disc(.301,.142,0,tire);
      loop(.265,.036,.058,tire);loop(.225,.03,.065,tire);
      loop(.276,.002,.094,black);loop(.245,.003,.091,black);
      disc(.202,.022,.086,trim);disc(.149,.014,.094,lens);
      loop(.192,.01,.101,rim);loop(.184,.004,.105,chrome);
      disc(.066,.03,.103,rim);disc(.032,.012,.122,trim);
      for(let i=0;i<8;i++){
        const phi=PI*i/4;
        for(let k of [-1,1]){
          const shape=new T.Shape();
          shape.moveTo(-.021,.045);shape.lineTo(.009,.047);shape.lineTo(.047,.119);
          shape.lineTo(.047,.19);shape.lineTo(.025,.19);shape.lineTo(.022,.134);shape.closePath();
          const a=add(new T.ExtrudeGeometry(shape,{depth:.01,bevelThickness:.004,bevelSize:.003,bevelSegments:2}),rim,wheel,[0,0,.101]);
          a.scale.x=k;a.rotation.z=phi;
        }
        if(i%2===0)oval([.048*cos(phi),.048*sin(phi),.122],[.009,.009,.004],trim,wheel);
      }
      block([0,0,.132],[.028,.005,.004],chrome,wheel);
      for(const k of [-1,1])block([k*.014,0,.132],[.005,.033,.004],chrome,wheel);
      line(range(42,t=>sp(x+.352*cos(t*PI),.302+.352*sin(t*PI),.002)),.006,paint);
    }
  }
  for(const rear of [false,true]){
    const windowPoint=(u,v,d=.012)=>{
      const x=rear?lerp(1.677,1.954-.046*u*u,v):lerp(-1.163+.06*u*u,-.306-.075*u*u,v);
      return surf(x,u*(rear?.965:.972),d);
    };
    grid(38,22,(u,v)=>windowPoint(2*u-1,v),trim);
    grid(38,22,(u,v)=>windowPoint((2*u-1)*.965,lerp(.043,.951,v),.019),glass);
    if(rear){
      line(range(16,t=>windowPoint(-.405+.75*t,.93-.05*sin(t*PI),.036)),.013,trim);
    }else{
      for(const a of [-.85,.05])line(range(20,t=>windowPoint(a+.812*t,.054+.058*sin(PI*t),.032)),.009,trim);
    }
  }
  oval([1.648,1.463,0],[.144,.036,.628],paint);
  oval([1.778,1.464,0],[.02,.014,.195],red);
  oval([1.274,1.527,0],[.062,.022,.046],trim);
  line([[1.283,1.53,0],[1.405,1.77,0]],.007,black);
  // Sculpted bumper, grille and lamp assemblies.
  for(const s of [-1,1]){
    const x=s<0?from:to,w=side(x,waist(x));
    function face(z,y,d=0){
      return [x+s*(.06*(1-(z/w)**2)+.014*sin(y*14)+d),y,z];
    }
    grid(62,40,(u,v)=>{
      const y=lerp(bottom(x),crown(x),v);
      const z=(2*u-1)*side(x,y);
      const p=face(z,y);p[0]=lerp(p[0],x,pow(abs(u*2-1),8));p[1]-=(crown(x)-edge(x))*pow(v,8)*pow(2*u-1,2);
      return p;
    },paint);
    function band(z0,z1,a,b,m,d=.012){
      grid(42,5,(u,v)=>{const z=lerp(z0,z1,u);return face(z,lerp(a(abs(z)),b(abs(z)),v),d)},m);
    }
    const bar=(a,b,y,h,m,d)=>band(a,b,()=>y-h,()=>y+h,m,d);
    const badgeY=s<0?.706:.861;
    if(s<0){
      const jaw=z=>curve([[0,.536],[.303,.545],[.51,.633],[.62,.662]],z);
      band(-.59,.59,jaw,z=>.853-.047*z,black,.014);
      band(-.587,.587,jaw,z=>jaw(z)+.011,chrome,.023);
      band(-.492,.492,z=>.747+.225*z*z,z=>.79+.166*z*z,chrome,.029);
      band(-.423,.423,z=>.225+.06*z,z=>.411-.15*z*z,black);
      for(let i=0;i<4;i++)bar(-.39,.39,.25+i*.034,.004,trim,.021);
    }else{
      band(-.703,.703,z=>.807+.071*z*z,z=>.88+.065*z*z,chrome,.023);
      line([[-.684,.88],[-.55,.512],[-.47,.416],[0,.395],[.47,.416],[.55,.512],[.684,.88]].map(([z,y])=>face(z,y,.007)),.004,trim);
      bar(-.65,.65,.213,.029,trim,.012);
    }
    const plateY=s<0?.396:.692;
    block(face(0,plateY,.031),[.026,.129,.47],trim);
    for(const k of [-1,1]){
      const end=(u,y,d)=>face(u*k,y,d);
      if(s<0){
        const base=z=>curve([[.375,.664],[.553,.625],[.683,.677]],z);
        band(.373*k,.701*k,base,z=>.812+.017*z,trim,.029);
        band(.391*k,.695*k,z=>base(z)+.012,z=>.804+.017*z,lens,.035);
        band(.4*k,.674*k,z=>base(z)+.016,z=>base(z)+.032,white,.041);
        oval(end(.554,.74,.033),[.024,.063,.077],chrome);
        oval(end(.554,.74,.044),[.019,.046,.047],glass);
        oval(end(.554,.74,.056),[.007,.025,.026],lens);
        oval(end(.441,.75,.039),[.01,.034,.034],chrome);
      }else{
        band(.56*k,.731*k,z=>.59-.13*(z-.56),z=>1.026-.78*(z-.56),ruby,.031);
        band(.586*k,.728*k,z=>.613+.064*z,z=>.781+.046*z,lens,.037);
        band(.595*k,.721*k,z=>.844+.062*z,z=>.974-.79*(z-.56),red,.037);
        line([end(.687,.934,.02),[1.944,1.04,k*.702],[1.838,1.22,k*.643],[1.685,1.407,k*.6]],.042,ruby);
      }
      const lo=s<0?.241:.217;
      band(.464*k,(s<0?.671:.712)*k,z=>lo+.055*(z-.5),z=>lo+(s<0?.116:.061)+.24*(z-.5),trim,.019);
      if(s<0)oval(end(.59,.31,.021),[.008,.043,.046],black);
      const lamp=(u,v)=>{
        const xx=x-s*u*(s<0?.316:.415);
        const yy=s<0?lerp(.674+.139*u,.823+.024*u,v):lerp(.58+.28*u,.967-.10*u,v);
        return [xx,yy,k*(side(xx,yy)+.009)];
      };
      grid(25,6,lamp,s<0?lens:ruby);
      grid(5,12,(u,v)=>{
        const a=lamp(0,v),b=end(s<0?.69:.72,s<0?lerp(.675,.825,v):lerp(.57,.905,v),.03);
        return a.map((value,i)=>lerp(value,b[i],u));
      },s<0?lens:ruby);
      line([...range(20,t=>lamp(t,0)),...range(20,t=>lamp(1-t,1))],.005,trim);
      grid(18,4,(u,v)=>{let p=lamp(u*.83,.145+v*.27);p[2]+=k*.004;return p},s<0?chrome:red);
    }
    oval(face(0,badgeY,.052),[.018,.066,.087],chrome);
    oval(face(0,badgeY,.062),[.014,.057,.078],black);
    for(const k of [-1,1])line([[-.051,.048],[0,.033],[.054,.043]].map(([dy,z])=>[face(0,badgeY,.08)[0],badgeY+dy,k*z]),.009,chrome);
    block(face(0,badgeY,.084),[.012,.015,.068],chrome);
  }
  const shade=document.createElement('canvas');shade.width=shade.height=256;
  const c=shade.getContext('2d'),g=c.createRadialGradient(128,128,0,128,128,128);
  for(const [i,a] of [[0,.86],[.48,.67],[.65,.32],[.84,.064],[1,0]])g.addColorStop(i,'rgba(17,25,39,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,256,256);
  const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false});
  function shadowAt(x,z,w,l){
    const a=add(new T.PlaneGeometry(w,l),shadow,car,[x,.001,z]);a.rotation.x=-PI/2;
  }
  shadowAt(0,0,5.94,3.3);shadowAt(0,0,4.7,2.5);
  for(const x of wx)for(const z of [-.755,.755])shadowAt(x,z,1.04,.55);
  return car;
}
