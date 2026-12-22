// node tests/ui.cjs <url> [out.json]  交互测试（需持 /tmp/sidebiz-browser.lock）
const { chromium } = require('/workspace/chat-sites/_w0506/node_modules/playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const url = process.argv[2], outF = process.argv[3] || path.join(__dirname, 'ui_result.json');
  const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-linux64/chrome-headless-shell' });
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [], out = []; let pass = 0;
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ok = (c, n) => { out.push((c ? 'PASS ' : 'FAIL ') + n); if (c) pass++; };
  await p.goto(url, { waitUntil: 'networkidle' });
  ok(await p.locator('#scen button, #scen .key').count() === 11, '场景按钮 11 个（全部 + 10 种）');
  ok(await p.locator('#seqSel option').count() === 100, '序列下拉 100 组');
  ok((await p.textContent('#stepN')).replace(/\s/g, '') === '0/5', '初始 0 / 5');
  await p.click('#next'); ok((await p.textContent('#stepN')).replace(/\s/g, '') === '1/5', '下一步 → 1 / 5');
  ok(!/空闲/.test(await p.textContent('#vTruth')), '走一步后真实状态不再是空闲');
  for (let i = 0; i < 4; i++) await p.click('#next');
  ok((await p.textContent('#stepN')).replace(/\s/g, '') === '5/5' && await p.isDisabled('#next'), '到最后一步后下一步禁用');
  await p.click('#prev'); ok((await p.textContent('#stepN')).replace(/\s/g, '') === '4/5', '上一步 → 4 / 5');
  const scenBtn = p.locator('#scen button', { hasText: '执行中取消' }).first();
  await scenBtn.click();
  ok(await p.locator('#seqSel option').count() === 10, '选“执行中取消” → 10 组');
  const n = (await p.textContent('#seqSel option')).match(/(\d+) 步/);
  for (let i = 0; i < +n[1]; i++) await p.click('#next');
  const flags = await p.textContent('#flags');
  ok(/错误完成|覆盖|重复|恢复/.test(flags), '取消场景走完 → 标出问题：' + flags.trim().slice(0, 40));
  await p.locator('#scen button', { hasText: '全部' }).first().click();
  ok(await p.locator('#seqSel option').count() === 100, '回到全部 → 100 组');
  // 自动播放
  await p.click('#play'); await p.waitForTimeout(2500);
  ok(!/^0 \//.test((await p.textContent('#stepN')).trim()), '自动播放会往前走（' + (await p.textContent('#stepN')).trim() + '）');
  const pl = await p.textContent('#play'); if (/暂停|停止/.test(pl)) await p.click('#play');
  // 编排
  ok(!(await p.locator('#bList').isVisible()), '编排列表为空时不显示空框');
  await p.click('#bStatus button >> nth=0'); await p.click('#bStatus button >> nth=1');
  ok(await p.locator('#bList li').count() === 2, '编排加入 2 步');
  await p.click('#bUndo'); ok(await p.locator('#bList li').count() === 1, '撤销一步');
  await p.click('#bClear'); ok(await p.locator('#bList li').count() === 0, '清空');
  await p.click('#bStatus button >> nth=0'); await p.click('#bStatus button >> nth=3');
  ok(await p.locator('#bList li.inv').count() === 1, '待执行 → 已成功 跳步被标为非法');
  await p.click('#bClear'); await p.click('#bLoad');
  ok(await p.locator('#bList li').count() > 0, '载入当前回放序列');
  ok(/类/.test(await p.textContent('#bOut')), '编排结果给出问题类别数');
  // 统计
  const sum = await p.textContent('#sumBox');
  ok(/43/.test(sum) && /63/.test(sum), '统计表含 43 与 63');
  const claim = await p.textContent('#claimBox');
  ok(/440/.test(claim) && /170/.test(claim) && /654/.test(claim), '对话数字复算：440、170、本站 654');
  ok(await p.locator('#scenBox tr').count() === 11, '按场景表 10 行');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#csv')]);
  const csv = await p.evaluate(() => window.__lastCSV);
  ok(/\.csv$/.test(dl.suggestedFilename()) && csv.trim().split('\n').length === 655, 'CSV 654 行 + 表头');
  const m = await ctx.newPage(); await m.setViewportSize({ width: 390, height: 844 }); await m.goto(url, { waitUntil: 'networkidle' });
  ok(await m.evaluate(() => document.documentElement.scrollWidth) <= 390, '手机宽 390 无横向滚动');
  ok(errs.length === 0, '无控制台错误' + (errs.length ? '：' + errs[0] : ''));
  fs.writeFileSync(outF, JSON.stringify({ url, pass, total: out.length, out, at: new Date().toISOString() }, null, 1));
  console.log(pass + '/' + out.length); out.filter(x => x.startsWith('FAIL')).forEach(x => console.log(x));
  await b.close();
})();
