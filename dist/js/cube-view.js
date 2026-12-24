// Display only. Positions and colour order are CubeModel's. The caller owns moves,
// scoring, the camera and the authoritative state, including while a turn is drawn.
window.CubeView = (() => {
  'use strict';
  const rates = [0.25, 0.5, 1, 2],
    key = 'cubeLogic.playbackRate';
  function speed() {
    try {
      const rate = Number(localStorage.getItem(key));
      if (rates.includes(rate)) return rate;
    } catch {}
    return 2;
  }
  const materialKey = 'cubeLogic.finish.v1';
  const codes = 'WRGYOB';
  const palettes = [
    ['#fcfdf9','#f22139','#00c66c','#ffdf00','#ff791b','#0864eb'],
    ['#fafbf6','#d52b32','#069958','#ffcf10','#ff6314','#154cb5'],
    ['#fbfbf8','#dd3429','#306e49','#f3b33e','#ec8331','#19408e'],
  ];
  // Layer movement is the lesson itself. Only the explicit cube preference disables it.
  function readFinish() {
    let v;
    try { v = JSON.parse(localStorage.getItem(materialKey)); } catch {}
    const preset = [0,1,2].includes(v?.preset) ? v.preset : 0;
    const colors = Array.isArray(v?.colors) && v.colors.length === 6 &&
      v.colors.every(c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))
      ? v.colors : palettes[preset].slice();
    return {preset, colors, gloss: Number.isInteger(v?.gloss) && v.gloss>=0 && v.gloss<=100 ? v.gloss : 78,
      motion: typeof v?.motion === 'boolean' ? v.motion : null};
  }
  let finish = readFinish(), revision = 0;
  const reduced = () => finish.motion === false;
  function updateFinish(save) {
    if (save) {
      try { localStorage.setItem(materialKey, JSON.stringify(finish)); } catch {}
    } else finish = readFinish();
    revision++;
    window.dispatchEvent(new Event('cube-finish'));
  }
  function controls(zh) {
    const names = zh ? ['竞速亮彩','经典六色','原版配色'] : ['Bright','Classic','Original'];
    const faces = zh ? ['白','红','绿','黄','橙','蓝'] : ['White','Red','Green','Yellow','Orange','Blue'];
    return `<div class="turnRates"></div>
      <label class="motionPref"><input type="checkbox" id="turnMotion">${zh?'转层动画':'Animate turns'}</label>
      <div class="finishHead"><strong>${zh?'颜色与材质':'Colours & finish'}</strong>
      <button type="button" data-restore>${zh?'还原配色':'Reset colours'}</button></div>
      <div class="palettes" role="radiogroup" aria-label="${zh?'配色':'Palette'}">${names.map((v,i)=>'<button type="button" role="radio" data-preset="'+i+'">'+v+'</button>').join('')}</div>
      <div class="swatches">${faces.map((v,i)=>'<input type="color" data-color="'+i+'" title="'+v+'" aria-label="'+v+'">').join('')}</div>
      <label class="glossLabel" for="cubeGloss">${zh?'表面光泽':'Gloss'}<output></output></label>
      <input type="range" id="cubeGloss" min="0" max="100">
      <div class="glossEnds"><span>${zh?'哑光':'Matte'}</span><span>${zh?'亮面':'Glossy'}</span></div>`;
  }
  function menu(host) {
    const box = document.createElement('div');
    box.className = 'cubeSpeed';
    box.dataset.i18nIgnore = '';
    box.innerHTML = '<button type="button" class="speedToggle" aria-expanded="false" aria-controls="speedPanel">⋯</button><div id="speedPanel" hidden></div>';
    host.append(box);
    const toggle = box.firstElementChild, panel = box.lastElementChild;
    function refresh() {
      const zh = document.documentElement.lang !== 'en';
      toggle.title = zh ? '播放速度与材质' : 'Speed and finish';
      toggle.setAttribute('aria-label', toggle.title + ' · '+speed()+'×');
      panel.innerHTML = '<strong>'+(zh?'播放速度':'Playback speed')+'</strong>'+controls(zh);
      panel.querySelector('.turnRates').innerHTML=rates.map(rate=>
        '<button type="button" data-rate="'+rate+'" aria-pressed="'+(rate===speed())+'">'+rate+'×</button>').join('');
      syncFinish();
    }
    function syncFinish() {
      panel.querySelector('#turnMotion').checked = !reduced();
      panel.querySelector('#cubeGloss').value = finish.gloss;
      panel.querySelector('output').value = finish.gloss + '%';
      panel.querySelectorAll('[data-color]').forEach((el,i)=>{if(el.value!==finish.colors[i])el.value=finish.colors[i]});
      panel.querySelectorAll('[data-preset]').forEach((el,i)=>
        el.setAttribute('aria-checked', String(palettes[i].every((c,j)=>finish.colors[j]===c))));
    }
    panel.addEventListener('input', ({target:t}) => {
      if (t.id==='turnMotion') finish.motion = t.checked;
      else if (t.id==='cubeGloss') finish.gloss = t.valueAsNumber;
      else if (t.hasAttribute('data-color')) finish.colors[Number(t.dataset.color)] = t.value;
      else return;
      syncFinish();
      updateFinish(true);
    });
    panel.addEventListener('click', ({target:t}) => {
      const option = t.closest('[data-preset],[data-restore]');
      if (!option) return;
      if (option.hasAttribute('data-preset')) finish.preset = Number(option.dataset.preset);
      finish.colors = palettes[finish.preset].slice();
      syncFinish();
      updateFinish(true);
    });
    function close(focus=false) {
      panel.hidden=true;
      toggle.setAttribute('aria-expanded','false');
      if(focus) toggle.focus({preventScroll:true});
    }
    toggle.onclick=()=>{
      if(!panel.hidden)return close();
      refresh();panel.hidden=false;toggle.setAttribute('aria-expanded','true');
    };
    panel.onclick=e=>{
      const b=e.target.closest('[data-rate]');
      if(!b)return;
      try { localStorage.setItem(key,b.dataset.rate); } catch {}
      refresh();close(true);
    };
    function outside(e) { if(!panel.hidden&&!box.contains(e.target))close(); }
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('focusin',outside,true);
    window.addEventListener('keydown',e=>{
      if(!panel.hidden&&e.key==='Escape'){
        e.stopImmediatePropagation();e.preventDefault();close(true);
      }
    },true);
    window.addEventListener('storage',e=>{
      if(e.key===materialKey||!e.key)updateFinish(false);
      if(e.key===materialKey||e.key===key||!e.key)refresh();
    });
    window.addEventListener('lesson-language',refresh);
    document.addEventListener('cube-logic-language-change',refresh);
    for(const event of ['hashchange','lab-hide','lab-show','pagehide'])
      window.addEventListener(event,()=>{close();refresh()});
    refresh();
  }
  // Animation is a view of a committed step. Never delay the model or BLE behind frames.
  function motion(draw) {
    let frame=0, active=null, queue=[];
    const listeners=new Set();
    function resolveIdle(){
      for(const resolve of listeners)resolve();
      listeners.clear();
    }
    function cancel() {
      cancelAnimationFrame(frame);
      frame=0; queue=[]; active=null;resolveIdle();
    }
    function tick(now) {
      if(!active)return;
      // Do not spend the animation budget on a blocked main thread.
      active.elapsed += Math.min(active.physical?active.duration:100,Math.max(0,now-active.last));
      active.last=Math.max(active.last,now);
      const t=Math.min(1,active.elapsed/active.duration);
      if(t===1){
        active=null;frame=0;
        if(queue.length)start(queue.shift());
        else {draw();resolveIdle()}
        return;
      }
      active.f=t*t*(3-2*t);
      draw(active);
      frame=requestAnimationFrame(tick);
    }
    function start(turn) {
      const half=turn.move?.endsWith('2')||Math.abs(turn.radians)===Math.PI;
      active={...turn,last:performance.now(),elapsed:0,duration:turn.physical?(half?210:150):(half?1380:950)/speed(),f:0};
      draw(active);
      frame=requestAnimationFrame(tick);
    }
    function end(){if(active){cancel();draw()}}
    window.addEventListener('cube-finish',()=>{if(reduced())end()});
    return {
      push(turn) {
        if(document.hidden||reduced()){cancel();draw();return}
        // Rapid physical turns must not leave seconds of stale steps on screen.
        if(active&&turn.physical){
          // The caller paints the new authoritative node immediately after push.
          cancel();return;
        }
        if(active&&queue.length>=3)cancel();
        if(active)queue.push(turn);
        else start(turn);
      },
      get current(){return active},
      whenIdle(){return active ? new Promise(resolve=>listeners.add(resolve)) : Promise.resolve()},
      cancel,finish:end
    };
  }
  const axes = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const add = (a, b) => a.map((x, i) => x + b[i]),
    mul = (v, k) => v.map((x) => x * k),
    unit = (v) => mul(v, 1 / Math.hypot(...v));
  const geom = CubeModel.GEOM.map(({ p, n }) => {
    const r = n[0] ? [0, 0, -n[0]] : [n[2] || 1, 0, 0];
    return { p, n, r, u: n[1] ? [0, 0, -n[1]] : [0, 1, 0] };
  });
  // Retain the same layer projection when WebGL is unavailable.
  function flatMaterial(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const dot = (a,b) => a.reduce((n,v,i)=>n+v*b[i],0);
    const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
    const sides = geom.filter((_,i)=>i%9===4);
    const pieces = [];
    for(let x=-1;x<=1;x++) for(let y=-1;y<=1;y++) for(let z=-1;z<=1;z++){
      const center=[x,y,z];
      for(const {n,u,r} of sides) {
        const index=geom.findIndex(g=>dot(n,g.n)===1 && g.p.every((v,i)=>center[i]===v));
        const p=add(center,mul(n,.498));
        const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>add(p,add(mul(r,a*.498),mul(u,b*.498))));
        pieces.push({center,n,index,p,corners});
      }
    }
    return (s,rows,ratio,shift,axis,layer,angle)=>{
      const w=canvas.width,h=canvas.height, c=Math.cos(angle),sn=Math.sin(angle);
      const camera=v=>rows.map(row=>dot(row,v));
      const rotate=v=>add(add(mul(v,c),mul(cross(axis,v),sn)),mul(axis,(1-c)*dot(axis,v)));
      const project=([x,y,z])=>[w*(1+ratio[0]*x/(1-z/9))/2,h*(1-shift-ratio[1]*y/(1-z/9))/2];
      const faces=[];
      ctx.clearRect(0,0,w,h);
      for(const face of pieces) {
        const spin=dot(face.center,axis)===layer?rotate:v=>v;
        const n=camera(spin(face.n)), p=camera(spin(face.p));
        if(9*n[2]<=dot(n,p)) continue;
        faces.push({z:p[2],pts:face.corners.map(v=>project(camera(spin(v)))),index:face.index,n});
      }
      for(const {pts,index,n} of faces.sort((a,b)=>a.z-b.z)){
        const mix=(a,b,r)=>add(mul(a,1-r),mul(b,r));
        const center=mix(pts[0],pts[2],.5);
        function facePath(inset,round) {
          const vs=pts.map(v=>mix(v,center,inset));
          ctx.beginPath();ctx.moveTo(...mix(vs[3],vs[0],.5));
          vs.forEach((v,i)=>{
            ctx.lineTo(...mix(v,vs[(i+3)%4],round));
            ctx.quadraticCurveTo(...v,...mix(v,vs[(i+1)%4],round));
          });
          ctx.closePath();
        }
        facePath(0,.035);ctx.fillStyle='#101620';ctx.fill();
        if(index<0)continue;
        facePath(.045,.18);ctx.fillStyle=finish.colors[codes.indexOf(s[index])];ctx.fill();
        const top=Math.min(...pts.map(v=>v[1])),bottom=Math.max(...pts.map(v=>v[1]));
        const g=ctx.createLinearGradient(0,top,0,bottom);
        const coat=finish.gloss/100;
        for(const [x,a] of [[0,.72],[.14,.19],[.26,.04],[.8,0],[1,.26]])
          g.addColorStop(x,'rgba(255,255,255,'+a*coat+')');
        ctx.fillStyle=g;ctx.fill();
        ctx.fillStyle='rgba(0,8,18,'+Math.max(0,.12-.12*n[1]+.04*n[0])+')';ctx.fill();
      }
    };
  }

  // Motion R2 rounded shells and coated stickers, with the original Lab projection.
  // Layer coordinate is signed, so the same mesh covers both outer and middle slices.
  function material(gl) {
    const vert = `precision highp float;
 attribute vec3 pos,norm,center;attribute vec2 tex;attribute float color;
 uniform vec3 paint[54];
 uniform vec3 axis,look,up,side;uniform vec2 ratio;uniform float angle,shift,layer;
 varying vec3 vN,vP,vBase;varying vec2 vT;varying float vC;
 vec3 spin(vec3 a){float c=cos(angle);return a*c+cross(axis,a)*sin(angle)+axis*dot(a,axis)*(1.-c);}
 vec3 cam(vec3 p){return vec3(dot(p,side),dot(p,up),dot(p,look));}
 void main(){
 bool active=abs(dot(center,axis)-layer)<.5;
 vec3 p=cam(active?spin(pos):pos);
 vP=p;vN=cam(active?spin(norm):norm);vC=color;vT=tex;
 vBase=color<0.?vec3(.045,.058,.077):paint[int(max(0.,color))];
 float d=1.-p.z/9.;
 gl_Position=vec4(p.xy*ratio+vec2(0.,shift*d),-p.z*.19,d);
 }`;
    const frag = `precision highp float;
 varying vec3 vN,vP,vBase;varying float vC;varying vec2 vT;
 uniform float gloss;
 float pane(float v,float size,float fade){return 1.-smoothstep(size,size+fade,abs(v));}
 void main(){
 vec3 N=normalize(vN),V=normalize(vec3(0.,0.,9.)-vP);
 vec3 R=reflect(-V,N);
 vec3 base=vBase;
 float e=max(abs(vT.x),abs(vT.y));
 float light=.837+.147*N.y-.068*N.x+.076*N.z+.027*vP.y-.014*vP.x;
 float edge=smoothstep(.38,.482,e);light-=smoothstep(2.4,2.8,base.x+base.y+base.z)*.09;
 vec3 c=base*light*(1.-edge*.21);
 float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
 float blur=1.-gloss;
 float panel=pane(R.x+.81+.34*R.y,.075,.039+blur*.22)*pane(R.y-.43,.23,.09+blur*.2)*smoothstep(-.1,.35,R.z);
 float band=pane(R.y+.20*R.x-.84,.08,.04+blur*.24)*pane(R.x+.36,.26,.27);
 float strip=pane(R.x-.95,.036,.029+blur*.14)*pane(R.y-.03,.33,.14)*smoothstep(-.55,.1,R.z);
 float spec=pow(max(0.,dot(R,normalize(vec3(-.49,.81,.43)))),30.)*.41+pow(max(0.,dot(R,normalize(vec3(.68,.67,-.12)))),48.)*.66;
 float rim=pow(max(0.,dot(R,normalize(vec3(-.86,.1,-.48)))),18.);
 float coat=(panel*.28+band*.20+strip*.42+spec*.72+rim*.58+fres*.5+max(0.,R.y)*.065);
 if(vC<-.1){c*=.68+max(0.,N.y)*.34;coat*=.29;}
 c+=vec3(.93,.97,1.)*coat*(.07+gloss*.93)*(1.-.72*smoothstep(2.4,2.8,base.x+base.y+base.z));
 gl_FragColor=vec4(c,1.);
 }`;
    let vs = gl.createProgram();
    for (const [code, type] of [
      [vert, gl.VERTEX_SHADER],
      [frag, gl.FRAGMENT_SHADER],
    ]) {
      let s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(vs, s);
    }
    gl.linkProgram(vs);
    if (!gl.getProgramParameter(vs, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(vs));
    gl.useProgram(vs);
    let data = [],
      refs = [],
      ind = [];
    function point(pos, n, c, ref = -1, uv = [0, 0]) {
      refs.push(ref);
      data.push(...pos, ...n, ...c, ...uv);
    }
    let b = [-0.463, -0.414, -0.33, 0.33, 0.414, 0.463];
    function quad(a, b, c, d) {
      ind.push(a, b, c, a, c, d);
    }
    for (let x = -1; x < 2; x++)
      for (let y = -1; y < 2; y++)
        for (let z = -1; z < 2; z++) {
          let center = [x, y, z];
          if (!x && !y && !z) continue;
          for (let k = 0; k < 54; k += 9) {
            let { n, u, r } = geom[k],
              start = refs.length;
            for (let j = 0; j < b.length; j++)
              for (let i = 0; i < b.length; i++) {
                let q = add(mul(n, 0.463), add(mul(u, b[j]), mul(r, b[i]))),
                  v = q.map((k) => Math.max(-0.33, Math.min(0.33, k))),
                  normal = unit(add(q, mul(v, -1)));
                point(add(center, add(v, mul(normal, 0.133))), normal, center);
                let a = start + j * b.length + i;
                if (i * j) quad(a - 1 - b.length, a - b.length, a, a - 1);
              }
          }
        }
    geom.forEach(({ p, n, u, r }, id) => {
      let base = refs.length;
      point(add(p, mul(n, 0.51)), n, p, id);
      let rings = [
          [0.23, 0.508, 0.001],
          [0.35, 0.505, 0.003],
          [0.422, 0.502, 0.015],
          [0.449, 0.5, 0.12],
          [0.463, 0.497, 0.3],
          [0.475, 0.49, 0.59],
          [0.483, 0.48, 0.98],
          [0.487, 0.468, 1.39],
          [0.487, 0.43, 1.57],
          [0.458, 0.36, 1.74],
        ],
        res = 5,
        len = 4 * (res + 1);
      rings.forEach(([radius, z, slope], j) => {
        radius *= 0.967;
        let corner = radius * 0.255,
          flat = radius - corner;
        for (let k = 0; k < 4; k++)
          for (let l = 0; l <= res; l++) {
            let a = ((k + l / res) * Math.PI) / 2,
              dx = Math.cos(a),
              dy = Math.sin(a),
              x = (k === 1 || k === 2 ? -1 : 1) * flat + dx * corner,
              y = (k > 1 ? -1 : 1) * flat + dy * corner;
            let outward = add(mul(r, dx), mul(u, dy)),
              lateral = add(mul(r, x), mul(u, y));
            let normal = unit(
              add(mul(n, Math.cos(slope)), add(mul(outward, Math.sin(slope)), mul(lateral, 0.123))),
            );
            point(add(p, add(mul(n, z), lateral)), normal, p, id, [x, y]);
            let idx = refs.length - 1,
              next = (idx - base) % len === 0 ? idx - len + 1 : idx + 1;
            if (j === 0) ind.push(base, idx, next);
            else quad(idx - len, idx, next, next - len);
          }
      });
    });
    function buf() {
      let b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      return b;
    }
    function attrib(id, size, stride, p) {
      let loc = gl.getAttribLocation(vs, id);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, p * 4);
    }
    buf();
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    attrib('pos', 3, 11, 0);
    attrib('norm', 3, 11, 3);
    attrib('center', 3, 11, 6);
    attrib('tex', 2, 11, 9);
    // Per-vertex indices never change. Only 54 RGB triples cross the CPU/GPU
    // boundary on a turn, even when several thousand vertices share one tile.
    buf();
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(refs), gl.STATIC_DRAW);
    let prev = '';
    attrib('color', 1, 1, 0);
    let ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ind), gl.STATIC_DRAW);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    let U = {};
    for (let k of ['layer', 'look', 'side', 'up', 'ratio', 'shift', 'paint', 'angle', 'axis', 'gloss'])
      U[k] = gl.getUniformLocation(vs, k === 'paint' ? 'paint[0]' : k);
    let applied = -1;
    return (s, basis, ratio, shift, axis, layer, angle) => {
      if (prev !== s || applied !== revision) {
        const rgb = finish.colors.map(c=>c.slice(1).match(/../g).map(x=>parseInt(x,16)/255));
        gl.uniform3fv(U.paint,[...s].flatMap(c=>rgb[codes.indexOf(c)]));
        gl.uniform1f(U.gloss,finish.gloss/100);
        applied = revision;
        prev = s;
      }
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(U.side, basis[0]);
      gl.uniform3fv(U.up, basis[1]);
      gl.uniform3fv(U.look, basis[2]);
      gl.uniform2fv(U.ratio, ratio);
      gl.uniform1f(U.shift, shift);
      gl.uniform1f(U.angle, angle);
      gl.uniform3fv(U.axis, axis);
      gl.uniform1f(U.layer, layer);
      gl.drawElements(gl.TRIANGLES, ind.length, gl.UNSIGNED_SHORT, 0);
    };
  }

  function surface(svg, scale, centerY) {
    let canvas = document.createElement('canvas');
    canvas.className = 'cubeCoat';
    canvas.setAttribute('aria-hidden', 'true');
    svg.before(canvas);
    let gl,
      draw,
      last,
      slow = 0,
      previous = '';
    function fallback() {
      draw = null;
      canvas.hidden = true;
      svg.classList.remove('coated');
      svg.dispatchEvent(new Event('cube-fallback'));
    }
    function use2D() {
      const other = canvas.cloneNode(false);
      const paint2d = flatMaterial(other);
      if (!paint2d) return false;
      canvas.replaceWith(other);
      canvas = other;
      draw = paint2d;
      gl = null;
      previous = '';
      if (last) render(...last);
      return true;
    }
    try {
      gl = canvas.getContext('webgl', { alpha: true, antialias: true });
      if (gl) draw = material(gl);
    } catch { draw = null; }
    if (!draw && !use2D()) {
      canvas.remove();
      return null;
    }
    if (gl) canvas.addEventListener('webglcontextlost', () => {
      if (gl && !use2D()) fallback();
    });
    const box = svg.viewBox.baseVal;
    function render(state, camera, axis = axes[0], layer = 1, angle = 0) {
      if (!draw) return;
      last = [state, camera, axis, layer, angle];
      const w = svg.clientWidth,
        h = svg.clientHeight;
      if (!w || !h) return;
      const d = Math.min(devicePixelRatio * (svg.currentCSSZoom || 1), 2),
        width = Math.round(w * d),
        height = Math.round(h * d);
      const unit = Math.min(w / box.width, h / box.height);
      const basis = axes.map(camera),
        rows = axes.map((_, i) => basis.map((a) => a[i]));
      const signature = [revision, width, height, state, rows, axis, layer, angle].join('|');
      if (signature === previous) return;
      const start = performance.now();
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      draw(
        state,
        rows,
        [(2 * unit * scale) / w, (2 * unit * scale) / h],
        ((box.height - 2 * centerY) * unit) / h,
        axis,
        layer,
        angle,
      );
      if (gl?.isContextLost()) {
        if (!use2D()) fallback();
        return;
      }
      previous = signature;
      svg.classList.toggle('coated', !!gl);
      svg.classList.toggle('coated2d', !gl);
      slow = performance.now() - start > 55 ? slow + 1 : 0;
      if (gl && slow >= 5 && !use2D()) fallback();
    }
    window.addEventListener('cube-finish',()=>{ if(last) render(...last); });
    new ResizeObserver(() => {
      if (last) render(...last);
    }).observe(svg);
    return render;
  }
  return { speed, menu, motion, surface, reduced };
})();
