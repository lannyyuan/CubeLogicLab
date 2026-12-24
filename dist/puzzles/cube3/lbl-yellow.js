// Shared by the Lab worker and the lesson. Geometry and permutations are CubeModel's.
(function(root){
'use strict';
const M=root.CubeModel;
const groups=new Map();
M.GEOM.forEach(({p},i)=>{
 const key=p.join(',');
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push(i);
});
const pieces=[...groups.values()].filter(v=>v.length>=2);
const face=i=>M.FACES[Math.floor(i/9)];
const slot=i=>M.GEOM[i].p.join(',');
const edges=pieces.filter(v=>v.length===2);
const partner=Object.fromEntries(edges.flatMap(([a,b])=>[[a,b],[b,a]]));
const homes=edges.filter(v=>v.some(i=>face(i)==='D')).map(v=>v.find(i=>face(i)==='D'));
const petal=i=>i<9;
const ready=(i,j)=>petal(i)||i===homes[j];
function positions(s){
 const down=Object.keys(partner).map(Number).filter(i=>s[i]==='D');
 return homes.map(h=>down.find(i=>s[partner[i]]===face(partner[h])));
}
const turns=[...'UFRBLD'].flatMap(f=>['',"'",'2'].map(suffix=>{
 const move=f+suffix;
 const perm=M.invertPerm(M.applyMoves(M.GEOM.map((_,i)=>i),move));
 return {move,perm};
}));
// Only the four oriented down edges matter here. Stop as soon as one more
// petal is visible. Never remove an aligned bottom edge to make a full flower.
function lift(start,borrow=false){
 const locked=start.map((v,i)=>v===homes[i]);
 const queue=[{pos:start,path:[]}],visited=new Set([start.join()]);
 for(let q=0;q<queue.length;q++){
  const {pos,path}=queue[q];
  for(const {move,perm} of turns){
   const next=pos.map(v=>perm[v]);
   const restored=locked.every((lock,i)=>!lock||next[i]===homes[i]);
   if(!borrow&&!restored)continue;
   const code=next.join();
   if(visited.has(code))continue;
   const added=next.findIndex((v,i)=>!ready(start[i],i)&&petal(v));
   if(added>=0&&restored&&start.every((v,i)=>!petal(v)||petal(next[i])))return {path:[...path,move],added,borrow};
   visited.add(code);
   queue.push({pos:next,path:[...path,move]});
  }
 }
 // A flipped edge between aligned neighbours may need a temporary loan.
 if(!borrow)return lift(start,true);
 throw Error('Cannot lift remaining bottom edge');
}
const part=(lab,kind='alg')=>({kind,held:lab.slice(),lab,algName:null,times:1});
const rotation=m=>({kind:'rotate',held:[m],lab:[],algName:null,times:1});
function text(key,p,lang,scheme){
 if(!key?.startsWith('flower.'))return CubeLabLBL.translate(key,p,lang,scheme);
 const zh=lang==='zh',name=c=>M.COLORS[scheme[M.FACES.indexOf(c)]][zh?'name':'en'];
 const bottom=name('D'),side=name(p.side),pair=zh?bottom+side:bottom+'–'+side;
 switch(key){
  case 'flower.lift':return zh?'收花瓣 · '+pair+'棱':'Lift the '+pair+' edge';
  case 'flower.drop':return zh?'送到底 · '+pair+'棱':'Lower the '+pair+' edge';
  case 'flower.liftHint':
   if(p.borrow)return zh?'找'+pair+'棱。这次先借用旁边的位置，把一整组做完，再检查原来的底棱和花瓣都回来了。':'Find the '+pair+' edge. Borrow a neighbouring slot. Finish this set and check the previous bottom edges and petals.';
   return zh?'找只有'+pair+'两色的棱。给它让出空位，把'+bottom+'色送到'+name('U')+'中心旁边。检查原来的花瓣还在。':'Find the '+pair+' edge. Make room beside the '+name('U')+' centre. Lift its '+bottom+' sticker and check the earlier petals.';
  case 'flower.dropHint':return zh?'让花瓣侧面的'+side+'色对准'+side+'中心，再将这一面转半圈。底部的'+bottom+'色和侧面的'+side+'色都要对齐。':'Match the '+side+' side to its centre, then turn that face halfway. Check both the '+bottom+' bottom and the '+side+' side.';
 }
}
function solve(f,scheme){
 let s=[...f];
 const steps=[];
 function append(kind,pos,j,parts,borrow=false){
  const params={side:face(partner[homes[j]]),borrow};
  const lab=parts.flatMap(p=>p.lab);
  const keep=homes.filter((h,k)=>pos[k]===h).map(slot);
  steps.push({stage:'cross',group:'cross',key:'flower.'+kind,params,caseKey:null,caseParams:{},
    hintKey:'flower.'+kind+'Hint',hintParams:params,parts,count:lab.length,mask:{focus:[slot(homes[j])],keep}});
  s=M.applyMoves(s,lab.join(' '));
 }
 let pos=positions(s);
 while(!pos.every(ready)){
  const {path,added,borrow}=lift(pos);
  append('lift',pos,added,[part(path,'setup')],borrow);
  pos=positions(s);
 }
 while(pos.some(petal)){
  let found=false;
  for(const setup of ['', 'U', "U'", 'U2']){
   const aligned=positions(M.applyMoves(s,setup));
   const j=aligned.findIndex((v,i)=>petal(v)&&face(partner[v])===face(partner[homes[i]]));
   if(j<0)continue;
   const side=face(partner[homes[j]]);
   append('drop',pos,j,[...(setup?[part([setup],'setup')]:[]),part([side+'2'])]);
   found=true;break;
  }
  if(!found)throw Error('No aligned petal');
  pos=positions(s);
 }
 if(!pos.every((v,i)=>v===homes[i]))throw Error('Incomplete bottom cross');
 // The pinned beginner solver starts with a top cross and a flip. With the
 // cross complete, those are rotations only. Collapse them to a single yaw.
 if(!M.isSolved(s)){
  const plan=CubeLabLBL.solveLBL(s.join(''));
  let facing=[...M.FACES];
  for(const step of plan.steps){
   const parts=[];
   for(const p of step.parts){
    if(p.kind==='rotate'){
     for(const token of p.held){
      const perm=M.rotationNamed(token).perm;
      facing=M.CENTERS.map(i=>facing[Math.floor(M.invertPerm(perm)[i]/9)]);
     }
    }else{
     if(facing[0]!=='U')throw Error('Unexpected beginner hold');
     const y=['',"y","y2","y'"].find(m=>!m?facing[2]==='F':face(M.invertPerm(M.rotationNamed(m).perm)[22])===facing[2]);
     if(y===undefined)throw Error('Invalid front');
     if(y)parts.push(rotation(y));
     facing=[...M.FACES];
     parts.push(p);
    }
   }
   if(!step.count)continue;
   if(step.group==='cross')throw Error('Unexpected legacy cross move');
   steps.push({...step,parts});
  }
 }
 const moves=steps.flatMap(step=>step.parts.flatMap(p=>p.lab));
 const stages=steps.map(step=>({stage:step.stage,title:text(step.key,step.params,'en',scheme),count:step.count}));
 return {moves,steps,stages};
}
// A colour comparison on the top face alone cannot certify a solved layer.
function progress(actual){
 const rot=M.canonicalFrame([...actual]);
 const s=rot?M.applyFrame([...actual],rot.perm):[...actual];
 const palette=M.CENTERS.map(i=>s[i]);
 const target=i=>palette[Math.floor(i/9)];
 const subset=(y,n)=>pieces.filter(p=>p.length===n&&M.GEOM[p[0]].p[1]===y);
 const aligned=p=>p.every(i=>s[i]===target(i));
 const placed=p=>p.every(i=>p.some(j=>target(j)===s[i]));
 const count=(y,n,fn=aligned)=>subset(y,n).filter(fn).length;
 const bottom=count(-1,2),corners=count(-1,3),middle=count(0,2);
 const flower=[1,3,5,7].filter(i=>s[i]===palette[3]).length;
 const up=[1,3,5,7].filter(i=>s[i]===palette[0]);
 const pattern=up.length===2?(up[0]+up[1]===8?'line':'L'):up.length===4?'cross':'dot';
 return {lift:bottom+flower,flower,drop:bottom,corners,middle,topcross:up.length,pattern,
  topedges:count(1,2),topcorners:count(1,3,placed),
  twist:[0,2,6,8].filter(i=>s[i]===palette[0]).length,auf:count(1,2),
  first:bottom+corners===8,second:bottom+corners+middle===12,solved:M.isSolved(s)};
}
root.CubeYellow={solve,text,progress};
})(typeof self==='undefined'?globalThis:self);
