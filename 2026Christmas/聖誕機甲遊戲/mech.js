import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const hosts=new Map();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function create(host){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.1,100),renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.domElement.setAttribute('aria-hidden','true');host.appendChild(renderer.domElement);
 const amb=new T.HemisphereLight(0xc7ebff,0x253048,2.0);scene.add(amb);
 const light=(color,intensity,pos)=>{const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)};light(0xffe6cc,3.3,[5,8,7]);light(0x49bcff,3.0,[-5,3,-4]);light(0xf7b4a5,1.3,[4,1,-5]);
 const root=new T.Group();scene.add(root);
 const envCanvas=document.createElement('canvas');envCanvas.width=512;envCanvas.height=256;const ctx=envCanvas.getContext('2d');
 const grad=ctx.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#a5c6e4');grad.addColorStop(.24,'#3a526d');grad.addColorStop(.5,'#121f30');grad.addColorStop(.74,'#657c91');grad.addColorStop(1,'#131e2b');ctx.fillStyle=grad;ctx.fillRect(0,0,512,256);
 for(const [x,y,w,h,c] of [[20,35,67,135,'#c9eaff'],[155,20,90,58,'#ffffff'],[320,40,33,148,'#6ba5ff'],[410,38,61,100,'#ffdbb3'],[242,188,145,14,'#89b8df']]){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 const envTexture=new T.CanvasTexture(envCanvas);envTexture.mapping=T.EquirectangularReflectionMapping;envTexture.colorSpace=T.SRGBColorSpace;const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromEquirectangular(envTexture);scene.environment=env.texture;envTexture.dispose();pmrem.dispose();
 const key=new T.SpotLight(0xffe6d0,140,20,Math.PI/5,.55,1.5);key.position.set(3,7,5);key.target.position.set(0,1.7,0);scene.add(key,key.target);
 const coreLight=new T.PointLight(0x50dcff,2.4,2);coreLight.position.set(0,2.55,.85);root.add(coreLight);

 const steel=new T.MeshStandardMaterial({color:0x8095a8,metalness:.86,roughness:.28}),dark=new T.MeshStandardMaterial({color:0x17232e,metalness:.6,roughness:.35}),black=new T.MeshStandardMaterial({color:0x101820,metalness:.15,roughness:.78}),red=new T.MeshStandardMaterial({color:0xae2529,metalness:.74,roughness:.24}),blue=new T.MeshStandardMaterial({color:0x1653a3,metalness:.72,roughness:.27}),silver=new T.MeshStandardMaterial({color:0xc4d3e0,metalness:.85,roughness:.22}),gold=new T.MeshStandardMaterial({color:0xd9a34a,metalness:.76,roughness:.35}),glass=new T.MeshStandardMaterial({color:0x284d69,metalness:.8,roughness:.17}),glow=new T.MeshStandardMaterial({color:0x7deaff,emissive:0x32caff,emissiveIntensity:3,roughness:.25}),amber=new T.MeshStandardMaterial({color:0xffcd66,emissive:0xffa72f,emissiveIntensity:1.7});
 const palette=[steel,dark,black,red,blue,silver,gold,glass,glow,amber];
 const meshes=[];
 const brushed=new T.MeshStandardMaterial({color:0x536675,metalness:.94,roughness:.32}),edge=new T.MeshStandardMaterial({color:0xa1b2c2,metalness:.86,roughness:.27}),rubber=new T.MeshStandardMaterial({color:0x111820,metalness:.12,roughness:.75});palette.push(brushed,edge,rubber);
 function plate(p,x,y,z,pts,d,m){const shape=new T.Shape();pts.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSize:.014,bevelThickness:.015,bevelSegments:1,steps:1});g.translate(0,0,-d/2);const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
 function cable(p,points,r=.024,m=rubber){const curve=new T.CatmullRomCurve3(points.map(a=>vec(...a)));const g=new T.TubeGeometry(curve,10,r,5,false);const o=new T.Mesh(g,m);p.add(o);return o}
 function gear(p,x,y,z,r=.16){cyl(p,x,y,z,r,.1,brushed,'z',r,12);cyl(p,x,y,z+.06,r*.52,.045,dark,'z',r*.52,10);for(let i=0;i<10;i++){const a=i*Math.PI/5;block(p,x+Math.cos(a)*r,y+Math.sin(a)*r,z,r*.23,r*.22,.11,edge,0,0,a)}}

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
 // Chest, waist, layered vents and exposed mechanical ribs.
 for(const side of [-1,1]){
  const m=side;
  plate(torso,m*.40,.28,.64,[[m*-.26,.12],[m*.17,.16],[m*.29,.025],[m*.18,-.12],[m*-.25,-.09]],.045,glass);
  plate(torso,m*.41,.43,.65,[[m*-.27,0],[m*.17,.065],[m*.28,-.01],[m*.16,-.065],[m*-.25,-.055]],.06,edge);
  plate(torso,m*.49,-.25,.57,[[m*-.19,.18],[m*.21,.12],[m*.15,-.15],[m*-.08,-.19]],.08,red);
  for(let j=0;j<4;j++){bevel(torso,m*(.31+j*.035),-.46-j*.055,.36,.24,.044,.13,brushed,.01,m*.15);bolt(torso,m*.45,-.48-j*.06,.45,.022)}
  cable(torso,[[m*.58,-.34,.18],[m*.47,-.54,.2],[m*.24,-.63,.23]],.04);
  bevel(torso,m*.31,-.64,.19,.29,.25,.39,red,.06,m*.2);
  for(let j=0;j<3;j++)bevel(torso,m*.32,-.59-j*.055,.43,.19,.026,.035,edge,.006);
  bevel(torso,m*.43,.03,-.40,.48,.69,.25,brushed,.09);slats(torso,m*.43,-.18,-.56,5,.31);
 }
 bevel(torso,0,-.58,.39,.31,.23,.16,brushed,.05);
 cyl(torso,0,-.34,.65,.105,.065,dark,'z',.105,10);cyl(torso,0,-.34,.70,.068,.025,glow,'z',.068,10);
 const head=part(0,3.52,.015,0,.91,-.8,Math.PI/2,0,0);
 bevel(head,0,.02,0,.54,.55,.45,blue,.1);bevel(head,0,.05,.25,.4,.34,.16,dark,.07);bevel(head,0,-.07,.35,.36,.21,.13,silver,.045);
 for(const s of [-1,1]){bevel(head,s*.145,.106,.347,.16,.058,.045,glow,.012,s*.09);bevel(head,s*.265,.1,.015,.12,.43,.23,blue,.04,s*-.12);bevel(head,s*.25,.33,-.02,.11,.29,.14,silver,.025,s*-.12);bolt(head,s*.19,-.12,.43,.025)}
 bevel(head,0,.21,.22,.13,.23,.2,silver,.03);block(head,0,-.1,.43,.19,.025,.018,dark);
 // Angular helmet plates and articulated face mask.
 plate(head,0,.16,.30,[[-.19,.13],[.19,.13],[.145,.035],[.055,.006],[-.055,.006],[-.145,.035]],.09,blue);
 for(const s of [-1,1]){
  plate(head,s*.2,.01,.37,[[s*-.04,.11],[s*.08,.08],[s*.065,-.10],[s*-.06,-.17]],.075,silver);
  plate(head,s*.14,.11,.43,[[s*-.077,.032],[s*.076,.015],[s*.05,-.024],[s*-.07,-.022]],.025,glow);
  plate(head,s*.25,.22,.09,[[s*-.065,.07],[s*.045,.25],[s*.085,.17],[s*.09,-.11],[s*-.04,-.15]],.13,blue);
  for(let j=0;j<3;j++)block(head,s*.246,-.04-j*.05,.38,.078,.022,.03,dark,0,0,s*.22);
 }
 plate(head,0,-.105,.445,[[-.16,.055],[-.075,.095],[0,.075],[.075,.095],[.16,.055],[.13,-.06],[0,-.095],[-.13,-.06]],.055,edge);
 block(head,0,-.132,.49,.16,.015,.018,dark);
 for(const s of [-1,1]){
  const arm=part(s*.99,2.79,0,s*.64,.63,-.04,-Math.PI/2,0,s*.08);
  cyl(arm,0,0,0,.26,.42,steel,'x');bevel(arm,s*.04,.08,.02,.66,.65,.64,red,.13,s*.1);bevel(arm,s*.05,.13,.36,.44,.3,.12,red,.07);bevel(arm,s*.05,.36,.02,.44,.11,.5,silver,.04);
  for(let i=0;i<3;i++)block(arm,s*.06,-.06+i*.09,.44,.29,.035,.028,dark);
  piston(arm,-s*.12,-.47,-.1,.54);cyl(arm,0,-.48,0,.18,.37,steel,'x');
  bevel(arm,0,-.85,.015,.47,.65,.53,blue,.085);bevel(arm,0,-.8,.31,.31,.42,.13,steel,.07);
  for(let i=0;i<3;i++)bolt(arm,s*.12,-.62-i*.12,.39,.029);
  bevel(arm,0,-1.25,.02,.34,.21,.31,dark,.05);
  for(let i=0;i<4;i++){bevel(arm,(i-1.5)*.075,-1.38,.065,.06,.16,.15,steel,.018);bolt(arm,(i-1.5)*.075,-1.36,.155,.019)}
  plate(arm,s*.05,.14,.45,[[s*-.29,.18],[s*.11,.28],[s*.33,.10],[s*.29,-.13],[s*.03,-.22],[s*-.23,-.10]],.09,red);
  plate(arm,s*.07,.20,.51,[[s*-.23,.10],[s*.11,.17],[s*.23,.07],[s*.08,.015],[s*-.18,.03]],.035,edge);
  gear(arm,0,-.46,.23,.14);cable(arm,[[s*.19,-.16,.02],[s*.26,-.43,.18],[s*.15,-.69,.19]],.035);
  plate(arm,s*.025,-.86,.43,[[s*-.18,.29],[s*.16,.23],[s*.23,-.09],[s*.08,-.28],[s*-.19,-.20]],.06,blue);
  for(let j=0;j<3;j++){block(arm,s*.09,-.73-j*.1,.48,.15,.034,.025,brushed,0,0,s*.15);bolt(arm,s*-.13,-.75-j*.12,.49,.022)}
  bevel(arm,s*.22,-.88,-.02,.13,.52,.49,brushed,.025);
  bevel(arm,0,-1.19,.23,.28,.12,.09,edge,.035);

 }
 for(const s of [-1,1]){
  const leg=part(s*.39,1.65,0,s*.53,.57,.91,Math.PI/2,0,0);
  bevel(leg,0,-.13,0,.53,.52,.45,dark,.09);bevel(leg,0,-.17,.26,.37,.39,.13,steel,.07);
  piston(leg,s*.16,-.43,-.06,.45);cyl(leg,0,-.52,0,.2,.42,steel,'x');
  bevel(leg,0,-.92,.015,.62,.72,.59,blue,.1);bevel(leg,0,-.92,.35,.45,.48,.11,blue,.08);
  bevel(leg,0,-.63,.39,.34,.14,.08,silver,.04);slats(leg,0,-1.03,.42,3,.28);
  wheel(leg,s*.34,-.98,-.08,.34);
  gear(leg,0,-.52,.29,.16);
  plate(leg,0,-.18,.34,[[-.19,.22],[.19,.22],[.21,.04],[.12,-.18],[-.16,-.18]],.08,brushed);
  plate(leg,s*.03,-.91,.45,[[s*-.25,.27],[s*.06,.33],[s*.24,.12],[s*.20,-.23],[s*-.04,-.30],[s*-.23,-.17]],.08,blue);
  plate(leg,0,-.65,.52,[[-.18,.07],[.18,.07],[.14,-.07],[-.15,-.07]],.035,edge);
  for(let j=0;j<4;j++){block(leg,0,-.92-j*.075,.53,.27,.03,.022,brushed,0,0,s*.1);bolt(leg,s*.2,-.88-j*.075,.50,.022)}
  cable(leg,[[s*.24,-.28,.04],[s*.28,-.53,.13],[s*.23,-.76,.04]],.035);
  bevel(leg,0,-1.35,.19,.67,.22,.84,dark,.08);bevel(leg,0,-1.31,.53,.53,.14,.21,silver,.035);bevel(leg,0,-1.31,.64,.3,.07,.035,amber,.02);
 }
 // Raised circular launch pad, structural ribs and holographic illumination.
 const pad=new T.Mesh(new T.CylinderGeometry(2.45,2.64,.18,64),new T.MeshStandardMaterial({color:0x17283a,metalness:.66,roughness:.38}));pad.position.y=-.07;scene.add(pad);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const rib=block(scene,Math.sin(a)*2.43,.035,Math.cos(a)*2.43,.23,.09,.35,brushed);rib.rotation.y=a;const lamp=block(scene,Math.sin(a)*2.30,.091,Math.cos(a)*2.30,.13,.035,.055,glow);lamp.rotation.y=a}
 const floor=new T.Mesh(new T.CircleGeometry(3.1,64),new T.MeshBasicMaterial({color:0x1e3448,transparent:true,opacity:.62}));floor.rotation.x=-Math.PI/2;floor.position.y=.04;scene.add(floor);
 const ring=new T.Mesh(new T.RingGeometry(1.8,1.84,64),new T.MeshBasicMaterial({color:0x48d9ff,transparent:true,opacity:.8,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.048;scene.add(ring);
 for(let i=0;i<36;i++){const a=i*Math.PI/18;const o=block(scene,Math.cos(a)*2.13,.055,Math.sin(a)*2.13,.09,.012,i%3===0?.22:.08,i%3===0?glow:dark);o.rotation.y=-a+Math.PI/2}
 const starGeo=new T.BufferGeometry(),pos=[];for(let i=0;i<85;i++){const a=i*2.399;const r=3+(i%7)*.47;pos.push(Math.cos(a)*r,(i%23)*.21,Math.sin(a)*r)}starGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));const particles=new T.Points(starGeo,new T.PointsMaterial({color:0xa9e9ff,size:.035,transparent:true,opacity:.6}));scene.add(particles);
 const car=new T.Group();root.add(car);
 bevel(car,0,.58,.18,1.34,.45,2.55,blue,.12);bevel(car,0,.95,.75,1.27,.46,1.22,red,.1);bevel(car,0,1.22,.82,1.15,.26,.95,red,.07);
 bevel(car,0,1.12,1.36,1.03,.26,.055,glass,.04);bevel(car,0,.73,1.48,1.0,.27,.07,steel,.045);slats(car,0,.65,1.53,3,.84);
 for(const s of [-1,1]){bevel(car,s*.49,.73,1.55,.22,.11,.06,amber,.02);bevel(car,s*.68,1.08,.78,.08,.28,.52,glass,.025);cyl(car,s*.58,1.31,-.06,.062,.8,silver);bevel(car,s*.71,.51,-.45,.15,.21,1.15,steel,.03);wheel(car,s*.73,.37,.85,.34);wheel(car,s*.73,.37,-.89,.34)}
 bevel(car,0,.98,-.65,1.13,.39,1.04,blue,.075);bevel(car,0,1.22,-.66,.94,.1,.86,steel,.04);bevel(car,0,.52,-1.2,1.25,.13,.16,silver,.04);car.visible=false;
 const sparkGeo=new T.BufferGeometry(),sparkPositions=new Float32Array(96*3);sparkGeo.setAttribute('position',new T.BufferAttribute(sparkPositions,3));const sparkMat=new T.PointsMaterial({color:0x8af0ff,size:.065,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false});const sparks=new T.Points(sparkGeo,sparkMat);scene.add(sparks);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let target=0,t=0,angle=.43,drag=null,disposed=false,last=performance.now(),colorset='',partsKey='',raf;
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const start=e=>{drag={x:e.clientX,a:angle};try{host.setPointerCapture(e.pointerId)}catch{}};
 const move=e=>{if(drag)angle=drag.a+(e.clientX-drag.x)*.012};
 const end=()=>{drag=null};
 host.addEventListener('pointerdown',start);host.addEventListener('pointermove',move);host.addEventListener('pointerup',end);host.addEventListener('pointercancel',end);host.addEventListener('lostpointercapture',end);
 function frame(now){if(disposed)return;const dt=Math.min(.05,(now-last)/1000);last=now;t+=clamp(target-t,-dt*.72,dt*.72);if(reduce)t=target;const q=t*t*(3-2*t),transition=Math.sin(Math.PI*t);
  parts.forEach(({g,a,b,q0,q1},i)=>{const start=[.12,0,.09,.09,.23,.23][i];const phase=clamp((t-start)/(.83-start),0,1);const k=phase*phase*(3-2*phase);g.position.lerpVectors(a,b,k);g.position.y+=Math.sin(Math.PI*k)*.30;g.position.x+=Math.sign(a.x)*Math.sin(Math.PI*k)*.16;g.quaternion.slerpQuaternions(q0,q1,k);g.scale.setScalar(1-.15*clamp((t-.68)/.18,0,1));g.visible=g.userData.enabled&&t<.86});
  car.visible=t>=.77;car.scale.setScalar(.72+.28*clamp((t-.77)/.23,0,1));root.rotation.y=angle+(reduce||drag?0:Math.sin(now*.00055)*.11)+(reduce?0:transition*.25);
  sparkMat.opacity=reduce?0:transition*.95;coreLight.intensity=2.4+transition*12;
  if(transition>.02){for(let i=0;i<96;i++){const a=i*2.399+now*.003,r=.3+transition*(.6+(i%11)*.16);sparkPositions[i*3]=Math.cos(a)*r;sparkPositions[i*3+1]=.65+(i%19)*.14*(1-q*.35);sparkPositions[i*3+2]=Math.sin(a)*r}sparkGeo.attributes.position.needsUpdate=true}

  particles.rotation.y=now*.00008;ring.rotation.z=now*.00022;
  const centerY=1.91-1.08*q,dist=Math.max(7.1,6.8/Math.min(1,camera.aspect))+.3*q;camera.position.set(0,centerY+.63,dist);camera.lookAt(0,centerY,0);renderer.render(scene,camera);raf=requestAnimationFrame(frame)
 }
 raf=requestAnimationFrame(frame);
 return {set(paint,enabled,mode){if(colorset!==paint){colorset=paint;red.color.set(paint);const hue={};red.color.getHSL(hue);blue.color.set(hue.h>.48&&hue.h<.75?0xa32125:0x174c96);if(hue.s<.2)blue.color.set(0x344d69)}const k=enabled.join(',');if(k!==partsKey){partsKey=k;parts.forEach((p,i)=>p.g.userData.enabled=!!enabled[i])}target=mode?1:0;},dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();host.removeEventListener('pointerdown',start);host.removeEventListener('pointermove',move);host.removeEventListener('pointerup',end);host.removeEventListener('pointercancel',end);host.removeEventListener('lostpointercapture',end);scene.traverse(o=>{if(o.isMesh||o.isPoints)o.geometry?.dispose()});palette.forEach(m=>m.dispose());env.dispose();sparkMat.dispose();pad.material.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}}
}
function scan(){
 for(const [el,m] of hosts)if(!el.isConnected){m.dispose();hosts.delete(el)}
 for(const el of document.querySelectorAll('[data-mech]')){
  try{let m=hosts.get(el);if(!m){m=create(el);hosts.set(el,m);el.classList.add('mech-ready');el.dataset.renderer='webgl'}m.set(el.dataset.paint||'#bd3038',(el.dataset.parts||'111111').split('').map(c=>c==='1'),el.dataset.mode==='car')}catch(e){el.classList.remove('mech-ready');el.dataset.renderer='fallback'}
 }
}
new MutationObserver(scan).observe(document.getElementById('screen'),{childList:true,subtree:true,attributes:true,attributeFilter:['data-paint','data-parts','data-mode']});scan();
