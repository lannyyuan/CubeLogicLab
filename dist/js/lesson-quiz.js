import {moves, inverse, same, tr} from './lesson-moves.js?v=0.6.10';

export function random(seed) {
  let n=seed>>>0;
  return ()=>{
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    return n/4294967296;
  };
}
export const choose=(values,rng)=>values[Math.floor(rng()*values.length)];
export const newSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
export function shuffle(values,rng) {
  const copy=values.slice();
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

export function runToOrder(start, sequence, turn) {
  let state=start, count=0;
  do {
    state=turn(state,sequence.join(' '));
    count++;
  } while(!same(start,state));
  return count;
}

export function buildQuiz(seed, size, engine, config) {
  const rng=random(seed), notation=moves.map(([move])=>move);
  const {ids,pieces,turn,changed,metrics,frames}=engine;
  const numberOptions=answer=>shuffle([answer,...shuffle([answer+1,Math.max(0,answer-1),answer+2].filter(n=>n!==answer),rng).slice(0,2)],rng);
  const types=['structure','basic','notation','inverse','exchange','borrow','order','centers'];
  const balanced=[choose(['structure','centers'],rng),'basic','notation',choose(['inverse','order'],rng),choose(['exchange','borrow'],rng)];
  const extra=Array.from({length:Math.max(0,size-balanced.length)},()=>choose(types,rng));
  return shuffle([...balanced,...extra],rng).slice(0,size).map(type=>{
    if(type==='structure'){
      const piece=choose(pieces,rng);
      const choices=shuffle(['center','edge','corner'],rng);
      return {section:'1.1',type,piece:piece.id,stickers:piece.stickers.length,choices,answer:piece.type,demo:[]};
    }
    if(type==='basic'){
      const move=choose(config.basic,rng),after=turn(ids,move);
      const answer=changed(ids,after).length;
      return {section:'1.2',type,move,choices:numberOptions(answer),answer,demo:[move]};
    }
    if(type==='notation'){
      const move=choose(notation,rng),after=turn(ids,move);
      const choices=shuffle([move,...shuffle(notation.filter(m=>m!==move),rng).slice(0,3)],rng);
      const answer=choices.find(token=>same(turn(ids,token),after));
      return {section:'1.3',type,move,choices,answer,demo:[move],after};
    }
    if(type==='inverse'){
      const sequence=choose(config.compare,rng);
      const scrambled=turn(ids,sequence.join(' '));
      const undo=sequence.toReversed().map(inverse);
      const candidates=[undo,sequence,sequence.map(inverse),sequence.toReversed()];
      const wrong=shuffle(candidates.filter(s=>!same(turn(scrambled,s.join(' ')),ids)),rng);
      const choices=shuffle([undo,...wrong].map(s=>s.join(' ')).filter((s,i,a)=>a.indexOf(s)===i),rng);
      const answer=choices.find(s=>same(turn(scrambled,s),ids));
      return {section:'1.4',type,sequence,choices,answer,start:scrambled,demo:undo};
    }
    if(type==='order'){
      const sequence=choose(config.order,rng);
      const answer=runToOrder(ids,sequence,turn);
      return {section:'1.4',type,sequence,choices:numberOptions(answer),answer,demo:Array.from({length:answer},()=>sequence).flat()};
    }
    if(type==='centers'){
      const sequence=shuffle(notation,rng).slice(0,4), state=turn(ids,sequence.join(' '));
      const answer=pieces.filter(p=>p.type==='center'&&p.stickers.some(i=>state[i]!==i)).length;
      return {section:'1.1',type,sequence,choices:numberOptions(answer),answer,demo:sequence};
    }
    const pair=choose(config.compare,rng);
    if(type==='exchange'){
      const answer=changed(turn(ids,pair.join(' ')),turn(ids,pair.toReversed().join(' '))).length;
      return {section:'1.5',type,pair,choices:numberOptions(answer),answer,demo:pair};
    }
    const sequence=[...pair,...pair.map(inverse)];
    const answer=metrics(frames(ids,sequence)).borrow.length;
    return {section:'1.5',type,sequence,choices:numberOptions(answer),answer,demo:sequence};
  });
}

export const typeText = type => ({
  center:tr('中心','Center'),edge:tr('棱块','Edge'),corner:tr('角块','Corner'),
})[type];

export function quizPrompt(question){
  const seq=question.sequence?.join(' '), pair=question.pair?.join(' ');
  switch(question.type){
    case 'structure': return tr('这一块有 '+question.stickers+' 张贴纸。它是哪一类？','This piece has '+question.stickers+' stickers. What kind is it?');
    case 'basic': return tr(question.move+' 改变了多少个块？','How many pieces does '+question.move+' change?');
    case 'notation': return tr('哪个记号会得到这个状态？','Which move produces this state?');
    case 'inverse': return tr('怎样撤销 '+seq+'？','How do you undo '+seq+'?');
    case 'order': return tr(seq+' 重复几次回到起点？','How many repetitions of '+seq+' return to the start?');
    case 'centers': return tr(seq+' 移动了多少个中心？','How many centers move during '+seq+'?');
    case 'exchange': return tr(pair+' 与 '+question.pair.toReversed().join(' ')+' 的结果相差多少块？','How many pieces differ between '+pair+' and '+question.pair.toReversed().join(' ')+'?');
    default: return tr(seq+' 借出后归还了多少块？','How many pieces does '+seq+' borrow and return?');
  }
}
