/* Six-face local photo reconstruction. No network, no AI API. */
(function(root){
'use strict';
const colors='WYROGB'; // URFDLB = Y,R,B,W,O,G
const centers='YRBWOG';
const typical={W:[225,228,230],Y:[225,215,40],G:[20,160,80],B:[20,70,175],R:[190,25,40],O:[245,110,25]};
const math=root.CubeLogicPhotoMath;
const rotate=s=>[s[6],s[3],s[0],s[7],s[4],s[1],s[8],s[5],s[2]];
function rotations(s){const out=[];for(let i=0;i<4;i++){let k=s.join('');if(!out.some(x=>x.s.join('')===k))out.push({s:s.slice(),turns:i});s=rotate(s);}return out;}
function candidates(faces,validate,order=centers){
 const list=order.split('').map(c=>rotations(faces[c]));
 let out=[],cur=[],turns=[];
 function visit(i){if(i===6){const s=cur.flat().join('');if(validate([...s]).ok)out.push({state:s,turns:turns.slice()});return;}
 for(const x of list[i]){cur.push(x.s);turns.push(x.turns);visit(i+1);cur.pop();turns.pop();}}
 visit(0);return out;
}
const lab=rgb=>root.CubeLabColorCluster.rgb2lab(rgb);
function distance(a,b){return Math.hypot((a[0]-b[0])*.65,a[1]-b[1],a[2]-b[2]);}
function classify(rgb,refs=typical){let a=lab(rgb),rank=colors.split('').map(c=>({c,d:distance(a,lab(refs[c]))})).sort((x,y)=>x.d-y.d);return {color:rank[0].c,uncertain:rank[0].d>38||rank[1].d-rank[0].d<9,margin:rank[1].d-rank[0].d};}
// Connected-component grid detector for clean, separated 3x3 stickers (unchanged from V0.3.1).
// Refuse missing or inconsistent geometry rather than manufacture a crop.
function stickerMask(pixels,N){const mask=new Uint8Array(N);for(let i=0;i<N;i++){const r=pixels[i*4],g=pixels[i*4+1],b=pixels[i*4+2],max=Math.max(r,g,b),min=Math.min(r,g,b);mask[i]=((max>65&&max-min>42)||(min>125&&max>160))?1:0;}return mask;}
function detect(ctx){
 const w=ctx.canvas.width,h=ctx.canvas.height, pixels=ctx.getImageData(0,0,w,h).data,N=w*h,mask=stickerMask(pixels,N),seen=new Uint8Array(N),queue=new Int32Array(N);
 const components=[];
 for(let i=0;i<N;i++){if(!mask[i]||seen[i])continue;let head=0,tail=1;queue[0]=i;seen[i]=1;let x0=w,y0=h,x1=0,y1=0,sx=0,sy=0;
  while(head<tail){let p=queue[head++],x=p%w,y=(p/w)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);sx+=x;sy+=y;
   for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(q>=0&&mask[q]&&!seen[q]){seen[q]=1;queue[tail++]=q;}
  }
  let bw=x1-x0+1,bh=y1-y0+1;if(tail>=35&&bw>=6&&bh>=6&&bw/bh>.5&&bw/bh<2&&tail/(bw*bh)>.48&&tail<N*.17)components.push({x:sx/tail,y:sy/tail,w:bw,h:bh,a:tail});
 }
 const pts=components.sort((a,b)=>b.a-a.a).slice(0,70);
 let best=null;
 for(const a of pts)for(const b of pts){
  let dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(dx<=0||Math.abs(dy)>dx*.45||len<Math.min(a.w,a.h)*.8||len>Math.max(a.w,a.h)*2.3)continue;
  for(const c of pts){
   let ex=c.x-a.x,ey=c.y-a.y,el=Math.hypot(ex,ey);if(ey<=0||Math.abs(ex)>ey*.45||el/len<.68||el/len>1.45||Math.abs(dx*ex+dy*ey)/(len*el)>.28)continue;
   let used=new Set(),score=0,ok=true;
   for(let y=0;y<3&&ok;y++)for(let x=0;x<3;x++){
    const px=a.x+x*dx+y*ex,py=a.y+x*dy+y*ey;
    let nearest=null,dist=Infinity;for(const p of pts){if(used.has(p)||p.a/a.a<.36||p.a/a.a>2.8)continue;let d=Math.hypot(p.x-px,p.y-py);if(d<dist){dist=d;nearest=p;}}
    if(!nearest||dist>Math.min(len,el)*.25){ok=false;break;}used.add(nearest);score+=dist/Math.min(len,el)+Math.abs(Math.log(nearest.a/a.a))*.15;
   }
   if(ok&&(!best||score<best.score)){
    let p=(x,y)=>({x:a.x+x*dx+y*ex,y:a.y+x*dy+y*ey});let q=[p(-.5,-.5),p(2.5,-.5),p(2.5,2.5),p(-.5,2.5)];
    if(q.every(p=>p.x>=-2&&p.y>=-2&&p.x<=w+1&&p.y<=h+1))best={q,score};
   }
  }
 }
 return best;
}
// ---- M7.1 B · regional pixel voting ----
// HSV bands on the OpenCV 8-bit scale (H 0..179, S/V 0..255). These are starting heuristics from the
// Owner's two-photo PoC, not universally calibrated thresholds; adjust only with new evidence.
const HSV_RULES={W:{sMax:75,vMin:115},Y:{h:[[19,39]],sMin:115,vMin:60},G:{h:[[39,85]],sMin:95,vMin:45},B:{h:[[85,145]],sMin:90,vMin:28},R:{h:[[0,5],[165,180]],sMin:135,vMin:60},O:{h:[[5,19]],sMin:150,vMin:70}};
const VOTE={candidate:.20,support:.70,margin:.30};
function toHSV(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){if(mx===r)h=60*(g-b)/d;else if(mx===g)h=120+60*(b-r)/d;else h=240+60*(r-g)/d;if(h<0)h+=360;}return [h/2,mx?255*d/mx:0,mx];}
function hsvLabel(r,g,b,rules=HSV_RULES){const [h,s,v]=toHSV(r,g,b);if(s<rules.W.sMax&&v>rules.W.vMin)return 'W';for(const c of 'YGBRO'){const x=rules[c];if(s<x.sMin||v<x.vMin)continue;if(x.h.some(([a,z])=>h>=a&&h<z))return c;}return '?';}
// Normalised cell sample points: interior square |u|,|v|<0.358, radius<0.46; the centre sticker uses an
// annulus r>0.23 so a printed logo does not decide the centre colour.
function cellPoints(center,n=30){const pts=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++){const u=(j+.5)/n-.5,v=(i+.5)/n-.5,r=Math.hypot(u,v);if(Math.abs(u)<.358&&Math.abs(v)<.358&&r<.46&&(!center||r>.23))pts.push([u,v]);}return pts;}
const PTS=cellPoints(false),CPTS=cellPoints(true);
function median(list){if(!list.length)return [0,0,0];return [0,1,2].map(i=>{const a=list.map(x=>x[i]).sort((p,q)=>p-q);return a[a.length>>1];});}
function pixelAt(data,w,h,p){const x=Math.max(0,Math.min(w-1,Math.round(p.x))),y=Math.max(0,Math.min(h-1,Math.round(p.y))),o=(y*w+x)*4;return [data[o],data[o+1],data[o+2]];}
function observe(ctx,q,rules=HSV_RULES){
 const w=ctx.canvas.width,h=ctx.canvas.height,data=ctx.getImageData(0,0,w,h).data,out=[];
 for(let k=0;k<9;k++){
  const row=(k/3)|0,col=k%3,votes={W:0,Y:0,R:0,O:0,G:0,B:0,'?':0},by={},all=[];
  for(const [u,v] of (k===4?CPTS:PTS)){const rgb=pixelAt(data,w,h,math.project(q,(col+.5+u)/3,(row+.5+v)/3)),l=hsvLabel(rgb[0],rgb[1],rgb[2],rules);votes[l]++;(by[l]||(by[l]=[])).push(rgb);all.push(rgb);}
  const total=all.length,rank=colors.split('').sort((a,b)=>votes[b]-votes[a]),top=rank[0],support=votes[top]/total,margin=support-votes[rank[1]]/total,reject=votes['?']/total;
  const candidate=support>=VOTE.candidate?top:'?';
  out.push({top,support:+support.toFixed(3),margin:+margin.toFixed(3),reject:+reject.toFixed(3),candidate,highSupport:candidate!=='?'&&support>=VOTE.support&&margin>=VOTE.margin,uncertain:support<VOTE.support||margin<VOTE.margin,rgb:median(by[top]&&by[top].length?by[top]:all),n:total});
 }
 return out;
}
// ---- M7.1 A · geometry fallback ----
// A face is accepted only if a regular 3x3 lattice is visible: dark plastic at most of the four inner
// junctions and sticker-like votes in most cells. Arbitrary square photos are rejected.
function lattice(ctx,q){
 const w=ctx.canvas.width,h=ctx.canvas.height,data=ctx.getImageData(0,0,w,h).data;
 const junctions=[[1/3,1/3],[2/3,1/3],[1/3,2/3],[2/3,2/3]].map(([u0,v0])=>{let dark=0,n=0;for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){const u=u0+i*.009,v=v0+j*.009;if(Math.hypot(u-u0,v-v0)>.046)continue;const c=pixelAt(data,w,h,math.project(q,u,v));if(Math.max(c[0],c[1],c[2])<90)dark++;n++;}return +(dark/n).toFixed(3);});
 const obs=observe(ctx,q),darkJ=junctions.filter(x=>x>=.12).length,sticker=obs.filter(c=>c.support>=.5).length;
 return {ok:darkJ>=3&&sticker>=6,darkJunctions:darkJ,junctions,stickerCells:sticker,obs};
}
// Outer quadrilateral: sticker mask on a coarse block grid, closed by one block, largest blob, extreme points.
function outerQuad(ctx){
 const w=ctx.canvas.width,h=ctx.canvas.height,pixels=ctx.getImageData(0,0,w,h).data,mask=stickerMask(pixels,w*h),B=Math.max(2,Math.round(Math.min(w,h)/90)),gw=Math.ceil(w/B),gh=Math.ceil(h/B),grid=new Uint8Array(gw*gh);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x])grid[((y/B)|0)*gw+((x/B)|0)]++;
 const on=new Uint8Array(gw*gh);for(let i=0;i<gw*gh;i++)on[i]=grid[i]>=B*B*.35?1:0;
 const closed=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let any=0;for(let dy=-1;dy<=1&&!any;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<gw&&Y<gh&&on[Y*gw+X]){any=1;break;}}closed[y*gw+x]=any;}
 const seen=new Int32Array(gw*gh).fill(-1),queue=new Int32Array(gw*gh);let best=-1,bestSize=0,id=0;
 for(let i=0;i<gw*gh;i++){if(!closed[i]||seen[i]>=0)continue;let head=0,tail=1;queue[0]=i;seen[i]=id;while(head<tail){const p=queue[head++],x=p%gw,y=(p/gw)|0;for(const nb of [x>0?p-1:-1,x<gw-1?p+1:-1,y>0?p-gw:-1,y<gh-1?p+gw:-1])if(nb>=0&&closed[nb]&&seen[nb]<0){seen[nb]=id;queue[tail++]=nb;}}if(tail>bestSize){bestSize=tail;best=id;}id++;}
 if(best<0||bestSize<gw*gh*.06)return null;
 let tl=null,tr=null,br=null,bl=null;
 for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=y*gw+x;if(seen[i]!==best||!on[i])continue;const px=(x+.5)*B,py=(y+.5)*B;if(!tl||px+py<tl.x+tl.y)tl={x:px,y:py};if(!br||px+py>br.x+br.y)br={x:px,y:py};if(!tr||px-py>tr.x-tr.y)tr={x:px,y:py};if(!bl||py-px>bl.y-bl.x)bl={x:px,y:py};}
 const half=B/2,c=(p,sx,sy)=>({x:Math.max(0,Math.min(w,p.x+sx*half)),y:Math.max(0,Math.min(h,p.y+sy*half))});
 return [c(tl,-1,-1),c(tr,1,-1),c(br,1,1),c(bl,-1,1)];
}
function quadArea(q){let a=0;for(let i=0;i<4;i++){const p=q[i],n=q[(i+1)%4];a+=p.x*n.y-n.x*p.y;}return a/2;}
// Locate a face: clean grid first, then outer quadrilateral, then whole frame (already rectified / tight crop).
function locate(ctx){
 const w=ctx.canvas.width,h=ctx.canvas.height,reasons=[],g=detect(ctx);
 if(g)return {q:g.q,method:'grid',reasons};
 reasons.push('未找到 9 块分离色块（色块粘连或间隙不清）');
 const tries=[],o=outerQuad(ctx);if(o)tries.push(['outer',o]);else reasons.push('未找到外框候选');
 if(w/h>.8&&w/h<1.25)tries.push(['frame',[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}]]);
 for(const [m,q] of tries){
  const name=m==='outer'?'外框':'整幅裁切';
  if(!math.validQuad(q)){reasons.push(name+'候选不是凸四边形');continue;}
  const sides=[0,1,2,3].map(i=>Math.hypot(q[(i+1)%4].x-q[i].x,q[(i+1)%4].y-q[i].y)),ratio=Math.max(...sides)/Math.min(...sides);
  if(m==='outer'&&(Math.abs(quadArea(q))<w*h*.08||ratio>1.7)){reasons.push(name+'候选面积或比例不符');continue;}
  const L=lattice(ctx,q);
  if(L.ok)return {q,method:m,lattice:L,reasons};
  reasons.push(name+'候选未通过 3×3 晶格校验（内交点暗缝 '+L.darkJunctions+'/4，色块区 '+L.stickerCells+'/9）');
 }
 return {q:null,method:null,reasons};
}
// ---- M7.1 C · constraint-assisted completion of exactly one unknown sticker ----
function inferOne(cells){
 const flat=Object.values(cells).flat(),unknown=flat.filter(c=>c==='?').length,count={};for(const c of flat)if(c!=='?')count[c]=(count[c]||0)+1;
 const missing=colors.split('').filter(c=>(count[c]||0)===8),full=colors.split('').filter(c=>(count[c]||0)===9);
 if(unknown!==1)return {ok:false,unknown,reason:unknown?'有 '+unknown+' 个未知格，无法唯一推断':'没有未知格'};
 if(missing.length!==1||full.length!==5)return {ok:false,unknown,reason:'颜色计数不满足「五色各 9、一色 8」，不能推断'};
 return {ok:true,unknown,color:missing[0]};
}
// ---- M7.1 D · shared-edge orientation for faces marked in the same photo ----
// Expected neighbours clockwise from the top edge in the canonical URFDLB convention.
const NEIGHBOURS={U:'BRFL',R:'UBDF',F:'URDL',D:'FRBL',L:'UFDB',B:'ULDR'};
function edgeShifts(entries,tol=.08){
 const res={};
 for(const e of entries){
  const ev=[];
  for(const o of entries){if(o===e||o.photo!==e.photo)continue;let best=null;
   for(let a=0;a<4;a++)for(let b=0;b<4;b++){const x=e.q[a],y=e.q[(a+1)%4],u=o.q[b],v=o.q[(b+1)%4],err=Math.min(Math.hypot(x.x-u.x,x.y-u.y)+Math.hypot(y.x-v.x,y.y-v.y),Math.hypot(x.x-v.x,x.y-v.y)+Math.hypot(y.x-u.x,y.y-u.y)),scale=(Math.hypot(y.x-x.x,y.y-x.y)+Math.hypot(v.x-u.x,v.y-u.y))/2;if(!best||err/scale<best.r)best={a,b,err,r:err/scale};}
   const k=NEIGHBOURS[e.face].indexOf(o.face);
   if(best&&best.r<tol){if(k<0)ev.push({other:o.face,edge:best.a,error:+best.err.toFixed(1),invalid:true});else ev.push({other:o.face,edge:best.a,shift:(k-best.a+4)%4,error:+best.err.toFixed(1)});}
  }
  const shifts=[...new Set(ev.filter(x=>!x.invalid).map(x=>x.shift))],invalid=ev.some(x=>x.invalid);
  res[e.face]={evidence:ev,shift:shifts.length===1&&!invalid?shifts[0]:null,conflict:shifts.length>1||invalid};
 }
 return res;
}
root.CubeSixPhoto={centers,colors,rotate,rotations,candidates,classify,detect,typical,HSV_RULES,VOTE,toHSV,hsvLabel,observe,lattice,outerQuad,locate,inferOne,edgeShifts,NEIGHBOURS};
})(window);
(function(){
'use strict';
const $=x=>document.getElementById(x), E={...window.CubeSixPhoto}, M=window.CubeModel, math=window.CubeLogicPhotoMath;
const names={Y:'黄 · U',R:'红 · R',B:'蓝 · F',W:'白 · D',O:'橙 · L',G:'绿 · B'};
const cname={Y:'黄',R:'红',B:'蓝',W:'白',O:'橙',G:'绿','?':'未知'};
const up={Y:'绿',R:'黄',B:'黄',W:'蓝',O:'黄',G:'黄'},right={Y:'红',R:'绿',B:'红',W:'红',O:'蓝',G:'橙'};
// Ordinary imports retain the original frame. GAN capture uses native white-up.
const defaults={names:{...names},up:{...up},right:{...right}};
let ganReview=null;
function configureFrame(cb){
 ganReview=cb;
 E.centers=cb?'WRGYOB':window.CubeSixPhoto.centers;
 if(!cb){
  Object.assign(names,defaults.names);Object.assign(up,defaults.up);Object.assign(right,defaults.right);
 }else for(const [i,c] of [...E.centers].entries()){
  const f=M.FACES[i],sides=E.NEIGHBOURS[f];
  names[c]=cname[c]+' · '+f;
  up[c]=cname[M.DEFAULT_SCHEME[sides[0]]];right[c]=cname[M.DEFAULT_SCHEME[sides[1]]];
 }
 [...$('sixPalette').children].forEach((b,i)=>b.textContent=names[E.colors[i]]);
 $('sixChoices').querySelector('p.note').hidden=!!cb;
 $('sixDialog').toggleAttribute('data-gan',!!cb);
}
const hex={W:'#f2f2ee',Y:'#efc94f',G:'#40b97a',B:'#427be9',R:'#ec6261',O:'#f39b43','?':'#4a5566'};
const methodName={grid:'自动 · 九块分离色块',outer:'自动 · 外框 + 3×3 晶格',frame:'自动 · 整幅裁切 + 3×3 晶格',manual:'手动框选'};
let cards=[],solutions=[],selected=-1,epoch=0,paint='W',cropCard=null,cropPoints=[],pending=null,lastMode=null;
function status(s){$('sixStatus').textContent=s;}
function invalidate(){solutions=[];selected=-1;pending=null;$('sixChoices').hidden=true;$('sixInfer').hidden=true;$('sixReview').disabled=true;$('sixResult').textContent='';}
function makeCanvas(im){const c=document.createElement('canvas'),scale=Math.min(1,420/Math.max(im.naturalWidth,im.naturalHeight));c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,c.width,c.height);return {c,ctx};}
async function decode(f){let im=new Image(),url=URL.createObjectURL(f);try{await new Promise((res,rej)=>{im.onload=res;im.onerror=()=>rej(Error('无法读取 '+f.name));im.src=url});return makeCanvas(im);}finally{URL.revokeObjectURL(url);}}
// Observation record per card: obs[i] from regional voting; locked = user-corrected; inferred = accepted inference.
function sampleCard(card,q,method){card.q=q;card.obs=E.observe(card.ctx,q);const c=card.obs[4];card.center=c.candidate!=='?'?c.candidate:E.classify(c.rgb).color;card.centerUncertain=c.uncertain||c.candidate==='?';card.locked={};card.inferred={};card.turns=0;card.detected=true;card.manual=method==='manual';card.method=method;card.reasons=card.reasons||[];}
function locateCard(card){const t=performance.now(),res=E.locate(card.ctx);card.ms=Math.round(performance.now()-t);card.reasons=res.reasons;if(res.q)sampleCard(card,res.q,res.method);else{card.detected=false;card.method=null;}return card;}
function refreshColors(){
 let refs={...E.typical},counts={};for(const x of cards)if(x.obs){counts[x.center]=(counts[x.center]||0)+1;refs[x.center]=x.obs[4].rgb;}
 const calibrated=Object.keys(counts).length===6&&Object.values(counts).every(x=>x===1);
 for(const x of cards)if(x.obs){
  x.lab=x.obs.map(o=>E.classify(o.rgb,calibrated?refs:E.typical).color);
  x.cells=x.obs.map((o,i)=>x.locked[i]||x.inferred[i]||o.candidate);x.cells[4]=x.center;
  x.source=x.cells.map((_,i)=>i===4?(x.centerSet?'user':'observed'):x.locked[i]?'user':x.inferred[i]?'inferred':x.cells[i]==='?'?'unknown':'observed');
  x.labDisagree=x.obs.map((o,i)=>i!==4&&o.candidate!=='?'&&x.lab[i]!==o.candidate);
  x.uncertain=x.obs.map((o,i)=>i!==4&&x.source[i]==='observed'&&(o.uncertain||x.labDisagree[i]));
 }
}
function cellTitle(c,i){const o=c.obs[i],src={observed:'观测',unknown:'未知（不强行判色）',inferred:'约束推断',user:'用户修正'}[c.source[i]];return '第 '+(i+1)+' 格 · '+cname[c.cells[i]]+' · '+src+' · 投票 '+o.top+' '+Math.round(o.support*100)+'% · 差距 '+Math.round(o.margin*100)+'% · 拒绝 '+Math.round(o.reject*100)+'%'+(c.labDisagree[i]?' · Lab 复核为'+cname[c.lab[i]]:'')+'（支持度是经验投票比例，不是校准概率）';}
function drawCard(c,expected){let el=document.createElement('article');el.className='six-card'+(expected&&c.center!==expected?' mismatch':'');el.dataset.center=c.center||'';el.dataset.id=c.id;
 const head=document.createElement('div');head.className='six-title';head.textContent=c.center?names[c.center]:'待定位面板';el.append(head);
 const body=document.createElement('div');body.className='six-body';
 let thumb=document.createElement('canvas');thumb.className='six-thumb';thumb.width=150;thumb.height=Math.max(1,Math.round(150*c.c.height/c.c.width));let t=thumb.getContext('2d');t.drawImage(c.c,0,0,thumb.width,thumb.height);if(c.q){const k=thumb.width/c.c.width;t.strokeStyle='#80e6b3';t.lineWidth=2;t.beginPath();c.q.forEach((p,i)=>i?t.lineTo(p.x*k,p.y*k):t.moveTo(p.x*k,p.y*k));t.closePath();t.stroke();t.fillStyle='#80e6b3';t.beginPath();t.arc(c.q[0].x*k,c.q[0].y*k,3.5,0,7);t.fill();}
 thumb.title='原始照片缩略图 · 绿点为采样网格左上角';body.append(thumb);
 if(c.obs){let grid=document.createElement('div');grid.className='six-grid';c.cells.forEach((k,i)=>{let b=document.createElement('button');b.type='button';b.style.background=hex[k];b.dataset.color=k;b.dataset.index=i;b.dataset.source=c.source[i];const unc=c.uncertain[i];b.textContent=i===4?'中心':k==='?'?'?':c.source[i]==='inferred'?'推':c.source[i]==='user'?'改':unc?'?':'';b.title=cellTitle(c,i);b.className=[unc?'uncertain':'',c.source[i]].join(' ').trim();b.disabled=i===4;b.onclick=()=>{c.locked[i]=paint;delete c.inferred[i];invalidate();refreshColors();render();};grid.append(b);});body.append(grid);}
 el.append(body);
 const line=document.createElement('div');line.className='note six-meta';
 if(c.detected){const unk=c.cells.filter(x=>x==='?').length,unc=c.uncertain.filter(Boolean).length;line.textContent=(methodName[c.method]||'')+(c.ms!=null&&!c.manual?' · '+c.ms+' ms':'')+(c.centerUncertain?' · 中心色请核对':'')+(unk?' · '+unk+' 格未知':'')+(unc?' · '+unc+' 格待核对':'')+(c.turns?' · 已旋转 '+c.turns*90+'°':'');}
 else line.textContent='未定位：'+(c.reasons||[]).join('；')+'。可点击下方按钮手动框选四角。';
 if(c.detected&&c.reasons&&c.reasons.length)line.title='自动定位过程：'+c.reasons.join('；');
 if(expected&&c.center&&c.center!==expected)line.textContent+=' · 中心色与此槽位不符';
 el.append(line);
 const row=document.createElement('div');row.className='six-actions';
 if(c.obs){
  const sel=document.createElement('select');sel.setAttribute('aria-label','中心色');for(const k of E.centers)sel.append(new Option(names[k],k));sel.value=c.center;sel.onchange=()=>{c.center=sel.value;c.centerUncertain=false;c.centerSet=true;invalidate();refreshColors();render();};row.append(sel);
  let r=document.createElement('button');r.className='ctl';r.textContent='↻ 旋转90°';r.title='整面顺时针旋转 90°（当前 '+c.turns*90+'°）';r.onclick=()=>{c.obs=E.rotate(c.obs);const rot=o=>{let l=E.rotate(Array.from({length:9},(_,i)=>o[i]||null));return Object.fromEntries(l.map((v,i)=>[i,v]).filter(x=>x[1]));};c.locked=rot(c.locked);c.inferred=rot(c.inferred);c.turns=(c.turns+1)%4;invalidate();refreshColors();render();};row.append(r);
 }
 let crop=document.createElement('button');crop.className='ctl';crop.textContent='重新框选';crop.onclick=()=>openCrop(c);row.append(crop);
 let replace=document.createElement('label');replace.className='six-replace ctl';replace.textContent='重拍 / 替换';let input=document.createElement('input');input.type='file';input.accept='image/*';input.setAttribute('capture','environment');input.onchange=async()=>{if(!input.files[0])return;const token=++epoch;invalidate();$('sixCrop').hidden=true;try{const d=await decode(input.files[0]);if(token!==epoch)return;let n=locateCard({...d,id:c.id});cards=cards.map(x=>x.id===c.id?n:x);invalidate();refreshColors();render();}catch(e){status(e.message);}};replace.append(input);row.append(replace);
 const remove=document.createElement('button');remove.type='button';remove.className='ctl';remove.textContent=document.documentElement.lang==='en'?'Remove':'移除';
 remove.onclick=()=>{epoch++;$('sixCrop').hidden=true;cards=cards.filter(x=>x!==c);invalidate();refreshColors();render()};row.append(remove);
 el.append(row);
 return el;
}
function slotEl(center){const el=document.createElement('article');el.className='six-slot';el.dataset.slot=center;el.innerHTML='<div class="six-title">'+names[center]+'</div><div class="note">拍摄时：上邻'+up[center]+'，右邻'+right[center]+'</div>';
 const lab=document.createElement('label');lab.className='ctl six-replace';lab.textContent='拍摄 / 选择此面';const input=document.createElement('input');input.type='file';input.accept='image/*';input.setAttribute('capture','environment');input.setAttribute('aria-label','拍摄 '+names[center]);input.onchange=()=>{if(input.files[0])addFiles([input.files[0]],false,center);};lab.append(input);el.append(lab);return el;}
function render(){
 const host=$('sixCards');host.replaceChildren();
 for(const c of E.centers){const list=cards.filter(x=>x.obs&&x.center===c);if(!list.length){host.append(slotEl(c));continue;}for(const x of list){const el=drawCard(x,c);if(list.length>1)el.classList.add('dup');el.prepend(Object.assign(document.createElement('div'),{className:'six-slotlabel',textContent:'上邻'+up[c]+' · 右邻'+right[c]}));host.append(el);}}
 for(const x of cards.filter(x=>!x.obs))host.append(drawCard(x));
 const ready=cards.length===6&&cards.every(x=>x.obs)&&new Set(cards.map(x=>x.center)).size===6;
 $('sixCheck').disabled=!ready;$('sixAligned').disabled=!ready;
 let count=cards.filter(x=>x.obs).length,duplicates=count-new Set(cards.filter(x=>x.obs).map(x=>x.center)).size,unk=cards.filter(x=>x.obs).reduce((a,x)=>a+x.cells.filter(c=>c==='?').length,0),unc=cards.filter(x=>x.obs).reduce((a,x)=>a+x.uncertain.filter(Boolean).length,0);
 status(cards.length?count+' / '+cards.length+' 面已定位'+(duplicates?' · 中心色重复，请修正':'')+(unk?' · '+unk+' 格未知':'')+(unc?' · '+unc+' 格待核对':'')+(ready?' · 可校验朝向':''):'等待六张照片');
}
function openCrop(c){invalidate();cropCard=c;cropPoints=[];$('sixCrop').hidden=false;drawCrop();$('sixCrop').scrollIntoView({block:'nearest'});}
function drawCrop(){const c=$('sixCropCanvas');c.width=cropCard.c.width;c.height=cropCard.c.height;const x=c.getContext('2d');x.drawImage(cropCard.c,0,0);x.strokeStyle='#80e6b3';x.lineWidth=2;if(cropPoints.length){x.beginPath();cropPoints.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));if(cropPoints.length===4)x.closePath();x.stroke();}for(const p of cropPoints){x.fillStyle='#fff';x.beginPath();x.arc(p.x,p.y,4,0,2*Math.PI);x.fill();}$('sixCropApply').disabled=!math.validQuad(cropPoints);}
$('sixCropCanvas').onclick=e=>{if(!cropCard||cropPoints.length===4)return;let c=$('sixCropCanvas'),b=c.getBoundingClientRect();cropPoints.push({x:(e.clientX-b.left)*c.width/b.width,y:(e.clientY-b.top)*c.height/b.height});drawCrop();};
$('sixCropReset').onclick=()=>{cropPoints=[];drawCrop();};
$('sixCropApply').onclick=()=>{try{sampleCard(cropCard,cropPoints.slice(),'manual');$('sixCrop').hidden=true;invalidate();refreshColors();render();}catch(e){status(e.message);}};
$('sixCropClose').onclick=()=>{$('sixCrop').hidden=true;cropCard=null;};
function openSix(cb){
 configureFrame(cb);epoch++;cards=[];invalidate();$('sixFiles').value='';$('sixCapture').value='';$('sixCrop').hidden=true;render();$('sixDialog').showModal();$('sixDialog').scrollTop=0;}
