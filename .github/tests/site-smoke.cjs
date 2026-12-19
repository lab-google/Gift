const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webkit,chromium,devices}=require('playwright');
const root=process.cwd(), origin='http://127.0.0.1:8000/';
function discover(folder=''){const absolute=path.join(root,folder);const result=fs.existsSync(path.join(absolute,'index.html'))?[folder]:[];for(const entry of fs.readdirSync(absolute,{withFileTypes:true})){if(entry.isDirectory()&&!entry.name.startsWith('.')&&!['node_modules','screenshots','voice'].includes(entry.name))result.push(...discover(path.join(folder,entry.name)));}return result;}
const sites=discover();
fs.mkdirSync('screenshots',{recursive:true});
async function test(browser,options,label){
 const context=await browser.newContext(options);
 for(const folder of sites){
   const page=await context.newPage(), errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url())});
   const url=origin+(folder?folder.split(path.sep).map(encodeURIComponent).join('/')+'/':'');
   const response=await page.goto(url,{waitUntil:'load'});assert(response.ok(),url);
   await page.waitForTimeout(350);
   assert(await page.locator('body').isVisible(),url+' body');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),url+' horizontal overflow');
   const manifest=path.join(root,folder,'voice','manifest.json');
   if(fs.existsSync(manifest)){
     const data=JSON.parse(fs.readFileSync(manifest,'utf8'));
     if(folder==='2026Christmas'){
       const jsHash=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,folder,'voice-player.js'))).digest('hex').slice(0,16);
       assert.equal(await page.locator('script[src^="voice-player.js?v="]').getAttribute('src'),'voice-player.js?v='+jsHash,'player cache key follows JS bytes, not narration');
       const openingCover=await page.evaluate(()=>{
         const artwork=document.querySelector('.cover-page-art'),picture=artwork.querySelector('.cover-picture');
         const title=document.querySelector('.cover h1'),button=document.querySelector('#start');
         const art=artwork.getBoundingClientRect(),copy=title.getBoundingClientRect();
         const all=picture.getAnimations(),duration=all[0]?.effect.getComputedTiming().endTime??0;
         return {title:title.textContent,button:button.textContent,hidden:artwork.getAttribute('aria-hidden'),
           envelopes:[...artwork.querySelectorAll('[data-cover-mail]')].map(e=>e.dataset.coverMail),duration,
           clear:art.right<=copy.left||copy.right<=art.left||art.bottom<=copy.top||copy.bottom<=art.top,
           ctaVisible:button.getBoundingClientRect().bottom<=innerHeight};
       });
       assert.equal(openingCover.title,"聖誕老人的三封魔法密信");assert.equal(openingCover.button,"▶ 播放故事");
       assert.equal(openingCover.hidden,"true");assert.deepEqual(openingCover.envelopes,["1","2","3"]);
       assert(openingCover.duration>0&&openingCover.duration<=1200&&openingCover.clear&&openingCover.ctaVisible);
       const dispatchFrame=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           host.innerHTML=draw('three','book',true,0);
           const svg=host.querySelector('svg'),guide=svg.querySelector('[data-intro-dispatch-guide]');
           const ctm=svg.getScreenCTM().inverse().multiply(guide.getScreenCTM());
           const old=[['night','idle',0],['night','wave',0],['night','cheer',0],['three','book',1]].every(([sc,po,p])=>!draw(sc,po,true,p).includes('data-intro-dispatch-guide'));
           return {scoped:old,original:guide.getAttribute('transform'),y:Math.round(ctm.f),x:Math.round(ctm.e),portrait:matchMedia('(max-width:650px) and (orientation:portrait)').matches};
         }finally{host.remove();}
       });
       assert.deepEqual(dispatchFrame,{scoped:true,original:'translate(80 220) scale(1.12)',y:dispatchFrame.portrait?169:220,x:80,portrait:dispatchFrame.portrait});
       const nightGreeting=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           let frame=null;
           return [['night','idle'],['night','wave'],['night','cheer'],['sleigh','bag'],['three','book']].map(([scene,pose])=>{
             host.innerHTML=draw(scene,pose,pose!=="idle",0);
             const cottage=host.querySelector('[data-night-cottage]');if(!cottage)return null;
             const shell=cottage.querySelector('[data-night-shell]'),windows=[...cottage.querySelectorAll('[data-night-window]')];
             const id=[shell.getAttribute('transform'),shell.innerHTML].join();
             frame??=id;
             const motion=windows.map(e=>e.getAnimations()[0]);
             const sample=ms=>{motion.forEach(a=>{if(a){a.pause();a.currentTime=ms;}});return windows.map(w=>Number(getComputedStyle(w).opacity));};
             const early=sample(260),end=sample(1300);
             return {mode:cottage.dataset.nightCottage,continuity:frame===id,motion:motion.filter(Boolean).length,
               keys:windows.map(e=>e.dataset.nightWindow),ripple:early[0]>early[1],end};
           });
         }finally{host.remove();}
       });
       assert.deepEqual(nightGreeting,[['waiting',0,false,[.24,.24]],['greeting',2,true,[1,1]],['ready',0,false,[1,1]]]
         .map(([mode,motion,ripple,end])=>({mode,continuity:true,motion,keys:['front','side'],ripple,end})).concat([null,null]));
       const trail=await page.evaluate(()=>{
         const preview=document.createElement('div');document.body.append(preview);
         try{
           preview.innerHTML=draw('tracks','search',true,0);
           const groups=[...preview.querySelectorAll('[data-reindeer-step]')],ink=groups.map(g=>g.querySelector('.snow-print')),timeline=ink.map(e=>e.getAnimations()[0]);
           const at=time=>{timeline.forEach(a=>{a.pause();a.currentTime=time});return ink.map(el=>Number(getComputedStyle(el).opacity));};
           return {count:groups.length,early:at(450),settled:at(2000),near:groups[0].getBoundingClientRect().width,far:groups.at(-1).getBoundingClientRect().width};
         }finally{preview.remove();}
       });
       assert.equal(trail.count,7);assert(trail.near>trail.far*1.55,'hoofprints recede along the snow');
       assert(trail.early[0]>.99&&trail.early[1]>0&&trail.early[5]===0,'hoofprints appear in walking order');
       assert(trail.settled.every(x=>x===1),'all hoofprints stay readable after the reveal');
       const dispatch=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           host.innerHTML=draw('three','book',true,0);
           const cards=[...host.querySelectorAll('[data-dispatch-slot]')],motions=cards.map(x=>x.getAnimations()[0]);
           const at=t=>{motions.forEach(a=>{a.pause();a.currentTime=t;});return cards.map(el=>+getComputedStyle(el).opacity);};
           const art=cards.map(e=>[e.querySelectorAll('.mail-closed').length,[...e.querySelectorAll('text')].slice(-2).map(x=>x.textContent).join(' ')]);
           const delays=motions.map(a=>a.effect.getTiming().delay);
           return {art,early:at(310),settled:at(1200),delays,expected:times.slice(1,4)};
         }finally{host.remove();}
       });
       assert.deepEqual(dispatch.art,dispatch.expected.map(t=>[1,t]));
       assert.deepEqual(dispatch.delays,[0,230,460]);
       assert(dispatch.early[0]>dispatch.early[1]&&dispatch.early[1]>0&&dispatch.early[2]===0);
       assert.deepEqual(dispatch.settled,[1,1,1]);
       const postBoard=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           const test=(fromIntro,expected)=>{
             host.innerHTML=letterBoard(expected,0,expected.every(Boolean),fromIntro);
             const board=host.querySelector('[data-letter-board]'),cards=[...board.querySelectorAll('button[data-part]')];
             const lights=board.getAnimations({subtree:true}).filter(a=>a.animationName.startsWith('post-desk-'));
             return {descent:board.dataset.descent,interactive:cards.every(c=>!c.disabled),state:cards.map(c=>c.dataset.collected==='true'),
               times:cards.map(c=>c.querySelector('small').textContent),
               colors:cards.map(c=>c.style.getPropertyValue('--post-accent')),
               sameEnvelopes:cards.every((c,i)=>c.querySelector('.mail-closed text')?.textContent===String(i+1)),
               decorative:[...board.querySelectorAll('.post-desk-edge,.post-desk-light')].every(x=>x.getAttribute('aria-hidden')==='true'),
               lightDelays:lights.map(a=>a.effect.getTiming().delay).sort((a,b)=>a-b),
               buttonsNeverMove:cards.every(c=>c.getAnimations().length===0)};
           };
           return [test(true,[false,false,false]),test(false,[true,false,false]),times.slice(1,4),colors];
         }finally{host.remove();}
       });
       assert.deepEqual(postBoard.slice(0,2),[true,false].map(fromIntro=>({
         descent:fromIntro?'intro':'steady',interactive:true,state:fromIntro?[false,false,false]:[true,false,false],
         times:postBoard[2],colors:postBoard[3],sameEnvelopes:true,decorative:true,lightDelays:fromIntro?[0,0,100,200]:[],buttonsNeverMove:true
       })));
       const sleighMotion=await page.evaluate(()=>{
         const test=document.createElement('div');
         const c=JSON.parse(document.querySelector('#santa-voice-manifest').textContent).chapters[0];
         const at=(i,t)=>{
           const [,line,scene,pose]=data[0][i];
           test.innerHTML=draw(scene,pose,!!line,0);
           const frame=bindFlightFrame(test,c,0,i);
           frame(t);
           const x=sel=>test.querySelector(sel).transform.baseVal.getItem(0).matrix.e;
           return {sleigh:x('[data-flight-rig]'),cloud:x('[data-flight-layer="clouds"]'),near:x('[data-flight-layer="near"]'),
             gifts:[...test.querySelectorAll('[data-flight-gift]')].map(e=>e.transform.baseVal.getItem(0).matrix.e),
             pendant:test.querySelector('[data-flight-pendant]').getAttribute('transform')};
         };
         const storm=c.shots[3].start,lost=c.shots[4].start;
         return [at(2,c.shots[2].start+.2),at(2,storm),at(3,storm),at(3,lost),at(4,lost),at(4,lost+2.6)];
       });
       const [takeoff,calmEnd,gust,gustEnd,spill,spread]=sleighMotion;
       assert.deepEqual([gust.sleigh,gust.cloud,gust.near,gust.pendant],[calmEnd.sleigh,calmEnd.cloud,calmEnd.near,calmEnd.pendant],'gust must not reset flight');
       assert.deepEqual([spill.sleigh,spill.cloud,spill.near,spill.pendant],[gustEnd.sleigh,gustEnd.cloud,gustEnd.near,gustEnd.pendant],'gift shot must share the same flight clock');
       assert(calmEnd.sleigh-takeoff.sleigh>25&&takeoff.near-calmEnd.near>takeoff.cloud-calmEnd.cloud,'foreground moves faster than cloud');
       assert.equal(spread.gifts.length,3);
       assert(spread.gifts[0]<spill.gifts[0]&&spread.gifts[1]>spill.gifts[1]+100&&spread.gifts[2]>spread.gifts[1],'parcels fly out of the sleigh');
       const goodbyeFlight=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           const render=(scene,pose,part)=>{host.innerHTML=draw(scene,pose,true,part);return host.querySelector('[data-farewell-sky]');};
           const scoped=[render('sleigh','bag',0),render('forestFlight','bag',3),render('party','heart',4)].every(e=>!e);
           const art=render('sleigh','wave',4),rig=host.querySelector('[data-farewell-rig]'),wake=art.querySelector('[data-farewell-wake]'),rider=rig.querySelector('[data-farewell-rider]');
           const ch=JSON.parse(document.querySelector('#santa-voice-manifest').textContent).chapters[4],f=bindFlightFrame(host,ch,4,7);
           const rounded=n=>Math.round(n*10000)/10000;
           const state=t=>{f(t);const m=rig.ownerSVGElement.getScreenCTM().inverse().multiply(rig.getScreenCTM());return {
             z:rounded(m.a),x:rounded(m.e),y:rounded(m.f),connected:rig.getAttribute('transform')===wake.getAttribute('transform'),
             drawn:Number(wake.querySelector('[data-farewell-stream]').getAttribute('stroke-dashoffset')),note:rig.querySelectorAll('.talk').length};};
           const start=state(ch.shots[7].start),mid=state(ch.shots[7].start+4),end=state(ch.duration),back=state(ch.shots[7].start);
           return {scoped,riding:!!rider?.querySelector(".talk")&&rider.getAttribute("transform")==="translate(155 -46) scale(.94)",start,cut:mid.z<.91&&mid.z>.68&&mid.x>start.x&&mid.y<start.y,end,back};
         }finally{host.remove();}
       });
       assert(goodbyeFlight.scoped&&goodbyeFlight.riding&&goodbyeFlight.cut);
       assert.deepEqual(goodbyeFlight.start,{z:1,x:107,y:-17,connected:true,drawn:.79,note:1});
       assert(Math.abs(goodbyeFlight.end.z-.68)<.0001&&goodbyeFlight.end.x-goodbyeFlight.start.x>200&&goodbyeFlight.start.y-goodbyeFlight.end.y>30);
       assert.equal(goodbyeFlight.end.connected,true);assert.equal(goodbyeFlight.end.drawn,0);
       assert.deepEqual(goodbyeFlight.back,goodbyeFlight.start,'the same MP3 time reproduces the same farewell frame');
       const flightStudy=await page.evaluate(()=>{
         const host=document.createElement('div');
         host.innerHTML=draw('forestFlight','bag',true,3);
         const rider=host.querySelector('[data-forest-rider]'),web=host.querySelector('[data-forest-landmark]');
         const ground=document.createElement('div');ground.innerHTML=parkReference();
         const ropePaths=node=>[...node.querySelectorAll('path')].map(p=>p.getAttribute('d')).join('|');
         const forest={one:host.querySelectorAll('[data-flight-rig] .talk').length===1,
           riding:!!rider?.querySelector('.talk')&&!!rider.nextElementSibling,
           onGround:!!web?.closest('[data-flight-layer="near"]'),sameStructure:!!web&&ropePaths(web)===ropePaths(ground.querySelector('.park-landmark > g'))};
         return [forest,...['sleigh','storm','lost'].map(scene=>{
           host.innerHTML=draw(scene,'bag',true,0);
           return !host.querySelector('[data-forest-rider],[data-forest-landmark]')&&host.querySelectorAll('.talk').length===1;
         })];
       });
       assert.deepEqual(flightStudy,[{one:true,riding:true,onGround:true,sameStructure:true},true,true,true]);
       const homeClue=await page.evaluate(()=>{
         const host=document.createElement('div');
         host.innerHTML=draw('house','point',true,2);
         const home=host.querySelector('[data-rabbit-home]'),windowShade=home?.querySelector('.home-rabbit-shadow');
         const house={window:windowShade?.parentElement.getAttribute('clip-path'),paw:home?.querySelectorAll('[data-home-paw]').length};
         return [house,...['night','ears','castle'].map(scene=>{
           host.innerHTML=draw(scene,'point',true,2);
           return !host.querySelector('[data-rabbit-home],.home-rabbit-shadow,[data-home-paw]');
         })];
       });
       assert.deepEqual(homeClue,[{window:'url(#homeGlass)',paw:6},true,true,true]);
       const mapSketch=await page.evaluate(()=>{
         const a=document.createElement('div'),b=document.createElement('div');
         a.innerHTML=draw('map','book',true,3);b.innerHTML=parkReference();
         const paths=e=>[...e.querySelectorAll('path')].map(p=>p.getAttribute('d'));
         return {linked:JSON.stringify(paths(a.querySelector('[data-map-landmark]')))===JSON.stringify(paths(b.querySelector('.park-landmark > g'))),
                 route:a.querySelector('[data-clue="map"] .clue-map-route')?.getAttribute('pathLength')};
       });
       assert.deepEqual(mapSketch,{linked:true,route:'1'});
       const parkMapPassage=await page.evaluate(()=>{
         const host=document.createElement('div');
         host.style.cssText='position:fixed;width:320px;visibility:hidden';
         document.body.append(host);
         try{
           host.innerHTML=draw('map','book',true,3);
           const paper=host.querySelector('[data-clue="map"]'),ink=paper.querySelector('.clue-map').innerHTML;
           const placement=paper.getAttribute('transform');
           host.innerHTML=draw('clue','idle',false,3);
           const passage=host.querySelector('[data-park-map-unfold]'),page=passage.querySelector('.park-map-page');
           const at=ms=>{
             for(const a of [passage.getAnimations()[0],page.getAnimations()[0]]){a.pause();a.currentTime=ms;}
             const rect=page.getBoundingClientRect();
             return {opacity:Number(getComputedStyle(passage).opacity),center:rect.x+rect.width/2,width:rect.width};
           };
           const start=at(0),middle=at(390),end=at(1040);
           const pulled=middle.center<start.center&&end.center<middle.center&&middle.width>start.width;
           const noReinking=page.querySelector('.clue-map-route').getAnimations().length===0;
           const decorative=passage.getAttribute('aria-hidden')==='true'&&passage.getAttribute('pointer-events')==='none';
           const linked=page.innerHTML===ink&&page.parentElement.getAttribute('transform')===placement;
           passage.remove();
           const target=document.createElement('div');target.innerHTML=parkReference();
           const unchanged=host.querySelector('svg').innerHTML===target.querySelector('svg').innerHTML;
           const isolated=[['clue','think',true,3],['clue','walk',true,3],['clue','wave',true,3],['clue','idle',false,2]].every(args=>draw(...args)===parkReference());
           return {linked,unchanged,isolated,decorative,pulled,noReinking,from:start.opacity,between:middle.opacity>0&&middle.opacity<1,to:end.opacity};
         }finally{host.remove();}
       });
       assert.deepEqual(parkMapPassage,{linked:true,unchanged:true,isolated:true,decorative:true,pulled:true,noReinking:true,from:1,between:true,to:0});
       const rewardCue=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;visibility:hidden';document.body.append(test);
         const read=(earned,reveal)=>{
           const completed=earned.every(Boolean);
           test.innerHTML=finaleTrail(earned,completed,reveal);
           const svg=test.querySelector('[data-finale-path]');
           const animations=svg.getAnimations({subtree:true});
           return {flags:[...svg.querySelectorAll('[data-earned]')].map(e=>+e.dataset.earned),links:svg.querySelectorAll('.finale-spark-line').length,
             disabled:test.querySelector('#ending').disabled,decorative:svg.getAttribute('aria-hidden')==='true',
             moving:animations.length,end:Math.max(0,...animations.map(a=>a.effect.getComputedTiming().endTime))};
         };
         try{return [read([false,false,false],false),read([true,false,true],false),read([true,true,true],true),read([true,true,true],false)];}
         finally{test.remove();}
       });
       assert.deepEqual(rewardCue.map(({flags,links,disabled,moving,decorative})=>[flags,links,disabled,moving,decorative]),[
         [[0,0,0],0,true,0,true],[[1,0,1],2,true,0,true],[[1,1,1],3,false,7,true],[[1,1,1],3,false,0,true]
       ]);
       assert(rewardCue[2].end>800&&rewardCue[2].end<=1150,'one short finale cue; no continuous motion');
       const receipt=await page.evaluate(()=>{
         const original=state.done;
         const examine=(done,newPart)=>{
           state.done=done;menu(newPart);
           const cards=[...screen.querySelectorAll('[data-part]')];
           return {stamps:cards.filter(x=>x.querySelector('[data-collection-receipt]')).map(x=>+x.dataset.part),
             fresh:cards.filter(x=>x.querySelector('[data-receipt-fresh]')).map(x=>+x.dataset.part),
             labels:cards.map(x=>x.querySelector('.status').textContent),focus:document.activeElement.dataset.part??document.activeElement.id,
             locked:$('ending').disabled,finale:$('ending').closest('[data-finale-stage]').classList.contains('finale-celebrate')};
         };
         try{return [examine([],0),examine([2],2),examine([2],0),examine([2,1],1),examine([2,1,3],3)];}
         finally{state.done=original;cover();}
       });
       assert.deepEqual(receipt.map(r=>r.stamps),[[],[2],[2],[1,2],[1,2,3]]);
       assert.deepEqual(receipt.map(r=>r.fresh),[[],[2],[],[1],[]]);
       assert.equal(receipt[1].focus,'2');assert.equal(receipt[3].focus,'1');assert.equal(receipt[4].focus,'ending');
       assert.deepEqual(receipt[1].labels,['打開魔法信','已找到禮物','打開魔法信']);
       assert.deepEqual(receipt.map(r=>[r.locked,r.finale]),[[true,false],[true,false],[true,false],[true,false],[false,true]]);
       const rewardRoom=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(test);
         try{
           return [['party','cheer'],['threeGifts','gift'],['recap','point']].map(([scene,pose])=>{
             test.innerHTML=draw(scene,pose,true,4);
             const hall=test.querySelector('[data-reward-hall]'),groups=[...hall.querySelectorAll('[data-reward-podium]')];
             const motions=hall.getAnimations({subtree:true});motions.forEach(a=>{a.pause();a.currentTime=0;});
             const icons=[...hall.querySelectorAll('[data-reward-object]')];
             const opacity=()=>icons.map(e=>+getComputedStyle(e).opacity);
             const begin=opacity();
             const sameGift=groups.map(g=>g.querySelector('.reward-arrive,.reward-yield')?.innerHTML??null);
             motions.forEach(a=>a.finish());
             return {beat:hall.dataset.rewardHall,pos:groups.map(g=>g.getAttribute('transform')),sameGift,
               marks:icons.map(e=>e.dataset.rewardObject),motion:motions.length,begin,end:opacity(),
               interval:Math.max(0,...motions.map(a=>a.effect.getComputedTiming().endTime))};
           });
         }finally{test.remove();}
       });
       const [settle,present,recall]=rewardRoom;
       assert.deepEqual([settle.beat,present.beat,recall.beat],['arrival','gifts','recap']);
       assert.deepEqual(settle.pos,present.pos);assert.deepEqual(recall.pos,present.pos);
       assert.deepEqual(present.sameGift,recall.sameGift,'same three gifts start the next cut at the same spots');
       assert.deepEqual([settle.marks,present.marks,recall.marks],[[],['gift','gift','gift'],['door','ears','web']]);
       assert.deepEqual([settle.motion,present.motion,recall.motion],[0,3,6]);
       for(const beat of [present,recall]){
         assert.deepEqual(beat.begin,[0,0,0]);assert.deepEqual(beat.end,[1,1,1]);assert(beat.interval<=1100);
       }
       const groveCut=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         const sample=(scene,pose)=>{
           host.innerHTML=draw(scene,pose,true,2);
           const svg=host.querySelector('svg'),grove=svg.querySelector('[data-grove-frame]');
           const leaves=[grove.querySelector('[data-grove-entry-left]'),grove.querySelector('[data-grove-entry-right]')];
           const marks=()=>leaves.map(e=>new DOMMatrix(getComputedStyle(e).transform).e);
           const animations=leaves.flatMap(e=>e.getAnimations());
           animations.forEach(a=>{a.pause();a.currentTime=0;});
           const start=marks();
           animations.forEach(a=>{a.currentTime=1600;});
           return {from:start,to:marks(),landscape:svg.firstElementChild.innerHTML,hedge:svg.querySelector('[data-rabbit-root-set]').innerHTML,
             anchor:svg.querySelector('[data-grove-actor]').getAttribute('transform'),ears:svg.querySelectorAll('[data-clue="rabbit"]').length};
         };
         try{return [sample('forest','shock'),sample('ears','search'),sample('ears','cheer')];}
         finally{host.remove();}
       });
       assert.deepEqual(groveCut[0].from,[76,106]);assert.deepEqual(groveCut[0].to,[0,0]);
       for(const shot of groveCut.slice(1)){
         assert.equal(shot.landscape,groveCut[0].landscape);assert.equal(shot.hedge,groveCut[0].hedge);
         assert.equal(shot.anchor,groveCut[0].anchor);assert.deepEqual(shot.from,groveCut[0].to);
       }
       assert.deepEqual(groveCut.map(x=>x.ears),[0,1,1],'the visual bridge must not reveal the animal before the spoken clue');
       const rabbitClue=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;visibility:hidden;width:320px';document.body.append(test);
         const inspect=(pose,times)=>{
           test.innerHTML=draw('ears',pose,true,2);
           const scene=test.querySelector('[data-rabbit-hollow]'),outer=scene.querySelector('[data-clue="rabbit"]'),ears=outer.firstElementChild;
           const anim=ears.getAnimations()[0];anim.pause();
           const points=times.map(t=>{anim.currentTime=t;const m=new DOMMatrix(getComputedStyle(ears).transform);return [Math.round(m.e),Math.round(m.f)];});
           return {mode:scene.dataset.rabbitHollow,anchor:outer.getAttribute('transform'),roots:scene.querySelector('[data-rabbit-root-set]').innerHTML,
             points,motion:scene.getAnimations({subtree:true}).length,duration:anim.effect.getComputedTiming().endTime};
         };
         try{return [inspect('search',[0,1220]),inspect('cheer',[0,395,1065,1750])];}
         finally{test.remove();}
       });
       const [quietRabbit,jumpingRabbit]=rabbitClue;
       assert.equal(quietRabbit.anchor,jumpingRabbit.anchor);assert.equal(quietRabbit.roots,jumpingRabbit.roots);
       assert.deepEqual([quietRabbit.mode,jumpingRabbit.mode],['listen','hop']);
       assert.deepEqual(quietRabbit.points,[[0,0],[0,0]]);
       assert.deepEqual(jumpingRabbit.points[0],[0,0]);assert.deepEqual(jumpingRabbit.points[3],[88,0]);
       assert(jumpingRabbit.points[1][1]<-35&&jumpingRabbit.points[2][1]<-24&&jumpingRabbit.points[2][0]>jumpingRabbit.points[1][0]+25);
       assert.equal(jumpingRabbit.motion,5);assert(jumpingRabbit.duration<1800);
       const finalPicture=await page.evaluate(()=>{
         // Check the actual final-picture function without shortening or re-recording audio.
         const stage=document.createElement('div');stage.className="stage";stage.style.cssText="position:fixed;width:320px;visibility:hidden";
         stage.innerHTML='<div id="visual"><svg><g data-flight-rig><g class="blink"></g></g></svg></div><div class="subtitle">farewell caption</div>';
         const original=stage.querySelector('[data-flight-rig]'),panel=document.createElement('div');panel.className="end";document.body.append(stage,panel);
         try{
           closeFarewell(stage,panel);
           const btn=panel.querySelector('button'),title=panel.querySelector('h2');
           const card=panel.firstElementChild,anim=card.getAnimations()[0];
           const ornament=getComputedStyle(panel,'::after');
           return {same:stage.querySelector('[data-flight-rig]')===original,inside:panel.parentElement===stage,
             screenTitle:title.textContent,back:btn.textContent,caption:stage.querySelector(".subtitle").getAttribute("aria-hidden"),
             frozen:getComputedStyle(original.querySelector('.blink')).animationPlayState,
             usable:typeof btn.onclick==='function',frame:ornament.animationName,cardDuration:anim.effect.getComputedTiming().endTime};
         }finally{panel.remove();stage.remove();}
       });
       assert.deepEqual(finalPicture,{same:true,inside:true,screenTitle:"聖誕快樂！",back:"返回魔法信",caption:"true",frozen:"paused",usable:true,frame:"farewell-dusk",cardDuration:730});
       // Audio cuts redraw the SVG. The next shot must begin where the flap/letter just ended.
       const seams=await page.evaluate(()=>{
         const test=document.createElement('div');test.setAttribute('aria-hidden','true');
         test.style.cssText='position:fixed;width:320px;pointer-events:none;visibility:hidden';document.body.append(test);
         const pose=(scene,n,end)=>{
           test.innerHTML=draw(scene,'idle',false,n);
           const mail=test.querySelector('.mail'),sheet=mail.querySelector('.mail-sheet'),flap=mail.querySelector('.mail-inner-flap');
           for(const a of mail.getAnimations({subtree:true})){a.pause();if(end)a.finish();else a.currentTime=0;}
           const matrix=e=>new DOMMatrix(getComputedStyle(e).transform);
           return [matrix(sheet).f,matrix(flap).d,mail.querySelector('.mail-face')!==null];
         };
         try{return [1,2,3].map(n=>[pose('letterOpen',n,true),pose('letterPaper',n,false),pose('letterPaper',n,true)]);}
         finally{test.remove();}
       });
       for(const [peek,cut,pull] of seams){
         assert.equal(peek[0],-13);assert.deepEqual(cut,[peek[0],peek[1],false]);
         assert(cut[1]<0&&pull[0]<cut[0],'already-open letter must rise rather than reseal');
       }
       // Position and motion must use separate SVG elements. Transforms on
       // the motion layer may change only local coordinates, not placement.
       const cluePositions=await page.evaluate(()=>{
         const test=document.createElement('div');
         test.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(test);
         try{
           return [['ears',2],['map',3]].map(([scene,part])=>{
             test.innerHTML=draw(scene,'idle',false,part);
             return [...test.querySelectorAll('[data-clue]')].map(e=>{
               const read=()=>{const m=e.ownerSVGElement.getCTM().inverse().multiply(e.getCTM());return [Math.round(m.e),Math.round(m.f)];};
               const local=e.firstElementChild,animation=local.getAnimations()[0];
               if(!animation)throw new Error('clue motion missing');
               animation.pause();animation.currentTime=0;
               const before=read(),start=getComputedStyle(local).transform;
               animation.currentTime=430;
               return [before,read(),start!==getComputedStyle(local).transform];
             });
           });
         }finally{test.remove();}
       });
       assert.deepEqual(cluePositions,[
         [[[580,235],[580,235],true]],
         // Raised intentionally so the larger map stays clear of two caption lines.
         [[[459,70],[459,70],true]]
       ]);
       const climbers=await page.evaluate(()=>{
         const host=document.createElement('div');
         host.innerHTML=draw('webKids','cheer',true,3);
         const c=JSON.parse(document.getElementById('santa-voice-manifest').textContent).chapters[3];
         const index=data[3].findIndex(shot=>shot[2]==='webKids'),start=c.shots[index].start;
         const frame=bindFlightFrame(host,c,3,index),nodes=[...host.querySelectorAll('[data-climber]')];
         const read=time=>{
           frame(start+time);
           return nodes.map((n,i)=>{
             const pose=parkClimbPose(parkClimbers[i],time),contacts=[...n.querySelectorAll('[data-climb-contact]')];
             return [n.querySelector('[data-climber-body]').getAttribute('transform'),contacts.every((el,j)=>{
               const [x,y]=pose.ends[j].map(v=>v.toFixed(2));
               const strand=parkClimbers[i].level+(j<2?0:3);
               const visible=[...host.querySelectorAll('.park-landmark path[stroke="#a33e48"]')][strand];
               const coords=el.getAttribute('transform');
               // Sample the actual painted strand, not a separate copy of its control points.
               const length=visible.getTotalLength();
               let closest=Infinity;
               for(let t=0;t<=250;t++){const p=visible.getPointAtLength(length*t/250);closest=Math.min(closest,Math.hypot(p.x-x,p.y-y));}
               return coords==='translate('+x+' '+y+')'&&closest<1.35;
             })];
           });
         };
         const a=read(0),b=read(.48),hold=read(.48);
         return {sameFrame:host.querySelector('[data-park-climbers]').getAttribute('transform')===host.querySelector('[data-park-frame]').getAttribute('transform'),a,b,hold};
       });
       assert.equal(climbers.a.length,3);assert(climbers.sameFrame);
       assert(climbers.a.every((x,i)=>x[1]&&climbers.b[i][1]&&x[0]!==climbers.b[i][0]),'each climber changes weight without losing the actual rope');
       assert.deepEqual(climbers.hold,climbers.b,'paused story time holds all contacts');
       const liftHall=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         const inspect=(scene,pose)=>{
           host.innerHTML=draw(scene,pose,true,1);
           const hall=host.querySelector('[data-elevator-hall]'),lift=host.querySelector('[data-lift]');
           if(!hall)return null;
           const light=hall.querySelector('[data-hall-beam]'),animation=light.getAnimations()[0];
           if(animation){animation.pause();animation.currentTime=0;}
           const entry=Number(getComputedStyle(light).opacity);
           if(animation)animation.currentTime=1360;
           return {art:hall.innerHTML,entry,settled:Number(getComputedStyle(light).opacity),anchor:lift.getAttribute('transform'),label:lift.querySelectorAll('.lift-lamp').length};
         };
         try{return ['cloud','lock','lift','up'].map((scene,i)=>inspect(scene,['shock','think','point','cheer'][i]));}finally{host.remove();}
       });
       assert.deepEqual(liftHall.slice(0,2),[null,null],'the hallway must not enter the lock exterior');
       const [waitingHall,travellingHall]=liftHall.slice(2);
       assert.deepEqual({...waitingHall,entry:.92},travellingHall);
       assert.deepEqual([waitingHall.entry,waitingHall.settled,waitingHall.anchor,waitingHall.label],[.24,.92,'translate(513 54)',3]);
       const hallGuide=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           const read=(scene,pose)=>{
             host.innerHTML=draw(scene,pose,true,1);
             const actor=host.querySelector('[data-hall-guide]');
             if(!actor)return null;
             // CSSOM may omit an SVG presentation attribute from its reported transform.
             // Measure the painted placement in the scene's coordinates across engines.
             const m=actor.ownerSVGElement.getScreenCTM().inverse().multiply(actor.getScreenCTM());
             const anchor=[m.a,m.b,m.c,m.d,m.e,m.f].map(n=>Math.round(n*1000)/1000||0);
             return {anchor,authored:actor.getAttribute('transform'),mouth:!!actor.querySelector('.talk'),
               cabin:host.querySelector('[data-lift]').getAttribute('transform')};
           };
           return {portrait:matchMedia('(max-width:650px) and (orientation:portrait)').matches,shots:[read('lock','think'),read('lift','point'),read('up','cheer'),read('cloud','search')]};
         }finally{host.remove();}
       });
       const guide={anchor:hallGuide.portrait?[1.04,0,0,1.04,69,153]:[1.12,0,0,1.12,80,220],
         authored:'translate(80 220) scale(1.12)',mouth:true,cabin:'translate(513 54)'};
       assert.deepEqual(hallGuide.shots,[null,guide,guide,null],'narrow portrait composition stays on both lift shots only');
       const captionDock=await page.evaluate(()=>{
         if(!matchMedia('(orientation:landscape) and (max-height:500px)').matches)return null;
         const host=document.createElement('div');host.style.cssText='position:fixed;width:calc(100vw - 12px);visibility:hidden';
         host.innerHTML='<div id="stage" class="stage"><div id="visual" style="width:100%;height:100%"></div><div id="sub" class="subtitle"></div></div>';
         document.body.append(host);
         const [stage,visual,subtitle]=['#stage','#visual','#sub'].map(sel=>host.querySelector(sel));
         const measure=(scene)=>{
           const [,line,,pose]=data[1].find(shot=>shot[2]===scene);
           visual.innerHTML=draw(scene,pose,true,1);subtitle.textContent=line;
           const art=visual.getBoundingClientRect(),image=visual.querySelector('svg').getBoundingClientRect();
           const caption=subtitle.getBoundingClientRect(),mouth=visual.querySelector('.talk').getBoundingClientRect();
           return {artHeight:art.height,imageDeviation:Math.abs(art.height-image.height),seam:caption.top-art.bottom,
             mouthGap:caption.top-mouth.bottom,subFits:caption.bottom<=stage.getBoundingClientRect().bottom+1,
             font:parseFloat(getComputedStyle(subtitle).fontSize)};
         };
         try{
           const wait=measure('lift'),move=measure('up');
           subtitle.textContent='';
           return {wait,move,empty:visual.getBoundingClientRect().height};
         }finally{host.remove();}
       });
       if(captionDock){
         const {wait,move,empty}=captionDock;
         for(const shot of [wait,move]){
           assert(shot.artHeight>90&&shot.imageDeviation<1&&Math.abs(shot.seam)<1,'picture fits its own strip above the caption');
           assert(shot.mouthGap>8&&shot.subFits&&shot.font>=15,'landscape captions do not hide the speaker or shrink to unreadable text');
         }
         assert(Math.abs(wait.artHeight-move.artHeight)<1&&Math.abs(wait.artHeight-empty)<1,'one, two or no lines do not resize the camera');
       }
       const trip=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(test);
         try{
           test.innerHTML=draw('lift','point',false,1);
           const y=e=>new DOMMatrix(getComputedStyle(e).transform).f,waiting=y(test.querySelector('.lift-cabin'));
           test.innerHTML=draw('up','cheer',false,1);
           const cabin=test.querySelector('.lift-cabin'),a=cabin.getAnimations()[0];
           const motions=test.querySelector('[data-lift]').getAnimations({subtree:true});
           for(const motion of motions){motion.pause();motion.currentTime=0;}
           const from=y(cabin),length=a.effect.getTiming().duration;
           for(const motion of motions)motion.finish();
           const top=Number(getComputedStyle(test.querySelector('.lift-top')).opacity);
           const shots=JSON.parse(document.querySelector('#santa-voice-manifest').textContent).chapters[1].shots;
           return {waiting,from,length,to:y(cabin),top,shot:1000*(shots[14].start-shots[13].start)};
         }finally{test.remove();}
       });
       assert.equal(trip.from,trip.waiting,'elevator cannot teleport across an audio cut');
       assert.equal(trip.to,0);assert.equal(trip.top,1);
       assert(trip.length<=trip.shot-500,'arrival must be visible before the next audio cut');
       const tribute=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           return [['recap','point'],['party','thumb'],['award','book'],['award','cheer'],['party','heart']].map(([scene,pose])=>{
             host.innerHTML=draw(scene,pose,true,4);
             const svg=host.querySelector('svg'),room=svg.querySelector('[data-celebration-room]');
             const stage=svg.querySelector('[data-tribute-stage]'),lamp=stage?.querySelector('[data-tribute-light]');
             const motion=lamp?.getAnimations()[0];
             if(motion){motion.pause();motion.currentTime=0;}
             const start=lamp?+getComputedStyle(lamp).opacity:null;
             if(motion)motion.currentTime=1200;
             return {room:room.innerHTML,stage:stage?.innerHTML??null,actor:svg.lastElementChild.getAttribute('transform'),
               title:svg.querySelector('.award-title')?.textContent??null,start,end:lamp?+getComputedStyle(lamp).opacity:null};
           });
         }finally{host.remove();}
       });
       assert(tribute.every(x=>x.room===tribute[0].room&&x.actor===tribute[0].actor),'recap and award use the same room and character anchor');
       assert.equal(tribute[0].stage,null);
       assert(tribute.slice(1).every(x=>x.stage===tribute[1].stage&&x.end===.84),'all presentation shots keep the same stage and its settled light');
       assert.deepEqual(tribute.map(x=>x.start),[null,.22,.84,.84,.84]);
       assert.deepEqual(tribute.map(x=>x.title),[null,null,null,'聖誕小勇士',null]);
       const award=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(test);
         try{
           test.innerHTML=draw('award','book',false,4);
           const intro=test.querySelector('[data-award]'),before=intro.getAttribute('transform'),card=intro.querySelector('.award-card');
           const introAnimation=card.getAnimations()[0],introLength=introAnimation.effect.getTiming().duration;
           introAnimation.finish();
           const sameCard=e=>e.querySelector('rect').outerHTML;
           const shownEarly=!!intro.querySelector('.award-title,.award-seal'),base=sameCard(intro);
           test.innerHTML=draw('award','cheer',true,4);
           const reveal=test.querySelector('[data-award]'),title=reveal.querySelector('.award-title'),seal=reveal.querySelector('.award-seal');
           const animations=[...title.getAnimations(),...seal.getAnimations()];
           const revealLength=Math.max(...animations.map(a=>a.effect.getComputedTiming().endTime));
           for(const motion of animations){motion.pause();motion.currentTime=0;}
           const visible=e=>Number(getComputedStyle(e).opacity);
           const beforeTop=[visible(title),visible(seal)];
           for(const motion of animations)motion.finish();
           const shots=JSON.parse(document.querySelector('#santa-voice-manifest').textContent).chapters[4].shots;
           return {words:title.textContent,same:reveal.getAttribute('transform')===before&&sameCard(reveal)===base,
             endingBadge:titles[4],shownEarly,beforeTop,settled:[visible(title),visible(seal)],staticCard:reveal.querySelector('.award-card').getAnimations().length===0,
             introFits:introLength<1000*(shots[5].start-shots[4].start),
             revealFits:revealLength<1000*(shots[6].start-shots[5].start)};
         }finally{test.remove();}
       });
       assert.deepEqual(award,{words:"聖誕小勇士",same:true,endingBadge:"冒險結局",shownEarly:false,beforeTop:[0,0],settled:[1,1],staticCard:true,introFits:true,revealFits:true});
       const keepsake=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           host.innerHTML=draw('award','cheer',true,4);
           const paper=host.querySelector('[data-award] .award-card rect').outerHTML,seal=host.querySelector('.award-seal').innerHTML;
           host.innerHTML=draw('party','heart',true,4);
           const prop=host.querySelector('[data-award-keepsake]'),folio=prop.querySelector('.keepsake-folio'),face=prop.querySelector('[data-keepsake-face]');
           const motion=folio.getAnimations()[0];
           motion.pause();motion.currentTime=0;const a=face.getBoundingClientRect();
           motion.currentTime=920;const b=face.getBoundingClientRect();
           const from=folio.getScreenCTM();
           const copies=prop.querySelector('[data-keepsake-seal]').innerHTML===seal&&folio.querySelector('rect').outerHTML===paper;
           const matches=prop.getAttribute('aria-hidden')==='true'&&prop.getAttribute('pointer-events')==='none'&&prop.querySelectorAll('text').length===0;
           const scoped=[['award','cheer',4],['party','thumb',4],['party','heart',2],['sleigh','wave',4]].every(x=>!draw(x[0],x[1],true,x[2]).includes('data-award-keepsake'));
           return {copies,matches,scoped,settles:b.width<a.width*.72&&b.left>a.left&&b.top>a.top,finalScale:from.a>0};
         }finally{host.remove();}
       });
       assert.deepEqual(keepsake,{copies:true,matches:true,scoped:true,settles:true,finalScale:true});
       const climb=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(test);
         try{
           test.innerHTML=draw('stairs','walk',true,1);
           const actor=test.querySelector('.stair-actor'),a=actor.getAnimations()[0],length=a.effect.getTiming().duration;
           const xy=()=>{const m=new DOMMatrix(getComputedStyle(actor).transform);return [m.e,m.f];};
           a.pause();a.currentTime=0;const initial=xy();a.finish();
           const shots=JSON.parse(document.querySelector('#santa-voice-manifest').textContent).chapters[1].shots;
           return {initial,arrival:xy(),treads:test.querySelectorAll('.stair-tread').length,
             fits:length<=1000*(shots[6].start-shots[5].start)-500,caption:data[4][5][1]};
         }finally{test.remove();}
       });
       assert.deepEqual(climb,{initial:[0,0],arrival:[396,-156],treads:7,fits:true,caption:"聖誕小勇士！"});
       const stairLayers=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           host.innerHTML=draw('stairs','walk',true,1);
           const layer=host.querySelector('[data-stair-air]'),treads=host.querySelector('[data-stairs]');
           const read=()=>['.stair-air-far','.stair-air-near'].map(s=>layer.querySelector(s).getScreenCTM().e);
           const motions=layer.getAnimations({subtree:true});
           for(const m of motions){m.pause();m.currentTime=0;}
           const before=read();
           for(const m of motions)m.currentTime=2600;
           const after=read();
           const known=document.createElement('div');known.innerHTML=svg(stairScene(true));
           const sameTreads=treads.outerHTML===known.querySelector('[data-stairs]').outerHTML;
           const attached=treads.previousElementSibling===layer&&layer.querySelectorAll('[data-stair-spine]').length===1;
           const safe=layer.getAttribute('aria-hidden')==='true'&&layer.getAttribute('pointer-events')==='none'&&!layer.querySelector('text');
           const scoped=[['stairs','walk',2],['cloud','shock',1],['door','search',1],['lift','walk',1],['up','cheer',1]].every(args=>!draw(args[0],args[1],true,args[2]).includes('data-stair-air'));
           return {motion:motions.length,opposite:after[0]>before[0]&&after[1]<before[1],sameTreads,attached,safe,scoped};
         }finally{host.remove();}
       });
       assert.deepEqual(stairLayers,{motion:2,opposite:true,sameTreads:true,attached:true,safe:true,scoped:true});
       const skyGift=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(test);
         try{
           test.innerHTML=draw('cloud','shock',true,1);
           const arrival=test.querySelector('[data-sky-gift]'),parcel=arrival.querySelector('.sky-parcel'),a=parcel.getAnimations()[0];
           const read=()=>{const m=new DOMMatrix(getComputedStyle(parcel).transform);return [m.e,Number(getComputedStyle(parcel).opacity)];};
           a.pause();a.currentTime=0;const glide=read();a.finish();
           const finish=read(),anchor=arrival.getAttribute('transform'),width=parcel.getBBox().width;
           const sameArt=parcel.innerHTML,length=a.effect.getTiming().duration;
           test.innerHTML=draw('cloud','search',true,1);
           const parked=test.querySelector('[data-sky-gift]'),hold=parked.querySelector('.sky-parcel');
           const shots=JSON.parse(document.querySelector('#santa-voice-manifest').textContent).chapters[1].shots;
           return {entering:glide[0]<-100,opaque:glide[1]===1&&finish[1]===1&&Number(getComputedStyle(hold).opacity)===1,
             settled:finish[0]===0,large:width>150,continued:parked.getAttribute('transform')===anchor&&hold.innerHTML===sameArt,
             staticReturn:hold.getAnimations().length===0,fits:length<=1000*(shots[5].start-shots[4].start)-1000};
         }finally{test.remove();}
       });
       assert.deepEqual(skyGift,{entering:true,opaque:true,settled:true,large:true,continued:true,staticReturn:true,fits:true});
       const roofExit=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           const render=(scene,pose,part)=>{host.innerHTML=draw(scene,pose,true,part);return host.querySelector('[data-rooftop-landing]');};
           const scoped=[render('cloud','shock',1),render('up','cheer',1),render('cloud','search',2)].every(e=>!e);
           const roof=render('cloud','search',1),effects=roof.querySelector('[data-rooftop-air]').getAnimations({subtree:true});
           const asset=host.querySelector('.sky-parcel'),guide=host.querySelector('[data-rooftop-guide]');
           const starts=effects.map(a=>a.effect.getTiming().delay),ends=effects.map(a=>a.effect.getComputedTiming().endTime);
           const raw=JSON.parse(document.querySelector('#santa-voice-manifest').textContent).chapters[1];
           return {scoped,guide:guide.getAttribute('transform'),timing:ends.every(e=>e<1000*(raw.duration-raw.shots.at(-1).start)),starts,
             staticGift:asset.getAnimations().length,words:roof.querySelectorAll('text').length,
             safe:!roof.contains(asset),rail:roof.querySelectorAll('[data-rooftop-toplight]').length};
         }finally{host.remove();}
       });
       assert.deepEqual(roofExit,{scoped:true,guide:'translate(80 171) scale(1.12)',timing:true,starts:[0,130],staticGift:0,words:0,safe:true,rail:1});
       const codeClue=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(test);
         try{
           return [['door','search'],['lock','point'],['year','point'],['month','point'],['lock','think']].map(([scene,pose])=>{
             test.innerHTML=draw(scene,pose,true,1);
             const door=test.querySelector('[data-frost-door]'),plate=door.querySelector('.magic-door-plate');
             const group=[...plate.querySelectorAll('[data-lock-group]')];
             const shapes=group.map(src=>[src.querySelectorAll('[data-lock-slot]').length,src.querySelectorAll('.magic-door-focus').length]);
             const slots=group.map(g=>[...g.querySelectorAll('[data-lock-slot] rect')]);
             const gap=+slots[1][0].getAttribute('x')-(+slots[0].at(-1).getAttribute('x') + +slots[0].at(-1).getAttribute('width'));
             return {anchor:door.getAttribute('transform'),shapes,gap,plateAnimations:plate.getAnimations().length,
               hiddenAnswer:[...plate.querySelectorAll('[data-lock-slot]')].every(e=>e.textContent==='?')};
           });
         }finally{test.remove();}
       });
       const expectedClue=[{year:0,month:0,move:0},{year:0,month:0,move:1},{year:1,month:0,move:0},
                           {year:0,month:1,move:0},{year:0,month:0,move:0}].map(c=>({
         anchor:"translate(490 58)",shapes:[[4,c.year],[2,c.month]],gap:19,plateAnimations:c.move,hiddenAnswer:true
       }));
       assert.deepEqual(codeClue,expectedClue);
       const castleCues=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(test);
         try{
           let home=null;
           return ['search','point','walk','think'].map(pose=>{
             test.innerHTML=draw('castle',pose,true,2);
             const deck=test.querySelector('[data-castle]'),mark=deck.querySelector('[data-castle-focus]'),body=deck.querySelector('.castle-body');
             if(home===null)home=body.innerHTML;
             return {stable:home===body.innerHTML,anchor:deck.getAttribute('transform'),motion:body.getAnimations().length,
               focus:mark?.getAttribute('data-castle-focus')??null,focusAnchor:mark?.getAttribute('transform')??null,extraText:deck.querySelectorAll('text').length};
           });
         }finally{test.remove();}
       });
       assert.deepEqual(castleCues,[[1,null,null],[0,"roof","translate(182 61)"],[0,"side","translate(305 150)"],[0,"base","translate(178 226)"]]
         .map(([motion,focus,focusAnchor])=>({stable:true,anchor:"translate(466 71)",motion,focus,focusAnchor,extraText:0})));
       const rabbitRecall=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           const render=(scene,pose,part=2)=>{host.innerHTML=draw(scene,pose,true,part);return host.querySelector('[data-rabbit-memory]');};
           const scoped=[render('forest','shock'),render('house','point'),render('ears','search'),render('castle','search'),render('forest','wave'),render('forest','think',3)].every(e=>!e);
           const scene=render('forest','think'),cards=[...scene.querySelectorAll('[data-memory-part]')];
           const timelines=cards.map(e=>e.querySelector('.memory-tile').getAnimations()[0]);
           const view=t=>{timelines.forEach(a=>{a.pause();a.currentTime=t;});return cards.map(e=>Number(getComputedStyle(e.firstElementChild).opacity));};
           const before=view(280),after=view(1250);
           const dates=JSON.parse(document.querySelector('#santa-voice-manifest').textContent).chapters[2].shots;
           return {scoped,keys:cards.map(e=>e.dataset.memoryPart),staged:before[0]>before[1]&&before[1]>before[2],after,
             fits:timelines.every(a=>a.effect.getComputedTiming().endTime<=1000*(dates[9].start-dates[8].start)-800),
             plates:cards.every(e=>e.querySelector('[data-memory-face]')),text:scene.querySelectorAll('text').length};
         }finally{host.remove();}
       });
       assert.deepEqual(rabbitRecall,{scoped:true,keys:['ears','nose','tail'],staged:true,after:[1,1,1],fits:true,plates:true,text:0});
       const rabbitDeparture=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           const render=(scene,pose,part=2)=>{host.innerHTML=draw(scene,pose,true,part);return host.querySelector('[data-rabbit-departure]');};
           render('castle','think');
           const known=host.querySelector('[data-castle]');
           const expected=[known.getAttribute('transform'),known.querySelector('.castle-body').innerHTML];
           const only=[render('forest','shock'),render('forest','think'),render('forest','wave',3)].every(x=>!x);
           const shot=render('forest','wave'),castle=shot.querySelector('[data-castle]'),body=castle.querySelector('.castle-body');
           const guide=host.querySelector('[data-departure-guide]');
           const lights=[...shot.querySelectorAll('.departure-light')],animations=lights.map(e=>e.getAnimations()[0]);
           const sample=ms=>{animations.forEach(a=>{a.pause();a.currentTime=ms;});return lights.map(e=>Number(getComputedStyle(e).opacity));};
           const early=sample(500),reached=sample(1500);
           const nearToFar=lights.map(e=>e.parentElement).every((e,i,all)=>!i||e.getCTM().e>all[i-1].getCTM().e);
           return {only,guide:guide.getAttribute("transform"),stable:expected[0]===castle.getAttribute('transform')&&expected[1]===body.innerHTML,
             cues:castle.querySelectorAll('[data-castle-focus],text').length,replay:body.getAnimations().length,
             lights:lights.length,nearToFar,wave:early.every((n,i)=>!i||early[i-1]>n),reached,art:shot.querySelectorAll('[data-departure-path]').length};
         }finally{host.remove();}
       });
       assert.deepEqual(rabbitDeparture,{only:true,guide:"translate(80 171) scale(1.12)",stable:true,cues:0,replay:0,lights:4,nearToFar:true,wave:true,reached:[1,1,1,1],art:1});
       const rabbitSendoff=await page.evaluate(()=>{
         const root=document.createElement('div');root.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(root);
         try{
           root.innerHTML='<div class="end"></div><div class="fixture"></div>';
           const visual=root.querySelector('.fixture'),panel=root.querySelector('.end');
           visual.innerHTML=draw('forest','wave',true,2);
           const frame=visual.querySelector('svg'),before=frame.innerHTML,firstLantern=frame.querySelector('.departure-light').innerHTML;
           panel.innerHTML=prepareRabbitSendoff(visual,panel);
           const badge=panel.querySelector('[data-fairy-claim]'),glow=badge.querySelector('.sendoff-halo'),motion=glow.getAnimations()[0];
           const sample=ms=>{motion.pause();motion.currentTime=ms;return Number(getComputedStyle(glow).opacity);};
           return {sceneStayed:frame===visual.querySelector('svg')&&frame.innerHTML===before,marked:frame.hasAttribute('data-fairy-sendoff'),
             panel:panel.classList.contains('fairy-landing'),sameLantern:firstLantern.endsWith(badge.querySelector('g').innerHTML),
             decorative:badge.getAttribute('aria-hidden')==='true'&&badge.getAttribute('focusable')==='false',
             early:sample(0),settled:sample(760)};
         }finally{root.remove();}
       });
       assert.deepEqual(rabbitSendoff,{sceneStayed:true,marked:true,panel:true,sameLantern:true,decorative:true,early:.32,settled:.92});
       const webSize=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           return [['web','shock'],['web','cheer'],['web','search'],['webKids','cheer'],['map','book']].map(([scene,pose])=>{
             host.innerHTML=draw(scene,pose,true,3);
             const group=host.querySelector('[data-web-size]');
             if(!group)return null;
             const keys=[...group.querySelectorAll('[data-web-size-mode]')].map(n=>n.dataset.webSizeMode);
             const ink=[...group.querySelectorAll('.web-size-mark')],animations=ink.map(e=>e.getAnimations()[0]);
             const samples=ms=>{animations.forEach(a=>{a.pause();a.currentTime=ms;});return ink.map(e=>parseFloat(getComputedStyle(e).strokeDashoffset));};
             return {keys,before:samples(0),both:samples(1500),delays:animations.map(x=>x.effect.getTiming().delay),
               text:group.querySelectorAll('text').length,people:group.querySelectorAll('.web-size-person').length};
           });
         }finally{host.remove();}
       });
       assert.deepEqual(webSize,[null,{keys:['height','width'],before:[1,1],both:[0,0],delays:[0,350],text:0,people:2},null,null,null]);
       const parkInspectionStudy=await page.evaluate(()=>{
         const host=document.createElement('div');host.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(host);
         try{
           host.innerHTML=draw('web','search',true,3);
           const insert=host.querySelector('[data-web-inspection]'),inside=insert.querySelector('[data-inspection-ropes]');
           const landscape=host.querySelector('.park-landmark > g'),glass=insert.querySelector('.web-inspection-glass');
           const animation=glass.getAnimations()[0];animation.pause();animation.currentTime=0;
           const early=Number(getComputedStyle(glass).opacity),before=glass.getBoundingClientRect().width;
           animation.currentTime=880;
           const settled=Number(getComputedStyle(glass).opacity),after=glass.getBoundingClientRect().width;
           const exact=inside.innerHTML===landscape.outerHTML;
           const safe=insert.getAttribute('aria-hidden')==='true'&&insert.getAttribute('pointer-events')==='none'&&insert.querySelectorAll('text').length===0;
           const scoped=[['web','shock',3],['web','cheer',3],['webKids','cheer',3],['map','book',3],['clue','think',3],['web','search',2]].every(([scene,pose,part])=>!draw(scene,pose,true,part).includes('data-web-inspection'));
           return {exact,safe,scoped,early,settled,widen:after>before};
         }finally{host.remove();}
       });
       assert.deepEqual(parkInspectionStudy,{exact:true,safe:true,scoped:true,early:.2,settled:1,widen:true});
       const parkContinuity=await page.evaluate(()=>{
         const test=document.createElement('div');test.style.cssText='position:fixed;width:320px;visibility:hidden';document.body.append(test);
         const shots=[['web','shock'],['web','search'],['webKids','cheer'],['clue','idle'],['clue','think'],['clue','wave']];
         try{
           let rig=null,reference=null;
           const visible=shots.map(([name,pose])=>{
             test.innerHTML=draw(name,pose,true,3);
             const frame=test.querySelector('[data-park-frame]'),subject=frame.querySelector('.park-landmark');
             rig??=subject.innerHTML;
             if(name==='clue')reference??=test.querySelector('svg').innerHTML;
             return {sameRig:rig===subject.innerHTML,motion:subject.getAnimations().length,frame:frame.getAttribute('data-park-frame'),
               anchor:frame.getAttribute('transform'),sameReference:name==='clue'?reference===test.querySelector('svg').innerHTML:true};
           });
           test.innerHTML=parkReference();
           return {visible,expandedMatches:reference===test.querySelector('svg').innerHTML};
         }finally{test.remove();}
       });
       assert.deepEqual(parkContinuity,{
         visible:[['story',1],['story',0],['story',0],['reference',0],['reference',0],['reference',0]].map(([frame,motion])=>({
           sameRig:true,motion,frame,anchor:frame==='story'?'translate(290 42) scale(.67)':'translate(98 -47) scale(.81)',sameReference:true
         })),expandedMatches:true
       });







     }
     for(const chapter of data.chapters){
       const response=await context.request.get(url+'voice/'+encodeURIComponent(chapter.file));
       assert(response.ok(),chapter.file);
       assert.deepEqual(await response.body(),fs.readFileSync(path.join(root,folder,'voice',chapter.file)));
       assert(chapter.duration>0&&chapter.shots.length>0);
     }
   }
   await page.screenshot({path:'screenshots/'+label+'-'+(folder||'root').replaceAll(path.sep,'-')+'.png',fullPage:true});
   assert.deepEqual(errors,[],url);
   await page.close();console.log(label,folder||'root','passed');
 }
 await context.close();
}
(async()=>{const w=await webkit.launch();for(const label of ['iPhone 13','iPad Mini']){const {defaultBrowserType,...options}=devices[label];await test(w,options,label.replaceAll(' ','-'));await test(w,{...options,viewport:{width:options.viewport.height,height:options.viewport.width}},label.replaceAll(' ','-')+'-landscape')}await w.close();const c=await chromium.launch();await test(c,{viewport:{width:1440,height:900}},'desktop');await c.close()})().catch(e=>{console.error(e);process.exit(1)});
