// R12.2 · native Gen2 photo calibration. A single connection owns reads and writes.
const {Cube,CubeModel:M}=globalThis;
const SOLVED=M.FACES.split('').map(c=>c.repeat(9)).join('');
const delta=(a,b)=>[...a].filter((x,i)=>x!==b[i]).length;
function check(b,msg){if(!b)throw Error(msg)}
function valid(f){
  return typeof f==='string' && /^[URFDLB]{54}$/.test(f) &&
    M.CENTERS.every((i,k)=>f[i]===M.FACES[k]) && M.validate([...f]).ok;
}
function pack(f){
  check(valid(f),'局面非法，写入已阻止');
  const c=Cube.fromString(f);
  check(c.asString()===f,'角棱转换不一致');
  const bits=[[c.cp,3],[c.co,2],[c.ep,4],[c.eo,1]].map(([a,n])=>
    a.map(x=>x.toString(2).padStart(n,'0')).join('')).join('')+'0000';
  check(bits.length===104,'编码长度异常');
  return Uint8Array.from(bits.match(/.{8}/g),s=>parseInt(s,2));
}
function frame(driver,f){
  check(f===SOLVED,'无效的基准帧');
  const ref=driver.createCommandMessage({type:'REQUEST_RESET'});
  check(ref?.length===20&&ref[0]===10&&pack(SOLVED).every((v,i)=>ref[i+1]===v)
    &&ref.slice(14).every(v=>!v),'设备写入格式不匹配');
  const data=ref.slice();
  data.set(pack(f),1);
  return data;
}
export function eligible(c){
  return /^GANic/i.test(c.deviceName)&&c.driver?.constructor?.name==='GanGen2ProtocolDriver'
   &&c.device?.gatt?.connected===true&&!c.closed;
}
export function agree(a,b,f){
  check(valid(a?.facelets)&&valid(b?.facelets)&&Number.isInteger(a.serial)&&a.serial>=0&&a.serial<256,'设备回读无效');
  check(a.serial===b.serial&&a.facelets===b.facelets,'两次设备回读不同，请保持静止');
  if(f)check(f===a.facelets,'设备与预期相差 '+delta(f,a.facelets)+' 格');
  return b;
}
export const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

// Reads only raw, fresh FACELETS delivered by the subscribed connection.
// Invalidate the whole link on timeout, so a late reply cannot answer a new request.
export class Reader{
  constructor(c,ms=4200){this.c=c;this.ms=ms;this.closed=false}
  feed(e){
    if(e.type==='FACELETS'&&this.waiter)this.waiter.ok({serial:e.serial,facelets:e.facelets});
  }
  cancel(reason){
    this.closed=true;
    this.waiter?.bad(Error(reason||'连接已断开'));
  }
  async one(){
    check(!this.closed&&!this.waiter,'读取通道已关闭或忙碌');
    let t;
    const response=new Promise((ok,bad)=>{this.waiter={ok,bad}});
    try{
      const [a]=await Promise.race([
        Promise.all([response,this.c.sendCubeCommand({type:'REQUEST_FACELETS'})]),
        new Promise((_,bad)=>{t=setTimeout(()=>bad(Error('未收到有效快照，请检查 MAC 地址与连接')),this.ms)})
      ]);
      check(!this.closed,'连接失效');return a;
    }catch(e){this.closed=true;throw e}
    finally{clearTimeout(t);this.waiter=null}
  }
  async twice(record,gap=380){
    const a=await this.one();record(a,1);
    await delay(gap);
    const b=await this.one();record(b,2);
    return [a,b];
  }
}