$('sixFaceInput').onclick=()=>openSix(null);
window.openGanSixPhoto=callback=>openSix(callback);
$('sixDialog').addEventListener('close',()=>{
 if($('sixDialog').open)return;
 epoch++;
 if(ganReview){const notify=ganReview;ganReview=null;notify(null)}
});
$('sixClose').onclick=()=>{epoch++;$('sixDialog').close();};
let nextId=0;
async function addFiles(files,replace,slot){if(replace&&files.length!==6){status('一次请选择恰好六张正面照片');return;}if(!replace&&cards.length+files.length>6){status('已有六张，请替换单张或重新上传');return;}let token=++epoch;invalidate();$('sixCrop').hidden=true;$('sixCheck').disabled=true;$('sixAligned').disabled=true;status('本地识别中…');
 try{let newCards=[];for(let i=0;i<files.length;i++){let d=await decode(files[i]);if(token!==epoch)return;newCards.push(locateCard({...d,id:replace?i:nextId+i}));}if(token!==epoch)return;nextId=(replace?0:nextId)+files.length;
  if(slot){const n=newCards[0];if(n.obs&&n.center!==slot){n.slotWarning=true;}const old=cards.find(x=>x.obs&&x.center===slot);if(old&&n.obs&&n.center===slot)cards=cards.map(x=>x===old?{...n,id:old.id}:x);else cards=cards.concat(newCards);}
  else cards=replace?newCards:cards.concat(newCards);
  invalidate();refreshColors();render();}catch(e){if(token===epoch){render();status(e.message)}}}
