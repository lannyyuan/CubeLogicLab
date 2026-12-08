(function(){
'use strict';
const lab=document.getElementById('lab'),source=document.getElementById('c');
if(!lab||!source)return;
const tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
const views=lab.querySelector('.views');
const grouped=document.createElement('section');grouped.className='views-fold';views.before(grouped);
const tabs=lab.querySelector('.viewtabs');if(tabs)grouped.append(tabs);grouped.append(views);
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
const dock=document.createElement('section');dock.id='labLiveDock';dock.dataset.i18nIgnore='';dock.setAttribute('aria-label','Live cube preview');
dock.innerHTML='<div class="live-dock-head"><span id="labLiveLabel"></span><button type="button" id="labLiveToggle" class="panel-toggle" aria-expanded="true">▾</button></div><div class="live-dock-body"><svg id="labLiveCube" viewBox="0 0 220 210" aria-hidden="true"></svg><div><b id="labLiveTitle"></b><div id="labLiveDetail" class="note"></div><button type="button" id="labLiveGo" class="ctl"></button></div></div>';
grouped.after(dock);
const $=id=>document.getElementById(id),mirror=$('labLiveCube');
let last='';
function sync(){
 // A display-only mirror of the authoritative SVG, no second puzzle model or solver.
 const markup=source.innerHTML;
 if(markup!==last){mirror.innerHTML=markup;last=markup}
 mirror.dataset.state=source.dataset.state||'';
 const detail=$('depth')?.textContent||'';if($('labLiveDetail').textContent!==detail)$('labLiveDetail').textContent=detail;
}
function translate(){
 panels.forEach(update);$('labLiveLabel').textContent=tr('实时魔方','Live cube');
 $('labLiveTitle').textContent=tr('当前实验状态','Current case state');
 $('labLiveGo').textContent=tr('返回大魔方 ↑','Full cube ↑');
 dock.setAttribute('aria-label',tr('实时魔方预览','Live cube preview'));
 const toggle=$('labLiveToggle'),expanded=!dock.classList.contains('panel-collapsed');
 toggle.textContent=expanded?'▾':'▸';toggle.setAttribute('aria-expanded',String(expanded));
 toggle.setAttribute('aria-label',tr(expanded?'折叠实时魔方':'展开实时魔方',expanded?'Collapse live cube':'Expand live cube'));
}
$('labLiveToggle').onclick=()=>{dock.classList.toggle('panel-collapsed');translate()};
$('labLiveGo').onclick=()=>{
 const p=panels.find(x=>x.el.dataset.layoutPanel==='p1p2');
 if(!p)return;p.el.classList.remove('panel-collapsed');update(p);
 if(matchMedia('(max-width:640px)').matches)lab.querySelector('[data-show="p2"]')?.click();
 p.el.scrollIntoView({block:'start'});
};
const observer=new MutationObserver(sync);
observer.observe(source,{childList:true,subtree:true,attributes:true});
if($('depth'))observer.observe($('depth'),{childList:true,subtree:true,characterData:true});
document.addEventListener('cube-logic-language-change',()=>{translate();sync()});
translate();sync();
})();
