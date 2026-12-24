(function(){
'use strict';
const lab=document.getElementById('lab'),source=document.getElementById('c');
if(!lab||!source)return;
const tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
const views=lab.querySelector('.views');
const grouped=document.createElement('section');grouped.className='views-fold';views.before(grouped);
const tabs=lab.querySelector('.viewtabs');if(tabs)grouped.append(tabs);grouped.append(document.getElementById('turnBar'),views);
const items=[
 ['p0',lab.querySelector('.experiment'),null,'实验操作','Experiment'],
 ['p1p2',grouped,null,'P1 / P2 · 九环拓扑与 3D 魔方','P1 / P2 · Ring topology and 3D cube'],
 ['p3',lab.querySelector('#keys')?.closest('.pan'),'.sub','键盘映射','Keyboard map'],
 ['p4',lab.querySelector('#p4'),'.header','时间线 / 分支','Timeline / branches'],
 ['p5',lab.querySelector('#solverPanel'),'.header','求解 / 校验点','Solution / checkpoints']
];
const panels=[];
function button(){
 const b=document.createElement('button');b.type='button';b.className='panel-toggle';b.dataset.i18nIgnore='';return b;
}
function update(p){
 const expanded=!p.el.classList.contains('panel-collapsed');
 p.b.setAttribute('aria-expanded',String(expanded));
 p.b.setAttribute('aria-label',tr(expanded?'折叠 ':'展开 ',expanded?'Collapse ':'Expand ')+tr(p.zh,p.en));
 p.b.title=p.b.getAttribute('aria-label');p.b.textContent=expanded?'▾':'▸';
 if(p.label)p.label.textContent=tr(p.zh,p.en);
}
for(const [id,el,selector,zh,en] of items){
 if(!el)continue;
 el.dataset.layoutPanel=id;
 const head=document.createElement('div');head.className='panel-fold-head';let label=null;
 if(selector){const title=el.querySelector(selector);if(!title)continue;head.append(title)}
 else{label=document.createElement('span');label.className='sub';label.dataset.i18nIgnore='';head.append(label)}
 const b=button();b.dataset.foldPanel=id;head.append(b);el.prepend(head);
 const p={el,b,zh,en,label};panels.push(p);
 b.addEventListener('click',()=>{el.classList.toggle('panel-collapsed');update(p)});update(p);
}
// Follow Cube: keep one live surface. Its inline slot stays in the flow while
// floating, so moving the canvas cannot change the visibility threshold.
const $=id=>document.getElementById(id);
const surface=source.closest('.cubeSurface'),slot=document.createElement('div');
slot.className='cubeSlot';surface.before(slot);slot.append(surface);
surface.id='labLiveCube';
const ringHost=$('ringHost'),ringSlot=document.createElement('div');
ringSlot.className='ringSlot';ringHost.before(ringSlot);ringSlot.append(ringHost);
const chapterViews=$('chapterViews');
$('chapterReset').onclick=()=>$('resetView').click();
const follow=button(),panel=panels.find(p=>p.el===grouped);
follow.id='followCube';panel.b.before(follow);
function entry(){
 const chooser=$('entryChoice');chooser.replaceChildren();
 $('helpToggle').textContent=tr('? 帮助','? Help');
 $('feedbackText').textContent=tr('错步提示音或震动','Sound or vibration for mistakes');
 $('choiceShow').textContent=tr('选择入口','Choose a starting point');
 document.querySelectorAll('.skip10').forEach((a,i)=>a.textContent=i?tr('跳到步骤','Skip to steps'):tr('跳到路线','Skip to routes'));
 for(const [id,title] of [['littleStart',tr('启蒙','Explore')],['learn',tr('学逐层法','Learn LBL')],['keys',tr('做实验','Experiment')],['skip',tr('跳过','Skip')]]){
  const b=document.createElement('button');b.type='button';b.className='ctl';b.textContent=title;
  b.onclick=()=>{chooser.hidden=true;try{localStorage.setItem('cubeLogic.entry',id)}catch{}
   if(id==='keys'){grouped.scrollIntoView();lab.focus({preventScroll:true})}else if(id!=='skip')$(id)?.click()
  };chooser.append(b)
 }
}
$('choiceShow').onclick=()=>{$('entryChoice').hidden=false;$('entryChoice').firstChild.focus()};
$('turnAlert').onclick=()=>document.querySelector('.follow-slip')?.scrollIntoView({block:'center'});
document.addEventListener('cube-logic-language-change',entry);
document.addEventListener('DOMContentLoaded',()=>{entry();try{$('entryChoice').hidden=!!localStorage.getItem('cubeLogic.entry')||!!location.hash||location.search.includes('case=')}catch{}});

const dock=document.createElement('aside');
dock.id='labLiveDock';dock.dataset.i18nIgnore='';dock.hidden=true;
dock.innerHTML=`<div class="followTools">
 <button id="followReset" type="button">↺</button>
 <button id="labLiveGo" type="button"></button>
 <button id="followClose" type="button">×</button>
</div><button id="labLiveDetail" type="button"></button>`;
lab.append(dock);
const detail=$('labLiveDetail'),phone=matchMedia('(max-width:640px)');
const pref='cubeLogic.followCube';
let enabled=true,floating=false,expanded=false,small=false,frame=0,inlineWidth=0;
try{enabled=localStorage.getItem(pref)!=='off'}catch{}
function translate(){
 panels.forEach(update);
 chapterViews.setAttribute('aria-label',tr('跟练视图','Follow along'));
 $('chapterRingTitle').textContent=tr('九环拓扑','Rings');
 $('chapterCubeTitle').textContent=tr('3D 魔方','3D cube');
 $('chapterReset').title=tr('复位视角','Reset view');
 $('chapterReset').setAttribute('aria-label',$('chapterReset').title);
 follow.textContent=tr('随行','Follow');
 follow.setAttribute('aria-pressed',String(enabled));
 follow.title=tr('大魔方离开视野时自动寻找空位显示','Float the cube when out of view');
 dock.setAttribute('aria-label',tr('随行魔方','Follow cube'));
 $('labLiveGo').textContent=tr('返回 P2 ↑','Back to P2 ↑');
 for(const [el,label] of [[follow,tr('魔方随行','Follow cube')],[$('followReset'),tr('复位视角','Reset view')],[$('followClose'),tr('关闭随行','Turn off follow')]]){
  el.setAttribute('aria-label',label);if(el!==follow)el.title=label;
 }
 detail.title=tr('切换大小','Toggle size');
}
function enable(value){
 enabled=value;
 try{localStorage.setItem(pref,value?'on':'off')}catch{}
 translate();layout();
 // Explicitly turning follow on should reveal the cube even in a crowded view.
 if(value&&floating&&small){expanded=true;layout()}
}
follow.onclick=()=>enable(!enabled);
$('followClose').onclick=()=>{enable(false);lab.focus({preventScroll:true})};
$('followReset').onclick=()=>$('resetView').click();
$('labLiveGo').onclick=()=>{
 grouped.classList.remove('panel-collapsed');update(panel);
 if(phone.matches&&!lab.classList.contains('show-p2'))lab.querySelector('[data-show="p2"]').click();
 place(false);slot.scrollIntoView({block:'center'});follow.focus({preventScroll:true});
 schedule();
};
detail.onclick=()=>{if(small){expanded=!expanded;layout()}};
// Chapter and floating dock are mutually exclusive. Keep the same camera,
// event handlers, turn clock and GAN state across all three destinations.
let inChapter=false;
function place(out,chapter=false){
 if(out===floating&&chapter===inChapter)return;
 if(chapter!==inChapter){
  inChapter=chapter;
  (chapter?$('chapterRing'):ringSlot).append(ringHost);
 }
 floating=out;expanded=false;dock.hidden=!out;
 if(out)dock.insertBefore(surface,detail);
 else (chapter?$('chapterCube'):slot).append(surface);
}
function schedule(){
 if(!frame)frame=requestAnimationFrame(()=>{frame=0;layout()});
}
// Fit the whole dock (tools + 220:210 surface + status) into visible whitespace.
let lastSize=0;
function fit(w,h,top){
 const nav=$('navbar'),gap=12;
 const bottom=(nav.offsetHeight&&getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:h)-gap;
 const right=w-gap,upper=top+gap,chrome=74;
 const max=Math.floor(Math.min(inlineWidth||views.clientWidth||470,right-gap,(bottom-upper-chrome)*22/21));
 const labBox=lab.getBoundingClientRect();
 // Stable gutter sizes, with a dead band while a window is resizing.
 const room=Math.floor(right-labBox.right-6);
 if(!expanded&&w>=1040&&max>=160){
  const medium=Math.min(max,Math.floor(inlineWidth||max));
  if(room>=medium+(lastSize===medium?0:6))return {size:lastSize=medium,right:gap,offset:gap};
  if(room>=160+(lastSize===160?0:8))return {size:lastSize=160,right:gap,offset:gap};
  if(room>=96)return {size:room,right:gap,offset:gap,small:true};
 }
 const chapter=$('chapterDetail').getBoundingClientRect();
 const paths=$('solutionPaths').getBoundingClientRect();
 const comparison=$('pathComparison').getBoundingClientRect();
 const blocked=[];
 // Use panel bounds so blank parts of diagrams and explanatory text stay clear.
 const avoid='.experiment,.views-fold,[data-layout-panel=p3],#p4,#solverPanel>:not(.p5),#solutionPaths,#chapterDetail';
 for(const el of lab.querySelectorAll(avoid)){
  const r=el.getBoundingClientRect();
  if(r.width&&r.height&&r.top<bottom&&r.bottom>upper)blocked.push(r);
 }
 let best=null;
 function consider(left,y,end,edge,priority,center){
  const size=Math.floor(Math.min(max,end-left,(edge-y-chrome)*22/21));
  if(size<150)return;
  const height=size*21/22+chrome;
  const x=center?(left+end-size)/2:end-size;
  const base=center?(y+edge+height)/2:edge;
  if(blocked.some(r=>r.left<x+size&&r.right>x&&r.top<base&&r.bottom>base-height))return;
  const score=size+priority;
  if(!best||score>best.score)best={score,size,offset:Math.ceil(h-base),right:Math.ceil(w-x-size)};
 }
 // In detail view, use the free rectangle directly below the chapter.
 if(chapter.width&&paths.right<=chapter.left&&chapter.top<bottom&&paths.bottom>upper){
  consider(Math.max(gap,chapter.left),Math.max(upper,chapter.bottom+gap),
   Math.min(right,chapter.right),Math.min(bottom,comparison.height?comparison.top-gap:paths.bottom),80,true);
 }
 // Wide gutters keep a stable, full-size view while scrolling.
 consider(labBox.right+6,upper,right,bottom,10,false);
 consider(gap,upper,labBox.left-6,bottom,0,false);
 // Search both sides of visible panels, merging overlapping vertical intervals.
 blocked.sort((a,b)=>a.top-b.top);
 const ends=new Set([right,...blocked.map(r=>r.left-gap)]);
 for(const end of ends){
  for(const size of [max,380,320,260,210,170,150]){
   if(size>max||size<150||end-size<gap)continue;
   let y=upper;
   for(const r of blocked){
    if(r.left>=end||r.right<=end-size)continue;
    consider(end-size,y,end,r.top-gap,0,false);
    y=Math.max(y,r.bottom+gap);
   }
   consider(end-size,y,end,bottom,0,false);
  }
 }
 if(best)return best;
 // Keep the collapsed status clear of the mobile comparison and playback controls.
 if(!expanded){
  const title=lab.querySelector('#labTop .lab-header>div:first-child');
  const actions=lab.querySelector('.lab-header-actions');
  if(title&&actions){
   const label=title.getBoundingClientRect(),buttons=actions.getBoundingClientRect();
   const end=buttons.top>=label.bottom?Math.min(right,labBox.right-gap):buttons.left-8;
   const room=Math.floor(end-label.right-8);
   if(label.top>=0&&label.height>=30){
    const offset=Math.round(h-(label.top+label.bottom+30)/2);
    if(room>=130)return {size:Math.min(190,room),offset,right:w-end,small:true,header:true};
    // A single-row phone header can lend its title slot without moving controls.
    if(phone.matches&&label.width>=120&&label.right<=end)
     return {size:Math.floor(label.width),offset,right:w-label.right,small:true,header:true,titleSlot:true};
   }
  }
 }
 return {size:Math.max(120,Math.min(max,phone.matches?214:264)),offset:h-bottom,right:gap,small:true};
}
// Preserve the 1440 x 900 practice composition, including the bottom key row.
function scaleLab(){
 const scale=Math.max(1,Math.min(1.8,document.documentElement.clientWidth/1440,innerHeight/900));
 lab.style.setProperty('--lab-scale',String(scale));
 lab.style.setProperty('--lab-height',innerHeight/scale+'px');
}
scaleLab();
window.addEventListener('resize',scaleLab);
function layout(){
 const w=document.documentElement.clientWidth,h=innerHeight;
 const folded=grouped.classList.contains('panel-collapsed');
 const ringsOnly=phone.matches&&!lab.classList.contains('show-p2');
 const r=(ringsOnly?views:slot).getBoundingClientRect();
 if(!folded&&!ringsOnly&&r.width)inlineWidth=r.width;
 const top=Math.max(0,$('labTop').getBoundingClientRect().bottom);
 const visible=Math.max(0,Math.min(h,r.bottom)-Math.max(top,r.top));
 const gutterView=w>=1750&&scrollY>80&&(floating||scrollY+h>=document.documentElement.scrollHeight-3)&&lab.classList.contains('no-routes');
 const away=folded||gutterView||(!visible&&r.bottom<=top)||(!ringsOnly&&r.top>=h)
   ||(floating&&!ringsOnly&&visible<Math.min(h-top,r.height)/2);
 const pair=chapterViews.getBoundingClientRect();
 const detailBox=$('chapterDetail').getBoundingClientRect();
 const onScreen=box=>box.height>0&&box.top<h&&box.bottom>top;
 // Reserve the chapter before its two panels scroll into view.
 const following=!!$('chapterDetail').querySelector('.chapter[data-route]')&&onScreen(detailBox);
 const chapter=onScreen(pair)||(following&&away);
 const active=!lab.inert&&!document.body.classList.contains('lesson-open');
 const inlineVisible=!folded&&visible>0&&r.top<h&&r.bottom>top;
 place(active&&enabled&&away&&!inlineVisible&&!chapter,active&&chapter);
 const fitBox=floating&&fit(w,h,top);
 lab.querySelector('#labTop .lab-header>div:first-child').style.visibility=fitBox.titleSlot?'hidden':'';
 if(!floating)return;
 small=!!fitBox.small;
 if(!small)expanded=false;
 dock.classList.toggle('badge',small&&!expanded);
 dock.style.zIndex=fitBox.header?'16':'';
 dock.style.setProperty('--follow-bottom',(fitBox.offset||12)+'px');
 dock.style.right=fitBox.right+'px';
 dock.style.width=fitBox.size+'px';
 detail.disabled=!small;
 if(small)detail.setAttribute('aria-expanded',String(expanded));
 else detail.removeAttribute('aria-expanded');
}
function sync(){
 surface.dataset.state=source.dataset.state||'';
 detail.textContent=$(lab.classList.contains('following')?'state':'depth').textContent;
 schedule();
}
new MutationObserver(sync).observe(source,{attributes:true,attributeFilter:['data-state']});
new MutationObserver(sync).observe($('depth'),{childList:true,characterData:true,subtree:true});
const watcher=new ResizeObserver(schedule);
for(const id of ['chapterDetail','solutionPaths','pathComparison','chapterViews'])watcher.observe($(id));
for(const el of [slot,views,lab,$('navbar'),$('labTop')])watcher.observe(el);
const changes=new MutationObserver(schedule);
for(const el of [lab,grouped,document.body])changes.observe(el,{attributes:true,attributeFilter:['class','inert']});
window.addEventListener('resize',schedule);
window.addEventListener('scroll',schedule,{passive:true});
document.addEventListener('cube-logic-language-change',()=>{translate();sync()});
translate();sync();layout();
})();