$('sixFiles').onchange=()=>addFiles([...$('sixFiles').files],true);
$('sixCapture').onchange=()=>{if($('sixCapture').files.length)addFiles([...$('sixCapture').files],false);$('sixCapture').value='';};
for(const k of E.colors){let b=document.createElement('button');b.type='button';b.textContent=names[k];b.style.background=hex[k];b.setAttribute('aria-pressed',String(k===paint));b.onclick=()=>{paint=k;for(const x of $('sixPalette').children)x.setAttribute('aria-pressed',String(x===b));};$('sixPalette').append(b);}
function miniNet(state,cls){const host=document.createElement('div');host.className='six-net '+(cls||'');for(let f=0;f<6;f++){let box=document.createElement('div');box.className='six-grid';box.style.gridArea='f'+f;for(let k=0;k<9;k++){let x=document.createElement('span');x.style.background=hex[state[f*9+k]];box.append(x);}host.append(box);}return host;}
function showCandidate(i){selected=i;let r=solutions[i];if(!r)return;let host=$('sixCandidateNet');host.replaceChildren();
 for(let f=0;f<6;f++){let box=document.createElement('div');box.className='six-grid';for(let k=0;k<9;k++){let x=document.createElement('span');x.style.background=hex[r.state[f*9+k]];const src=sourceAt(f,k,r.turns[f]);if(src!=='observed')x.className=src;box.append(x);}let wrap=document.createElement('div');let cap=document.createElement('div');cap.className='note'+(solutions.length>1&&new Set(solutions.map(s=>s.turns[f])).size>1?' differs':'');cap.textContent=names[E.centers[f]]+' · 旋转 '+r.turns[f]*90+'° · 上邻'+up[E.centers[f]];wrap.append(cap,box);host.append(wrap);}
 $('sixReview').disabled=false;$('sixChoiceIndex').textContent=(i+1)+' / '+solutions.length;$('sixPrev').disabled=i===0;$('sixNext').disabled=i===solutions.length-1;
 $('sixThumbs').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));}
