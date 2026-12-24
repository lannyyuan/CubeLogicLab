const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CUBE_PLAYWRIGHT||'playwright');
(async()=>{
 const b=await (process.env.WEBKIT?webkit:chromium).launch();
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(()=>localStorage.setItem('cube-logic-language','zh-CN'));
  const url=new URL(process.env.TEST_URL||'http://127.0.0.1:18746/');
  if(process.env.CUBE_SOLVER!=='default')url.searchParams.set('solver','wasm');
  await p.goto(url.href);
  assert.equal(await p.isVisible('#chapterViews'),false);
  await p.evaluate(()=>{window.originalViews=['r','c','keys'].map(id=>document.getElementById(id))});
  await p.click('#solveBoth');
  await p.waitForFunction(()=>!document.querySelector('#solveBoth').disabled&&document.querySelector('.chapter[data-route]'),undefined,{timeout:60000});
  async function check(){
   await p.evaluate(()=>document.getElementById('chapterViews').scrollIntoView({block:'center'}));
   await p.waitForSelector('#chapterRing #r');
   await p.waitForSelector('#chapterCube #c');
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const info=await p.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect();
    const ring=rect('r'),cube=rect('c'),pair=rect('chapterViews'),chapter=rect('chapterDetail'),compare=rect('pathComparison');
    return {
     clean:!document.querySelector('#chapterRing .ringPair').getClientRects().length&&!document.querySelector('#chapterRing path')?.getClientRects().length&&!document.querySelector('#layerHint polygon,#r .guide,#r .recover'),
     same:originalViews.every(v=>v===document.getElementById(v.id)),
     inside:[ring,cube].every(v=>v.width>100&&v.left>=pair.left-1&&v.right<=pair.right+1&&v.bottom<=pair.bottom+1&&v.top>=pair.top),
     aligned:ring.right<cube.left&&Math.abs(ring.top-cube.top)<3&&pair.top>=chapter.bottom&&(!compare.height||pair.bottom<=compare.top),
     fits:pair.right<=innerWidth+1,side:Math.round(ring.width),
     paths:document.querySelectorAll('#solutionPaths .route').length,
     noKeys:!!document.querySelector('[data-layout-panel=p3] #keys')&&!document.querySelector('.p5 #keys'),
     one:document.querySelectorAll('#r [data-dot]').length===54&&document.querySelectorAll('#c').length===1&&document.querySelector('#labLiveDock').hidden,
     state:document.getElementById('c').dataset.state===cubeLogic.state()
    };
   });
   console.log(p.viewportSize().width,info.side);
   assert.equal(info.paths,3);
   assert(Object.values(info).every(Boolean),JSON.stringify(info));
  }
  await p.setViewportSize({width:1695,height:912});
  await p.evaluate(()=>document.querySelector('#chapterDetail').scrollIntoView({block:'start'}));
  await p.waitForSelector('#chapterCube #c');
  assert(!await p.isVisible('#labLiveDock'));
  await p.setViewportSize({width:1695,height:360});
  await p.evaluate(()=>document.querySelector('#chapterDetail').scrollIntoView({block:'start'}));
  await p.waitForFunction(()=>document.querySelector('#chapterCube #c')&&document.querySelector('#labLiveDock').hidden);
  await p.setViewportSize({width:1440,height:900});
  await check();
  for(const id of ['lbl','cfop','short']){
   await p.locator('#solutionPaths [data-id='+id+'] button').first().click();
   await check();
   const before=await p.getAttribute('#c','data-state');
   // The logical target updates immediately. Check the visible turn independently.
   await p.waitForFunction(()=>document.querySelector('#c').dataset.displayed===cubeLogic.state());
   const coords=()=>p.locator('#r [data-dot]').evaluateAll(ds=>ds.map(d=>[d.getAttribute('cx'),d.getAttribute('cy')].join()));
   const home=await coords();
   // Record both views in one frame. The click can return after the sampling window.
   await p.evaluate(()=>{
    window.chapterMotionSample=null;
    document.querySelector('#chapterDetail .mv').addEventListener('click',()=>{
     const end=performance.now()+3500;
     requestAnimationFrame(function sample(){
      const cube=document.querySelector('#chapterCube #c');
      const angle=Math.abs(Number(cube?.dataset.angle));
      if(angle>5&&angle<85&&cube.dataset.turning==='true'&&cube.dataset.displayed===''){
       window.chapterMotionSample=Array.from(document.querySelectorAll('#r [data-dot]'),d=>[d.getAttribute('cx'),d.getAttribute('cy')].join());
      }else if(performance.now()<end)requestAnimationFrame(sample);
     });
    },{capture:true,once:true});
   });
   await p.locator('#chapterDetail .mv').first().click();
   await p.mouse.move(0,0);
   await p.waitForFunction(()=>window.chapterMotionSample!==null,undefined,{timeout:3500});
   const moving=await p.evaluate(()=>window.chapterMotionSample);
   assert.equal(moving.filter((v,i)=>v!==home[i]).length,20);
   assert.equal(await p.locator('#layerHint polygon,#r .guide,#r .recover').count(),0);
   await p.waitForFunction(()=>document.querySelector('#c').dataset.displayed===cubeLogic.state());
   assert.deepEqual(await coords(),home);
   console.log('PASS chapter turn and settled state',id);
   await check();
   assert.notEqual(await p.getAttribute('#c','data-state'),before);
  }
  for(const [width,height] of [[1920,1080],[2566,1440],[1920,960]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(450);
   await check();
   const measured=await p.evaluate(()=>document.getElementById('lab').getBoundingClientRect().width);
   assert(Math.abs(measured-1024*height/900)<2);
   await p.evaluate(()=>document.querySelector('.views-fold').scrollIntoView());
   await p.waitForSelector('.views #ringHost .ringPair');
   await p.waitForFunction(()=>document.querySelectorAll('#keys .key')[17].getBoundingClientRect().bottom<=innerHeight);
   assert.equal(await p.locator('#keys .key').count(),18);
  }
  for(const width of [1280,1024,768,390,1440]){
   await p.setViewportSize({width,height:800});await check()
  }
  await p.evaluate(()=>document.querySelector('.views').scrollIntoView({block:'center'}));
  await p.waitForSelector('.views #ringHost #r');
  await p.waitForSelector('.cubeSlot #c');
  assert.deepEqual(errors,[]);
  console.log('PASS chapter views, route changes, state and original surfaces');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
