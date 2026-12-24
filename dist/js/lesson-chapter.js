import {createLittle} from './little.js?v=0.6.12-r10';
import {chapter} from './lesson-chapter-data.js?v=0.6.12';
import {moves, cisMove, inverse, same, escape, tr, flow} from './lesson-moves.js?v=0.6.12';
import {buildQuiz, choose, newSeed, random, runToOrder, typeText, quizPrompt} from './lesson-quiz.js?v=0.6.12';

const M=CubeModel;
const $=id=>document.getElementById(id);
const allMoves=moves.map(([move])=>move);
const progressKey='cube-logic-chapter1';
const faceViews={U:[0,Math.PI/2],D:[0,-Math.PI/2],R:[Math.PI/2,0],L:[-Math.PI/2,0],F:[0,0],B:[Math.PI,0]};
const reduced=()=>CubeView.reduced();
const htmlButton=(label,action,value='',attributes='')=>'<button type="button" data-action="'+action+'" data-value="'+escape(value)+'" '+attributes+'>'+escape(label)+'</button>';
const message=(zh,en)=>'<p role="status">'+escape(tr(zh,en))+'</p>';
const flowKey=move=>move.endsWith('2')?move[0]:move;
const samePosition=(moved,i)=>moved.indexOf(i)===i;
const typeCounts=pieces=>Object.fromEntries(['center','edge','corner'].map(type=>[type,pieces.filter(p=>p.type===type).length]));

