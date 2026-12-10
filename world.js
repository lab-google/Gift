import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
let active=null;
function mount(host){
 const scene=new T.Scene();scene.background=new T.Color(0x9ecde8);scene.fog=new T.Fog(0x9ecde8,16,35);
 const camera=new T.PerspectiveCamera(39,1,.1,70),r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,1.65));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;host.appendChild(r.domElement);
 r.domElement.setAttribute('aria-label','立體積木世界，可點方格放積木，滑動旋轉');
 scene.add(new T.HemisphereLight(0xe7f7ff,0x5e7e9b,2.8));const sun=new T.DirectionalLight(0xffecd1,3.2);sun.position.set(-4,9,6);scene.add(sun);
 const cube=new T.BoxGeometry(1,1,1),materials=new Map(),grid=new T.Group();scene.add(grid);
 const mat=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}));return materials.get(c)};
 function block(p,x,y,z,w,h,d,c){const m=new T.Mesh(cube,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
 const kind=host.dataset.world||'free',bridge=kind==='bridge',road=kind==='road';
 const platform=new T.Group();scene.add(platform);
 const waterMat=new T.MeshStandardMaterial({color:0x397cb0,metalness:.35,roughness:.28});
 const iceMat=new T.MeshStandardMaterial({color:0x9addff,metalness:.22,roughness:.22,transparent:true,opacity:.85});
 const water=new T.Mesh(cube,waterMat);water.position.set(0,-.35,0);water.scale.set(3.1,.16,8.9);if(bridge||road)scene.add(water);

 if(bridge){for(const x of [-2.72,2.72]){block(platform,x,-.46,0,2.55,.8,5.9,0x6a8497);block(platform,x,-.1,0,2.55,.17,5.9,0xe4f6ff)}}
 else {block(platform,0,-.46,0,7.9,.8,5.9,0x6a8497);block(platform,0,-.1,0,7.9,.17,5.9,0xe4f6ff)}
 const cells=[];
 for(let z=0;z<5;z++)for(let x=0;x<7;x++){const i=z*7+x;if(bridge&&x>=2&&x<=4&&z!==2)continue;const gap=bridge&&z===2&&x>=2&&x<=4;const m=block(grid,x-3,gap?-.18:0,z-2,.94,.08,.94,gap?0xc5a64f:road&&z===2?0x566b80:(x+z)%2===0?0xd3eafa:0xb5d6e8);m.userData.cell=i;cells.push(m)}
 if(bridge){for(const z of [-.6,.6]){for(const x of [-3.2,-1.65,1.65,3.2])block(platform,x,.34,z,.13,.68,.13,0x6b4633);for(const x of [-2.42,2.42])block(platform,x,.59,z,1.7,.12,.12,0xa57a53)}}
 if(road){for(let i=0;i<7;i++)block(platform,i-3,.075,0,.37,.02,.055,0xe0e9eb);for(const x of [-3.5,3.5]){block(platform,x,.7,-.8,.16,1.4,.16,0x40556e);block(platform,x,1.42,-.8,.4,.25,.38,0xffd45c)}}

 // Voxel mountains and festive pine trees around the building island.
 for(let i=0;i<11;i++){const x=-14+i*2.8,z=-9.4-(i%3)*1.6,h=1.8+(i*7%5)*.7;for(let j=0;j<3;j++)block(platform,x,j*h/3-.6,z,3-j*.75,h/3,2.8-j*.65,j===2?0xf2faff:0x7da6bd)}
 function tree(x,z,h){block(platform,x,h*.13,z,.24,h*.26,.24,0x88644e);for(let i=0;i<3;i++){const w=(3-i)*h*.24;block(platform,x,h*.24+i*h*.22,z,w,h*.24,w,0x286d61);block(platform,x,h*.36+i*h*.22,z,w*.92,.09,w*.92,0xf0fbff)}}
 for(const [x,z,h] of [[-5,-2.7,2.8],[5.1,-2.9,3.4],[-5.1,.9,2.1],[4.9,2,2.4],[-3.6,-4.4,3.3],[2.7,-4.4,2.8]])tree(x,z,h);
 for(const [x,z,c] of [[-4.5,-.7,0xe14b4e],[4.4,.7,0x408ce0],[4.4,-.2,0xdba84b]]){block(platform,x,.27,z,.57,.57,.57,c);block(platform,x,.3,z,.11,.62,.60,0xffd45c);block(platform,x,.3,z,.60,.62,.11,0xffd45c)}
 const builds=new T.Group();scene.add(builds);
 const truck=new T.Group();scene.add(truck);truck.visible=road;const tires=new T.CylinderGeometry(.23,.23,.19,16);
 const truckBody=block(truck,0,.48,0,1.18,.44,.72,host.dataset.paint||0xbd3038);
 block(truck,.37,.79,0,.51,.39,.70,0x31536c);block(truck,.38,.91,.365,.36,.18,.035,0x9ce8ff);block(truck,.65,.48,0,.08,.22,.62,0xb8d2e2);
 block(truck,-.35,.81,0,.56,.52,.69,0x225c9a);block(truck,-.35,1.09,0,.60,.055,.72,0xd6e9f2);
 for(const x of [-.43,.43])for(const z of [-.40,.40]){const m=new T.Mesh(tires,mat(0x152435));m.rotation.x=Math.PI/2;m.position.set(x,.25,z);truck.add(m);block(truck,x,.25,z+(z>0?.11:-.11),.14,.14,.035,0x95b0c4)}
 truck.position.set(-3,0,0);
 let key='',angle=.63,drag=null,raf,disposed=false,goal=-3;
 const resize=()=>{if(host.clientWidth&&host.clientHeight){r.setSize(host.clientWidth,host.clientHeight,false);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix()}};
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const ray=new T.Raycaster(),v=new T.Vector2();
 function tap(e){if(road)return;const b=r.domElement.getBoundingClientRect();v.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(v,camera);const hits=ray.intersectObjects([...builds.children,...cells],false);if(hits.length){document.querySelector('[data-cell="'+hits[0].object.userData.cell+'"]')?.click()}}
 const down=e=>{drag={x:e.clientX,y:e.clientY,a:angle};try{r.domElement.setPointerCapture(e.pointerId)}catch{}};
 const move=e=>{if(drag&&Math.abs(e.clientX-drag.x)>7)angle=drag.a+(e.clientX-drag.x)*.009};
 const up=e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<12)tap(e);drag=null};
 const cancel=()=>{drag=null};
 r.domElement.addEventListener('pointerdown',down);r.domElement.addEventListener('pointermove',move);r.domElement.addEventListener('pointerup',up);r.domElement.addEventListener('pointercancel',cancel);
 function frame(){if(disposed)return;const a=angle,dist=Math.max(11,9.2/Math.min(1,camera.aspect));camera.position.set(Math.sin(a)*dist,dist*.70,Math.cos(a)*dist);camera.lookAt(0,.7,0);if(road){truck.position.x+=(goal-truck.position.x)*.065;truckBody.material=mat(host.dataset.paint||0xbd3038)}r.render(scene,camera);raf=requestAnimationFrame(frame)}raf=requestAnimationFrame(frame);
 return {host,update(){goal=-3+Number(host.dataset.travel||0)*2;const next=host.dataset.voxels;if(next===key)return;key=next;let data;try{data=JSON.parse(next)}catch{return}builds.clear();data.forEach((cell,i)=>{const [c,n]=cell;for(let y=0;y<n;y++){const m=block(builds,i%7-3,bridge?.02:.43+y*.79,Math.floor(i/7)-2,.95,bridge?.22:.78,.95,bridge?0xc99a54:c);m.userData.cell=i;const cap=block(builds,i%7-3,bridge?.145:.81+y*.79,Math.floor(i/7)-2,.89,.035,.89,bridge?0xeac084:c);cap.userData.cell=i}})},dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();cube.dispose();tires.dispose();waterMat.dispose();iceMat.dispose();materials.forEach(m=>m.dispose());r.dispose();r.forceContextLoss();r.domElement.remove()}}
}
function scan(){const host=document.getElementById('voxelWorld');if(active&&active.host!==host){active.dispose();active=null}if(!host)return;try{if(!active){active=mount(host);host.dataset.renderer='webgl';host.classList.add('voxel-ready')}active.update()}catch(e){host.dataset.renderer='fallback'}}
new MutationObserver(scan).observe(document.getElementById('screen'),{childList:true,subtree:true,attributes:true,attributeFilter:['data-voxels','data-travel','data-paint']});scan();
