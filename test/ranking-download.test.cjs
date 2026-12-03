const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript');

function loadModule(file, aliases) {
  file = path.resolve(file);
  const mod = new Module(file, module);
  mod.paths = Module._nodeModulePaths(process.cwd());
  mod.require = id => id in aliases ? aliases[id] : require(id);
  mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, file);
  return mod.exports;
}
function apiHarness() {
  return loadModule('src/lib/api.ts', {
    '@/lib/supabase/client': { createSupabaseBrowserClient: () => ({ auth: { getSession: async () => ({ data: { session: {
      access_token: 'fixture-token', expires_at: Date.now() / 1000 + 600,
    } } }) } }) },
    '@/lib/session': { isSessionExpiredDueToInactivity: () => false, recordActivity() {}, performInactivityLogout() {} },
    './api-types': {},
  });
}

test('binary requests keep authenticated no-store transport; JSON calls and backend errors still work', async t => {
  const transport = apiHarness();
  const calls = [];
  t.mock.method(global, 'fetch', async (url, init) => {
    calls.push(init);
    if (url.endsWith('/error')) return Response.json({ message: 'Hasil belum dirilis' }, { status: 400 });
    if (url.endsWith('/private')) return new Response(null, { status: 401 });
    return url.endsWith('/json') ? Response.json({ ok: true }) : new Response('zip', { headers: { 'content-type': 'application/zip' } });
  });
  assert.equal(await (await transport.requestResponse('/zip')).text(), 'zip');
  assert.deepEqual(await transport.api.get('/json'), { ok: true });
  await assert.rejects(transport.requestResponse('/error'), /Hasil belum dirilis/);
  await assert.rejects(transport.requestResponse('/private'), /SESSION_EXPIRED/);
  assert.ok(calls.every(call => call.cache === 'no-store' && call.headers.Authorization === 'Bearer fixture-token'));
});

test('download creates the ZIP file and releases its browser URL; failed responses never create a download', async t => {
  const anchors = [], revoked = [];
  let mode = 'zip', clicks = 0, removed = 0, cleanup;
  const download = loadModule('src/lib/api-download.ts', { './api': { requestResponse: async () => {
    if (mode === 'error') throw Error('Highlight nonaktif');
    return new Response('payload', { headers: { 'content-type': mode === 'zip' ? 'application/zip' : 'text/html' } });
  } } });
  global.document = { createElement: () => ({ click: () => clicks++, remove: () => removed++ }),
    body: { appendChild: anchor => anchors.push(anchor) } };
  global.window = { setTimeout: fn => { cleanup = fn; } };
  t.after(() => { delete global.document; delete global.window; });
  t.mock.method(URL, 'createObjectURL', () => 'blob:fixture');
  t.mock.method(URL, 'revokeObjectURL', url => revoked.push(url));
  await download.downloadApiFile('/export', 'top-ranking-SNBT.zip');
  assert.equal(anchors[0].download, 'top-ranking-SNBT.zip');
  assert.equal(anchors[0].href, 'blob:fixture');
  assert.equal(clicks, 1); assert.equal(removed, 1);
  cleanup(); assert.deepEqual(revoked, ['blob:fixture']);
  mode = 'html'; await assert.rejects(download.downloadApiFile('/export', 'a.zip'), /ZIP tidak tersedia/);
  mode = 'error'; await assert.rejects(download.downloadApiFile('/export', 'a.zip'), /Highlight nonaktif/);
  assert.equal(anchors.length, 1);
});
