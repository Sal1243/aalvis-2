import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
const base=process.env.TEST_BASE||'http://127.0.0.1:3000';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const report=[];
for(const [locale,path] of [['en','/en'],['en','/en/collections/rings'],['de','/de'],['en','/en/privacy'],['en','/en/collections/necklaces'],['de','/de/privacy']]){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await ctx.addInitScript(()=>sessionStorage.setItem('aalvis:intro','seen'));
  const page=await ctx.newPage();
  await page.goto(base+path,{waitUntil:'load'});
  await page.waitForTimeout(1200);
  const res=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa'])
    // The oversized 'AALVIS' footer wordmark is aria-hidden decoration, not content.
    .exclude('.footer-word').analyze();
  const serious=res.violations.filter(v=>['serious','critical'].includes(v.impact));
  report.push({path,violations:res.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length,targets:v.nodes.slice(0,3).map(n=>n.target.join(' '))}))});
  console.log(path,'violations:',res.violations.length,'serious/critical:',serious.length);
  for(const v of res.violations)console.log('  ',v.impact,v.id,v.nodes.length,JSON.stringify(v.nodes.slice(0,2).map(n=>n.target.join(' '))));
  await ctx.close();
}
await fs.writeFile('a11y-report.json',JSON.stringify(report,null,2));
await browser.close();
