import { attachGanLesson } from './lesson-gan.js?v=0.6.12-r2';
import { sendGanMessage } from './gan-lesson-channel.js?v=0.6.12-r1';
import {stageChapters} from './lesson-stage-data.js?v=0.6.12-r5';
import { flow } from './lesson-moves.js?v=0.6.12';

export function createLesson(config) {
let extension=null;
const M=CubeModel,$=id=>document.getElementById(id),tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
// V0.6.6 · O11: lessons use the single public frame (white up / green front), so notation matches the screen.
const PUBLIC=M.PUBLIC_SCHEME||M.DEFAULT_SCHEME;
let colors=M.solvedState(PUBLIC);
const ids=M.GEOM.map((_,i)=>i),key=p=>p.join(','),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k);
const byPos=new Map(); M.GEOM.forEach((g,i)=>{const k=key(g.p);if(!byPos.has(k))byPos.set(k,[]);byPos.get(k).push(i)});
const pieces=[...byPos].map(([pos,stickers])=>({id:pos,p:M.GEOM[stickers[0]].p,stickers,name:stickers.map(i=>M.FACES[Math.floor(i/9)]).sort((a,b)=>'UDFBRL'.indexOf(a)-'UDFBRL'.indexOf(b)).join(''),type:stickers.length===3?'corner':stickers.length===2?'edge':'center'}));
const byId=new Map(pieces.map(p=>[p.id,p])),owner=Object.fromEntries(pieces.flatMap(p=>p.stickers.map(i=>[i,p.id]))),mobile=pieces.filter(p=>p.type!=='center');
const FORM=config.formula,CIS={R:'Y',"R'":'T',R2:'Y Y',U:'R',"U'":'E',U2:'R R'};
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>a.every((v,i)=>v===b[i]),turn=(s,m)=>M.applyMoves(s,m),frames=(base,moves)=>moves.reduce((a,m)=>[...a,turn(a.at(-1),m)],[base]);
function viewBasis(facelets,pose=v=>v){
 if(typeof M.viewBasis==='function')return M.viewBasis(facelets,pose);
 const normal=color=>{const i=M.CENTERS.findIndex(j=>facelets[j]===color);return i<0?null:pose(M.FACE_NORMAL[M.FACES[i]].slice())};
 const down=normal('Y'),front=normal('G');if(!down||!front||Math.abs(dot(down,front))>1e-6)return null;
 const up=down.map(x=>-x);return [cross(up,front),up,front];
}
function pos(state,p){const indices=p.stickers.map(i=>state.indexOf(i));return {indices,p:M.GEOM[indices[0]].p,normals:indices.map(i=>M.GEOM[i].n)}}
function equalPiece(a,b,p){return p.stickers.every(i=>a.indexOf(i)===b.indexOf(i))}
function changed(a,b){return mobile.filter(p=>!equalPiece(a,b,p))}
function metrics(fs){const net=changed(fs[0],fs.at(-1)),borrow=mobile.filter(p=>equalPiece(fs[0],fs.at(-1),p)&&fs.some(f=>!equalPiece(fs[0],f,p)));return {net,borrow,protected:mobile.filter(p=>equalPiece(fs[0],fs.at(-1),p)),counts:fs.map(f=>borrow.filter(p=>!equalPiece(fs[0],f,p)).length)}}
const formulaFrames=frames(ids,FORM),formulaMetrics=metrics(formulaFrames);
const initial=()=>({base:ids,moves:[config.first],progress:0,mode:'lesson',layers:{impact:true,protect:false,trace:false},selected:null,group:null,guess:null,score:null,skip:false,yaw:(M.VIEW_YAW??Math.PI/4),pitch:(M.VIEW_PITCH??Math.PI/6),viewBasis:viewBasis(colors),orbit:false,error:null,last:null,focusStep:null});
let S=initial(),undos=[],redos=[],playing=false,raf=0,lastTime=0,hoverMove=null,hoverGroup=null,gesture=null,thumbLang='',revealUntil=null;
const gan={status:'waiting',stickers:null,move:null,following:true};
const colorKey=values=>values.sort().join('');
function decodeFacelets(facelets){
 if(!M.validate([...facelets]).ok)return null;
 const palette=M.CENTERS.flatMap(i=>Array(9).fill(facelets[i]));
 const homeCubies=new Map(pieces.map(({stickers})=>[
  colorKey(stickers.map(i=>palette[i])),new Map(stickers.map(i=>[palette[i],i]))
 ]));
 const permutation=new Array(54);
 for(const {stickers} of pieces){
  const cubie=homeCubies.get(colorKey(stickers.map(i=>facelets[i])));
  if(!cubie)return null;
  for(const slot of stickers)permutation[slot]=cubie.get(facelets[slot]);
 }
 return new Set(permutation).size===54?permutation:null;
}
// V0.6.6 · O11: the camera follows the public frame only. A teaching reorientation is announced as its own
// step and then shown as held, so the face a held move names is the face that turns on screen.
function resetCamera(){
 S.yaw=(M.VIEW_YAW??Math.PI/4);S.pitch=(M.VIEW_PITCH??Math.PI/6);S.viewBasis=viewBasis(colors);
}
function followPhysical(){
 if(playing)pause();
 colors=gan.palette;
 resetCamera();
 Object.assign(S,{base:gan.stickers,moves:[config.first],progress:0,mode:'lesson',selected:null,group:null,
  guess:null,score:null,error:null,last:null,focusStep:null});
 undos=[];redos=[];hoverMove=null;hoverGroup=null;
}
function exploreLocally(){if(gan.stickers)gan.following=false}
const snapshot=()=>clone(S);function checkpoint(){undos.push(snapshot());if(undos.length>100)undos.shift();redos=[]}
function pause(){visual.cancel();extension?.pause?.();playing=false;revealUntil=null;cancelAnimationFrame(raf);raf=0}
function change(fn,local=true){pause();if(local)exploreLocally();checkpoint();fn();render()}
function undo(){if(extension?.history?.(-1))return;if(!undos.length||extension?.allowHistory?.()===false)return;pause();exploreLocally();redos.push(snapshot());S=undos.pop();render()}
function redo(){if(extension?.history?.(1))return;if(!redos.length||extension?.allowHistory?.()===false)return;pause();exploreLocally();undos.push(snapshot());S=redos.pop();render()}
const fs=()=>frames(S.base,S.moves),step=()=>Math.min(S.moves.length,Math.floor(S.progress+1e-8)),state=()=>S.override||fs()[step()],fraction=()=>Math.max(0,S.progress-step());
function context(){let i=S.guess!==null?Math.min(step(),S.moves.length-1):fraction()>0?step():Math.max(0,step()-1);if(!S.moves.length)return null;if(S.focusStep!==null&&S.focusStep!==undefined)i=S.focusStep;let f=fs();return {i,move:S.moves[i],before:f[i],after:f[i+1],affected:changed(f[i],f[i+1])}}
function nameAt(state,p){return [...byPos.get(key(pos(state,p).p))].map(i=>M.FACES[Math.floor(i/9)]).sort((a,b)=>'UDFBRL'.indexOf(a)-'UDFBRL'.indexOf(b)).join('')}
function rotation(v,axis,angle){const c=Math.cos(angle),s=Math.sin(angle);return add(add(scale(v,c),scale(cross(axis,v),s)),scale(axis,dot(axis,v)*(1-c)))}
const angle=m=>m.endsWith('2')?-Math.PI:m.endsWith("'")?Math.PI/2:-Math.PI/2;
function camera(v,yaw,pitch){let [x,y,z]=S.viewBasis?S.viewBasis.map(a=>dot(a,v)):v;let c=Math.cos(yaw),s=Math.sin(yaw),a=c*x-s*z,b=s*x+c*z,p=Math.cos(pitch),q=Math.sin(pitch);return [a,p*y-q*b,q*y+p*b]}
function project(v,yaw=S.yaw,pitch=S.pitch){let [x,y,z]=camera(v,yaw,pitch),k=9/(9-z);return [170+63*x*k,151-63*y*k]}
const xy=p=>p.map(x=>x.toFixed(2)).join(',');
function renderCube(st,move=null,f=0,opts={}){
 const yaw=opts.yaw??S.yaw,pitch=opts.pitch??S.pitch,thumb=opts.thumb,ctx=opts.ctx,ax=move?M.FACE_NORMAL[move[0]]:null;
 const pose=opts.pose||((v)=>v);
 const transform=(p,center)=>ax&&f&&dot(center,ax)===1?rotation(p,ax,angle(move)*f):p;
 const projectHere=p=>project(pose(p),yaw,pitch),polys=[];
 const active=new Set((ctx?.affected||[]).map(p=>p.id)),fm=opts.fm,net=new Set((fm?.net||[]).map(p=>p.id)),borrow=new Set((fm?.borrow||[]).map(p=>p.id));
 const group=hoverGroup||S.group,score=S.score,selected=S.selected;
 for(const slot of pieces){
  const p=slot.p,identity=byId.get(owner[st[slot.stickers[0]]]),id=identity.id;
  for(const normal of Object.values(M.FACE_NORMAL)){
   const n=transform(normal,p);// Perspective visibility uses the same camera distance as the material.
   const facing=camera(pose(n),yaw,pitch)[2];
   if(facing<.0001)continue;
   const i=slot.stickers.find(i=>same(M.GEOM[i].n,normal)),t=normal[0]?[0,1,0]:[1,0,0],u=cross(normal,t);
   const center=add(p,scale(normal,.48)),corners=size=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>transform(add(center,add(scale(t,a*size),scale(u,b*size))),p));
   const depth=camera(pose(transform(center,p)),yaw,pitch)[2],points=size=>corners(size).map(x=>xy(projectHere(x))).join(' ');
   polys.push({z:depth,html:'<polygon points="'+points(.49)+'" fill="#090e15" stroke="#090e15" stroke-width="1.4"/>'});
   if(i===undefined||facing<1.48/9)continue;
   if(opts.mark && !thumb){
     const mark=opts.mark(st[i],i);
     if(mark){
       const [x,y]=projectHere(transform(center,p));
       polys.push({z:depth+.002,html:'<g pointer-events="none" transform="translate('+x+' '+y+')">'+mark+'</g>'});
     }
   }
   let stroke='#101620',sw=1.2,dash='',opacity=1,classes='sticker';
   if(!thumb||opts.emphasis||opts.secondary){
    if(opts.dim?.has(id)){opacity=.23;classes+=' chapter-dim'}
    if(opts.emphasis?.has(id)){stroke='#62d8d6';sw=3.4;classes+=' chapter-emphasis'}
    if(opts.secondary?.has(id)){stroke='#b9a8f1';sw=2.6;classes+=' chapter-secondary'}
    if(opts.mask&&S.layers.protect){
      if(opts.mask.focus.includes(id)){stroke='#62d8d6';sw=3;classes+=' case-focus'}
      else if(!opts.mask.keep.includes(id)&&!borrow.has(id)&&identity.type!=='center'){opacity=.26;classes+=' case-dim'}
      if(borrow.has(id)&&!equalPiece(opts.start,st,identity)){stroke='#f2b866';sw=3;dash='5 3';opacity=.58;classes+=' case-borrow'}
    }
    if(!opts.mask&&S.layers.protect&&fm){if(net.has(id)){stroke='#d69aff';sw=3}else if(borrow.has(id)&&!equalPiece(opts.start,st,identity)){stroke='#f2b866';sw=3;dash='5 3';opacity=.58}else if(identity.type!=='center'){stroke='#62d8d6';sw=2}}
    if(S.layers.impact&&active.has(id)&&S.guess===null){if(!(S.layers.protect&&fm))stroke='#f2b866';sw=4;classes+=' affected'}
    if(group&&group===identity.type&&active.has(id)&&S.guess===null){stroke='#62d8d6';sw=4;classes+=' group-highlight'}
    if(S.guess?.includes(id)){stroke='#8fc6ff';sw=4;classes+=' guessed'}
    if(score){if(score.correct.includes(id)){stroke='#6de1a8';sw=4;classes+=' correct'}else if(score.missed.includes(id)){stroke='#f2b866';sw=4;classes+=' missed'}else if(score.extra.includes(id)){stroke='#f28594';sw=4;classes+=' extra'}}
    if(selected===id){stroke='#fff';sw=4;classes+=' selected'}
   }
   const label=identity.name,face=M.FACES[Math.floor(i/9)];
   polys.push({z:depth+.001,html:'<polygon class="'+classes+'" points="'+points(.435)+'" fill="'+M.COLORS[colors[st[i]]].hex+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-dasharray="'+dash+'" opacity="'+opacity+'" stroke-linejoin="round"'+(thumb?'':' data-piece="'+id+'" data-face="'+face+'" data-index="'+i+'" aria-label="'+label+'"')+'/>'});
  }
 }
 let html=polys.sort((a,b)=>a.z-b.z).map(x=>x.html).join('');
 if(thumb)return html;
 html='<defs><marker id="arrowhead" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7Z" fill="#62d8d6"/></marker></defs>'+html;
 const preview=opts.preview||hoverMove||ctx?.move;
 if(preview&&S.guess===null&&!opts.hideArrow){
  const axis=M.FACE_NORMAL[preview[0]],motion=flow(M,preview);
  const reverse=preview.endsWith("'"),half=preview.endsWith('2');
  const forward=flow(M,preview[0]),start=add(scale(axis,1.73),scale(M.GEOM[forward.start].n,1.36));
  const points=Array.from({length:19},(_,i)=>projectHere(rotation(start,axis,forward.angle*(half?2:1)*(reverse?1-i/18:i/18))));
  if(reverse){motion.start=forward.quarter;motion.after=M.applyMoves(ids,preview).indexOf(motion.start);motion.quarter=motion.after;}
  html+='<polyline data-arrow="'+preview.replace("'","&#39;")+'" data-from="'+motion.start+'" data-to="'+motion.after+'" data-via="'+motion.quarter+'" points="'+points.map(xy).join(' ')+'" fill="none" stroke="#62d8d6" stroke-width="3" stroke-linecap="round" marker-end="url(#arrowhead)" opacity="'+(hoverMove?.65:.95)+'" pointer-events="none"/>';
 }
 if(S.layers.trace&&selected){
  const p=byId.get(selected),positions=fs().map(x=>pos(x,p).p),pts=positions.map(v=>projectHere(scale(v,1.27)));
  html+='<polyline points="'+pts.map(xy).join(' ')+'" fill="none" stroke="#f8fbff" stroke-width="2.4" stroke-dasharray="5 3" opacity=".85" pointer-events="none"/>';
  const seen={};pts.forEach((v,i)=>{const k=key(positions[i]),n=seen[k]||0;seen[k]=n+1;const x=v[0]+n*13,y=v[1]-n*8;html+='<g pointer-events="none"><circle cx="'+x+'" cy="'+y+'" r="9" fill="#132b3d" stroke="#62d8d6"/><text x="'+x+'" y="'+(y+3.5)+'" font-size="10" text-anchor="middle" fill="white">'+i+'</text></g>'});
 }
 return html
}
CubeView.menu(document.querySelector('.workspace'));
const coat=CubeView.surface($('cube'),63,151);
const visual=CubeView.motion(drawCube);
function animateMove(before,move,physical=false){
 if(!before||!same(turn(before,move),state())){visual.cancel();return}
 visual.push({before,move,physical})
}
function drawCube(){
 const svg=$('cube'),a=visual.current,st=state(),source=a?.before||st;
 const f=a?.f??fraction(),m=a?.move||S.moves[step()],opts={ctx:context(),fm:S.mode==='formula'?metrics(fs()):null,start:S.base,...extension?.view?.()};
 const theta=m?angle(m)*f:0,actual=st.map(i=>colors[i]).join('');
 svg.innerHTML=renderCube(source,m,f,opts);
 coat?.(source.map(i=>colors[i]).join(''),v=>camera(opts.pose?opts.pose(v):v,S.yaw,S.pitch),m?M.FACE_NORMAL[m[0]]:undefined,1,theta);
 svg.dataset.angle=String(theta*180/Math.PI);
 svg.dataset.state=actual;
 svg.dataset.displayed=a||f?'':actual;
 if(!a&&!f)svg.dispatchEvent(new Event('cube-settled'))
}
window.addEventListener('lab-hide',()=>{pause();render()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)visual.finish()});
function text(id,zh,en){$(id).textContent=tr(zh,en)}
function html(id,v){$(id).innerHTML=v}
function displayMove(m){return m.replace("'","′")}
function btn(label,id,attr=''){return '<button '+attr+' id="'+id+'">'+label+'</button>'}
function setPressed(id,v){$(id).setAttribute('aria-pressed',String(v))}
function renderGan(){
 const live=gan.status==='live';
 const labels={waiting:tr('等待 GAN 状态','Waiting for GAN'),disconnected:tr('GAN 未连接','GAN disconnected'),
  paused:tr('GAN 同步已暂停','GAN sync paused'),live:gan.following?tr('GAN 实时同步','GAN live sync'):tr('GAN 已连接 · 本地探索','GAN connected · local view')};
 const hints={waiting:tr('正在等待实验室的 GAN 状态。','Waiting for the Lab to send the GAN state.'),
  disconnected:tr('在实验室连接 GAN 后可同步。','Connect GAN from the Lab to sync.'),
  paused:tr('已保留上次状态。请返回实验室检查连接。','The last state is kept. Return to the Lab to check the connection.'),
  live:gan.following?tr('课程以实体状态为起点。使用转动或播放控件可切换到本地探索。','The lesson starts from the physical state. Turn or play to explore locally.'):
   tr('正在本地探索。实体转动仍在后台同步。','Exploring locally. Physical turns keep syncing in the background.')};
 if(gan.link==='lost')labels.paused=tr('GAN 蓝牙已断开','GAN Bluetooth disconnected');
 if(gan.link==='retry')labels.waiting=tr('GAN 已断开 · 正在重连','GAN disconnected · reconnecting');
 if(gan.link==='changed')labels.paused=tr('GAN 已连接 · 局面待确认','GAN connected · verify position');
 if(live&&gan.health==='silent')labels.live=tr('GAN 蓝牙已连接 · 未收到局面','GAN connected · no state reply');
 if(live&&gan.health==='checking')labels.live=tr('正在读取实体局面…','Checking physical cube…');
 if(live&&gan.health==='confirmed')labels.live=tr('GAN 实体局面已核对','GAN position confirmed');
 $('lessonGan').dataset.status=gan.status;
 if($('lessonGanStatus').textContent!==labels[gan.status])$('lessonGanStatus').textContent=labels[gan.status];
 $('lessonGanMove').textContent=live&&gan.move?tr('最近转动 '+displayMove(gan.move),'Last turn '+displayMove(gan.move)):'';
 $('lessonGanHint').textContent=window.parent===window?tr('从实验室打开本课以同步 GAN。','Open this lesson from the Lab to sync GAN.'):hints[gan.status];
 $('lessonGanFollow').hidden=!live&&gan.link!=='changed'&&gan.link!=='lost';
 if(!live){$('lessonGanFollow').textContent=gan.link==='changed'?tr('确认局面','Verify position'):tr('重新连接 GAN','Reconnect GAN');return}
 $('lessonGanFollow').textContent=gan.following?tr('虚拟示范','Virtual demo'):tr('回到 GAN','Back to GAN');
}
function render(){
 const c=context(),f=fs(),met=metrics(f),formula=S.mode==='formula',affected=c?.affected||[],corners=affected.filter(p=>p.type==='corner').length,edges=affected.filter(p=>p.type==='edge').length,still=mobile.length-affected.length;
 text('back','← 返回实验室','← Back to Lab');
 $('cube').setAttribute('aria-label',tr('可交互魔方','Interactive cube'));
 $('progress').setAttribute('aria-label',tr('步骤进度','Step progress'));
 renderGan();
 text('title',...config.title);text('subtitle',...config.subtitle);
 text('modeTag',formula?'公式探索':S.mode==='practice'?'目标练习':'单步探索',formula?'Formula lab':S.mode==='practice'?'Target practice':'Single turn');
 text('insightTitle','看懂变换','Understand the turn');text('formulaTitle','借出—归还','Borrow & return');text('practiceTitle','先猜后看','Predict, then reveal');
 text('cubehint',S.orbit?'拖动任意位置旋转视角':'拖动右面或顶面转层 · 右键/Shift 拖动旋转视角',S.orbit?'Drag anywhere to orbit':'Drag R or U face to turn · right-drag/Shift-drag to orbit');
 $('syllabus').innerHTML='<h2>'+tr('课程目录','Course outline')+'</h2><div class="chapter">'+tr('1. 认识变换','1. Understand moves')+'</div><div class="active">'+tr('1.2 基本转动：R','1.2 Basic turn: R')+'</div>'+stageChapters.map(({title:x},i)=>'<a class="chapter stage-demo" id="chapter-'+(i+2)+'" data-stage-demo="'+(i+2)+'" href="#chapter-'+(i+2)+'">'+tr(...x)+'<small>'+tr('原理与逐步演示','Principles and guided demo')+'</small></a>').join('');
 const layerNames={impact:tr('高亮影响','Impact'),protect:tr('保护区','Protected'),trace:tr('轨迹','Trace')};
 html('layers',Object.entries(layerNames).map(([k,v])=>'<button data-layer="'+k+'" aria-pressed="'+S.layers[k]+'">'+v+'</button>').join(''));
 html('cards',(c?.move[0]==='U'?[...config.cards,'U',"U'",'U2']:config.cards).map(m=>'<button data-move="'+m+'" aria-pressed="'+(S.last===m||c?.move===m)+'"><strong>'+displayMove(m)+'</strong><small>CIS '+CIS[m]+'</small></button>').join(''));
 $('cards').querySelectorAll('button').forEach(b=>{b.onpointerenter=()=>{hoverMove=b.dataset.move;drawCube()};b.onpointerleave=()=>{hoverMove=null;drawCube()};b.onfocus=()=>{hoverMove=b.dataset.move;drawCube()};b.onblur=()=>{hoverMove=null;drawCube()};b.onclick=()=>{hoverMove=null;perform(b.dataset.move)}});
 $('layers').querySelectorAll('button').forEach(b=>b.onclick=()=>change(()=>S.layers[b.dataset.layer]=!S.layers[b.dataset.layer],false));
 text('play',playing?'Ⅱ 暂停':'▶ 播放',playing?'Ⅱ Pause':'▶ Play');text('prev','← 上一步','← Prev');text('next','下一步 →','Next →');text('undo','撤销','Undo');text('redo','重做','Redo');text('before','前','Before');text('after','后','After');text('orbitMode',S.orbit?'视角模式':'转层模式',S.orbit?'Orbit mode':'Turn mode');text('resetView','复位视角','Reset view');
 $('undo').disabled=!undos.length;$('redo').disabled=!redos.length;$('prev').disabled=S.progress<=0;$('next').disabled=S.progress>=S.moves.length;$('progress').max=S.moves.length;$('progress').value=S.progress;
 text('stepText','第 '+step()+' / '+S.moves.length+' 步'+(fraction()>0?' · '+Math.round(Math.abs(angle(S.moves[step()])*fraction()*180/Math.PI))+'°':''), 'Step '+step()+' / '+S.moves.length+(fraction()>0?' · '+Math.round(Math.abs(angle(S.moves[step()])*fraction()*180/Math.PI))+'°':''));
 html('steps',S.moves.map((m,i)=>'<button data-step="'+(i+1)+'" aria-pressed="'+(c?.i===i)+'">'+displayMove(m)+'</button>').join(''));
 $('steps').querySelectorAll('button').forEach(b=>b.onclick=()=>jump(+b.dataset.step));
 const m=c?.move||'R',face=m[0],layer=pieces.filter(p=>dot(p.p,M.FACE_NORMAL[face])===1),centers=layer.filter(p=>p.type==='center').length,dir=m.endsWith("'")?tr('逆时针','counterclockwise'):tr('顺时针','clockwise'),deg=m.endsWith('2')?180:90;
 html('questions','<div class="question"><h3>01 · '+tr('这一步做了什么？','What does this move do?')+'</h3><p>'+displayMove(m)+' · '+tr('从 '+face+' 面看，'+dir+' '+deg+'°','Viewed from '+face+', '+dir+' '+deg+'°')+'</p><p>'+ (face==='R'?m.endsWith("'")?tr('前面右列向下。','Front-right column travels down.'):m.endsWith('2')?tr('前面右列经过顶面到后面。','Front-right column passes through the top to the back.'):tr('前面右列向上到顶面。','Front-right column travels up to the top.'):tr('顶层绕 Y 轴转动。','Top layer rotates around the Y axis.'))+'</p></div><div class="question"><h3>02 · '+tr('影响了哪些块？','Which pieces move?')+'</h3>'+ (S.guess!==null?'<p>'+tr('先猜测，揭晓后显示答案。','Predict first; reveal to see the answer.')+'</p>':'<button data-group="corner">'+tr(corners+' 个角块',corners+' corners')+'</button><button data-group="edge">'+tr(edges+' 个棱块',edges+' edges')+'</button>')+'<p>'+ (S.guess!==null?'':tr('该层共 '+layer.length+' 块（含 '+centers+' 中心）。'+still+' 个其余可动块不动。',layer.length+' pieces in the layer (including '+centers+' center). '+still+' other movable pieces stay fixed.'))+'</p></div><div class="question"><h3>03 · '+tr('对整体的意义？','What stays intact?')+'</h3><p>'+tr('这是局部置换，其余块保持原位置和贴纸朝向。','A local permutation; the remaining pieces keep their positions and sticker directions.')+'</p></div>');
 $('questions').querySelectorAll('[data-group]').forEach(b=>{b.onpointerenter=()=>{hoverGroup=b.dataset.group;drawCube()};b.onpointerleave=()=>{hoverGroup=null;drawCube()};b.onfocus=()=>{hoverGroup=b.dataset.group;drawCube()};b.onblur=()=>{hoverGroup=null;drawCube()};b.onclick=()=>change(()=>S.group=S.group===b.dataset.group?null:b.dataset.group,false)});
 const selected=byId.get(S.selected);
 if(selected&&c){const a=pos(c.before,selected),b=pos(c.after,selected),move=!same(a.p,b.p),orientation=a.normals.some((v,i)=>!same(v,b.normals[i])),names=f.map(x=>nameAt(x,selected));html('pieceDetail','<div class="piecebox"><b>'+selected.name+' · '+tr(selected.type==='corner'?'角块':selected.type==='edge'?'棱块':'中心',selected.type)+'</b><br>'+(!move&&!orientation?tr('本步不动','Unchanged in this step'):nameAt(c.before,selected)+' → '+nameAt(c.after,selected)+' · '+tr(orientation?'贴纸朝向改变':'贴纸朝向不变',orientation?'Sticker directions change':'Sticker directions unchanged'))+'<br>'+tr('轨迹：','Trace: ')+names.map((x,i)=>i+': '+x).join(' → ')+'</div>')}
 else html('pieceDetail','<div class="piecebox">'+tr('点选任意块，追踪其位置与朝向。','Select any piece to trace its position and orientation.')+'</div>');
 html('piecePicker','<p>'+tr('全部块（含背面）','All pieces (including hidden)')+'</p><div class="piece-picker">'+pieces.map(p=>'<button data-pick="'+p.id+'" aria-pressed="'+(S.selected===p.id||!!S.guess?.includes(p.id))+'" title="'+p.name+'">'+p.name+'</button>').join('')+'</div>');
 $('piecePicker').querySelectorAll('button').forEach(b=>b.onclick=()=>pick(b.dataset.pick));
 const lang=document.documentElement.lang;
 const thumbKey=lang+colors.join('');
 if(thumbLang!==thumbKey){thumbLang=thumbKey;html('thumbs',FORM.map((m,i)=>'<button data-thumb="'+(i+1)+'"><svg viewBox="0 0 340 315" aria-hidden="true">'+renderCube(formulaFrames[i+1],null,0,{thumb:true,yaw:Math.PI/4,pitch:Math.PI/6})+'</svg><b>'+ (i+1)+' · '+displayMove(m)+'</b><small>'+tr('此时未归还 '+formulaMetrics.counts[i+1]+' 块','Still borrowed: '+formulaMetrics.counts[i+1]+' pieces')+'</small></button>').join(''));$('thumbs').querySelectorAll('button').forEach(b=>b.onclick=()=>formulaStart(+b.dataset.thumb))}
 const fm=formula?met:formulaMetrics;
 html('protection','<div class="legend"><span><i></i>'+tr('最终归位','Ends home')+'</span><span><i class="borrow"></i>'+tr('暂时借出','Borrowed')+'</span><span><i class="net"></i>'+tr('净改变','Net changed')+'</span></div><p>'+tr('本公式净改变了 '+fm.net.length+' 个块，借出后归还了 '+fm.borrow.length+' 个块。','This formula changes '+fm.net.length+' pieces overall and borrows then returns '+fm.borrow.length+'.')+'</p>'+(formula?'<p>'+tr('当前借出 '+fm.counts[step()]+' 块','Currently borrowed: '+fm.counts[step()])+'</p>':''));
 $('skip').checked=S.skip;text('skipLabel','跳过猜测','Skip prediction');text('guessPrompt',S.guess!==null?'你觉得这一步会动哪几块？请点选。':'执行下一步前先猜一猜，也可以跳过。',S.guess!==null?'Which pieces will move? Select them.':'Predict before the next step, or skip.');
 text('reveal','揭晓','Reveal');$('reveal').disabled=S.guess===null;
 text('score',S.score?'猜对 '+S.score.correct.length+' / '+S.score.total+' · 漏选 '+S.score.missed.length+' · 多选 '+S.score.extra.length:'',S.score?'Correct '+S.score.correct.length+' / '+S.score.total+' · Missed '+S.score.missed.length+' · Extra '+S.score.extra.length:'');
 text('errorStart','方向纠错练习','Direction recovery practice');
 if(S.mode==='practice'){
  if(S.error)html('recovery','<p>'+tr("目标 U′，你执行了 U。","Target U′; you performed U.")+'</p>'+btn(tr('撤销上一步 · U′','Undo last move · U′'),'recoverUndo')+btn(tr('改到目标 · U2','Reach target · U2'),'recoverGoal'));
  else html('recovery','<p>'+ (S.last==='U2'||S.last==="U'"&&S.progress>0?tr('状态已到达目标。','Target reached.'):tr('目标：执行 U′。试试 U，观察如何修正。','Target: U′. Try U to see how to recover.'))+'</p>'+btn('U','practiceU')+btn('U′','practiceUi'))
 }else html('recovery','<p>'+tr('自由探索不判错。','Free exploration has no wrong move.')+'</p>');
 if($('practiceU'))$('practiceU').onclick=()=>perform('U');
 if($('practiceUi'))$('practiceUi').onclick=()=>perform("U'");
 if($('recoverUndo'))$('recoverUndo').onclick=()=>recover(false);
 if($('recoverGoal'))$('recoverGoal').onclick=()=>recover(true);
 text('footer','状态模型与配色：CubeModel · 本地离线运行 · 中间角度不提交状态','State and palette: CubeModel · Offline · Fractional angles do not commit state');
 extension?.render?.();
 if(gan.health==='lag'&&isPhysical()){
  $('lessonGanHint').textContent=tr('动作已收到，只需刷新画面。','Move received. Refresh the display only.');
  const refresh=document.body.dataset.lessonKind==='little'?$('littleVerify'):$('lessonGanFollow');
  refresh.hidden=false;refresh.disabled=false;refresh.textContent=tr('刷新画面','Refresh display');
 }
 if(!isPhysical()&&gan.status==='live'&&document.body.dataset.lessonKind!=='little'){
  $('lessonGanStatus').textContent=tr('GAN 已连接 · 本地探索','GAN connected · local view');
  $('lessonGanHint').textContent=tr('虚拟示范 · 实物转动仍在后台记录。','Virtual demo · physical moves are recorded separately.');
 }
 window.dispatchEvent(new Event('lesson-render'));
 drawCube()
}
function pick(id){if(extension?.pick?.(id))return;change(()=>{if(S.guess!==null){const i=S.guess.indexOf(id);if(i<0)S.guess.push(id);else S.guess.splice(i,1)}else{S.selected=S.selected===id?null:id;S.layers.trace=!!S.selected}},false)}
function jump(n){
 const start=S.progress,before=state(),target=Math.max(0,Math.min(S.moves.length,n));
 const m=S.moves[Math.min(target,start)];
 pause();exploreLocally();checkpoint();
 S.focusStep=null;S.progress=target;S.guess=null;S.score=null;
 if(m && Math.abs(target-start)===1){
   const inverse=m.endsWith('2')?m:m.endsWith("'")?m[0]:m+"'";
   animateMove(before,target>start?m:inverse);
 }
 render()
}
function formulaStart(n=0){change(()=>{S.focusStep=null;S.base=ids.slice();S.moves=FORM.slice();S.progress=n;S.mode='formula';S.layers.protect=true;S.guess=null;S.score=null;S.error=null;S.last=null})}
function perform(m){if(extension?.perform?.(m))return;if(!Object.hasOwn(CIS,m))return;
 if(playing)pause();
 exploreLocally();checkpoint();
 const before=state();
 S.focusStep=null;const b=before;if(S.mode==='practice'&&!S.error){const target=turn(b,config.practice.target);S.error=m===config.practice.example?{before:b,target}:null;S.base=b;S.moves=[m];S.progress=1;S.last=m;if(m!==config.practice.example&&m!==config.practice.target)S.mode='lesson'}else{S.base=b;S.moves=[m];S.progress=1;S.last=m;S.mode='lesson';S.error=null}S.guess=null;S.score=null;
 animateMove(before,m);render()
}
function recover(goal){change(()=>{S.focusStep=null;const wrong=state(),m=goal?'U2':"U'";const result=turn(wrong,m);if(!same(result,goal?S.error.target:S.error.before))throw Error('Invalid recovery');S.base=wrong;S.moves=[m];S.progress=1;S.last=goal?'U2':null;S.error=null})}
function next(){if(step()>=S.moves.length)return;if(!S.skip&&fraction()===0&&S.guess===null){change(()=>{S.focusStep=null;S.guess=[];S.score=null});return}if(S.guess!==null)return;jump(Math.min(step()+1,S.moves.length))}
let stepRate, stepElapsed;
function tick(t){if(!playing)return;if(!lastTime){lastTime=t;stepRate=CubeView.speed();stepElapsed=fraction()*700/stepRate}stepElapsed+=Math.min(100,Math.max(0,t-lastTime));lastTime=t;const target=Math.min(S.moves.length,Math.floor(S.progress+1e-7)+1);let next=step()+stepElapsed*stepRate/700;if(next>=target-1e-8){stepElapsed=0;stepRate=CubeView.speed();S.progress=target;render();if(target>=S.moves.length||!S.skip||target===revealUntil){pause();render();return}}else S.progress=next;drawCube();$('progress').value=S.progress;const f=fraction();text('stepText','第 '+step()+' / '+S.moves.length+' 步','Step '+step()+' / '+S.moves.length);raf=requestAnimationFrame(tick)}
function play(){visual.finish();if(playing){pause();render();return}if(S.progress>=S.moves.length){change(()=>{S.progress=0;S.score=null})}if(!S.skip&&fraction()===0&&S.guess===null){next();return}if(S.guess!==null)return;exploreLocally();checkpoint();playing=true;lastTime=0;render();if(CubeView.reduced()){const advance=()=>{if(!playing)return;S.progress=Math.min(S.moves.length,step()+1);if(S.progress>=S.moves.length||!S.skip){pause();render()}else{render();raf=requestAnimationFrame(advance)}};raf=requestAnimationFrame(advance)}else raf=requestAnimationFrame(tick)}
$('play').onclick=()=>{if(!extension?.play?.())play()};
$('prev').onclick=()=>{if(!extension?.previous?.())jump(Math.max(0,Math.ceil(S.progress)-1))};
$('next').onclick=()=>{if(!extension?.next?.())next()};$('undo').onclick=undo;$('redo').onclick=redo;$('before').onclick=()=>change(()=>{S.focusStep=context()?.i||0;S.progress=S.focusStep;S.guess=null;S.score=null});$('after').onclick=()=>change(()=>{S.focusStep=context()?.i||0;S.progress=S.focusStep+1;S.guess=null;S.score=null});
$('orbitMode').onclick=()=>change(()=>S.orbit=!S.orbit,false);$('resetView').onclick=()=>change(resetCamera,false);
$('skip').onchange=e=>change(()=>{S.skip=e.target.checked;if(S.skip)S.guess=null},false);
$('formulaStart').onclick=()=>formulaStart();$('errorStart').onclick=()=>change(()=>{S.focusStep=null;S.base=turn(ids,config.practice.start.join(' '));S.moves=[config.practice.target];S.progress=0;S.mode='practice';S.error=null;S.last=null;S.guess=null;S.score=null;resetCamera()});
$('reveal').onclick=()=>{if(S.guess===null)return;pause();exploreLocally();checkpoint();const f=fs(),a=changed(f[step()],f[step()+1]).map(p=>p.id),g=S.guess;S.score={correct:g.filter(x=>a.includes(x)),missed:a.filter(x=>!g.includes(x)),extra:g.filter(x=>!a.includes(x)),total:a.length};S.guess=null;S.focusStep=null;const target=step()+1;if(CubeView.reduced()){S.progress=target;render();return}playing=true;revealUntil=target;lastTime=0;render();raf=requestAnimationFrame(tick)};
let scrubStarted=false;$('progress').addEventListener('pointerdown',()=>{pause();exploreLocally();checkpoint();scrubStarted=true});$('progress').oninput=e=>{if(!scrubStarted){pause();exploreLocally();checkpoint()}S.focusStep=null;S.progress=+e.target.value;S.guess=null;S.score=null;drawCube();renderGan();text('stepText','第 '+step()+' / '+S.moves.length+' 步 · '+Math.round(Math.abs(angle(S.moves[step()]||'R')*fraction()*180/Math.PI))+'°','Step '+step()+' / '+S.moves.length+' · '+Math.round(Math.abs(angle(S.moves[step()]||'R')*fraction()*180/Math.PI))+'°')};$('progress').onchange=()=>{scrubStarted=false;render()};
const cube=$('cube');
cube.onpointerdown=e=>{if(e.pointerType==='mouse'&&![0,2].includes(e.button))return;visual.finish();pause();const el=e.target.closest('[data-piece]');gesture={orbit:S.orbit||e.shiftKey||e.button===2,x:e.clientX,y:e.clientY,face:el?.dataset.face,index:el?+el.dataset.index:null,id:el?.dataset.piece,yaw:S.yaw,pitch:S.pitch};cube.setPointerCapture(e.pointerId)};
cube.onpointermove=e=>{if(!gesture)return;let dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if((gesture.orbit||!gesture.face)&&Math.hypot(dx,dy)>5){S.yaw=gesture.yaw-dx*.012;S.pitch=Math.max(-1.5,Math.min(1.5,gesture.pitch+dy*.012));drawCube()}};
cube.onpointerup=e=>{if(!gesture)return;const g=gesture;gesture=null;const dx=e.clientX-g.x,dy=e.clientY-g.y,len=Math.hypot(dx,dy);if(len<8){if(g.id&&!g.orbit)pick(g.id);return}if(g.orbit||!g.face){const yaw=S.yaw,pitch=S.pitch;S.yaw=g.yaw;S.pitch=g.pitch;change(()=>{S.yaw=yaw;S.pitch=pitch},false);return}if(!(extension?.dragFaces||['R','U']).includes(g.face)||S.guess!==null)return;const axis=M.FACE_NORMAL[g.face],geom=M.GEOM[g.index],p=add(geom.p,scale(geom.n,.5)),pose=extension?.view?.().pose||((v)=>v),a=project(pose(p)),b=project(pose(rotation(p,axis,-.2))),v=[b[0]-a[0],b[1]-a[1]],mag=Math.hypot(...v);if(mag<.01)return;const similarity=(dx*v[0]+dy*v[1])/(len*mag);if(Math.abs(similarity)<(extension?.dragFaces?.length===6?.7:.45))return;const rect=cube.getBoundingClientRect(),half=len>rect.width*.37;const move=g.face+(half?'2':similarity<0?"'":'');if(extension?.dragMove?.(move))return;if(!extension?.perform?.(move,true))perform(move)};
cube.addEventListener('contextmenu',e=>e.preventDefault());
cube.onpointercancel=()=>{if(gesture){S.yaw=gesture.yaw;S.pitch=gesture.pitch;gesture=null;render()}};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(S.selected||S.guess!==null)change(()=>{S.selected=null;S.layers.trace=false;S.guess=null},false);return}if(e.ctrlKey||e.metaKey){if(e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}return}if(!e.target.closest('input,select,textarea,[contenteditable]')&&extension?.key?.(e))return;if(e.target.closest('button,input,select,a,summary'))return;const map={' ':'play',ArrowLeft:'prev',ArrowRight:'next'};if(map[e.key]){e.preventDefault();$(map[e.key]).click()}else if(e.key==='Home'||e.key==='End'){e.preventDefault();jump(e.key==='Home'?0:S.moves.length)}else if(['y','t','r','e'].includes(e.key.toLowerCase()))perform({y:'R',t:"R'",r:'U',e:"U'"}[e.key.toLowerCase()])});
window.addEventListener('lesson-language',render);
window.lessonR={snapshot:()=>({...snapshot(),speed:CubeView.speed()}),state:()=>state().slice(),facts:()=>{const c=context();return {corners:c.affected.filter(p=>p.type==='corner').length,edges:c.affected.filter(p=>p.type==='edge').length,still:mobile.length-c.affected.length,affected:c.affected.map(p=>p.id),net:formulaMetrics.net.length,borrow:formulaMetrics.borrow.length,borrowCounts:formulaMetrics.counts.slice()}},pieces:()=>clone(pieces),dragVector:i=>{const g=M.GEOM[i],p=add(g.p,scale(g.n,.5)),pose=extension?.view?.().pose||((v)=>v),a=project(pose(p)),b=project(pose(rotation(p,g.n,-.2)));return [b[0]-a[0],b[1]-a[1]]}};
let localLesson=null;
$('lessonGanFollow').onclick=()=>{
 if(gan.health==='lag'&&isPhysical()&&document.body.dataset.lessonKind!=='little'){
  sendGanMessage(window.parent,'refresh-request');return
 }
 if(extension?.toggleGan?.())return;
 if(gan.status!=='live'){sendGanMessage(window.parent,'connection-request');return}
 pause();
 gan.following=!gan.following;
 if(gan.following){
  localLesson={S:snapshot(),colors,undos,redos,caseId:gan.caseId};
  followPhysical();
 }else if(localLesson&&localLesson.caseId===gan.caseId){
  ({S,colors,undos,redos}=localLesson);localLesson=null;
 }
 render();
};
function isPhysical(){return extension?!!extension.physical?.():gan.following}
attachGanLesson({isPhysical,decode:decodeFacelets,applyMove:turn,update({status,stickers,move,facelets,resync,count,link,health,caseId}){
 if(health){gan.health=health;render();return}
 const before=state(),wasPhysical=isPhysical();
 if(caseId!==undefined)gan.caseId=caseId;
 if(!move&&wasPhysical)visual.cancel();
 gan.status=status;gan.link=link;gan.health='';
 if(stickers){
  gan.stickers=stickers;gan.move=move;gan.count=Number.isSafeInteger(count)?count:0;
  gan.palette=M.CENTERS.flatMap(i=>Array(9).fill(facelets[i]));
  if(gan.following&&!extension&&(!resync||!same(state(),stickers)||!same(colors,gan.palette)))followPhysical();
 }
 extension?.gan?.({status,stickers,move,facelets,resync});
 if(move&&wasPhysical&&isPhysical())animateMove(before,move,true);
 render();
},solution(data){ window.dispatchEvent(new CustomEvent('lesson-plan',{detail:data})); }});
if(window.parent===window)gan.status='disconnected';
render();
return {
  get state() {return S},
  get gan() {return gan},
  get colors() {return colors},
  ids,pieces,byId,turn,frames,metrics,changed,equalPiece,rotation,angle,project,dot,displayMove,
  decodeFacelets,renderCube,drawCube,animateMove,render,pause,change,checkpoint,undo,redo,jump,resetCamera,stateAt:state,
  mount(controller,palette=M.solvedState(PUBLIC)) {
    pause();
    if(extension!==controller)extension?.leave?.();
    localLesson=null;extension=controller;
    colors=palette;
    S=initial();undos=[];redos=[];hoverMove=null;hoverGroup=null;
    if(!controller&&gan.following&&gan.stickers)followPhysical();
  },
};
}
