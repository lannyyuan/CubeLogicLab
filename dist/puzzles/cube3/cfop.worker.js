importScripts(...['model.js','cfop.bundle.js'].map(p=>p+(self.location?.search||'')));
self.onmessage=({data})=>{
 const started=Date.now(),M=self.CubeModel;
 try{
  if(data.cmd==='init')return postMessage({id:data.id,ok:true,ms:0});
  const {facelets,scheme}=data.payload;
  if(!/^[URFDLB]{54}$/.test(facelets)||!M.validate([...facelets]).ok)throw Error('invalid state');
  const r=CubeLabCFOP.solveCFOP(facelets,scheme);
  if(!r.moves.every(m=>/^[URFDLB](2|')?$/.test(m))||r.stages.reduce((a,s)=>a+s.count,0)!==r.moves.length||!M.isSolved(M.applyMoves([...facelets],r.moves.join(' '))))throw Error('Independent CFOP replay failed');
  postMessage({id:data.id,ok:true,optimal:false,ms:Date.now()-started,...r});
 }catch(e){postMessage({id:data.id,ok:false,error:String(e.message||e)})}
};
