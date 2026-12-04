import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import test from 'node:test';

test('two old tabs can switch works before the first exercise has a slot', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'frame-progress-'));
  t.after(() => rmSync(dir, {force:true, recursive:true}));
  const workerFile = join(dir, 'worker.mjs');
  execFileSync(process.execPath, [fileURLToPath(new URL('../server/build.mjs', import.meta.url)), workerFile]);
  const {default:worker} = await import(pathToFileURL(workerFile).href);
  let saved = null;
  let revision = 0;
  const env = {BUCKET:{
    get: async () => saved && {etag:String(revision), json:async () => JSON.parse(saved)},
    put: async (_key, body) => {saved = body; return {etag:String(++revision)};}
  }};
  const write = (state, revision) => worker.fetch(new Request('https://example.test/progress', {
    method:'POST', body:JSON.stringify({profile:'a'.repeat(64), action:'write', state, revision})
  }), env);
  const first = {token:'old-film', title:'기생충', ids:[314,315], index:1,
    entries:{315:{text:'작성 중인 답'}}, finished:false};
  const second = {token:'another-film', title:'무빙', ids:[943], index:0, entries:{}, finished:false};
  assert.equal((await write({session:first, sessionAt:10, records:{}}, null)).status, 200);
  assert.equal((await write({session:second, sessionAt:20, records:{}}, '1')).status, 200);
  const result = JSON.parse(saved);
  assert.deepEqual(result.paused['work:기생충'], {at:10, session:first});
  assert.deepEqual(result.session, second);
});
