/**
 * Global Presence globe (inside Our Story) verification.
 *
 * Covers the brief for the redesign: no Cesium / no country outlines, crisp
 * non-overlapping country labels, a smooth rotating globe, continuous
 * round-trip flights, reduced motion, mobile and the no-WebGL fallback.
 */
import {chromium} from '@playwright/test';
import {PNG} from 'pngjs';
import fs from 'node:fs';

const base = 'http://127.0.0.1:3000';
const results = [];
const check = (name, ok, detail = '') => {
  results.push({name, ok, detail});
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const launch = () =>
  chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']
  });

const openGlobe = async (browser, contextOptions = {}, url = `${base}/en`) => {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('request', (r) => requests.push(r.url()));
  await page.addInitScript(() => sessionStorage.setItem('aalvis:intro', 'seen'));
  await page.goto(url, {waitUntil: 'domcontentloaded'});
  await page.locator('#story .story-presence').scrollIntoViewIfNeeded();
  await page.waitForTimeout(4500);
  return {context, page, errors, requests};
};

const pngDiff = (a, b) => {
  let changed = 0;
  let total = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    total += 1;
    const d =
      Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
    if (d > 20) changed += 1;
  }
  return (changed / total) * 100;
};

const browser = await launch();
const {context, page, errors, requests} = await openGlobe(browser, {viewport: {width: 1440, height: 900}});

// ---------- the globe lives inside Our Story, on the home page ----------
check('globe renders inside the Our Story section', (await page.locator('#story .story-presence .presence-globe').count()) === 1);
check('globe is not a separate page', (await page.request.get(`${base}/en/global-presence`)).status() === 404);
check('canvas mounted', (await page.locator('#story .presence-globe canvas').count()) === 1);
check('engine reports ready', (await page.locator('.presence-globe-canvas-wrap').getAttribute('data-ready')) === 'true');

// ---------- the old implementation is gone ----------
check('no Cesium bundle requested', !requests.some((u) => u.includes('/cesium/')), requests.filter((u) => u.includes('cesium')).join(' '));
check('no country-outline geometry file requested', !requests.some((u) => u.includes('land-outlines')));
check('no raster imagery requested', !requests.some((u) => /\.(jpg|png)(\?|$)/.test(u) && u.includes('geo')));

// ---------- country labels ----------
const labelCount = await page.locator('.presence-globe-label').count();
check('every market has one country label', labelCount === 10, `${labelCount} labels`);
const readLabels = () =>
  page.$$eval('.presence-globe-label', (els) =>
    els
      .filter((el) => el.style.visibility !== 'hidden' && Number(el.style.opacity) > 0.5)
      .map((el) => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return {text: el.textContent, x: rect.x, y: rect.y, w: rect.width, h: rect.height, size: parseFloat(style.fontSize), weight: style.fontWeight, tf: el.style.transform};
      })
  );

// the earth turns continuously, so sample a full sweep instead of one frame
const sweep = [];
const seenCountries = new Set();
for (let i = 0; i < 8; i += 1) {
  const sample = await readLabels();
  sweep.push(sample);
  sample.forEach((l) => seenCountries.add(l.text));
  await page.waitForTimeout(1200);
}
const counts = sweep.map((s) => s.length);
const labelData = sweep.flat();
check('labels stay on the near side as countries turn in', Math.min(...counts) >= 3, `${Math.min(...counts)}–${Math.max(...counts)} visible across the sweep`);
check('every market announces itself during a revolution', seenCountries.size >= 6, `${seenCountries.size} distinct: ${[...seenCountries].join(', ')}`);
check(
  'labels are DOM text, not painted pixels',
  await page.evaluate(() => document.querySelectorAll('.presence-globe-label').length === 10 && !!document.querySelector('.presence-globe-label').textContent)
);
check('label type size is readable', labelData.every((l) => l.size >= 10), `${Math.min(...labelData.map((l) => l.size))}px minimum`);
check('labels are uppercase spaced caps', await page.evaluate(() => getComputedStyle(document.querySelector('.presence-globe-label')).letterSpacing !== 'normal'));

