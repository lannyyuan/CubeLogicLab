import {cisMove,inverse,same,tr} from './lesson-moves.js?v=0.6.12';
import {sendGanMessage} from './gan-lesson-channel.js?v=0.6.12-r1';
export function createLittle(E){
const reconnect=document.createElement('button');
reconnect.type='button';reconnect.id='littleReconnect';reconnect.hidden=true;
document.getElementById('lessonGanFollow').after(reconnect);
function requestConnection(){
 auto=true;
 sendGanMessage(window.parent,'connection-request');
}
reconnect.onclick=requestConnection;
const verify=document.createElement('button');
verify.id='littleVerify';verify.type='button';verify.hidden=true;
verify.onclick=()=>{if(physical&&live())sendGanMessage(window.parent,G.health==='lag'?'refresh-request':'verify-request')};
reconnect.after(verify);
const $=id=>document.getElementById(id), M=CubeModel,ids=Array.from({length:54},(_,i)=>i),mv=(s,a)=>M.applyMoves(s,a),seq="L' B2 R' B2 U2 L U'",last="R U R' U' R' F R2 U' R' U' R U R' F'",door=" U R' D' R";
const setups=[seq+" L R'",seq+" L",seq,"",last+door.repeat(3),last+" R' D' R",last,""];
const patterns=["B' R' D' B R D R R F","L B R F F' D' B' R F","B' F D' U' U' B F' R F","D D D F F R' D' L B"];
const titles=['找朋友','排排坐','躲猫猫','搭积木','借一下，还回来','我的第一面','发现秘密','自由玩'];
const tasks=['把一颗小星星送到顶面，坐在笑脸左边。','在顶面把三格排成一条线，对齐目标图。','保住三个圆圈，再接一位新朋友到笑脸旁边。','把顶面的星星摆成图里的形状，位置和方向都要对齐。','让带圈的十字回来，再多拼好一个角。','把顶面九格变成同一种颜色，旁边先不用管。','顶面拼好了！看看正面最上面一排，点出和正面中心不同色的那一格。','每转一次，看看哪些小块跟着跑了。'];
const notes=['找找正面左边的星星，怎样才能把它送上去？','笑脸右边已经坐了一位朋友，左边还空着。','直接推右列会挤走谁？试试看，随时可以撤销。','图中浅灰的格子放什么颜色都可以。','把右列当成一扇门。打开门，送朋友，再关门。','只差一点点！途中暂时弄乱也没关系。','正面就是摆正后朝向你的左下方那一面。','试着拼一个你喜欢的图案，再换个角度看。'];
const parents=['先找顶面中心和正面同色的星星。让孩子预测抬起哪一列，别急着指出答案。','问孩子能否把三格排成一条线。鼓励试试另一种方向。','先试右列向上，看圈有没有少。撤销后把顶面转一下，让空位对着新朋友，再试一次。','从轮廓开始，辨认缺的部位。目标图允许旋转，多余的同色格无妨。','请孩子指出开门前需要保护的格子。允许短暂拆开，最后检查原来的圈是否都回来了。','孩子拼好一面就庆祝。鼓励再做一遍，不用提示。','让孩子观察侧面与中心。四侧上排分别与各自中心同色，才是完整第一层。','先随手转几次，再想办法恢复。'];
const cn={R:'红',O:'橙',Y:'黄',B:'蓝',G:'绿',W:'白'};

// Older cached models expose face normals but not the rotation table.
const schemeList=M.ROTATIONS?M.ROTATIONS.map(r=>M.CENTERS.map(i=>M.solvedState()[r.perm[i]]).join('')):
 [...M.FACES].flatMap(up=>[...M.FACES].filter(front=>!E.dot(M.FACE_NORMAL[up],M.FACE_NORMAL[front])).map(front=>{
  const [x,y,z]=M.FACE_NORMAL[up],[a,b,c]=M.FACE_NORMAL[front],right=[y*c-z*b,z*a-x*c,x*b-y*a];
  const axes=[M.FACE_NORMAL[up],right,M.FACE_NORMAL[front]];
  return [...axes,...axes.map(v=>v.map(t=>-t))].map(v=>M.DEFAULT_SCHEME[[...M.FACES].find(f=>E.dot(M.FACE_NORMAL[f],v)===1)]).join('')
 }));
let theme='W',scheme,level=0,shape=0,s,initial,history=[],rings=[],done=[],won=false,tip='';
try{done=JSON.parse(localStorage.getItem('cube-little-1'))||[]}catch{}
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8]],cross=[1,3,4,5,7],corners=[0,2,6,8],forms=[[0,3,6,7,8],[0,1,2,4,7],cross,[0,1,3,4]],labels=['L 形','T 形','十字','方块'];
const masks=forms.map(v=>{let a=[v];for(let i=0;i<3;i++)a.push(a[i].map(j=>[2,5,8,1,4,7,0,3,6][j]));return a});
const dirs=[['左列',"L'",'L','↑','↓'],['上层','U',"U'",'←','→'],['右列','R',"R'",'↑','↓'],['正面',"F'",'F','↶','↷'],['下层',"D'",'D','←','→'],['背面','B',"B'",'↶','↷']];
const ops=dirs.flatMap(d=>d.slice(1,3)),words={};dirs.forEach(([name,a,b,x,y])=>{words[a]=name+x;words[b]=name+y});
const key=()=>level===3?'3-'+shape:''+level,has=i=>i===3?labels.every((_,j)=>done.includes('3-'+j)):done.includes(''+i);
const covers=(a,v)=>v.every(i=>a[i]<9),keep=a=>rings.every(x=>a.indexOf(x)<9),count=(a,ix)=>ix.filter(i=>a[i]<9).length,inv=m=>inverse(m);
function pass(a){
 if(fixedGoal&&phase==='play'&&!covers(a,fixedGoal))return false;
 switch(level){
 case 0:return covers(a,[3,4]);
 case 1:return lines.some(l=>covers(a,l));
 case 2:return keep(a)&&[[1,4,7],[3,4,5]].some(l=>l.every(i=>rings.includes(a[i])))&&count(a,cross)>=4;
 case 3:return masks[shape].some(l=>covers(a,l));
 case 4:return cross.every(i=>rings.includes(a[i]))&&count(a,corners)>count(initial,corners);
 case 5:return a.slice(0,9).every(i=>i<9);
 default:return false;
 }}
