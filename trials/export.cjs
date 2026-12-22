// 导出 100 组序列与引擎判定，供 Python 试跑使用
const fs = require('fs'), path = require('path'), S = require('../lib/sim.js');
const d = S.generate(20261217); fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
const notes = d.map(x => S.robust(x.events).map(r => r.note));
const finals = d.map(x => { const R = S.robust(x.events); const t = R[R.length - 1].truth.goals; const o = {}; for (const k in t) o[k] = t[k].status; return o; });
fs.writeFileSync(path.join(__dirname, 'out/dataset.json'), JSON.stringify({ seed: 20261217, sequences: d, notes, finals }));
console.log('exported', d.length);
