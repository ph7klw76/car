// Photo-mapped Honda Jazz. X runs from front to rear, +Z is the left side.
// Reference points are in a 600 px long-edge coordinate system, at half map size.
function makeJazz(T,refresh) {
 const {sin,cos,sqrt,PI,abs,min,max,pow}=Math;
 const car=new T.Group();
 const lerp=(a,b,t)=>a+(b-a)*t;
 const clamp=t=>max(0,min(1,t));
 const V=a=>new T.Vector3(...a);
 const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
 function interp(rows,x){
   let i=1;while(i<rows.length-1&&rows[i][0]<x)i++;
   let a=rows[i-1],b=rows[i];
   return mix(a.slice(1),b.slice(1),clamp((x-a[0])/(b[0]-a[0])));
 }
 const scalar=(rows,x)=>interp(rows,x)[0];
 function add(g,m,p=[0,0,0]){
   const mesh=new T.Mesh(g,m);mesh.position.set(...p);car.add(mesh);return mesh;
 }
 const solid=(color,metalness=0,roughness=.44)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
 const tire=solid(0x191919),black=solid(0x090a0b),trim=solid(0x2a2a2a),paint=solid(0xb6b4b1,.16,.28),
       glass=solid(0x313439,.4,.23),red=solid(0x7f0710,.2,.22);
 function oval(p,d,m){
   const a=add(new T.SphereGeometry(1,32,20),m,p);a.scale.set(...d);return a;
 }
 function line(points,r,m=black){
   const path=new T.CatmullRomCurve3(points.map(V));
   return add(new T.TubeGeometry(path,max(12,points.length*2),r,6),m);
 }
 const range=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const wide=new Set([1536,1573,1540,1539,1543,1558,1559,1537,1545,1577,1580,1585]);
 const cache=new Map(),loader=new T.TextureLoader();
 let loaded=0;
 function ready(){
   loaded++;
   $('loading').textContent='Loading car photos · '+loaded+' / '+cache.size;
   if(loaded===cache.size){
     $('loading').hidden=true;
     $('stage').classList.add('ready');
   }
   refresh();
 }
 // Small JPEGs keep GPU use bounded. The inspection viewer always opens the
 // separate, higher-resolution, ungraded photographs.
 function texture(id){
   if(cache.has(id))return cache.get(id);
   const t=loader.load(photoURL(id,'maps'),()=>{t.anisotropy=4;ready()},undefined,()=>{
     loader.load(photoURL(id,'thumbs'),alt=>{t.image=alt.image;t.needsUpdate=true;ready()},undefined,()=>{
       $('loading').textContent='Some photos could not load. Open Photos to inspect the car.';
     });
   });
   cache.set(id,t);return t;
 }
 const vertexShader=`
   attribute vec2 values;
   varying vec2 st;
   varying vec2 weight;
   varying vec3 n;
   varying vec3 ray;
   void main(){
     st=uv;
     weight=values;
     n=normalMatrix*normal;
     vec4 p=modelViewMatrix*vec4(position,1.);
     ray=-p.xyz;
     gl_Position=projectionMatrix*p;
   }`;
 const fragmentShader=`
   uniform sampler2D photograph;
   uniform float warmth;
   uniform float clarity;
   varying vec2 st;
   varying vec2 weight;
   varying vec3 n;
   varying vec3 ray;
   void main(){
     vec3 sampleRGB=texture2D(photograph,st).rgb;
     // Compensate for mixed warm garage lights, retaining panel detail.
     vec3 rgb=sampleRGB*mix(vec3(1.),vec3(.92,1.015,1.16),warmth);
     float l=dot(rgb,vec3(.25,.65,.10));
     float neutral=1.-smoothstep(.10,.23,max(rgb.r,max(rgb.g,rgb.b))-min(rgb.r,min(rgb.g,rgb.b)));
     rgb=mix(rgb,vec3(l),.65*neutral+.14);
     rgb=rgb*(weight.x/(1.+max(0.,weight.x-1.)*.70*l));
     float edge=pow(1.-clamp(abs(dot(normalize(n),normalize(ray))),0.,1.),3.);
     rgb+=.075*edge;
     gl_FragColor=vec4(rgb,weight.y*(1.-clarity));
   }`;
 // All positions are specified in body coordinates. Each carrier initially
 // cancels its pivot so the original UV seams still line up when closed.
 const parts={};
 function hinge(key,origin,axis,angle){
   const pivot=new T.Group(),carrier=new T.Group();
   car.add(pivot);pivot.add(carrier);
   pivot.position.set(...origin);carrier.position.copy(pivot.position).negate();
   pivot.userData.part=key;
   const part={key,pivot,carrier,axis,angle,amount:0,target:0,windows:[]};
   parts[key]=part;return part;
 }
 const doors={};
 for(const s of [-1,1]){
   const suffix=s===1?'L':'R';
   doors[s]=[hinge('front'+suffix,[-.867,.7,.804*s],'y',-s*1.22),
             hinge('rear'+suffix,[.228,.7,.803*s],'y',-s*1.19)];
 }
 const boot=hinge('boot',[1.69,1.445,0],'z',1.685);
 // Each test is signed distance up to scale. Clip crossing triangles and
 // interpolate their photo coordinates to keep a continuous closed body.
 const cuts=[
   [p=>p[1]-.211,p=>1.414+.105*p[0]-p[1],p=>p[0]+.87,p=>.228-p[0],p=>p[0]+.87-1.53*(p[1]-.98)],
   [p=>p[1]-.211,p=>1.412-p[1],p=>p[0]-.228,p=>1.19-p[0],p=>.63+.66*p[1]-p[0]]
 ];
 const hatchCut=[p=>p[1]-.404,p=>.591-p[2],p=>.591+p[2]];
 function splitMesh(mesh,regions,windowPane=false){
   const g=mesh.geometry,attrs=Object.entries(g.attributes).filter(([name])=>name!=='normal');
   const stride=attrs.reduce((n,[,a])=>n+a.itemSize,0);
   const vertices=Array.from({length:g.attributes.position.count},(_,i)=>{
     const a=[];
     for(const [,attr] of attrs)for(let k=0;k<attr.itemSize;k++)a.push(attr.array[i*attr.itemSize+k]);
     return a;
   });
   const bins=new Map([[car,[]],...regions.map(([part])=>[part.carrier,[]])]);
   function emit(dest,poly){
     const out=bins.get(dest);
     for(let i=2;i<poly.length;i++)out.push(...poly[0],...poly[i-1],...poly[i]);
   }
   function partition(poly,i){
     if(i===regions.length){emit(car,poly);return}
     const [part,planes]=regions[i];
     for(const plane of planes){
       let positive=0;
       for(const p of poly)if(plane(p)>=-1e-7)positive++;
       if(!positive){partition(poly,i+1);return}
       if(positive===poly.length)continue;
       const fitted=[],remaining=[];
       let a=poly.at(-1),da=plane(a);
       for(const b of poly){
         const db=plane(b);
         if((da>=-1e-7)!==(db>=-1e-7)){
           const joint=mix(a,b,clamp(da/(da-db)));
           fitted.push(joint);remaining.push(joint);
         }
         (db>=-1e-7?fitted:remaining).push(b);a=b;da=db;
       }
       partition(remaining,i+1);poly=fitted;
     }
     emit(part.carrier,poly);
   }
   const idx=g.index.array;
   for(let i=0;i<idx.length;i+=3)partition([vertices[idx[i]],vertices[idx[i+1]],vertices[idx[i+2]]],0);
   mesh.removeFromParent();g.dispose();
   for(const [dest,bin] of bins){
     if(!bin.length)continue;
     const out=new T.BufferGeometry(),data=new T.InterleavedBuffer(new Float32Array(bin),stride);
     let start=0;
     for(const [name,a] of attrs){
       out.setAttribute(name,new T.InterleavedBufferAttribute(data,a.itemSize,start));start+=a.itemSize;
     }
     let mat=mesh.material;
     if(windowPane&&dest!==car){
       mat=mat.clone();
       mat.uniforms.photograph.value=mesh.material.uniforms.photograph.value;
       mat.transparent=true;mat.depthWrite=false;mat.forceSinglePass=true;
       regions.find(([p])=>p.carrier===dest)[0].windows.push(mat);
     }
     out.computeVertexNormals();dest.add(new T.Mesh(out,mat));
   }
 }
 const splitSide=(mesh,s,pane=false)=>splitMesh(mesh,doors[s].map((part,i)=>[part,cuts[i]]),pane);
 function patch(id,nx,ny,position,uv,gain=1,warmth=1,overlay=false){
   const xyz=[],coords=[],idx=[],values=[];
   for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
     const u=i/nx,v=j/ny,p=position(u,v);
     xyz.push(...p);
     if(uv){
       const [x,y,m=1,alpha=1]=uv(u,v,p);
       coords.push(x/(wide.has(id)?600:450),1-y/(wide.has(id)?450:600));
       values.push(gain*m,alpha);
     }
     if(i&&j){const a=i*(ny+1)+j;idx.push(a-ny-2,a-1,a,a-ny-2,a,a-ny-1)}
   }
   const g=new T.BufferGeometry();
   g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.computeVertexNormals();
   if(!uv)return add(g,id);
   g.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
   g.setAttribute('values',new T.Float32BufferAttribute(values,2));
   const m=new T.ShaderMaterial({uniforms:{photograph:{value:texture(id)},warmth:{value:warmth},clarity:{value:0}},
     vertexShader,fragmentShader,side:T.DoubleSide,transparent:overlay,depthWrite:!overlay,
     polygonOffset:overlay,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
   return add(g,m);
 }
 const front=-1.85, rear=1.89, wx=[-1.231,1.296];
 const waist=x=>.94+.045*x;
 const arch=x=>min(...wx.map(w=>abs(x-w)));
 const bottom=x=>{
   const d=arch(x);
   if(d<.343)return .307+sqrt(.343**2-d*d);
   return lerp(.307,.164,clamp((d-.343)/.016));
 };
 const breadth=x=>scalar([[-1.85,.753],[-1.78,.797],[-1.58,.845],[-1.24,.854],[-.7,.843],[.22,.84],[1.36,.854],[1.68,.84],[1.82,.812],[1.89,.764]],x);
 function sideWidth(x,y){
   const b=waist(x),r=Math.hypot(arch(x),y-.307);
   return breadth(x)+scalar([[.164,-.039],[.206,-.017],[.245,-.022],[.34,-.009],[.56,-.005],[b-.148,0],[b-.123,.012],[b-.08,.013],[b,-.01]],y)
    +.01*clamp(1-abs(r-.345)*17);
 }
 const side=(s,x,y,d=0)=>[x,y,s*(sideWidth(x,y)+d)];
 const top=[[-1.85,.861,.743],[-1.658,.911,.734],[-1.38,.96,.749],[-1.15,1.01,.755],[-.792,1.233,.714],
   [-.51,1.39,.676],[-.27,1.48,.643],[.05,1.523,.639],[.47,1.545,.635],[.9,1.537,.63],
   [1.36,1.511,.619],[1.59,1.489,.61],[1.696,1.448,.61],[1.81,1.221,.674],[1.89,1.031,.754]];
 const crown=x=>interp(top,x)[0],half=x=>interp(top,x)[1];
 const edge=x=>crown(x)-min(.067,(crown(x)-waist(x))*.55);
 const surf=(x,t,h=0)=>[x-.102*clamp((-1.15-x)/.7)*(1-t**4),crown(x)-(crown(x)-edge(x))*t*t+h,half(x)*t];
 const cab=(s,x,t,d=0)=>[x,lerp(waist(x),edge(x),t),s*(lerp(sideWidth(x,waist(x)),half(x),t)+.02*sin(t*PI)+d)];
 // Front and rear have independent mappings. The grille, tailgate, badges,
 // wiper and registration masks are all from the owner's photographs.
 let hatchPoint;
 for(const nose of [true,false]){
   const x=nose?front:rear;
   const outline=nose?[[0,.088],[.12,.13],[.3,.15],[.42,.164],[.57,.148],[.8,.141],[1,.102]]:
     [[0,.058],[.1,.085],[.25,.119],[.41,.11],[.53,.092],[.7,.082],[1,.009]];
   const endPoint=(t,v)=>{
     const y=lerp(.164,waist(x),v),bulge=scalar(outline,v)*(1-t**4);
     return [x+(nose?-1:1)*bulge,y+(crown(x)-waist(x))*v*(1-t*t),t*sideWidth(x,y)];
   };
   // Each scan line follows the bumper, plate, lamps or upper panel seam.
   const rows=[
     [0,100,383,277,390,459,380,1.52],[.12,82,356,277,375,476,354,1.35],
     [.24,74,333,277,348,483,329,1.15],[.50,77,285,275,286,481,280,1.13],
     [.72,86,245,274,245,469,243,1.16],[.92,90,211,273,211,467,210,1.13],
     [1,92,191,275,200,466,193,1.16]
   ];
   // Independently follow the registration plate corners and each headlamp.
   const fascia=[
     [0,116,389,184,392,289,393,391,393,471,373,2.5],
     [.12,89,351,183,376,288,380,391,383,508,347,2.5],
     [.17,82,331,183,366,288,370,387,373,521,333,2.62],
     [.37,51,286,181,335,285,339,391,343,541,302,2.72],
     [.5,43,247,178,311,285,320,391,316,554,257,2.14],
     [.63,39,212,174,286,285,296,394,291,559,223,1.95],
     [.82,36,189,166,261,284,266,403,263,560,198,1.73],
     [1,40,155,153,226,289,243,423,231,560,166,1.56]
   ];
   const fasciaMesh=patch(nose?1573:1536,112,60,(u,v)=>endPoint(2*u-1,v),(u,v)=>{
     if(nose){
       const [a,b,c,d,e,f,g,h,i,j,k]=interp(fascia,v);
       const t=2*u-1;
       const uv=interp([[-1,a,b],[-.67,lerp(a,c,.48),lerp(b,d,.5)],[-.345,c,d],[0,e,f],[.345,g,h],[.67,lerp(g,i,.52),lerp(h,j,.5)],[1,i,j]],t);
       if(abs(t)<.345)uv[1]=lerp(f,t<0?d:h,pow(abs(t)/.345,3));
       return [...uv,k];
     }
     const [x0,y0,cx,cy,x1,y1,k]=interp(rows,v),t=(2*u-1)*(nose?1:-1);
     const f=abs(t);
     return [lerp(cx,t<0?x0:x1,f),lerp(cy,t<0?y0:y1,f**3),k];
   });
   const lip=patch(trim,72,2,(u,v)=>mix(endPoint(2*u-1,1),surf(x,2*u-1),v));
   if(!nose){
     splitMesh(fasciaMesh,[[boot,hatchCut]]);splitMesh(lip,[[boot,hatchCut]]);
     hatchPoint=endPoint;
   }
   patch(black,50,1,(u,v)=>mix(endPoint(2*u-1,0),[x,.164,sideWidth(x,.164)*(2*u-1)],v));
 }
 // Bonnet and windscreen share the same cowl edge.
 patch(1573,72,44,(u,v)=>surf(lerp(front,-1.15,v),u*2-1),(u,v)=>{
    const t=2*u-1,f=abs(t);
    const [a,outer]=interp([[-1,40,155],[-.345,153,226],[0,289,243],[.345,423,231],[1,560,166]],t);
    const y=f<.345?lerp(243,t<0?226:231,pow(f/.345,3)):outer;
    const b=lerp(303,t<0?104:509,f);
    return [lerp(a,b,v),lerp(y,44-17*t*t,v),lerp(1.56,1.17,v)];
 });
 patch(1541,76,52,(u,v)=>surf(lerp(-1.15,-.317,v),u*1.96-.98,.002),(u,v)=>{
    const t=2*u-1;
    return [lerp(236+182*t,207+100*t,v),lerp(192-17*t*t,46+4*t*t,v),1.1];
 });
 const rearGlass=patch(1536,68,36,(u,v)=>surf(lerp(1.69,rear,v),2*u-1,.002),(u,v)=>{
    const t=1-2*u;
    return [lerp(278+123*t,275+182*t,v),lerp(98+8*t*t,200-8*t*t,v),1.13];
 });
 splitMesh(rearGlass,[[boot,hatchCut]],true);
 // Two overlapping viewpoints cover the roof. Avoid the garage background.
 patch(1558,64,28,(u,v)=>surf(lerp(-.317,.65,u),v*2-1),(u,v)=>{
   const x=lerp(223+v*110,553,u);
   return [x,lerp(181+9*u,283-43*u,v),1.27];
 });
 patch(1559,64,28,(u,v)=>surf(lerp(.65,1.69,u),v*2-1),(u,v)=>
   [lerp(5,344+96*v,u),lerp(208+u*31,332,v),1.37]);
 boot.carrier.add(oval([1.691,1.473,0],[.102,.029,.621],paint),
                  oval([1.776,1.464,0],[.02,.013,.191],red));
 oval([1.274,1.53,0],[.062,.022,.046],black);
 line([[1.283,1.53,0],[1.405,1.77,0]],.007);
 add(new T.BoxGeometry(3.7,.052,1.3),black,[0,.185,0]);
 // Rows are longitudinal stations with source pixel locations at the
 // window sill, shoulder crease and lower panel edge (including arches).
 function panel(s,id,anchors,faded=false){
   const start=anchors[0][0],end=anchors.at(-1)[0];
   const skin=patch(id,130,34,(u,v)=>{
     const x=lerp(start,end,u);
     return side(s,x,lerp(waist(x),bottom(x),v),faded?.001:0);
   },(u,v,[x,y])=>{
     const [ax,ay,bx,by,cx,cy,k]=interp(anchors,x);
     const t=(waist(x)-y)/.119;
     const p=t<1?mix([ax,ay],[bx,by],t):mix([bx,by],[cx,cy],(waist(x)-y-.119)/(waist(x)-bottom(x)-.119));
     const lift=id===1569?.22*v:0;
     return [...p,k+lift,faded?clamp((end-x)/.26):1];
   },1,1,faded);
   if(start<1.19&&end>-.87)splitSide(skin,s);
 }
 // Left front wing, passenger door and rear quarter, including the fuel lid.
 panel(1,1542,[
   [front,137,342,153,401,128,551,1.89],[-1.65,217,302,224,358,200,544,1.86],
   [-1.59,236,287,239,339,207,493,1.8],[-1.54,251,278,251,333,218,461,1.82],
   [-1.46,266,262,267,325,236,428,1.73],[-1.34,289,245,289,307,267,390,1.62],
   [-1.23,312,235,308,288,295,365,1.58],[-1.08,344,225,338,271,326,349,1.46],
   [-.97,361,220,357,261,350,353,1.48],[-.889,374,218,371,254,362,374,1.5],
   [-.87,378,217,376,251,365,397,1.49]
 ]);
 panel(1,1543,[
   [-.87,97,230,78,281,63,449,1.48],[-.68,164,240,150,290,124,449,1.47],
   [-.4,267,238,257,291,224,449,1.36],[-.04,386,226,377,282,327,438,1.3],
   [.228,467,218,454,266,402,415,1.24],[.59,562,208,545,249,458,400,1.25],
   [.86,596,205,591,240,499,391,1.24]
 ],true);
 panel(1,1569,[
   [.59,3,210,4,254,33,418,1.53],[.935,52,209,53,252,71,450,1.55],
   [.955,59,209,63,254,72,418,1.5],[1.03,83,209,88,253,84,379,1.48],
   [1.19,136,208,141,253,121,378,1.48],[1.3,166,205,174,255,151,388,1.45],
   [1.48,218,202,225,260,193,416,1.46],[1.591,262,200,267,260,229,456,1.53],
   [1.647,284,199,289,260,254,510,1.61],[1.66,291,197,296,260,269,535,1.6],
   [1.79,321,196,330,260,323,545,1.59],[rear,349,199,365,257,369,508,1.53]
 ]);
 // Right side has its own source views. No mirrored door or wheel imagery.
 panel(-1,1540,[
   [front,464,218,457,264,419,399,1.79],[-1.65,373,191,381,251,392,402,1.74],
   [-1.59,355,186,362,239,386,366,1.71],[-1.54,339,183,345,232,371,337,1.66],
   [-1.42,310,177,315,224,340,305,1.53],[-1.235,270,168,272,212,291,281,1.42],
   [-1.089,217,176,222,219,234,282,1.39],[-.95,182,182,190,222,203,305,1.39],
   [-.89,167,183,174,225,189,336,1.47],[-.87,158,184,168,225,177,358,1.51]
 ]);
 panel(-1,1539,[
   [-.87,370,183,384,229,367,374,1.25],[-.69,315,185,327,230,329,380,1.24],
   [-.35,222,184,230,226,230,384,1.27],[0,111,182,121,222,138,388,1.32],
   [.228,41,176,51,218,81,392,1.38]
 ]);
 panel(-1,1566,[
   [.228,378,294,380,362,362,561,1.06],[.59,252,266,251,326,258,515,1.08],
   [.765,191,251,196,304,196,486,1.1],[.935,147,243,151,291,160,479,1.08],
   [.955,143,241,147,290,156,451,1.08],[1.03,126,236,135,286,137,411,1.1],
   [1.19,87,226,79,271,99,373,1.15]
 ]);
 panel(-1,1538,[
   [1.19,231,265,233,310,270,404,1.11],[1.296,208,260,209,308,243,407,1.12],
   [1.5,163,252,164,307,198,452,1.17],[1.6,135,249,133,305,167,503,1.2],
   [1.64,127,242,123,305,151,546,1.22],[1.657,122,238,116,308,143,568,1.26],
   [1.8,92,232,74,306,98,578,1.31],[rear,69,230,49,303,30,540,1.31]
 ]);
 // Fit the detailed wheel-arch photograph to the arch apex, door shut line
 // and bumper joint. Feather only the boundary, leaving the marks opaque.
 const archDetail=patch(1564,100,44,(u,v)=>{
   const x=lerp(1.064,1.764,u),low=max(.34,bottom(x)+.004),high=min(.872,.686+(x-1.064)*1.74,1.05-(x-1.3)*.97);
   return side(-1,x,lerp(low,high,v),.002);
 },(u,v,[x,y])=>{
   const f=x-1.296;
   const px=262-f*552+(y-.65)*46;
   const py=239-(y-.65)*716+f*75+f*f*194;
   const feather=min(u*9,(1-u)*12,(1-v)*7,v*18,(432-px)/28,(px-8)/23,(py-12)/42,
      (270+.65*py-px)/22,(211+.68*px-py)/22);
   return [px,py,1.04,clamp(feather)];
 },1,.92,true);
 splitSide(archDetail,-1);
 // Right rear bumper corner in IMG_1537 is separate from the arch inspection.
 patch(1537,48,32,(u,v)=>{
    const x=lerp(1.669,rear,u);
    return side(-1,x,lerp(.164,.593,v),.003);
 },(u,v)=>[lerp(368,321,u)+12*v,lerp(416-10*u,297-23*u,v),1.23,clamp(min(u,1-u,v,1-v)*7)],1,1,true);
 // Upper glass and pillars follow the sill-to-roof curvature.
 function upper(s,id,rows){
   const start=rows[0][0],end=rows.at(-1)[0];
   const glassPanel=patch(id,80,22,(u,v)=>cab(s,lerp(start,end,u),v),(u,v,[x])=>{
     const [x0,y0,x1,y1,k]=interp(rows,x);
     return [lerp(x0,x1,v),lerp(y0,y1,v),k];
   });
   if(start<1.19&&end>-.87)splitSide(glassPanel,s,true);
 }
 upper(1,1542,[[front,135,341,135,340,1.85],[-1.56,223,287,208,272,1.63],[-1.15,318,232,281,208,1.32],[-.94,363,217,329,165,1.3]]);
 upper(1,1543,[[-.94,4,213,4,129,1.16],[-.64,136,232,151,86,1.12],[-.35,259,236,234,66,1.09],
   [.228,469,217,494,64,1.12],[.765,598,207,594,112,1.15]]);
 upper(1,1569,[[.765,3,207,4,72,1.21],[1.19,137,207,131,77,1.14],[1.54,226,202,217,88,1.15],[1.69,271,201,274,103,1.19],
   [1.81,321,198,312,158,1.2],[rear,349,199,347,197,1.18]]);
 upper(-1,1540,[[front,464,218,460,218,1.79],[-1.59,355,186,315,166,1.56],[-1.15,267,168,261,153,1.39],[-.94,170,181,197,122,1.31]]);
 upper(-1,1539,[[-.94,437,163,422,136,1.15],[-.6,315,184,323,91,1.08],[-.38,245,185,252,68,1.13],[.228,41,177,19,29,1.15]]);
 upper(-1,1566,[[.228,378,294,375,88,1.12],[.64,235,263,258,97,1.14],[1.19,87,225,143,117,1.19]]);
 upper(-1,1538,[[1.19,232,267,229,162,1.05],[1.55,153,250,152,169,1.12],[1.69,107,244,113,194,1.15],
  [1.82,80,237,85,217,1.13],[rear,69,230,68,229,1.12]]);
 for(const s of [-1,1]){
   patch(black,300,1,(u,v)=>{
     const x=lerp(front,rear,u),y=bottom(x);return [x,y,s*lerp(.56,sideWidth(x,y),v)];
   });
   patch(trim,52,4,(u,v)=>surf(lerp(-1.15,-.317,u),s*lerp(.978,1,v),.002));
   line(range(36,u=>surf(lerp(-.317,1.65,u),s*.966,.003)),.007,trim);
   for(const [i,part] of doors[s].entries()){
     const left=i?.228:-.87,right=i?1.19:.228;
     part.carrier.add(line(range(24,u=>cab(s,lerp(left,right,u),0,.002)),.006,trim));
   }
   line(range(30,u=>cab(s,lerp(-.992,1.49,u),.968,.001)),.007,paint);
   line(range(20,t=>side(s,lerp(-.871,.934,t),.17,.004)),.009,trim);
   line(range(28,u=>side(s,-.87+.046*u*u-.036*u,lerp(waist(-.87),.203,u),.004)),.0024,trim);
   // Physical mirror housing retains depth from glancing angles.
   const mirrorStart=car.children.length;
   const mx=s===1?-.518:-.685;
   line([[mx,.898,s*.815],[mx-.02,.934,s*.888],[mx,.971,s*.925]],.033,trim);
   oval([mx,.973,s*.932],[.107,.079,.137],trim);
   oval([mx-.009,.989,s*.933],[.105,.068,.139],paint);
   oval([mx+.078,.978,s*.94],[.022,.054,.096],glass);
   oval([mx-.055,.962,s*1.005],[.05,.006,.056],paint);
   doors[s][0].carrier.add(...car.children.slice(mirrorStart));
   for(const x of wx){
     const [id,cx,cy,rx,ry,skew,lean,k]=s===1?
        (x<0?[1571,215,414,89,55,16,8,1.12]:[1569,155,489,52,62,17,6,1.58]):
        (x<0?[1563,243,353,104,75,-13,5,1.07]:[1564,246,387,102,70,-18,9,1.1]);
     const disc=(radius,width,z,m)=>{
       const wheel=add(new T.CylinderGeometry(radius,radius,width,72),m,[x,.303,z*s]);
       wheel.rotation.x=PI/2;
     };
     disc(.34,.04,.583,black);disc(.301,.156,.732,tire);
     for(const [radius,thick,z,m] of [[.27,.032,.801,tire],[.24,.031,.808,tire],[.216,.018,.823,tire],[.266,.002,.835,black],[.288,.002,.829,trim]]){
       add(new T.TorusGeometry(radius,thick,10,72),m,[x,.303,s*z]);
     }
     // Project each original alloy face onto a shallow curved wheel.
     patch(id,76,15,(u,v)=>{
       const a=2*PI*u;
       return [x+.218*v*cos(a),.303+.218*v*sin(a),s*(.84+.013*(1-v*v))];
     },(u,v)=>{
       const a=2*PI*u,t=v*1.075,dx=s*t*cos(a),dy=-t*sin(a);
       return [cx+dx*rx+dy*skew,cy+dy*ry+dx*lean-6*v*v,k];
     });
   }
 }
 // A recessed photo surface and a continuous reveal behind each opening.
 // Opening coordinates run hinge to latch (u), sill to roof (v).
 const chrome=solid(0xb4b9c2,.32,.3);
 function border(fn,material,width,parent){
   const points=[...range(32,u=>fn(u,0)),...range(32,v=>fn(1,v)).slice(1),
     ...range(32,u=>fn(1-u,1)).slice(1),...range(32,v=>fn(0,1-v)).slice(1)];
   parent.add(line(points,width,material));
 }
 function wall(a,b,m,parent){
   for(const edge of [t=>[t,0],t=>[1,t],t=>[1-t,1],t=>[0,1-t]]){
     parent.add(patch(m,56,3,(t,f)=>mix(a(...edge(t)),b(...edge(t)),f)));
   }
 }
 function recess(part,surface,id,pixels,depth){
   const jamb=(u,v)=>surface(u,v,.068);
   const seal=(u,v)=>surface(.032+.936*u,.03+.94*v,.091);
   const inside=(u,v)=>surface(.048+.904*u,.048+.904*v,depth+.07*sin(PI*u)*sin(PI*v));
   wall((u,v)=>surface(u,v,.002),jamb,paint,car);
   wall(jamb,seal,trim,car);
   border(seal,black,.014,car);
   wall(seal,inside,black,car);
   const scenePhoto=patch(id,50,44,inside,pixels,1.1,.18);
   scenePhoto.userData.cabin=part.key;
   part.photo=id;
 }
 for(const s of [-1,1])for(const [i,part] of doors[s].entries()){
   const frontDoor=i===0,carrier=part.carrier;
   const topLeft=(1.414-.105*(.87+1.53*.98))/(1-.105*1.53);
   function panelPoint(u,v,d=0){
     let x,y;
     if(frontDoor){
       const q=clamp((v-.65)/.35);
       x=lerp(-.87+1.53*(topLeft-.98)*q,.228,u);
       y=v<.65?lerp(.211,.98,v/.65):lerp(.98,lerp(topLeft,1.414+.105*.228,u),q);
     }else{
       y=lerp(.211,1.412,v);
       x=lerp(.228,min(1.19,.63+.66*y),u);
     }
     const t=clamp((y-waist(x))/(edge(x)-waist(x)));
     const z=y<waist(x)?sideWidth(x,y):cab(1,x,t)[2];
     return [x,y,s*(z-d)];
   }
   const outer=(u,v)=>panelPoint(u,v,.001);
   const inner=(u,v)=>panelPoint(u,v,.034+.026*clamp((.67-v)*20));
   wall(outer,inner,paint,carrier);
   border(inner,trim,.009,carrier);
   const belt=frontDoor?.61:.63;
   const doorPhoto=frontDoor?(s===1?1585:1577):(s===1?1583:1580);
   // Corresponding photographed trim, in hinge-to-latch order.
   const lining={
     1577:[[129,224],[490,230],[151,405],[411,446]],
     1585:[[410,214],[114,230],[383,370],[178,448]],
     1580:[[185,206],[496,224],[226,408],[381,447]],
     1583:[[329,268],[21,288],[298,458],[186,502]]
   }[doorPhoto];
   const upholstered=(u,v)=>panelPoint(u,v*belt,.062+.025*sin(PI*u)*sin(PI*v));
   carrier.add(patch(doorPhoto,38,24,upholstered,(u,v)=>{
     return mix(mix(lining[2],lining[3],u),mix(lining[0],lining[1],u),v);
   },1.16,.16));
   border((u,v)=>panelPoint(u,lerp(belt,1,v),.033),trim,.019,carrier);
   carrier.add(line(range(28,u=>panelPoint(u,belt,.055)),.018,trim));
   carrier.add(line(range(18,t=>panelPoint(.19+.59*t,belt*(.48-.085*t),.095)),.019,trim));
   carrier.add(line(range(12,t=>panelPoint(.164+.115*t,belt*.79,.081)),.009,chrome));
   carrier.add(oval(panelPoint(1,.495,.03),[.008,.024,.011],trim));
   const cabinId=frontDoor?(s===1?1584:1575):(s===1?1550:1578);
   recess(part,panelPoint,cabinId,(u,v)=>{
     const t=s===1?u:1-u;
     if(cabinId===1550)return [lerp(56,431,t),lerp(481,2,v)];
     return [lerp(4,446,t),lerp(597,5,v)];
   },.153);
   // Rubber surrounds and the central pillar remain with the chassis.
   border((u,v)=>panelPoint(u,v,.06),black,.009,car);
   if(frontDoor)line(range(32,v=>panelPoint(1,v,.114)),.041,trim);
 }
 // Retain a stationary bumper and lamp surrounds as the glass and lid lift.
 function hatch(u,v,d=0){
   const z=lerp(-.591,.591,u),h=waist(rear);
   if(v<=.6){
     const y=lerp(.404,h,v/.6),p=hatchPoint(z/sideWidth(rear,y),(y-.164)/(h-.164));
     return [p[0]-d,p[1],z];
   }
   const x=lerp(rear,1.69,(v-.6)/.4),p=surf(x,z/half(x),.002);
   return [p[0]-d,p[1],z];
 }
 const hatchInner=(u,v)=>hatch(u,v,.046);
 wall(hatch,hatchInner,paint,boot.carrier);
 border(hatchInner,trim,.013,boot.carrier);
 boot.carrier.add(patch(trim,28,32,(u,v)=>hatchInner(u,v*.607)));
 border((u,v)=>hatchInner(u,.607+.393*v),trim,.018,boot.carrier);
 boot.carrier.add(line(range(22,t=>hatch(.41+.18*t,.083,.061)),.017,black));
 recess(boot,hatch,1545,(u,v)=>[lerp(595,6,u),lerp(434,2,v)],.204);
 const struts=[-1,1].map(s=>({
   fixed:V([1.826,1.023,s*.565]),joint:V([1.892,.856,s*.559]),
   tube:add(new T.CylinderGeometry(.013,.013,1,12),trim),
   rod:add(new T.CylinderGeometry(.007,.007,1,12),chrome)
 }));
 const axisY=V([0,1,0]);
 function segment(mesh,start,end){
   const direction=end.clone().sub(start);
   mesh.position.copy(start).lerp(end,.5);
   mesh.scale.y=direction.length();mesh.quaternion.setFromUnitVectors(axisY,direction.normalize());
 }
 function articulate(){
   for(const p of Object.values(parts)){
     const f=p.amount;
     p.pivot.rotation[p.axis]=p.angle*f*f*(3-2*f);
     for(const mat of p.windows)mat.uniforms.clarity.value=.62*f;
   }
   boot.carrier.updateWorldMatrix(true,false);
   for(const strut of struts){
     const {fixed,joint,tube,rod}=strut;
     tube.visible=rod.visible=boot.amount>.18;
     const tip=joint.clone().applyMatrix4(boot.carrier.matrixWorld);
     const mid=fixed.clone().lerp(tip,.54);
     segment(tube,fixed,mid);segment(rod,mid,tip);
   }
 }
 car.userData={parts,articulate};
 articulate();
  const shade=document.createElement('canvas');shade.width=shade.height=256;
  const c=shade.getContext('2d'),g=c.createRadialGradient(128,128,0,128,128,128);
  for(const [i,a] of [[0,.86],[.48,.67],[.65,.32],[.84,.064],[1,0]])g.addColorStop(i,'rgba(17,25,39,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,256,256);
  const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false});
  function shadowAt(x,z,w,l){
    const a=add(new T.PlaneGeometry(w,l),shadow,[x,.001,z]);a.rotation.x=-PI/2;
  }
  shadowAt(0,0,5.94,3.3);shadowAt(0,0,4.7,2.5);
  for(const x of wx)for(const z of [-.755,.755])shadowAt(x,z,1.04,.55);
  return car;
}
