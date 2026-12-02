import {chromium,expect} from '@playwright/test';
const base=process.env.TEST_BASE||'http://127.0.0.1:3000';
const out='tests/out'; import fs from 'node:fs/promises'; await fs.mkdir(out,{recursive:true});
const errors=[];
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
// 1. Preloader on a fresh session
{
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await ctx.newPage();
  await page.goto(base+'/en',{waitUntil:'domcontentloaded'});
  const preloaderVisible=await page.locator('.preloader').waitFor({state:'visible',timeout:4000}).then(()=>true).catch(()=>false);
  await page.waitForTimeout(500);
  await page.screenshot({path:`${out}/01-preloader.png`});
  await page.waitForTimeout(2600);
  const gone=await page.locator('.preloader').count()===0 || !(await page.locator('.preloader').first().isVisible());
  console.log(preloaderVisible?'preloader rendered':'no preloader node', '| dismissed:',gone);
  await ctx.close();
}
// 2. Desktop interaction run
const ctx=await browser.newContext({viewport:{width:1440,height:900}});
await ctx.addInitScript(()=>sessionStorage.setItem('aalvis:intro','seen'));
const page=await ctx.newPage();
page.on('pageerror',e=>errors.push('pageerror:'+e.message));
page.on('console',m=>{if(m.type()==='error')errors.push('console:'+m.text())});
await page.goto(base+'/en',{waitUntil:'load'});
await page.waitForTimeout(1500);
await page.screenshot({path:`${out}/02-hero.png`});
// WebGL scene should mount without errors
const canvasCount=await page.locator('canvas').count();
console.log('canvas elements:',canvasCount);
// Campaign pin: scroll to the campaign stage and check pin class
await page.locator('#campaign').scrollIntoViewIfNeeded();
await page.waitForTimeout(1400);
const pinned=await page.locator('[data-campaign-window]').evaluate(el=>el.classList.contains('is-pinned'));
console.log('campaign pinned at stage:',pinned);
await page.screenshot({path:`${out}/03-campaign.png`});
await page.locator('[data-campaign-window]').focus();
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(900);
await page.screenshot({path:`${out}/04-campaign-next.png`});
// Section screenshots
for(const id of ['collections','signature','story','craft','philosophy','enquiry']){
  await page.locator('#'+id).scrollIntoViewIfNeeded(); await page.waitForTimeout(900);
  await page.screenshot({path:`${out}/section-${id}.png`});
}
await page.locator('.footer').scrollIntoViewIfNeeded();await page.waitForTimeout(600);
await page.screenshot({path:`${out}/05-footer.png`});
const overflow=await page.evaluate(()=>({inner:innerWidth,doc:document.documentElement.scrollWidth}));
console.log('desktop overflow check:',JSON.stringify(overflow));
// WhatsApp floating button
const floatWa=await page.locator('.floating-whatsapp').getAttribute('href');
console.log('floating WhatsApp href:',floatWa);
// Collection page
await page.goto(base+'/en/collections/diamond');
await page.waitForTimeout(1200);await page.screenshot({path:`${out}/06-collection-diamond.png`,fullPage:false});
await ctx.close();
// 3. WebGL disabled fallback
{
  const b2=await chromium.launch({headless:true,args:['--no-sandbox','--disable-3d-apis','--disable-webgl']});
  const c2=await b2.newContext({viewport:{width:1280,height:800}});
  await c2.addInitScript(()=>sessionStorage.setItem('aalvis:intro','seen'));
  const p2=await c2.newPage(); const errs2=[];
  p2.on('pageerror',e=>errs2.push(e.message));
  await p2.goto(base+'/en',{waitUntil:'load'});await p2.waitForTimeout(1800);
  await p2.screenshot({path:`${out}/07-no-webgl.png`});
  console.log('no-webgl hero errors:',errs2.length, 'hero visible:', await p2.locator('h1').isVisible());
  await b2.close();
}
// 4. Mobile full page + reduced motion + touch rail
{
  const m=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await m.addInitScript(()=>sessionStorage.setItem('aalvis:intro','seen'));
  const mp=await m.newPage();
  mp.on('pageerror',e=>errors.push('mobile pageerror:'+e.message));
  await mp.goto(base+'/en',{waitUntil:'load'});await mp.waitForTimeout(1600);
  await mp.screenshot({path:`${out}/08-mobile-hero.png`});
  await mp.locator('#signature').scrollIntoViewIfNeeded();await mp.waitForTimeout(900);
  await mp.screenshot({path:`${out}/09-mobile-signature.png`});
  await mp.locator('#enquiry').scrollIntoViewIfNeeded();await mp.waitForTimeout(900);
  await mp.screenshot({path:`${out}/10-mobile-enquiry.png`});
  const of=await mp.evaluate(()=>({inner:innerWidth,doc:document.documentElement.scrollWidth}));
  console.log('mobile overflow check:',JSON.stringify(of));
  await m.close();
}
// 5. Reduced motion: reveal content must be visible without animation
{
  const r=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  await r.addInitScript(()=>sessionStorage.setItem('aalvis:intro','seen'));
  const rp=await r.newPage();await rp.goto(base+'/en',{waitUntil:'load'});await rp.waitForTimeout(900);
  const hidden=await rp.evaluate(()=>[...document.querySelectorAll('[data-reveal="true"]')].filter(el=>getComputedStyle(el).opacity==='0').length);
  console.log('reduced-motion invisible reveals:',hidden);
  await r.close();
}
await browser.close();
console.log('browser errors:',errors.length?errors:'none');
if(errors.length)process.exit(1);
console.log('INTERACTION CHECKS DONE');
