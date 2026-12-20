import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { launchExtension, readReviewState, setActionActive, sleep } from './chrome-test.mjs';

const extension = resolve(process.argv[2] || 'Point-to-AI-V2.0-Chrome');
const cards = Number(process.argv[3]) || 240;
const profileCpu = process.env.PTAI_PROFILE === '1';
const traceStartup = process.env.PTAI_TRACE_STARTUP;
const assertBudgets = process.env.PTAI_BUDGETS !== '0';
const report = { cards, phases: {} };

function fixture() {
  const rows = Array.from({ length: cards }, (_, index) => `
    <article class="card" data-type="Metric Card" data-testid="card-${index}" data-label="数据卡片 ${index}">
      <h2>任务统计 ${index}</h2><div class="value"><strong>${index}</strong><span> 项</span></div>
      <p>一段正常的页面说明 <span>含二级文字</span></p>
      <div class="actions"><button class="btn primary" data-variant="primary" type="button"><svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M7 2v10M2 7h10"/></svg><span>保存</span></button><button class="btn ghost" data-variant="ghost" type="button">取消</button></div>
      <div class="status"><span>更新</span><strong>今天</strong><span>等待</span><span>已完成</span></div>
    </article>`).join('');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Point to AI 实际浏览器压力测试</title><style>
    body{margin:0;color:#24252b;font:14px system-ui}main{max-width:1220px;margin:auto;padding:32px}
    header{display:flex;justify-content:space-between;padding-bottom:28px}header h1{margin:0}
    .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
    .card{min-height:176px;padding:16px;border:1px solid #ddd;border-radius:10px;background:#fff}h2{margin:0 0 8px;font-size:16px}
    .card:nth-child(odd){padding-top:14px}.value{font-size:18px}.actions,.status{display:flex;align-items:center;gap:8px}
    .status{margin-top:8px;color:#657088;font-size:12px}.btn{display:inline-flex;align-items:center;gap:4px;min-height:34px;padding:4px 13px;border:1px solid #555;border-radius:9px;background:white}
    .btn.primary{background:#302071;color:#fff}.btn svg{stroke:currentColor}.seven{color:#394064}
  </style><main><header><h1>任务工作台</h1><output id="ticker">0</output></header><section class="grid">${rows}</section></main></html>`;
}

function installPageProbe() {
  const tasks = [], frames = [], epochs = {};
  let lastFrame = 0;
  const slowFrames=[];
  if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
    new PerformanceObserver(list=>{
      for(const e of list.getEntries())if(e.duration>60)slowFrames.push({time:e.startTime,ms:Math.round(e.duration),
        layout:e.styleAndLayoutStart?Math.round(e.startTime+e.duration-e.styleAndLayoutStart):0,
        sources:e.scripts.filter(s=>s.duration>15).map(s=>[s.sourceFunctionName,s.invoker,Math.round(s.duration),Math.round(s.forcedStyleAndLayoutDuration)])});
    }).observe({type:'long-animation-frame',buffered:true});
  }
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) tasks.push({ time: entry.startTime, duration: entry.duration });
  }).observe({ type: 'longtask', buffered: true });
  function frame(time) {
    if (lastFrame) frames.push({ time: lastFrame, duration: time - lastFrame });
    lastFrame = time;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.ptaiEval = {
    start(phase) { epochs[phase] = performance.now(); },
    finish(phase) {
      const from = epochs[phase], to = performance.now();
      const read = entries => entries.filter(entry => entry.time >= from && entry.time < to);
      const longTasks = read(tasks), gaps = read(frames).sort((a, b) => a.duration - b.duration);
      return { longTasks: longTasks.length, maxTaskMs: Math.max(0, ...longTasks.map(entry => entry.duration)),
        slowFrames:read(slowFrames).map(e=>({...e,time:Math.round(e.time-from)})),taskOffsets:longTasks.map(e=>[Math.round(e.time-from),Math.round(e.duration)]),
        frameP95Ms: Math.round(gaps[Math.max(0, Math.ceil(gaps.length * .95) - 1)]?.duration || 0),
        maxFrameMs: Math.round(gaps.at(-1)?.duration || 0), frames: gaps.length };
    },
  };
}

function hotFunctions(profile) {
  const totals = new Map(), lookup = new Map(profile.nodes.map(node => [node.id, node]));
  for (const [index, id] of profile.samples.entries()) {
    const { functionName, lineNumber, url } = lookup.get(id).callFrame;
    if (!url.startsWith('chrome-extension://')) continue;
    const label = `${functionName || '(anonymous)'} ${url.split('/').at(-1)}:${lineNumber + 1}`;
    totals.set(label, (totals.get(label) || 0) + (profile.timeDeltas[index] || 0) / 1000);
  }
  return [...totals].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([label, ms]) => [label, Math.round(ms)]);
}

const html = fixture();
const server = createServer((_, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(html);
});
await new Promise(resolveServer => server.listen(0, '127.0.0.1', resolveServer));
const watchdog = setTimeout(() => { console.error('The Chrome run exceeded its 100 second limit'); process.exit(1); }, 100000);
let browser;
try {
  browser = await launchExtension(extension);
  const { context, cdp, id, worker } = browser;
  await worker.evaluate(()=>chrome.storage.local.set({'point-to-ai:first-use:v1':'done','point-to-ai:language':'zh-CN'}));
  const page = context.pages()[0] || await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', event => { if (event.type() === 'error') errors.push(event.text()); });
  await page.addInitScript(installPageProbe);
  await page.goto(`http://127.0.0.1:${server.address().port}/cases`);
  await page.bringToFront();
  report.elements = await page.locator('body *').count();
  // Finish the site's initial render before timing an activation on that page.
  await page.locator('h1').boundingBox();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  report.chrome = context.browser().version();
  const session = await context.newCDPSession(page);
  await session.send('Runtime.enable');
  session.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
    const detail = exceptionDetails.exception?.description || exceptionDetails.text;
    console.error('Chrome exception', detail);
    errors.push(detail);
  });
  if (profileCpu) await session.send('Profiler.enable');
  async function phase(name, action, quiet = 150) {
    const tracing = traceStartup && name === 'activation';
    if (tracing) await cdp.send('Tracing.start', {
      categories: 'devtools.timeline,disabled-by-default-devtools.timeline,toplevel',
      transferMode: 'ReturnAsStream',
    });
    if (profileCpu) await session.send('Profiler.start');
    await page.evaluate(name => window.ptaiEval.start(name), name);
    const start = performance.now();
    await action();
    const elapsedMs = Math.round(performance.now() - start);
    await sleep(quiet);
    const metrics = await page.evaluate(name => window.ptaiEval.finish(name), name);
    report.phases[name] = { elapsedMs, ...metrics };
    if (profileCpu) report.phases[name].hot = hotFunctions((await session.send('Profiler.stop')).profile);
    if (tracing) {
      let stop;
      const finished = new Promise(resolve => { stop = resolve; });
      cdp.once('Tracing.tracingComplete', stop);
      await cdp.send('Tracing.end');
      const { stream } = await finished;
      let trace = '';
      for (;;) {
        const chunk = await cdp.send('IO.read', { handle: stream });
        trace += chunk.data;
        if (chunk.eof) break;
      }
      await cdp.send('IO.close', { handle: stream });
      writeFileSync(traceStartup, trace);
    }
    console.log(name, JSON.stringify(report.phases[name]));
    if (process.env.PTAI_REPORT) writeFileSync(process.env.PTAI_REPORT, JSON.stringify(report, null, 2) + '\n');
  }
  const root = page.locator('reviewlayer-root');
  const panel = root.locator('#pt57Panel');
  await phase('activation', async () => {
    assert.equal((await setActionActive(cdp, worker, id, page, true)).active, true);
    try{await root.locator('#ptaiEnterMeasure').waitFor({ state: 'visible', timeout: 5000 });}
    catch(error){
      console.error('Startup diagnostic', await root.evaluate(el => ({
        hostDisplay: getComputedStyle(el).display,
        railDisplay: getComputedStyle(el.shadowRoot.getElementById('ptaiV026Rail')).display,
        measureParent: el.shadowRoot.getElementById('ptaiEnterMeasure').parentElement.id,
        status: Boolean(el.shadowRoot.getElementById('pt63Tabs')),
      })), errors);
      throw error;
    }
  }, 1700);
  await phase('hover', async () => {
    await root.locator('#ptaiEnterMeasure').click();
    let longest = 0;
    for (let i = 0; i < 36; i++) {
      const from = performance.now();
      await page.mouse.move(160 + (i * 31) % 1020, 185 + (i * 19) % 650);
      longest = Math.max(longest, performance.now() - from);
    }
    report.longestMouseMoveMs = Math.round(longest);
  }, 550);
  await phase('selectedAudit', async () => {
    const card = await page.locator('[data-testid="card-5"]').boundingBox();
    if (profileCpu) await root.evaluate(el => {
      const hit = el.shadowRoot.getElementById('ptaiV026Hit');
      window.ptaiSelectionTrace = { bounds: hit.getBoundingClientRect().toJSON(), pointer: [] };
      for (const type of ['pointerdown', 'pointerup', 'pointercancel']) hit.addEventListener(type, event => {
        window.ptaiSelectionTrace.pointer.push({ type, x: event.clientX, y: event.clientY });
      }, { once: true });
    });
    await page.mouse.move(card.x - 2, card.y - 2);
    await page.mouse.down();
    await page.mouse.move(card.x + card.width + 2, card.y + card.height + 2, { steps: 8 });
    await page.mouse.up();
    await root.locator('#ptaiSelectionAudit').click({ timeout: 3500 }).catch(async error => {
      if (profileCpu) console.log('selection diagnostic', card, await page.evaluate(() => window.ptaiSelectionTrace));
      if (assertBudgets) throw error;
      return root.locator('#pt54Open').click();
    });
    await panel.locator('[data-scope="selected"]').waitFor({ state: 'visible' });
    assert.equal(await panel.locator('[data-scope="selected"]').getAttribute('aria-selected'), 'true');
    await panel.locator('article[data-issue]').first().waitFor({ state: 'visible' });
  });
  await phase('pageAudit', async () => {
    await panel.locator('[data-scope="page"]').click();
    await panel.locator('article[data-issue]').first().waitFor({ state: 'visible', timeout: 30000 }).catch(async error => {
      console.error('Audit diagnostic', await panel.innerText().catch(() => ''), errors);
      throw error;
    });
    report.visibleIssues = await panel.locator('article[data-issue]').count();
    report.pagePartial = await panel.locator('.p61summary .muted').count() > 0;
  });
  await phase('dynamicPage', async () => {
    await page.evaluate(() => new Promise(resolveTick => {
      let tick = 0;
      const timer = setInterval(() => {
        document.getElementById('ticker').textContent = String(++tick);
        document.querySelector('[data-testid="card-3"]').classList.toggle('seven');
        if (tick === 32) { clearInterval(timer); resolveTick(); }
      }, 40);
    }));
  }, 750);
  if (assertBudgets) {
    await phase('deepSelection', async () => {
      await root.locator('#pt63Tabs [data-tab="opinions"]').click();
      const index = Math.floor((cards - 5) / 4) * 4 + 1;
      const target = page.getByTestId('card-' + index);
      await target.evaluate(element => element.scrollIntoView({ block: 'center' }));
      const card = await target.boundingBox();
      await page.mouse.move(card.x - 2, card.y - 2);
      await page.mouse.down();
      await page.mouse.move(card.x + card.width * 1.40, card.y + card.height + 2, { steps: 8 });
      await page.mouse.up();
      const picked = await readReviewState(worker, page);
      assert.deepEqual(picked.selected, ['card-' + index], 'Marquee included a partially enclosed card');
      assert.ok(picked.variantRules.length >= 10 && picked.variantRules.every(rule => rule.pass), 'Component-variant rules regressed');
      report.variantRules = picked.variantRules.length;
      await root.locator('#ptaiSelectionAudit').click();
      await panel.locator('article[data-issue]').first().waitFor({ state: 'visible' });
      const after = await readReviewState(worker, page);
      assert.deepEqual(after.selected, picked.selected);
      assert.equal(after.audit.scope, 'selected');
      assert.ok(after.audit.groups.length > 0, 'A node beyond the page scan limit produced no selected results');
    });
    await phase('cancelledScan', async () => {
      await panel.locator('[data-scope="page"]').click();
      await panel.locator('#ptaiAuditProgress').waitFor({ state: 'visible' });
      await root.locator('#pt63Tabs [data-tab="opinions"]').click();
      await panel.waitFor({ state: 'hidden' });
      await sleep(300);
      assert.equal(await panel.isVisible(), false);
    });
  }
  await phase('disable', async () => {
    assert.equal((await setActionActive(cdp, worker, id, page, false)).active, false);
    await root.locator('#ptaiEnterMeasure').waitFor({ state: 'hidden' });
  });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(report, null, 2));
  if (process.env.PTAI_REPORT) writeFileSync(process.env.PTAI_REPORT, JSON.stringify(report, null, 2) + '\n');
  if (assertBudgets) {
    for (const phase of ['activation', 'hover', 'dynamicPage', 'disable']) {
      assert.ok(report.phases[phase].maxTaskMs < 200, `${phase} blocked the page for ${report.phases[phase].maxTaskMs}ms`);
    }
    assert.ok(report.phases.hover.frameP95Ms <= 50, 'Ruler hover fell below 20 FPS at p95');
    assert.ok(report.phases.selectedAudit.elapsedMs < 1200, 'A one-card selection took too long to audit');
    assert.ok(report.phases.pageAudit.maxTaskMs < 350, 'Page audit caused a sustained main-thread stall');
    assert.ok(report.phases.cancelledScan.maxTaskMs < 200, 'Switching tabs did not interrupt the page scan');
  }
} finally {
  clearTimeout(watchdog);
  if (browser) await browser.context.close();
  await new Promise(resolveClose => server.close(resolveClose));
}

