const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
let state=[],index=0,calls=[],failure=null,release;
const pending=()=>new Promise(resolve=>{release=resolve;});let wait;
function component(open=false){
 state=[open,false,''];index=0;
 const hooks={...React,useId:()=> 'removal-title',useRef:()=>({current:false}),useState:()=>{
  const i=index++;return[state[i],value=>{state[i]=value;}];}};
 const file=path.resolve('src/components/remove-tryout-registration.tsx'),mod=new Module(file,module);mod.paths=Module._nodeModulePaths(process.cwd());
 mod.require=id=>{
  if(id==='react')return hooks;
  if(id==='@/lib/api')return{api:{delete:async url=>{calls.push(url);if(wait)await wait;if(failure)throw Error(failure);}}};
  if(id==='./ui/operational-dialog')return{OperationalDialog:({children})=>React.createElement('section',null,children)};
  if(id.endsWith('.module.css'))return new Proxy({},{get:(_,key)=>String(key)});
  return require(id);
 };
 mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file);
 return mod.exports;
}
const props={tryoutId:'try/out',participant:{userId:'student/a',name:'Siti',verificationId:'v1',version:3},onRemoved(){}};
function buttons(element){const all=[];function visit(e){if(!e||typeof e!=='object')return;if(e.type==='button')all.push(e);React.Children.forEach(e.props?.children,visit);}visit(element);return all;}

test('removal paths use the student identity and include the viewed attempt or verification revision',()=>{
 const {registrationRemovalPath}=component();
 assert.equal(registrationRemovalPath(props.tryoutId,props.participant),'/team/control-center/tryouts/try%2Fout/participants/student%2Fa/registration?verificationId=v1&version=3');
 assert.ok(registrationRemovalPath('t',{userId:'u',name:'N',attemptId:'attempt-1'}).endsWith('?attemptId=attempt-1'));
});
test('confirmation identifies the student and explains irreversible progress deletion and retained purchases',()=>{
 const {RemoveTryoutRegistration}=component(true);
 const html=renderToStaticMarkup(RemoveTryoutRegistration(props));
 for(const text of ['Hapus pendaftaran Siti?','jawaban','tidak dapat dibatalkan','Hak pembahasan','Coin tidak dikembalikan','Batal'])assert.ok(html.includes(text),text);
 assert.equal(calls.length,0);
});
test('cancel closes the dialog without issuing a delete request',()=>{
 const {RemoveTryoutRegistration}=component(true);const tree=RemoveTryoutRegistration(props);
 buttons(tree).find(b=>b.props.children==='Batal').props.onClick();assert.equal(state[0],false);assert.equal(calls.length,0);
});
test('double clicks send one request and refresh the parent only after a successful response',async()=>{
 calls=[];failure=null;wait=pending();let refreshed=0;
 const {RemoveTryoutRegistration}=component(true);const tree=RemoveTryoutRegistration({...props,onRemoved:()=>{refreshed++;}});
 const confirm=buttons(tree).find(b=>b.props.className==='button danger-action');confirm.props.onClick();confirm.props.onClick();
 assert.equal(calls.length,1);assert.equal(refreshed,0);assert.equal(state[1],true);
 release();await new Promise(resolve=>setImmediate(resolve));assert.equal(refreshed,1);assert.equal(state[0],false);assert.equal(state[1],false);wait=null;
});
test('failed removals retain the dialog with the server reason and do not change the participant list',async()=>{
 calls=[];failure='Pendaftaran telah berubah';let refreshed=0;
 const {RemoveTryoutRegistration}=component(true);const tree=RemoveTryoutRegistration({...props,onRemoved:()=>{refreshed++;}});
 buttons(tree).find(b=>b.props.className==='button danger-action').props.onClick();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(state[0],true);assert.equal(state[2],failure);assert.equal(refreshed,0);failure=null;
});
