import {allRuns,clearRuns} from './gan-history.js?v=1';
const $=id=>document.getElementById(id);
const status=$('status'),external=new Map();
let local=[];
const seconds=n=>(n/1000).toFixed(1)+' s';
const env=r=>[r.os,r.browser,r.build,({normal:'正常',quiet:'暂停定时读取',mixed:'混合'})[r.mode]].join(' · ');
function table(id,columns,rows){
 const t=document.createElement('table');
 const h=t.createTHead().insertRow();
 for(const label of columns){const th=document.createElement('th');th.textContent=label;h.append(th)}
 const b=t.createTBody();
 if(!rows.length){const c=b.insertRow().insertCell();c.colSpan=columns.length;c.textContent='还没有记录。请先在实验室配对 GAN，或加入其他设备的测试记录。'}
 for(const values of rows){const tr=b.insertRow();for(const v of values)tr.insertCell().textContent=v}
 $(id).replaceChildren(t)
}
function render(){
 const merged=new Map(external);
 for(const r of local)if(!merged.has(r.id)||merged.get(r.id).updated<=r.updated)merged.set(r.id,r);
 const runs=[...merged.values()].sort((a,b)=>b.start-a.start),groups=new Map();
 for(const r of runs){
   const name=env(r);if(!groups.has(name))groups.set(name,[]);
   groups.get(name).push(r)
 }
 $('save').disabled=$('clear').disabled=!local.length;
 status.textContent='本机 '+local.length+' 场　·　合并去重后 '+runs.length+' 场';
 table('groups',['环境','场次','同步时长','最长连续','掉线','建连失败','自动恢复 / 重试','启蒙转动','画面未确认'],[...groups].map(([name,g])=>{
   const sum=k=>g.reduce((s,r)=>s+r[k],0);
   const attempts=sum('retries'),success=sum('resumed');
   return [name,g.length,seconds(sum('liveMs')),seconds(Math.max(...g.map(r=>r.longestMs))),sum('losses'),sum('failedAttempts'),attempts?success+' / '+attempts+' ('+Math.round(100*success/attempts)+'%)':'—',sum('lessonMoves'),sum('misses')]
 }));
 table('runs',['开始时间（本地）','环境','协议','首次同步','同步时长','掉线','重试','转动包','启蒙转动','画面确认','画面未确认','写入失败','电量','最近中断'],runs.map(r=>[
   new Date(r.start).toLocaleString('zh-CN',{hour12:false}),env(r),r.gen||'—',r.firstSyncMs===null?'—':seconds(r.firstSyncMs),seconds(r.liveMs),r.losses,r.retries,r.moves,r.lessonMoves,r.renders,r.misses,r.writeErrors,r.battery==null?'—':r.battery+'%',r.lastReason||'—']))
}
async function refresh(){try{local=await allRuns();render()}catch{render();status.textContent='无法读取浏览器历史，请检查本站的存储权限。'}}
$('refresh').onclick=refresh;
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 try{
  const pending=[];
  for(const file of e.target.files){
   if(file.size>32000000)throw Error();
   const data=JSON.parse(await file.text());
   if(data.format!=='cube-gan-tests/1'||!Array.isArray(data.runs)||data.runs.length>30)throw Error();
   for(const r of data.runs){
     if(!/^[0-9a-f]{32}$/.test(r.id)||!['normal','quiet','mixed'].includes(r.mode)||
       !['os','browser','build'].every(k=>typeof r[k]==='string'&&r[k].length<=50)||
       !['start','updated','liveMs','longestMs','losses','failedAttempts','retries','resumed','moves','lessonMoves','renders','misses','writeErrors'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0))throw Error();
     const {log,...meta}=r;pending.push(meta)
   }
  }
  for(const r of pending)if(!external.has(r.id)||external.get(r.id).updated<r.updated)external.set(r.id,r);
  render()
 }catch{status.textContent='文件格式不匹配，请使用「导出本机记录」生成的 JSON。'}
 e.target.value=''
};
$('save').onclick=async()=>{
 try{
  local=await allRuns();render();
  if(!local.length)return;
  const blob=new Blob([JSON.stringify({format:'cube-gan-tests/1',runs:local})],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='GAN-'+local.at(-1).os+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
 }catch{status.textContent='导出失败，请重试。'}
};
$('clear').onclick=async()=>{
 if(!confirm('删除本站的所有 GAN 测试历史？当前连接若仍在使用，会继续产生记录。'))return;
 try{await clearRuns();await refresh()}catch{status.textContent='未能删除历史。'}
};
refresh();