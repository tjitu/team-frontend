const {test,beforeEach,after}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const {NextRequest}=require('next/server');
function compiler(aliases={}){const cache=new Map();function load(input){
 let file=path.resolve(input);if(!path.extname(file))file+=fs.existsSync(file+'.ts')?'.ts':'.tsx';
 if(cache.has(file))return cache.get(file).exports;const mod=new Module(file,module);mod.paths=Module._nodeModulePaths(process.cwd());cache.set(file,mod);
 mod.require=id=>id in aliases?aliases[id]:id.startsWith('@/')?load('src/'+id.slice(2)):id.startsWith('.')?load(path.resolve(path.dirname(file),id)):require(id);
 mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file);return mod.exports;
}return load;}
const oldFetch=global.fetch,oldUrl=process.env.NEXT_PUBLIC_SUPABASE_URL,oldKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
let mode,backendStatus,calls,localSignouts,memberRole;
const browserClient={auth:{
 getUser:async()=>mode==='invalid'?{data:{user:null},error:{name:'AuthApiError',status:401}}:mode==='network'?{data:{user:null},error:{name:'AuthRetryableFetchError',status:503}}:{data:{user:{id:'fixture-user'}},error:null},
 getSession:async()=>({data:{session:{access_token:'fixture-token'}},error:null}),
 signOut:async options=>{localSignouts.push(options);return{error:null};},
}};
const load=compiler({'@supabase/ssr':{createServerClient:(_url,_key,options)=>({auth:{
 getClaims:async()=>{options.cookies.setAll([{name:'sb-test-auth-token.1',value:'',options:{path:'/',maxAge:0}}]);return{data:mode==='invalid'?null:{claims:{sub:'fixture-user'}}};},
 getSession:async()=>{options.cookies.setAll([{name:'sb-test-auth-token.0',value:'fresh-fixture-cookie',options:{path:'/'}}]);return{data:{session:mode==='missing-session'?null:{access_token:'fixture-token'}}};},
}})}});
const {proxy}=load('src/proxy.ts'),{checkLoginSession,loginErrorMessage}=load('src/lib/login-session.ts');
beforeEach(()=>{mode='valid';backendStatus=200;memberRole='SYSTEM_ADMIN';calls=[];localSignouts=[];
 process.env.NEXT_PUBLIC_SUPABASE_URL='https://test.supabase.co';process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='fixture-public-key';
 global.fetch=async(url,init)=>{calls.push({url:String(url),authorization:new Headers(init?.headers).get('authorization')});
  return Response.json(String(url).endsWith('/agreement')?{required:true}:{role:memberRole},{status:backendStatus});};
});
after(()=>{global.fetch=oldFetch;if(oldUrl===undefined)delete process.env.NEXT_PUBLIC_SUPABASE_URL;else process.env.NEXT_PUBLIC_SUPABASE_URL=oldUrl;if(oldKey===undefined)delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=oldKey;});
function request(route='/',cookie=true){return new NextRequest('http://localhost:3100'+route,{headers:cookie?{cookie:'sb-test-auth-token.0=stale-fixture-cookie'}:{}});}
test('expired-cookie redirect retains Supabase cookie removal and marks the login as expired',async()=>{
 mode='invalid';const response=await proxy(request());assert.equal(response.status,307);
 assert.equal(new URL(response.headers.get('location')).searchParams.get('reason'),'session-expired');
 assert.equal(response.cookies.get('sb-test-auth-token.1').maxAge,0);assert.equal(calls.length,0);
});
test('first-time anonymous navigation gets an ordinary login instead of an expired-session warning',async()=>{
 mode='invalid';const response=await proxy(request('/',false));assert.equal(new URL(response.headers.get('location')).searchParams.get('reason'),null);
});
test('API authorization responses retain expired cookies instead of redirecting JSON consumers',async()=>{
 mode='invalid';let response=await proxy(request('/api/team/members'));assert.equal(response.status,401);assert.equal(response.cookies.get('sb-test-auth-token.1').maxAge,0);
 mode='missing-session';response=await proxy(request('/api/private'));assert.equal(response.status,401);assert.equal(response.headers.get('location'),null);
 assert.equal(response.cookies.get('sb-test-auth-token.1').maxAge,0);assert.equal(response.cookies.get('sb-test-auth-token.0').value,'fresh-fixture-cookie');
});
test('membership rejection keeps refreshed cookies and a visible login error',async()=>{
 backendStatus=403;const response=await proxy(request());const location=new URL(response.headers.get('location'));
 assert.equal(location.searchParams.get('error'),'account-access');assert.ok(loginErrorMessage(location.searchParams.get('error')));
 assert.equal(response.cookies.get('sb-test-auth-token.1').maxAge,0);assert.equal(response.cookies.get('sb-test-auth-token.0').value,'fresh-fixture-cookie');
});
test('temporary Team outages do not redirect a valid session back to login',async()=>{
 backendStatus=503;const response=await proxy(request());assert.equal(response.status,503);assert.equal(response.headers.get('location'),null);
});
test('valid administrators still pass and affiliates retain the agreement gate',async()=>{
 assert.equal((await proxy(request())).status,200);memberRole='AFFILIATOR';
 const response=await proxy(request());assert.equal(new URL(response.headers.get('location')).pathname,'/affiliate/agreement');
});
test('invalid cached browser sessions are checked with Auth and cleared only locally',async()=>{
 mode='invalid';const result=await checkLoginSession(browserClient);assert.equal(result.canRedirect,false);assert.match(result.message,/expired/);
 assert.deepEqual(localSignouts,[{scope:'local'}]);assert.equal(calls.length,0);
});
test('a cached Supabase session is insufficient when the Team API rejects it',async()=>{
 for(const status of [401,403,404]){backendStatus=status;const result=await checkLoginSession(browserClient);assert.equal(result.canRedirect,false);assert.ok(result.message);}
 assert.deepEqual(localSignouts,[]);
});
test('validated browser sessions resume only after Team accepts the token',async()=>{
 assert.deepEqual(await checkLoginSession(browserClient),{canRedirect:true});assert.equal(calls[0].authorization,'Bearer fixture-token');
});
test('temporary Auth and Team outages do not clear valid browser sessions',async()=>{
 mode='network';await assert.rejects(checkLoginSession(browserClient),/temporarily unavailable/);assert.deepEqual(localSignouts,[]);
 mode='valid';backendStatus=503;await assert.rejects(checkLoginSession(browserClient),/temporarily unavailable/);assert.deepEqual(localSignouts,[]);
});
test('login route exposes access-denied and expired-session notices instead of silently auto-resuming',async()=>{
 const page=compiler({'@/components/login-form':{LoginForm:()=>null}})('src/app/login/page.tsx').default;
 for(const error of ['account-access','Account access unavailable'])assert.ok((await page({searchParams:Promise.resolve({error})})).props.initialError);
 assert.match((await page({searchParams:Promise.resolve({reason:'session-expired'})})).props.initialNotice,/expired/);
});
