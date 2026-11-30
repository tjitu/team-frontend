const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const file=path.resolve('src/components/registration-growth/types.ts'),mod=new Module(file,module);
mod.paths=Module._nodeModulePaths(process.cwd());mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,file);
const {verificationItems,rejectionOptions,formatGrowthDate}=mod.exports;
const config={items:{follow:{enabled:true,required:true},likeTag:{enabled:true,required:true},repost:{enabled:true,required:true}},mentionRequired:true};
test('admin checklist expands participant claims into four independent confirmations',()=>{
 const items=verificationItems(config);assert.deepEqual(items.map(x=>x.key),['follow','like','tag','repost']);assert.ok(items.every(x=>x.required));
});
test('disabled and optional requirements control only the corresponding administrator checks',()=>{
 const items=verificationItems({...config,items:{...config.items,follow:{enabled:false,required:true},likeTag:{enabled:true,required:false}},mentionRequired:false});
 assert.deepEqual(items.map(x=>[x.key,x.required]),[['like',true],['tag',false],['repost',true]]);
 assert.deepEqual(verificationItems({...config,items:{follow:{enabled:false},likeTag:{enabled:false},repost:{enabled:false}}}),[]);
});
test('rejection options cover required social checks, missing accounts and unverifiable activity',()=>{
 assert.equal(rejectionOptions.length,7);assert.ok(rejectionOptions.includes('Username Instagram tidak ditemukan.'));assert.ok(rejectionOptions.includes('Aktivitas Instagram tidak dapat diverifikasi.'));
});
test('queue timestamps use WIB regardless of host timezone',()=>{
 assert.match(formatGrowthDate('2026-11-28T18:30:00Z'),/29 Nov 2026/);assert.match(formatGrowthDate('2026-11-28T18:30:00Z'),/01[.:]30/);
});
test('community invitation does not add a required registration check',()=>{
 const items=verificationItems({...config,items:{follow:{enabled:true,required:true},likeTag:{enabled:false},repost:{enabled:false},community:{enabled:true,required:true}}});
 assert.deepEqual(items.map(x=>x.key),['follow']);assert.ok(items.every(x=>x.required));
 assert.ok(!rejectionOptions.includes('Belum join Komunitas JITU.'));
});


test('campaign settings replace Story/mention controls with a versioned repost setting',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 const value={...config,enabled:true,manualVerification:true,profileUrl:'https://www.instagram.com/jituptn/',campaignUrl:'https://www.instagram.com/p/Campaign/',community:{enabled:false,url:''}};
 let index=0,saved;const file=path.resolve('src/components/registration-growth/growth-settings.tsx'),compiled=new Module(file,module);compiled.paths=Module._nodeModulePaths(process.cwd());
 compiled.require=id=>{
  if(id==='react')return{...React,useEffect(){},useRef:v=>({current:v}),useState:()=>{const current=[{config:value,version:7},'',0][index++];return[current,()=>{}];}};
  if(id==='@/lib/api')return{api:{}};
  if(id==='./growth-global-settings')return{GrowthGlobalSettings:()=>null};
  if(id.endsWith('.module.css'))return new Proxy({},{get:(_,key)=>String(key)});
  return require(id);
 };
 compiled._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,file);
 const tree=compiled.exports.GrowthSettings({tryoutId:'to',disabled:false,onChange:(next,version)=>{saved={next,version};}});
 const html=renderToStaticMarkup(tree);assert.ok(html.includes('Like dan repost campaign'));assert.ok(!/Story|mention @jituptn/.test(html));
 const labels=[];function visit(e){if(!e||typeof e!=='object')return;if(e.type==='label')labels.push(e);React.Children.forEach(e.props?.children,visit);}visit(tree);
 const label=labels.find(e=>React.Children.toArray(e.props.children).some(c=>typeof c==='string'&&c.includes('Like dan repost campaign')));
 const checkbox=React.Children.toArray(label.props.children).find(e=>e.type==='input');checkbox.props.onChange({target:{checked:false}});
 assert.equal(saved.version,7);assert.equal(saved.next.items.repost.enabled,false);assert.deepEqual(saved.next.items.likeTag,value.items.likeTag);
});
