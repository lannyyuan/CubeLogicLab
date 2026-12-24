// Optional Rust backend. Reuse cube.js table generation and normalization,
// never expose a numeric sentinel as a distance bound outside this adapter.
self.createCube3Wasm = async function (url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('solver wasm HTTP ' + response.status);
  const {instance} = await WebAssembly.instantiate(await response.arrayBuffer(), {clock:{now:Date.now}});
  const w = instance.exports;
  if (w.abi_version() !== 1 || w.warm() !== 0) throw Error('cube3 wasm ABI or solved ball mismatch');
  const names = [...'URFDLB'].flatMap(f=>[f,f+'2',f+"'"]);
  const moves = ['twist','flip','FRtoBR','URFtoDLF','URtoDF','URtoUL','UBtoDF','mergeURtoDF'];
  let prepared = false;
  function prepare() {
    if (prepared) return;
    const tables = moves.map(k=>Cube.moveTables[k]).concat(CJ_PRUNE.map(k=>Cube.pruningTables[k]));
    tables.forEach((rows,i)=>{
      const width = i===7 ? 336 : 18;
      const size = i<8 ? rows.length*width : rows.length;
      const ptr = w.table(i,size);
      if (!ptr) throw Error('unexpected solver table '+i);
      const target = new Uint32Array(w.memory.buffer,ptr,size);
      if (i<8) {
        for(let j=0;j<rows.length;j++) {
          if(rows[j].length!==width)throw Error('bad row '+j);
          target.set(rows[j],j*width);
        }
      } else target.set(rows);
    });
    prepared=true;
  }
  const ptr=w.io();
  const path=n=>Array.from(new Uint8Array(w.memory.buffer,ptr,n),m=>names[m]);
  function exact(f,exportCertificate=false) {
    const cube=Cube.fromString(f);
    const key=cube.cp.map((p,i)=>p+8*cube.co[i]).concat(cube.ep.map((p,i)=>p+12*cube.eo[i]));
    new Uint8Array(w.memory.buffer,ptr,20).set(key);
    const n=w.exact(+exportCertificate);
    if(n!==-2&&(n<0||n>8))throw Error('invalid exact result');
    const result=n===-2 ? {status:'EXHAUSTED',lower:9,moves:null} : {status:'EXACT',lower:n,moves:path(n)};
    if (result.moves && !verified(f,result.moves)) throw Error('incorrect WASM short solution');
    if(exportCertificate){
      const len=w.cert_len(), pos=w.cert_ptr();
      result.certificate=new Uint8Array(w.memory.buffer,pos,len).slice();
    }
    return result;
  }
  function deep(f,cap,deadline) {
    prepare();
    const c=Cube.fromString(f);
    new Uint16Array(w.memory.buffer,ptr,7).set([c.twist(),c.flip(),c.FRtoBR(),c.URFtoDLF(),c.URtoUL(),c.UBtoDF(),c.cornerParity()]);
    const n=w.two_phase(cap,deadline);
    if (n===-3) throw Error('timeout');
    if (n===-4) throw Error('nosolution');
    if(n<0||n>cap)throw Error('invalid two-phase result');
    const answer=path(n);
    if(!verified(f,answer))throw Error('incorrect WASM two-phase solution');
    return answer;
  }
  return {exact,deep,bytes:()=>w.memory.buffer.byteLength,nodes:()=>w.nodes()};
};
