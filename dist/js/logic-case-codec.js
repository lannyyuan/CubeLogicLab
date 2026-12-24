/* Portable case codec v1. No IO, DOM or external dependencies. */
(function(root){
'use strict';
const MAX_BYTES=2*1024*1024,MAX_NODES=5000,MAX_CASES=12,PREFIX='CLL1:',FMT='cube-logic-lab/case';
const fail=(msg)=>{throw new Error(msg)};
const need=(v,msg)=>{if(!v)fail(msg)};
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const str=(x,max)=>typeof x==='string'&&x.length<=max;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
function stringify(data){const s=JSON.stringify(data);need(enc.encode(s).length<=MAX_BYTES,'案例超过 2 MiB 限制');return s}
function encode(data){const bytes=enc.encode(stringify(data));let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return PREFIX+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function parse(text){
 need(typeof text==='string'&&text.length<=Math.ceil(MAX_BYTES*4/3)+64,'案例超过 2 MiB 限制');
 let s=text.trim();if(s.startsWith(PREFIX)){let b=s.slice(PREFIX.length);need(/^[A-Za-z0-9_-]+$/.test(b)&&b.length%4!==1,'无效案例码');try{s=dec.decode(Uint8Array.from(atob(b.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))}catch{fail('无效案例码')}}
 need(enc.encode(s).length<=MAX_BYTES,'案例超过 2 MiB 限制');try{return JSON.parse(s)}catch{fail('无法解析案例 JSON')}
}
function marks(x,count,values){need(obj(x),'无效章节标记');const out={};for(const [k,v] of Object.entries(x)){need(/^(0|[1-9]\d*)$/.test(k)&&int(+k,0,count-1)&&values.includes(v),'无效章节标记');out[k]=v}return out}
function validate(packet,api,trusted=false){
 need(obj(packet)&&packet.format===FMT&&packet.version===1,'不支持的案例格式或版本');
 need(str(packet.name,200)&&packet.name.trim().length>0,'无效案例名称');
 need(str(packet.root,54)&&/^[WYROGB]{54}$/.test(packet.root)&&api.validate(packet.root).ok,'无效根状态');
 need(Array.isArray(packet.nodes)&&packet.nodes.length>=1&&packet.nodes.length<=MAX_NODES,'案例节点数超限或无效');
 const n=[],sel={},seenRoute=new Set(),routeMap={},solves=[],laneNames=new Set();
 for(let i=0;i<packet.nodes.length;i++){
  const z=packet.nodes[i];need(obj(z)&&typeof z.pin==='boolean'&&str(z.pinName,512),'无效历史节点');
  const p=z.parent,k=z.move;
  need(i===0?p===null&&k==='':int(p,0,i-1)&&typeof k==='string'&&Object.hasOwn(api.ops,k),'无效父节点或转面');
  const laneName=z.laneName??'';need(typeof laneName==='string'&&(laneName===''||/^探索 [1-9][0-9]{0,6}$/.test(laneName)&&!laneNames.has(laneName)),'无效分支名称');if(laneName)laneNames.add(laneName);
  const state=i===0?api.fromActual(packet.root):api.replay(n[p].s,k);
  n.push({s:state,p,k,d:i===0?0:n[p].d+1,ch:[],pin:z.pin,auto:false,pinName:z.pinName,laneName});
  if(i>0)n[p].ch.push(i);
 }
 for(let i=0;i<n.length;i++){const chosen=packet.nodes[i].selected;need(chosen===null?n[i].ch.length===0:int(chosen,1,n.length-1)&&n[chosen].p===i,'无效分支选择');if(chosen!==null)sel[i]=chosen}
 need(int(packet.current,0,n.length-1)&&packet.currentState===api.toActual(n[packet.current].s),'当前状态与回放不一致');
 need(Array.isArray(packet.solves)&&packet.solves.length<=MAX_NODES,'无效求解记录');
 let totalRouteNodes=0;
 packet.solves.forEach((z,j)=>{
  const no=j+1;need(obj(z)&&int(z.origin,0,n.length-1)&&Array.isArray(z.routes)&&z.routes.length<=3&&Array.isArray(z.errors)&&z.errors.length<=3&&z.errors.every(e=>str(e,1024)),'无效求解记录');
  const solve={no,origin:z.origin,routes:[],errors:z.errors.slice()},kinds=new Set();
  for(const v of z.routes){
   need(obj(v)&&['short','lbl','cfop'].includes(v.id)&&!kinds.has(v.id)&&Array.isArray(v.ids)&&v.ids.length>=1&&v.ids.length<=MAX_NODES&&v.ids[0]===z.origin&&typeof v.optimal==='boolean','无效求解路径');
   kinds.add(v.id);totalRouteNodes+=v.ids.length;need(totalRouteNodes<=MAX_NODES*3,'求解路径数超限');
   const key=({short:'A',lbl:'B',cfop:'C'})[v.id]+(no>1?no:''),title=v.id==='short'?'最少步数':v.id==='cfop'?'CFOP':'逐层复原',ids=v.ids.slice(),moves=[];
   for(let j=1;j<ids.length;j++){const i=ids[j];need(int(i,1,n.length-1)&&n[i].p===ids[j-1]&&n[i].k.startsWith('@')&&Object.hasOwn(api.traditional,n[i].k.slice(1))&&!seenRoute.has(i),'求解路径与历史不一致');seenRoute.add(i);n[i].rt=key;moves.push(n[i].k.slice(1))}
   need(api.solved(n[ids.at(-1)].s),'求解路径未到达复原状态');
   if(ids.length>1)n[ids[1]].route=v.id;
   const checkpoints=[0];for(let i=6;i<moves.length;i+=6)checkpoints.push(i);if(moves.length)checkpoints.push(moves.length);checkpoints.forEach(i=>n[ids[i]].auto=true);
   need(Array.isArray(v.stages)&&v.stages.length<=MAX_NODES,'无效教学阶段');
   const stages=v.stages.map(s=>{need(obj(s)&&str(s.title,256)&&str(s.stage,64)&&int(s.count,0,moves.length),'无效教学阶段');return {title:s.title,stage:s.stage,count:s.count}});
   need(!stages.length||stages.reduce((a,s)=>a+s.count,0)===moves.length,'教学阶段步数不一致');
   const count=Math.ceil(moves.length/6),checks=marks(v.checks,count,['ok','mismatch']),revealed=marks(v.revealed,count,[true,false]);
   // Imported paths are independently replayed, but their nontrivial optimality claims are not certificates.
   const optimal=v.id==='short'&&(moves.length===0||(moves.length===1&&!api.solved(n[z.origin].s))||(trusted&&v.optimal));
   const route={id:v.id,...(v.id==='lbl'&&v.lblRevision===5?{lblRevision:5}:{}),key,title,label:key+' · '+title+(no>1?'（自 S'+z.origin+'）':''),solve:no,origin:z.origin,moves,ids,checkpoints,stages,optimal,importedProof:!optimal&&(v.optimal||v.importedProof===true),checks,revealed};
   routeMap[key]=route;solve.routes.push(route);
  }
  solve.routes.sort((a,b)=>({lbl:0,cfop:1,short:2})[a.id]-({lbl:0,cfop:1,short:2})[b.id]);solves.push(solve);
 });
 const focus=packet.focus;need(obj(focus)&& (focus.route===null||typeof focus.route==='string'&&Object.hasOwn(routeMap,focus.route)),'无效路线焦点');
 let focusChapter=null;if(focus.chapter!==null){need(focus.route!==null&&int(focus.chapter,0,Math.ceil(routeMap[focus.route].moves.length/6)-1),'无效章节焦点');focusChapter={key:focus.route,index:focus.chapter}}
 need(packet.layout==='a'||packet.layout==='b','无效布局');
 need(Array.isArray(packet.camera)&&packet.camera.length===2&&packet.camera.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<1e6),'无效视角');
 const cameraNode=packet.cameraNode===undefined?0:packet.cameraNode;
 need(int(cameraNode,0,n.length-1),'无效视角');
 let scramble=null;if(packet.scramble!==null){const z=packet.scramble;need(obj(z)&&int(z.length,15,50)&&str(z.formula,512)&&api.scrambleValid(z,packet.root),'无效打乱记录');scramble={length:z.length,formula:z.formula}}
 return {name:packet.name.trim(),n,sel,cur:packet.current,solves,routeMap,focusRoute:focus.route===null?null:routeMap[focus.route],focusChapter,layout:packet.layout,camera:packet.camera.slice(),cameraNode,scramble};
}
root.CubeCaseCodec={FMT,MAX_BYTES,MAX_NODES,MAX_CASES,encode,parse,stringify,validate};
})(window);
