const S = require('./lib/sim.js'); const sm = S.summarize(S.generate(20261217));
const ZH = { falseDone: '错误完成提示', override: '状态覆盖', duplicate: '重复操作', noRecover: '缺少恢复入口' };
const a = '| 问题 | 常见错误写法 | 稳健写法 |\n|---|---|---|\n' + Object.keys(ZH).map(k => '| ' + ZH[k] + ' | ' + sm.naive[k] + ' | ' + sm.robust[k] + ' |').join('\n');
const b = '| 场景 | 组 | 错误完成 | 覆盖 | 重复 | 无恢复 |\n|---|---|---|---|---|---|\n' + S.SCEN.map(s => { const x = sm.byScenario[s.id]; return '| ' + s.zh + ' | ' + x.n + ' | ' + x.falseDone + ' | ' + x.override + ' | ' + x.duplicate + ' | ' + x.noRecover + ' |'; }).join('\n');
module.exports = { STATS: a + '\n\n按场景（常见错误写法）：\n\n' + b + '\n\n事件类型：' + Object.keys(sm.byKind).map(k => k + ' ' + sm.byKind[k]).join('、') + '。' };
