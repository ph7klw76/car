// Photo-mapped Honda Jazz. X runs from front to rear, +Z is the left side.
// Reference points are in a 600 px long-edge coordinate system, at half map size.
function makeJazz(T,refresh) {
 const {sin,cos,sqrt,PI,abs,min,max}=Math;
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
 function add(g,m,p=[0,0,0]){
   const mesh=new T.Mesh(g,m);mesh.position.set(...p);car.add(mesh);return mesh;
 }
 const solid=(color,metalness=0,roughness=.44)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
 const black=solid(0x080a0d),trim=solid(0x292e35),red=solid(0x940818);
 function oval(p,d,m){
   const a=add(new T.SphereGeometry(1,22,12),m,p);a.scale.set(...d);return a;
 }
 function line(points,r,m=black){
   const path=new T.CatmullRomCurve3(points.map(V));
   return add(new T.TubeGeometry(path,max(10,Math.ceil((points.length-1)*.83)),r,6),m);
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

 // Studio lighting in world coordinates. Calculate silver, glass and polished
 // trim separately so the softboxes move continuously as the camera orbits.
 const vertexShader=`
   attribute vec2 values;
   varying vec2 st,weight;
   varying vec3 N,P;
   void main(){
     st=uv; weight=values;
     P=(modelMatrix*vec4(position,1.)).xyz;
     N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`;
 const fragmentShader=`
   uniform sampler2D photograph;
   uniform float warmth,clarity,finish,amount;
   varying vec2 st,weight;
   varying vec3 N,P;
   float band(float d,float w,float blur){return 1.-smoothstep(w,w+blur,abs(d));}
   void main(){
     vec3 n=normalize(N),v=normalize(cameraPosition-P);
     if(dot(v,n)<0.)n=-n;
     vec3 r=reflect(-v,n);
     float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
     vec3 photo=vec3(.5);
     if(amount>0.){
       vec3 raw=texture2D(photograph,st).rgb;
       photo=raw*mix(vec3(1.),vec3(.93,1.016,1.14),warmth);
       float l=dot(photo,vec3(.25,.65,.10));
       photo*=weight.x/(1.+max(0.,weight.x-1.)*.68*l);
     }
     float lum=dot(photo,vec3(.24,.64,.12));
     vec3 col=photo;
     // Soft wall bounce, black flags, bright side strips and a broad skylight.
     float level=r.y+.08*r.x+.05*r.z+.105*P.y+.073*P.x-.046*P.z;
     float key=band(level-.51,.095,.095)*(.35+.65*smoothstep(-.98,.22,-r.x));
     float ribbon=band(level-.26,.012,.036)*smoothstep(-1.,.3,r.x);
     float roof=band(r.x+.26*r.z+.18*P.x+.08,.23,.25)*smoothstep(.52,.95,r.y);
     float pillar=band(r.z+.5*r.x+.055*P.z,.066,.15)*smoothstep(-.4,.47,r.y);
     float flag=band(level+.05,.09,.19);
     float room=.148+.41*smoothstep(-.41,.64,level)+.165*smoothstep(.52,.95,r.y)
       +.34*key+.25*ribbon+.26*roof+.19*pillar-.21*flag;
     vec3 env=vec3(.93,.965,1.01)*room;
     if(finish==1.){
       float lit=.548+.119*n.y+.026*n.z-.028*n.x+.068*smoothstep(.32,.94,P.y);
       float floorShade=.696+.304*smoothstep(.1,.56,P.y);
       vec3 silver=vec3(.98,.996,1.025)*(lit+.214*(room-.43)+.052*key+.04*roof);
       silver+=vec3(.029*smoothstep(-.03,.32,n.y)-.042*flag);
       silver+=vec3(amount*(lum-.52));
       col=mix(silver,vec3(.83,.887,.945),rim*.59)*floorShade;
     }else if(finish==2.){
       col=vec3(.039,.057,.081)+env*(.235+.35*rim)+.053*key+.035*ribbon;
       col+=amount*(mix(photo,vec3(lum),.61)-.145);
     }else if(finish==3.){
       col=env*1.09+.055+.14*rim;
     }else if(finish==4.){
       col=photo*(.93+.15*n.y)+env*.09+.09*key+.1*rim;
     }else if(finish==5.){
       col=vec3(.057,.062,.07)+env*.087+.038*n.y+.02*rim;
       col*=.59+.41*smoothstep(0.,.18,P.y);
     }else if(finish==6.){
       col=vec3(.535,.546,.56)+.17*n.y+.42*(env-.42)+.116*rim-.05*n.x;
     }else if(finish==8.){
       col=vec3(.012,.019,.029)+env*(.165+.31*rim)+.055*key;
     }else if(finish==9.){
       col=vec3(.012,.019,.026)+vec3(lum)*1.34+env*.046;
     }else if(finish==7.){
       // Preserve scuffs and marks, blending out the exposure at the edges.
       col=vec3(.587,.593,.619)+(lum-.694)*1.22+.116*n.y+.17*(room-.43);
     }
     gl_FragColor=vec4(clamp(col,0.,1.),(amount>0.?weight.y:1.)*(1.-clarity));
   }`;
 function surface(finish,id=null,warmth=1,amount=id?1:0,overlay=false){
   return new T.ShaderMaterial({uniforms:{photograph:{value:id?texture(id):null},warmth:{value:warmth},
     clarity:{value:0},finish:{value:finish},amount:{value:amount}},vertexShader,fragmentShader,
     side:T.DoubleSide,transparent:overlay,depthWrite:!overlay,forceSinglePass:true,
     polygonOffset:overlay,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 }
 const paint=surface(1),glass=surface(2),chrome=surface(3),rubber=surface(5),alloy=surface(6),piano=surface(8);
 const dark=solid(0x11141a),gasket=solid(0x20232a),light=solid(0xe2ebfa);
 function pane(mesh,part){
   mesh.material.transparent=true;
   mesh.material.depthWrite=false;
   part.windows.push(mesh.material);
   part.carrier.add(mesh);
 }

 // Batch static trim per hinge. Local transforms are baked into the
 // combined mesh, but the four door pivots, hatch and cabin hit targets
 // remain separate for animation and picking. Leave glass in draw order.
 function consolidate(parent){
   const batches=new Map();
   for(const m of parent.children){
     if(!m.isMesh||m.material.transparent||m.material.uniforms?.photograph?.value||m.userData.cabin)continue;
     if(!batches.has(m.material))batches.set(m.material,[]);
     batches.get(m.material).push(m);
   }
   for(const [material,items] of batches){
     if(items.length<2)continue;
     const geometry=new T.BufferGeometry();
     let count=0,indices=0;
     for(const {geometry:g} of items){
       count+=g.attributes.position.count;
       indices+=g.index?g.index.count:g.attributes.position.count;
     }
     const pos=new T.BufferAttribute(new Float32Array(3*count),3);
     const norm=new T.BufferAttribute(new Float32Array(3*count),3);
     const idx=count>65535?new Uint32Array(indices):new Uint16Array(indices);
     let offset=0,ptr=0;
     const point=new T.Vector3(),matrix=new T.Matrix3();
     for(const m of items){
       m.updateMatrix();matrix.getNormalMatrix(m.matrix);
       const {position,normal}=m.geometry.attributes,index=m.geometry.index;
       for(let i=0;i<position.count;i++){
         point.fromBufferAttribute(position,i).applyMatrix4(m.matrix);
         pos.setXYZ(offset+i,point.x,point.y,point.z);
         point.fromBufferAttribute(normal,i).applyNormalMatrix(matrix);
         norm.setXYZ(offset+i,point.x,point.y,point.z);
       }
       if(index)for(let i=0;i<index.count;i++)idx[ptr++]=offset+index.getX(i);
       else for(let i=0;i<position.count;i++)idx[ptr++]=offset+i;
       offset+=position.count;
       parent.remove(m);
     }
     geometry.setIndex(new T.BufferAttribute(idx,1));
     geometry.setAttribute('position',pos);geometry.setAttribute('normal',norm);
     parent.add(new T.Mesh(geometry,material));
   }
 }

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
   doors[s]=[hinge('front'+suffix,[-.83,.7,.815*s],'y',-s*1.22),
             hinge('rear'+suffix,[.228,.7,.816*s],'y',-s*1.19)];
 }
 const boot=hinge('boot',[1.565,1.435,0],'z',1.685);

 const cuts=[
   [p=>p[1]-.202,p=>p[0]+.83,p=>.228-p[0]],
   [p=>p[1]-.202,p=>p[0]-.228,p=>1.164-p[0],p=>.727+.567*p[1]-p[0]]
 ];

 function splitMesh(mesh,regions){
   const g=mesh.geometry,attrs=Object.entries(g.attributes);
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
     dest.add(new T.Mesh(out,mesh.material));
   }
 }
 const splitSide=(mesh,s)=>splitMesh(mesh,doors[s].map((part,i)=>[part,cuts[i]]));
 function patch(id,nx,ny,position,uv,gain=1,warmth=1,overlay=false,finish=0,amount=1){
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
   return add(g,surface(finish,id,warmth,amount,overlay));
 }

 const front=-1.64,rear=1.712,wx=[-1.206,1.324],sill=.202,base=.145;
 const sq=x=>x*x,gauss=x=>Math.exp(-x*x);
 const smooth=t=>clamp(t)**2*(3-2*clamp(t));
 const bez=(a,b,c,d,t)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3;
 const waist=x=>.934+.052*x;
 const arch=x=>min(...wx.map(w=>abs(x-w)));
 const bottom=x=>{
   const d=arch(x);
   return d<.346?.301+sqrt(.346**2-d*d):lerp(.301,base,smooth((d-.346)/.021));
 };
 // Shoulder ridge sweeps down towards the front wheel. The lower door
 // scallop, flared arches and rolled sill are shared by every side panel.
 const ridge=x=>waist(x)-.144-.121*smooth((-.42-x)/.6);
 function width(x,y){
   const h=waist(x)-y,f=y-ridge(x);
   const d=Math.hypot(arch(x),y-.301);
   const flank=.827+.02*gauss((y-.57)/.264)-.043*gauss((y-.12)/.114)
      -.013*gauss((y-.338)/.074)+.006*gauss((y-.224)/.031);
   const crease=(.0054*gauss((f-.017)/.024)-.0105*gauss((f+.026)/.042))
      *smooth((x+1.08)/.49)*smooth((1.79-x)/.24);
   const lip=(.019*gauss((d-.358)/.075)+.006*gauss((d-.411)/.037))
      *smooth((x-front)/.077)*smooth((rear-x)/.063);
   const pocket=[.045,.986].reduce((v,c)=>v+.009*gauss((x-c)/.077)*gauss((f-.019)/.028),0);
   return flank-.033*gauss(h/.103)+crease+lip-pocket;
 }
 const side=(s,x,y,d=0)=>[x,y,s*(width(x,y)+d)];
 const path=(fn,r=.003,mat=black,parent=car,n=42)=>parent.add(line(range(n,fn),r,mat));
 // Front and rear end caps turn through 90 degrees and meet the fenders
 // tangentially. Parameter q runs from the centreline to the side.
 const span=q=>bez(0,.62,1,1,q);
 const depth=q=>bez(1,1,.875,0,q);
 function nose(s,q,v,d=0){
   const top=.777+.072*span(q)**2;
   const y=lerp(base,lerp(top,waist(front),smooth((q-.88)/.12)),v);
   const length=.393+.033*gauss((y-.477)/.116)-.05*gauss((y-.14)/.066)
      -.034*gauss((y-.276)/.067)-.064*smooth((y-.588)/.22);
   const flare=.019*gauss((q-.653)/.244)*gauss((v-.44)/.2);
   return [front-(length+flare)*depth(q)-d*cos(q*PI/2),y,s*(width(front,y)*span(q)+d*sin(q*PI/2))];
 }
 // The tailgate narrows towards the sill with a recess for the plate.
 const cut=.398,shoulder=waist(rear);
 const gateEdge=y=>.405+.092*smooth((y-.4)/.49)-.051*(1-smooth((y-cut)/.054));
 function tail(s,q,y,d=0){
   const lip=.021*gauss((y-.389)/.043)+.03*gauss((y-.26)/.122)-.034*gauss((y-.15)/.046);
   const well=.036*(1-smooth((q-.22)/.112))*smooth((y-.624)/.056)*(1-smooth((y-.892)/.061));
   const sweep=.011*gauss((y-.577)/.086)-.039*smooth((y-.804)/.23);
   return [rear+(.184+lip+sweep-well)*depth(q)+d*cos(q*PI/2),y,s*(width(rear,y)*span(q)+d*sin(q*PI/2))];
 }
 // Roof edge, side glass and swept A and C pillars. Shared boundary
 // functions keep the roof, glass, cowl and opening windows watertight.
 const cowl=-1.051,start=-.278,end=1.556;
 const leading=t=>lerp(cowl,start,t),trailing=t=>lerp(rear,end,t);
 const rail=x=>1.49-.09*sq(x-.676)-.034*gauss((x+.404)/.257);
 const roofWidth=x=>.649+.013*gauss((x-.48)/.716)-.021*gauss((x-1.64)/.305);
 function cabin(s,x,t,d=0){
   const r=clamp((x-leading(t))/(trailing(t)-leading(t)));
   const x0=lerp(cowl,rear,r),x1=lerp(start,end,r);
   const y=lerp(waist(x0),rail(x1),t)+.031*sin(PI*t)*gauss(r/.16);
   const z=lerp(width(x0,waist(x0)),roofWidth(x1),t)+.024*sin(PI*t);
   return [x,y,s*(z+d)];
 }
 function roof(s,q,x,d=0){
   const j=clamp((x-start)/(end-start)),f=1-q*q;
   return [x+lerp(-.074,.042,j)*f,rail(x)+.074*(1-q**4)*.63+.031*f+d,s*q*roofWidth(x)];
 }
 function screen(s,q,t,d=0){
   const edge=cabin(s,leading(t),t);
   const round=(1-q*q);
   return [edge[0]-(.074+.034*(1-t))*round-d*.53,
     edge[1]+(.084-.053*t)*round+(.015+.0316*t)*(1-q**4)+d*.85,
     edge[2]*q];
 }
 function backGlass(s,q,t,d=0){
   const at=cabin(s,trailing(t),t),p=tail(s,q,shoulder);
   return [at[0]+lerp(p[0]-rear,.042*(1-span(q)**2),t)+d,
      at[1]+t*(.0466*(1-span(q)**4)+.031*(1-span(q)**2)),s*span(q)*abs(at[2])];
 }
 function hood(s,q,t,d=0){
   const roll=span(q),a=nose(s,q,1),b=screen(s,roll,0);
   const p=mix(a,b,t),f=1-roll**2;
   p[1]+=.019*sin(PI*t)*f+.014*gauss((roll-.71-.041*t)/.074)*sin(PI*t)+d;
   p[1]+=.021*sin(PI*t)*gauss((roll-.88)/.122);
   return p;
 }
 function hatch(u,v,d=0){
   const r=u*2-1,s=r<0?-1:1;
   if(v<.6){
     const y=lerp(cut,shoulder,v/.6);
     const p=tail(s,abs(r)*gateEdge(y),y);
     p[0]-=d;return p;
   }
   const t=(v-.6)/.4;
   return backGlass(s,abs(r)*lerp(gateEdge(shoulder),.574,t),t,-d);
 }

 // Kept as separate meshes so the headlamps, trim and vent lips have a
 // silhouette and a specular response independent of the silver paint.
 const tint=(id,n,m,pos,uv,gain=1,kind=4,amount=1,parent=car,warmth=.82)=>{
   const mesh=patch(id,n,m,pos,uv,gain,warmth,false,kind,amount);
   if(parent!==car)parent.add(mesh);
   return mesh;
 };
 const blank=(mat,n,m,pos,parent=car)=>{
   const mesh=patch(mat,n,m,pos);
   if(parent!==car)parent.add(mesh);return mesh;
 };
 function edging(fn,r,mat=black,parent=car){
   for(const edge of [u=>[u,0],u=>[1,u],u=>[1-u,1],u=>[0,1-u]])
     path(t=>fn(...edge(t)),r,mat,parent,30);
 }
 for(const s of [-1,1]){
   blank(paint,62,44,(q,v)=>nose(s,q,v));
   blank(dark,54,3,(q,v)=>mix(nose(s,q,0),[front,base,.7*s*span(q)],v));
   tint(1573,56,28,(q,v)=>hood(s,q,v),(q,v)=>{
     const t=span(q),edge=s===1?509:104;
     return [lerp(289+(s===1?258:-248)*t,lerp(303,edge,t),v),
       lerp(239-86*t**3,71-30*t*t,v),1.26];
   },1,1,.087);
   path(q=>hood(s,q,0,.001),.0032,dark);
   path(t=>hood(s,.675+.092*t,t,.002),.0024,dark);
   // Cowl trim and windscreen follow the bonnet curvature.
   blank(gasket,62,5,(q,v)=>hood(s,q,1-(1-.74*q*q)*v*.118,.002));
   blank(paint,32,22,(q,v)=>screen(s,q,v));
   const wind=(u,v)=>screen(s,u*(.946-.025*v-.023*gauss(v/.094)-.033*gauss((1-v)/.104)),.009+.983*v,.004);
   tint(1541,38,28,wind,(u,v)=>[lerp(236+178*u*s,207+96*u*s,v),lerp(188-12*u*u,48+6*u*u,v)],1,2,.57);
   path(v=>wind(1,v),.008,gasket);
   path(u=>wind(u,1),.005,black);
   path(u=>wind(u,0),.006,black);
   for(const [x0,x1] of [[.09,.93]]){
     path(t=>screen(s,lerp(x0,x1,t),.035+.011*sin(t*PI),.008),.006,black);
     path(t=>screen(s,lerp(.31,.64,t),.012+.032*t,.011),.004,gasket);
   }
   // One continuous curved roof panel with inset rain channels.
   const top=(q,v)=>roof(s,q,lerp(start,end,v));
   for(const [i,id] of [1558,1559].entries()){
     tint(id,33,27,(q,v)=>top(q,(v+i)/2),(q,v)=>{
       const r=(1+s*q)*.5;
       return id===1558?[lerp(223+r*110,553,v),lerp(182+9*v,282-43*v,r),1.18]
                    :[lerp(5,344+96*r,v),lerp(209+v*31,331,r),1.29];
     },1,1,.052);
   }
   path(v=>top(.933,v),.005,gasket);
   path(v=>top(.919,v),.0034,paint);
   // The piano black grille, chrome blade and headlamp housings follow
   // the curved bumper. The centre emblem is its own photographic inset.
   const grille=(u,v,d=0)=>{
     const low=.556+.032*u**4;
     return nose(s,u*.269,lerp(low,.999,v),.009+.006*sin(PI*v)*(1-u*u)+d);
   };
   blank(piano,32,18,grille);
   path(u=>grille(u,0),.0065,gasket);
   path(u=>grille(u,.025,.003),.0038,chrome);
   path(u=>grille(u,1),.005,black);
   const blade=(u,v)=>grille(u*(.876+.115*v),lerp(.68+.069*u**3,.956+.018*u**2,v),.003+.01*sin(PI*v));
   tint(1573,42,10,blade,(u,v)=>[284+s*lerp(34,116,u),lerp(262,252,v)-11*u**3],
     1.49,9,1,car,1.3);
   path(u=>blade(u,0),.004,alloy);
   path(u=>blade(u,.1),.0028,chrome);
   const wing=(u,v)=>nose(s,lerp(.268,.463,u),lerp(.587+.107*u,.994,v),.008);
   blank(piano,22,6,wing);
   path(u=>wing(u,.034),.0039,chrome);
   path(u=>wing(u,0),.006,gasket);
   const head=(u,v)=>{
     const q=lerp(.267+.033*(1-v),.969-.043*(1-v),u);
     const low=.734-.061*gauss((u-.298)/.143)+.244*u**3;
     const high=.997-.017*gauss((u-.982)/.067);
     return nose(s,q,lerp(low,high,v),.012+.017*sin(PI*v)*sin(PI*u));
   };
   const lens=s===1?
     [[0,92,205,108,238],[.288,164,209,167,267],[.588,276,201,278,266],
       [.856,348,194,348,236],[1,382,186,376,203]]:
     [[0,486,221,476,257],[.288,459,225,458,261],[.61,409,231,418,264],
       [.83,377,230,380,255],[1,348,227,352,236]];
   tint(s===1?1572:1540,52,15,head,(u,v)=>{
     const [a,b,c,d]=interp(lens,u);return [lerp(c,a,v),lerp(d,b,v)];
   },s===1?1.46:1.68,4,1,car,1.34);
   edging(head,.005,gasket);
   path(u=>head(u,.078),.0029,chrome);
   path(t=>head(.251+.06*t,.105+.87*t),.0028,alloy);
   path(u=>head(.302+.634*u,.917),.0027,gasket);
   path(t=>nose(s,lerp(.806,1,t),lerp(.852,.591,t),.001+.011*(1-t)**8),.00185,gasket);
   path(t=>side(s,lerp(front,-1.464,t),lerp(.56,.532,t),.001),.0018,gasket);
   // Recessed lower air intake, lateral pods and splitter.
   const lower=(u,v)=>nose(s,u*lerp(.289,.385,v),.091+.214*v+.047*u**3,.006);
   blank(black,26,6,lower);
   path(u=>lower(u,0),.006,gasket);
   for(let k=1;k<4;k++)path(u=>lower(u,k*.213),.006,dark);
   const pod=(u,v)=>nose(s,lerp(.329+.068*v,.759-.069*(1-v),u),
       .109+.066*u+(.201+.07*u)*v+.022*gauss(u/.14)*(1-v)+.068*gauss((1-u)/.124)*(1-v)-.042*gauss((1-u)/.112)*v,.009);
   blank(gasket,32,14,pod);
   edging(pod,.01,paint);
   blank(black,32,10,(u,v)=>pod(.057+.89*u,.17+.76*v));
   path(u=>pod(u,.97),.008,alloy);
   path(u=>pod(u,.055),.006,paint);
   for(let k=1;k<4;k++)path(u=>pod(.087+.805*u,.188+.163*k),.0045,dark);
   path(q=>nose(s,q,.019,.001),.009,gasket);
   // Bumper skin and side returns stay attached as the boot lifts.
   blank(paint,60,22,(q,v)=>tail(s,q,lerp(base,cut,v)));
   blank(dark,50,3,(q,v)=>mix(tail(s,q,base),[rear,base,.7*s*span(q)],v));
   blank(paint,48,38,(u,v)=>{
     const y=lerp(cut,shoulder,v);return tail(s,lerp(gateEdge(y),1,u),y);
   });
   const inset=(u,v)=>tail(s,lerp(.365+.074*(1-v),.753-.041*(1-v),u),.221+.022*u+.068*v+.024*u*v,.006);
   blank(black,32,8,inset);edging(inset,.007,gasket);
   for(let k=1;k<4;k++)path(u=>inset(u,k*.235),.004,trim);
   path(u=>tail(s,.77*u,.166+.034*gauss((u-.49)/.096),.004),.007,alloy);
   path(u=>tail(s,.381*u,.194,.009),.017,dark);
   for(const q of [.205,.623])path(t=>tail(s,q+.009*cos(t*PI*2),.324+.013*sin(t*PI*2),.002),.00175,gasket);
   // Tail lamp facets wrap the corner and continue up to the roof spoiler.
   const lamp=(u,v)=>{
     const bottom=.691+.025*u+.198*u**3;
     const top=1.008-.079*smooth((u-.34)/.64);
     const y=lerp(bottom,top,v);
     const q=lerp(gateEdge(y)+.005,1.236+.064*v,u);
     const d=.008+.023*sin(PI*u)*sin(v*PI);
     if(q>1)return side(s,rear-(q-1)*.565,y,d);
     return tail(s,q,y,d);
   };
   const stops=s===1?
     [[0,363,249,373,357],[.284,323,218,349,353],[.585,302,235,317,333],
       [.852,264,243,269,291],[1,237,254,237,265]]:
     [[0,51,307,22,411],[.273,76,283,52,411],[.577,101,299,97,385],
       [.862,139,311,133,347],[1,158,317,155,324]];
   tint(s===1?1569:1538,32,22,lamp,(u,v)=>{
     const [a,b,c,d]=interp(stops,u);return [lerp(c,a,v),lerp(d,b,v)];
   },1.68,4,1,car,.12);
   edging(lamp,.0048,black);
   path(t=>lamp(.07+.55*t,.084),.007,red);
   path(t=>side(s,lerp(1.711,1.592,t),lerp(.773,.521,t),.001),.002,gasket);
   const windowBound=t=>lerp(gateEdge(shoulder),.574,t);
   blank(paint,34,24,(u,t)=>backGlass(s,lerp(windowBound(t),1,u),t));
   const upright=(u,t)=>backGlass(s,windowBound(t)+.004+u*(.17-.073*t),t,.008);
   tint(1536,18,30,upright,(u,v)=>[lerp(275-s*(152+15*u),276-s*(126+10*u),v),lerp(192,111,v)],1.41,4,1,car,.3);
   edging(upright,.0038,gasket);
 }

 // The masked front photograph gives a square-on view of the badge.
 const emblem=(u,v)=>{
   const w=u*2-1,h=v*2-1,round=1-.118*h**6;
   return [-2.067-.006*(1-w*w)+.019*v,.654+.056*h*(1-.137*w**6),.078*w*round];
 };
 blank(piano,32,10,(u,v)=>[-2.048+.018*v,.654+.108*(v-.5),.142*(u-.5)]);
 tint(1541,30,24,emblem,(u,v)=>[260+52*u,421-39*v],1.47,9);
 edging(emblem,.0037,chrome);
 // Plate blanks sit above the original masked registration areas.
 function plate(pos,parent){
   const face=(u,v)=>pos((u-.5)*.456,(v-.5)*.115);
   blank(dark,26,8,face,parent);
   edging(face,.006,black,parent);
 }
 plate((z,y)=>[-2.071,.362+y,z],car);
 blank(gasket,18,2,(u,v)=>[-2.057-.006*v,.362+.124*(v-.5),.464*(u-.5)]);
 const lid=boot.carrier;
 blank(paint,66,36,(u,v)=>hatch(u,v*.6),lid);
 const glassPane=patch(1536,48,26,(u,v)=>hatch(u,.6+.4*v),(u,v)=>{
   const t=1-2*u;return [lerp(276+153*t,278+117*t,v),lerp(196-5*t*t,102+9*t*t,v)];
 },1,.8,false,2,.7);
 pane(glassPane,boot);
 edging((u,v)=>hatch(u,v,-.002),.0048,gasket,lid);
 const brow=(u,v)=>hatch(u,.512+.088*v-.009*sin(u*PI),-.004);
 tint(1536,78,16,brow,(u,v)=>{
   const t=1-2*u;
   return [273+t*165,lerp(222-16*t*t,192+4*t*t,v)];
 },1.16,4,1,lid);
 path(u=>brow(u,.013),.0033,chrome,lid);
 path(u=>brow(u,1),.005,gasket,lid);
 plate((z,y)=>[1.879,.785+y,z],lid);
 for(const s of [-1,1]){
   const badge=(u,v)=>tail(s,.315+u*.104,.823+.036*v+.012*u,.004);
   tint(1536,26,7,badge,(u,v)=>s===1?[151-34*u,236-11*v-3*u]:[390+42*u,237-11*v-4*u],1.2,4,1,lid);
 }
 path(t=>hatch(.341+.453*t,.623+.033*t+.025*sin(PI*t),-.017),.0095,black,lid);
 path(t=>hatch(.347+.148*t,.608+.054*t,-.021),.015,gasket,lid);
 const spoiler=(u,v)=>{
   const r=2*u-1,q=abs(r);
   return [1.523+.158*v+.04*(1-q**2),rail(end)+.072*(1-q**3)+.011*sin(v*PI)-.038*v,.64*r];
 };
 blank(paint,48,12,spoiler,lid);
 blank(gasket,48,10,(u,v)=>{const p=spoiler(u,v);p[1]-=.034;return p},lid);
 edging(spoiler,.009,paint,lid);
 path(t=>{const p=spoiler(t,1);p[1]-=.013;return p},.018,paint,lid);
 path(t=>{const p=spoiler(.364+.272*t,1);p[0]+=.016;p[1]-=.012;return p},.01,red,lid);
 const aerial=roof(1,0,1.287);
 oval(aerial,[.066,.023,.039],gasket);
 path(t=>[aerial[0]+.103*t,aerial[1]+.219*t,0],.0055,dark);
 add(new T.BoxGeometry(3.49,.058,1.29),black,[.033,.169,0]);

 // Door skins follow the same mathematical surface as the fenders. Split
 // the side only below the beltline, interpolating continuous normals.
 const pillar=.228,leftJamb=-.83;
 const rearJamb=y=>min(1.164,.727+.567*y);
 const belt=.621;
 const xRange=(i,t)=>i?[pillar,1.164-.021*t]:[leftJamb+.652*t,pillar];
 function doorPoint(s,i,u,v,d=0){
   if(v<=belt){
     const h=v/belt,x1=i?lerp(pillar,1.164,u):lerp(leftJamb,pillar,u);
     const y=lerp(sill,waist(x1),h);
     return side(s,i?lerp(pillar,rearJamb(y),u):x1,y,-d);
   }
   const t=(v-belt)/(1-belt);
   return cabin(s,lerp(...xRange(i,t),u),t,-d);
 }
 function handle(s,x,parent){
   const handlePoint=t=>{
     const a=x+.176*(t-.5);
     return side(s,a,ridge(a)+.02,.023+.013*sin(t*PI));
   };
   const hollow=side(s,x,ridge(x)+.016,-.004);
   parent.add(oval(hollow,[.092,.026,.007],gasket));
   parent.add(oval(handlePoint(.5),[.092,.0175,.017],alloy));
   for(const t of [.057,.935])parent.add(oval(handlePoint(t),[.017,.015,.029],paint));
   path(u=>{const a=handlePoint(.1+.8*u);a[1]+=.009;a[2]+=s*.014;return a},.003,chrome,parent,12);
   parent.add(oval(handlePoint(.85).map((p,i)=>p+(i===2?.02*s:0)),[.009,.005,.003],black));
 }
 for(const s of [-1,1]){
   const flank=blank(paint,234,64,(u,v)=>{
     const x=lerp(front,rear,u);return side(s,x,lerp(bottom(x),waist(x),v));
   });
   // A common derivative on both sides of each shut line removes faceting.
   const {position,normal}=flank.geometry.attributes;
   for(let i=0;i<position.count;i++){
     const x=position.getX(i),y=position.getY(i),e=.002;
     normal.setXYZ(i,(width(x-e,y)-width(x+e,y))/(2*e),(width(x,y-e)-width(x,y+e))/(2*e),s);
   }
   splitSide(flank,s);
   blank(dark,276,1,(u,v)=>{
     const x=lerp(front,rear,u);return [x,bottom(x),s*lerp(.53,width(x,bottom(x)),v)];
   });
   for(const x of wx){
     const arc=t=>side(s,x+.346*cos(PI*t),.301+.346*sin(PI*t),.001);
     path(arc,.0055,paint);
     blank(black,76,3,(u,v)=>mix(arc(u),[x+.346*cos(u*PI),.301+.346*sin(u*PI),s*.542],v));
     blank(black,72,2,(u,v)=>[x+v*.347*cos(u*PI),.301+v*.347*sin(u*PI),s*.542]);
     blank(black,2,2,(u,v)=>[x+lerp(-.345,.345,u),.143+.159*v,s*.544]);
   }
   path(u=>side(s,lerp(-.832,.939,u),.166,.003),.008,gasket);
   path(u=>side(s,lerp(-.83,.932,u),.183,.004),.006,paint);
   // Front quarter light, triangular rear quarter light and painted pillars.
   blank(paint,26,22,(u,t)=>cabin(s,lerp(leading(t),xRange(0,t)[0],u),t));
   blank(paint,34,22,(u,t)=>cabin(s,lerp(xRange(1,t)[1],trailing(t),u),t));
   // The fixed triangular pane tapers towards the base of the A pillar.
   const quarter=(u,v)=>{
     const t=.022+v*(.173+.556*u);
     const x=lerp(leading(t)+.043,leftJamb+.652*t-.012,u);
     return cabin(s,x,t,.004);
   };
   blank(glass,22,20,quarter);edging(quarter,.007,dark);
   const small=(u,v)=>{
     const t=.025+.144*u+(.856-.23*u)*v;
     return cabin(s,lerp(xRange(1,t)[1]+.008,1.465-.056*v-.07*sq(2*v-1),u),t,.004);
   };
   blank(glass,28,24,small);edging(small,.009,gasket);
   // Side repeaters and original HYBRID scripts.
   const badge=(u,v)=>side(s,-1.057+.147*u,.793+.03*v+.009*u,.003);
   tint(s===1?1571:1540,24,5,badge,(u,v)=>s===1?[358+88*u,207-14*v-5*u]:[208-41*u,222-8*v-6*u],1.22);
   oval(side(s,-.978,.716,.006),[.034,.013,.007],chrome);
   oval(side(s,-.978,.716,.011),[.028,.01,.006],light);
   if(s===1)path(t=>side(s,1.349+.093*cos(t*PI*2),.876+.093*sin(t*PI*2),.001),.0027,gasket,car,56);
   for(const [i,part] of doors[s].entries()){
     const parent=part.carrier;
     const panelPoint=(u,v,d=0)=>doorPoint(s,i,u,v,d);
     const window=(u,v,d=0)=>panelPoint(u,lerp(belt,1,v),-d);
     blank(paint,46,10,(u,v)=>window(u,.916+.084*v),parent);
     blank(dark,16,16,(u,v)=>window(u*.057,.924*v),parent);
     blank(dark,16,16,(u,v)=>window(.945+.055*u,.924*v),parent);
     const panePoint=(u,v)=>{
       const t=.009+.904*v-.027*gauss((u-.976)/.077)*v-.024*gauss(u/.1)*v;
       return window(.052+.901*u,t,.001);
     };
     const id=i?(s===1?1569:1566):(s===1?1543:1539);
     const uv=(u,v)=>{
       if(i){
         if(s===1)return [lerp(4,115,u),lerp(200,84+9*u,v)];
         return [lerp(343,130,u),lerp(281-46*u,108+18*u,v)];
       }
       if(s===1)return [lerp(219,446,u),lerp(220-9*u,94-17*u,v)];
       return [lerp(288,60,u),lerp(175-6*u,94-46*u,v)];
     };
     pane(patch(id,32,18,panePoint,uv,1,.81,false,2,.46),part);
     edging(panePoint,.009,gasket,parent);
     path(t=>window(t,.921,.003),.006,dark,parent);
     path(t=>window(t,0,.004),.0085,dark,parent);
     path(t=>window(t,.01,.009),.0035,gasket,parent);
     path(t=>panelPoint(t,0,-.001),.0028,gasket,parent);
     for(const u of [0,1])path(t=>panelPoint(u,t,-.001),.00265,gasket,parent,72);
     handle(s,i?.986:.045,parent);
     if(!i&&s===-1)parent.add(oval(side(s,.128,.728,.003),[.009,.009,.003],chrome));
   }
   // Painted wing mirror with a dark stem, lower cap and indicator strip.
   const mirror=doors[s][0].carrier,anchor=-.665;
   path(t=>[anchor-.029*t,.889+.061*t,s*(.787+.146*t)],.033,dark,mirror);
   mirror.add(oval([anchor,.971,.937*s],[.093,.071,.129],dark));
   mirror.add(oval([anchor-.009,.984,.939*s],[.093,.063,.132],paint));
   mirror.add(oval([anchor+.071,.978,.943*s],[.019,.055,.109],gasket));
   mirror.add(oval([anchor+.081,.979,.943*s],[.012,.049,.102],chrome));
   path(t=>[anchor-.008-.096*cos(1.68*t),.966+.004*t,s*(.939+.132*sin(1.68*t))],.0048,light,mirror,18);
 }

 // Feather the actual inspection details over the continuous silver finish.
 // Each patch follows the metal, including the local wheel-arch curvature.
 const marks=patch(1564,52,30,(u,v)=>{
   const x=lerp(1.104,1.621,u);
   return side(-1,x,lerp(max(.565,bottom(x)+.009),.868,v),.002);
 },(u,v,[x,y])=>{
   const f=x-1.324;
   const px=253-f*512+(y-.65)*42,py=241-(y-.65)*681+f*64+f*f*229;
   const feather=min(7*u,8*(1-u),6*v,6*(1-v),(py-33)/28,(px-23)/47,
     (271+.65*py-px)/22,(213+.56*px-py)/38,(239-py)/24);
   return [px,py,1,clamp(feather)];
 },1,.98,true,7);
 splitSide(marks,-1);
 patch(1537,32,22,(u,v)=>tail(-1,lerp(.63,.99,u),lerp(.203,.581,v),.002),
    (u,v)=>[lerp(319,368,u)+12*v,lerp(410,301,v),1.27,clamp(min(u,1-u,v,1-v)*6)],1,1,true,7);
 // A revolved tyre with rounded shoulders, sidewall bands and tread channels.
 // Raised alloy spokes sit in front of a recessed barrel, disc and hub.
 const template=new T.Group();
 const wheelMesh=(g,m,p=[0,0,0])=>{
   const o=new T.Mesh(g,m);o.position.set(...p);template.add(o);return o;
 };
 const cylinder=(r,len,z,mat)=>{const m=wheelMesh(new T.CylinderGeometry(r,r,len,72),mat,[0,0,z]);m.rotation.x=PI/2};
 const ring=(r,t,z,mat)=>wheelMesh(new T.TorusGeometry(r,t,7,64),mat,[0,0,z]);
 ring(.241,.0011,.094,trim);
 ring(.282,.00165,.086,dark);
 const profile=[[.192,-.083],[.253,-.092],[.282,-.081],[.3,-.067],[.304,-.053],
   [.304,-.044],[.3,-.042],[.3,-.036],[.304,-.035],[.304,-.008],[.298,-.007],[.298,0],
   [.304,.003],[.304,.031],[.298,.032],[.298,.039],[.304,.041],[.304,.057],[.302,.067],
   [.298,.076],[.292,.082],[.275,.089],[.229,.095],[.216,.094],[.203,.092],[.192,.085]];
 const tyre=wheelMesh(new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),76),rubber);
 tyre.rotation.x=PI/2;
 ring(.276,.0016,.09,gasket);ring(.216,.0025,.094,dark);
 cylinder(.199,.139,-.003,dark);
 cylinder(.152,.016,.054,gasket);ring(.146,.004,.064,trim);
 cylinder(.067,.024,.076,alloy);
 ring(.193,.009,.084,alloy);ring(.2,.0027,.089,chrome);
 for(const k of [-1,1]){
   const contour=[[.036,-.02],[.067,-.01],[.093,.017],[.169,.026],[.183,.041],[.168,.072],[.153,.05],[.079,.039],[.048,.029]];
   const shape=new T.Shape(contour.map(([x,y])=>new T.Vector2(x,y*k)));
   const spoke=new T.ExtrudeGeometry(shape,{depth:.014,bevelThickness:.0045,bevelSize:.004,bevelSegments:2,steps:1});
   const pos=spoke.attributes.position;
   for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+.074+.009*sin(PI*(pos.getX(i)-.041)/.144));
   spoke.computeVertexNormals();
   for(let i=0;i<5;i++)wheelMesh(spoke,alloy).rotation.z=2*PI*i/5;
 }
 for(let i=0;i<4;i++){
   const x=.045*cos(i*PI/2+.28),y=.045*sin(i*PI/2+.28);
   wheelMesh(new T.SphereGeometry(.013,12,8),dark,[x,y,.089]);
   const bolt=wheelMesh(new T.CylinderGeometry(.009,.009,.013,6),chrome,[x,y,.099]);bolt.rotation.x=PI/2;
 }
 ring(.026,.0035,.097,chrome);
 consolidate(template);
 for(const s of [-1,1])for(const x of wx){
   const wheel=template.clone();wheel.position.set(x,.304,s*.734);wheel.rotation.y=s===1?0:PI;car.add(wheel);
   const barrel=add(new T.CylinderGeometry(.292,.292,.038,80),black,[x,.304,.55*s]);barrel.rotation.x=s*PI/2;
   // The centre caps use the corresponding wheel photograph.
   const [id,cx,cy,rx,ry]=s===1?(x<0?[1571,215,413,10,7]:[1569,155,490,7,8]):
     (x<0?[1563,244,353,13,9]:[1564,245,387,13,9]);
   tint(id,38,5,(u,v)=>[x+.025*v*cos(2*PI*u),.304+.025*v*sin(2*PI*u),s*.835],
     (u,v)=>[cx+s*rx*v*cos(2*PI*u),cy-ry*v*sin(2*PI*u)],1.33);
 }

 // A recessed photo surface and a continuous reveal behind each opening.
 // Opening coordinates run hinge to latch (u), sill to roof (v).

 function border(fn,material,width,parent){
   const points=[...range(22,u=>fn(u,0)),...range(22,v=>fn(1,v)).slice(1),
     ...range(22,u=>fn(1-u,1)).slice(1),...range(22,v=>fn(0,1-v)).slice(1)];
   parent.add(line(points,width,material));
 }
 function wall(a,b,m,parent){
   for(const edge of [t=>[t,0],t=>[1,t],t=>[1-t,1],t=>[0,1-t]]){
     parent.add(patch(m,44,1,(t,f)=>mix(a(...edge(t)),b(...edge(t)),f)));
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
   const scenePhoto=patch(id,32,28,inside,pixels,1.1,.18);
   scenePhoto.userData.cabin=part.key;
   part.photo=id;
 }
 for(const s of [-1,1])for(const [i,part] of doors[s].entries()){
   const frontDoor=i===0,carrier=part.carrier;
   const panelPoint=(u,v,d=0)=>doorPoint(s,i,u,v,d);
   const outer=(u,v)=>panelPoint(u,v,.001);
   const inner=(u,v)=>panelPoint(u,v,.034+.026*clamp((.67-v)*20));
   wall(outer,inner,paint,carrier);
   border(inner,trim,.009,carrier);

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
 const hatchInner=(u,v)=>hatch(u,v,.046);
 wall(hatch,hatchInner,paint,boot.carrier);
 border(hatchInner,trim,.013,boot.carrier);
 boot.carrier.add(patch(trim,28,32,(u,v)=>hatchInner(u,v*.607)));
 border((u,v)=>hatchInner(u,.607+.393*v),trim,.018,boot.carrier);
 boot.carrier.add(line(range(22,t=>hatch(.41+.18*t,.083,.061)),.017,black));
 recess(boot,hatch,1545,(u,v)=>[lerp(595,6,u),lerp(434,2,v)],.204);
 consolidate(car);
 for(const part of Object.values(parts))consolidate(part.carrier);
 // The support cylinders change length and position on every frame.
 const struts=[-1,1].map(s=>({
   fixed:V([1.738,1.013,s*.536]),joint:V([1.834,.856,s*.53]),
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

 // Two layers of ambient occlusion plus short contact shadows at the
 // four tyre footprints. Alpha fades to zero well before the plane edges.
 const shade=new T.ShaderMaterial({
   transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
   vertexShader:`
     varying vec2 point;
     void main(){
       point=position.xy;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 point;
     void main(){
       vec2 p=abs(point-vec2(-.052,0.));
       vec2 q=max(p-vec2(1.32,.39),0.);
       float core=dot(q*q,vec2(2.82,4.8));
       float a=.76*exp(-core*core)+.19*exp(-core*.74);
       vec2 foot=vec2(min(abs(point.x+1.206),abs(point.x-1.324)),abs(p.y-.742));
       float contact=dot(foot*foot,vec2(45.,77.));
       float b=.88*exp(-contact*.47)+.11*exp(-contact*.075);
       gl_FragColor=vec4(.052,.071,.106,1.-(1.-a)*(1.-b));
     }`
 });
 const floor=add(new T.PlaneGeometry(7.2,4.5),shade,[0,-.001,0]);
 floor.rotation.x=-PI/2;
 floor.raycast=()=>{};
 return car;
}
