// V0.6.6 · O11: the net is entered in the single public frame (white up / green front / red right),
// which is also the GAN native URFDLB frame, so the entry and the transport share one set of face letters.
const M=window.CubeModel, $=id=>document.getElementById(id);
const tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
const colors='WYBROG', faces='ULFRBD', names={U:'顶',L:'左',F:'前',R:'右',B:'后',D:'底'};
const index=(f,k)=>M.FACES.indexOf(f)*9+k;
const PUBLIC=M.PUBLIC_SCHEME||M.DEFAULT_SCHEME,D=window.CubeDiagnosis;
function native(cells){return cells.slice()}
function initial(){return [...M.FACES].flatMap(f=>Array.from({length:9},(_,i)=>i===4?PUBLIC[f]:''))}
const adjacent=(f,k)=>{const g=M.GEOM[index(f,k)];const other=M.FACES.split('').find(x=>x!==f&&M.FACE_NORMAL[x].every((v,i)=>v===0||v===g.p[i]));return other};
// Diagnosis comes from the shared component (same logic as six-face entry and photo confirmation).
// Certain conflicts are framed red, count-based candidates amber; global constraints never get a fake location.
function diagnose(cells){
 const d=D.diagnose(cells.map(c=>c||'')),marks=new Map();
 for(const c of d.conflicts){
  if(c.certainty==='global'||d.status==='INCOMPLETE'&&c.certainty!=='certain'&&c.kind!=='countMore')continue;
  const kind=c.certainty==='certain'?'conflict':'suspect';
  for(const i of c.stickers)if(i%9!==4&&(kind==='conflict'||!marks.has(i)))marks.set(i,kind);
 }
 return {d,marks};
}
export function calibrationEditor(onApply){
 let cells=initial(),history=[],chosen='G',selected='F',mode=null,blocked=false,view={};
 const host=$('ganCalibration'),msg=$('ganCalMessage');
 let proof=null,worker=null,timeout=null,verified='';
 function invalidate(){
  if(worker)worker.terminate();worker=null;clearTimeout(timeout);timeout=null;proof=null;verified='';
 }
 function verify(){
  if(blocked||worker||mode!=='manual')return;
  const f=native(cells).join(''),v=M.validate([...f]);if(!v.ok)return;
  invalidate();proof='running';
  try{worker=new Worker('puzzles/cube3/lbl.worker.js?v=0.6.11')}catch{proof='unavailable';render();return}
  const w=worker;
  function finish(ok){
   if(worker!==w)return;
   w.terminate();worker=null;clearTimeout(timeout);timeout=null;
   proof=ok?'verified':'unavailable';verified=ok?f:'';render();
  }
  w.onerror=()=>finish(false);
  w.onmessage=e=>{const r=e.data;if(r.id!==1)return;try{finish(!!r.ok&&Array.isArray(r.moves)&&r.moves.every(m=>/^[URFDLB](2|')?$/.test(m))&&M.isSolved(M.applyMoves([...f],r.moves.join(' '))))}catch{finish(false)}};
  timeout=setTimeout(()=>finish(false),30000);
  w.postMessage({id:1,cmd:'solve',payload:{facelets:v.facelets}});render();
 }
 function render(){
  $('ganCalTitle').textContent=mode==='reset'?tr('确认实体魔方已复原','Confirm physical cube is solved'):tr('录入实体魔方状态','Enter physical cube state');
  $('ganCalResetHint').hidden=mode!=='reset';$('ganCalEditor').hidden=mode!=='manual';
  $('ganCalApply').textContent=mode==='reset'?tr('确认复原并同步','Confirm solved and sync'):tr('校验并同步实体魔方','Validate and sync physical cube');
  $('ganCalCancel').textContent=tr('取消','Cancel');
  if(mode!=='manual'){$('ganCalApply').disabled=blocked;return}
  const counts=Object.fromEntries([...colors].map(c=>[c,cells.filter(x=>x===c).length]));
  const v=M.validate(cells),{d,marks}=diagnose(cells),key=cells.join(',');
  if(view.key!==key)view={key,open:view.open};
  if(view.preview)for(const x of view.preview.changes)marks.set(x.i,'preview');
  $('ganCalCount').textContent=cells.filter(Boolean).length+'/54';
  $('ganCalPalette').replaceChildren(...[...colors].map(c=>{
   const b=document.createElement('button');b.type='button';b.dataset.color=c;b.className='gan-cal-color';b.style.setProperty('--paint',M.COLORS[c].hex);b.setAttribute('aria-pressed',String(chosen===c));b.textContent=tr(M.COLORS[c].name,M.COLORS[c].en)+' '+counts[c]+'/9';b.classList.toggle('over',counts[c]>9);b.onclick=()=>{chosen=c;render()};return b
  }));
  function paint(i){if(blocked||i%9===4||cells[i]===chosen)return;invalidate();history.push(cells.slice());cells[i]=chosen;selected=M.FACES[Math.floor(i/9)];render()}
  function cell(i){const b=document.createElement('button');b.type='button';b.dataset.sticker=i;b.className='gan-cal-cell';if(marks.has(i)){b.dataset.issue=marks.get(i);b.title=marks.get(i)==='conflict'?tr('冲突块：请核对整块','Conflicting piece: check all stickers'):marks.get(i)==='preview'?tr('建议修改的格','Suggested change'):tr('颜色超额：疑似格','Excess color: possible error')}b.style.background=cells[i]?M.COLORS[cells[i]].hex:'#354154';b.disabled=blocked||i%9===4;b.setAttribute('aria-label',M.FACES[Math.floor(i/9)]+' '+(i%9+1)+' '+(cells[i]||tr('未填','empty')));b.textContent=i%9===4?M.FACES[Math.floor(i/9)]:'';b.onclick=()=>paint(i);return b}
  const net=$('ganCalNet');net.replaceChildren();
  for(const f of faces){const panel=document.createElement('div');panel.className='gan-cal-face';panel.dataset.face=f;panel.classList.toggle('selected',f===selected);
   const label=document.createElement('button');label.type='button';label.className='gan-cal-face-label';label.textContent=f+' · '+tr(names[f],f);label.onclick=()=>{selected=f;render()};
   const grid=document.createElement('div');grid.className='gan-cal-grid';for(let k=0;k<9;k++)grid.append(cell(index(f,k)));panel.append(label,grid);net.append(panel);
  }
  const focus=$('ganCalFocus');focus.replaceChildren();const heading=document.createElement('b');heading.textContent=tr('正对 '+M.COLORS[PUBLIC[selected]].name+' 色中心','Face '+M.COLORS[PUBLIC[selected]].en+' center');focus.append(heading);
  const guide=document.createElement('div');guide.className='gan-cal-guide';
  for(const [side,k] of [['top',1],['left',3],['right',5],['bottom',7]]){
   const f=adjacent(selected,k),c=PUBLIC[f],d=document.createElement('span');d.className='gan-guide-'+side;d.textContent=f+' · '+tr(M.COLORS[c].name,M.COLORS[c].en);d.style.background=M.COLORS[c].hex;d.style.color=['B','G','R'].includes(c)?'white':'#171c23';guide.append(d)
  }
  const big=document.createElement('div');big.className='gan-cal-grid gan-guide-main';for(let k=0;k<9;k++)big.append(cell(index(selected,k)));guide.append(big);focus.append(guide);
  const preview=$('ganCalPreview');preview.replaceChildren();const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 180 166');svg.setAttribute('aria-label','Lab view');
  for(const [f,q] of [['U',[[90,5],[168,35],[90,65],[12,35]]],['F',[[12,35],[90,65],[90,155],[12,125]]],['R',[[90,65],[168,35],[168,125],[90,155]]]]){
   // Top face is observed with its back edge toward top-left, front edge toward bottom-right.
   const corners=f==='U'?[q[0],q[1],q[2],q[3]]:q;
   const at=(u,v)=>[0,1].map(i=>(1-v)*((1-u)*corners[0][i]+u*corners[1][i])+v*((1-u)*corners[3][i]+u*corners[2][i]));
   for(let k=0;k<9;k++){const r=Math.floor(k/3),c=k%3,u=c/3,v=r/3,d=1/3;const el=document.createElementNS(ns,'polygon');el.setAttribute('points',[at(u,v),at(u+d,v),at(u+d,v+d),at(u,v+d)].map(p=>p.join(',')).join(' '));el.setAttribute('fill',cells[index(f,k)]?M.COLORS[cells[index(f,k)]].hex:'#354154');el.setAttribute('stroke','#101620');el.setAttribute('stroke-width','2');svg.append(el)}
  }preview.append(svg);
  $('ganCalUndo').disabled=blocked||!history.length;$('ganCalClear').disabled=blocked;
  $('ganCalUndo').textContent=tr('撤销','Undo');$('ganCalClear').textContent=tr('清空','Clear');
  const validation=$('ganCalValidation');validation.replaceChildren();
  const summary=document.createElement('span');summary.textContent=v.ok?tr('数学合法；可进行求解复验。','Mathematically legal; ready for solver verification.'):cells.every(Boolean)?tr('录入存在冲突，请核对。','Input has conflicts. Please check.'):tr('请完成全部贴纸；中心块已固定。','Fill all stickers; centers are fixed.');validation.append(summary);
  // Messages come from the shared component and follow the UI language (no untranslated validator text).
  if(cells.every(Boolean)&&!v.ok){const list=document.createElement('ul');for(const c of d.conflicts){const x=D.describe(c,d.faceColors||{}),li=document.createElement('li');li.dataset.kind=c.kind;li.textContent=x.tag+' · '+x.text;list.append(li)}validation.append(list)}
  if(marks.size){const legend=document.createElement('p');legend.textContent=tr('红框：冲突块；黄框：疑似格。请对照实物，手动重新填色。','Red: conflicting piece; amber: suspect sticker. Check the physical cube and repaint.');validation.append(legend);
   const locate=document.createElement('button');locate.type='button';locate.className='ctl';locate.textContent=tr('定位下一处','Locate next');locate.onclick=()=>{const fs=[...new Set([...marks.keys()].sort((a,b)=>(marks.get(b)==='conflict')-(marks.get(a)==='conflict')).map(i=>M.FACES[Math.floor(i/9)]))];selected=fs[(fs.indexOf(selected)+1)%fs.length];render()};validation.append(locate)}
  if(v.issues.some(x=>['v.parity','v.flip','v.twist'].includes(x.k))){const note=document.createElement('p');note.textContent=tr('此类整体约束错误无法唯一定位，请逐个核对棱块/角块及相邻面方向。','Global constraint error: the exact sticker is not uniquely identifiable. Check edges/corners and face orientation.');validation.append(note)}
  const suggest=$('ganCalSuggest');suggest.replaceChildren();
  if(!blocked&&d.status==='INVALID'&&d.faceColors)suggest.append(D.suggestions(cells,view,render,next=>{invalidate();history.push(cells.slice());cells=next;render()}));
  $('ganCalVerify').disabled=blocked||!v.ok||proof==='running';
  $('ganCalVerify').textContent=proof==='running'?tr('正在复验…','Verifying…'):tr('求解复验','Verify by solving');
  $('ganCalProof').textContent=proof==='verified'?tr('求解复验通过：独立重放已复原（不证明与实物完全一致）。','Solver verified: independent replay solved. Physical match is not proven.'):proof==='unavailable'?tr('求解器暂不可用，录入仍通过数学合法性校验；可重试。','Solver unavailable; mathematical validation still passes. Retry available.'):proof==='running'?tr('正在独立验证，不修改案例。','Verifying without changing the case.'):'';
  $('ganCalApply').disabled=blocked||!v.ok||proof==='running';
  if(v.ok&&verified===native(cells).join(''))$('ganCalApply').textContent=tr('同步已校验状态','Sync verified state');
 }
 $('ganCalVerify').onclick=verify;
 $('ganCalUndo').onclick=()=>{if(history.length){invalidate();cells=history.pop();render()}};
 $('ganCalClear').onclick=()=>{invalidate();history.push(cells.slice());cells=initial();render()};
 $('ganCalApply').onclick=()=>{if(blocked||worker)return;const f=mode==='reset'?M.solvedState(M.DEFAULT_SCHEME).join(''):native(cells).join('');if(!M.validate([...f]).ok)return;onApply(mode,f)};
 return {open(m){invalidate();mode=m;blocked=false;cells=initial();history=[];selected='F';chosen='G';view={};msg.textContent='';host.hidden=false;render()},close(){invalidate();mode=null;host.hidden=true;msg.textContent=''},block(text){invalidate();blocked=true;msg.textContent=text;render()},message(text){msg.textContent=text},get mode(){return mode},render};
}
