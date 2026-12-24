import {renderCoach} from './lbl-coach.js?v=0.6.12-r5';
import {sendGanMessage} from './gan-lesson-channel.js?v=0.6.12-r1';
import {moves, cisMove, inverse, same, escape, tr} from './lesson-moves.js?v=0.6.12';
import {stageChapters,stageScramble} from './lesson-stage-data.js?v=0.6.12-r5';

const $ = id => document.getElementById(id);
const M = CubeModel;
const sections = [
  [['第一层','First layer'],{cross:[2,'黄花与底十字','Daisy and yellow cross'],corners:[3,'底层角','First-layer corners']}],
  [['第二层','Second layer'],{middle:[4,'中层棱','Middle edges']}],
  [['第三层','Third layer'],{topcross:[5,'白色十字','White cross'],topedges:[6,'顶层棱归位','Top edges'],topcorners:[6,'顶角归位','Top corners'],twist:[6,'顶角翻转','Corner twists'],auf:[6,'对齐','Final alignment']}],
];
const groups = Object.assign({}, ...sections.map(([,group])=>group));
const axes = {x:[1,0,0],y:[0,1,0],z:[0,0,1]};
const keyOptions = {
  corners:['beg.cornerTwisted','beg.cornerLeftHand','beg.cornerElsewhere'],
  middle:['beg.goesRight','beg.goesLeft','beg.stuckCase'],
  topcross:['beg.dot','beg.L','beg.line'],
  topedges:['beg.adjacent','beg.opposite','beg.oppositeFirst'],
  topcorners:['beg.oneCorner','beg.noCorner'],
};
const caseElements = ['caseParts','caseModes','casePanel','casePrediction'];
const send = (type,payload) => {if (parent!==window) sendGanMessage(parent,type,payload)};
const button = (text,attr='') => '<button type="button" '+attr+'>'+escape(text)+'</button>';

function computePlan(facelets,scheme) {
  return new Promise((resolve,reject)=>{
    let worker;
    try { worker=new Worker('puzzles/cube3/lbl.worker.js?v=0.6.12-r5') }
    catch(error){reject(error);return}
    const finish = (error,value) => {
      clearTimeout(timer);worker.terminate();
      if(error)reject(error);else resolve(value);
    };
    const timer=setTimeout(()=>finish(Error(tr('求解超时','Solver timed out'))),90000);
    worker.onerror=event=>finish(Error(event.message));
    worker.onmessage=({data})=>data.ok?finish(null,data):finish(Error(data.error));
    worker.postMessage({id:2,cmd:'solve',payload:{facelets,scheme}});
  });
}