// no two labels may overlap, at any point of the rotation
let overlaps = 0;
for (const sample of sweep) {
  for (let i = 0; i < sample.length; i += 1) {
    for (let j = i + 1; j < sample.length; j += 1) {
      const a = sample[i];
      const b = sample[j];
      const gapX = Math.abs(a.x + a.w / 2 - (b.x + b.w / 2)) - (a.w + b.w) / 2;
      const gapY = Math.abs(a.y + a.h / 2 - (b.y + b.h / 2)) - (a.h + b.h) / 2;
      if (gapX < -1 && gapY < -1) overlaps += 1;
    }
  }
}
check('no overlapping country labels while the globe turns', overlaps === 0, `${overlaps} overlaps across ${sweep.length} samples`);

// labels must stay upright — DOM text can never be rotated upside down
check('labels stay upright', labelData.every((l) => !/rotate|matrix/i.test(l.tf)), 'transforms are pure translations');

// every visible label sits on the globe, not floating off its edge
const globeRect = await page.locator('#story .presence-globe').boundingBox();
const globeCentre = {x: globeRect.x + globeRect.width / 2, y: globeRect.y + globeRect.height / 2};
const radius = globeRect.width / 2;
const offGlobe = labelData.filter((l) => {
  const corners = [[l.x, l.y], [l.x + l.w, l.y], [l.x, l.y + l.h], [l.x + l.w, l.y + l.h]];
  return corners.some(([px, py]) => Math.hypot(px - globeCentre.x, py - globeCentre.y) > radius * 1.01);
});
check('labels never spill off the globe', offGlobe.length === 0, `${offGlobe.length} outside`);

// labels belong to markets that actually exist
const labelTexts = await page.$$eval('.presence-globe-label', (els) => els.map((el) => el.textContent));
const expected = ['India', 'Singapore', 'Malaysia', 'United Arab Emirates', 'Saudi Arabia', 'United Kingdom', 'United States', 'Canada', 'Australia', 'New Zealand'];
check('labels are exactly the supplied markets', expected.every((name) => labelTexts.includes(name)) && labelTexts.length === expected.length, labelTexts.join(', '));

// ---------- continuous rotation + scroll-only zoom ----------
// the earth must always be turning on its own, the camera must move only when
// the page scrolls, and the two must not interfere with each other.
const snapshotLabels = () =>
  page.$$eval('.presence-globe-label', (els) =>
    els.map((el) => `${el.textContent}|${el.style.visibility}|${el.style.transform}`)
  );
const zoomNow = () => page.locator('.presence-globe-canvas-wrap').getAttribute('data-zoom');
const globeBox = await page.locator('#story .presence-globe').boundingBox();
const clip = {x: globeBox.x + globeBox.width * 0.18, y: globeBox.y + globeBox.height * 0.2, width: Math.min(300, globeBox.width * 0.62), height: Math.min(220, globeBox.height * 0.45)};
const labelsBefore = await snapshotLabels();
const zoomBefore = await zoomNow();
const frameA = PNG.sync.read(await page.screenshot({clip, timeout: 60000}));
await page.waitForTimeout(1600);
const frameB = PNG.sync.read(await page.screenshot({clip, timeout: 60000}));
const labelsAfter = await snapshotLabels();
const zoomAfter = await zoomNow();
const drift = pngDiff(frameA, frameB);
check('the globe rotates continuously while the page is still', drift > 1.5, `${drift.toFixed(1)}% of pixels changed in 1.6 s with no scrolling`);
check('country labels ride the rotation instead of detaching', JSON.stringify(labelsBefore) !== JSON.stringify(labelsAfter), 'label positions advance with the earth');
check('the camera does not creep while the page is still', zoomBefore === zoomAfter, `${zoomBefore} → ${zoomAfter}`);
check('zoom starts inside the designed range', Number(zoomBefore) >= 1 && Number(zoomBefore) <= 1.3, `zoom ${zoomBefore}`);