const colors=[...M.FACES].map(f=>M.DEFAULT_SCHEME[f]).join('');
export function fromPhoto(state){
  check(typeof state==='string'&&/^[WRGYOB]{54}$/.test(state),'照片颜色不完整');
  check(M.CENTERS.every((pos,i)=>state[pos]===colors[i]),'中心布局不符合白顶、绿前、红右');
  const f=[...state].map(x=>M.FACES[colors.indexOf(x)]).join('');
  check(valid(f),'照片未通过角块、棱块及奇偶校验');
  pack(f);
  return f;
}
export function photoFrame(driver,f){
  // Build on the exact R12.1 reset layout. Verify sticker order after encoding.
  const data=frame(driver,SOLVED);
  data.set(pack(f),1);
  const bits=[...data.slice(1,14)].map(x=>x.toString(2).padStart(8,'0')).join('');
  let at=0;
  const take=(n,w)=>Array.from({length:n},()=>parseInt(bits.slice(at,at+=w),2));
  const c=new globalThis.Cube();
  c.cp=take(8,3);c.co=take(8,2);c.ep=take(12,4);c.eo=take(12,1);
  check(c.asString()===f&&bits.slice(at)==='0000','写入编码未通过反向校验');
  return data;
}
export const same=(a,b)=>!!a&&!!b&&a.serial===b.serial&&a.facelets===b.facelets;
export async function commit(io,prior,target){
  check(valid(target),'局面无效');
  const pre=await io.read('写前核验');
  io.guard();
  check(same(prior,pre),'设备发生变化，请重新拍照核对');
  if(pre.facelets===target)return pre;
  const message=photoFrame(io.driver,target);
  io.prepare({prior:pre,target});
  io.guard();
  await io.send(message);
  io.guard();
  const result=await io.read('写后核验');
  io.guard();
  check(result.facelets===target,'写后回读与目标不一致，已停止写入');
  return result;
}
const paint={U:'#f6f8ff',F:'#23c68b',R:'#fc5058',L:'#ff9841',B:'#438bff',D:'#ffdb52'};
function face(f,k,t,other){
  let s='<g transform="'+t+'">';
  for(let j=0;j<9;j++){
    const i=k*9+j,changed=other&&other[i]!==f[i];
    s+='<rect x="'+(j%3*30+1.1)+'" y="'+(Math.floor(j/3)*30+1.1)+'" width="27.8" height="27.8" rx="3.8" fill="'+(paint[f?.[i]]||'#33485c')+'"/>';
    if(changed)s+='<circle cx="'+(j%3*30+15)+'" cy="'+(Math.floor(j/3)*30+15)+'" r="4.5" fill="#091828" stroke="white" stroke-width="1.6"/>';
  }
  return s+'</g>';
}
export function cube(f,net,other){
  if(net){
    const grid=[[1,0],[2,1],[1,1],[1,2],[0,1],[3,1]];
    return '<svg viewBox="-3 -4 380 280">'+grid.map(([x,y],k)=>face(f,k,'translate('+x*94+' '+y*94+')',other)).join('')+'</svg>';
  }
  return '<svg viewBox="0 0 208 204"><path fill="#0b1320" stroke="#0b1320" stroke-width="5" stroke-linejoin="round" d="M104 12 194 55 194 147 104 192 14 147 14 55Z"/>'+
    face(f,0,'matrix(1 .48 -1 .48 104 11)')+
    face(f,2,'matrix(1 .48 0 1.03 13 56)')+
    face(f,1,'matrix(1 -.48 0 1.03 105 99)')+'</svg>';
}
// Store only the verified target and the previous cube snapshot, never image data.
// An uncertain write can be re-read but must never be replayed on reconnect.
const key=c=>'cubeLogic.gan.photo.v1.'+c.device.id;
export function pendingPhoto(c){
  try{
    const raw=localStorage.getItem(key(c));
    if(!raw)return null;
    const p=JSON.parse(raw);
    return valid(p?.target)&&valid(p.prior?.facelets)?p:null;
  }catch{return null}
}
export function forgetPhoto(c){try{localStorage.removeItem(key(c))}catch{}}
export function beginPhoto(link,target,guard,notify){
  check(eligible(link)&&valid(target),'需要初代 GAN 356 i Carry · Gen2 和完整合法局面');
  const reader=new Reader(link);
  let active=true,timer,preview,used=false;
  const ensure=()=>{
    guard();
    check(active&&eligible(link)&&!reader.closed,'设备已断开');
  };
  async function read(tag){
    ensure();notify(tag);
    const snaps=await reader.twice(ensure);
    ensure();return agree(...snaps);
  }
  return {
    feed:e=>reader.feed(e),
    abort(){active=false;reader.cancel('校对已中止')},
    async compare(){preview=await read('compare');return preview},
    async apply(){
      check(preview&&!used,'请先核对状态');used=true;
      return commit({
        driver:link.driver,guard:ensure,read,
        prepare(record){
          ensure();
          check(!document.hidden,'页面已进入后台，请重新校对');
          const raw=JSON.stringify(record);
          localStorage.setItem(key(link),raw);
          check(localStorage.getItem(key(link))===raw,'无法保存写前记录，已停止');
        },
        async send(data){
          ensure();notify('writing');
          try{
            await Promise.race([link.sendCommandMessage(data,target===SOLVED?'REQUEST_RESET':'PHOTO_STATE'),
              new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('写入超时，需重连核验')),4800)})]);
          }finally{clearTimeout(timer)}
          ensure();await delay(600);ensure();
        }
      },preview,target);
    }
  }
}
