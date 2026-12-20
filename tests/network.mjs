/**
 * /global-network — real-time WebGL global connectivity experience.
 *   node tests/network.mjs
 */
import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pixelmatch from 'pixelmatch';
import {PNG} from 'pngjs';

const BASE = process.env.TEST_BASE || 'http://127.0.0.1:3000';
const PATH = '/en/global-network';
const results = [];
const check = (name, ok, detail = '') => {
  results.push({name, ok});
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader']
});

async function open(url, viewport = {width: 1440, height: 810}, extra = {}) {
  const context = await browser.newContext({viewport, ...extra});
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('console', admit(page, errors));
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(url, {waitUntil: 'domcontentloaded'});
  return {context, page, errors};
}
function admit(page, errors) {
  return (message) => {
    if (message.type() === 'error' && !/favicon/i.test(message.text())) errors.push(message.text());
  };
}

async function shot(page, path) {
  const buffer = await page.screenshot({path, timeout: 60000});
  return PNG.sync.read(buffer);
}
function diff(a, b) {
  const out = new PNG({width: a.width, height: a.height});
  const changed = pixelmatch(a.data, b.data, out.data, a.width, a.height, {threshold: 0.12});
  return changed / (a.width * a.height);
}

/* ---------------------------------------------------------------- 1. shell */
{
  const {context, page, errors} = await open(`${BASE}${PATH}`);
  await page.waitForFunction(() => document.querySelector('[data-network-stage]')?.getAttribute('data-globe') === 'ready', null, {timeout: 60000});
  check('page loads with a live WebGL stage', true);
  check('title mentions the global network', (await page.title()).includes('Global Network'), await page.title());

  const headline = await page.$$eval('.network-headline p', (els) => els.map((element) => element.textContent?.trim()));
  check(
    'headline wording is exact',
    headline[0] === 'Manufacturer & Exporter of' && headline[1] === 'Finest Gold Jewellery in The World.',
    headline.join(' | ')
  );

  const labels = await page.$$eval('.network-label', (els) =>
    els.map((element) => ({id: element.dataset.loc, text: element.querySelector('.network-label-text')?.textContent}))
  );
  check('six country labels', labels.length === 6, labels.map((l) => l.text).join(', '));
  check('UAE uses the short form', labels.find((l) => l.id === 'uae')?.text === 'UAE');
  check('Canada is configured', labels.some((l) => l.id === 'canada'));

  const visible = await page.$$eval('.network-label', (els) =>
    els.filter((element) => element.style.visibility !== 'hidden' && Number(element.style.opacity) > 0.2).length
  );
  check('labels on the visible hemisphere are shown', visible >= 3, `${visible} visible`);

  const box = await page.locator('canvas').boundingBox();
  check('canvas fills the viewport', Boolean(box) && box.width > 1200 && box.height > 700, JSON.stringify(box));

  check('no console or page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await context.close();
}

/* ------------------------------------------------- 2. progressive animation */
{
  const a = await open(`${BASE}${PATH}?t=1.4`);
  await a.page.waitForTimeout(1400);
  const early = await shot(a.page, 'tests/out/network-early.png');
  await a.context.close();

  const b = await open(`${BASE}${PATH}?t=9`);
  await b.page.waitForTimeout(1400);
  const late = await shot(b.page, 'tests/out/network-late.png');
  await b.context.close();

  const changed = diff(early, late);
  check('routes draw progressively over the cycle', changed > 0.02, `${(changed * 100).toFixed(1)}% of pixels differ`);

  const c = await open(`${BASE}${PATH}?t=9`);
  await c.page.waitForTimeout(1400);
  const repeat = await shot(c.page, 'tests/out/network-late-repeat.png');
  await c.context.close();
  const deterministic = diff(late, repeat);
  check('frames are deterministic (same t, same image)', deterministic < 0.002, `${(deterministic * 100).toFixed(2)}% differ`);

  const d = await open(`${BASE}${PATH}?t=18.4`);
  await d.page.waitForTimeout(1400);
  const mid = await shot(d.page, 'tests/out/network-mid.png');
  const lit = await d.page.$$eval('.network-label', (els) => els.filter((e) => Number(e.style.opacity) > 0.3).length);
  await d.context.close();
  check('network keeps building routes later in the cycle', diff(late, mid) > 0.01, `${(diff(late, mid) * 100).toFixed(1)}% differ`);
  check('several countries still labelled at 18 s', lit >= 3, `${lit} labelled`);
}

/* ------------------------------------------------------- 3. live motion loop */
{
  const {context, page, errors} = await open(`${BASE}${PATH}`, {width: 1280, height: 720});
  await page.waitForFunction(() => document.querySelector('[data-network-stage]')?.getAttribute('data-globe') === 'ready', null, {timeout: 60000});
  const first = await shot(page, 'tests/out/network-live-1.png');
  await page.waitForTimeout(2500);
  const second = await shot(page, 'tests/out/network-live-2.png');
  check('un-frozen scene keeps moving', diff(first, second) > 0.004, `${(diff(first, second) * 100).toFixed(1)}% differ`);
  check('no errors during live animation', errors.length === 0, errors.slice(0, 2).join(' | '));
  await context.close();
}

/* --------------------------------------------------------- 4. reduced motion */
{
  const {context, page, errors} = await open(`${BASE}${PATH}`, {width: 1280, height: 720}, {reducedMotion: 'reduce'});
  await page.waitForTimeout(2000);
  const a = await shot(page, 'tests/out/network-reduced.png');
  await page.waitForTimeout(1800);
  const b = await shot(page, 'tests/out/network-reduced-2.png');
  check('reduced motion holds a still composition', diff(a, b) < 0.004, `${(diff(a, b) * 100).toFixed(2)}% differ`);
  const lit = await page.$$eval('.network-label', (els) => els.filter((e) => Number(e.style.opacity) > 0.3).length);
  check('reduced motion shows the finished network', lit >= 3, `${lit} labelled`);
  check('reduced motion has no errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await context.close();
}

/* ------------------------------------------------------------- 5. responsive */
{
  const {context, page} = await open(`${BASE}${PATH}`, {width: 390, height: 844}, {isMobile: true, hasTouch: true});
  await page.waitForTimeout(2200);
  const overflow = await page.evaluate(() => ({scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth}));
  check('mobile has no horizontal overflow', overflow.scroll <= overflow.client + 1, JSON.stringify(overflow));
  const box = await page.locator('canvas').boundingBox();
  check('mobile canvas fits the viewport', Boolean(box) && box.width <= 400 && box.height > 700, JSON.stringify(box));
  const labelsInside = await page.$$eval('.network-label', (els) =>
    els.filter((element) => element.style.visibility !== 'hidden').every((element) => {
      const rect = element.getBoundingClientRect();
      return rect.left >= -1 && rect.right <= window.innerWidth + 1;
    })
  );
  check('mobile labels stay inside the viewport', labelsInside);
  await page.screenshot({path: 'tests/out/network-mobile.png', timeout: 60000});
  await context.close();
}

/* --------------------------------------------------------------- 6. a11y */
{
  const {context, page} = await open(`${BASE}${PATH}`, {width: 1440, height: 900});
  await page.waitForTimeout(1800);
  const {violations} = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? ''));
  check('axe: no serious or critical violations', serious.length === 0, serious.map((v) => v.id).join(', '));
  const countries = await page.$$eval('.sr-only li', (els) => els.map((element) => element.textContent));
  check('accessible list carries every country', countries.length === 6, countries.join(', '));
  await context.close();
}

await browser.close();

/* ------------------------------------------------------- 7. no-WebGL fallback */
{
  const fallbackBrowser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-3d-apis', '--disable-webgl', '--disable-webgl2']
  });
  const page = await fallbackBrowser.newPage({viewport: {width: 1280, height: 720}});
  page.setDefaultTimeout(45000);
  await page.goto(`${BASE}${PATH}`, {waitUntil: 'domcontentloaded'});
  await page.waitForTimeout(1500);
  const fallback = await page.locator('.network-fallback').count();
  const headline = await page.locator('.network-headline').count();
  check('no-WebGL devices get the static fallback', fallback === 1 && headline === 1, `fallback=${fallback}`);
  await fallbackBrowser.close();
}

const failed = results.filter((result) => !result.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  console.log('FAILED:', failed.map((result) => result.name).join(' | '));
  process.exitCode = 1;
}
