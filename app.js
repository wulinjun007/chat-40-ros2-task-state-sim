/* 任务状态回放台：页面逻辑 */
(function () {
  var S = window.Sim, $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var DATA = S.generate(20261217), FL = { falseDone: '错误完成提示', override: '状态覆盖', duplicate: '重复操作', noRecover: '缺少恢复入口' };
  var st = { scen: '', seq: DATA[0], step: 0, timer: 0 };
  var SZ = {}; S.SCEN.forEach(function (s) { SZ[s.id] = s.zh; });
  $('scen').innerHTML = '<button type="button" class="key" data-s="" aria-pressed="true">全部</button>' + S.SCEN.map(function (s) { return '<button type="button" class="key" data-s="' + s.id + '" aria-pressed="false">' + s.zh + '</button>'; }).join('');
  function list() { return DATA.filter(function (d) { return !st.scen || d.scenario === st.scen; }); }
  function fillSel() { var L = list(); $('seqSel').innerHTML = L.map(function (d) { return '<option value="' + d.seq + '">' + d.seq + ' · ' + SZ[d.scenario] + ' · ' + d.events.length + ' 步</option>'; }).join(''); $('seqN').textContent = L.length + ' 组'; st.seq = L[0]; st.step = 0; render(); }
  function evText(e) { if (!e) return '还没开始。按 ▶ 走第一步。'; return '<b>#' + e.no + '</b> t=' + e.t + 's · ' + esc(e.goal) + '<br>' + S.KZH[e.kind] + (e.status != null ? ' → ' + S.EN[e.status] + '(' + e.status + ') ' + S.ZH[e.status] : '') + (e.pct != null ? ' · 进度 ' + e.pct + '%' : '') + (e.dup ? '<br>（与上一条完全相同）' : '') + '<br>时间戳 ' + e.stamp; }
  function gv(views, truth, kind) {
    var ks = Object.keys(views); if (!ks.length) return '<p class="hint">空闲</p>';
    return ks.map(function (g) { var v = views[g], t = truth.goals[g]; var label = kind === 'truth' ? (truth.conn ? '' : '（界面已断线）') + (t.expired ? '服务端已丢弃该任务' : S.EN[t.status] + ' ' + S.ZH[t.status]) : v.label;
      var acts = kind === 'truth' ? '' : '<div class="acts">' + (v.actions.length ? v.actions.map(function (a) { return '<span' + (/重试|重连|重新下发|查看日志/.test(a) ? ' class="rec"' : '') + '>' + esc(a) + '</span>'; }).join('') : '<span>（无按钮）</span>') + '</div>';
      return '<div class="g"><span class="id">' + esc(g) + '</span><div class="st">' + esc(label) + '</div>' + acts + '</div>'; }).join('');
  }
  function render() {
    var d = st.seq, ev = d.events, N = S.naive(ev), R = S.robust(ev), hn = S.check(ev, N), i = st.step;
    $('stepN').textContent = i + ' / ' + ev.length; $('prev').disabled = i === 0; $('next').disabled = i >= ev.length;
    $('evCard').innerHTML = evText(ev[i - 1]);
    if (i === 0) { $('vTruth').innerHTML = $('vNaive').innerHTML = $('vRobust').innerHTML = '<p class="hint">空闲</p>'; }
    else { var n = N[i - 1], r = R[i - 1]; $('vTruth').innerHTML = gv(r.views, r.truth, 'truth'); $('vNaive').innerHTML = gv(n.views, n.truth) + (n.toasts.length ? '<p class="toast">弹出：' + n.toasts.map(esc).join('、') + '</p>' : ''); $('vRobust').innerHTML = gv(r.views, r.truth) + (r.toasts.length ? '<p class="toast">弹出：' + r.toasts.map(esc).join('、') + '</p>' : ''); }
    var now = Object.keys(FL).filter(function (k) { return hn[k].indexOf(i) > -1; });
    $('flags').innerHTML = i === 0 ? '' : (now.length ? now.map(function (k) { return '<span class="flag">错误写法：' + FL[k] + '</span>'; }).join('') : '<span class="flag ok">这一步两种写法都没问题</span>');
    var rows = S.rows([d]);
    $('evTbl').innerHTML = '<tr><th>#</th><th>时间</th><th>任务</th><th>事件</th><th>ROS2 状态</th><th>界面预期反馈（稳健）</th><th>可执行操作</th><th>判定依据</th></tr>' + rows.map(function (r, k) { var bad = Object.keys(FL).some(function (f) { return hn[f].indexOf(k + 1) > -1; }); return '<tr' + (k + 1 === i ? ' class="cur"' : '') + '><td' + (bad ? ' class="bad" title="错误写法在这一步出问题"' : '') + '>' + r.no + '</td><td>' + r.t + '</td><td>' + esc(r.goal) + '</td><td>' + esc(r.kind) + '</td><td>' + esc(r.status) + '</td><td>' + esc(r.ui) + '</td><td>' + esc(r.actions) + '</td><td>' + esc(r.basis) + '</td></tr>'; }).join('');
  }
  $('scen').addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (!b) return; st.scen = b.dataset.s; document.querySelectorAll('#scen .key').forEach(function (k) { k.setAttribute('aria-pressed', String(k === b)); }); stopPlay(); fillSel(); });
  $('seqSel').onchange = function () { st.seq = DATA.find(function (d) { return d.seq === $('seqSel').value; }); st.step = 0; stopPlay(); render(); };
  $('next').onclick = function () { if (st.step < st.seq.events.length) { st.step++; render(); } };
  $('prev').onclick = function () { if (st.step > 0) { st.step--; render(); } };
  function stopPlay() { if (st.timer) clearInterval(st.timer); st.timer = 0; $('play').textContent = '自动播放'; }
  $('play').onclick = function () { if (st.timer) return stopPlay(); if (st.step >= st.seq.events.length) st.step = 0; $('play').textContent = '停止'; st.timer = setInterval(function () { if (st.step >= st.seq.events.length) return stopPlay(); st.step++; render(); }, 900); };

  // 自己编排
  var B = [], bst = 0;
  $('bStatus').innerHTML = [1, 2, 3, 4, 5, 6].map(function (s) { return '<button type="button" class="key" data-b="status" data-v="' + s + '">' + s + ' ' + S.ZH[s] + '</button>'; }).join('');
  var OTH = [['feedback', '进度反馈'], ['user', '用户取消'], ['net_down', '断线'], ['net_up', '重连'], ['result', '结果返回'], ['repeat', '重复上一条'], ['stale', '晚到的旧消息'], ['expire', '结果过期']];
  $('bOther').innerHTML = OTH.map(function (o) { return '<button type="button" class="key" data-b="' + o[0] + '">' + o[1] + '</button>'; }).join('');
  function lastStatus() { for (var i = B.length - 1; i >= 0; i--) if (B[i].kind === 'status' && !B[i].staleOf) return B[i]; return null; }
  function add(kind, v) {
    var g = 'G-自编', t = Math.round((B.length + 1) * 1.5 * 10) / 10, e;
    if (kind === 'repeat') { if (!B.length) return; e = Object.assign({}, B[B.length - 1], { dup: true }); }
    else if (kind === 'stale') { var ls = lastStatus(); if (!ls) return; e = { kind: 'status', goal: g, status: ls.status === 2 ? 1 : 2, stamp: Math.max(0, ls.stamp - 1), staleOf: true }; }
    else if (kind === 'status') { bst++; e = { kind: 'status', goal: g, status: +v, stamp: bst }; }
    else if (kind === 'result') { var l2 = lastStatus(); e = { kind: 'result', goal: g, status: l2 ? l2.status : 0, stamp: bst }; }
    else if (kind === 'feedback') { e = { kind: 'feedback', goal: g, status: null, stamp: bst, pct: Math.min(95, 10 * (B.length + 1)) }; }
    else if (kind === 'expire') { e = { kind: 'expire', goal: g, status: 0, stamp: bst }; }
    else e = { kind: kind, goal: g, status: null, stamp: bst, act: kind === 'user' ? '取消' : undefined };
    e.t = t; B.push(e); B.forEach(function (x, k) { x.no = k + 1; }); bRender();
  }
  function bRender() {
    if (!B.length) { $('bList').innerHTML = ''; $('bOut').innerHTML = '<p class="hint">先按“待执行”，再按“执行中”……每加一步，这里会重新检查。</p>'; return; }
    var R = S.robust(B), N = S.naive(B), hn = S.check(B, N), hr = S.check(B, R);
    $('bList').innerHTML = B.map(function (e, k) { var n = R[k].note, cls = n === 'invalid' ? ' class="inv"' : ''; return '<li' + cls + '>' + S.KZH[e.kind] + (e.status != null ? ' ' + S.EN[e.status] : '') + (e.dup ? '（重复）' : '') + (e.staleOf ? '（旧时间戳）' : '') + (n === 'invalid' ? ' ← 转移表不允许，服务端会拒绝' : n === 'stale' ? ' ← 已丢弃' : '') + '</li>'; }).join('');
    var inv = R.filter(function (r) { return r.note === 'invalid'; }).length;
    var box = function (h, cls, title) { return '<div class="' + cls + '"><span>' + title + '</span><b>' + Object.keys(FL).filter(function (k) { return h[k].length; }).length + ' 类</b>' + (Object.keys(FL).filter(function (k) { return h[k].length; }).map(function (k) { return FL[k] + '（第 ' + h[k].join('、') + ' 步）'; }).join('<br>') || '没有问题') + '</div>'; };
    var last = R[R.length - 1].views['G-自编'];
    $('bOut').innerHTML = '<div class="res">' + box(hn, 'n', '常见错误写法') + box(hr, 'r', '稳健写法') + '</div><p>稳健写法最后显示：<b>' + esc(last ? last.label : '—') + '</b></p>' + (inv ? '<p class="hint" style="color:#ff8a80">有 ' + inv + ' 步不符合 ROS 2 的状态转移表（例如从“待执行”直接跳到“已成功”），真实服务端不会发出这种序列，界面也不应采信。</p>' : '');
  }
  document.querySelector('#builder').addEventListener('click', function (e) { var b = e.target.closest('[data-b]'); if (b) add(b.dataset.b, b.dataset.v); });
  $('bUndo').onclick = function () { var e = B.pop(); if (e && e.kind === 'status' && !e.staleOf && !e.dup) bst--; bRender(); };
  $('bClear').onclick = function () { B = []; bst = 0; bRender(); };
  $('bLoad').onclick = function () { B = JSON.parse(JSON.stringify(st.seq.events)).map(function (e) { e.goal = e.goal; return e; }); bst = Math.max.apply(null, B.map(function (e) { return e.stamp; })); bRender(); };

  // 统计
  var sm = S.summarize(DATA);
  $('sumBox').innerHTML = '<h3>四类问题出现的序列数（共 100 组）</h3><table class="tbl"><tr><th>问题</th><th>常见错误写法</th><th>稳健写法</th></tr>' + Object.keys(FL).map(function (k) { return '<tr><td>' + FL[k] + '</td><td>' + sm.naive[k] + '</td><td>' + sm.robust[k] + '</td></tr>'; }).join('') + '</table><p class="hint">共 ' + sm.events + ' 条事件。稳健写法为 0 是因为它就是按判定规则写的参照实现；它证明规则能做到，不证明真实界面没有问题。</p>';
  $('scenBox').innerHTML = '<h3>按场景（错误写法）</h3><table class="tbl"><tr><th>场景</th><th>组</th><th>错误完成</th><th>覆盖</th><th>重复</th><th>无恢复</th></tr>' + S.SCEN.map(function (s) { var b = sm.byScenario[s.id]; return '<tr><td>' + s.zh + '</td><td>' + b.n + '</td><td>' + b.falseDone + '</td><td>' + b.override + '</td><td>' + b.duplicate + '</td><td>' + b.noRecover + '</td></tr>'; }).join('') + '</table>';
  var cs = [150, 80, 80, 60, 30, 30, 10].reduce(function (a, b) { return a + b; }, 0), ck = 60 + 40 + 20 + 50;
  $('claimBox').innerHTML = '<h3>对照对话里的数字</h3><p>对话说它生成了 100 组、440 条事件，状态计数为 EXECUTING 150、UNKNOWN 80、ACCEPTED 80、SUCCEEDED 60、CANCELING 30、CANCELED 30、ABORTED 10（来源：用户 Grok 对话，未独立核验）。复算：这 7 个数加起来是 <b>' + cs + '</b>，和 440 一致。四类问题 60 + 40 + 20 + 50 = <b>' + ck + '</b> 组，超过 100，说明一组可以同时算进几类，对话没有说明。附件 Excel 不在导出里，没法打开核对。</p><p>本站数据集是重新生成的：100 组、' + sm.events + ' 条事件，状态计数 ' + Object.keys(sm.byStatus).map(function (k) { return k + ' ' + sm.byStatus[k]; }).join('、') + '（含结果返回里携带的状态）。两边不是同一份数据，数字不能互相印证。</p>';
  function dl(name, txt, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  $('csv').onclick = function () { var t = S.toCSV(S.rows(DATA)); window.__lastCSV = t; dl('ros2-任务状态模拟-100组.csv', '\ufeff' + t, 'text/csv;charset=utf-8'); };
  $('json').onclick = function () { var t = JSON.stringify({ seed: 20261217, note: '纯软件模拟，不是整机安全验证', sequences: DATA }); window.__lastJSON = t; dl('ros2-任务状态模拟-100组.json', t, 'application/json'); };
  window.__sim = { st: st, DATA: DATA, B: function () { return B; } };
  fillSel();
})();