// provenance of a sticker after the candidate's rotation (turns are clockwise quarter turns applied to the face)
function sourceAt(f,k,turns){const c=cards.find(x=>x.center===E.centers[f]);if(!c)return 'observed';let idx=Array.from({length:9},(_,i)=>i);for(let t=0;t<turns;t++)idx=E.rotate(idx);const i=idx[k];return c.source[i]==='observed'&&c.uncertain[i]?'uncertain':c.source[i];}
function facesNow(){return Object.fromEntries(cards.map(x=>[x.center,x.cells]));}
function search(faces,aligned){if(aligned){let state=E.centers.split('').flatMap(c=>faces[c]).join('');return M.validate([...state]).ok?[{state,turns:[0,0,0,0,0,0]}]:[];}return E.candidates(faces,M.validate,E.centers);}
function check(aligned){
 invalidate();if(!$('sixCrop').hidden){$('sixCrop').scrollIntoView({block:'nearest'});return}lastMode=aligned;let faces=facesNow(),count={};for(let x of Object.values(faces).flat())count[x]=(count[x]||0)+1;
 if(count['?']){
  const inf=E.inferOne(faces);
  if(!inf.ok){$('sixResult').textContent=inf.reason+'。请先手动修正（选色后点击「?」格子）；不做多格组合修复。';return;}
  const where=cards.find(x=>x.cells.includes('?')),idx=where.cells.indexOf('?'),filled={...faces,[where.center]:where.cells.map((c,i)=>i===idx?inf.color:c)},found=search(filled,aligned),others=cards.reduce((a,x)=>a+x.uncertain.filter(Boolean).length,0);
  pending={card:where.id,index:idx,color:inf.color,found:found.length};
  $('sixInfer').hidden=false;$('sixInferText').textContent=names[where.center]+' 第 '+(idx+1)+' 格无法可靠观测（遮挡 / 反光 / 低支持度）。其余计数为五色各 9、'+cname[inf.color]+' 8，必要条件推断为「'+cname[inf.color]+'」。带入后'+(aligned?'按当前对齐方向':'搜索全部 4^6 朝向')+'：'+(found.length?found.length+' 个合法状态':'没有合法状态')+'。'+(others?'另有 '+others+' 格低置信观测未核对，推断依赖它们正确。':'')+'推断不会覆盖任何观测或修正，需你确认后才使用。';
  $('sixInferAccept').disabled=!found.length;$('sixInferAccept').textContent=found.length?'接受推断：第 '+(idx+1)+' 格 = '+cname[inf.color]:'无法接受（0 个合法状态）';
  $('sixResult').textContent=found.length?'等待确认推断。':'推断后没有合法状态：请检查其他低置信格或重新拍摄。';
  $('sixInfer').scrollIntoView({block:'nearest'});return;
 }
 if(E.colors.split('').some(c=>count[c]!==9)){$('sixResult').textContent='颜色数量不符（每色应有9块）：'+E.colors.split('').map(c=>c+' '+(count[c]||0)).join(' · ')+'。请修正色块。';return;}
 solutions=search(faces,aligned);
 if(!solutions.length){$('sixResult').textContent=aligned?'当前朝向不合法，请调整方向或使用自动搜索。':'没有合法朝向组合。请检查识别颜色或重新拍摄。';return;}
 $('sixChoices').hidden=false;
 const unc=cards.reduce((a,x)=>a+x.uncertain.filter(Boolean).length,0),inf=cards.reduce((a,x)=>a+x.source.filter(s=>s==='inferred').length,0);
 $('sixResult').textContent=(solutions.length===1?(aligned?'引导对齐模式：当前对齐状态合法。':'找到唯一合法状态。'):'找到 '+solutions.length+' 个合法状态：照片中心色只能确定面，不能确定每面旋转，合法性也无法唯一确定实拍状态；请对照实物明确选择。')+(inf?' 含 '+inf+' 格推断。':'')+(unc?' 仍有 '+unc+' 格低置信观测，请重点核对。':'')+' 合法 ≠ 识别正确。';
 const thumbs=$('sixThumbs');thumbs.replaceChildren();
 if(solutions.length>1)solutions.slice(0,24).forEach((s,j)=>{const b=document.createElement('button');b.type='button';b.className='six-thumbbtn';b.title='候选 '+(j+1)+' · 旋转 '+s.turns.map(t=>t*90).join('/');b.append(miniNet(s.state));const cap=document.createElement('small');cap.textContent=String(j+1);b.append(cap);b.onclick=()=>showCandidate(j);thumbs.append(b);});
 if(solutions.length>24){const n=document.createElement('span');n.className='note';n.textContent='仅显示前 24 个，其余用 ← → 浏览';thumbs.append(n);}
 // Only automatically preview unique state; ambiguous requires an explicit choice.
 if(solutions.length===1)showCandidate(0);else{$('sixCandidateNet').replaceChildren();$('sixChoiceIndex').textContent='未选择';$('sixPrev').disabled=true;$('sixNext').disabled=false;}
 $('sixResult').scrollIntoView({block:'nearest'});
}
$('sixInferAccept').onclick=()=>{if(!pending)return;const c=cards.find(x=>x.id===pending.card);if(!c||c.cells[pending.index]!=='?')return;c.inferred[pending.index]=pending.color;const mode=lastMode;invalidate();refreshColors();render();check(mode);};
$('sixInferReject').onclick=()=>{invalidate();$('sixResult').textContent='已放弃推断：请选色后点击「?」格子手动修正。';};
$('sixCheck').onclick=()=>check(false);$('sixAligned').onclick=()=>check(true);
$('sixPrev').onclick=()=>showCandidate(Math.max(0,selected-1));$('sixNext').onclick=()=>showCandidate(Math.min(solutions.length-1,selected+1));
$('sixReview').onclick=()=>{if(selected<0)return;const s=solutions[selected].state;if(!M.validate([...s]).ok)return;const cb=ganReview;ganReview=null;$('sixDialog').close();
 if(cb)cb(s,{choices:solutions.length,uncertain:cards.reduce((n,c)=>n+Number(c.centerUncertain)+c.uncertain.filter(Boolean).length,0),inferred:cards.reduce((n,c)=>n+c.source.filter(x=>x==='inferred').length,0)});
 else cubeLogic.reviewPhoto(s);};
window.cubeSixPhotoDebug={getCards:()=>cards.map(c=>({id:c.id,center:c.center,cells:c.cells,detected:c.detected,manual:c.manual,method:c.method,reasons:c.reasons,uncertain:c.uncertain,source:c.source,obs:c.obs&&c.obs.map(o=>({top:o.top,support:o.support,margin:o.margin,reject:o.reject,candidate:o.candidate,highSupport:o.highSupport})),ms:c.ms})),getCandidates:()=>solutions.slice(),pending:()=>pending};
})();
