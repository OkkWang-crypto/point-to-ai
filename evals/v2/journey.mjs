import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT || 'playwright-core');
const file = resolve(process.argv[2] || 'Point-to-AI-V2.0.html');
const source = (await readFile(file, 'utf8')).replace('</head>', `<style>
  #demoPage .stats {display:flex!important;flex-wrap:nowrap;gap:16px;margin-inline-start:132px}
  #demoPage .stats > .card {flex:0 0 168px;align-self:start}
  #demoPage .stats [data-label="全部任务卡片"] {min-height:111px}
  #demoPage .stats [data-label="进行中卡片"] {min-height:107px}
</style></head>`);
const server = createServer((_request, response) => {
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(source);
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const origin = `http://127.0.0.1:${server.address().port}`;
const scratch = await mkdtemp(join(tmpdir(), 'ptai-journey-'));
const rows = [];
const errors = [];
const frames = [];
const captureFile = process.env.PTAI_JOURNEY_MONTAGE;
const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function screenshot(page) {
  if (captureFile) frames.push((await page.screenshot()).toString('base64'));
}

async function step(id, input, expected, test) {
  try {
    const actual = await test();
    rows.push({ id, input, expected, actual, status: 'PASS' });
    return true;
  } catch (error) {
    rows.push({ id, input, expected, actual: error.message, status: 'FAIL' });
    return false;
  }
}

async function montage(context) {
  if (!captureFile || !frames.length) return;
  const sheet = await context.newPage();
  const png = await sheet.evaluate(async shots => {
    const width = 720, height = 450, gutter = 10;
    const canvas = document.createElement('canvas');
    canvas.width = shots.length > 1 ? width * 2 + gutter : width;
    canvas.height = height * Math.ceil(shots.length / 2) + gutter * (Math.ceil(shots.length / 2) - 1);
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#e4e2e9';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    await Promise.all(shots.map(async (src, index) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + src;
      await image.decode();
      pen.drawImage(image, (index % 2) * (width + gutter), Math.floor(index / 2) * (height + gutter), width, height);
    }));
    return canvas.toDataURL('image/png').split(',')[1];
  }, frames);
  await writeFile(captureFile, Buffer.from(png, 'base64'));
  await sheet.close();
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', acceptDownloads: true });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(11000);
  const root = page.locator('reviewlayer-root');
  const panel = root.locator('#pt57Panel');
  const authored = '[data-label="全部任务卡片"], [data-label="进行中卡片"]';
  const authoredCards = page.locator(authored);
  const note = '保留这条跨刷新保存的全局修改意见';
  await page.addInitScript(()=>{try{localStorage.setItem('point-to-ai:first-use:v1','done')}catch{}});
  await page.goto(`${origin}/journey`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => PointToAIRulerDemo?.getUIState().active);
  await page.evaluate(async () => { await document.fonts.ready; });

  const e01 = await step('E01', '用鼠标框住两张统计卡并擦过第三张，从原页的浮动入口审查、定位、试改和提交',
    '部分框入的卡片保持未选，定位保留选区，试改实时生效且数值写入意见', async () => {
      const spacing = root.locator('#ptaiV026Rail [data-layer="spacing"]');
      if (await spacing.getAttribute('aria-pressed') !== 'true') await spacing.click();
      const selectedCards = () => page.evaluate(() => PointToAIRulerDemo.getSelectedElements()
        .filter(element => element.matches('.stats > .card')).map(element => element.dataset.label).sort());
      const initial = await selectedCards();
      const first = await authoredCards.nth(0).boundingBox();
      const second = await authoredCards.nth(1).boundingBox();
      const third = await page.locator('#demoPage .stats .card').nth(2).boundingBox();
      await page.mouse.move(first.x - 3, first.y - 3);
      await page.mouse.down();
      await page.mouse.move(third.x + 7, Math.max(first.y + first.height, second.y + second.height) + 3, { steps: 9 });
      await page.mouse.up();
      await screenshot(page);
      assert.deepEqual(await selectedCards(), ['全部任务卡片', '进行中卡片'].sort(),
        `框选几何 ${JSON.stringify({ first, second, third, initial, selected: await selectedCards() })}`);
      await root.locator('#ptaiSelectionAudit').click();
      assert.equal(await panel.locator('[data-scope="selected"]').getAttribute('aria-selected'), 'true');
      const group = panel.locator('article[data-issue]').filter({ hasText: '最小高度' }).first();
      const measure = () => authoredCards.evaluateAll(cards => cards.map(card => getComputedStyle(card).minHeight));
      const before = await measure();
      await group.locator('[data-locate]').click();
      await group.locator('[data-locate][aria-current="true"]').waitFor();
      assert.deepEqual(await selectedCards(), ['全部任务卡片', '进行中卡片'].sort());
      await group.locator('[data-recommended]').first().click();
      const preview = await measure();
      assert.notDeepEqual(preview, before);
      await screenshot(page);
      await panel.locator('[data-act="add-opinion"]').click();
      await root.getByRole('tab', { name: '修改意见', exact: true }).click();
      await root.locator('.review-card').first().waitFor();
      const intended = preview.filter((value, index) => value !== before[index]);
      const submitted = await page.evaluate(() => ReviewLayerSession.handoff().requests
        .flatMap(request => request.atomicOperations || [])
        .filter(operation => operation.property === 'min-height').map(operation => operation.after));
      assert.deepEqual([...new Set(submitted)].sort(), [...new Set(intended)].sort());
      return `仅选中两张卡，定位后保留选区，最小高度 ${before.join('/')} → ${preview.join('/')}`;
    });

  let exportedPath;
  const e02 = await step('E02', '进入修改意见，另存一条全局意见并刷新，然后实点复制和两个下载入口',
    '原审查意见与手写意见均保留，实际剪贴板、Markdown 和标注 HTML 包含两项', async () => {
      assert.ok(e01, '框选审查流程未保存意见');
      await root.locator('#globalAdd').click();
      await root.locator('#note').fill(note);
      await root.locator('#saveBtn').click();
      await root.locator('.review-card').nth(1).waitFor();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await root.locator('.review-card').nth(1).waitFor();
      assert.equal(await root.locator('.review-card').count(), 2);
      const result = root.locator('#result.show');
      await result.waitFor();
      if (await result.evaluate(element => element.classList.contains('collapsed'))) {
        await root.locator('#toggleResult').click();
      }
      await root.locator('#copy').click();
      await root.locator('#copy[aria-label="已复制"]').waitFor();
      const clipboard = await page.evaluate(() => navigator.clipboard.readText());
      const requests = JSON.parse(clipboard);
      assert.equal(requests.length, 2);
      assert.ok(requests.some(item => item.request === note));
      assert.ok(requests.some(item => item.atomicOperations?.length));
      await screenshot(page);
      const download = async selector => {
        await root.locator('#resultMore').click();
        const pending = page.waitForEvent('download');
        await root.locator(selector).click();
        return await pending;
      };
      const md = await download('#exportMarkdown');
      assert.match(md.suggestedFilename(), /\.md$/);
      assert.equal(await readFile(await md.path(), 'utf8'), clipboard);
      const annotated = await download('#exportHtml');
      assert.match(annotated.suggestedFilename(), /\.html$/);
      const html = await readFile(await annotated.path(), 'utf8');
      const payloadText = html.match(/<script id="rl-export-data" type="application\/json">([\s\S]*?)<\/script>/i)?.[1];
      const payload = JSON.parse(payloadText);
      assert.equal(payload.requests.length, 2);
      assert.ok(payload.annotations.some(item => item.note === note));
      exportedPath = join(scratch, 'annotated.html');
      await annotated.saveAs(exportedPath);
      return '刷新保留 2 条，剪贴板等于实际下载的 Markdown，标注 HTML 保留 2 条';
    });

  await step('E03', '直接打开实下载的标注 HTML，实点只读意见及定位，检查原页面组件和工具边界',
    '只读意见可定位组件，文档没有原产品编辑工具和测量图层', async () => {
      assert.ok(e02, '需要可读取的标注 HTML 下载');
      const viewer = await context.newPage();
      viewer.setDefaultTimeout(8000);
      viewer.on('pageerror', error => errors.push(error.message));
      await viewer.goto(pathToFileURL(exportedPath).href, { waitUntil: 'domcontentloaded' });
      const cards = viewer.locator('.rl-export-card');
      await cards.nth(1).waitFor();
      assert.equal(await cards.count(), 2);
      await cards.filter({ hasNotText: note }).first().click();
      assert.equal(await viewer.locator('reviewlayer-root, #ptaiAuditProgress, #ptaiV026Rail').count(), 0);
      await screenshot(viewer);
      const expectedCards = await viewer.evaluate(() => {
        const { requests } = JSON.parse(document.getElementById('rl-export-data').textContent);
        return requests.flatMap(request => request.atomicOperations || []).map(operation => {
          const matches = [...document.querySelectorAll(operation.target.selector)];
          return { count: matches.length, label: matches[0]?.dataset.label };
        });
      });
      assert.ok(expectedCards.some(card => card.count === 1 && card.label === '全部任务卡片'), JSON.stringify(expectedCards));
      const highlights = await viewer.locator('.rl-export-highlight').count();
      assert.ok(highlights > 0, `已打开 2 条只读意见，审查指令目标可唯一匹配 ${JSON.stringify(expectedCards)}，实点意见后高亮 ${highlights} 个`);
      return `直接打开导出文件，两条只读意见可见，实点后显示 ${highlights} 个组件定位框`;
    });
  await montage(context);
} finally {
  await browser.close();
  server.close();
  await rm(scratch, { recursive: true, force: true });
}

const report = { chrome: browser.version(), rows, pageErrors: errors };
for (const row of rows) console.log(JSON.stringify(row));
if (process.env.PTAI_JOURNEY_REPORT) await writeFile(process.env.PTAI_JOURNEY_REPORT, JSON.stringify(report, null, 2));
if (rows.some(row => row.status !== 'PASS') || errors.length) process.exitCode = 1;
