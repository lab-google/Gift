import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const hosts=new Map();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function create(host){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.1,100),renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
 renderer.domElement.setAttribute('aria-hidden','true');host.appendChild(renderer.domElement);
 const amb=new T.HemisphereLight(0xc7ebff,0x253048,2.0);scene.add(amb);
 const light=(color,intensity,pos)=>{const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)};light(0xffe6cc,3.3,[5,8,7]);light(0x49bcff,3.0,[-5,3,-4]);light(0xf7b4a5,1.3,[4,1,-5]);
 const root=new T.Group();scene.add(root);
 const steel=new T.MeshStandardMaterial({color:0x8095a8,metalness:.86,roughness:.28}),dark=new T.MeshStandardMaterial({color:0x17232e,metalness:.6,roughness:.35}),black=new T.MeshStandardMaterial({color:0x101820,metalness:.15,roughness:.78}),red=new T.MeshStandardMaterial({color:0xae2529,metalness:.68,roughness:.26}),blue=new T.MeshStandardMaterial({color:0x1653a3,metalness:.68,roughness:.24}),silver=new T.MeshStandardMaterial({color:0xc4d3e0,metalness:.85,roughness:.22}),gold=new T.MeshStandardMaterial({color:0xd9a34a,metalness:.76,roughness:.35}),glass=new T.MeshStandardMaterial({color:0x284d69,metalness:.8,roughness:.17}),glow=new T.MeshStandardMaterial({color:0x7deaff,emissive:0x32caff,emissiveIntensity:3,roughness:.25}),amber=new T.MeshStandardMaterial({color:0xffcd66,emissive:0xffa72f,emissiveIntensity:1.7});
 const palette=[steel,dark,black,red,blue,silver,gold,glass,glow,amber];
 const meshes=[];
 const boxGeo=new T.BoxGeometry(1,1,1);
 function block(p,x,y,z,w,h,d,m,rx=0,ry=0,rz=0){const o=new T.Mesh(boxGeo,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);p.add(o);return o}
 function bevel(p,x,y,z,w,h,d,m,b=.09,rz=0){
  b=Math.min(b,w*.23,h*.23);const s=new T.Shape();s.moveTo(-w/2+b,-h/2);s.lineTo(w/2-b,-h/2);s.lineTo(w/2,-h/2+b);s.lineTo(w/2,h/2-b);s.lineTo(w/2-b,h/2);s.lineTo(-w/2+b,h/2);s.lineTo(-w/2,h/2-b);s.lineTo(-w/2,-h/2+b);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:Math.max(.012,d-.04),bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.022,bevelThickness:.02});g.translate(0,0,-d/2+.02);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.z=rz;p.add(o);meshes.push(g);return o;
 }
 function cyl(p,x,y,z,r,h,m,axis='y',r2=r,n=12){const g=new T.CylinderGeometry(r2,r,h,n);const o=new T.Mesh(g,m);o.position.set(x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;p.add(o);meshes.push(g);return o}
 function bolt(p,x,y,z,r=.043){cyl(p,x,y,z,r,.035,silver,'z',r,6)}
 function slats(p,x,y,z,n,w=.3){for(let i=0;i<n;i++)block(p,x,y+i*.085,z,w,.035,.045,silver)}
 function piston(p,x,y,z,len){cyl(p,x,y,z,.09,len,dark);cyl(p,x,y+len*.15,z,.051,len*.82,silver)}
 function wheel(p,x,y,z,r=.37){cyl(p,x,y,z,r,.26,black,'x',r,24);cyl(p,x+.14,y,z,r*.68,.045,steel,'x',r*.68,16);cyl(p,x+.17,y,z,r*.23,.05,gold,'x',r*.23,8);for(let i=0;i<8;i++){const a=i*Math.PI/4;block(p,x+.17,y+Math.cos(a)*r*.44,z+Math.sin(a)*r*.44,.045,r*.26,.06,dark,a)}for(let i=0;i<24;i++){const a=i*Math.PI/12;block(p,x,y+Math.cos(a)*r*.96,z+Math.sin(a)*r*.96,.27,.07,.095,black,a)}}
 const parts=[];
 function part(x,y,z,tx,ty,tz,rx=0,ry=0,rz=0){const g=new T.Group();g.position.set(x,y,z);root.add(g);parts.push({g,a:vec(x,y,z),b:vec(tx,ty,tz),q0:new T.Quaternion(),q1:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz))});return g}
 const torso=part(0,2.65,0,0,.78,.05,-Math.PI/2,0,0);
 bevel(torso,0,0,0,1.18,1.12,.64,dark,.16);bevel(torso,0,.13,.37,1.32,.7,.25,red,.12);
 for(const s of [-1,1]){
  bevel(torso,s*.33,.23,.53,.56,.35,.13,glass,.055,s*-.08);bevel(torso,s*.34,.44,.47,.6,.09,.14,silver,.03);
  bevel(torso,s*.48,-.27,.37,.38,.38,.18,red,.08,s*.17);bevel(torso,s*.47,-.27,.49,.18,.13,.04,amber,.025);
  piston(torso,s*.24,-.53,.14,.52);for(let i=0;i<3;i++)bolt(torso,s*(.48+i*.05),.03,.53,.035);
  wheel(torso,s*.69,-.26,-.34,.33);
  cyl(torso,s*.43,.42,-.46,.08,.92,silver);cyl(torso,s*.43,.91,-.46,.108,.17,dark);
 }
 bevel(torso,0,-.08,.58,.53,.31,.13,steel,.07);slats(torso,0,-.17,.66,4,.39);
 bevel(torso,0,-.47,.3,.62,.3,.35,steel,.08);bevel(torso,0,-.49,.52,.26,.13,.07,gold,.04);bevel(torso,0,.58,.07,.53,.16,.38,dark);
 const head=part(0,3.52,.015,0,.91,-.8,Math.PI/2,0,0);
 bevel(head,0,.02,0,.54,.55,.45,blue,.1);bevel(head,0,.05,.25,.4,.34,.16,dark,.07);bevel(head,0,-.07,.35,.36,.21,.13,silver,.045);
 for(const s of [-1,1]){bevel(head,s*.145,.106,.347,.16,.058,.045,glow,.012,s*.09);bevel(head,s*.265,.1,.015,.12,.43,.23,blue,.04,s*-.12);bevel(head,s*.25,.33,-.02,.11,.29,.14,silver,.025,s*-.12);bolt(head,s*.19,-.12,.43,.025)}
 bevel(head,0,.21,.22,.13,.23,.2,silver,.03);block(head,0,-.1,.43,.19,.025,.018,dark);
 for(const s of [-1,1]){
  const arm=part(s*.99,2.79,0,s*.64,.63,-.04,-Math.PI/2,0,s*.08);
  cyl(arm,0,0,0,.26,.42,steel,'x');bevel(arm,s*.04,.08,.02,.66,.65,.64,red,.13,s*.1);bevel(arm,s*.05,.13,.36,.44,.3,.12,red,.07);bevel(arm,s*.05,.36,.02,.44,.11,.5,silver,.04);
  for(let i=0;i<3;i++)block(arm,s*.06,-.06+i*.09,.44,.29,.035,.028,dark);
  piston(arm,-s*.12,-.47,-.1,.54);cyl(arm,0,-.48,0,.18,.37,steel,'x');
  bevel(arm,0,-.85,.015,.47,.65,.53,blue,.085);bevel(arm,0,-.8,.31,.31,.42,.13,steel,.07);
  for(let i=0;i<3;i++)bolt(arm,s*.12,-.62-i*.12,.39,.029);
  bevel(arm,0,-1.25,.02,.34,.21,.31,dark,.05);
  for(let i=0;i<4;i++)bevel(arm,(i-1.5)*.075,-1.38,.065,.06,.16,.15,steel,.018);
 }
 for(const s of [-1,1]){
  const leg=part(s*.39,1.65,0,s*.53,.57,.91,Math.PI/2,0,0);
  bevel(leg,0,-.13,0,.53,.52,.45,dark,.09);bevel(leg,0,-.17,.26,.37,.39,.13,steel,.07);
  piston(leg,s*.16,-.43,-.06,.45);cyl(leg,0,-.52,0,.2,.42,steel,'x');
  bevel(leg,0,-.92,.015,.62,.72,.59,blue,.1);bevel(leg,0,-.92,.35,.45,.48,.11,blue,.08);
  bevel(leg,0,-.63,.39,.34,.14,.08,silver,.04);slats(leg,0,-1.03,.42,3,.28);
  wheel(leg,s*.34,-.98,-.08,.34);
  bevel(leg,0,-1.35,.19,.67,.22,.84,dark,.08);bevel(leg,0,-1.31,.53,.53,.14,.21,silver,.035);bevel(leg,0,-1.31,.64,.3,.07,.035,amber,.02);
 }
 const floor=new T.Mesh(new T.CircleGeometry(3.1,64),new T.MeshBasicMaterial({color:0x152b41,transparent:true,opacity:.76}));floor.rotation.x=-Math.PI/2;floor.position.y=.04;scene.add(floor);
 const ring=new T.Mesh(new T.RingGeometry(1.8,1.84,64),new T.MeshBasicMaterial({color:0x48d9ff,transparent:true,opacity:.8,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.048;scene.add(ring);
 for(let i=0;i<36;i++){const a=i*Math.PI/18;const o=block(scene,Math.cos(a)*2.13,.055,Math.sin(a)*2.13,.09,.012,i%3===0?.22:.08,i%3===0?glow:dark);o.rotation.y=-a+Math.PI/2}
 const starGeo=new T.BufferGeometry(),pos=[];for(let i=0;i<85;i++){const a=i*2.399;const r=3+(i%7)*.47;pos.push(Math.cos(a)*r,(i%23)*.21,Math.sin(a)*r)}starGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));const particles=new T.Points(starGeo,new T.PointsMaterial({color:0xa9e9ff,size:.035,transparent:true,opacity:.6}));scene.add(particles);
 const car=new T.Group();root.add(car);
 bevel(car,0,.58,.18,1.34,.45,2.55,blue,.12);bevel(car,0,.95,.75,1.27,.46,1.22,red,.1);bevel(car,0,1.22,.82,1.15,.26,.95,red,.07);
 bevel(car,0,1.12,1.36,1.03,.26,.055,glass,.04);bevel(car,0,.73,1.48,1.0,.27,.07,steel,.045);slats(car,0,.65,1.53,3,.84);
 for(const s of [-1,1]){bevel(car,s*.49,.73,1.55,.22,.11,.06,amber,.02);bevel(car,s*.68,1.08,.78,.08,.28,.52,glass,.025);cyl(car,s*.58,1.31,-.06,.062,.8,silver);bevel(car,s*.71,.51,-.45,.15,.21,1.15,steel,.03);wheel(car,s*.73,.37,.85,.34);wheel(car,s*.73,.37,-.89,.34)}
 bevel(car,0,.98,-.65,1.13,.39,1.04,blue,.075);bevel(car,0,1.22,-.66,.94,.1,.86,steel,.04);bevel(car,0,.52,-1.2,1.25,.13,.16,silver,.04);car.visible=false;
 let target=0,t=0,angle=.36,drag=null,disposed=false,last=performance.now(),colorset='',partsKey='',raf;
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const start=e=>{drag={x:e.clientX,a:angle};try{host.setPointerCapture(e.pointerId)}catch{}};
 const move=e=>{if(drag)angle=drag.a+(e.clientX-drag.x)*.012};
 const end=()=>{drag=null};
 host.addEventListener('pointerdown',start);host.addEventListener('pointermove',move);host.addEventListener('pointerup',end);host.addEventListener('pointercancel',end);host.addEventListener('lostpointercapture',end);
 function frame(now){if(disposed)return;const dt=Math.min(.05,(now-last)/1000);last=now;t+=clamp(target-t,-dt*.72,dt*.72);const q=t*t*(3-2*t);
  parts.forEach(({g,a,b,q0,q1})=>{g.position.lerpVectors(a,b,q);g.quaternion.slerpQuaternions(q0,q1,q);g.visible=g.userData.enabled&&t<.86});
  car.visible=t>=.86;car.scale.setScalar(.88+.12*clamp((t-.86)/.14,0,1));root.rotation.y=angle+(drag?0:Math.sin(now*.00055)*.11);
  particles.rotation.y=now*.00008;ring.rotation.z=now*.00022;
  const centerY=1.9-1.12*q,dist=(camera.aspect<1?8.3:7.4)+.3*q;camera.position.set(0,centerY+1.1,dist);camera.lookAt(0,centerY,0);renderer.render(scene,camera);raf=requestAnimationFrame(frame)
 }
 raf=requestAnimationFrame(frame);
 return {set(paint,enabled,mode){if(colorset!==paint){colorset=paint;red.color.set(paint);const hue={};red.color.getHSL(hue);blue.color.set(hue.h>.48&&hue.h<.75?0xa32125:0x174c96);if(hue.s<.2)blue.color.set(0x344d69)}const k=enabled.join(',');if(k!==partsKey){partsKey=k;parts.forEach((p,i)=>p.g.userData.enabled=!!enabled[i])}target=mode?1:0;},dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();host.removeEventListener('pointerdown',start);host.removeEventListener('pointermove',move);host.removeEventListener('pointerup',end);host.removeEventListener('pointercancel',end);host.removeEventListener('lostpointercapture',end);scene.traverse(o=>{if(o.isMesh||o.isPoints)o.geometry?.dispose()});palette.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}}
}
function scan(){
 for(const [el,m] of hosts)if(!el.isConnected){m.dispose();hosts.delete(el)}
 for(const el of document.querySelectorAll('[data-mech]')){
  try{let m=hosts.get(el);if(!m){m=create(el);hosts.set(el,m);el.classList.add('mech-ready');el.dataset.renderer='webgl'}m.set(el.dataset.paint||'#bd3038',(el.dataset.parts||'111111').split('').map(c=>c==='1'),el.dataset.mode==='car')}catch(e){el.classList.remove('mech-ready');el.dataset.renderer='fallback'}
 }
}
new MutationObserver(scan).observe(document.getElementById('screen'),{childList:true,subtree:true,attributes:true,attributeFilter:['data-paint','data-parts','data-mode']});scan();
