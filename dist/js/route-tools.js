// Lab-only HTM reductions. Lesson algorithms and their original checkpoints remain intact.
(function(root){
 function compact(result){
  const stack=[],stages=result.stages||[],spans=stages.flatMap((s,j)=>Array(s.count).fill(j));
  if(stages.length&&spans.length!==result.moves.length)throw Error('Stage length mismatch');
  result.moves.forEach((m,i)=>{
   const f=m[0],q=m.endsWith("'")?3:m.endsWith('2')?2:1;
   const old=stack.at(-1)?.f===f?stack.pop():null;
   const turns=((old?.q||0)+q)%4;
   if(turns)stack.push({f,q:turns,stage:spans[i],first:old?.first??i,end:i+1});
  });
  if(stack.length===result.moves.length)return result;
  const counts=stages.map(()=>0);
  if(stages.length)for(const t of stack)counts[t.stage]++;
  // A reduction across a stage boundary belongs to the stage that completes it.
  // Keep the original descriptions, including stages absorbed by the reduction.
  return {...result,moves:stack.map(t=>t.f+['','','2',"'"][t.q]),
   stages:stages.map((s,i)=>({...s,count:counts[i]})),
   offsets:[0,...stack.map(t=>t.end)]};
 }
 const cache=new Map();
 function best(key,result){
  const prev=cache.get(key);
  if(prev&&(prev.moves.length<result.moves.length||prev.moves.length===result.moves.length&&!result.optimal))return prev;
  cache.delete(key);cache.set(key,result);
  if(cache.size>80)cache.delete(cache.keys().next().value);
  return result;
 }
 root.RouteTools={compact,best,peek:key=>cache.get(key)};
})(globalThis);
