const {execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),project=root,upstream=process.env.LBL_UPSTREAM||path.join(project,'upstream/lbl-duct');
const esbuild=require(process.env.LBL_ESBUILD||'esbuild');
if(esbuild.version!=='0.28.2')throw Error('Expected esbuild 0.28.2');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cube-cfop-'));
function patch(file,a,b){const p=path.join(dir,'src',file),s=fs.readFileSync(p,'utf8');if(s.split(a).length!==2)throw Error('Pinned upstream mismatch: '+a);fs.writeFileSync(p,s.replace(a,b))}
try{
 const archive=execFileSync('git',['-C',upstream,'archive','74b66ff2182d101805f38bca18dcc5276c3cb90c','src'],{maxBuffer:8*1024*1024});
 execFileSync('tar',['-xf','-','-C',dir],{input:archive});
 fs.copyFileSync(path.join(root,'vendor-src/lbl-duct/cfop-adapter.ts'),path.join(dir,'src/cfop-adapter.ts'));
 patch('i18n/index.ts',"const loaders = import.meta.glob<{ default: Translation }>(['./locales/*.ts', '!./locales/en.ts']);","const loaders = {};");
 patch('solve/cfop/index.ts','  crossColors: Color[];','  crossColors: Color[];\n  fixedHold?: string;');
 patch('solve/cfop/index.ts','for (const hold of HOLDS) {','for (const hold of opts.fixedHold === undefined ? HOLDS : [opts.fixedHold]) {');
 esbuild.buildSync({absWorkingDir:dir,entryPoints:['src/cfop-adapter.ts'],bundle:true,minify:true,platform:'browser',format:'iife',globalName:'CubeLabCFOP',legalComments:'none',outfile:process.argv[2]?path.resolve(process.argv[2]):path.join(root,'dist/puzzles/cube3/cfop.bundle.js')});
}finally{fs.rmSync(dir,{recursive:true,force:true})}
