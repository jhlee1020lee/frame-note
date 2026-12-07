import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const window = {FRAME_BANK:{works:[{title:'기생충'},{title:'무빙'}]}};
const sharedScripts=['slots','progress'].map(file=>readFileSync(new URL('../dist/'+file+'.js',import.meta.url),'utf8'));
runInNewContext(sharedScripts.join('\n'), {window});
const progress = window.FrameProgress;
const session = (title, id) => ({title, token:'session'+id, ids:[id,id+1], index:1,
  entries:{[id+1]:{text:'작성 중'}}, finished:false});

test('a legacy exercise keeps its order, position and draft after switching works and syncing', () => {
  const original = session('기생충',314);
  const state = {session:original, sessionAt:7, records:{}};
  progress.activate(state, session('무빙',386));
  state.sessionAt = 8;
  const otherDevice = progress.merge(null, JSON.parse(JSON.stringify(state)));
  const saved = otherDevice.paused['work:기생충'].session;
  assert.deepEqual(saved, original);
  progress.activate(otherDevice, saved);
  assert.equal(otherDevice.session.index, 1);
  assert.equal(otherDevice.session.entries[315].text, '작성 중');
  assert.equal(otherDevice.paused['work:무빙'].session.ids[0],386);
});

test('a completed exercise stays complete when another device still has an old checkpoint', () => {
  const film = session('기생충',314);
  const stale = {session:session('무빙',386),sessionAt:10,records:{},paused:{'work:기생충':{at:6,session:film}}};
  const current = {session:{...film,finished:true},sessionAt:12,records:{}};
  const result = progress.merge(stale,current);
  assert.equal(result.session.finished,true);
  const saved = progress.available(result);
  assert.equal(saved.length,1);
  assert.equal(saved[0][1].session.title,'무빙');
  progress.activate(result,saved[0][1].session);
  assert.equal(result.paused['work:기생충'].session,null);
});

test('a quick lookup and a work exercise do not replace one another', () => {
  const state={session:session('기생충',314),sessionAt:10,records:{}};
  progress.activate(state,{...session('기생충 315번',315),ids:[315],index:0});
  assert.equal(progress.slot(state.session),'question:315');
  assert.equal(state.paused['work:기생충'].session.index,1);
});

test('wrong-answer practice keeps separate checkpoints for each work, the full notebook and regular practice', () => {
  const state={session:null,sessionAt:12,records:{}};
  for(const title of ['기생충','오답노트 복습','기생충 오답 복습','무빙 오답 복습']){
    progress.activate(state,session(title,314));
  }
  const restored=progress.available(progress.merge(null,JSON.parse(JSON.stringify(state))));
  assert.deepEqual(Array.from(restored, ([key]) => key).sort(),
    ['review','work:기생충','work:기생충 오답 복습','work:무빙 오답 복습']);
});