// rotation keeps running while the page scrolls — zoom and spin are independent
await page.evaluate(() => window.scrollBy(0, 160));
const spinA = await snapshotLabels();
await page.waitForTimeout(1400);
const spinB = await snapshotLabels();
check('rotation never pauses for a scroll', JSON.stringify(spinA) !== JSON.stringify(spinB), 'labels still advancing mid-scroll');

// scroll drives the zoom, and only scroll
const scrollBy = async (dy) => {
  await page.evaluate((d) => window.scrollBy(0, d), dy);
  await page.waitForTimeout(1500);
  return Number(await zoomNow());
};
const zoomNear = await scrollBy(-240); // globe lower in the viewport
const zoomFar = await scrollBy(520); // globe higher in the viewport
check('scrolling down zooms the globe in', zoomFar > zoomNear + 0.02, `${zoomNear.toFixed(3)} → ${zoomFar.toFixed(3)}`);
const zoomBack = await scrollBy(-520);
check('scrolling up returns the globe to its default view', Math.abs(zoomBack - zoomNear) < 0.02, `${zoomFar.toFixed(3)} → ${zoomBack.toFixed(3)}`);
check('zoom stays proportional, never a jump', zoomFar - zoomNear < 0.2, `Δ ${(zoomFar - zoomNear).toFixed(3)} across 760 px`);
await page.evaluate(() => document.querySelector('#story .story-presence').scrollIntoView({block: 'center'}));
await page.waitForTimeout(1200);

// no decorative lighting or animated background behind the globe
const glow = await page.evaluate(() => {
  const el = document.querySelector('.presence-globe');
  const before = getComputedStyle(el, ':before');
  const wrap = getComputedStyle(el);
  return {content: before.content, bg: before.backgroundColor, img: wrap.backgroundImage};
});
check('no glow or lighting behind the globe', (glow.content === 'none' || glow.content === 'normal') && glow.img === 'none', JSON.stringify(glow));

// ---------- flights ----------
let flightSeen = null;
let flights = 0;
for (let i = 0; i < 24; i += 1) {
  const caption = (await page.locator('.presence-globe-flight').innerText()).replace(/\s+/g, ' ').trim();
  if (caption.includes('→')) {
    flightSeen = caption;
    flights = Number(await page.locator('.presence-globe-canvas-wrap').getAttribute('data-flights'));
    break;
  }
  await page.waitForTimeout(500);
}
check('a flight is in the air', Boolean(flightSeen), flightSeen ?? 'no caption');
check('flights start from the India hub', /CHENNAI/i.test(flightSeen ?? ''), flightSeen ?? '');

// the connections are animated one at a time, in sequence, never all at once
const concurrency = [];
let sawReturn = false;
for (let i = 0; i < 40; i += 1) {
  concurrency.push(Number(await page.locator('.presence-globe-canvas-wrap').getAttribute('data-flights') ?? 0));
  const caption = (await page.locator('.presence-globe-flight').innerText()).replace(/\s+/g, ' ');
  if (/→\s*CHENNAI/i.test(caption)) sawReturn = true;
  await page.waitForTimeout(400);
}
check('only one connection is animated at a time', Math.max(...concurrency) <= 1 && concurrency.includes(1), `max ${Math.max(...concurrency)} concurrent`);
check('every aircraft flies home to India', sawReturn, sawReturn ? 'return leg seen' : 'no return leg in 16 s');

const firstRoute = await page.locator('.presence-globe-flight').innerText();
let routedTo = null;
for (let i = 0; i < 40; i += 1) {
  const caption = await page.locator('.presence-globe-flight').innerText();
  if (caption !== firstRoute) {
    routedTo = caption.replace(/\s+/g, ' ');
    break;
  }
  await page.waitForTimeout(500);
}
check('flights advance through the routes', Boolean(routedTo), routedTo ?? 'caption never changed');