// Search only when the physical state changes, never on animation frames.
// Every arrow comes from a sequence checked against the lesson's own predicate.
const turns=ops.map(m=>mv(ids,m));
let plan=null,fixedGoal=null;
function search(a,goal,depth){
 const stack=Array.from({length:depth},()=>Array(54)),path=[];
 function visit(state,n,prev){
   if(!n)return goal(state);
   for(let j=0;j<ops.length;j++){
     if(prev>=0&&(prev^1)===j)continue;
     const next=stack[n-1],perm=turns[j];
     for(let i=0;i<54;i++)next[i]=state[perm[i]];
     path.push(ops[j]);
     if(visit(next,n-1,j))return true;
     path.pop();
   }
   return false
 }
 for(let n=1;n<=depth;n++)if(visit(a,n,-1))return path.slice();
 return []
}
function coaching(deep=false){
 const id=[key(),phase,...rings,history.length].join(':');
 if(plan?.state===s&&plan.id===id&&(!deep||plan.deep||plan.moves.length))return plan;
 const preparing=phase==='choose',goal=preparing?suitable:pass;
 const moves=(!preparing||[2,4].includes(level))&&level<6&&!won&&(preparing||phase==='play')?
   search(s,goal,deep?5:level<2?3:2):[];
 const end=moves.reduce(mv,s);
 const choices=[[[3,4]],lines,
   cross.filter(i=>i!==4).map(i=>cross.filter(j=>j!==i)),masks[shape],
   corners.map(i=>[...cross,i]),[ids.slice(0,9)],[[18,19,20]],[]][level];
 const options=preparing&&level===2?[[1,4,7],[3,4,5]]:preparing&&level===4?[cross]:choices;
 if(level===4&&!preparing)options.sort((a,b)=>Number(initial[a[5]]<9)-Number(initial[b[5]]<9));
 const target=(phase==='play'&&fixedGoal)||options.slice().sort((a,b)=>count(end,b)-count(end,a)||(level===4?0:count(s,b)-count(s,a)))[0]||[];
 const dest=target.find(i=>s[i]>=9&&end[i]<9);
 const source=dest===undefined?-1:s.indexOf(end[dest]);
 return plan={state:s,id,deep,moves,target,source,dest}
}
function position(i){
 const j=i%9;
 return tr(['顶面','右面','正面','底面','左面','背面'][Math.floor(i/9)]+
  ['左上','上中','右上','中左','中心','中右','左下','下中','右下'][j],
  ['top','right','front','bottom','left','back'][Math.floor(i/9)]+' '+(j+1))
}
function physicalNote(c){
 if(level===6)return tr('比较正面最上排和正面中心，哪一格不同色？','Compare the front row with its centre.');
 if(level===7)return tr('自由转动，观察手中的颜色变化。','Turn freely and watch the colours.');
 if(level===2&&phase==='choose')return tr('先把顶面中间一排或一列拼好，再保护它。','First make a line through the centre.');
 if(level===4&&phase==='choose')return tr('先拼顶面十字，再添一个角。','Make a cross before adding a corner.');
 if(c.source<0)return tr('观察目标图里缺的格子。','Look for the missing tiles.');
 return tr('找'+position(c.source)+'的'+cn[scheme[0]]+'色星星，送到'+position(c.dest)+'。','Bring the star at '+position(c.source)+' to '+position(c.dest)+'.')
}

