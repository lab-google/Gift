import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
let active;
function mount(host){
 const finale=host.dataset.cinema==='finale',scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,80),r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 r.setPixelRatio(Math.min(devicePixelRatio||1,1.6));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.18;host.append(r.domElement);r.domElement.setAttribute('aria-hidden','true');
 scene.add(new T.HemisphereLight(0xbfe9ff,0x243651,2.1));
 for(const [color,power,x,y,z] of [[0x9adfff,3,-5,7,4],[0xffe1ab,3,4,6,6],[0x608cff,4,0,3,-5]]){const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)}
 const materials=[],geos=[],root=new T.Group();scene.add(root);
 const mat=(c,opts={})=>{const m=new T.MeshStandardMaterial({color:c,roughness:.36,...opts});materials.push(m);return m};
 const ice=mat(0x79bde6,{metalness:.24,roughness:.19,flatShading:true}),deep=mat(0x325a91,{metalness:.32,flatShading:true}),frost=mat(0xc9f1ff,{metalness:.13,roughness:.25,flatShading:true}),glow=mat(0xb8f9ff,{emissive:0x40d8ff,emissiveIntensity:2.5}),warm=mat(0xffd77c,{emissive:0xff8b32,emissiveIntensity:1.4}),stone=mat(0x354b61),snow=mat(0xe0f4ff),pine=mat(0x185d4c),wood=mat(0x80543d),red=mat(0xb72d41),green=mat(0x347d5c);
 const box=new T.BoxGeometry(1,1,1);geos.push(box);
 function mesh(p,g,m,x,y,z,sx=1,sy=1,sz=1){const a=new T.Mesh(g,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);p.add(a);return a}
 function block(p,x,y,z,w,h,d,m){return mesh(p,box,m,x,y,z,w,h,d)}
 function gem(p,x,y,z,w,h,d,m=ice){const g=new T.IcosahedronGeometry(1,0);geos.push(g);return mesh(p,g,m,x,y,z,w,h,d)}
 function cone(p,x,y,z,radius,height,m,n=6){const g=new T.ConeGeometry(radius,height,n);geos.push(g);return mesh(p,g,m,x,y,z)}
 const shards=[];let head,left,right,core,friend,tree,lamps=[];
 if(!finale){
  const body=new T.Group();body.position.y=2.15;root.add(body);
  gem(body,0,0,0,.83,1.08,.57,deep);gem(body,0,.15,.27,.77,.86,.43,ice);
  for(const side of [-1,1]){
   gem(body,side*.42,.31,.48,.43,.53,.21,frost).rotation.z=side*.26;
   for(let k=0;k<3;k++){const a=cone(body,side*(.48+k*.10),.67+k*.13,-.12,.15,.47,ice,5);a.rotation.z=-side*.48}
   gem(body,side*.30,-.49,.28,.27,.34,.31,deep);
   const leg=new T.Group();leg.position.set(side*.43,1.15,0);root.add(leg);
   gem(leg,0,-.23,0,.39,.64,.37,deep);gem(leg,0,-.54,.12,.40,.48,.39,ice);gem(leg,0,-.88,.24,.46,.26,.54,frost);
   const arm=new T.Group();arm.position.set(side*1.0,2.78,0);root.add(arm);
   gem(arm,0,0,0,.52,.42,.48,frost);gem(arm,side*.09,-.47,0,.35,.52,.37,ice);
   gem(arm,side*.16,-.96,.13,.44,.54,.42,deep);gem(arm,side*.16,-1.28,.23,.4,.3,.36,frost);
   for(let j=0;j<3;j++){const a=cone(arm,side*.20,-.67-j*.18,.27,.11,.35,ice,5);a.rotation.z=-side*.9}
   if(side<0)left=arm;else right=arm;
  }
  head=new T.Group();head.position.set(0,3.31,0);root.add(head);gem(head,0,0,0,.49,.56,.44,ice);gem(head,0,-.16,.24,.36,.28,.26,deep);
  for(const side of [-1,1]){const eye=block(head,side*.17,.04,.385,.19,.085,.08,glow);eye.rotation.z=-side*.15;const horn=cone(head,side*.37,.38,-.04,.14,.62,frost,5);horn.rotation.z=-side*.32}
  core=gem(body,0,.02,.68,.20,.28,.11,glow);
  for(let i=0;i<18;i++){const a=i*2.399;const o=gem(root,Math.cos(a)*(.58+i%3*.25),.55+i%8*.35,Math.sin(a)*.55,.12,.25,.10,frost);shards.push({o,p:o.position.clone(),a})}
  friend=new T.Group();root.add(friend);friend.visible=false;for(const [y,s] of [[.35,.48],[1.03,.38],[1.60,.28]])gem(friend,0,y,0,s,s,s,snow);for(const side of [-1,1])gem(friend,side*.1,1.66,.24,.045,.045,.045,stone);cone(friend,0,1.61,.29,.065,.23,warm).rotation.x=Math.PI/2;block(friend,0,1.35,0,.56,.12,.54,red);
  const base=cone(scene,0,-.11,0,2.4,.19,deep,32);base.rotation.x=Math.PI;
 }else{
  const floor=block(scene,0,-.16,0,12,.3,9,snow);
  function house(x,z,s){const p=new T.Group();p.position.set(x,0,z);p.scale.setScalar(s);scene.add(p);block(p,0,.65,0,1.25,1.3,1.1,wood);const roof=cone(p,0,1.6,0,1.02,.8,red,4);roof.rotation.y=Math.PI/4;const snowroof=cone(p,0,1.78,0,.85,.58,snow,4);snowroof.rotation.y=Math.PI/4;block(p,.32,.77,.57,.27,.32,.035,warm);block(p,-.32,.77,.57,.27,.32,.035,warm);block(p,0,.28,.58,.29,.56,.055,deep);lamps.push(p)}
  for(const [x,z,s] of [[-3,-1,1.05],[3,-1,.95],[-2.1,-3,.85],[2.5,-3,.9],[-4,-3,.8],[4,-3,.8]])house(x,z,s);
  tree=new T.Group();tree.position.set(0,0,-.55);scene.add(tree);block(tree,0,.32,0,.34,.64,.34,wood);
  for(let i=0;i<4;i++){const radius=1.35-i*.25;cone(tree,0,.8+i*.62,0,radius,1.25,pine,12);for(let k=0;k<10;k++){const a=k*Math.PI/5+i*.45;gem(tree,Math.cos(a)*radius*.75,.61+i*.62,Math.sin(a)*radius*.75,.07,.07,.07,k%3===0?red:warm)}}
  gem(tree,0,3.55,0,.24,.35,.24,warm);
  for(let i=0;i<7;i++){const a=i*2.399,x=Math.cos(a)*(1.4+i%2*.35),z=Math.sin(a)*1.25;block(scene,x,.24,z,.45,.48,.45,i%2?red:green);block(scene,x,.25,z,.09,.50,.47,warm);block(scene,x,.25,z,.47,.50,.09,warm)}
 }
 const count=finale?170:65,arr=new Float32Array(count*3),pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(arr,3));geos.push(pg);const pm=new T.PointsMaterial({color:finale?0xffd98b:0xcef5ff,size:finale?.085:.055,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending});materials.push(pm);scene.add(new T.Points(pg,pm));
 const ro=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}});ro.observe(host);
 let raf,disposed=false,first=performance.now(),level=Number(host.dataset.ice||0),shown=level;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function frame(now){if(disposed)return;const t=(now-first)*.001;level=Number(host.dataset.ice||0);shown+=(level-shown)*.065;if(finale){const a=reduced?.15:Math.sin(t*.21)*.24;cam.position.set(Math.sin(a)*11,4.1,Math.cos(a)*11);cam.lookAt(0,1.45,-.7);warm.emissiveIntensity=1.4+Math.sin(t*2)*.25}else{const dist=Math.max(6.9,5.9/Math.min(1,cam.aspect));cam.position.set(.4,2.0,dist);cam.lookAt(0,1.8,0);root.rotation.y=reduced?0:Math.sin(t*.75)*.11;const melted=level>=3;friend.visible=melted;for(const o of [head,left,right,core])if(o)o.visible=!melted;for(const o of root.children)if(o!==friend)o.visible=!melted;left.rotation.z=-.12+Math.sin(t*1.4)*.07;right.rotation.z=.12-Math.sin(t*1.4)*.07;shards.forEach(({o,p,a},i)=>{o.visible=!melted&&i>=Math.floor(shown*6);o.position.copy(p);o.position.y+=Math.sin(t*2+a)*.06});glow.emissiveIntensity=2.5+Math.sin(t*2)*.45}
 for(let i=0;i<count;i++){const a=i*2.399,rad=1.2+(i%17)*.23,phase=(t*.28+i*.137)%1;arr[i*3]=Math.cos(a)*rad;arr[i*3+1]=finale?phase*5.8:4.5-phase*4.5;arr[i*3+2]=Math.sin(a)*rad}pg.attributes.position.needsUpdate=true;r.render(scene,cam);raf=requestAnimationFrame(frame)}
 raf=requestAnimationFrame(frame);
 return {host,dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());r.dispose();r.forceContextLoss();r.domElement.remove()}}
}
function scan(){const host=document.querySelector('[data-cinema]');if(active&&active.host!==host){active.dispose();active=null}if(host&&!active&&!host.dataset.renderer){try{active=mount(host);host.dataset.renderer='webgl';host.classList.add('cinema-ready')}catch(e){host.dataset.renderer='fallback'}}}
new MutationObserver(scan).observe(document.getElementById('screen'),{childList:true,subtree:true});scan();
