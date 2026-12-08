(function(){
'use strict';
const $=id=>document.getElementById(id), math=CubeLogicPhotoMath, faces='URFDLB';
const names={W:'White',Y:'Yellow',R:'Red',O:'Orange',G:'Green',B:'Blue'};
const zh={W:'白',Y:'黄',R:'红',O:'橙',G:'绿',B:'蓝'};
const palette={W:'#f1f1ee',Y:'#f5d345',R:'#d74242',O:'#f1923e',G:'#40ad73',B:'#4182e3'};
const canvas=$('photoCanvas'),ctx=canvas.getContext('2d');
const photoDialog=$('photoDialog'), reviewDialog=$('cornerReviewDialog');
const tr=(ch,en)=>document.documentElement.lang==='en'?en:ch;
const status=s=>{$('photoStatus').textContent=s};
const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const cellName=i=>tr(faces[i/9|0]+' 面 · 第 '+(i%9+1)+' 格','Face '+faces[i/9|0]+' · cell '+(i%9+1));
const colorName=c=>tr(zh[c],names[c]);
let images=[], entries=[], points=[], results=[], generation=0, busy=false;
let review=null, decision=null, answers={}, history=[], editing=null;

async function decode(file){
 const url=URL.createObjectURL(file);
 try{
  const im=new Image();
  im.src=url;
  await im.decode();
  const canvas=document.createElement('canvas'),scale=Math.min(1,1000/Math.max(im.naturalWidth,im.naturalHeight));
  canvas.width=Math.round(im.naturalWidth*scale);
  canvas.height=Math.round(im.naturalHeight*scale);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(im,0,0,canvas.width,canvas.height);
  return {im,ctx};
 }finally{URL.revokeObjectURL(url)}
}
function invalidate(){
 entries=[];points=[];results=[];review=null;decision=null;answers={};history=[];editing=null;
}
function button(text,click){
 const b=document.createElement('button');
 b.type='button';b.className='ctl';b.textContent=text;b.onclick=click;
 return b;
}
function missing(){
 return [...faces].filter(f=>!entries.some(e=>e.face===f));
}
function allowedPhotos(face){
 const opposite=faces[(faces.indexOf(face)+3)%6],known=entries.find(e=>e.face===opposite);
 return [0,1].filter(p=>(!known||p!==known.photo)&&entries.filter(e=>e.photo===p).length<3);
}
function photoCards(){
 $('photoCards').replaceChildren(...images.map(({ctx},index)=>{
  const card=document.createElement('div');card.className='corner-card';
  const image=new Image();image.src=ctx.canvas.toDataURL('image/jpeg',.72);image.alt=tr('照片 ','Photo ')+(index+1);
  const caption=document.createElement('div'),detected=entries.filter(e=>e.photo===index);
  caption.textContent=image.alt+(results[index]?' · '+detected.length+'/3'+(detected.length?' · '+detected.map(e=>e.face+(e.manual?'*':'')).join(' '):''):'');
  if(results[index]?.reason==='center')caption.textContent+=tr(' · 中心色不明确',' · ambiguous centers');
  card.append(image,caption);
  const replace=document.createElement('label');
  replace.className='ctl file-picker';replace.textContent=tr('替换','Replace');
  const input=document.createElement('input');
  input.type='file';input.accept='image/*';input.setAttribute('aria-label',tr('替换照片 ','Replace photo ')+(index+1));
  input.onchange=()=>load(input,'replace',index);
  input.disabled=busy;replace.append(input);
  const remove=button(tr('移除','Remove'),()=>{
   generation++;busy=false;images.splice(index,1);invalidate();refresh();
  });
  card.append(replace,remove);
  return card;
 }));
}
function refresh(){
 const n=images.length, total=entries.length;
 $('photoFileHint').textContent=tr(
  n===1?'1/2 张照片 · 第一张已保留。各层保持不动，翻转整个魔方拍摄相对角点。':n===2?'2/2 张照片 · 仅本机处理':'0/2 张照片 · 拍下同一角点相邻的三个面。各层保持不动。',
  n===1?'1/2 photos · First photo kept. Keep all layers fixed and turn the whole cube to show the opposite corner.':n===2?'2/2 photos · Processed on this device':'0/2 photos · Capture three faces meeting at one corner. Keep all layers fixed.');
 $('photoCaptureLabel').hidden=n===2;
 $('photoCapture').disabled=busy;$('photoFiles').disabled=busy;
 $('photoApply').hidden=!review;$('photoApply').disabled=!review;
 photoCards();
 const fallback=!busy&&n===2&&results.length===2&&results.every(r=>!r.reason&&r.entries.length>=2)&&total<6;
 $('photoFallback').hidden=$('photoSave').hidden=$('photoClear').hidden=!fallback;
 if(fallback){
  const face=$('photoFace').value;
  $('photoFace').replaceChildren(...missing().map(f=>new Option(f,f)));
  if(missing().includes(face))$('photoFace').value=face;
  selectPhoto();
 }
 if(busy){status(tr('正在读取或定位照片…','Reading photos and locating faces…'));return}
 if(n<2){status('');return}
 if(results.some(r=>r.reason==='center')){
  status(tr('中心色不明确或重复。请替换照片，确保六个中心颜色各不相同。','Centers are ambiguous or repeated. Replace the photo and check that all six center colors are distinct.'));return;
 }
 if(results.some(r=>r.entries.length<2)){
  status(tr('未找到足够的相邻 3×3 网格。请替换照片，露出在同一角点交会的三个面。','Too few adjacent 3×3 grids. Replace the photo with one showing three faces meeting at a corner.'));return;
 }
 status(tr('已定位 '+total+'/6 面'+(fallback?' · 仅补标缺失面':''),'Located '+total+'/6 faces'+(fallback?' · mark missing faces only':'')));
}
function selectPhoto(){
 const select=$('photoNumber'),last=select.value;
 select.replaceChildren(...allowedPhotos($('photoFace').value).map(i=>new Option(tr('照片 ','Photo ')+(i+1),i)));
 if([...select.options].some(o=>o.value===last))select.value=last;
 points=[];renderMarking();
}
function renderMarking(){
 const im=images[+$('photoNumber').value]?.ctx.canvas;
 $('photoSave').disabled=true;$('photoPreview').replaceChildren();
 if(!im)return;
 canvas.width=im.width;canvas.height=im.height;ctx.drawImage(im,0,0);
 ctx.font='16px sans-serif';ctx.strokeStyle='#fff';ctx.lineWidth=3;
 ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
 if(points.length===4)ctx.closePath();ctx.stroke();
 for(const p of points){ctx.beginPath();ctx.arc(p.x,p.y,6,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill()}
 if(math.validQuad(points)&&signedArea(points)>0){
  for(const rgb of math.sample(images[+$('photoNumber').value].ctx,points)){
   const dot=document.createElement('span');dot.style.background='rgb('+rgb.join(',')+')';$('photoPreview').append(dot);
  }
  $('photoSave').disabled=false;
 }
}
function signedArea(q){
 return q.reduce((a,p,i)=>a+p.x*q[(i+1)%4].y-p.y*q[(i+1)%4].x,0);
}
function prepare(entry){
 const ctx=images[entry.photo].ctx;
 return {...entry,samples:math.sample(ctx,entry.q),observations:CubeSixPhoto.observe(ctx,entry.q)};
}
function finishGeometry(){
 if(entries.length!==6)return;
 const aligned=CubeCornerGeometry.align(entries);
 const shifts=CubeSixPhoto.edgeShifts(aligned);
 if(entries.some(e=>!shifts[e.face]||shifts[e.face].conflict||shifts[e.face].evidence.length!==2)){
  status(tr('六面朝向或共享边不一致。请更换对应照片。','Face orientations or shared edges conflict. Replace the affected photo.'));return;
 }
 try{
  review=CubeCornerConfidence.evidence(aligned.map(prepare));
  $('photoApply').hidden=false;$('photoApply').disabled=false;
  showReview();
 }catch{
  status(tr('无法验证共享边或六面数据，请替换照片。','Unable to verify shared edges or all six faces. Replace the photo.'));
 }
}
async function analyze(token){
 busy=true;refresh();await frame();
 const found=[];
 for(const [photo,image] of images.entries()){
  if(token!==generation)return;
  status(tr('正在定位照片 ','Locating faces in photo ')+(photo+1)+' / 2');
  await frame();
  if(token!==generation)return;
  const result=CubeCornerGeometry.locate(image.ctx);
  found.push(result);
  results=found.slice();
  entries.push(...result.entries.filter(e=>e.face).map(e=>({...e,photo})));
  photoCards();
 }
 if(new Set(entries.map(e=>e.face)).size!==entries.length)found.forEach(r=>r.reason='center');
 busy=false;refresh();
 if(results.every(r=>!r.reason))finishGeometry();
}
async function load(input,mode,index){
 const files=[...input.files];
 input.value='';
 if(!files.length)return;
 if(files.length!==(mode==='batch'?2:1)){
  status(tr('请选择恰好两张对角照片','Choose exactly two opposite-corner photos'));return;
 }
 if(mode==='add'&&images.length===2)return;
 const token=++generation;
 busy=true;refresh();
 try{
  const loaded=await Promise.all(files.map(decode));
  if(token!==generation)return;
  if(mode==='batch')images=loaded;
  else if(mode==='replace')images[index]=loaded[0];
  else images.push(loaded[0]);
  invalidate();busy=false;
  if(images.length===2)await analyze(token);
  else refresh();
 }catch{
  if(token!==generation)return;
  busy=false;refresh();
  status(tr('无法读取或分析图片。请尝试另一张照片。','Could not read or analyze the image. Try another photo.'));
 }
}
$('photoInput').onclick=()=>{
 generation++;images=[];busy=false;invalidate();refresh();photoDialog.showModal();
};
$('closePhoto').onclick=()=>photoDialog.close();
photoDialog.addEventListener('close',()=>{
 if(photoDialog.open)return;
 generation++;images=[];busy=false;invalidate();
});
$('photoFiles').onchange=e=>load(e.target,'batch');
$('photoCapture').onchange=e=>load(e.target,'add');
$('photoFace').onchange=selectPhoto;
$('photoNumber').onchange=$('photoClear').onclick=()=>{points=[];renderMarking()};
canvas.onclick=e=>{
 if($('photoFallback').hidden||points.length>=4)return;
 const b=canvas.getBoundingClientRect();
 points.push({x:(e.clientX-b.left)*canvas.width/b.width,y:(e.clientY-b.top)*canvas.height/b.height});
 renderMarking();
};
$('photoSave').onclick=()=>{
 const photo=+$('photoNumber').value,face=$('photoFace').value;
 if(!missing().includes(face)||!allowedPhotos(face).includes(photo)||!math.validQuad(points)||signedArea(points)<=0)return;
 const peers=entries.filter(e=>e.photo===photo), q=points.slice();
 const expected=CubeCornerGeometry.identify(images[photo].ctx,q);
 if((expected&&expected!==face)||peers.some(e=>CubeCornerGeometry.shared(q,e.q).error>.13)){
  status(tr('框选面与目标中心色或相邻共享边不符，请重标。','The marked face does not match the center color or shared edges. Mark it again.'));return;
 }
 entries.push({q,face,photo,manual:true});points=[];refresh();finishGeometry();
};
window.cubeLogicPhotoDebug={
 geom:()=>Object.fromEntries(entries.map(e=>[faces.indexOf(e.face),structuredClone(e)])),
 orient:()=>({shifts:Object.fromEntries(Object.entries(review?.shifts||{}).map(([f,v])=>[f,v.shift]))})
};
function highlight(loc){
 const im=images[loc.photo].im,k=Math.min(1,1000/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.round(im.naturalWidth*k),h=Math.round(im.naturalHeight*k),c=$('cornerOriginal'),g=c.getContext('2d');
 c.width=w;c.height=h;g.drawImage(im,0,0,w,h);
 const r=loc.cell/3|0,col=loc.cell%3,q=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>math.project(loc.q,(col+u)/3,(r+v)/3));
 function line(){g.beginPath();q.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.stroke()}
 g.strokeStyle='#101620';g.lineWidth=8;line();g.strokeStyle='#fff046';g.lineWidth=4;line();
 const minX=Math.max(0,Math.min(...q.map(p=>p.x))-12),minY=Math.max(0,Math.min(...q.map(p=>p.y))-12),maxX=Math.min(w,Math.max(...q.map(p=>p.x))+12),maxY=Math.min(h,Math.max(...q.map(p=>p.y))+12),z=$('cornerZoom'),zc=z.getContext('2d');
 z.width=Math.max(1,Math.ceil(maxX-minX));z.height=Math.max(1,Math.ceil(maxY-minY));zc.drawImage(c,minX,minY,z.width,z.height,0,0,z.width,z.height);
}
function recordAnswer(i,c){
 history.push({i,previous:answers[i]});
 answers[i]=c;editing=null;renderReview();
}
function undo(){
 const last=history.pop();
 if(!last)return;
 if(last.previous===undefined)delete answers[last.i];
 else answers[last.i]=last.previous;
 editing=null;renderReview();
}
function renderNet(state,inferred){
 const net=$('cornerNet'),list=$('cornerInferred');
 net.replaceChildren();list.replaceChildren();
 const positions=[[2,1],[3,2],[2,2],[2,3],[1,2],[4,2]];
 for(const [f,face] of [...faces].entries()){
  const group=document.createElement('div'),title=document.createElement('b');
  group.className='corner-net-face';group.style.gridColumn=positions[f][0];group.style.gridRow=positions[f][1];
  title.textContent=face;group.append(title);net.append(group);
  for(let j=0;j<9;j++){
   const i=f*9+j,c=state[i],cell=document.createElement('span');
   cell.style.background=palette[c];cell.title=cellName(i)+' · '+colorName(c);
   if(inferred.includes(i)){
    cell.dataset.inferred=i;cell.textContent='*';
    const label=document.createElement('li');
    label.textContent=cell.title+' · '+tr('照片 ','Photo ')+(review.locations[i].photo+1);
    list.append(label);
   }
   group.append(cell);
  }
 }
}
function reviewCell(i){
 $('cornerLocation').dataset.index=String(i);$('cornerLocation').textContent=cellName(i);
 highlight(review.locations[i]);
 const score=review.scores[i],tier=score>=90?tr('高','high'):score>=70?tr('中','medium'):tr('低','low');
 $('cornerScore').textContent=tr('图像证据分 ','Image evidence score ')+score+' · '+tier;
 $('cornerOcclusion').hidden=!CubeCornerConfidence.obscured(review.observations[i]);
 $('cornerColors').replaceChildren(...[...'WYROGB'].map(c=>{
  const b=button(colorName(c),()=>recordAnswer(i,c));b.className='ctl corner-color';b.dataset.color=c;
  const swatch=document.createElement('i');swatch.style.background=palette[c];b.prepend(swatch);
  return b;
 }));
}
function renderReview(){
 decision=CubeCornerConfidence.decide(review,answers);
 const i=editing??(decision.kind==='ask'?decision.index:null);
 const ask=i!==null,ready=!ask&&decision.kind==='ready',conflict=!ask&&decision.kind==='conflict';
 $('cornerProgress').textContent=tr('颜色复核 ','Color checks ')+Object.keys(answers).length+' / 3';
 $('cornerQuestion').hidden=$('cornerColors').hidden=!ask;
 $('cornerResult').hidden=ask;$('cornerFinish').hidden=!ready;
 $('cornerManual').hidden=ask||ready;
 $('cornerUndo').hidden=!history.length;$('cornerCancelEdit').hidden=editing===null;
 $('cornerConfirm').checked=false;
 $('cornerConfirmRow').hidden=!ready||!decision.inferred.length;
 $('cornerFinish').disabled=ready&&decision.inferred.length>0;
 $('cornerHistory').replaceChildren(...Object.entries(answers).map(([key,c])=>
  button(tr('修改 ','Edit ')+cellName(+key)+' · '+colorName(c),()=>{editing=+key;renderReview()})));
 if(ask){reviewCell(i);return}
 $('cornerNet').replaceChildren();$('cornerInferred').replaceChildren();
 if(ready){
  $('cornerResultTitle').textContent=tr('找到符合魔方约束的候选状态；合法性不代表照片识别一定正确',
   'Found a candidate that satisfies cube constraints. A legal state can still differ from the photos.');
  $('cornerResultNote').textContent=decision.inferred.length?tr('带星号的格子来自约束推断。请逐一与实物核对。','Starred stickers were inferred from constraints. Compare each with the physical cube.'):'';
  renderNet(decision.state,decision.inferred);
 }else{
  $('cornerResultTitle').textContent=conflict?tr('图像证据与魔方约束冲突','Image evidence conflicts with cube constraints'):tr('仍有不确定色块','Uncertain stickers remain');
  $('cornerResultNote').textContent=conflict&&decision.conflicts.length?
   decision.conflicts.map(i=>cellName(i)+' · '+colorName(review.baseline[i])).join(' / '):
   tr('请修改回答、替换照片或手动核对剩余色块。','Revise your answers, replace the photos or review the remaining stickers manually.');
 }
}
function showReview(){
 renderReview();
 $('photoApply').hidden=true;
 if(!reviewDialog.open)reviewDialog.showModal();
}
reviewDialog.addEventListener('close',()=>{
 if(review&&photoDialog.open)$('photoApply').hidden=false;
});
function handoff(state){
 reviewDialog.close();photoDialog.close();cubeLogic.reviewPhoto(state);
}
$('cornerReviewClose').onclick=()=>reviewDialog.close();
$('cornerUndo').onclick=undo;
$('cornerCancelEdit').onclick=()=>{editing=null;renderReview()};
$('cornerConfirm').onchange=()=>{$('cornerFinish').disabled=!$('cornerConfirm').checked};
$('cornerFinish').onclick=()=>{
 if(decision?.kind==='ready'&&editing===null&&(!decision.inferred.length||$('cornerConfirm').checked))handoff(decision.state);
};
$('cornerManual').onclick=()=>{
 if(!review||!['manual','conflict'].includes(decision?.kind))return;
 const base=[...review.baseline];
 for(const i of [...decision.suspects,...(decision.conflicts||[])])base[i]='?';
 for(const [i,c] of Object.entries(answers))base[i]=c;
 handoff(base.join(''));
};
$('photoApply').onclick=()=>{if(review)showReview()};
})();