function nextHint(){
 let pocket=null;
 const example=[["L'"],["L'"],['U','R'],[],["R'",'D','R'],["R'",'D','R']][level];
 if(same(initial,preset())&&example&&example[history.length]&&history.every((m,i)=>m===example[i]))return example[history.length];
 function find(a,n,prev,first){
 if(!n)return pass(a)?first:null;
 for(let op of ops){if(prev&&inv(prev)===op)continue;let y=mv(a,op);
 if(level===2&&keep(a)&&!keep(y))continue;
 let r=find(y,n-1,op,first||op);if(r)return r}return null}
 for(let k=1;k<=3;k++){pocket=find(s,k);if(pocket)return pocket}
 const trail=[];for(const m of history){if(trail.at(-1)===inv(m))trail.pop();else trail.push(m)}return trail.length?inv(trail.at(-1)):null;
}

const names=['Find a friend','Three in a row','Make room','Make shapes','Borrow and restore','My first face','Spot the difference','Free play'];
const goals=['Place a star to the left of the top centre.','Make the line shown on top.','Keep the three circled stickers in line and add a new edge.','Match the pattern exactly.','Restore the circled cross and add a corner.','Make the top one colour. Ignore the sides.','Which front sticker in the top row differs from the front centre?','Try any turn.'];
const advice=['Ask which star will come up.','Follow the highlighted line.','Try right up. Undo it and make room on top first.','Grey cells are optional.','Open the door, turn the bottom, close the door.','A single colour on top is enough.','Check all four side rows against their centres.','Try reversing a few moves.'];
const active=()=>document.body.dataset.lessonKind==='little',match=()=>/^#0\.[1-8]$/.test(location.hash);
const preset=()=>mv(ids,level===3?patterns[shape]:setups[level]);
const title=i=>tr(titles[i],names[i]),desc=m=>tr(words[m]||m,m);
const pal=()=>scheme.split('').flatMap(c=>Array(9).fill(c));
const G=E.gan;
let physical=false,auto=true,future=[],message='',worker=null,route=[],phase='play',pending=null;
const live=()=>G.status==='live'&&G.stickers;
const visible=()=>window.parent===window||!window.frameElement?.hidden;
function cancel(){worker?.terminate();worker=null;route=[];pending=null}
function ready(a){
 initial=s=a.slice();history=[];future=[];tip='';won=false;
 rings=level===2?[[1,4,7],[3,4,5]].find(l=>covers(a,l))?.map(i=>a[i])||[]:level===4?cross.map(i=>a[i]):[];
 phase='play';message='';plan=null;fixedGoal=null;
 if(level<6){
  const demo=[["L'"],["L'"],['U','R'],[],["R'",'D','R'],["R'",'D','R']][level];
  const end=same(initial,preset())&&demo.length?demo.reduce(mv,s):null;
  const candidates=level===1?lines:level===2?cross.filter(i=>i!==4).map(i=>cross.filter(j=>j!==i)):level===4?corners.filter(i=>initial[i]>=9).map(i=>[...cross,i]):[];
  fixedGoal=(end&&candidates.find(l=>covers(end,l)))||coaching().target.slice();
  plan=null;
 }
}
function suitable(a){
 if(level===2)return count(a,cross)===3&&[[1,4,7],[3,4,5]].some(l=>covers(a,l));
 if(level===4)return covers(a,cross)&&count(a,corners)<4;
 if(level===6)return a.slice(0,9).every(i=>i<9)&&[18,19,20].filter(i=>Math.floor(a[i]/9)!==2).length===1;
 return !pass(a)
}
function sync(){E.state.base=s;E.state.override=null;E.state.progress=0;E.state.layers.impact=false;E.state.viewBasis=null}
let suspended=null, excursion=null, virtual=null, real=null;
// Separate copies include undo/redo, protected sticker identities and the task
// baseline. A photo of the colours alone cannot restore an exercise.
function save(){
 return structuredClone({level,shape,theme,scheme,s,initial,history,future,rings,fixedGoal,won,tip,message,
   phase:phase==='planning'?'choose':phase,route,pending,suspended,physical,auto,
   yaw:E.state.yaw,pitch:E.state.pitch,orbit:E.state.orbit,caseId:G.caseId})
}
function restore(copy){
 cancel();
 ({level,shape,theme,scheme,s,initial,history,future,rings,fixedGoal,won,tip,message,phase,route,pending,
   suspended,physical,auto}=structuredClone(copy));
 G.following=physical;
 E.mount(controller,pal());
 Object.assign(E.state,{yaw:copy.yaw,pitch:copy.pitch,orbit:copy.orbit});
 if(physical){
  if(!live())phase='paused';
  else if(copy.caseId!==G.caseId||M.CENTERS.some((i,j)=>G.palette[i]!==scheme[j]))return mount();
  else if(!same(s,G.stickers)){
   s=G.stickers.slice();pending=null;route=[];history=[];future=[];
   if(phase==='play'&&level!==6)evaluate();
   else{ready(s);if(!suitable(s))phase='choose'}
  }else if(phase==='paused'){
   if(!suspended)return mount();
   ({phase,route,pending}=suspended);suspended=null
  }
 }
 sync();E.render()
}
function demo(){
 if(!excursion||location.hash!=='#1.2')return null;
 return {stickers:excursion.s.slice(),palette:excursion.scheme.split('').flatMap(c=>Array(9).fill(c))}
}
$('returnLittle').onclick=()=>{
 if(excursion&&match()&&document.body.dataset.lessonKind==='solution'){
  window.dispatchEvent(new Event('starter-return'));return;
 }
 if(excursion)go(excursion.level)
};

