/* Approved deterministic HTML/SVG cheat sheet, bound to the authoritative Lab key map. */
(function(){
'use strict';
const $=id=>document.getElementById(id),dock=$('helpDock'),toggle=$('helpToggle'),top=$('labTop'),lab=$('lab');
const map=window.cubeLogic.keyboardMap(),registry={},active=new WeakMap(),ns='http://www.w3.org/2000/svg';
const normals=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const project=([x,y,z])=>[100+(x-z)*25,82+(x+z)*12.5-y*28],depth=([x,y,z])=>x+z+y*.65;
function rotate(p,a,t){const q=p.slice(),b=(a+1)%3,c=(a+2)%3;q[b]=p[b]*Math.cos(t)-p[c]*Math.sin(t);q[c]=p[b]*Math.sin(t)+p[c]*Math.cos(t);return q}
function poly(svg,pts,fill,stroke){const el=document.createElementNS(ns,'polygon');el.setAttribute('points',pts.map(p=>p.map(x=>x.toFixed(3)).join(',')).join(' '));el.setAttribute('fill',fill);el.setAttribute('stroke',stroke);el.setAttribute('stroke-width','0.95');el.setAttribute('stroke-linejoin','round');svg.append(el)}
function render(svg,axis,layer,angle=0){svg.replaceChildren();const surfaces=[],h=.465;
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){const p=[x,y,z],selected=p[axis]===layer,t=selected?angle:0;for(const n of normals){const a=n.findIndex(v=>v!==0),b=(a+1)%3,c=(a+2)%3,outer=p[a]===n[a];if(!outer&&Math.abs(angle)<.00001)continue;const rn=rotate(n,axis,t);if(depth(rn)<=.00001)continue;const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const v=p.slice();v[a]+=n[a]*h;v[b]+=i*h;v[c]+=j*h;return rotate(v,axis,t)});const d=pts.reduce((s,v)=>s+depth(v),0)/4,face=rn[1]>.5?0:rn[0]>.5?1:2;const blues=['#83cdff','#238ded','#4aa9ff'],whites=['#f8fbff','#e1ebf6','#edf3fa'];surfaces.push({pts:pts.map(project),d,fill:!outer?(selected?'#87bde7':'#dce6f0'):selected?blues[face]:whites[face],stroke:selected?'#197bd3':'#aebfd2'});}}
 surfaces.sort((a,b)=>a.d-b.d).forEach(s=>poly(svg,s.pts,s.fill,s.stroke));}
function play(key){const r=registry[key];if(!r||dock.hidden)return;const {svg,axis,layer,item,button,direction,move}=r,old=active.get(svg);if(old)cancelAnimationFrame(old);dock.querySelectorAll('.ks-on').forEach(x=>x.classList.remove('ks-on'));dock.querySelectorAll('.ks-active').forEach(x=>x.classList.remove('ks-active'));item.classList.add('ks-active');button.classList.add('ks-on');$('ksStatus').replaceChildren();const strong=document.createElement('strong');strong.textContent=key+' = '+move;$('ksStatus').append(strong,' · '+(direction>0?'逆时针':'顺时针')+'（从本组可见面观察）');
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){render(svg,axis,layer);return}
 const start=performance.now();function frame(now){const f=Math.min(1,(now-start)/420),q=f*f*(3-2*f);render(svg,axis,layer,direction*Math.PI/2*q);if(f<1&&!dock.hidden)active.set(svg,requestAnimationFrame(frame));else{render(svg,axis,layer);active.delete(svg)}}active.set(svg,requestAnimationFrame(frame))}
for(let col=0;col<6;col+=2){const panel=document.createElement('div');panel.className='ks-panel';for(const row of map){const [left,right]=row.slice(col,col+2),{axis,layer}=left;if(axis!==right.axis||layer!==right.layer||left.direction!==-right.direction)throw Error('keyboard map pair mismatch');
 const item=document.createElement('div');item.className='ks-item';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 200 164');svg.setAttribute('role','img');svg.setAttribute('aria-label',left.move+' / '+right.move+' 对应旋转层');svg.dataset.axis=axis;svg.dataset.layer=layer;
 const btn=(m)=>{const b=document.createElement('button');b.type='button';b.className='ks-key';b.dataset.key=m.key;b.title=m.key+' = '+m.move;b.setAttribute('aria-label',b.title);const k=document.createElement('kbd'),d=document.createElement('span');k.textContent=m.key;d.textContent=m.direction>0?'↺':'↻';d.setAttribute('aria-hidden','true');b.append(k,d);b.onclick=()=>{window.cubeLogic.move(m.key);lab.focus({preventScroll:true})};registry[m.key]={...m,svg,item,button:b};return b};item.append(btn(left),svg,btn(right));panel.append(item);render(svg,axis,layer)}$('ksSheet').append(panel)}
if(Object.keys(registry).length!==18)throw Error('keyboard map count');
function setOpen(open){dock.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(!open){for(const r of Object.values(registry)){const id=active.get(r.svg);if(id){cancelAnimationFrame(id);active.delete(r.svg);render(r.svg,r.axis,r.layer)}}}}
toggle.onclick=()=>setOpen(dock.hidden);$('closeHelp').onclick=()=>{setOpen(false);toggle.focus({preventScroll:true})};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dock.hidden&&!document.querySelector('dialog[open]')&&!e.defaultPrevented){e.preventDefault();setOpen(false);toggle.focus({preventScroll:true})}});
document.addEventListener('cube-logic-move',e=>play(e.detail.key));
new ResizeObserver(()=>{const h=top.getBoundingClientRect().height;lab.style.setProperty('--ks-top-height',h+'px');document.documentElement.style.scrollPaddingTop=(h+85)+'px'}).observe(top);
})();
