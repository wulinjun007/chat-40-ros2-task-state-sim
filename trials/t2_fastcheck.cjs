// fast-check：随机生成事件序列，验证稳健写法四类问题恒为 0，并让错误写法给出最小反例
const fc = require(require.resolve('fast-check', { paths: [process.env.NODE_DIR || '/workspace/chat-sites/_w3940/node'] })); const S = require('../lib/sim.js'); const fs = require('fs');
const ev = fc.oneof(
  fc.record({ kind: fc.constant('status'), status: fc.integer({ min: 1, max: 6 }), stampD: fc.integer({ min: -1, max: 2 }) }),
  fc.record({ kind: fc.constantFrom('feedback', 'user', 'net_down', 'net_up', 'result', 'expire') }));
const seqArb = fc.array(ev, { minLength: 1, maxLength: 12 }).map(a => { let st = 0; return a.map((x, i) => { const e = { kind: x.kind, goal: 'G', no: i + 1, t: i + 1, status: null, stamp: st, pct: 50 }; if (x.kind === 'status') { st = Math.max(0, st + x.stampD); e.stamp = st; e.status = x.status; } if (x.kind === 'expire') e.status = 0; if (x.kind === 'result') e.status = 4; return e; }); });
const clean = h => Object.values(h).every(v => v.length === 0);
// fast-check 5 只导出 assert，并返回 Promise：失败时 reject；用 lastFail 记下收缩后的最小反例
let lastFail = null;
const run = async (pred, n) => { lastFail = null; try { await fc.assert(fc.property(seqArb, s => { const ok = pred(s); if (!ok) lastFail = s; return ok; }), { numRuns: n, seed: 20261217 }); return { failed: false, numRuns: n, counterexample: null }; } catch (e) { return { failed: true, numRuns: n, counterexample: [lastFail] }; } };
(async () => {
const t0 = Date.now(), out = { tool: 'fast-check ' + JSON.parse(require('fs').readFileSync((process.env.NODE_DIR || '/workspace/chat-sites/_w3940/node') + '/node_modules/fast-check/package.json', 'utf8')).version };
const r1 = await run(s => clean(S.check(s, S.robust(s))), 3000);
out.robustRuns = r1.numRuns; out.robustFailed = r1.failed; out.robustCounterexample = r1.failed ? r1.counterexample : null;
const r2 = await run(s => clean(S.check(s, S.naive(s))), 3000);
out.naiveFailed = r2.failed; out.naiveShrunk = r2.failed ? r2.counterexample[0].map(e => e.kind + (e.status != null ? ':' + e.status : '')) : null;
out.naiveHits = r2.failed ? S.check(r2.counterexample[0], S.naive(r2.counterexample[0])) : null;
const r3 = await run(s => { const T = { conn: true, goals: {} }; let prev = null; for (const e of s) { const n = S.truthStep(T, e); const cur = T.goals.G ? T.goals.G.status : null; if (n === 'ok' && e.kind === 'status' && !S.canGo(prev, cur)) return false; prev = cur; } return true; }, 3000);
out.truthTableRuns = r3.numRuns; out.truthTableFailed = r3.failed;
out.ms = Date.now() - t0; out.pass = !r1.failed && r2.failed && !r3.failed; out.status = out.pass ? '实测通过' : '实测受限';
fs.writeFileSync(__dirname + '/t2_result.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
})();
