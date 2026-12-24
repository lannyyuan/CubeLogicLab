import {tr,escape} from './lesson-moves.js?v=0.6.12';
const titles={
 lift:['2A · 收黄花瓣','2A · Yellow petals'],drop:['2B · 对齐黄十字','2B · Yellow cross'],
 corners:['3 · 黄角回家','3 · Yellow corners'],middle:['4 · 补齐第二层','4 · Middle edges'],
 topcross:['5 · 白色十字','5 · White cross'],topedges:['6A · 对齐白棱','6A · Place edges'],
 topcorners:['6B · 顶角找位置','6B · Place corners'],twist:['6C · 白角朝上','6C · Orient corners'],
 auf:['6D · 最后对齐','6D · Align the top']
};
export function renderCoach({engine,step,finished,demo,front,format,follow,paused,changed,refresh,needsTurn,held,displayLab}){
 const box=document.getElementById('lblCoach');
 const actual=engine.stateAt().map(i=>engine.colors[i]).join('');
 const p=CubeYellow.progress(actual);
 const key=step?.key.startsWith('flower.')?step.key.slice(7):step?.group;
 const pattern={dot:tr('点','Dot'),L:tr('拐角','L'),line:tr('直线','Line'),cross:tr('十字','Cross')};
 const check={
  lift:tr('顶上 '+p.flower+' 瓣，底下已对齐 '+p.drop+' 条。','Petals on top '+p.flower+' · aligned below '+p.drop+'.'),
  drop:tr('用另一种颜色找中心，再转半圈。','Match the side colour, then turn halfway.'),
  corners:tr('黄面和四条侧边都对齐才算一层。','Check the yellow face and all four bottom rows.'),
  middle:tr('没有白黄的棱才住在第二层。','Middle edges have no white or yellow.'),
  topcross:tr('认图案，只看四条白棱。','Look at the four white edges only.'),
  topedges:tr('看白棱的侧色，分清相邻和相对。','Look for adjacent or opposite matching sides.'),
  topcorners:tr('三色都属于这个角就算对位，先别管白色朝哪。','Match all three colours first. White may face sideways.'),
  twist:tr('整组做完再换角。底层暂时打乱也别停。','Finish the set before changing corners. Keep going if lower layers look mixed.'),
  auf:tr('对齐每个侧面，检查六面。','Align the four sides and check all six faces.')
 };
 const name=c=>CubeModel.COLORS[c]?.[tr('name','en')]||c;
 const target=step?format(step.key,step.params):'';
 const label=paused?tr('等待核对实物','Waiting for verified cube'):p.solved?tr('六面全部归位！','All six faces solved!'):changed?tr('局面有变化','Position changed'):key?tr(...titles[key]):tr('准备下一步','Next step');
 const count=key&&!paused&&!p.solved&&!changed?p[key]:null;
 const focused=step?.mask.focus.length===1?engine.byId.get(step.mask.focus[0]):null;
 const faceNames=tr({U:'上',D:'下',F:'前',B:'后',L:'左',R:'右'},{U:'top',D:'bottom',F:'front',B:'back',L:'left',R:'right'});
 const location=focused?.stickers.map(id=>faceNames[displayLab(CubeModel.FACES[Math.floor(engine.stateAt().indexOf(id)/9)])[0]]).join(tr('',' / '));
 const aim=location&&!needsTurn?tr('★ 在'+location,'★ '+location):'';
 const action=!held||needsTurn?'':faceNames[held[0]]+tr('面',' face')+(held.endsWith('2')?tr('转半圈',' · half turn'):held.endsWith("'")?tr('逆时针',' · counterclockwise'):tr('顺时针',' · clockwise'));
 const tip=paused?tr('保留上次画面，恢复连接后再继续。','Keep this position until the cube is verified.'):
  changed?tr('可以按原提示纠正，也可以从现在的局面继续。','Correct the last turn or continue from here.'):
  p.solved?tr('看看六个面，每一面都和中心一样。','Every face matches its centre.'):
  !step?tr('正在根据当前局面调整。','Updating from this position.'):
  finished?check[key]:
  [key==='topcross'?pattern[p.pattern]:'',target,aim,check[key]].filter(Boolean).join(' · ');
 box.hidden=false;
 box.dataset.stage=p.solved?'solved':key||'pending';
 box.dataset.progress=String(count??'');
 const grip=needsTurn?tr('按提示换握，整转不计步','Regrip as shown · no move counted'):
  tr('白顶 · '+name(front)+'前','White up · '+name(front)+' front');
 box.innerHTML='<div class="lblLine"><strong>'+escape(label)+'</strong>'+
  (count===null?'':'<span class="lblPips" aria-hidden="true">'+[0,1,2,3].map(i=>'<i class="'+(i<count?'done':'')+'"></i>').join('')+'</span><b>'+count+' / 4</b>')+
  '<small>'+escape(demo?tr('标准示例','Example'):follow?tr('GAN 实物','GAN live'):tr('虚拟局面','Virtual cube'))+'</small></div>'+
  '<p>'+escape(tip)+'</p>'+(!paused&&!changed&&!p.solved&&action?'<div class="lblAction">'+escape(held+'  '+action)+'</div>':'')+'<div class="lblLine"><span>'+escape(grip)+'</span>'+
  '<button id="lblUnder" type="button">'+(engine.state.pitch<0?tr('回到正面','Front view'):tr('看看底面','Look underneath'))+'</button>'+
  (demo&&parent!==window?'<button type="button" id="lblMine">'+tr('用我的局面','Use my cube')+'</button>':'')+
  (!demo&&!p.solved?'<button id="lblReplan" type="button" '+(paused?'disabled':'')+'>'+tr('按当前局面重算','Replan from here')+'</button>':'')+'</div>';
 box.querySelector('#lblUnder').onclick=()=>{
  const below=engine.state.pitch<0;
  engine.pause();engine.resetCamera();
  if(!below)engine.state.pitch=-1.02;
  engine.render();
 };
 const mine=box.querySelector('#lblMine');
 if(mine)mine.onclick=()=>document.getElementById('useMyCube')?.click();
 const update=box.querySelector('#lblReplan');
 if(update)update.onclick=refresh;
}
