const $=id=>document.getElementById(id);
const symbols={
 cube:'M12 2 2.9 7v10l9.1 5 9.1-5V7z M3 7l9 5 9-5M12 12v10',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7h.01',
 expand:'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5',
 gauge:'M3 18a10 10 0 1 1 18 0H3ZM12 14l5-5M12 14h.1',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',
 reset:'M4 10a8.5 8.5 0 1 1 1.2 7M4 4v6h6',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5 5 19',
 orbit:'M9 7c-4 .6-7 2.6-7 5 0 3 4 5 10 5s10-2 10-5c0-2-2-4-5-4.7M6 4l3.5 3-3 3.5M12 13V3',
 note:'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',arrow:'M3 12h17M14 6l6 6-6 6',
 camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',pause:'M8 5v14M16 5v14'
};
function icon(name,size=19){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[name]+'"/></svg>';
}
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)));
function gestures(el,change,end=()=>{}){
 const active=new Map();
 let travel=0,vertical=0,multi=false,then,path;
 const span=()=>{const [a,b]=active.values();return Math.hypot(b.x-a.x,b.y-a.y)||1};
 el.onpointerdown=e=>{
   if(e.target.closest('button')||e.button!==0)return;
   if(!active.size){path=travel=vertical=0;multi=false;then=Date.now()}else multi=true;
   active.set(e.pointerId,e);el.setPointerCapture(e.pointerId);
 };
 el.onpointermove=e=>{
   const old=active.get(e.pointerId);if(!old)return;
   let pinch=active.size===2,prior=pinch?span():1;
   active.set(e.pointerId,e);
   if(pinch)change(0,0,span()/prior);
   else{const dx=e.x-old.x,dy=e.y-old.y;travel+=dx;vertical+=dy;path+=Math.hypot(dx,dy);change(dx,dy,1)}
 };
 el.onpointerup=e=>{
   if(active.delete(e.pointerId)&&!multi)end(travel,vertical,Date.now()-then,e,path);
 };
 el.onpointercancel=el.onlostpointercapture=e=>active.delete(e.pointerId);
}
const photoURL=(id,dir='photos')=>dir+'/'+id+'.jpg';
const thumb=(id)=>'<img draggable="false" src="'+photoURL(id,'thumbs')+'" alt="">';
$('cards').innerHTML=areas.map((a,i)=>'<button class="card" data-area="'+i+'">'+thumb(a.cover)+'<span>'+a.name+'</span><b>'+icon('camera',13)+a.photos.length+'</b></button>').join('');
const areaCards=$('cards').innerHTML;
const inside={
 frontR:[[1575,'Front seats'],[1577,'Driver’s door'],[1576,'Footwell'],[1586,'Steering'],[1546,'Instruments'],[1548,'Controls'],[1549,'Cushions'],[1555,'Seat fabric']],
 frontL:[[1584,'Front cabin'],[1585,'Door trim'],[1556,'Footwell'],[1557,'Dashboard'],[1575,'Console'],[1555,'Seat fabric'],[1549,'Cushions'],[1586,'Gear selector']],
 rearR:[[1578,'Rear cabin'],[1580,'Door trim'],[1579,'Rear floor'],[1581,'Cushion'],[1553,'Seat fabric'],[1554,'Headrests'],[1551,'Seat backs'],[1587,'Headlining']],
 rearL:[[1550,'Rear bench'],[1583,'Door trim'],[1552,'Legroom'],[1581,'Cushion'],[1553,'Seat fabric'],[1551,'Seat backs'],[1582,'Seat tops'],[1587,'Headlining']],
 boot:[[1545,'Open boot'],[1536,'Tailgate'],[1568,'Rear panel'],[1537,'Right bumper'],[1544,'Left bumper'],[1534,'Left rear'],[1554,'Rear glass'],[1587,'Headlining']]
};
function inspect(key,id){openPhoto(inside[key].map(([n])=>byId(n)),id)}
let cabinKey;
function showCabin(key){
 if(cabinKey===key)return;
 cabinKey=key;
 $('cards').innerHTML=key?inside[key].map(([id,name])=>'<button class="card" data-id="'+id+'">'+thumb(id)+'<span>'+name+'</span><b>'+icon('camera',14)+'</b></button>').join(''):areaCards;
 $('cards').scrollLeft=0;
}
$('cards').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(cabinKey)inspect(cabinKey,+b.dataset.id);
 else selectArea(+b.dataset.area);
};
let stopSpin=()=>{};
function gallery(on){
 stopSpin();
 $('viewer').hidden=$('tray').hidden=on;$('gallery').hidden=!on;
 for(const [id,flag] of [['modelTab',!on],['galleryTab',on]]){
   $(id).classList.toggle('active',flag);$(id).setAttribute('aria-pressed',flag);
 }
 if(on)filter(-1);
 window.scrollTo(0,0);
}
$('modelTab').onclick=$('back').onclick=()=>gallery(false);
$('galleryTab').onclick=$('seeAll').onclick=()=>gallery(true);
$('filters').innerHTML=['All photos',...areas.map(a=>a.name)].map((name,i)=>'<button data-index="'+(i-1)+'">'+name+'</button>').join('');
$('filters').onclick=e=>{if(e.target.closest('button'))filter(+e.target.dataset.index)};
let filtered=photos;
function filter(i){
 filtered=i===-1?photos:areas[i].photos;
 for(const b of $('filters').children){b.classList.toggle('chosen',+b.dataset.index===i);b.setAttribute('aria-pressed',+b.dataset.index===i)}
 $('grid').innerHTML=filtered.map(p=>'<button data-id="'+p.id+'">'+thumb(p.id)+p.title+'</button>').join('');
}
$('grid').onclick=e=>{const b=e.target.closest('button');if(b)openPhoto(filtered,+b.dataset.id)};
$('odo').onclick=()=>selectArea(5,1547);
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{panel('Full screen','<p>Full screen is unavailable in this browser. Try opening the tour in its own window.</p>')}};
document.onfullscreenchange=()=>{$('full').title=document.fullscreenElement?'Exit full screen':'Full screen';$('full').setAttribute('aria-label',$('full').title)};
if(!document.fullscreenEnabled)$('full').hidden=true;
function panel(title,html){stopSpin();$('panelTitle').textContent=title;$('content').innerHTML=html;$('panel').showModal()}
$('dismiss').onclick=()=>$('panel').close();
$('panel').onclick=e=>{if(e.target===$('panel')){
 const r=$('panel').getBoundingClientRect();if(e.x<r.left||e.x>r.right||e.y<r.top||e.y>r.bottom)$('panel').close();
}};
$('help').onclick=()=>panel('Explore this Honda Jazz','<p>Tap a door or the boot to open it. Tap the exposed interior to see the photo, or choose a close-up below. Tap the door again to close it. The Driver button opens the right front door.</p><p>Drag or use the arrow keys to rotate. Scroll or pinch to zoom. Turn on Hotspots for more photos. Home resets the view and closes everything.</p><p>In a photo, double-click to zoom, drag to pan and use the left and right arrows to browse. Press Escape to go back.</p><p>The model combines simulated silver paint and lighting with details from 25 photos. The seats and luggage area use recessed photographs. There is one view inside the boot. Open the full photos to check bodywork, fabric and wear. The registration is masked. Mileage is the photographed reading.</p><p>The photos do not show the engine bay or underbody and cannot establish mechanical or battery health.</p>');
$('notes').onclick=()=>{
 panel('Condition notes','<p>Select an observation to inspect the photograph.</p>'+[1564,1537,1555,1553].map(id=>{const p=byId(id);return '<button data-id="'+id+'">'+thumb(id)+'<div>'+p.title+'<span>'+p.note+'</span></div></button>'}).join('')+'<p>These are visual observations only. Review the full set for other signs of wear.</p>');
};
$('content').onclick=e=>{
 const b=e.target.closest('button');if(b){const p=byId(b.dataset.id);selectArea(p.area,p.id)}
};
const box=$('lightbox'),photo=$('photo'),picture=$('picture');
let index=0,list=[],scale=1,tx=0,ty=0;
function selectArea(i,id){openPhoto(areas[i].photos,id)}
function openPhoto(items,id){
 stopSpin();list=items;index=id?list.findIndex(p=>p.id===id):0;
 $('strip').innerHTML=list.map((p,i)=>'<button data-index="'+i+'" aria-label="'+p.title+'" title="'+p.title+'">'+thumb(p.id)+'</button>').join('');
 box.showModal();display(0);
}
function display(step){
 index=(index+step+list.length)%list.length;
 const p=list[index];
 $('area').textContent=areas[p.area].name+'   /   '+(index+1)+' of '+list.length;
 $('title').textContent=p.title;
 $('caption').textContent=p.note||'';
 $('caption').hidden=!p.note;
 picture.style.visibility='hidden';
 photo.style.background='center / contain no-repeat url("'+photoURL(p.id,'thumbs')+'")';
 picture.alt=p.title;
 picture.src=photoURL(p.id);
 [...$('strip').children].forEach((b,i)=>b.classList.toggle('chosen',i===index));
 $('strip').children[index].scrollIntoView({block:'nearest',inline:'center'});
 zoomTo(1);
}
function zoomTo(z,x=0,y=0){
 z=Math.min(6,Math.max(1,z));const r=z/scale;
 tx=tx*r+x*(1-r);ty=ty*r+y*(1-r);scale=z;
 const w=photo.clientWidth,h=photo.clientHeight;
 const fit=Math.min(w/(picture.naturalWidth||w),h/(picture.naturalHeight||h));
 const bound=(v,half)=>Math.sign(v)*Math.min(Math.abs(v),Math.max(0,half));
 tx=bound(tx,((picture.naturalWidth||w)*fit*z-w)/2);
 ty=bound(ty,((picture.naturalHeight||h)*fit*z-h)/2);
 picture.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')';
 $('size').textContent=Math.round(scale*100)+'%';
 photo.style.cursor=scale===1?'zoom-in':'grab';
 $('smaller').disabled=scale<=1;$('larger').disabled=scale>=6;
}
picture.onload=()=>{
 picture.style.visibility='visible';photo.style.background='none';zoomTo(scale);
};
picture.onerror=()=>{$('caption').hidden=false;$('caption').textContent='Could not load the full photo. Showing its preview.'};
$('size').onclick=()=>zoomTo(1);
$('smaller').onclick=()=>zoomTo(scale/1.5);
$('larger').onclick=()=>zoomTo(scale*1.5);
$('prev').onclick=()=>display(-1);
$('next').onclick=()=>display(1);
$('exit').onclick=()=>box.close();
$('strip').onclick=e=>{const b=e.target.closest('button');if(b){index=+b.dataset.index;display(0)}};
box.onkeydown=e=>{
 const key=e.key;
 if(['ArrowLeft','ArrowRight','-','+','=','0'].includes(key)){
   e.preventDefault();if(key.startsWith('Arrow'))display(key==='ArrowLeft'?-1:1);
   else zoomTo(key==='0'?1:scale*(key==='-'?1/1.4:1.4));
 }
};
function focusZoom(e,z){
 const r=photo.getBoundingClientRect();zoomTo(z,e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2);
}
photo.onwheel=e=>{e.preventDefault();focusZoom(e,scale*Math.exp(-.0015*e.deltaY))};
photo.ondblclick=e=>focusZoom(e,scale>1?1:2.5);
gestures(photo,(dx,dy,k)=>{tx+=dx;ty+=dy;zoomTo(scale*k)},(dx,dy)=>{if(scale===1&&Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3)display(dx<0?1:-1)});
new ResizeObserver(()=>{if(box.open)zoomTo(scale)}).observe(photo);
try{stopSpin=tour()}catch(err){
 console.error(err);
 $('viewer').hidden=$('tray').hidden=$('modelTab').hidden=$('back').hidden=true;
 gallery(true);
 $('gallery').querySelector('h2').textContent='Honda Jazz Hybrid';
 $('filters').insertAdjacentHTML('beforebegin','<p>3D requires WebGL. All 53 photos are available below.</p>');
}

