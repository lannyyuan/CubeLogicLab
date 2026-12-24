#!/usr/bin/env node
// Deterministic single-file packaging of Cube Logic Lab's modular static distribution.
// Usage: node build-single.cjs DIST OUTPUT [LOGO_PNG]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const esbuild=require(process.env.CUBE_ESBUILD||'esbuild');
assert.equal(esbuild.version,'0.28.2');
const [src,out,logo]=process.argv.slice(2);
assert(src&&out,'Usage: node build-single.cjs DIST OUTPUT [LOGO_PNG]');
const root=path.resolve(src),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const json=v=>JSON.stringify(v).replace(/</g,'\\u003c');
const safe=s=>s.replace(/<\/script/gi,'<\\/script');
const script=s=>'<script>'+safe(s)+'</script>';
const data=(p,mime)=>'data:'+mime+';base64,'+fs.readFileSync(path.join(root,p)).toString('base64');
const solverDir='puzzles/cube3/';
const deps={
 'lbl.worker.js':['model.js','lbl.bundle.js','lbl-yellow.js'],
 'cfop.worker.js':['model.js','cfop.bundle.js'],
 'kociemba.worker.js':['../../vendor/cube.js','../../vendor/solve.js','model.js','../../js/core/table-pack.js'],
 'distance.worker.js':['../../js/route-tools.js','lbl.worker.js','cfop.worker.js','kociemba.worker.js']
};
const table=data(solverDir+'cubejs-prune.bin.gz','application/octet-stream');
function workerMap(names){
 const map={};
 function include(p){
  if(Object.hasOwn(map,p))return;
  let s=read(p),n=path.posix.basename(p),d=deps[n];
  if(d){
   const resolved=d.map(q=>path.posix.normalize(path.posix.join(path.posix.dirname(p),q)));
   resolved.forEach(include);
   if(n==='distance.worker.js'){
    for(let i=0;i<d.length;i++){
     const from="importScripts('"+d[i]+"'+revision);";
     assert(s.includes(from),from);
     s=s.replace(from,'__cllImport('+json([resolved[i]])+');');
    }
   }else{
    const re=/importScripts\(\.\.\.\[[^\n]+\]\.map\(p=>p\+\(self\.location\?\.search\|\|''\)\)\);/;
    assert(re.test(s),'Unexpected worker import: '+p);
    s=s.replace(re,'__cllImport('+json(resolved)+');');
   }
   if(n==='kociemba.worker.js'){
    assert(s.includes("fetch('cubejs-prune.bin.gz')"));
    s=s.replace("fetch('cubejs-prune.bin.gz')","fetch("+json(table)+")");
   }
  }
  map[p]=s;
 }
 names.forEach(n=>include(solverDir+n));
 return map;
}
function workerBootstrap(names){
 const map=workerMap(names);
 return "(function(){const files="+json(map)+";const Native=window.Worker;const urls=new Map();"+
 "const prelude='const __cllFiles='+JSON.stringify(files)+';function __cllImport(paths){for(const p of paths){const s=__cllFiles[p];if(typeof s!==\"string\")throw Error(\"Missing embedded script: \"+p);const b=new TextEncoder().encode(s);let raw=\"\";for(let i=0;i<b.length;i+=8192)raw+=String.fromCharCode(...b.subarray(i,i+8192));importScripts(\"data:text/javascript;base64,\"+btoa(raw));}}\\n';"+
 "window.Worker=class EmbeddedWorker extends Native{constructor(input,options){const key=String(input).split(/[?#]/)[0].replace(/^\\.\\//,\"\");if(!Object.hasOwn(files,key))throw Error('Unknown embedded worker: '+key);if(!urls.has(key))urls.set(key,URL.createObjectURL(new Blob([prelude,files[key]],{type:'text/javascript'})));super(urls.get(key),options)}};"+
 "addEventListener('pagehide',()=>{for(const u of urls.values())URL.revokeObjectURL(u);urls.clear()},{once:true});})();";
}
function change(s,a,b){assert(s.includes(a),'Packaging contract changed: '+a);return s.replace(a,b)}
// srcdoc inherits the trusted parent origin. Local-file origins are opaque: permit
// null only for the two explicit same-artifact windows, keeping source and message
// schema validation intact. No external content is loaded into the lesson frame.
const modulePlugin={name:'single-file',setup(build){
 build.onResolve({filter:/\?v=[A-Za-z0-9._-]+$/},args=>({path:path.resolve(args.resolveDir,args.path.split('?')[0])}));
 build.onLoad({filter:/\/(?:lesson-shell|gan-lesson-channel|lesson-gan|lesson-chapter)\.js$/},args=>{
  let s=fs.readFileSync(args.path,'utf8'),n=path.basename(args.path);
  if(n==='lesson-shell.js'){
   s=change(s,"if (!frame.hasAttribute('src')) frame.src = learn.href+(chapter?'#0.1':'');","if (!frame.hasAttribute('srcdoc')) frame.srcdoc = chapter ? window.__CLL_LESSON.replace('<head>', '<head><script>location.hash=0.1</script>') : window.__CLL_LESSON;");
  }else if(n==='gan-lesson-channel.js'){
   s=change(s,"if (location.origin !== 'null') {\n    target.postMessage({ ...payload, channel, version, type }, location.origin);\n  }","if (target === (window.parent !== window ? window.parent : document.getElementById('lessonFrame')?.contentWindow)) {\n    target.postMessage({ ...payload, channel, version, type }, window.origin === 'null' ? '*' : window.origin);\n  }");
   s=change(s,"event.origin !== location.origin || location.origin === 'null'","event.origin !== window.origin");
  }else if(n==='lesson-gan.js'){
   s=change(s,"window.parent === window || location.origin === 'null'","window.parent === window");
  }else if(n==='lesson-chapter.js'){
   // Copy a link to the single artifact, not about:srcdoc.
   s=change(s,"const url=new URL(location.href);","const url=new URL(window.parent===window?location.href:window.parent.location.href);");
   s=change(s,"if(!/^#1\\.[1-6]/.test(url.hash))url.hash=current.id;","url.hash='learn/'+current.id;");
  }
  return {contents:s,loader:'js'};
 });
}};
async function bundle(entries){
 const r=await esbuild.build({stdin:{contents:entries.map(p=>'import '+JSON.stringify('./'+p)+';').join('\n'),resolveDir:root,loader:'js'},bundle:true,write:false,platform:'browser',format:'iife',legalComments:'inline',plugins:[modulePlugin],target:['es2020']});
 return r.outputFiles[0].text;
}
function inlinePage(file,compiled,bootstrap){
 let s=read(file);
 s=s.replace(/<link\b[^>]*href="([^"]+)"[^>]*>/g,(tag,p)=>p.split('?')[0].endsWith('.css')?'<style>'+read(p.split('?')[0])+'</style>':tag);
 let inserted=false;
 s=s.replace(/<script\b([^>]*?)src="([^"]+)"[^>]*><\/script>/g,(tag,attrs,p)=>{
  if(/\btype="module"/.test(attrs)){if(inserted)return '';inserted=true;return '<script type="module">'+safe(compiled)+'</script>';}
  return script(read(p.split('?')[0]));
 });
 assert(inserted);
 s=s.replace('</head>',script(bootstrap)+'</head>');
 return s;
}
(async()=>{
 const lessonModules=await bundle(['js/lesson-app.js']);
 const labModules=await bundle(['js/lesson-shell.js','js/logic-gan-ble.js']);
 let lesson=inlinePage('lesson.html',lessonModules,workerBootstrap(['lbl.worker.js']));
 // Keep chapter hash navigation in srcdoc and avoid external lab links.
 lesson=lesson.replace('href="./"','href="#"');
 let lab=inlinePage('index.html',labModules,workerBootstrap(Object.keys(deps))+ '\nwindow.__CLL_LESSON='+json(lesson)+';');
 lab=lab.replace(/href="lesson\.html\?v=[\w.-]+"/,'href="#learn"');
 // Handle copied chapter link and normal embedded lesson navigation.
 lab=lab.replace('</body>',script("addEventListener('DOMContentLoaded',()=>{if(location.hash.startsWith('#learn/')){const chapter=location.hash.slice(7);if(/^1\\.[1-6]$/.test(chapter)){document.getElementById('learn').click();const f=document.getElementById('lessonFrame');f.addEventListener('load',()=>{try{f.contentWindow.location.hash=chapter}catch{}},{once:true})}}});")+'</body>');
 // The multi-session diagnostics page requires the modular site.
 lab=lab.replace('</head>','<style>#ganHistory{display:none!important}</style></head>');
 if(logo){const icon='data:image/png;base64,'+fs.readFileSync(logo).toString('base64');lab=lab.replace('</head>','<link rel="icon" href="'+icon+'"></head>');}
 const notices=['LICENSE','THIRD_PARTY_NOTICES.md','vendor/cubejs-LICENSE','vendor/gan/GAN-LICENSE.txt','vendor/gan/AES-LICENSE.txt','vendor/gan/RXJS-LICENSE.txt','vendor/gan/TSLIB-LICENSE.txt','vendor/lbl-duct/LICENSE'];
 // Embed the project and third-party license texts.
 lab=lab.replace('</body>','<script type="text/plain" id="embedded-licenses">'+safe(notices.map(p=>'===== '+p+' =====\n'+read(p)).join('\n\n'))+'</script></body>');
 assert(!/<script\b[^>]*\bsrc=/.test(lab),'Remaining external script');
 fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(out,lab);
 console.log('Single HTML: '+fs.statSync(out).size+' bytes');
})().catch(e=>{console.error(e);process.exitCode=1});
