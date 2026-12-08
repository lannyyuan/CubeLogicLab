/* Perspective corner-photo localization. All coordinates and pixels stay in the browser. */
(function(root){
'use strict';
const math=root.CubeLogicPhotoMath;
const faces='URFDLB', centers='YRBWOG';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const EDGE_TOLERANCE=.13;
const corners=[[0,0],[1,0],[1,1],[0,1]];
const center=q=>math.project(q,.5,.5);
const pitch=q=>q.reduce((n,p,i)=>n+dist(p,q[(i+1)%4]),0)/12;

// Dark plastic between four stickers forms an interior cross or a small dark island.
// Find peaks of its distance transform, then fit the four interior grid intersections.
function junctions(data,w,h){
 const d=new Uint16Array(w*h);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x,j=i*4;
  if(Math.max(data[j],data[j+1],data[j+2])<78)d[i]=1024;
  if(d[i])d[i]=Math.min(d[i-1]+3,d[i-w]+3,d[i-w-1]+4,d[i-w+1]+4);
 }
 for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){
  const i=y*w+x;
  d[i]=Math.min(d[i],d[i+1]+3,d[i+w]+3,d[i+w-1]+4,d[i+w+1]+4);
 }
 const peaks=[];
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const i=y*w+x,r=d[i];
  if(r<5||r>36||[-1,1,-w,w,-w-1,-w+1,w-1,w+1].some(k=>d[i+k]>r))continue;
  // A dark background edge has light on only one side. Require surrounding sticker pixels.
  let lit=0;
  for(let a=0;a<8;a++){
   const theta=a*Math.PI/4,reach=Math.max(5,r*.64),sx=Math.round(x+reach*Math.cos(theta)),sy=Math.round(y+reach*Math.sin(theta));
   if(sx<0||sx>=w||sy<0||sy>=h)continue;
   const j=(sy*w+sx)*4;
   if(Math.max(data[j],data[j+1],data[j+2])>100)lit++;
  }
  if(lit>=5)peaks.push({x,y,r});
 }
 peaks.sort((a,b)=>b.r-a.r);
 const selected=[];
 for(const p of peaks){
  if(selected.some(q=>dist(p,q)<Math.max(5,q.r*.48)))continue;
  selected.push(p);
  if(selected.length===76)break;
 }
 return selected;
}
function quadFromJunctions(grid){
 return corners.map(([u,v])=>math.project(grid,3*u-1,3*v-1));
}
function measure(q,pixel){
 // Compare flat interiors against both the seam and neighbouring interiors. A flat surface
 // or a single sticker can't supply an entire independently visible 3×3 lattice.
 let flat=0,seams=0,outlines=0;
 const at=(u,v)=>pixel(math.project(q,u/3,v/3));
 const step=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
 for(let y=0;y<3;y++)for(let x=0;x<3;x++){
  const a=at(x+.5,y+.5);
  if(Math.max(...a)>75&&[[.3,.4],[.7,.6],[.4,.7],[.6,.3]].filter(([u,v])=>step(a,at(x+u,y+v))<78).length>=3)flat++;
 }
 for(const transpose of [false,true]){
  const read=transpose?(x,y)=>at(y,x):at;
  for(let i=1;i<=2;i++)for(let j=0;j<3;j++){
   let best=0;
   for(const t of [.23,.5,.77]){
    const a=read(i-.20,j+t),b=read(i+.20,j+t);
    for(const offset of [-.08,0,.08]){
     const c=read(i+offset,j+t);
     best=Math.max(best,Math.min(step(a,c),step(b,c)),step(a,b)*.65);
    }
   }
   seams+=Math.min(1,best/100);
  }
  for(const [inside,outside] of [[.16,-.12],[2.84,3.12]])for(let i=0;i<3;i++){
   outlines+=Math.min(1,step(read(inside,i+.5),read(outside,i+.5))/105);
  }
 }
 return {flat,seams,outlines,score:flat+seams+outlines*.7};
}
function shared(a,b){
 let best=null;
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const next=(i+1)%4,other=(j+1)%4;
  const error=(dist(a[i],b[other])+dist(a[next],b[j]))/(dist(a[i],a[next])+dist(b[j],b[other]));
  if(!best||error<best.error)best={i,j,error};
 }
 return best;
}
function overlap(a,b){
 const inside=(q,p)=>q.every((v,i)=>cross(v,q[(i+1)%4],p)>0);
 return inside(a,center(b))||inside(b,center(a));
}
// Outline candidates come from long contrast edges, independent of hue. Grid validation
// below still requires sticker interiors and seams. A printed outline alone cannot pass.
function outlines(pixel,w,h,accept){
 const bins=90, diagonal=Math.ceil(Math.hypot(w,h)),stride=diagonal*2+1;
 const accumulator=new Float32Array(bins*stride);
 const angles=Array.from({length:bins},(_,i)=>[Math.cos(i*Math.PI/bins),Math.sin(i*Math.PI/bins)]);
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const l=pixel({x:x-1,y}),r=pixel({x:x+1,y}),t=pixel({x,y:y-1}),b=pixel({x,y:y+1});
  const gradients=l.map((v,k)=>[r[k]-v,b[k]-t[k]]);
  const [dx,dy]=gradients.sort((a,b)=>Math.hypot(...b)-Math.hypot(...a))[0],m=Math.hypot(dx,dy);
  if(m<32)continue;
  const i=Math.round(Math.atan2(dy,dx)*bins/Math.PI);
  for(let k=-4;k<=4;k++){
   const angle=(i+k+2*bins)%bins, [c,s]=angles[angle];
   const d=Math.round(x*c+y*s)+diagonal;
   accumulator[angle*stride+d]+=Math.min(m/54,2);
  }
 }
 const peaks=[];
 for(let a=0;a<bins;a++)for(let d=3;d<stride-3;d++){
  const score=accumulator[a*stride+d];
  if(score<19)continue;
  if([-2,-1,1,2].some(k=>accumulator[a*stride+d+k]>score))continue;
  peaks.push({a,d:d-diagonal,score});
 }
 peaks.sort((a,b)=>b.score-a.score);
 const lines=[];
 for(const peak of peaks.slice(0,270)){
  const {a,d}=peak,[c,s]=angles[a];
  if(lines.some(l=>Math.abs(l.a-a)<=2&&Math.abs(l.d-d)<=4))continue;
  let start=null,last=null,n=0,best=null;
  for(let p=-diagonal;p<=diagonal;p++){
   const x=c*d-s*p,y=s*d+c*p;
   let hit=false;
   if(x>4&&x<w-4&&y>4&&y<h-4){
    for(const off of [-1,0,1]){
     const u=pixel({x:x+c*(off-1.5),y:y+s*(off-1.5)}),v=pixel({x:x+c*(off+1.5),y:y+s*(off+1.5)});
     if(u.reduce((sum,value,k)=>sum+Math.abs(value-v[k]),0)>55){hit=true;break;}
    }
   }
   if(hit){if(start===null)start=p;last=p;n++;}
   if(start!==null&&(!hit&&p-last>8||p===diagonal)){
    if(last-start>=Math.min(w,h)*.087&&n/(last-start+1)>=.62&&(!best||n>best.n))best={start,last,n};
    start=last=null;n=0;
   }
  }
  if(best)lines.push({a,d,c,s,...best});
  if(lines.length===46)break;
 }
 const joins=lines.map(()=>[]);
 for(const [i,l] of lines.entries())for(let j=i+1;j<lines.length;j++){
  const r=lines[j],det=l.c*r.s-l.s*r.c;
  if(Math.abs(det)<.28)continue;
  const x=(l.d*r.s-l.s*r.d)/det,y=(l.c*r.d-l.d*r.c)/det;
  const end=(line)=>{
   const t=-line.s*x+line.c*y, a=Math.abs(t-line.start),b=Math.abs(t-line.last);
   return Math.min(a,b)<Math.min(26,(line.last-line.start)*.36)?(a<b?0:1):null;
  };
  const a=end(l),b=end(r);
  if(a===null||b===null||x<0||y<0||x>=w||y>=h)continue;
  const p={x,y};
  joins[i].push({to:j,here:a,there:b,p});joins[j].push({to:i,here:b,there:a,p});
 }
 for(const [i,links] of joins.entries())for(const a of links){
  if(a.to<=i)continue;
  for(const b of joins[a.to]){
   if(b.to<=i||a.there===b.here)continue;
   for(const c of joins[b.to]){
    if(c.to<=a.to||c.to===b.to||b.there===c.here)continue;
    const d=joins[c.to].find(d=>d.to===i&&c.there!==d.here&&d.there!==a.here);
    if(!d)continue;
    const q=[a.p,b.p,c.p,d.p];
    if(cross(...q.slice(0,3))<0)q.reverse();
    accept(q);
   }
  }
 }
}
function fit(ctx){
 const scale=Math.min(1,420/Math.max(ctx.canvas.width,ctx.canvas.height));
 const image=document.createElement('canvas');
 image.width=Math.round(ctx.canvas.width*scale);image.height=Math.round(ctx.canvas.height*scale);
 const {width:w,height:h}=image,g=image.getContext('2d',{willReadFrequently:true});
 g.drawImage(ctx.canvas,0,0,w,h);
 const data=g.getImageData(0,0,w,h).data, points=junctions(data,w,h),candidates=[];
 const pixel=({x,y})=>{
  const i=(Math.max(0,Math.min(h-1,Math.round(y)))*w+Math.max(0,Math.min(w-1,Math.round(x))))*4;
  return [data[i],data[i+1],data[i+2]];
 };
 const accept=q=>{
  if(!q.every((p,i)=>p.x>=0&&p.y>=0&&p.x<w&&p.y<h&&cross(p,q[(i+1)%4],q[(i+2)%4])>0))return;
  const size=pitch(q);
  if(size<Math.min(w,h)*.024||size>Math.min(w,h)*.29)return;
  const m=measure(q,pixel);
  if(m.flat>=7&&m.seams>=6.1&&m.outlines>=4.0)candidates.push({q,...m});
 };
 outlines(pixel,w,h,accept);
 const checked=new Set(),minPitch=Math.min(w,h)*.025,maxPitch=Math.min(w,h)*.25;
 for(const a of points)for(const b of points){
  const width=dist(a,b);
  if(width<minPitch||width>maxPitch)continue;
  for(const d of points){
   const height=dist(a,d),area=cross(a,b,d);
   if(height<minPitch||height>maxPitch||height/width<.36||height/width>2.8||area<width*height*.38)continue;
   const expected={x:b.x+d.x-a.x,y:b.y+d.y-a.y},tolerance=Math.min(width,height)*.43;
   for(const c of points){
    if(c===a||c===b||c===d||Math.abs(c.x-expected.x)>tolerance||Math.abs(c.y-expected.y)>tolerance||dist(c,expected)>tolerance)continue;
    const grid=[a,b,c,d],id=grid.map(p=>p.y*w+p.x).sort((x,y)=>x-y).join(',');
    if(checked.has(id)||!grid.every((p,i)=>cross(p,grid[(i+1)%4],grid[(i+2)%4])>0))continue;
    checked.add(id);
    let q;
    try{q=quadFromJunctions(grid)}catch{continue}
    accept(q);
   }
  }
 }
 candidates.sort((a,b)=>b.score-a.score);
 const best=[];
 for(const candidate of candidates){
  if(best.some(b=>dist(center(candidate.q),center(b.q))<pitch(b.q)*.55))continue;
  best.push(candidate);
  if(best.length===30)break;
 }
 return {candidates:best,points,scale};
}
function identify(ctx,q){
 const observation=root.CubeSixPhoto.observe(ctx,q)[4];
 if(observation.support<.66||observation.margin<.36)return null;
 return faces[centers.indexOf(observation.candidate)]||null;
}
function locate(ctx){
 const {candidates,scale}=fit(ctx), sets=[];
 for(const [i,a] of candidates.entries())for(const [j,b] of candidates.entries()){
  if(j<=i||overlap(a.q,b.q))continue;
  const ab=shared(a.q,b.q);
  if(ab.error>EDGE_TOLERANCE)continue;
  sets.push({items:[a,b],score:a.score+b.score-ab.error*14});
  for(const [k,c] of candidates.entries()){
   if(k<=j||overlap(a.q,c.q)||overlap(b.q,c.q))continue;
   const ac=shared(a.q,c.q),bc=shared(b.q,c.q);
   if(Math.max(ac.error,bc.error)>EDGE_TOLERANCE)continue;
   if(![ac.i-ab.i,bc.i-ab.j,bc.j-ac.j].every(x=>Math.abs(x)%2===1))continue;
   // All three shared edges must meet at the same vertex of each face.
   if(![a,b,c].every((item,t)=>{
    const edgePairs=[[ab.i,ac.i],[ab.j,bc.i],[ac.j,bc.j]], [first,second]=edgePairs[t];
    const v=(first+1)%4===second?second:first;
    const pair=[ab,ac,bc];
    return pair.every((edge,e)=>{
     const links=[[a,b],[a,c],[b,c]][e],side=links.indexOf(item);
     if(side<0)return true;
     const ix=side===0?edge.i:edge.j;
     const otherIndex=side===0?(v===ix?(edge.j+1)%4:edge.j):(v===ix?(edge.i+1)%4:edge.i);
     const otherItem=links[1-side], [x,y]=edgePairs[[a,b,c].indexOf(otherItem)];
     return otherIndex===((x+1)%4===y?y:x);
    });
   }))continue;
   sets.push({items:[a,b,c],score:a.score+b.score+c.score-(ab.error+ac.error+bc.error)*14});
  }
 }
 sets.sort((a,b)=>b.items.length-a.items.length||b.score-a.score);
 if(!sets.length){
  const single=candidates[0];
  if(!single)return {entries:[],reason:'geometry'};
  const q=single.q.map(p=>({x:p.x/scale,y:p.y/scale})),face=identify(ctx,q);
  return {entries:face?[{q,face}]:[],reason:face?'geometry':'center'};
 }
 const best=sets[0], quads=best.items.map(({q})=>q.map(p=>({x:p.x/scale,y:p.y/scale})));
 const entries=quads.map(q=>({q,face:identify(ctx,q)}));
 if(entries.some(e=>!e.face))return {entries,reason:'center'};
 if(!['UD','RL','FB'].every(pair=>entries.filter(e=>pair.includes(e.face)).length<=1))return {entries,reason:'center'};
 return {entries,reason:null};
}
// Collapse independently localized endpoints to the same physical vertices.
function align(entries){
 const out=entries.map(e=>({...e,q:e.q.map(p=>({...p}))}));
 const vertices=out.flatMap(e=>e.q), groups=vertices.map((_,i)=>i);
 function join(a,b){
  const from=groups[a],to=groups[b];
  for(const [i,g] of groups.entries())if(g===from)groups[i]=to;
 }
 for(const [i,a] of out.entries())for(const [j,b] of out.entries()){
  if(i>=j||a.photo!==b.photo)continue;
  const {i:p,j:q,error}=shared(a.q,b.q);
  if(error>EDGE_TOLERANCE)continue;
  join(i*4+p,j*4+(q+1)%4);join(i*4+(p+1)%4,j*4+q);
 }
 const average=new Map();
 for(const [i,p] of vertices.entries()){
  const g=groups[i],a=average.get(g)||{x:0,y:0,n:0};
  a.x+=p.x;a.y+=p.y;a.n++;average.set(g,a);
 }
 for(const [i,p] of vertices.entries()){
  const a=average.get(groups[i]);p.x=a.x/a.n;p.y=a.y/a.n;
 }
 return out;
}
root.CubeCornerGeometry={locate,identify,shared,align};
})(window);