function mount(){
 suspended=null;
 cancel();const a=physical&&G.stickers?G.stickers:preset();
 scheme=physical&&G.palette?M.CENTERS.map(i=>G.palette[i]).join(''):schemeList.find(x=>x[0]===theme&&x[2]==='G')||schemeList.find(x=>x[0]===theme);
 E.mount(controller,pal());ready(a);
 if(physical&&!live())phase='paused';
 else if(physical&&!suitable(s))phase='choose';
 sync();E.render();
}
function open(){
 const index=Number(location.hash.at(-1))-1;
 if(excursion){
  const copy=excursion;excursion=null;
  if(index===copy.level)return restore(copy);
 }
 if(index!==level||!active()){virtual=null;real=null}
 level=index;shape=0;physical=!!(live()||((G.status==='paused'||G.link==='retry')&&G.stickers))&&(auto||G.following);if(physical)G.following=true;mount()}
function go(i){if(i<0||i>7)return;if(location.hash==='#0.'+(i+1))open();else location.hash='0.'+(i+1)}
function setup(){
 if(!physical||!live())return;
 cancel();won=false;tip='';rings=[];phase='planning';message='';
 const begin=s.slice(),goal=preset();
 const finish=moves=>{
   if(!same(s,begin)||!active()||!physical||!live())return;
   route=[...moves,...(level===3?patterns[shape]:setups[level]).split(' ').filter(Boolean)].flatMap(m=>m.endsWith('2')?[m[0],m[0]]:[m]);
   if(!same(route.reduce(mv,s),goal)){phase='choose';route=[]}
   else phase='setup';
   E.render()
 };
 if(same(s,goal)){ready(s);E.render();return}
 if(same(s,ids)){finish([]);return}
 const w=worker=new Worker('puzzles/cube3/kociemba.worker.js?solver=wasm');
 const fail=()=>{if(worker!==w)return;cancel();phase='choose';message=tr('摆题计算未完成，请重试。','Setup failed. Retry.');E.render()};
 w.onerror=fail;w.onmessage=({data:d})=>{
   if(worker!==w)return;
   if(!d.ok||!d.verified)return fail();
   w.terminate();worker=null;finish(d.moves)
 };
 w.postMessage({id:1,cmd:'solve',payload:{mode:'fast',facelets:s.map(i=>M.FACES[Math.floor(i/9)]).join('')}})
}
function mark(){won=true;tip='';if(!done.includes(key()))done.push(key());try{localStorage.setItem('cube-little-1',JSON.stringify(done))}catch{}}
function evaluate(){
 won=false;tip='';message='';
 if(pass(s))mark();
 else if(level===2&&!keep(s))message=tr('有个圈被挤走了。撤销后，先转上层让出空位。','A circle was displaced. Undo and turn the top first.');
 else if(level===4&&!keep(s))message=tr('门开了！换好下面的朋友，再把门关上。','Move a friend below, then close the door.');
}
function receive({status,stickers,move,resync}){
 if(!active()||!visible())return;
 if((status==='paused'||G.link==='retry')&&stickers&&auto&&!physical){
   physical=true;G.following=true;mount();return
 }
 if(status!=='live'||!stickers){
   if(physical&&phase!=='paused'){
     suspended=['play','choose','setup'].includes(phase)?{phase,route:route.slice(),pending}:null;
     cancel();phase='paused';tip='';message='';
   }return
 }
 if(!physical&&!auto)return;
 if(!physical&&auto&&real&&real.level===level&&real.shape===shape){
   virtual=save();restore(real);return
 }
 if(physical&&resync&&same(s,stickers)&&M.CENTERS.every((k,j)=>G.palette[k]===scheme[j])){
   if(phase!=='paused')return;
   if(suspended){
     ({phase,route,pending}=suspended);suspended=null;G.following=true;sync();return
   }
 }
 if(!physical||resync||phase==='paused'||!same(mv(s,move),stickers)){
   physical=true;G.following=true;mount();return
 }
 s=stickers.slice();sync();message='';tip='';
 if(phase==='planning'){cancel();phase='choose'}
 if(phase==='setup'){
   for(const token of move.endsWith('2')?[move[0],move[0]]:[move]){
     if(route[0]===token)route.shift();else route.unshift(inverse(token))
   }
   if(same(s,preset()))ready(s);
   else if(!route.length)phase='choose';
   return
 }
 if(phase==='choose'){if(suitable(s))ready(s);return}
 if(level===6){won=false;if(!suitable(s))phase='choose';return}
 if(pending===move&&history.length&&inverse(history.at(-1))===move)history.pop();else history.push(move);
 pending=null;evaluate()
}
function toggleGan(){
 if(!active())return false;
 if(!physical&&!live()){requestConnection();return true}
 if(physical){
  real=save();
  if(virtual&&virtual.level===level&&virtual.shape===shape)restore(virtual);
  else{
   const copy=save();
   copy.auto=copy.physical=false;copy.theme=scheme[0];
   copy.phase='play';copy.route=[];copy.pending=copy.suspended=null;
   copy.history=[];copy.future=[];copy.tip=copy.message='';
   if(real.phase!=='play'&&real.suspended?.phase!=='play'){
    copy.initial=s.slice();copy.won=false
   }
   restore(copy)
  }
 }else{
  virtual=save();
  if(real&&real.level===level&&real.shape===shape)restore(real);
  else{physical=auto=G.following=true;mount()}
 }
 return true
}
function perform(m,kind=0){
 if(level===6||phase!=='play')return true;
 if(physical){tip=m;message=tr('请转动手中的 GAN，画面会跟随。','Turn your GAN to move the cube.');E.render();return true}
 if(kind===-1)future.push(history.pop());else {history.push(m);if(kind===0)future=[]}
 const before=s;s=mv(s,m);sync();evaluate();E.animateMove(before,m);E.render();
 return true
}
function undo(n){
 if(phase!=='play'||level===6)return true;
 if(n<0&&history.length){const m=inverse(history.at(-1));if(physical)pending=m;perform(m,-1)}
 else if(!physical&&n>0&&future.length)perform(future.pop(),1);
 return true
}
function view(){return {ctx:null,hideArrow:!tip,preview:tip,mark(id,i){
 if(level===6)return '';
 if(id>=9)return '';
 const stroke='<circle r="8" fill="#101620" stroke="#fff" stroke-width="1.3"/>';
 const focus=phase==='play'&&!won&&id===s[coaching().source];
 return (focus?'<circle r="13" fill="none" stroke="#ffbc36" stroke-width="3"/>':'')+(rings.includes(id)?'<circle r="13" fill="none" stroke="#102435" stroke-width="5"/><circle r="13" fill="none" stroke="#62f5dd" stroke-width="3"/>':'')+stroke+'<text fill="#fff" text-anchor="middle" y="4" font-size="11">'+(id===4?'☺':'★')+'</text>'
}}}
const button=(a,label,hi=false,disabled=false)=>'<button data-little="'+a+'" aria-pressed="'+hi+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
function navigation(){
 $('returnLittle').hidden=!excursion||active();
 $('returnLittle').textContent=tr('← 返回启蒙','← Back to Starter');
 $('littleEntry').hidden=!$('returnLittle').hidden;
 let el=$('littleNav');
 if(!el){el=document.createElement('div');el.id='littleNav';$('syllabus').prepend(el)}
 el.innerHTML='<a href="#0.1" class="eyebrow">0 · '+tr('魔方小探险','Little Explorer')+'</a>'+(active()?'<nav class="chapter-links">'+titles.map((n,i)=>'<a href="#0.'+(i+1)+'" '+(i===level?'aria-current="page"':'')+'>'+(has(i)?'✓ ':'')+title(i)+'</a>').join('')+'</nav>':'');
 if(!active())return;
 $('lessonHeaderLabel').textContent=tr('学习实验室 · 启蒙','Learning Lab · Starter');
 $('lessonSectionLabel').textContent=level===7?'PLAY':'0.'+(level+1)+' / 07';
 $('lessonNavigation').innerHTML='<a href="#1.1">'+tr('进入第 1 章 →','Chapter 1 →')+'</a>';
}
function render(){
 if(!active())return;
 E.state.viewBasis=null;
 const isQ=level===6,playing=phase==='play',p=physical;
 if(phase==='setup')tip=route[0];
 const coach=coaching();
 const target=isQ?ids.slice(0,9):coach.target;
 const grid=(label,actual)=>'<div><div class="mini" data-grid="'+(actual?'current':'goal')+'">'+
   ids.slice(0,9).map(i=>{
    const color=actual?scheme[Math.floor(s[i]/9)]:target.includes(i)?scheme[0]:null;
    return '<i data-color="'+(color||'')+'" style="background:'+(color?M.COLORS[color].hex:'#334558')+'"'+
     (actual&&target.includes(i)&&s[i]>=9?' class="missing"':'')+'></i>'
   }).join('')+'</div>'+label+'</div>';
 const goal='<div class="littleCompare">'+grid(tr('顶面','Top'),true)+'<span>→</span>'+grid(tr('目标','Goal'),false)+'</div>';
 const progress=target.length&&!isQ?'<b class="littleProgress">'+count(s,target)+' / '+target.length+'</b>':'';
 $('title').textContent=title(level);$('subtitle').textContent=tr(tasks[level],goals[level]);
 $('cubehint').innerHTML=tr('★ 目标色 · <span style="color:#ffac4d">◯</span> 要移动 · <span style="color:#55dfcc">◯</span> 要保护','★ Target · <span style="color:#ffac4d">◯</span> Move · <span style="color:#55dfcc">◯</span> Protect');
 $('lessonGanHint').textContent=p?tr('按实体中心握持，'+cn[scheme[0]]+'顶、'+cn[scheme[2]]+'前。换握后请复位视角。','Hold '+scheme[0]+' up, '+scheme[2]+' front. Reset the view after regripping.'):live()?tr('虚拟练习 · GAN 保持连接','Virtual practice · GAN stays connected'):tr('虚拟练习 · 可在此连接 GAN','Virtual practice · connect GAN here');
 const toggle=$('lessonGanFollow'),embedded=window.parent!==window;
 toggle.hidden=!embedded;
 const connect=G.status==='paused'?tr('重新连接 GAN','Reconnect GAN'):G.status==='waiting'?tr('查看连接','Connection status'):tr('连接 GAN','Connect GAN');
 toggle.textContent=p?tr('切换到虚拟','Use virtual cube'):live()?tr('回到 GAN','Back to GAN'):connect;
 if(!p&&G.link==='changed')toggle.textContent=tr('确认局面','Verify position');
 reconnect.hidden=!embedded||!p||!!live();
 reconnect.textContent=G.link==='changed'?tr('确认局面','Verify position'):connect;
 verify.hidden=!embedded||!p||!live();
 verify.disabled=G.health==='checking';verify.textContent=tr('核对实物','Check cube');
 if(p&&live()&&G.health==='silent')$('lessonGanHint').textContent=tr('蓝牙仍连接，但没有收到实体局面。请转一格，再点核对实物。','No state reply. Turn once and check again.');
 $('stepText').textContent=p?'GAN '+(G.count||0)+' · '+tr('练习 ','Task ')+history.length:history.length+tr(' 步',' moves');
 $('undo').disabled=!history.length||!playing||isQ;$('redo').disabled=p||!future.length||isQ;
 $('undo').textContent=p?tr('提示反转','Show inverse'):tr('撤销','Undo');
 let note=message||tr(notes[level],advice[level]);
 if(!message&&playing)note=physicalNote(coach);
 if(won)note=tr(['找到朋友啦！','三个朋友排好队了！','圈都在，还多了一位朋友！','图案拼对了！','门关好，十字也回来了！','一整面完成了！侧面先不用管。','答对了！侧边也要分别对齐中心，才是完整的一层。'][level],level===6?'Correct! A layer also needs all side rows aligned.':'You did it!');
 if(phase==='paused')note=G.status==='waiting'?tr('GAN 正在重连，练习已暂停。','Reconnecting GAN. Exercise paused.'):tr('已暂停判定。请重新连接 GAN。','Scoring paused. Reconnect GAN.');
 if(phase==='paused'&&G.link==='changed')note=tr('断开期间局面已变。请确认实体局面后再继续。','Position changed. Verify it before continuing.');
 if(phase==='paused'&&G.link==='lost')note=tr('蓝牙已断开。请轻转魔方唤醒，再点重新连接 GAN。','Bluetooth disconnected. Wake the cube with a turn and reconnect.');
 if(phase==='planning')note=tr('正在计算从手中局面到练习起点的走法…','Planning setup from your current cube…');
 const prepare=phase==='choose'&&((level===2&&count(s,cross)<4)||(level===4&&!covers(s,cross)));
 if(phase==='choose'&&!message)note=prepare?physicalNote(coach):level===6?tr('这道题需要顶面同色、正面上排有一格不同。可选摆题。','Set up a single mismatched sticker on the front row.'):tr('这一步已经做到啦！可以进下一关，或摆题再练。','Already in place. Continue or set up another try.');
 if(phase==='setup')note=tr('请在 GAN 上摆题，剩余 '+route.length+' 步','Setup on GAN · '+route.length+' turns left');
 if(tip)note+='  '+desc(tip)+'  ('+tip+')';
 const next=level===3&&!has(3)?tr('下个图案','Next shape'):level===6?tr('第 1 章','Chapter 1'):tr('下一关','Next');
 const hint=(won||phase==='choose'&&!prepare&&level!==6)?button('next',next+' →',true):level===7?(p?'':button('shuffle',tr('打乱','Shuffle'))):button('hint',tr('给我提示','Hint'),true);
 const options=level===3?'<div class="littleOptions">'+labels.map((n,i)=>button('s'+i,(done.includes('3-'+i)?'✓ ':'')+tr(n,['L','T','Cross','Square'][i]),shape===i)).join('')+'</div>':'';
 const arrows=dirs.map(([n,x,y,a,b],i)=>'<div><span>'+tr(n,['Left','Top','Right','Front','Bottom','Back'][i])+'</span>'+button('m'+x,a,tip===x,p)+button('m'+y,b,tip===y,p)+'</div>').join('');
 const answers=[18,19,20].map((v,i)=>button('a'+v,tr(['左边','中间','右边'][i],['Left','Centre','Right'][i]),false,won)).join('');
 $('littlePanel').innerHTML=options+'<div class="littleTask">'+(level===7?'':goal)+'<div role="status">'+progress+note+'</div><div>'+(playing||phase==='choose'&&level!==6?hint:'')+(p?(phase==='paused'||level===7?'':button('setup',tr('摆题','Set up'),false,phase==='planning')):button('reset',tr('重试','Retry')))+'</div></div>'+
 (isQ&&playing?'<div class="littleOptions">'+answers+'</div>':'<div class="littleArrows">'+arrows+'</div>')+
 '<div class="littleOptions">'+button('prev','‹',false,!level)+'<select aria-label="'+tr('选关','Level')+'" id="littleLevel">'+titles.map((v,i)=>'<option value="'+i+'" '+(i===level?'selected':'')+'>'+(has(i)?'✓ ':'')+(i+1)+' · '+title(i)+'</option>').join('')+'</select>'+button('forward','›',false,level===7)+button('learnR',tr('看懂 R →','Learn R →'))+button('lbl',tr('从这局学逐层法 →','Learn LBL from here →'),false,p&&!live())+(!p?'<select id="littleColor" aria-label="'+tr('目标色','Colour')+'">'+Object.keys(cn).map(k=>'<option value="'+k+'" '+(theme===k?'selected':'')+'>'+tr(cn[k]+'色',M.COLORS[k].en)+'</option>').join('')+'</select>':'')+'</div>';
 const faces=p?'<div class="littleLive"><b>'+tr('实物对照','Physical view')+'</b><div>'+[0,2,1].map((f,j)=>'<div><div class="mini">'+s.slice(9*f,9*f+9).map(id=>'<i style="background:'+M.COLORS[scheme[Math.floor(id/9)]].hex+'"></i>').join('')+'</div>'+tr(['顶','前','右'][j],['Top','Front','Right'][j])+'</div>').join('')+'</div></div>':'';
 $('littleCoach').innerHTML=faces+'<strong>'+tr('家长指南','For grown-ups')+'</strong><p>'+(p?tr('先让孩子对照实物找顶面中心色，再看目标图。每转一步，按新的位置继续。','Find the top centre colour on the real cube and compare it to the goal after each turn.'):tr(parents[level],advice[level]))+'</p><p>'+(p?tr('在手中的魔方上转动。看不到星星时，拖动画面观察，再复位视角。','Turn the real cube. Orbit to find a hidden star, then reset the view.'):tr('拖动色块转层。右键或切换视角模式，再拖动观察。箭头以复位视角为准。','Drag a tile to turn. Right drag or use orbit mode to look around. Arrows use the reset view.'))+'</p><p>'+tr('已完成 ','Completed ')+titles.slice(0,7).filter((_,i)=>has(i)).length+' / 7</p>';
 if(!p&&!live()&&(!isSecureContext||!navigator.bluetooth))$('lessonGanHint').textContent=tr('虚拟练习 · 此页不能连接蓝牙，请用支持蓝牙的浏览器通过 HTTPS 或 localhost 打开实验室。','Virtual practice · use Bluetooth-capable HTTPS or localhost in the Lab.');
 if(p&&phase==='paused')$('lessonGanHint').textContent=tr('画面保留在最后一次核对的局面，暂停计步。','Showing the last verified position. Counting paused.');
 $('littlePanel').querySelectorAll('.littleArrows button').forEach(b=>{
  const m=b.dataset.little.slice(1),i=dirs.findIndex(d=>d.slice(1,3).includes(m)),glyph=b.textContent.trim();
  const direction={'↑':['向上','up'],'↓':['向下','down'],'←':['向左','left'],'→':['向右','right'],'↶':['逆时针','counterclockwise'],'↷':['顺时针','clockwise']}[glyph];
  if(direction)b.setAttribute('aria-label',tr(dirs[i][0]+direction[0],['Left','Top','Right','Front','Bottom','Back'][i]+' '+direction[1])+' ('+m+')');
 });
 $('littlePanel').dataset.mode=p?'gan':'virtual';$('littlePanel').dataset.phase=phase;$('littlePanel').dataset.won=String(won);
}
function answer(slot){
 if(level!==6||phase!=='play'||won)return;
 if(Math.floor(s[slot]/9)!==2)mark();else message=tr('这里和中心同色，再找找。','This one matches. Look again.');
 E.render()
}
$('littlePanel').onchange=e=>{if(e.target.id==='littleLevel')go(+e.target.value);else if(!physical&&e.target.id==='littleColor'){theme=e.target.value;mount()}};
$('littlePanel').onclick=e=>{
 const a=e.target.closest('button')?.dataset.little;if(!a)return;
 if(a==='lbl'){
   if(physical&&!live())return;
   const palette=pal(),facelets=s.map(i=>palette[i]).join('');
   excursion=save();
   window.dispatchEvent(new CustomEvent('starter-lbl',{detail:{facelets,follow:physical}}));return
 }
 if(a==='learnR'){
   excursion=save();location.hash='1.2';return
 }
 if(a==='prev')return go(level-1);
 if(a==='forward')return go(level+1);
 if(a==='reset')return mount();
 if(a==='setup')return setup();
 if(a==='next'){
   if(level===3&&!has(3)){shape=labels.findIndex((_,i)=>!done.includes('3-'+i));return mount()}
   if(level===6){location.hash='1.1';return}
   return go(level+1)
 }
 if(a==='shuffle'){ready(mv(ids,Array.from({length:18},()=>ops[Math.floor(Math.random()*12)]).join(' ')));sync();return E.render()}
 if(a==='hint'){
   E.resetCamera();E.state.viewBasis=null;
   if(physical&&level<6){
     const c=coaching(true);tip=c.moves[0]||'';
     message=tip?physicalNote(c):tr('五步内未找到走法。可用摆题练习。','No route within five turns. Try setup.');
     return E.render()
   }
   tip=level===6?'':nextHint()||'';
   message=level===6?tr('比较正面最上面一排和中间格。','Compare the front row with its centre.'):tip?tr('试试这一步','Try this turn'):tr('离目标有点远，先重试或摆题。','Try setup or restart.');
   return E.render();
 }
 if(a[0]==='m')return perform(a.slice(1));
 if(a[0]==='a')return answer(+a.slice(1));
 if(a[0]==='s'){virtual=real=null;shape=+a[1];mount()}
};
const controller={dragFaces:[...M.FACES],perform:m=>perform(m),pick:id=>{if(level===6){const i=[18,19,20].find(i=>E.byId.get(id)?.stickers.includes(s[i]));if(i)answer(i)}return true},
 key:e=>{const m=cisMove[e.key.toLowerCase()];if(!m)return false;e.preventDefault();return perform(m)},
 physical:()=>physical,view,render,gan:receive,toggleGan,history:undo,allowHistory:()=>false,leave:()=>{reconnect.hidden=verify.hidden=true;cancel()},play:()=>true,next:()=>true,previous:()=>true};
window.addEventListener('lab-show',()=>{if(active()&&physical)restore(save())});
return {open,active,match,navigation,demo};
}
