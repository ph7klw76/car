function tour(){
 const T=THREE, host=$('stage'), scene=new T.Scene(), cam=new T.PerspectiveCamera(18,1,.05,50);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));
 host.append(renderer.domElement);
 scene.add(makeJazz(T,()=>{dirty=true}),new T.HemisphereLight(0xffffff,0x9aa0ae,1.16));
 for(const [x,y,z,power] of [[-4,6,4,1.32],[3,4,-4,1.64],[-4,2,-3,.9]]){
   const light=new T.DirectionalLight(0xfffefe,power);light.position.set(x,y,z);scene.add(light);
 }
 const {PI,cos,sin,max,min}=Math;
 let angle=2.37,tilt=.188,zoom=1,show=false,auto=false, dirty=true;
 let w,h,dist,offset;
 // Angle zero faces the left doors. This preview stays available with pins off.
 const viewpoints=[
   [0,1543,'Left doors'],[25,1569,'Left rear'],[50,1534,'Left rear'],[78,1536,'Tailgate'],
   [102,1568,'Rear panel'],[124,1537,'Right bumper'],[138,1538,'Right rear'],
   [157,1564,'Arch scuffs'],[177,1566,'Rear door'],[193,1539,'Driver’s door'],
   [213,1563,'Front wheel'],[230,1540,'Right front'],[256,1541,'Front end'],
   [279,1573,'Bonnet'],[301,1572,'Left front'],[321,1542,'Left wing'],[340,1571,'Front wheel']
 ];
 let currentId;
 function followCamera(){
   const deg=(angle*180/PI%360+360)%360;
   const distance=a=>180-Math.abs(180-Math.abs(a-deg));
   const [,id,label]=tilt>.78?(Math.sin(angle)<0?[0,1558,'Front roof']:[0,1559,'Rear roof']):
      viewpoints.reduce((a,b)=>distance(a[0])<=distance(b[0])?a:b);
   if(id===currentId)return;
   currentId=id;
   $('sourceImg').src=photoURL(id,'thumbs');
   $('sourceImg').style.objectPosition=id===1564?'50% 27%':id===1534?'50% 22%':'center';
   $('sourceTitle').textContent=label;
   $('source').setAttribute('aria-label','Open photo · '+byId(id).title);
   $('source').classList.toggle('damage',id===1564||id===1537);
 }
 $('source').onclick=()=>{spin(false);selectArea(byId(currentId).area,currentId)};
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
   dist=max(2.175/(cam.aspect*(narrow?.91:.77)),1.045/(narrow?.61:.635))/Math.tan(PI*cam.fov/360);
   offset=narrow?-9:-21;
   dirty=true;draw();
 }
 function draw(){
   if(!w||!h||$('viewer').hidden)return;
   // Increase the working distance for steep views so the nose and tail
   // clear the controls when looking down the car's entire length.
   const vertical=.82*cos(tilt)+(1.02*Math.abs(cos(angle))+1.99*Math.abs(sin(angle)))*sin(tilt);
   const distance=max(dist,vertical/(.722*Math.tan(PI*cam.fov/360)));
   cam.position.set(sin(angle)*cos(tilt),sin(tilt),cos(angle)*cos(tilt)).multiplyScalar(distance/zoom).add(new T.Vector3(0,.756,0));
   cam.lookAt(0,.756,0);cam.setViewOffset(w,h,0,-offset,w,h);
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
   if(auto&&!document.querySelector('dialog[open]')&&!$('viewer').hidden){angle+=min(45,t-prev)*.00035;dirty=true}
   prev=t;if(dirty)draw();requestAnimationFrame(frame);
 }
 function spin(on){
   auto=on;$('spin').setAttribute('aria-pressed',auto);
   $('spin').innerHTML=icon(on?'pause':'orbit',21)+(on?'Pause spin':'Drag to rotate');
 }
 const clamp=(v,a,b)=>max(a,min(v,b));
 function move(dx,dy=0,k=1){
   spin(false);angle+=dx;tilt=clamp(tilt+dy,.025,1.39);zoom=clamp(zoom*k,.76,2.15);dirty=true;
 }
 function reset(){angle=2.37;tilt=.188;zoom=1;move(0)}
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
 gestures(host,(dx,dy,k)=>move(-dx*5/w,dy*2.2/h,k));
 host.ondblclick=e=>{if(e.target===renderer.domElement)reset()};
 new ResizeObserver(resize).observe(host);
 resize();requestAnimationFrame(frame);
 return ()=>spin(false);
}