export function attachChapter(engine,solution) {
  const {ids,pieces,byId,turn,frames,metrics,changed,displayMove,renderCube}=engine;
  const little=createLittle(engine);
  const chapterHelp=$('chapterExercise'), navigation=$('lessonNavigation');
  const seedFromURL=new URLSearchParams(location.search).get('seed');
  const baseSeed=seedFromURL!==null&&/^\d+$/.test(seedFromURL)?Number(seedFromURL)>>>0:newSeed();
  const rng=random(baseSeed);
  let current=chapter[1], animation=null, job=0, orderRunning=false, hover=null;
  const complete=new Set(loadProgress());
  const c=()=>engine.state.chapter;
  const colors=()=>engine.colors;
  const colorName=color=>tr(M.COLORS[color]?.name??color,M.COLORS[color]?.en??color);
  const note=()=>tr('与目标不同','Different from the target');
  function loadProgress(){
    try {
      const data=JSON.parse(localStorage.getItem(progressKey)||'[]');
      return Array.isArray(data)?data.filter(id=>chapter.some(section=>section.id===id)):[];
    }catch{return []}
  }
  function saveProgress(){try{localStorage.setItem(progressKey,JSON.stringify([...complete].sort()))}catch{}}
  function mark(){complete.add(current.id);saveProgress();renderNavigation()}
  function stop() {
    if(animation){
      cancelAnimationFrame(animation.frame);
      engine.state.progress=Math.floor(engine.state.progress);
      animation=null;
    }
    clearTimeout(job);job=0;orderRunning=false;
  }
  function show(base=ids, seq=[], at=0) {
    const s=engine.state;
    s.base=base;s.moves=seq;s.progress=at;s.focusStep=null;s.override=null;s.score=null;s.guess=null;
  }
  function animate(base,seq,done=()=>{},slow=false,preserveOrder=false){
    if(!preserveOrder)stop();
    show(base,seq);engine.render();
    if(!seq.length){done();return}
    if(reduced()){
      // Commit one move per animation frame for reduced motion.
      let index=0;
      const tick=()=>{
        engine.state.progress=++index;
        engine.drawCube();
        if(index<seq.length)animation.frame=requestAnimationFrame(tick);
        else{animation=null;engine.render();done()}
      };
      animation={frame:requestAnimationFrame(tick)};
      return;
    }
    let start,index=0,duration;
    const tick=now=>{
      if(start==null){start=now;duration=(slow?700:seq[index].endsWith('2')?1380:950)/CubeView.speed()}
      const f=Math.min(1,(now-start)/duration);
      engine.state.progress=index+f;
      if(f===1){index++;start=null}
      engine.drawCube();
      if(engine.state.progress<seq.length)animation.frame=requestAnimationFrame(tick);
      else{animation=null;engine.render();done()}
    };
    animation={frame:requestAnimationFrame(tick)};
  }
  const pickMoves=()=>{
    const result=[];
    for(let i=0,n=2+Math.floor(rng()*3);i<n;i++){
      result.push(choose(allMoves.filter(m=>m[0]!==result.at(-1)?.[0]),rng));
    }
    return result;
  };
  function initialize(){
    const s=engine.state;
    s.skip=true;
    show();
    s.chapter={filter:'all',tool:'inspect',picked:[],highlight:null,edge:choose(pieces.filter(p=>p.type==='edge'),rng).id,
      centerStart:ids,turns:0,centerAnswer:null,slotAnswer:null,move:'R',
      exercise:'free',target:null,origin:ids,error:null,feedback:null,answerSequence:[],
      sequence:pickMoves(),orderIndex:3,orderGuess:'',orderCount:0,orderDone:false,
      pairIndex:3,intersection:true,quizIndex:0,logged:[],seed:baseSeed};
    if(current.type==='quiz')initQuiz(baseSeed);
  }
  const quizConfig={
    basic:chapter[1].id==='1.2'?['R',"R'",'R2']:[],
    compare:chapter[4].pairs,order:chapter[3].orders,
  };
  function initQuiz(seed){
    Object.assign(c(),{seed,questions:buildQuiz(seed,current.length,engine,quizConfig),quizIndex:0,logged:[],feedback:null});
    showQuiz();
  }
  function showQuiz(){
    const q=c().questions[c().quizIndex];
    show(q?.after||q?.start||ids);
  }
  function visibility(chapterMode) {
    chapterHelp.hidden=!chapterMode;
    $('modeTag').hidden=chapterMode;
    if(solution.isActive())return;
    document.querySelector('.formula').hidden=chapterMode;
    document.querySelector('.practice').hidden=chapterMode;
    $('practiceTitle').parentElement.hidden=chapterMode;
    for(const id of ['before','after','steps','progress','pieceDetail','piecePicker','questions'])$(id).hidden=false;
    $('progress').hidden=chapterMode;
    $('before').hidden=chapterMode;$('after').hidden=chapterMode;$('steps').hidden=chapterMode;
    $('play').hidden=chapterMode;$('prev').hidden=chapterMode;$('next').hidden=chapterMode;
    $('insight').open=true;
  }
  function sectionForHash(){
    const id=location.hash.slice(1).split('/')[0];
    return chapter.find(s=>s.id===id)||chapter[1];
  }
  function open(section=sectionForHash()) {
    if(solution.isActive())return;
    current=section;hover=null;window.scrollTo(0,0);
    if(little.match()){
      visibility(true);chapterHelp.hidden=true;
      document.body.dataset.lessonKind='little';
      little.open();return;
    }
    if(section.type==='basic'){
      const demo=little.demo();
      if(demo)engine.gan.following=false;
      engine.mount(null,demo?.palette);delete document.body.dataset.lessonKind;
      if(demo){engine.state.base=demo.stickers;engine.state.skip=true;engine.state.viewBasis=null}
      visibility(false);engine.render();
      if(location.hash.endsWith('/protect'))$('formulaStart').click();
      return;
    }
    engine.mount(controller);
    document.body.dataset.lessonKind='chapter';
    initialize();visibility(true);engine.render();
  }
  function renderNavigation(){
    $('littleEntry').textContent=tr('魔方小探险','Little Explorer');
    navigation.hidden=solution.isActive();
    const selected=chapter.indexOf(current);
    const rows=chapter.map(section=>
      '<a href="#'+section.id+'" '+(section===current&&!solution.isActive()&&!little.active()?'aria-current="page"':'')+'>'+
      (complete.has(section.id)?'✓ ':'')+section.id+' '+escape(tr(...section.title))+'</a>').join('');
    const existing=$('syllabus').querySelector('.active,.chapter-links');
    if(existing){
      const sectionLinks=document.createElement('nav');sectionLinks.className='chapter-links';
      sectionLinks.setAttribute('aria-label',tr('第 1 章小节','Chapter 1 sections'));
      sectionLinks.innerHTML=rows;existing.replaceWith(sectionLinks);
      $('syllabusClear')?.remove();
      const clear=document.createElement('button');
      clear.id='syllabusClear';clear.type='button';clear.textContent=tr('清除学习记录','Clear learning history');
      clear.onclick=()=>{complete.clear();saveProgress();renderNavigation()};
      $('syllabus').append(clear);
    }
    little.navigation();
    if(little.active())return;
    if(solution.isActive()){
      $('lessonHeaderLabel').textContent=tr('逐层法','Layer by layer');
      $('lessonSectionLabel').textContent='';
      return;
    }
    $('lessonHeaderLabel').textContent=tr('魔方逻辑实验室','CUBE LOGIC LAB');
    $('lessonSectionLabel').textContent=current.id;
    navigation.innerHTML=(selected>0?'<a href="#'+chapter[selected-1].id+'">'+escape(tr('← 上一节','← Previous section'))+'</a>':'')+
      (selected<chapter.length-1?'<a href="#'+chapter[selected+1].id+'">'+escape(tr('下一节 →','Next section →'))+'</a>':'')+
      htmlButton(tr('复制本节链接','Copy section link'),'copy')+
      htmlButton(complete.has(current.id)?tr('✓ 已完成','✓ Completed'):tr('标记本节完成','Mark section complete'),'complete','',complete.has(current.id)?'disabled':'')+
      '<span id="lessonNavResult" role="status"></span>';
  }
  $('syllabus').addEventListener('click',event=>{
    const link=event.target.closest('.chapter-links a');
    if(link&&link.hash===location.hash&&solution.isActive()){
      event.preventDefault();solution.reset();
    }
  });
  navigation.onclick=async e=>{
    const action=e.target.closest('[data-action]')?.dataset.action;
    if(action==='complete')mark();
    if(action==='copy'){
      const url=new URL(location.href);
      if(!/^#1\.[1-6]/.test(url.hash))url.hash=current.id;
      try{await navigator.clipboard.writeText(url.href);$('lessonNavResult').textContent=tr('链接已复制','Link copied')}
      catch{
        const field=document.createElement('input');
        field.value=url.href;field.readOnly=true;field.setAttribute('aria-label',tr('本节链接','Section link'));
        navigation.append(field);field.select();
      }
    }
  };
  function stickerName(piece){
    return piece.stickers.map(i=>colorName(colors()[i])).join(tr('、',', '));
  }
  function renderPicker(){
    $('piecePicker').innerHTML='<p>'+tr('点选块（含背面）','Select a piece (including hidden pieces)')+'</p><div class="piece-picker">'+
      pieces.filter(p=>c().filter==='all'||c().filter===p.type).map(p=>htmlButton(p.name,'piece',p.id,
        'aria-label="'+escape(stickerName(p)+' · '+typeText(p.type))+'" aria-pressed="'+(c().picked.includes(p.id)||engine.state.selected===p.id)+'"')).join('')+'</div>';
  }
  $('piecePicker').addEventListener('click',e=>{
    const btn=e.target.closest('[data-action=piece]');
    if(btn&&current.type==='structure'&&!solution.isActive())selectPiece(btn.dataset.value);
  });
  function selectPiece(id){
    if(current.type!=='structure')return false;
    engine.change(()=>{
      const x=c(),piece=byId.get(id);
      if(x.filter!=='all'&&x.filter!==piece.type)return;
      engine.state.selected=id;
      if(x.tool==='corners'){
        if(piece.type==='corner')x.picked=x.picked.includes(id)?x.picked.filter(p=>p!==id):[...x.picked,id];
        else x.feedback='different';
        if(x.picked.length===typeCounts(pieces).corner)x.feedback='corners';
      }
      if(x.tool==='edge')x.feedback=id===x.edge?'edge':'different';
    },false);
    return true;
  }
  function renderStructure(){
    const x=c(), counts=typeCounts(pieces);
    const stickers=pieces.reduce((n,p)=>n+p.stickers.length,0);
    const selected=byId.get(engine.state.selected);
    $('questions').innerHTML='<section class="question"><h3>'+tr('魔方有哪些块？','What pieces make up the cube?')+'</h3>'+
      message('可见块 '+pieces.length+' · 贴纸 '+stickers,'Visible pieces '+pieces.length+' · Stickers '+stickers)+
      Object.entries(counts).map(([type,n])=>'<div data-type-count="'+type+'">'+escape(typeText(type))+' · '+n+' × '+pieces.find(p=>p.type===type).stickers.length+'</div>').join('')+
      '<p>'+tr('对面中心颜色：','Opposite center colors: ')+opposites().join(' · ')+'</p></section>';
    $('pieceDetail').textContent=selected?typeText(selected.type)+' · '+selected.stickers.length+' '+tr('张贴纸','stickers')+' · '+stickerName(selected):
      tr('点任意块，看类型、贴纸数和颜色。','Select a piece to see its kind, sticker count and colors.');
    renderPicker();
    const toggles=[['all',tr('全部','All')],...Object.keys(counts).map(t=>[t,typeText(t)])];
    const choices=toggles.map(([key,label])=>htmlButton(label,'filter',key,'aria-pressed="'+(x.filter===key)+'"')).join('');
    const selection=htmlButton(tr('点出所有角块','Find all corners'),'tool','corners')+
      htmlButton(tr('找一块棱','Find an edge'),'tool','edge');
    const found=x.tool==='corners'?'<p id="chapterCornerCount" role="status">'+x.picked.length+' / '+counts.corner+'</p>':x.tool==='edge'?
      '<p id="chapterEdgeTarget">'+escape(tr('找到棱块：','Find the edge: ')+stickerName(byId.get(x.edge)))+'</p>':'';
    const yesNo=(action)=>htmlButton(tr('会','Yes'),action,'yes')+htmlButton(tr('不会','No'),action,'no');
    const check=x.centerAnswer?message(
      (x.centerAnswer.correct?'猜对了 · ':'与目标不同 · ')+(x.centerAnswer.actual?'中心位置和朝向均未变。':'有中心发生变化。'),
      (x.centerAnswer.correct?'Correct · ':'Different from the target · ')+(x.centerAnswer.actual?'The centers kept their positions and orientations.':'A center changed.')):'';
    const slot=x.slotAnswer?message(
      (x.slotAnswer.correct?'猜对了 · ':'与目标不同 · ')+(x.slotAnswer.actual?'棱块全部仍在棱位。':'有棱块离开了棱位。'),
      (x.slotAnswer.correct?'Correct · ':'Different from the target · ')+(x.slotAnswer.actual?'All edges remain in edge slots.':'An edge left its slot.')):'';
    chapterHelp.innerHTML='<div class="chapter-actions" role="group" aria-label="'+tr('按类型显示','Filter by piece type')+'">'+choices+'</div>'+
      '<div class="chapter-actions">'+selection+'</div>'+found+choiceFeedback(x)+
      '<section><h3>'+tr('转动几下，中心会动吗？','Turn a few times. Do centers move?')+'</h3>'+
      '<div class="chapter-actions">'+htmlButton(tr('转一下面','Make a turn'),'one-turn')+yesNo('center-check')+'</div>'+check+'</section>'+
      '<section><h3>'+tr('棱块能转到角的位置吗？','Can an edge move to a corner slot?')+'</h3>'+
      '<div class="chapter-actions">'+yesNo('slot-check')+'</div>'+slot+'</section>';
  }
  function opposites(){
    const unused=new Set([...M.FACES]), pairs=[];
    for(const face of unused){
      const opposite=[...unused].find(f=>engine.dot(M.FACE_NORMAL[face],M.FACE_NORMAL[f])===-1);
      const a=M.CENTERS[M.FACES.indexOf(face)],b=M.CENTERS[M.FACES.indexOf(opposite)];
      pairs.push(escape(colorName(colors()[a])+' / '+colorName(colors()[b])));unused.delete(opposite);
    }
    return pairs;
  }
  function direction(move){
    const {start,after}=flow(M,move);
    const face=i=>M.FACES[Math.floor(i/9)];
    const path=[face(start)], identities=M.GEOM.map((_,i)=>i);
    for(let at=after,k=1;at!==start&&k<=M.FACES.length;k++){
      path.push(face(at));at=turn(identities,move).indexOf(at);
    }
    path.push(face(start));
    const swapped=changed(ids,turn(ids,move)), counts=typeCounts(swapped);
    const from=M.GEOM[start],to=M.GEOM[after];
    const around=from.n[2]===1&&!move.endsWith('2')
      ? to.n[1]>0?tr('前面贴纸向上','Front stickers travel up')
      :to.n[1]<0?tr('前面贴纸向下','Front stickers travel down')
      :to.n[0]<0?tr('前面贴纸向左','Front stickers travel left')
      :tr('前面贴纸向右','Front stickers travel right'):'';
    return '<p id="chapterFlow" data-move="'+escape(move)+'">'+escape(displayMove(move)+' · '+path.join(' → '))+'</p>'+
      '<p>'+escape(around)+'</p>'+message(counts.corner+' 角 · '+counts.edge+' 棱',counts.corner+' corners · '+counts.edge+' edges');
  }
  function renderCards(action='move'){
    $('cards').innerHTML=moves.map(([move,key])=>htmlButton(displayMove(move)+' · '+key,action,move,
      'data-chapter-move="'+escape(move)+'" aria-pressed="'+(c().move===move)+'"')).join('');
    $('cards').querySelectorAll('[data-chapter-move]').forEach(b=>{
      const on=()=>{if(current.type==='notation'){hover=b.dataset.chapterMove;engine.drawCube();$('questions').innerHTML=direction(hover)}};
      const off=()=>{if(current.type==='notation'){hover=null;engine.drawCube();$('questions').innerHTML=direction(c().move)}};
      b.onpointerenter=on;b.onfocus=on;b.onpointerleave=off;b.onblur=off;
    });
  }
  function choiceFeedback(x){
    if(!x.feedback)return '';
    const labels={
      different:note(),correct:tr('识别正确','Correct move'),target:tr('状态已到达目标。','Target reached.'),
      half:tr('继续同方向转四分之一圈。','Make another quarter-turn in the same direction.'),
      corners:tr('角块已找齐','All corners found'),edge:tr('已找到目标棱块','Target edge found'),
    };
    const answer=x.feedback.type==='unrestored'?tr('与目标不同 · 还有 '+x.feedback.n+' 块没回位',
      'Different from the target · '+x.feedback.n+' pieces are out of place'):labels[x.feedback];
    return '<p id="chapterFeedback" role="status">'+escape(answer)+'</p>';
  }
  function renderNotation(){
    const x=c();
    renderCards();
    $('questions').innerHTML=direction(hover||x.move);
    chapterHelp.innerHTML='<div class="chapter-actions">'+htmlButton(tr('正对所选面看','Face the selected side'),'face-demo')+
      htmlButton(tr('认动作','Identify a move'),'exercise','recognize')+htmlButton(tr('做动作','Do a move'),'exercise','perform')+'</div>'+
      (x.exercise==='recognize'?'<h3>'+tr('对照前后，选择一个记号','Compare before and after. Choose a turn.')+'</h3><div class="chapter-actions">'+
        htmlButton(tr('前','Before'),'compare-state','before')+htmlButton(tr('后','After'),'compare-state','after')+
        (x.feedback&&x.chosen!==x.target?htmlButton(tr('看我选的结果','View my result'),'compare-state','chosen'):'')+'</div>':
      x.exercise==='perform'?'<h3>'+escape(tr('做出：','Perform: ')+displayMove(x.target))+'</h3>':'')+
      choiceFeedback(x)+(x.error?'<div class="chapter-actions">'+
        htmlButton(tr('撤销上一步','Undo last move')+' · '+x.error.undo,'recover','undo')+
        htmlButton(tr('改到目标','Reach target')+' · '+x.error.fix.join(' '),'recover','target')+'</div>':'');
  }
  function renderInverse(){
    const x=c(), formula=current.orders[x.orderIndex];
    renderCards('add-inverse');
    $('questions').innerHTML='<h3>'+tr('一个动作怎样撤销？','How do you undo one move?')+'</h3>'+
      '<p> X → X′ · X2 = X X = X′ X′ · X′ = X X X</p>'+
      '<h3>'+tr('动作串怎样撤销？','How do you undo a sequence?')+'</h3><p>'+tr('从最后一步开始，逐个取反。','Start at the last move and invert each one.')+'</p>';
    const orderOptions=current.orders.map((s,i)=>'<option value="'+i+'" '+(i===x.orderIndex?'selected':'')+'>'+escape(s.join(' '))+'</option>').join('');
    chapterHelp.innerHTML='<h3>'+tr('写出撤销序列','Build the inverse')+' · <code>'+escape(x.sequence.join(' '))+'</code></h3>'+
      '<p id="chapterInverseDraft" role="status">'+escape(x.answerSequence.join(' '))+'</p>'+
      '<div class="chapter-actions">'+htmlButton(tr('检查','Check'),'check-inverse','',x.answerSequence.length?'':'disabled')+
      htmlButton(tr('删最后一下','Remove last turn'),'clear-inverse')+
      htmlButton(tr('新序列','New sequence'),'new-inverse')+htmlButton(tr('试 R U','Try R U'),'example-inverse')+'</div>'+
      choiceFeedback(x)+
      '<hr><h3>'+tr('先猜要重复几次','Predict the order')+'</h3>'+
      '<div class="chapter-actions"><label>'+tr('公式','Sequence')+' <select id="chapterOrder">'+orderOptions+'</select></label>'+
      '<label>'+tr('我的猜测','My prediction')+' <input id="chapterOrderGuess" type="number" min="1" value="'+escape(x.orderGuess)+'"></label></div>'+
      '<div class="chapter-actions">'+htmlButton(orderRunning?tr('暂停','Pause'):tr('播放并计数','Play and count'),'order-play')+
      htmlButton(tr('快进到回原样','Fast-forward to solved'),'order-fast')+'</div>'+
      '<p id="chapterOrderCount" role="status">'+escape(formula.join(' ')+' · '+tr('已重复 ','Repetitions: ')+x.orderCount+
        (x.orderDone?' · '+tr('已回到原样','Back to the start'):'')+
        (x.orderDone&&x.orderGuess?' · '+(+x.orderGuess===x.orderCount?tr('猜对了','Correct prediction'):note()):''))+'</p>';
  }
  function formulaMetrics(pair){
    return metrics(frames(ids,[...pair,...pair.map(inverse)]));
  }
  function groupFor(face){return pieces.filter(piece=>engine.dot(piece.p,M.FACE_NORMAL[face])===1)}
  function comparison(){
    const pair=current.pairs[c().pairIndex],a=turn(ids,pair.join(' ')),b=turn(ids,pair.toReversed().join(' '));
    return {pair,a,b,diff:changed(a,b),intersection:groupFor(pair[0]).filter(p=>groupFor(pair[1]).includes(p))};
  }
  function renderCompare(){
    const x=c(), {pair,a,b,diff,intersection}=comparison();
    const renderHalf=(state,label)=>'<figure><svg viewBox="0 0 340 315" role="img" aria-label="'+escape(label)+'">'+
      renderCube(state,null,0,{thumb:true,emphasis:new Set(diff.map(p=>p.id))})+'</svg><figcaption>'+escape(label)+'</figcaption></figure>';
    const explain=intersection.length?tr('两层共用块会受两次转动影响，交换顺序可能改变结果。','Shared pieces are affected by both turns. Swapping the order can change the result.'):
      tr('两层没有公共块，借出的块全部回到原位。','The layers share no pieces. All borrowed pieces return.');
    const results=[['R','L'],['R','U']].map(pair=>{
      const fm=formulaMetrics(pair);
      return '<p data-formula-result="'+pair.join('')+'"><code>'+escape([...pair,...pair.map(inverse)].join(' '))+'</code> · '+
        escape(tr('净改变 '+fm.net.length+' · 借出后归还 '+fm.borrow.length,'Net changed '+fm.net.length+' · Borrowed and returned '+fm.borrow.length))+'</p>';
    }).join('');
    const intersections=typeCounts(intersection);
    $('questions').innerHTML='<div class="question"><h3>'+tr('哪些块两层共用？','Which pieces do the layers share?')+'</h3>'+
      '<p id="chapterIntersection">'+escape(tr(intersection.length+' 块 · '+intersections.corner+' 角、'+intersections.edge+' 棱',
        intersection.length+' pieces · '+intersections.corner+' corners, '+intersections.edge+' edges'))+'</p><p>'+escape(explain)+'</p></div>'+results;
    chapterHelp.innerHTML='<label>'+tr('选择两面','Choose two faces')+' <select id="chapterPair">'+
      current.pairs.map((p,i)=>'<option value="'+i+'" '+(i===x.pairIndex?'selected':'')+'>'+p.join(' / ')+'</option>').join('')+'</select></label>'+
      htmlButton(tr('高亮交集','Highlight overlap'),'intersection','', 'aria-pressed="'+x.intersection+'"')+
      '<div class="chapter-side-by-side">'+renderHalf(a,pair.join(' '))+renderHalf(b,pair.toReversed().join(' '))+'</div>'+
      '<p id="chapterDiff" role="status">'+escape(tr('两边相差 '+diff.length+' 块','The two results differ by '+diff.length+' pieces'))+'</p>'+
      '<p>'+tr('后面每个公式，都是有控制的借出—归还。','The formulas ahead use controlled borrowing and returning.')+'</p>'+
      (parent!==window?htmlButton(tr('在我的解法中看公式','See a formula in My solution'),'solution')+' ':'')+
      '<a class="chapter-link" href="#1.2/protect">'+tr('查看 R 课的保护区','Open the R lesson’s protected view')+'</a>';
  }
  function renderQuiz(){
    const x=c(), q=x.questions[x.quizIndex], total=x.questions.length;
    $('questions').innerHTML='<div class="question"><h3>'+tr('本章进度','Quiz progress')+'</h3>'+
      '<p>'+x.logged.length+' / '+total+'</p><p>'+escape(tr('随机种子 ','Seed ')+x.seed)+'</p></div>';
    if(!q){
      const score=x.logged.filter(a=>a.correct).length;
      const missed=[...new Set(x.logged.filter(a=>!a.correct).map(a=>a.section))];
      chapterHelp.innerHTML='<h3 id="quizScore">'+escape(tr('得分 ','Score ')+score+' / '+total)+'</h3>'+
        (missed.length?'<p>'+tr('建议重学 ','Revisit ')+missed.map(id=>'<a href="#'+id+'">'+id+'</a>').join(' · ')+'</p>':'')+
        htmlButton(tr('再来一次','Try again'),'quiz-retry');
      return;
    }
    const result=x.logged[x.quizIndex];
    chapterHelp.innerHTML='<p>'+escape(tr('随机种子 ','Seed ')+x.seed)+'</p><h3 id="quizQuestion">'+escape(quizPrompt(q))+'</h3>'+
      '<div class="chapter-actions" role="group" aria-labelledby="quizQuestion">'+q.choices.map((choice,i)=>
        htmlButton(q.type==='structure'?typeText(choice):choice,'quiz-choice',i,result?'disabled':'')).join('')+'</div>'+
      (result?'<p id="quizFeedback" role="status">'+escape((result.correct?tr('正确','Correct'):note())+' · '+(q.type==='structure'?typeText(q.answer):q.answer))+'</p>'+
        '<div class="chapter-actions">'+(!result.correct?htmlButton(tr('看演示','Show demonstration'),'quiz-show'):'')+
        htmlButton(x.quizIndex+1===total?tr('看成绩','See score'):tr('下一题','Next question'),'quiz-next')+'</div>':'');
  }
  function view(){
    const x=c();
    if(!x)return {};
    if(current.type==='structure'){
      const dim=x.filter==='all'?[]:pieces.filter(p=>p.type!==x.filter).map(p=>p.id);
      const emphasis=(x.highlight?pieces.filter(p=>p.type===x.highlight).map(p=>p.id):[]).concat(x.picked);
      return {dim:new Set(dim),emphasis:new Set(emphasis),hideArrow:true};
    }
    if(current.type==='notation'){
      return {preview:hover||x.move,hideArrow:x.exercise==='recognize'&&!hover&&!animation,
        emphasis:new Set(x.exercise==='recognize'&&x.compareType==='chosen'&&x.chosen?
          changed(x.targetState,turn(x.origin,x.chosen)).map(p=>p.id):[])};
    }
    if(current.type==='compare'&&x.intersection){
      const {pair,intersection}=comparison();
      return {hideArrow:true,emphasis:new Set(intersection.map(p=>p.id)),
        secondary:new Set([...groupFor(pair[0]),...groupFor(pair[1])].filter(p=>!intersection.includes(p)).map(p=>p.id))};
    }
    if(current.type==='quiz'){
      const piece=x.questions[x.quizIndex]?.piece;
      return {hideArrow:!animation,emphasis:new Set(piece?[piece]:[])};
    }
    return {hideArrow:!animation};
  }
  const views={structure:renderStructure,notation:renderNotation,inverse:renderInverse,compare:renderCompare,quiz:renderQuiz};
  function render(){
    $('title').textContent=tr(...current.title);
    $('subtitle').textContent=tr(...current.prompt);
    $('modeTag').hidden=true;
    $('insightTitle').textContent=tr('看懂变换','Understand the turn');
    $('cubehint').textContent=engine.state.orbit?tr('拖动旋转视角','Drag to orbit'):
      tr('拖动可见面转层 · 空白处旋转视角','Drag a visible face to turn · background to orbit');
    $('lessonGanFollow').hidden=true;
    $('piecePicker').hidden=current.type!=='structure';$('pieceDetail').hidden=current.type!=='structure';
    $('cards').textContent='';
    views[current.type]();
    $('stepText').textContent=engine.state.moves.length?tr('第 ','Step ')+Math.floor(engine.state.progress)+' / '+engine.state.moves.length:'';
  }
  function perform(move) {
    if(current.type==='inverse'){
      engine.change(()=>{c().answerSequence=[...c().answerSequence,move];c().feedback=null},false);
      return true;
    }
    if(current.type==='compare'||current.type==='quiz')return true;
    const x=c();
    if(current.type==='structure'){
      const base=engine.stateAt();
      engine.checkpoint();
      x.turns++;x.centerAnswer=null;
      animate(base,[move]);
      return true;
    }
    if(x.exercise==='recognize'){
      engine.checkpoint();
      x.chosen=move;
      if(same(turn(x.origin,move),x.targetState)){
        x.feedback='correct';show(x.targetState);
        engine.render();return true;
      }
      x.feedback='different';x.compareType='after';
      animate(x.origin,[x.target],()=>engine.render(),true);
      return true;
    }
    if(x.error)return true;
    const base=engine.stateAt(), after=turn(base,move);
    engine.checkpoint();x.move=move;
    if(x.exercise==='perform'){
      if(same(after,x.targetState)){x.feedback='target';x.partial=null;}
      else if(x.target.endsWith('2')&&move[0]===x.target[0]&&!move.endsWith('2')&&!x.partial){
        x.partial=move;x.feedback='half';
      }
      else{
        const undo=inverse(move);
        const direct=allMoves.find(candidate=>same(turn(after,candidate),x.targetState));
        x.error={undo,fix:direct?[direct]:[undo,...(x.partial?[inverse(x.partial)]:[]),x.target],before:base};
        x.feedback='different';
      }
    }
    animate(base,[move]);
    return true;
  }
  function beginExercise(exercise){
    engine.change(()=>{
      Object.assign(c(),{exercise,origin:ids,target:choose(allMoves,rng),feedback:null,chosen:null,error:null,partial:null,compareType:'after'});
      c().targetState=turn(ids,c().target);
      show(exercise==='recognize'?c().targetState:ids);
    },false);
  }
  function demonstrateFace(){
    const move=flowKey(c().move), s=engine.state;
    const origin=engine.stateAt(), yaw=s.yaw,pitch=s.pitch;
    const [frontYaw,frontPitch]=faceViews[move[0]];
    engine.checkpoint();
    Object.assign(s,{yaw:frontYaw,pitch:frontPitch});
    // Even if the highlighted card uses a suffix, the face-on demo shows its clockwise turn.
    const clockwise=move[0];
    animate(origin,[clockwise],()=>{
      Object.assign(engine.state,{yaw,pitch});
      animate(origin,[clockwise],()=>engine.render(),true);
    },true);
  }
  function centerCheck(value){
    const actual=pieces.filter(p=>p.type==='center').every(p=>engine.equalPiece(c().centerStart,engine.stateAt(),p));
    engine.change(()=>{c().centerAnswer={actual,correct:(value==='no')===actual};c().highlight='center';c().filter='all'},false);
  }
  function slotCheck(value){
    const seq=M.randomScramble(6,rng).split(' '), base=engine.stateAt(), after=turn(base,seq.join(' '));
    const edges=pieces.filter(p=>p.type==='edge');
    const actual=edges.every(p=>M.GEOM[after.indexOf(p.stickers[0])].p.filter(Boolean).length===p.stickers.length);
    engine.checkpoint();c().highlight='edge';c().filter='all';c().slotAnswer=null;
    animate(base,seq,()=>{c().slotAnswer={actual,correct:(value==='no')===actual};engine.render()});
  }
  function runInverse(){
    const x=c(), base=turn(ids,x.sequence.join(' '));
    const after=turn(base,x.answerSequence.join(' '));
    const n=changed(ids,after).length;
    engine.checkpoint();
    x.feedback=n?{type:'unrestored',n}:'target';
    animate(base,x.answerSequence,()=>{
      if(n)animate(base,x.sequence.toReversed().map(inverse),()=>engine.render(),true);
    });
  }
  function order(fast){
    if(orderRunning&&!fast){stop();engine.render();return}
    stop();
    const x=c(), sequence=current.orders[x.orderIndex];
    engine.checkpoint();
    x.orderCount=0;x.orderDone=false;
    let next=ids;
    const one=()=>{
      next=turn(next,sequence.join(' '));x.orderCount++;
      x.orderDone=same(next,ids);show(next);
    };
    orderRunning=true;
    if(fast){
      const tick=()=>{
        for(let i=0;i<12&&!x.orderDone;i++)one();
        if(x.orderDone)orderRunning=false;
        engine.render();
        if(orderRunning)job=setTimeout(tick,16);
      };
      tick();return;
    }
    const tick=()=>{
      animate(next,sequence,()=>{
        one();
        if(x.orderDone){orderRunning=false;job=0}
        engine.render();
        if(orderRunning)job=setTimeout(tick,reduced()?100:170/CubeView.speed());
      },false,true);
    };
    tick();
  }
  function quizAction(action,value){
    const x=c(), q=x.questions[x.quizIndex];
    if(action==='quiz-choice'&&q&&x.logged.length===x.quizIndex){
      engine.change(()=>x.logged.push({section:q.section,choice:q.choices[+value],correct:q.choices[+value]===q.answer}),false);
    }
    if(action==='quiz-next'&&q&&x.logged.length>x.quizIndex){
      engine.change(()=>{x.quizIndex++;showQuiz();if(x.quizIndex===x.questions.length)mark()},false);
    }
    if(action==='quiz-retry')engine.change(()=>initQuiz((x.seed+1)>>>0),false);
    if(action==='quiz-show'&&q){
      engine.checkpoint();animate(q.start||ids,q.demo);
    }
  }
  const actions={
    filter(value){engine.change(()=>c().filter=value,false)},
    tool(value){
      engine.change(()=>{
        Object.assign(c(),{tool:value,filter:'all',highlight:null,picked:[],feedback:null});
        if(value==='edge')c().edge=choose(pieces.filter(p=>p.type==='edge'&&p.id!==c().edge),rng).id;
      },false);
    },
    'one-turn'(){perform(choose(allMoves,rng))},
    'center-check':centerCheck,'slot-check':slotCheck,
    'face-demo':demonstrateFace,exercise:beginExercise,
    'compare-state'(value){
      engine.change(()=>{
        c().compareType=value;
        show(value==='before'?c().origin:value==='chosen'?turn(c().origin,c().chosen):c().targetState);
      },false);
    },
    recover(value){
      const {error}=c(), x=c();
      const currentState=engine.stateAt(), sequence=value==='undo'?[error.undo]:error.fix;
      const target=value==='undo'?error.before:x.targetState;
      if(!same(turn(currentState,sequence.join(' ')),target))return;
      engine.checkpoint();x.error=null;x.feedback=value==='undo'?null:'target';
      if(value==='target')x.partial=null;
      animate(currentState,sequence);
    },
    'check-inverse':runInverse,
    'clear-inverse'(){engine.change(()=>{c().answerSequence.pop();c().feedback=null},false)},
    'new-inverse'(){engine.change(()=>{c().sequence=pickMoves();c().answerSequence=[];c().feedback=null;show()},false)},
    'example-inverse'(){engine.change(()=>{c().sequence=current.example.slice();c().answerSequence=[];c().feedback=null;show()},false)},
    'order-play'(){order(false)},'order-fast'(){order(true)},
    intersection(){engine.change(()=>c().intersection=!c().intersection,false)},
    solution(){solution.reopen(true)},
  };
  function localAction(event) {
    const button=event.target.closest('button[data-action]');
    if(!button||!c()||solution.isActive())return;
    const {action,value}=button.dataset;
    if(action==='move'||action==='add-inverse')perform(value);
    else if(action.startsWith('quiz-'))quizAction(action,value);
    else actions[action]?.(value);
  }
  chapterHelp.addEventListener('click',localAction);
  $('cards').addEventListener('click',localAction);
  chapterHelp.addEventListener('change',({target})=>{
    if(target.id==='chapterPair')engine.change(()=>c().pairIndex=+target.value,false);
    if(target.id==='chapterOrder')engine.change(()=>{
      Object.assign(c(),{orderIndex:+target.value,orderGuess:'',orderCount:0,orderDone:false});show();
    },false);
  });
  chapterHelp.addEventListener('input',({target})=>{
    if(target.id==='chapterOrderGuess')c().orderGuess=target.value;
  });
  const controller={
    dragFaces:[...M.FACES],view,render,perform,pick:selectPiece,pause:stop,
    key(event){
      const move=cisMove[event.key.toLowerCase()];
      if(!move)return false;
      event.preventDefault();return perform(move);
    },
  };
  window.addEventListener('lesson-render',renderNavigation);
  window.addEventListener('hashchange',()=>{
    if(!little.match()&&!/^#1\.[1-6](?:\/protect)?$/.test(location.hash)&&location.hash!=='')return;
    if(solution.isActive())solution.reset();
    else open();
  });
  window.addEventListener('solution-active',()=>{
    stop();chapterHelp.hidden=true;$('modeTag').hidden=false;
    for(const id of ['play','prev','next'])$(id).hidden=false;
  });
  window.addEventListener('solution-exit',()=>open());
  window.chapterLesson={
    snapshot:()=>({id:current.id,palette:colors().slice(),chapter:c()?structuredClone(c()):null}),
    facts:{
      flow:move=>flow(M,move),
      order:sequence=>runToOrder(ids,sequence,turn),
      compare:(a,b)=>changed(turn(ids,a+' '+b),turn(ids,b+' '+a)).map(p=>p.id),
      formula:(a,b)=>{const f=formulaMetrics([a,b]);return {net:f.net.map(p=>p.id),borrow:f.borrow.map(p=>p.id)}},
    },
  };
  if(sectionForHash().type!=='basic'||location.hash)open();
  else renderNavigation();
}
