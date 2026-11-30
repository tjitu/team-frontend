const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript');
function load(name) {
  const file = path.resolve(`src/components/registration-growth/${name}.ts`), mod = new Module(file, module);
  mod.paths = Module._nodeModulePaths(process.cwd());
  mod.require = id => id === './types' ? load('types') : require(id);
  mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, file);
  return mod.exports;
}
const { isBulkReviewReady, submitBulkApprovals } = load('growth-bulk-review');
const config = { items: { follow: { enabled: true, required: true }, likeTag: { enabled: true, required: true }, repost: { enabled: false }, community: { enabled: true } } };
function entry(id, checks = {}) { return { id, checks, registration: { id, version: 7, status: 'PENDING_VERIFICATION', configSnapshot: config } }; }

test('bulk approval requires each participant independent mandatory checks', async () => {
  assert.equal(isBulkReviewReady(entry('a', { follow: true })), false);
  assert.equal(isBulkReviewReady(entry('a', { follow: true, like: true, tag: true })), true);
  assert.equal(isBulkReviewReady({ id: 'unloaded', checks: {} }), false);
  const decided = entry('decided', { follow: true, like: true, tag: true }); decided.registration.status = 'APPROVED';
  assert.equal(isBulkReviewReady(decided), false);
  let saves = 0;
  await submitBulkApprovals([entry('a', { follow: true, like: true, tag: true }), entry('b')], async () => { saves++; }, () => {});
  assert.equal(saves, 0);
});

test('mixed save results report each failure and allow retrying only failed participants', async () => {
  const entries = ['a', 'b', 'c'].map(id => entry(id, { follow: true, like: true, tag: true }));
  const calls = [], results = [];
  await submitBulkApprovals(entries, async item => {
    calls.push([item.id, item.registration.version, item.checks]);
    if (item.id === 'b') throw new Error('Version conflict');
  }, (id, error) => results.push({ id, error }));
  assert.deepEqual(results, [{ id: 'a', error: undefined }, { id: 'b', error: 'Version conflict' }, { id: 'c', error: undefined }]);
  assert.ok(calls.every(call => call[1] === 7 && call[2].like === true && call[2].tag === true));
  const failed = entries.filter(item => results.some(result => result.id === item.id && result.error));
  await submitBulkApprovals(failed, async item => { calls.push([item.id]); }, () => {});
  assert.deepEqual(calls.map(call => call[0]), ['a', 'b', 'c', 'b']);
});
