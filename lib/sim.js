/* 机器人任务状态模拟引擎（原创，MIT）。纯软件模拟，不连接任何设备。浏览器与 Node 通用。
   状态编号与转移表来自 ros2/rcl_interfaces action_msgs/msg/GoalStatus.msg 与 ros2/rcl goal_state_machine.c。 */
(function (root) {
  var ZH = { 0: '未知', 1: '待执行', 2: '执行中', 3: '取消中', 4: '已成功', 5: '已取消', 6: '失败' };
  var EN = { 0: 'UNKNOWN', 1: 'ACCEPTED', 2: 'EXECUTING', 3: 'CANCELING', 4: 'SUCCEEDED', 5: 'CANCELED', 6: 'ABORTED' };
  var TRANS = { 1: { execute: 2, cancel_goal: 3 }, 2: { cancel_goal: 3, succeed: 4, abort: 6 }, 3: { succeed: 4, abort: 6, canceled: 5 } };
  var TERMINAL = { 4: 1, 5: 1, 6: 1 };
  var RECOVER = ['重试', '重连', '重新下发', '查看日志'];
  function canGo(from, to) { if (from == null) return to === 1; if (from === to) return true; var t = TRANS[from]; if (!t) return false; for (var k in t) if (t[k] === to) return true; return false; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var SCEN = [
    { id: 'ok', zh: '正常完成' }, { id: 'cancel', zh: '执行中取消' }, { id: 'race', zh: '取消晚了一步（仍成功）' }, { id: 'abort', zh: '执行失败' },
    { id: 'net', zh: '断线后重连' }, { id: 'dup', zh: '重复反馈' }, { id: 'stale', zh: '过时消息晚到' }, { id: 'expire', zh: '结果过期' },
    { id: 'pending', zh: '待执行时取消' }, { id: 'multi', zh: '两个任务并行' }
  ];
  // 生成一组事件：kind = status | feedback | result | user | net_down | net_up | expire
  function build(sc, n, R) {
    var g = 'G' + String(n).padStart(3, '0'), ev = [], t = 0, st = 0;
    function step() { t = Math.round((t + 0.4 + R() * 2.2) * 10) / 10; st++; return t; }
    function S(s, goal, stamp) { ev.push({ kind: 'status', goal: goal || g, status: s, t: step(), stamp: stamp != null ? stamp : st }); }
    function F(goal) { var p = Math.min(95, Math.round(20 + R() * 70)); ev.push({ kind: 'feedback', goal: goal || g, status: null, t: step(), stamp: st, pct: p }); }
    function Rz(s, goal) { ev.push({ kind: 'result', goal: goal || g, status: s, t: step(), stamp: st }); }
    function U(goal) { ev.push({ kind: 'user', goal: goal || g, status: null, t: step(), stamp: st, act: '取消' }); }
    function N(k) { ev.push({ kind: k, goal: g, status: null, t: step(), stamp: st }); }
    var fb = 1 + Math.floor(R() * 2), i;
    if (sc === 'ok') { S(1); S(2); for (i = 0; i < fb; i++) F(); S(4); Rz(4); }
    else if (sc === 'cancel') { S(1); S(2); F(); U(); S(3); S(5); Rz(5); }
    else if (sc === 'race') { S(1); S(2); F(); U(); S(3); S(4); Rz(4); }
    else if (sc === 'abort') { S(1); S(2); for (i = 0; i < fb; i++) F(); S(6); Rz(6); }
    else if (sc === 'net') { S(1); S(2); F(); N('net_down'); N('net_up'); var fin = R() < 0.5 ? 4 : 2; S(fin); if (fin === 4) Rz(4); else { F(); S(4); Rz(4); } }
    else if (sc === 'dup') { S(1); S(2); F(); var last = ev[ev.length - 1]; ev.push({ kind: 'feedback', goal: g, status: null, t: step(), stamp: last.stamp, pct: last.pct, dup: true }); S(4); var s4 = ev[ev.length - 1]; ev.push({ kind: 'status', goal: g, status: 4, t: step(), stamp: s4.stamp, dup: true }); Rz(4); }
    else if (sc === 'stale') { S(1); S(2); var old = st; F(); var fin2 = R() < 0.5 ? 4 : 5; if (fin2 === 5) { U(); S(3); } S(fin2); Rz(fin2); S(2, g, old); }
    else if (sc === 'expire') { S(1); S(2); F(); N('net_down'); N('net_up'); ev.push({ kind: 'expire', goal: g, status: 0, t: step(), stamp: st }); }
    else if (sc === 'pending') { S(1); U(); S(3); S(5); Rz(5); }
    else if (sc === 'multi') { var a = g + 'a', b = g + 'b'; S(1, a); S(1, b); S(2, a); S(2, b); F(b); S(6, a); S(4, b); Rz(4, b); }
    ev.forEach(function (e, k) { e.no = k + 1; });
    return ev;
  }
  function generate(seed) {
    var R = rng(seed == null ? 20261217 : seed), out = [];
    for (var n = 1; n <= 100; n++) { var sc = SCEN[(n - 1) % 10].id; out.push({ seq: 'S' + String(n).padStart(3, '0'), scenario: sc, events: build(sc, n, R) }); }
    return out;
  }
  // 真实状态（服务端视角）：按时间戳与转移表接受或拒绝
  function truthStep(T, e) {
    var g = T.goals[e.goal] || (T.goals[e.goal] = { status: null, stamp: -1, via: '' }), note = '';
    if (e.kind === 'net_down') { T.conn = false; note = 'net'; }
    else if (e.kind === 'net_up') { T.conn = true; note = 'net'; }
    else if (e.kind === 'expire') { g.expired = true; note = 'expire'; }
    else if (e.kind === 'user') { g.cancelAsked = true; }
    else if (e.kind === 'status' || e.kind === 'result') {
      if (e.stamp < g.stamp) note = 'stale';
      else if (e.status === g.status && (e.stamp === g.stamp || e.kind === 'result')) note = e.kind === 'result' ? 'result' : 'dup';
      else if (!canGo(g.status, e.status)) note = 'invalid';
      else { g.status = e.status; g.stamp = e.stamp; note = 'ok'; }
    } else if (e.kind === 'feedback') { note = e.dup ? 'dup' : 'ok'; }
    return note;
  }
  function viewOf(T, gid, kind) {
    var g = T.goals[gid];
    if (!T.conn) return { label: '连接中断，状态未知（最后已知：' + ZH[g.status] + '）', shown: null, actions: ['重连'] };
    if (g.expired) return { label: '结果已过期，无法确认任务是否完成', shown: null, actions: ['查看日志', '重新下发'] };
    var s = g.status, A = { 1: ['取消'], 2: ['取消'], 3: [], 4: ['确认'], 5: ['重新下发'], 6: ['重试', '查看日志'] }[s] || [];
    var L = { 1: '待执行', 2: '执行中', 3: '取消中…（取消按钮已禁用）', 4: g.cancelAsked ? '已完成（取消未生效）' : '已完成', 5: '已取消', 6: '执行失败' }[s] || '未知';
    return { label: L, shown: s, actions: A };
  }
  // 稳健界面：完全按真实状态显示；状态变化才提示
  function robust(events) {
    var T = { conn: true, goals: {} }, toasted = {}, out = [];
    events.forEach(function (e) {
      var note = truthStep(T, e), views = {}, toasts = [];
      Object.keys(T.goals).forEach(function (gid) { views[gid] = viewOf(T, gid); });
      if (note === 'ok' && e.kind === 'status') { var k = e.goal + ':' + e.status; if (!toasted[k]) { toasted[k] = 1; toasts.push(e.goal + ' ' + ZH[e.status]); } }
      out.push({ note: note, views: views, toasts: toasts, truth: snapshot(T) });
    });
    return out;
  }
  // 朴素界面：常见错误写法——收到什么显示什么，结果一到就说完成，只有一个任务槽
  function naive(events) {
    var T = { conn: true, goals: {} }, slot = null, cur = { label: '空闲', shown: null, actions: [] }, out = [];
    events.forEach(function (e) {
      var note = truthStep(T, e), toasts = [];
      if (!slot && e.goal) slot = e.goal;
      if (e.kind === 'status') { cur = { label: ZH[e.status], shown: e.status, actions: TERMINAL[e.status] ? ['确定'] : ['取消'] }; toasts.push(ZH[e.status]); }
      else if (e.kind === 'result') { cur = { label: '任务完成', shown: e.status, actions: ['确定'] }; toasts.push('任务完成'); }
      else if (e.kind === 'feedback') { toasts.push('进度 ' + e.pct + '%'); }
      var views = {}; Object.keys(T.goals).forEach(function (gid) { views[gid] = gid === slot ? cur : { label: '（未显示）', shown: undefined, actions: [] }; });
      out.push({ note: note, views: views, toasts: toasts, truth: snapshot(T) });
    });
    return out;
  }
  function snapshot(T) { var o = { conn: T.conn, goals: {} }; for (var k in T.goals) o.goals[k] = { status: T.goals[k].status, expired: !!T.goals[k].expired }; return o; }
  // 四类问题判定
  function check(events, steps) {
    var hit = { falseDone: [], override: [], duplicate: [], noRecover: [] }, seen = {};
    steps.forEach(function (s, i) {
      var tr = s.truth;
      Object.keys(s.views).forEach(function (gid) {
        var v = s.views[gid], g = tr.goals[gid], known = tr.conn && !g.expired;
        if (/完成/.test(v.label) && !/未知|过期|无法确认/.test(v.label) && !(known && g.status === 4)) hit.falseDone.push(i + 1);
        if (known && v.shown !== undefined && v.shown !== null && v.shown !== g.status) hit.override.push(i + 1);
        if (known && v.shown === undefined && g.status != null) hit.override.push(i + 1);
        if (known && g.status === 3 && v.actions.indexOf('取消') > -1) hit.duplicate.push(i + 1);
        var needR = !tr.conn || g.expired || (known && (g.status === 5 || g.status === 6));
        if (needR && !v.actions.some(function (a) { return RECOVER.indexOf(a) > -1; })) hit.noRecover.push(i + 1);
      });
      s.toasts.forEach(function (t) { var k = t; if (seen[k] && (events[i].dup || events[i].kind === 'result' || s.note === 'stale' || s.note === 'dup')) hit.duplicate.push(i + 1); seen[k] = 1; });
    });
    for (var k in hit) hit[k] = hit[k].filter(function (x, j, a) { return a.indexOf(x) === j; });
    return hit;
  }
  function summarize(data) {
    var types = ['falseDone', 'override', 'duplicate', 'noRecover'], res = { naive: {}, robust: {}, events: 0, byStatus: {}, byKind: {}, byScenario: {} };
    types.forEach(function (t) { res.naive[t] = 0; res.robust[t] = 0; });
    data.forEach(function (d) {
      res.events += d.events.length;
      d.events.forEach(function (e) { res.byKind[e.kind] = (res.byKind[e.kind] || 0) + 1; if (e.status != null) res.byStatus[EN[e.status]] = (res.byStatus[EN[e.status]] || 0) + 1; });
      var hn = check(d.events, naive(d.events)), hr = check(d.events, robust(d.events)), b = res.byScenario[d.scenario] || (res.byScenario[d.scenario] = { n: 0, falseDone: 0, override: 0, duplicate: 0, noRecover: 0 }); b.n++;
      types.forEach(function (t) { if (hn[t].length) { res.naive[t]++; b[t]++; } if (hr[t].length) res.robust[t]++; });
    });
    return res;
  }
  // 数据集行：对话要求的字段
  var KZH = { status: '状态更新', feedback: '进度反馈', result: '结果返回', user: '用户操作', net_down: '断线', net_up: '重连', expire: '结果过期' };
  function rows(data) {
    var out = [];
    data.forEach(function (d) {
      var R = robust(d.events);
      d.events.forEach(function (e, i) {
        var v = R[i].views[e.goal] || { label: '', actions: [] }, n = R[i].note;
        var basis = { stale: '时间戳早于已接受的状态 → 丢弃，不得覆盖', dup: '与上一条相同 → 不重复提示', invalid: '不在转移表内 → 拒绝', net: '连接变化 → 状态未知，必须给重连入口', expire: '服务端已丢弃结果 → 不得显示完成，给日志/重新下发入口', result: '结果状态与已显示状态一致 → 不重复提示' }[n] ||
          (e.status === 4 ? '只有 SUCCEEDED 才能显示完成' : e.status === 5 || e.status === 6 ? '终止态必须给恢复入口' : e.status === 3 ? '取消中禁用取消按钮，防止重复操作' : e.kind === 'user' ? '取消请求发出后等待服务端确认' : '按状态显示');
        out.push({ seq: d.seq, scenario: d.scenario, no: e.no, goal: e.goal, t: e.t, kind: KZH[e.kind], status: e.status == null ? '' : EN[e.status] + '(' + e.status + ')', ui: v.label, actions: v.actions.join('/') || '（无）', basis: basis });
      });
    });
    return out;
  }
  function toCSV(rs) { var h = ['序列编号', '场景', '事件编号', '任务编号', '时间(秒)', '事件类型', 'ROS2状态', '界面预期反馈', '用户可执行操作', '错误判定依据'], k = ['seq', 'scenario', 'no', 'goal', 't', 'kind', 'status', 'ui', 'actions', 'basis']; var e = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; }; return [h.join(',')].concat(rs.map(function (r) { return k.map(function (x) { return e(r[x]); }).join(','); })).join('\n'); }
  var api = { ZH: ZH, EN: EN, TRANS: TRANS, SCEN: SCEN, KZH: KZH, canGo: canGo, generate: generate, robust: robust, naive: naive, check: check, summarize: summarize, rows: rows, toCSV: toCSV, truthStep: truthStep };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(typeof self !== 'undefined' ? self : this);