export function attachSolutionLesson(engine) {
  let active=null, latest=null, resumePlan=null, caseName='', pending=0, frame=0, animation=null, auto=false, drawer=false;
  const expanded = new Set();
  const notice = message => {
    $('lessonNotice').textContent=message;
    $('lessonNotice').hidden=!message;
  };
  const state=()=>engine.state.caseLesson;
  const step=()=>active.steps[state().index];
  const demo=()=>active?.plan.demo||null;
  const limit=()=>demo()?active.steps.findLastIndex(s=>demo().groups.includes(s.group)):active.steps.length-1;
  const first=()=>demo()?active.steps.findIndex(s=>demo().groups.includes(s.group)):0;
  const language=()=>tr('zh','en');
  // Step texts name colors in the solver's working frame; the worker reports that frame's centers.
  const format=(key,params={})=>key?CubeYellow.text(key,params,language(),active.textScheme||active.scheme):'';
  const stop=()=>{
    if(animation)engine.state.progress=animation.startProgress;
    auto=false;animation=null;cancelAnimationFrame(frame);frame=0;
  };
  const eventAt=()=>step()?.events[state().event];
  const position=()=>step()?.a+(step()?.offset[state().event]??0)||0;
  const guessOptions=()=>{
    const s=step();
    if(!s||s.count===0||!keyOptions[s.group]?.includes(s.caseKey))return [];
    return keyOptions[s.group];
  };
  function pose(v) {
    const rotations=step()?.rotations[state().event]||[];
    for(const move of rotations) v=engine.rotation(v,axes[move[0]],engine.angle(move));
    if (animation?.event.rotate) {
      const move=animation.event.held;
      v=engine.rotation(v,axes[move[0]],engine.angle(move)*animation.f);
    }
    return v;
  }
  // Lab (center-anchored) move → the hand-held name shown on screen; the inverse of inLab.
  function displayLab(move) {
    const v=pose(M.FACE_NORMAL[move[0]]);
    return ([...M.FACES].find(f=>engine.dot(v,M.FACE_NORMAL[f])>.99)||move[0])+move.slice(1);
  }
  function inLab(move) {
    const target=M.FACE_NORMAL[move[0]];
    const face=[...M.FACES].find(f=>engine.dot(pose(M.FACE_NORMAL[f]),target)>.99);
    return face+move.slice(1);
  }
  function go(index, cursor=0) {
    invalidate();
    const current=active.steps[index], s=engine.state, c=state();
    if(!current||demo()&&!demo().groups.includes(current.group))return;
    c.index=index;c.event=cursor;c.partial=null;c.error=null;c.offPlan=false;c.answer=null;c.revealed=cursor>0;
    s.override=null;s.base=current.frames[0];s.moves=current.moves;s.progress=current.offset[cursor];
    s.focusStep=s.moves.length?Math.min(s.moves.length-1,s.progress):null;
    s.selected=null;s.guess=null;s.score=null;
    expanded.add(sections.findIndex(([,group])=>Object.hasOwn(group,current.group)));
  }
  function slip(c){c.slips??={};c.slips[c.index+':'+c.event]=true}
  // V0.6.8: the picture must match the cube in the hands. Find the plan position that equals the reported state
  // (missed or merged notifications) and continue there; otherwise show the real state and mark the current move wrong.
  function syncPhysical(stickers){
    const c=state();
    for(let i=c.index;i<=limit();i++){
      const s=active.steps[i];
      for(let e=i===c.index?c.event:0;e<=s.events.length;e++){
        if(!same(s.frames[s.offset[e]],stickers))continue;
        const marks=c.marks??={};
        for(let j=c.index;j<=i;j++)for(let x=j===c.index?c.event:0;x<(j===i?e:active.steps[j].events.length);x++)marks[j+':'+x]??='ok';
        if(i!==c.index||e!==c.event)go(i,e);else{c.error=null;c.offPlan=false;c.partial=null;engine.state.override=null}
        notice(tr('画面已与手上的魔方重新对齐。','The view is realigned with the cube in your hands.'));
        engine.render();return;
      }
    }
    engine.state.override=stickers;c.offPlan=true;slip(c);
    notice(tr('已显示实物局面。可以撤回，也可以停一下，继续新路线。','Showing the physical cube. Undo, or pause for a new route.'));
    engine.render();
  }
  function advanceEvent(count=1) {
    const s=engine.state,c=state(),from=c.event;
    c.event=Math.min(c.event+count,step().events.length);
    // V0.6.8: moves the learner performed (keys, drags or the GAN cube) get a mark; a move that went wrong first is 'fixed'.
    if(c.mode!=='watch'){c.marks??={};for(let e=from;e<c.event;e++){const k=c.index+':'+e;c.marks[k]=c.slips?.[k]?'fixed':'ok'}}
    c.partial=null;c.error=null;c.offPlan=false;
    s.override=null;s.progress=step().offset[c.event];
    s.focusStep=s.moves.length?Math.min(s.moves.length-1,s.progress):null;
    if(c.event===step().events.length)c.furthest=Math.max(c.furthest,c.index+1);
  }
  function record(fn) {engine.change(fn,false)}
  // A confirmed move is authoritative immediately. Only replace the route after
  // a quiet interval, giving the learner time to undo or complete a half turn.
  let retryTimer,scheduledFor,revision=0;
  const shown=()=>engine.stateAt().map(i=>engine.colors[i]).join('');
  const actual=()=>engine.gan.stickers?.map(i=>engine.gan.palette[i]).join('');
  const disturbed=()=>!!(state()?.error||state()?.offPlan);
  function invalidate(){
    clearTimeout(retryTimer);retryTimer=null;revision++;
  }
  function replan(){
    if(!active||demo())return;
    const mode=state().mode, follow=mode==='physical';
    if(follow&&engine.gan.status!=='live')return;
    const facelets=follow?actual():shown();
    if(!facelets)return;
    invalidate();
    const version=revision, prior=active;
    const current=()=>version===revision&&active===prior&&state()?.mode===mode&&
      (follow?engine.gan.status==='live'&&actual()===facelets:shown()===facelets);
    load({...active.plan,facelets,follow,step:0,group:null,formula:false,detached:true},
      {current,mode,skip:state().skip,continuous:state().continuous});
  }
  function schedule(){
    invalidate();
    if(!active||demo()||state()?.mode!=='physical'||engine.gan.status!=='live'||!disturbed())return;
    scheduledFor=actual();const stamp=revision;
    retryTimer=setTimeout(()=>{
      if(stamp===revision&&disturbed()&&state()?.mode==='physical')replan();
    },M.isSolved([...actual()])?0:1700);
  }
  window.addEventListener('lab-hide',()=>{invalidate();pending++});
  window.addEventListener('starter-lbl',({detail})=>{
    const {facelets,follow}=detail;
    if(follow&&(engine.gan.status!=='live'||actual()!==facelets))return;
    load({caseId:0,nodeId:0,routeKey:'starter',name:tr('从启蒙继续','From Starter'),
      facelets,follow,step:0,detached:true});
  });
  window.addEventListener('starter-return',()=>reset());
  function renderOutline() {
    const host=$('solutionOutline');
    if(!active){
      host.innerHTML=button(tr('我的解法','My solution')+(caseName?' · '+caseName:''),'id="currentSolution"');
      $('currentSolution').hidden=parent===window;
      $('currentSolution').onclick=()=>send('solution-request',{source:'case'});
      return;
    }
    host.innerHTML='<h2>'+escape((demo()?tr(...demo().title):tr('我的解法','My solution'))+' · '+active.plan.name)+'</h2>';
    if(demo()&&resumePlan){
      const back=document.createElement('button');back.type='button';back.textContent=tr('返回我的解法','Resume my solution');back.onclick=()=>load(resumePlan);host.append(back);
    }
    if(demo()){
      const live=document.createElement('button');
      live.id='useMyCube';
      live.textContent=engine.gan.status==='live'?tr('用 GAN 当前局面学','Use my GAN position'):tr('用实验室局面学','Use my Lab position');
      live.hidden=parent===window;
      live.onclick=()=>send('solution-request',{source:engine.gan.status==='live'?'physical':'case'});
      host.append(live);
    }
    if(!active.moves.length)return;
    const c=state();
    for(const [li,[label,group]] of sections.entries()){
      const total=active.steps.reduce((s,x)=>s+(Object.hasOwn(group,x.group)&&(!demo()||demo().groups.includes(x.group))?x.count:0),0);
      if(demo()&&!demo().groups.some(g=>Object.hasOwn(group,g)))continue;
      const layer=document.createElement('details');
      layer.className='case-layer';layer.dataset.layerIndex=String(li);layer.open=expanded.has(li);
      const summary=document.createElement('summary');
      summary.textContent=tr(...label)+' · '+total+' '+tr('步','moves');
      layer.append(summary);
      summary.onclick=event=>{
        event.preventDefault();
        if(expanded.has(li))expanded.delete(li);else expanded.add(li);
        layer.open=expanded.has(li);
      };
      for(const [id,[chapter,zh,en]] of Object.entries(group)){
        const list=active.steps.filter(s=>s.group===id&&(!demo()||demo().groups.includes(id)));
        if(!list.length)continue;
        const heading=document.createElement('h3');heading.textContent=tr(zh,en);
        const link=document.createElement('a');link.href='#chapter-'+chapter;
        link.textContent=tr('学习本阶段原理与示例','Stage principles and demonstration');
      link.onclick=event=>{
        event.preventDefault();
        openDemo(chapter,id);
      };
        heading.dataset.group=id;
        layer.append(heading,link);
        for(const s of list){
          const current=c.index===s.index;
          const done=s.count===0||s.index<c.furthest;
          const item=document.createElement('button');
          item.type='button';item.dataset.caseStep=String(s.index);
          item.setAttribute('aria-current',current?'step':'false');
          item.textContent=(done?'✓ ':current?'● ':'○ ')+format(s.key,s.params);
          item.disabled=state().mode==='physical';
          item.onclick=()=>record(()=>{go(s.index);drawer=false});
          layer.append(item);
        }
      }
      host.append(layer);
    }
  }
  function renderParts() {
    const c=state(), s=step();
    const kinds={rotate:tr('转体','Reorient'),setup:tr('对准','Setup'),alg:tr('公式','Algorithm')};
    $('caseParts').innerHTML=s.parts.map((part,pi)=>{
      const tokens=part.held.map((move,i)=>{
        const index=s.events.findIndex(e=>e.partIndex===pi&&e.index===i);
        const mark=c.marks?.[c.index+':'+index],bad=index===c.event&&(c.error||c.offPlan);
        const cls=bad?'bad':mark?'ok'+(mark==='fixed'?' fixed':''):'';
        const title=bad?(c.error?tr('转错了：你转的是 ','Wrong turn: you turned ')+displayLab(c.error.move):tr('偏离了这一步','Off this step')):mark==='fixed'?tr('纠正后完成','Done after a correction'):mark?tr('正确','Correct'):'';
        return '<span '+(index===c.event?'aria-current="step" ':'')+(cls?'class="'+cls+'" data-mark="'+cls.split(' ')[0]+'" title="'+escape(title)+'" ':'')+'>'+escape(move)+(bad?'<i aria-hidden="true">✗</i>':mark?'<i aria-hidden="true">✓</i>':'')+'</span>';
      }).join(' ');
      const basis=part.times>1?part.held.slice(0,part.held.length/part.times).join(' '):'';
      const current=eventAt();
      const progress=part.times>1&&current?.partIndex===pi
        ? ' · '+(1+Math.floor(current.index/(part.held.length/part.times)))+'/'+part.times : '';
      return '<div class="case-part '+part.kind+'" data-part="'+part.kind+'" title="'+escape(tr('实验室记号：','Lab notation: ')+part.lab.join(' '))+'"><b>'+
        kinds[part.kind]+(part.algName?' · '+escape(part.algName):'')+' '+escape(basis)+
        (part.times>1?' ×'+part.times+progress:'')+'</b><code>'+tokens+'</code></div>';
    }).join('');
    if(!s.parts.length)$('caseParts').textContent=tr('已就位','Already in place');
  }
  function renderMode() {
    const c=state(), canFollow=!demo()&&engine.gan.status==='live';
    $('caseModes').innerHTML=button(tr('看','Watch'),'data-case-mode="watch" aria-pressed="'+(c.mode==='watch')+'"')+
      button(tr('跟做','Practice'),'data-case-mode="practice" aria-pressed="'+(c.mode==='practice')+'"')+
      (canFollow?button(tr('用手上的魔方跟着解','Follow with your GAN'),'data-case-mode="physical" aria-pressed="'+(c.mode==='physical')+'"'):'')+
      '<label><input id="caseContinuous" type="checkbox" '+(c.continuous?'checked':'')+'>'+tr('连续播放','Play continuously')+'</label>'+
      '<label><input id="caseSkip" type="checkbox" '+(c.skip?'checked':'')+'>'+tr('跳过猜测','Skip prediction')+'</label>';
    $('caseModes').querySelectorAll('[data-case-mode]').forEach(b=>b.onclick=()=>{
      invalidate();const mode=b.dataset.caseMode;
      if(mode==='physical'){
        send('solution-request',{source:'physical'});return;
      }
      record(()=>{go(c.index);c.mode=mode;if(mode==='practice')engine.resetCamera()});
    });
    $('caseContinuous').onchange=e=>record(()=>c.continuous=e.target.checked);
    $('caseSkip').onchange=e=>record(()=>{c.skip=e.target.checked});
  }
  function panel() {
    const c=state(), s=step(), view=$('casePanel');
    const questions=[
      [tr('这一步要做什么？','What is the goal?'),format(s.key,s.params)+(s.caseKey&&(c.skip||c.answer||c.revealed||!guessOptions().length)?' · '+format(s.caseKey,s.caseParams):'')],
      [tr('怎么认、怎么做？','How do I recognize and do it?'),!c.skip&&!c.answer&&!c.revealed&&guessOptions().length?tr('先判断是什么情况，或直接播放查看答案。','Identify the case, or play to see the answer.'):format(s.hintKey,s.hintParams)],
      [tr('做完后什么不变？','What stays intact?'),tr(
        s.mask.keep.length+' 块在本步前后归位 · 途中借出后归还 '+s.metrics.borrow.length+' 块',
        s.mask.keep.length+' pieces stay solved at the endpoints · '+s.metrics.borrow.length+' pieces borrowed and returned')],
    ];
    if(s.group==='twist')questions[2][1]+=' · '+tr('底层可能到本阶段结束才复位。','Some lower pieces return at the end of this stage.');
    const event=eventAt();
    view.innerHTML=questions.map(([title,body])=>'<section class="question"><h3>'+escape(title)+'</h3><p>'+escape(body)+'</p></section>').join('');
    if(event?.rotate){
      const describes = {
        x:tr('绕左右轴翻转','Rotate about the left–right axis'),
        y:tr('绕上下轴向左转','Turn the entire cube to the left about its vertical axis'),
        z:tr('绕前后轴翻转','Rotate about the front–back axis'),
      };
      view.innerHTML+='<p>'+escape(tr('转体 ','Reorient ')+event.held+' · '+describes[event.held[0]]+
        (event.held.endsWith('2')?' · 180°':event.held.endsWith("'")?' · '+tr('反向','reverse'):'')+
        (c.mode==='physical'?' · '+tr('GAN 不发送转体事件，转完后点下一步','GAN sends no reorientation event. Press Next after reorienting.'):'') )+'</p>';
    }
    // Prediction is optional and always located next to the playback controls.
    const prediction=$('casePrediction'),options=guessOptions();
    prediction.hidden=c.skip||!options.length||c.mode==='physical'||c.event!==0;
    prediction.innerHTML='';
    if(!prediction.hidden){
      prediction.setAttribute('aria-label',tr('可选猜测','Optional prediction'));
      prediction.innerHTML='<strong>'+tr('先猜一下（可选）','Predict the case (optional)')+'</strong><p>'+
        tr('选择情况，或直接按播放 / 下一步继续。','Choose a case, or press Play / Next to continue.')+'</p>'+
        options.map(key=>button(format(key),'data-case-guess="'+key+'"')).join(' ')+
        (c.answer?'<p>'+escape((c.answer===s.caseKey?tr('猜对了 · ','Correct · '):tr('揭晓 · ','Reveal · '))+format(s.caseKey,s.caseParams))+'</p>':'');
      prediction.querySelectorAll('[data-case-guess]').forEach(b=>b.onclick=()=>record(()=>{c.answer=b.dataset.caseGuess;c.revealed=true}));
    }
    if(c.error){
      const e=c.error;
      view.innerHTML+='<div class="case-recovery" role="status">'+escape(tr('与目标不同','Different from the target')+' · '+e.move)+
        '<div>'+button(tr('撤销上一步','Undo the last move')+' · '+e.undo.join(' '),'id="caseUndo"')+
        button(tr('改到目标','Reach the target')+' · '+e.fix.join(' '),'id="caseFix"')+'</div></div>';
      for(const [id,goal] of [['caseUndo',false],['caseFix',true]])$(id).onclick=()=>{
        if(c.mode==='physical'){
          notice(tr('请在实体魔方上执行指示的动作。','Perform the indicated moves on your physical cube.'));
          return;
        }
        record(()=>{
          const path=goal?e.fix:e.undo;
          const corrected=engine.turn(engine.state.override,path.join(' '));
          if(goal&&same(corrected,e.target))advanceEvent(e.advance);
          else if(!goal&&same(corrected,e.before)){engine.state.override=e.partial?e.before:null;c.error=null}
        });
      };
    }
    if(demo())view.insertAdjacentHTML('afterbegin','<p>'+escape(tr(...demo().rule))+'</p>');
    view.insertAdjacentHTML('beforeend',button(demo()?tr('回到实验室','Back to Lab'):tr('回到实验室 · 同一位置','Back to Lab · same position'),'id="backAtStep"'));
    $('backAtStep').onclick=()=>$('back').click();
  }
  function render() {
    if(!active)return;
    document.body.dataset.lessonKind='solution';
    $('courseDrawer').hidden=false;$('courseDrawer').textContent=tr('课程目录','Course outline');
    $('courseDrawer').setAttribute('aria-expanded',String(drawer));
    document.body.classList.toggle('course-drawer-open',drawer);
    renderOutline();
    $('lessonGanFollow').hidden=demo()||engine.gan.status!=='live'&&engine.gan.link!=='changed'||state().mode==='physical'&&engine.gan.status==='live';
    if(engine.gan.status==='live')$('lessonGanFollow').textContent=tr('回到 GAN','Back to GAN');
    document.querySelector('.formula').hidden=true;document.querySelector('.practice').hidden=true;
    for(const id of caseElements)$(id).hidden=!active.moves.length;
    $('pieceDetail').hidden=true;$('piecePicker').hidden=true;$('questions').hidden=true;
    $('before').hidden=true;$('after').hidden=true;$('steps').hidden=true;$('progress').hidden=true;
    $('insightTitle').textContent=tr('看懂解法','Understand the solution');
    $('modeTag').textContent=tr('逐层法','Layer by layer');
    $('title').textContent=demo()?tr(...demo().title):tr('我的解法','My solution');
    $('subtitle').textContent=demo()?tr(...demo().goal):active.plan.name;
    if(active.frame)engine.state.viewBasis=null; // An explicit regrip already accounts for the changed centres.
    const front=[...M.FACES].find(f=>displayLab(f)[0]==='F');
    const physical=state().mode==='physical';
    renderCoach({engine,step:step(),finished:!eventAt(),demo:demo(),format,
      front:active.scheme[M.FACES.indexOf(front)],follow:physical,
      paused:physical&&engine.gan.status!=='live',changed:disturbed(),
      refresh:replan,needsTurn:eventAt()?.rotate,held:eventAt()?.held,displayLab});
    if(physical&&engine.gan.status==='live'){
      $('lessonGanStatus').textContent=tr('GAN · 实物跟做','GAN · Physical practice');
      $('lessonGanHint').textContent=disturbed()?tr('先试试纠正。停稳后会按当前局面更新路线。','Try a correction. Pausing updates the route from your cube.'):
        tr('跟着色块做。翻看底面不计步，换握后对回提示的中心色。','Inspecting the bottom costs no turn. Match the indicated centres before continuing.');
    }
    if(!active.moves.length){
      $('subtitle').textContent=disturbed()?tr('更新当前任务…','Updating the next task…'):tr('已经复原，无需求解','Already solved. No moves needed.');
      $('cards').textContent='';$('stepText').textContent='0 / 0';$('play').disabled=true;
      $('next').disabled=true;$('prev').disabled=true;return;
    }
    const c=state(),s=step();
    $('play').disabled=c.mode==='practice'||c.mode==='physical'&&(!!c.error||!!c.partial||!!c.offPlan||engine.gan.status!=='live')||!eventAt()&&c.index===limit();$('play').textContent=auto?tr('Ⅱ 暂停','Ⅱ Pause'):!eventAt()&&c.index<limit()?tr('▶ 播放下一小步','▶ Play next step'):tr('▶ 播放','▶ Play');
    $('prev').disabled=c.mode==='physical'||c.index===first()&&c.event===0;
    $('next').disabled=c.mode==='physical'&&(engine.gan.status!=='live'||disturbed())||(c.index===limit()&&c.event===s.events.length)||c.mode!=='watch'&&eventAt()&&!eventAt().rotate;
    $('undo').disabled=$('undo').disabled||c.mode==='physical';
    $('redo').disabled=$('redo').disabled||c.mode==='physical';
    const [label]=sections.find(([,group])=>Object.hasOwn(group,s.group));
    const [,zh,en]=groups[s.group];
    $('stepText').textContent=[tr(...label),tr(zh,en),tr('本步 ','Step ')+s.offset[c.event]+'/'+s.count,(demo()?tr('本章 ','Chapter ')+(position()-active.steps[first()].a)+'/'+(active.steps[limit()].a+active.steps[limit()].count-active.steps[first()].a):tr('全程 ','Total ')+position()+'/'+active.moves.length)].join(' · ');
    $('cubehint').textContent=c.mode==='physical'?tr('用实体魔方执行当前记号','Follow the active notation on your physical cube'):
      tr(engine.state.orbit?'拖动任意位置旋转视角':'拖动色块跟做 · 右键/Shift 拖动旋转视角',engine.state.orbit?'Drag anywhere to orbit':'Drag stickers to practice · right-drag/Shift-drag to orbit');
    $('cards').innerHTML=c.mode==='practice'?moves.map(([move,key])=>
      button(move+' · '+key,'data-case-move="'+escape(move)+'"')).join(''):'';
    $('cards').querySelectorAll('[data-case-move]').forEach(b=>b.onclick=()=>perform(b.dataset.caseMove));
    renderMode();renderParts();panel();
  }
  function runEvent(single=false) {
    const c=state(), s=step(), event=eventAt();
    if(!event){
      if(c.index<limit()){
        go(c.index+1);
        if(!c.continuous||single)stop();
        engine.render();
        if(auto)runEvent(single);
      }else{stop();engine.render()}
      return;
    }
    // Play/Next is explicit consent to continue, never a silent quiz gate.
    if(!c.skip&&!c.answer&&!c.revealed&&c.event===0&&guessOptions().length){c.revealed=true;engine.render()}
    const duration=CubeView.reduced()?0:700/CubeView.speed();
    let start;
    animation={event,f:0,startProgress:s.offset[c.event]};
    function tick(now) {
      start??=now;
      const f=duration?Math.min(1,(now-start)/duration):1;
      if(f<1){
        animation.f=f;
        if(!event.rotate)engine.state.progress=s.offset[c.event]+f;
        engine.drawCube();frame=requestAnimationFrame(tick);return;
      }
      const end=c.event+1===s.events.length;
      animation=null;advanceEvent();
      if(single||end&&!c.continuous)stop();
      engine.render();
      if(auto)runEvent(single);
    }
    frame=requestAnimationFrame(tick);
  }
  function play() {
    if(!active.moves.length||state().mode==='practice')return true;
    if(state().mode==='physical'){
      if(engine.gan.status!=='live'||state().error||state().partial||state().offPlan)return true;
      state().mode='watch';
    }
    if(auto){stop();engine.state.progress=step().offset[state().event];engine.render();return true}
    // At a completed small step, a single Play press starts the next one.
    const c=state();
    if(!eventAt()&&c.index>=limit())return true;
    engine.checkpoint();
    if(!eventAt()&&c.index<limit())go(c.index+1);
    auto=true;engine.render();runEvent();return true;
  }
  function next() {
    const c=state();
    if(!active.moves.length)return true;
    if(!eventAt()){
      if(c.index<limit())record(()=>go(c.index+1));
      return true;
    }
    if(c.mode==='physical'&&(engine.gan.status!=='live'||disturbed()||!eventAt().rotate))return true;
    if(c.mode==='practice'&&!eventAt().rotate)return true;
    engine.pause();engine.checkpoint();auto=true;runEvent(true);
    return true;
  }
  function previous() {
    const c=state();
    if(!active.moves.length||c.mode==='physical')return true;
    if(c.event>0)record(()=>go(c.index,c.event-1));
    else if(c.index>first())record(()=>go(c.index-1));
    return true;
  }
  function perform(move, lab=false, reported=null, fromWatch=false) {
    const c=state();
    if(!active.moves.length||c.mode==='watch'&&!fromWatch||c.mode==='physical'&&!reported)return true;
    move=lab?move:inLab(move);
    let event=eventAt();
    if(!event&&c.index<limit()){
      if(c.mode!=='physical')return true;
      go(c.index+1);event=eventAt();
    }
    if(!event||event.rotate){
      if(reported){syncPhysical(reported);if(!disturbed())return true;notice(tr('请先确认转体，再继续跟做。','Confirm the whole-cube reorientation before continuing.'))}
      return true;
    }
    if(c.offPlan&&reported){syncPhysical(reported);return true}
    if(c.error){
      if(reported){
        if(same(reported,c.error.target))advanceEvent(c.error.advance);
        else if(same(reported,c.error.before)){engine.state.override=c.error.partial?reported:null;c.error=null}
        else {engine.state.override=reported;c.error=null;c.offPlan=true;}
      }
      return true;
    }
    if(fromWatch){engine.checkpoint();c.mode='practice';c.revealed=true}
    else if(c.mode==='practice')engine.checkpoint();
    notice('');
    const before=engine.state.override||engine.stateAt();
    // Physical turns are already animated by the GAN bridge.
    const present=()=>{
      if(!reported)engine.animateMove(before,move);
      engine.render();
    };
    const nextState=reported||engine.turn(before,move);
    const planned=step().frames[step().offset[c.event]];
    const part=step().parts[event.partIndex];
    const remaining=part.lab.slice(event.index);
    const setup=part.kind==='setup'&&part.held.every(m=>m[0]==='U');
    const expected=setup?remaining:[event.lab];
    const target=engine.turn(planned,expected.join(' '));
    if(same(nextState,target)){advanceEvent(expected.length);present();return true}
    if(setup&&move[0]===event.lab[0]){
      const face=event.lab[0];
      const partial=[face,face+"'",face+'2'].find(token=>same(engine.turn(planned,token),nextState));
      if(partial||same(nextState,planned)){
        c.partial=partial??null;
        engine.state.override=partial?nextState:null;
        present();return true;
      }
    }
    if(expected.length===1&&expected[0].endsWith('2')&&move[0]===expected[0][0]&&!move.endsWith('2')&&!c.partial){
      engine.state.override=nextState;c.partial=move;present();return true;
    }
    const undo=[inverse(move)];
    const fix=moves.map(([token])=>token).find(token=>same(engine.turn(nextState,token),target));
    const correction=fix?[fix]:[...undo,...(c.partial?[inverse(c.partial)]:[]),...expected];
    if(!same(engine.turn(nextState,undo.join(' ')),before)||!same(engine.turn(nextState,correction.join(' ')),target)){
      notice(tr('实体状态已脱离步骤。请从手上的状态重新生成解法。','The physical state has diverged. Reopen the solution from the cube in your hands.'));
      c.offPlan=true;slip(c);engine.state.override=nextState;present();return true;
    }
    c.error={move,before,target,undo,fix:correction,partial:c.partial,advance:expected.length};slip(c);
    engine.state.override=nextState;present();
    return true;
  }
  const controller={
    dragFaces:[...M.FACES],render,previous,next,play,perform,pause:stop,physical:()=>state()?.mode==='physical',
    dragMove(move){
      const c=state();
      if(c.mode==='physical'){notice(tr('实体跟做中，请转动实体魔方；右键拖动可旋转视角。','Turn your physical cube; right-drag to orbit.'));return true}
      if(c.mode==='watch'){
        if(!eventAt()||eventAt().rotate){notice(tr('请先点下一步完成转体或进入下一小步；右键拖动可旋转视角。','Press Next to finish reorientation or enter the next step; right-drag to orbit.'));return true}
        return perform(move,true,null,true);
      }
      return perform(move,true);
    },
    allowHistory:()=>state()?.mode!=='physical',
    view(){
      const s=step(),target=s?.mask.focus.length===1&&eventAt()&&!disturbed()?engine.byId.get(s.mask.focus[0]):null;
      return {pose,mask:disturbed()?null:s?.mask,fm:s?.metrics,hideArrow:true,
        mark:id=>target?.stickers.includes(id)?'<circle r="8.5" fill="#12202d" stroke="white" stroke-width="1.2"/><text fill="#ffdc65" text-anchor="middle" y="4" font-size="12">★</text>':''};
    },
    key(event){
      const move=cisMove[event.key.toLowerCase()];
      if(!move)return false;
      event.preventDefault();return perform(move);
    },
    toggleGan(){
      if(engine.gan.status==='live')send('solution-request',{source:'physical'});
      else send('connection-request');
      return true;
    },
    gan({status,stickers,move,resync}){
      if(state().mode!=='physical')return;
      if(status!=='live'){
        invalidate();notice(tr('GAN 已暂停。重新核对局面后继续。','GAN paused. Verify your cube to continue.'));return;
      }
      if(!stickers)return;
      if(!active.moves.length){
        engine.state.override=stickers;
        state().offPlan=!M.isSolved([...actual()]);
      }else{
        if(move&&!resync)perform(move,true,stickers);
        const aligned=same(engine.stateAt(),stickers);
        if(!aligned||resync&&disturbed())syncPhysical(stickers);
        else if(!disturbed()&&resync)notice('');
      }
      if(move||!retryTimer||scheduledFor!==actual()||!disturbed())schedule();
    },
  };
  async function load(plan,refresh=null) {
    if(!refresh)invalidate();
    if(!plan.demo)latest=plan;
    engine.pause();
    const token=++pending, validation=M.validate([...plan.facelets]);
    if(!validation.ok){notice(tr('案例状态校验未通过。','Case state did not validate.'));return}
    notice(tr('正在求解…','Solving…'));
    try{
      const result=M.isSolved([...plan.facelets])?{moves:[],steps:[]}:await computePlan(validation.facelets,M.CENTERS.map(i=>plan.facelets[i]).join(''));
      if(token!==pending||refresh&&!refresh.current())return;
      const scheme=M.CENTERS.map(i=>plan.facelets[i]).join('');
      const base=engine.decodeFacelets(plan.facelets);
      if(plan.follow&&(engine.gan.status!=='live'||!engine.gan.stickers||!same(base,engine.gan.stickers))){
        if(engine.gan.status==='live'&&actual()){
          const last=pending;
          clearTimeout(retryTimer);
          retryTimer=setTimeout(()=>{if(last===pending&&engine.gan.status==='live')load({...plan,facelets:actual()})},300);
        }
        notice(tr('实体状态已变化，请保持魔方静止后重新打开解法。','The physical state changed. Keep the cube still and reopen the solution.'));
        return;
      }
      let a=0, rotations=[], current=base;
      const steps=result.steps.map((s,index)=>{
        const offset=[0], heldFrames=[rotations.slice()], events=[], moves=[];
        for(const [partIndex,part] of s.parts.entries()){
          for(const [i,held] of part.held.entries()){
            const rotate=part.kind==='rotate';
            events.push({partIndex,index:i,held,lab:part.lab[i],rotate});
            if(rotate)rotations.push(held);else moves.push(part.lab[i]);
            offset.push(moves.length);heldFrames.push(rotations.slice());
          }
        }
        const frames=engine.frames(current,moves),metrics=engine.metrics(frames);
        const out={...s,index,a,events,moves,offset,rotations:heldFrames,frames,metrics};
        a+=moves.length;current=frames.at(-1);
        return out;
      });
      active={plan,scheme,textScheme:result.frame?.scheme||null,frame:result.frame?.name||'',steps,moves:result.moves};
      window.dispatchEvent(new Event('solution-active'));
      engine.mount(controller,M.solvedState(Object.fromEntries([...M.FACES].map((face,i)=>[face,scheme[i]]))));
      engine.state.caseLesson={index:0,event:0,mode:plan.follow?'physical':'watch',skip:true,continuous:false,furthest:0};
      if(refresh)Object.assign(state(),{mode:refresh.mode,skip:refresh.skip,continuous:refresh.continuous});
      engine.state.layers.protect=true;
      if(steps.length){
        let index=plan.formula?steps.findIndex(s=>s.parts.some(part=>part.algName)):steps.findIndex(s=>s.group===plan.group);
        if(plan.demo&&index<0)throw Error('Demo stage missing');
        if(!plan.demo&&!plan.group&&!plan.formula&&plan.step>0){
          const at=Math.min(plan.step,result.moves.length);
          index=steps.findIndex(s=>s.a+s.count>at);
          if(index<0)index=steps.length-1;
          const current=steps[index],cursor=current.offset.findIndex(n=>n===at-current.a);
          go(index,cursor<0?current.events.length:cursor);
        }else go(Math.max(0,index));
      }
      engine.resetCamera();
      $('insight').open=innerWidth>700;
      notice(refresh&&steps.length?tr('已按当前局面更新，请看新的目标和握法。','Route updated. Check the new target and grip.'):'');engine.render();
    }catch(error){if(token===pending&&(!refresh||refresh.current()))notice(tr('求解失败：','Could not solve: ')+error.message)}
  }
  function reset() {
    invalidate();$('lblCoach').hidden=true;
    if(!active)return;
    active=null;resumePlan=null;pending++;drawer=false;
    engine.mount(null);delete document.body.dataset.lessonKind;
    for(const id of [...caseElements,'courseDrawer'])$(id).hidden=true;
    for(const id of ['pieceDetail','piecePicker','questions','before','after','steps','progress'])$(id).hidden=false;
    document.querySelector('.formula').hidden=false;document.querySelector('.practice').hidden=false;
    document.body.classList.remove('course-drawer-open');$('insight').open=true;
    notice('');engine.render();renderOutline();
    window.dispatchEvent(new Event('solution-exit'));
  }
  function openDemo(id,group=null){
    if(active&&!demo()){resumePlan={...active.plan,group:null,formula:false,step:position()};}
    const d=stageChapters.find(c=>c.id===id);if(!d)return;
    // The reproducible example exercises all eight groups in the white-up frame.
    const facelets=M.applyMoves(M.solvedState(),stageScramble).join('');
    return load({caseId:0,nodeId:0,routeKey:'demo',name:tr('标准示例','Standard example'),facelets,group:group||d.groups[0],follow:false,demo:d});
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('[data-stage-demo]');if(!link)return;
    event.preventDefault();openDemo(Number(link.dataset.stageDemo));
  });
  let requestedFormula=false;
  function reopen(formula=false) {
    requestedFormula=formula;
    send('solution-request',{source:'case'});
  }
  $('courseDrawer').onclick=()=>{drawer=!drawer;render()};
  $('back').addEventListener('click',event=>{
    if(!active||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const {caseId,nodeId,routeKey}=active.plan;
    if(!demo()&&!active.plan.detached)send('position',{caseId,nodeId,routeKey,step:position()});
    reset();
  },{capture:true});
  window.addEventListener('lesson-plan',({detail})=>{
    if(detail.type==='plan'){load({...detail,formula:requestedFormula});requestedFormula=false;return}
    if(detail.type==='case-summary'){caseName=detail.name;if(!active)renderOutline();return}
    notice(detail.status==='loading'?tr('正在求解…','Solving…'):detail.status==='failed'
      ?tr('求解失败：','Could not solve: ')+detail.reason
      :tr('当前没有可用的 GAN 状态。','No GAN state is available.'));
  });
  window.addEventListener('lesson-language',()=>{if(!active)renderOutline()});
  window.solutionLesson={
    snapshot:()=>active?{plan:active.plan,moves:active.moves,steps:active.steps,index:state().index,
      event:state().event,mode:state().mode,position:position(),pending:eventAt(),partial:state().partial,demo:demo()?.id||null}:null,
  };
  renderOutline();
  return {reset,reopen,isActive:()=>!!active,hasPlan:()=>!!latest};
}
