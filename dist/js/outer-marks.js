// Lab-only controls. Use the lab's real permutations and camera; no cube state here.
window.createOuterMarks=function({ringHost,p2,ops,rows,sg,ac,camera,project}){
 const surface=p2.closest('.cubeSurface');
 const marks=document.createElement('div');
 marks.id='cubeMarks';marks.dataset.i18nIgnore='';
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 220 210');svg.setAttribute('aria-hidden','true');
 marks.append(svg);surface.append(marks);

 function toggle(host,id,zh,en,apply){
  const title=host.closest('.pan').querySelector('.sub');
  title.classList.add('markHeading');
  const b=document.createElement('button');
  b.type='button';b.id=id;b.className='markSwitch';b.dataset.i18nIgnore='';
  b.setAttribute('role','switch');b.setAttribute('aria-controls',host.id);
  title.append(b);
  const translate=()=>{b.textContent=document.documentElement.lang==='en'?en:zh};
  document.addEventListener('cube-logic-language-change',translate);translate();
  const pref='cubeLogic.'+id;
  let enabled=true;
  try{enabled=localStorage.getItem(pref)!=='off'}catch{}
  function sync(){b.setAttribute('aria-checked',String(enabled));apply(enabled)}
  b.onclick=()=>{
   enabled=!enabled;
   try{localStorage.setItem(pref,enabled?'on':'off')}catch{}
   sync();
  };
  sync();
 }
 toggle(ringHost,'ringMarksToggle','九环标记','Ring labels',on=>ringHost.classList.toggle('noMarks',!on));
 let override=false,enabled=true;
 const restore=document.createElement('button');restore.id='showSmallLabels';restore.type='button';restore.dataset.i18nIgnore='';surface.append(restore);
 function sizing(){
  const tiny=enabled&&surface.clientWidth<=340;
  if(!tiny)override=false;
  surface.classList.toggle('compactMarks',tiny&&!override);
  surface.classList.toggle('forceLabels',tiny&&override);
  restore.hidden=!tiny;
  restore.textContent=document.documentElement.lang==='en'?(override?'Hide labels':'Show labels'):(override?'收起标签':'显示标签');
 }
 restore.onclick=()=>{override=!override;sizing()};
 new ResizeObserver(sizing).observe(surface);document.addEventListener('cube-logic-language-change',sizing);
 toggle(marks,'cubeMarksToggle','传统标记','Move labels',on=>{
  enabled=on;marks.hidden=!on;sizing();surface.classList.toggle('withMarks',on);
 });

 const pairs=Array.from({length:3},(_,a)=>Array.from({length:3},(_,j)=>{
  const box=document.createElement('div');box.className='cubePair';
  box.style.setProperty('--axis',ac[a]);
  for(const key of rows.join('')){
   if(ops[key].a!==a||ops[key].j!==j)continue;
   const b=document.createElement('button');b.type='button';b.dataset.cubeKey=key;
   b.textContent=ops[key].name.replace("'","′");box.append(b);
  }
  const guide=document.createElementNS(ns,'g');
  guide.setAttribute('fill',ac[a]);guide.setAttribute('stroke',ac[a]);
  const line=document.createElementNS(ns,'path'),dot=document.createElementNS(ns,'circle');
  dot.setAttribute('r','1.35');guide.append(line,dot);svg.append(guide);marks.append(box);
  return {box,line,dot,guide};
 }));

 // Three banks of labels, ordered along the upper right, left and lower right edges.
 const banks=[
  [[119,17],[156,32],[198,47]],
  [[20,73],[20,105],[20,137]],
  [[119,195],[156,180],[198,165]]
 ];
 const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
 const axes=[[1,0,0],[0,1,0],[0,0,1]];
 const signs=[-1,1];
 let previous='',lock=0;
 p2.addEventListener('pointerdown',()=>{lock=parseFloat(surface.style.getPropertyValue('--mark-scale'))});
 function release(){if(lock){lock=0;previous='';position()}}
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])p2.addEventListener(ev,release);
 const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 const cross=(p,q,a,b)=>side(p,q,a)*side(p,q,b)<0&&side(a,b,p)*side(a,b,q)<0;

 function position(){
  const view=axes.map(camera),signature=view.flat().join(',');
  if(previous===signature)return;
  previous=signature;
  // A silhouette edge separates a visible face from a hidden one.
  // The camera is 9 units away and the cube half-width is 1.5.
  const alternatives=axes.map((_,a)=>{
   const b=(a+1)%3,c=(a+2)%3,edges=[];
   for(const u of signs)for(const v of signs){
    if((u*view[b][2]>1/6)===(v*view[c][2]>1/6))continue;
    const points=[-1,0,1].map(t=>{
     const p=[0,0,0];p[a]=t;p[b]=1.5*u;p[c]=1.5*v;
     return project(p);
    });
    edges.push({points,dir:1},{points:points.slice().reverse(),dir:-1});
   }
   return edges;
  });
  // Keep enough space around the silhouette even when a corner points left.
  let scale=.805;
  for(const x of signs)for(const y of signs)for(const z of signs){
   const [px]=project([x*1.5,y*1.5,z*1.5]);
   if(px<110)scale=Math.min(scale,69/(110-px));
  }
  if(lock)scale=lock;
  surface.style.setProperty('--mark-scale',String(scale));
  const costs=banks.map((bank,i)=>alternatives.map((edges,a)=>{
   let best={cost:0,points:null};
   for(const edge of edges){
    const points=edge.points.map(([x,y])=>[110+(x-110)*scale,105+(y-105)*scale]);
    const cost=points.reduce((s,[x,y],i)=>s+(x-bank[i][0])**2+(y-bank[i][1])**2,0);
    if(!best.points||cost<best.cost)best={cost,points,dir:edge.dir};
   }
   if(!best.points){
    // Looking down the axis. Use short, parallel leaders in near-to-far order.
    best={cost:2400,dir:view[a][2]>0?-1:1,points:bank.map(([x,y])=>[x+(i===1?22:-6),y+(i===1?0:i===0?14:-14)])};
   }
   return best;
  }));
  function score(p){
   const lines=[];let total=0;
   p.forEach((a,i)=>{
    const {points,dir}=costs[i][a];total+=costs[i][a].cost;
    points.forEach((point,k)=>{
     const start=banks[i][k],pair=pairs[a][1+(k-1)*dir*sg[a]];
     if(pair.bank!==undefined&&pair.bank!==i)total+=160;
     for(const [b,c] of lines)if(cross(start,point,b,c))total+=1e6;
     lines.push([start,point]);
    });
   });
   return total;
  }
  const order=permutations.reduce((p,q)=>score(p)<=score(q)?p:q);
  // A crossed pair is strictly longer than its uncrossed assignment.
  // Swap complete labels, never the two buttons inside a pair.
  const links=order.flatMap((a,i)=>banks[i].map((start,k)=>{
   const {points,dir}=costs[i][a];
   return {start,end:points[k],pair:pairs[a][1+(k-1)*dir*sg[a]]};
  }));
  for(let round=0;round<36;round++){
   let changed=false;
   for(let i=0;i<links.length;i++)for(let j=0;j<i;j++){
    const u=links[i],v=links[j];
    if(cross(u.start,u.end,v.start,v.end)){[u.start,v.start]=[v.start,u.start];changed=true}
   }
   if(!changed)break;
  }
  links.forEach(({start:[x,y],end:[tx,ty],pair})=>{
   const {box,line,dot,guide}=pair,bank=banks.findIndex(b=>b.some(v=>v[0]===x&&v[1]===y));
   if(pair.x!==undefined&&(pair.x!==x||pair.y!==y)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    for(const el of [box,guide])el.animate([{opacity:.35},{opacity:1}],{duration:150});
   }
   pair.x=x;pair.y=y;pair.bank=bank;
   box.style.left=x/2.2+'%';box.style.top=y/2.1+'%';
   line.setAttribute('fill','none');
   line.setAttribute('d','M'+x+' '+y+'L'+tx+' '+ty);
   dot.setAttribute('cx',tx);dot.setAttribute('cy',ty);
  });
 }
 position();
 return position;
};
