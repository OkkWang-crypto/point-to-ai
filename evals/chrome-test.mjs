import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PTAI_PLAYWRIGHT || 'playwright-core');

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function launchExtension(path, options = {}) {
  const context = await chromium.launchPersistentContext('', {
    ...(process.env.PTAI_CHROME ? { executablePath: process.env.PTAI_CHROME } : { channel: 'chrome' }),
    headless: true,
    ignoreDefaultArgs: ['--disable-extensions'],
    args: ['--enable-unsafe-extension-debugging'],
    viewport: { width: 1440, height: 920 },
    locale: 'zh-CN',
    ...options,
  });
  try {
    const cdp = await context.browser().newBrowserCDPSession();
    const { id } = await cdp.send('Extensions.loadUnpacked', { path });
    const worker = context.serviceWorkers().find(entry => entry.url().startsWith(`chrome-extension://${id}/`))
      || await context.waitForEvent('serviceworker', entry => entry.url().startsWith(`chrome-extension://${id}/`));
    return { context, cdp, id, worker };
  } catch (error) {
    await context.close();
    throw error;
  }
}

// Trigger the toolbar action to grant activeTab. Send the same message as the popup switch.
export async function setActionActive(cdp, worker, extensionId, page, active) {
  for (let attempt = 0; !await worker.evaluate(() => chrome.runtime.onMessage.hasListeners()); attempt++) {
    if (attempt === 99) throw new Error('Point to AI menu listener unavailable');
    await sleep(25);
  }
  const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab', exclude: false }] });
  const target = targetInfos.find(item => item.url === page.url());
  if (!target) throw new Error('Chrome tab target unavailable');
  await cdp.send('Extensions.triggerAction', { id: extensionId, targetId: target.targetId });
  const tabId = await worker.evaluate(async url => (await chrome.tabs.query({})).find(tab => tab.url === url)?.id, page.url());
  if (!tabId) throw new Error('Chrome tab ID unavailable');
  const menu = await page.context().newPage();
  try {
    await page.bringToFront();
    await menu.goto(`chrome-extension://${extensionId}/popup.html`);
    const status = await menu.evaluate(({ tabId, active }) =>
      chrome.runtime.sendMessage({ type: 'point-to-ai:set-active', tabId, active }), { tabId, active });
    if (status?.unavailable) throw new Error(status.error || 'Point to AI unavailable on this tab');
    return status;
  } finally {
    await menu.close();
    await page.bringToFront();
  }
}

export async function readReviewState(worker, page) {
  const tabId = await worker.evaluate(async url => (await chrome.tabs.query({})).find(tab => tab.url === url)?.id, page.url());
  if (!tabId) throw new Error('Chrome tab ID unavailable');
  const [entry] = await worker.evaluate(tabId => chrome.scripting.executeScript({
    target: { tabId },
    func: () => ({
      selected: PointToAIRulerDemo.getSelectedElements().map(element => element.getAttribute('data-testid')).filter(Boolean),
      audit: PointToAIV070.getReviewState(),
      variantRules: PointToAIV070.variantRegressionTests,
    }),
  }), tabId);
  return entry.result;
}
