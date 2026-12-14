function tour(){
 const T=THREE, host=$('stage'), scene=new T.Scene(), cam=new T.PerspectiveCamera(23,1,.05,50);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(2,Math.max(1.55,devicePixelRatio)));
 host.append(renderer.domElement);
 let dirty=true;
 const car=makeJazz(T,()=>{dirty=true});
 const {parts,articulate}=car.userData,panels=Object.values(parts);
 scene.add(car,new T.HemisphereLight(0xffffff,0x9aa0ae,1.16));
 for(const [x,y,z,power] of [[-4,6,4,1.32],[3,4,-4,1.64],[-4,2,-3,.9]]){
   const light=new T.DirectionalLight(0xfffefe,power);light.position.set(x,y,z);scene.add(light);
 }
 const {PI,cos,sin,max,min}=Math;
 const initialAngle=-.706,initialTilt=.115;
 let angle=initialAngle,tilt=initialTilt,zoom=1,show=false,auto=false,transition=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const focus={frontR:PI-.56,rearR:PI-.61,frontL:.56,rearL:.61,boot:PI/2+.14};
 const opened=new Set();
 function aim(to,pitch){
   const delta=to-angle;
   transition={angle,tilt,zoom,delta:Math.atan2(sin(delta),cos(delta)),pitch,time:0};
 }
 function updateControls(){
   for(const b of $('entries').querySelectorAll('[data-part]')){
     const on=opened.has(b.dataset.part);
     b.setAttribute('aria-pressed',on);
     b.title=(on?'Close ':'Open ')+b.textContent.toLowerCase()+(b.dataset.part==='boot'?'':' door');
   }
   $('allParts').textContent=opened.size?'Close all':'Open all';
   dirty=true;
 }
 function toggle(key){
   spin(false);transition=null;
   const p=parts[key];
   if(opened.delete(key))p.target=0;
   else{opened.add(key);p.target=1;aim(focus[key],key==='boot'?.085:.128)}
   updateControls();
 }
 function setAll(on){
   spin(false);transition=null;opened.clear();
   for(const p of panels){p.target=+on;if(on)opened.add(p.key)}
   if(on)aim(2.32,.21);
   updateControls();
 }
 $('entries').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.id==='allParts')setAll(!opened.size);else toggle(b.dataset.part);
 };
 updateControls();
 let w,h,dist,offset;
 // Angle zero faces the left doors. This preview stays available with pins off.
 const viewpoints=[
   [0,1543,'Left doors'],[25,1569,'Left rear'],[50,1534,'Left rear'],[78,1536,'Tailgate'],
   [102,1568,'Rear panel'],[124,1537,'Right bumper'],[138,1538,'Right rear'],
   [157,1564,'Arch scuffs'],[177,1566,'Rear door'],[193,1539,'Driver’s door'],
   [213,1563,'Front wheel'],[230,1540,'Right front'],[256,1541,'Front end'],
   [279,1573,'Bonnet'],[301,1572,'Left front'],[321,1542,'Left wing'],[340,1571,'Front wheel']
 ];
 let currentId,currentKey;
 function followCamera(){
   const deg=(angle*180/PI%360+360)%360;
   const distance=a=>180-Math.abs(180-Math.abs(a-deg));
   let [,id,label]=tilt>.78?(Math.sin(angle)<0?[0,1558,'Front roof']:[0,1559,'Rear roof']):
      viewpoints.reduce((a,b)=>distance(a[0])<=distance(b[0])?a:b);
   currentKey=tilt<.8&&[...opened].reverse().find(key=>distance(key==='boot'?90:key.endsWith('R')?180:0)<(key==='boot'?44:56));
   if(currentKey){
     id=parts[currentKey].photo;
     label=inside[currentKey][0][1];
   }
   if(id===currentId)return;
   currentId=id;
   showCabin(currentKey);
   $('source').querySelector('small').textContent=currentKey?'View inside':'Actual photo';
   $('sourceImg').src=photoURL(id,'thumbs');
   $('sourceImg').style.objectPosition=id===1564?'50% 27%':id===1534?'50% 22%':'center';
   $('sourceTitle').textContent=label;
   $('source').setAttribute('aria-label','Open photo · '+byId(id).title);
   $('source').classList.toggle('damage',id===1564||id===1537);
 }
 $('source').onclick=()=>{spin(false);if(currentKey)inspect(currentKey,currentId);else selectArea(byId(currentId).area,currentId)};
 const pins=[
   [1541,-1.90,.852,.18,'Front end','front'],
   [1546,-.815,1.23,-.11,'Dashboard','front'],
   [1558,.585,1.55,0,'Roof & glass','top'],
   [1571,-1.23,.34,.88,'Left front wheel','left'],
   [1543,-.12,.65,.87,'Left side','left'],
   [1550,.78,1.21,.78,'Rear cabin','left'],
   [1569,1.29,.39,.87,'Left rear wheel','left'],
   [1536,2,.78,0,'Rear & boot','rear'],
   [1545,1.86,1.17,.05,'Boot','rear'],
   [1564,1.53,.75,-.87,'Right rear arch · Scuffs','right'],
   [1563,-1.23,.34,-.87,'Right front wheel','right'],
   [1539,-.15,.67,-.87,'Right side','right'],
   [1584,-.24,1.16,-.8,'Front cabin','right'],
   [1578,.85,1.2,-.78,'Rear cabin','right'],
   [1584,-.32,1.16,.79,'Front cabin','left']
 ].map(([id,x,y,z,label,side])=>{
   const el=document.createElement('button');el.className='pin'+(id===1564?' warn':'');
   el.setAttribute('aria-label',label);el.innerHTML=icon('plus',16);
   el.onclick=()=>{spin(false);selectArea(byId(id).area,id)};
   host.append(el);
   return {el,id,pos:new T.Vector3(x,y,z),side};
 });
 function resize(){
   w=host.clientWidth;h=host.clientHeight;if(!w||!h)return;
   renderer.setSize(w,h,false);cam.aspect=w/h;
   const narrow=w<=760;
   dist=max(2.175/(cam.aspect*(narrow?.91:.77)),1.045/(narrow?.61:.68))/Math.tan(PI*cam.fov/360);
   offset=narrow?-9:-21;
   dirty=true;draw();
 }
 function draw(){
   if(!w||!h||$('viewer').hidden)return;
   // Increase the working distance for steep views so the nose and tail
   // clear the controls when looking down the car's entire length.
   const vertical=.82*cos(tilt)+(1.02*Math.abs(cos(angle))+1.99*Math.abs(sin(angle)))*sin(tilt);
   const lift=parts.boot.amount,swing=max(...panels.filter(p=>p!==parts.boot).map(p=>p.amount));
   const extra=max(.18*lift,.14*swing*Math.abs(sin(angle)));
   // Move in when the rear faces a narrow screen. Leave space for the
   // extended doors on both sides when they are also open.
   const rearView=lift*(1-swing)*clamp((sin(angle)-.82)/.16,0,1);
   const fit=dist*(1-.36*rearView);
   const room=w<=760?clamp((h-226)/h,.44,.61):.68;
   const minHeight=(1.045-.06*rearView)/room;
   const distance=max(fit,max(minHeight,vertical/.722)/Math.tan(PI*cam.fov/360))*(1+extra);
   const center=new T.Vector3(.38*lift,.756+.15*lift,0);
   cam.position.set(sin(angle)*cos(tilt),sin(tilt),cos(angle)*cos(tilt)).multiplyScalar(distance/zoom).add(center);
   const framing=w<=760?offset-19:offset;
   cam.lookAt(center);cam.setViewOffset(w,h,0,-framing,w,h);
   renderer.render(scene,cam);
   followCamera();
   const visible={front:-sin(angle),rear:sin(angle),left:cos(angle),right:-cos(angle),top:tilt+.16};
   const placed=[];
   for(const {el,pos,side} of pins){
     const v=pos.clone().project(cam),x=(v.x+1)*w/2,y=(1-v.y)*h/2;
     el.hidden=!show||visible[side]<.34||x<16||x>w-16||y<18||y>h-22||
       placed.some(([a,b])=>Math.hypot(a-x,b-y)<(w<700?38:54));
     if(!el.hidden){el.style.left=x+'px';el.style.top=y+'px';placed.push([x,y])}
   }
   dirty=false;
 }
 let prev=0;
 function frame(t){
   const dt=reduced.matches?1000:min(90,t-prev);
   let changed=false;
   for(const p of panels)if(p.target!==p.amount){
     const step=dt/(p===parts.boot?840:650);
     p.amount=clamp(p.amount+(p.target?step:-step),0,1);
     changed=true;
   }
   if(changed){articulate();dirty=true}
   if(transition){
     const a=transition,u=min(1,(a.time+=dt)/720),f=u*u*(3-2*u);
     angle=a.angle+a.delta*f;tilt=a.tilt+(a.pitch-a.tilt)*f;zoom=a.zoom+(1-a.zoom)*f;
     if(u===1)transition=null;
     dirty=true;
   }
   if(auto&&!document.querySelector('dialog[open]')&&!$('viewer').hidden){angle+=min(45,t-prev)*.00035;dirty=true}
   prev=t;if(dirty)draw();requestAnimationFrame(frame);
 }
 function spin(on){
   if(on)transition=null;
   auto=on;$('spin').setAttribute('aria-pressed',auto);
   $('spin').innerHTML=icon(on?'pause':'orbit',21)+(on?'Pause spin':'Drag to rotate');
 }
 const clamp=(v,a,b)=>max(a,min(v,b));
 function move(dx,dy=0,k=1){
   spin(false);transition=null;angle+=dx;tilt=clamp(tilt+dy,.025,1.39);zoom=clamp(zoom*k,.76,2.15);dirty=true;
 }
 function reset(){setAll(false);angle=initialAngle;tilt=initialTilt;zoom=1;move(0)}
 $('closer').onclick=()=>move(0,0,1.15);
 $('farther').onclick=()=>move(0,0,1/1.15);
 $('home').onclick=reset;
 $('turnLeft').onclick=()=>move(-PI/12);
 $('turnRight').onclick=()=>move(PI/12);
 $('spin').onclick=()=>spin(!auto);
 $('points').onclick=()=>{$('points').setAttribute('aria-pressed',show=!show);dirty=true};
 host.onkeydown=e=>{
   const action={ArrowLeft:()=>move(-.17),ArrowRight:()=>move(.17),ArrowUp:()=>move(0,.1),ArrowDown:()=>move(0,-.1),'+':()=>move(0,0,1.15),'=':()=>move(0,0,1.15),'-':()=>move(0,0,1/1.15),Home:reset}[e.key];
   if(action){e.preventDefault();action()}
 };
 host.onwheel=e=>{if(e.ctrlKey||e.target===renderer.domElement){e.preventDefault();move(0,0,Math.exp(-e.deltaY*.001))}};
 const ray=new T.Raycaster();
 function pick(e){
   const r=host.getBoundingClientRect();
   ray.setFromCamera({x:2*(e.clientX-r.left)/w-1,y:1-2*(e.clientY-r.top)/h},cam);
   const hit=ray.intersectObject(car,true).find(h=>h.object.visible);
   for(let o=hit?.object;o;o=o.parent){
     if(o.userData.cabin)return {inside:o.userData.cabin};
     if(o.userData.part)return {key:o.userData.part};
   }
 }
 gestures(host,(dx,dy,k)=>move(-dx*5/w,dy*2.2/h,k),(_x,_y,ms,e,path)=>{
   if(path>7||ms>600)return;
   const hit=pick(e);
   if(hit?.key)toggle(hit.key);
   if(hit?.inside)inspect(hit.inside,parts[hit.inside].photo);
 });
 host.ondblclick=e=>{if(e.target===renderer.domElement&&!pick(e))reset()};
 new ResizeObserver(resize).observe(host);
 resize();requestAnimationFrame(frame);
 return ()=>spin(false);
}
