import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.TEST_BASE||'http://127.0.0.1:3000';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const errors=[];
const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
await context.addInitScript(()=>sessionStorage.setItem('aalvis:intro','seen'));
const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
for(const locale of ['en','fr','de','es','it','pt','nl']){
 const messages=JSON.parse(await fs.readFile(`messages/${locale}.json`,'utf8'));
 const response=await page.goto(`${base}/${locale}`,{waitUntil:'domcontentloaded',timeout:120000});
 if(response.status()!==200)throw Error(`${locale} HTTP ${response.status()}`);
 await expect(page.locator('html')).toHaveAttribute('lang',locale);
 await expect(page.locator('h1')).toContainText('Luxury Jewellery.');
 await expect(page.locator('#collections .collection-item')).toHaveCount(6);
 await expect(page.locator('#field-name')).toBeVisible();
 await page.locator('link[rel="alternate"][hreflang]').first().waitFor({state:'attached'});
 const links=await page.locator('link[rel="alternate"][hreflang]').count();
 if(links<7)throw Error(`${locale}: only ${links} hreflang links`);
 console.log('PASS locale',locale);
}
await page.goto(`${base}/en`);await page.locator('.site-header .language-button').click();await page.getByRole('menuitem',{name:'Français'}).click();await page.waitForURL('**/fr');await expect(page.locator('html')).toHaveAttribute('lang','fr');console.log('PASS desktop language selector');
for(const [slug,name] of [['gold','Gold Jewellery'],['diamond','Diamond Jewellery'],['rings','Rings'],['necklaces','Necklaces'],['earrings','Earrings'],['bracelets','Bracelets']]){
 const response=await page.goto(`${base}/en/collections/${slug}`,{waitUntil:'domcontentloaded',timeout:120000});
 if(response.status()!==200)throw Error(`${slug} HTTP ${response.status()}`);
 await expect(page.locator('h1')).toContainText(name);
 if((await page.locator('.piece-card .button').count())<1)throw Error(`${slug} has no enquire button`);
 const wa=await page.locator('.piece-card a[href^="https://wa.me/"]').first().getAttribute('href');
 if(!wa||!wa.includes('text='))throw Error(`${slug} missing prefilled WhatsApp`);
 console.log('PASS collection',slug);
}
await page.goto(`${base}/en/collections/rings`);await page.locator('.piece-card .button').first().click();await page.waitForURL('**/en?piece=sculpted-band&collection=rings#enquiry');
await expect(page.locator('#field-piece')).toHaveValue('The Sculpted Band');await expect(page.locator('#field-collection')).toHaveValue('Rings');
const wa=await page.locator('.whatsapp-line a').getAttribute('href');if(!decodeURIComponent(wa).includes('The Sculpted Band'))throw Error('WhatsApp did not preserve selected piece');console.log('PASS product enquiry and WhatsApp prefill');
await page.locator('.enquiry-form button[type="submit"]').click();await expect(page.locator('#error-name')).toBeVisible();await expect(page.locator('#error-email')).toBeVisible();await expect(page.locator('#error-message')).toBeVisible();
await page.locator('#field-name').fill('Demo Visitor');await page.locator('#field-email').fill('demo@example.org');await page.locator('#field-message').fill('Please tell me about this piece.');await page.locator('.enquiry-form button[type="submit"]').click();await expect(page.locator('.form-status.success')).toContainText('No message was sent or saved');console.log('PASS form validation and honest demo success');
await page.goto(`${base}/en`);await page.locator('#signature').scrollIntoViewIfNeeded();const before=await page.locator('.signature-info h3').textContent();await page.locator('.signature-bottom .rail-controls button').last().click();await expect(page.locator('.signature-info h3')).not.toHaveText(before);console.log('PASS signature selector');
const direct=await page.request.post(`${base}/api/enquiry`,{headers:{'x-forwarded-for':'192.0.2.99'},data:{name:'X',email:'not-email',language:'en',message:'x'}});if(direct.status()!==422)throw Error(`Invalid server form returned ${direct.status()}`);
const bot=await page.request.post(`${base}/api/enquiry`,{headers:{'x-forwarded-for':'192.0.2.98'},data:{name:'Demo Person',email:'demo@example.org',language:'en',message:'Test enquiry',website:'spam'}});if(bot.status()!==422)throw Error(`Honeypot returned ${bot.status()}`);console.log('PASS server validation and honeypot');
await context.close();
const mobile=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',isMobile:true,hasTouch:true});await mobile.addInitScript(()=>sessionStorage.setItem('aalvis:intro','seen'));const mp=await mobile.newPage();mp.on('pageerror',e=>errors.push(e.message));mp.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await mp.goto(`${base}/en`,{waitUntil:'domcontentloaded'});
const dimensions=await mp.evaluate(()=>({inner:innerWidth,doc:document.documentElement.scrollWidth}));if(dimensions.doc>dimensions.inner)throw Error(`Mobile horizontal overflow: ${JSON.stringify(dimensions)}`);
await mp.locator('.site-header .language-button').click();await mp.getByRole('menuitem',{name:'Español'}).click();await mp.waitForURL('**/es');await expect(mp.locator('html')).toHaveAttribute('lang','es');await mp.locator('.menu-toggle').click();await expect(mp.locator('.mobile-nav')).toHaveClass(/open/);await expect(mp.locator('.mobile-nav nav a')).toHaveCount(7);await mp.locator('.mobile-nav nav a').nth(1).click();await expect(mp.locator('.mobile-nav')).not.toHaveClass(/open/);console.log('PASS mobile layout, language selector and menu');
await mobile.close();await browser.close();
if(errors.length){console.error('Browser errors:',errors);process.exit(1)}console.log('ALL TESTS PASSED');
