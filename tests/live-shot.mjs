/** Review stills for the presence globe: desktop section, 2x close-up and mobile. */
import {chromium} from '@playwright/test';

const base = process.env.TEST_BASE || 'http://127.0.0.1:3000';
const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']
});

const shot = async (options, path, selector) => {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  await page.addInitScript(() => sessionStorage.setItem('aalvis:intro', 'seen'));
  await page.goto(`${base}/en`, {waitUntil: 'domcontentloaded'});
  await page.locator('#story .story-presence').scrollIntoViewIfNeeded();
  await page.waitForTimeout(5000);
  if (selector) {
    const box = await page.locator(selector).boundingBox();
    await page.screenshot({
      path,
      clip: {x: Math.max(0, box.x - 10), y: Math.max(0, box.y - 10), width: Math.min(1430, box.width + 20), height: Math.min(810, box.height + 20)},
      timeout: 120000
    });
  } else {
    await page.screenshot({path, timeout: 120000});
  }
  await context.close();
};

await shot({viewport: {width: 1440, height: 950}}, 'tests/out/presence-desktop.png');
await shot({viewport: {width: 1440, height: 950}, deviceScaleFactor: 2}, 'tests/out/presence-globe-closeup.png', '#story .presence-globe');
await shot({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2}, 'tests/out/presence-mobile.png');
await browser.close();
console.log('stills written to tests/out');
