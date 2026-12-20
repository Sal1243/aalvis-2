/**
 * Films the deterministic canvas animation in public/render/network.html and
 * writes PNG frames, then (optionally) encodes them with ffmpeg.
 *
 *   node render/capture.mjs --stills 0.5,3,6,9,12,16.5   # preview frames only
 *   node render/capture.mjs --all                        # full 17.3 s @ 30 fps
 */
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.TEST_BASE || 'http://127.0.0.1:3000';
const OUT = 'render/frames';
const FPS = Number(process.env.FPS || 30);

const args = process.argv.slice(2);
const stillsArg = args.includes('--stills') ? args[args.indexOf('--stills') + 1] : null;
const all = args.includes('--all');

const browser = await chromium.launch({headless: true, args: ['--no-sandbox']});
const page = await browser.newPage({viewport: {width: 1920, height: 1080}, deviceScaleFactor: 1});
page.setDefaultTimeout(180000);
await page.goto(`${BASE}/render/network.html`, {waitUntil: 'load'});
await page.waitForFunction(() => window.__ready === true, null, {timeout: 180000});

async function shoot(t, file) {
  await page.evaluate((time) => window.renderAt(time), t);
  const data = await page.evaluate(() => document.getElementById('c').toDataURL('image/png'));
  await fs.writeFile(file, Buffer.from(data.split(',')[1], 'base64'));
}

if (stillsArg) {
  await fs.mkdir(OUT, {recursive: true});
  for (const value of stillsArg.split(',')) {
    const t = Number(value);
    const file = path.join(OUT, `still-${String(t).replace('.', '_')}.png`);
    await shoot(t, file);
    console.log('still', t, '->', file);
  }
}

if (all) {
  const duration = await page.evaluate(() => window.__duration);
  const total = Math.round(duration * FPS);
  await fs.rm(OUT, {recursive: true, force: true});
  await fs.mkdir(OUT, {recursive: true});
  const started = Date.now();
  for (let i = 0; i < total; i++) {
    await shoot(i / FPS, path.join(OUT, `${String(i).padStart(4, '0')}.png`));
    if (i % 60 === 0) console.log(`frame ${i}/${total}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
  console.log(`rendered ${total} frames in ${((Date.now() - started) / 1000).toFixed(0)}s`);
}

await browser.close();
