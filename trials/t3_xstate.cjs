// XState v5：用同一转移表建机器，重放引擎接受的状态事件，比对每个任务的最终状态
const X = require(require.resolve('xstate', { paths: [process.env.NODE_DIR || '/workspace/chat-sites/_w3940/node'] })); const S = require('../lib/sim.js'); const fs = require('fs');
const m = X.createMachine({ id: 'goal', initial: 'NONE', states: {
  NONE: { on: { send_goal: 'ACCEPTED' } }, ACCEPTED: { on: { execute: 'EXECUTING', cancel_goal: 'CANCELING' } },
  EXECUTING: { on: { cancel_goal: 'CANCELING', succeed: 'SUCCEEDED', abort: 'ABORTED' } },
  CANCELING: { on: { succeed: 'SUCCEEDED', abort: 'ABORTED', canceled: 'CANCELED' } },
  SUCCEEDED: { type: 'final' }, CANCELED: { type: 'final' }, ABORTED: { type: 'final' } } });
const EVT = { 1: 'send_goal', 2: 'execute', 3: 'cancel_goal', 4: 'succeed', 5: 'canceled', 6: 'abort' };
const t0 = Date.now(), d = S.generate(20261217); let goals = 0, same = 0, diff = [];
for (const q of d) { const R = S.robust(q.events), actors = {};
  q.events.forEach((e, i) => { if (e.kind !== 'status' || R[i].note !== 'ok') return; const a = actors[e.goal] || (actors[e.goal] = X.createActor(m).start()); if (a.getSnapshot().value !== S.EN[e.status]) a.send({ type: EVT[e.status] }); });
  const fin = R[R.length - 1].truth.goals;
  for (const g in fin) { goals++; const xv = actors[g] ? actors[g].getSnapshot().value : 'NONE'; if (xv === S.EN[fin[g].status]) same++; else diff.push([q.seq, g, xv, S.EN[fin[g].status]]); } }
const out = { tool: 'xstate ' + JSON.parse(require('fs').readFileSync((process.env.NODE_DIR || '/workspace/chat-sites/_w3940/node') + '/node_modules/xstate/package.json', 'utf8')).version, goals, same, diff: diff.slice(0, 5), ms: Date.now() - t0 };
out.pass = same === goals; out.status = out.pass ? '实测通过' : '实测受限';
fs.writeFileSync(__dirname + '/t3_result.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