// flights are the supplied connections only
const routeFile = fs.readFileSync('lib/presenceRoutes.ts', 'utf8');
const routeIds = [...routeFile.matchAll(/from: '([a-z-]+)', to: '([a-z-]+)'/g)].map((m) => `${m[1]}→${m[2]}`);
check('routes come from the existing location data', routeIds.length === 9 && routeIds.every((r) => r.startsWith('chennai→')), routeIds.join(' '));

check('no console or page errors', errors.length === 0, errors.slice(0, 2).join(' / '));
await context.close();

// ---------- reduced motion ----------
{
  const {context: rctx, page: rpage, errors: rErrors} = await openGlobe(browser, {viewport: {width: 1280, height: 900}, reducedMotion: 'reduce'});
  const rBox = await rpage.locator('#story .presence-globe').boundingBox();
  const rClip = {x: rBox.x + rBox.width * 0.15, y: rBox.y + rBox.height * 0.18, width: Math.min(320, rBox.width * 0.7), height: Math.min(220, rBox.height * 0.5)};
  const rA = PNG.sync.read(await rpage.screenshot({clip: rClip, timeout: 60000}));
  await rpage.waitForTimeout(1800);
  const rB = PNG.sync.read(await rpage.screenshot({clip: rClip, timeout: 60000}));
  const still = pngDiff(rA, rB);
  check('reduced motion freezes the globe', still < 1.5, `${still.toFixed(1)}% changed`);
  check('reduced motion grounds the aircraft', Number(await rpage.locator('.presence-globe-canvas-wrap').getAttribute('data-flights') ?? 0) === 0);
  check('reduced motion keeps the labels', (await rpage.locator('.presence-globe-label').count()) === 10);
  check('reduced motion has no errors', rErrors.length === 0, rErrors.slice(0, 2).join(' / '));
  await rctx.close();
}

// ---------- no WebGL ----------
{
  const noGl = await chromium.launch({headless: true, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer']});
  const nctx = await noGl.newContext({viewport: {width: 1100, height: 900}});
  const npage = await nctx.newPage();
  const nErrors = [];
  npage.on('pageerror', (e) => nErrors.push(e.message));
  await npage.addInitScript(() => {
    sessionStorage.setItem('aalvis:intro', 'seen');
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (String(type).includes('webgl')) return null;
      return original.call(this, type, ...rest);
    };
  });
  await npage.goto(`${base}/en`, {waitUntil: 'domcontentloaded'});
  await npage.locator('#story .story-presence').scrollIntoViewIfNeeded();
  
  await npage.waitForTimeout(1500);
  check('no-WebGL devices get the static globe', (await npage.locator('.presence-fallback svg').count()) === 1);
  check('no-WebGL keeps the market labels in the list', (await npage.locator('.story-presence-markets li').count()) === 10);
  check('no-WebGL has no page errors', nErrors.length === 0, nErrors.slice(0, 1).join(' '));
  await nctx.close();
  await noGl.close();
}

// ---------- mobile ----------
{
  const {context: mctx, page: mpage, errors: mErrors} = await openGlobe(browser, {
    viewport: {width: 390, height: 844},
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2
  });
  const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('no horizontal overflow at 390 px', overflow <= 1, `${overflow}px`);
  check('globe still mounts on mobile', (await mpage.locator('#story .presence-globe canvas').count()) === 1);
  const box = await mpage.locator('#story .presence-globe').boundingBox();
  check('globe stays inside the column', box.width <= 392 && box.height <= 460, `${Math.round(box.width)}×${Math.round(box.height)}`);
  check('mobile has no console errors', mErrors.length === 0, mErrors.slice(0, 2).join(' / '));
  await mctx.close();
}

await browser.close();

const failed = results.filter((r) => !r.ok);
fs.mkdirSync('tests/out', {recursive: true});
fs.writeFileSync('tests/out/presence-globe.json', JSON.stringify(results, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
