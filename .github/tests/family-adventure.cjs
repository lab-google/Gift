require('node:fs').mkdirSync('screenshots',{recursive:true});
const {webkit,chromium,devices}=require('playwright');
const assert=require('node:assert/strict');
async function play(page,name,gpu=false){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const tap=act=>page.locator('[data-act="'+act+'"]').tap();
  const next=()=>tap('next');
  const shot=async label=>{
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow '+label);
    await page.screenshot({path:'screenshots/'+name+'-'+label+'.png',fullPage:true});
  };
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gift-story-v3')));
  const webgl=async id=>{if(gpu){await page.locator(id+'[data-renderer=webgl] canvas').waitFor({timeout:45000});await page.waitForTimeout(500)}};
  await page.goto('http://127.0.0.1:8000/2026Christmas/%E8%81%96%E8%AA%95%E6%A9%9F%E7%94%B2%E9%81%8A%E6%88%B2/');
  await page.locator('#sound').tap();
  await webgl('.hero .art');
  assert.equal(await page.locator('[data-page]').count(),0);
  await shot('00-home');
  await tap('start');await shot('01-intro');await next();
  await webgl('#robotScene');
  assert(await page.locator('[data-act=next]').isDisabled());
  for(let i=0;i<6;i++)await page.locator('[data-part="'+i+'"]').tap();
  await page.locator('.swatch[data-color="#28ac72"]').tap();
  assert.equal(await page.locator('#robotScene').getAttribute('data-paint'),'#28ac72');
  assert(await page.locator('.turn').innerText().then(s=>s.includes('媽媽')));
  assert(await page.locator('[data-act=activate]').isDisabled());
  await page.locator('[data-charge="2"]').tap();assert.equal((await state()).charge,0);
  for(let i=0;i<3;i++)await page.locator('[data-charge="'+i+'"]').tap();
  assert.equal((await state()).charge,3);
  await shot('02-mom-activate');
  await tap('activate');await next();await webgl('#robotScene');
  assert(await page.locator('[data-act=next]').isDisabled());
  await tap('transform');
  assert.equal(await page.locator('#robotScene').getAttribute('data-mode'),'car');
  await page.waitForTimeout(1700);await shot('03-transform');await next();
  await webgl('#voxelWorld');
  for(let i=0;i<3;i++){
    assert(await page.locator('[data-cell="'+(16+i)+'"]').isDisabled());
    await tap('supply');
    if(i===0)await shot('04-child-bridge');
    assert(await page.locator('[data-act=supply]').isDisabled());
    await page.locator('[data-cell="'+(16+i)+'"]').tap();
  }
  assert((await state()).bridge.every(Boolean));await shot('04-completed-bridge');
  await page.locator('#home').tap();await page.reload();await tap('start');
  assert(await page.locator('.chapterName').innerText().then(s=>s.includes('合作修橋')));
  await next();await webgl('#voxelWorld');
  assert.equal(await page.locator('#voxelWorld').getAttribute('data-paint'),'#28ac72');
  for(let i=0;i<3;i++){assert(await page.locator('[data-act=drive]').isDisabled());if(i===0){await page.locator('[data-route="1"]').tap();assert(await page.locator('[data-act=drive]').isDisabled());await shot('05-mom-navigation')}await page.locator('[data-route="'+[0,2,1][i]+'"]').tap();await tap('drive');await page.waitForTimeout(1100)}
  assert.equal((await state()).travel,3);await shot('05-road');await next();
  await webgl('#robotScene');await webgl('.cinemaBoss');
  for(let i=0;i<3;i++){
    assert(await page.locator('[data-act=pulse]').isDisabled());
    await tap('shield');if(i===0)await shot('06-mom-shield');
    await tap('pulse');await page.waitForTimeout(1000);
  }
  assert.equal((await state()).ice,3);await next();
  await webgl('.cinemaFinale');await tap('openGift');await webgl('.cinemaFinale');await shot('07-finale');
  assert(await page.locator('.giftStage').innerText().then(s=>s.includes('爸爸永遠愛你們')));
  await next();assert((await state()).finished);
  await tap('free');await webgl('#voxelWorld');
  await page.locator('[data-cell="7"]').tap();await page.locator('[data-cell="7"]').tap();
  assert.equal(await page.locator('#voxelWorld').evaluate(e=>JSON.parse(e.dataset.voxels)[7][1]),2);
  await tap('erase');await page.locator('[data-cell="7"]').tap();
  assert.equal(await page.locator('#voxelWorld').evaluate(e=>JSON.parse(e.dataset.voxels)[7][1]),1);
  await tap('undo');assert.equal(await page.locator('#voxelWorld').evaluate(e=>JSON.parse(e.dataset.voxels)[7][1]),2);
  await shot('08-family-base');
  await page.locator('#home').tap();await tap('start');assert.equal((await state()).stage,0);
  assert.deepEqual(errors,[]);console.log(name+' complete story passed');
}
(async()=>{
  const browser=await webkit.launch();
  for(const name of ['iPhone 13','iPad Mini','iPhone 13 landscape','iPad Mini landscape']){
    const preset=devices[name.replace(' landscape','')];
    const {defaultBrowserType,...options}=preset;
    if(name.endsWith('landscape'))options.viewport={width:preset.viewport.height,height:preset.viewport.width};
    const context=await browser.newContext(options);
    await play(await context.newPage(),name.replaceAll(' ','-'));
    await context.close();
  }
  await browser.close();
  const gpu=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await gpu.newContext({viewport:{width:1024,height:768},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  await play(await context.newPage(),'3D',true);
  await gpu.close();
})().catch(e=>{console.error(e);process.exit(1)});
