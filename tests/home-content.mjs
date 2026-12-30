/**
 * Home page content verification.
 *
 * Every string below is a second, independent transcription of the supplied
 * brief — deliberately duplicated instead of imported so the test cannot pass
 * just because the component and the source share one mistake.
 */
import {chromium} from '@playwright/test';
import fs from 'node:fs';

const base = 'http://127.0.0.1:3000';
const normalise = (s) => s.replace(/\s+/g, ' ').trim();

const HERO_TAGLINE = 'Luxury Jewellery. Crafted for Your Business.';
const HERO_BUTTON = 'Get in Touch';
const HERO_CONTENT =
  'Your partner in luxury gold, diamond and colour stone jewellery. Aalvis connects jewellery businesses across the US with the manufacturing expertise of Aakash Jewels, bringing together exceptional craftsmanship, custom design and dedicated business support.';

const WHO_WE_ARE = 'Who We Are';
const WHO_PARAGRAPHS = [
  'Aalvis serves as the exclusive US sales, consultation, and account management office for Aakash Jewels. We bridge the gap between American jewellery businesses and our global manufacturing headquarters—giving you direct factory access with local, US-based support.',
  'Our focus is simple: to make the journey of creating and sourcing fine jewellery seamless, dependable and rewarding for every business we work with.'
];

const WHAT_WE_DO = 'What We Do';
const WHAT_INTRO =
  'From gold and silver diamond jewellery to colour stone creations and specialised finishes, we support a wide range of luxury jewellery requirements.';
const OPTION_A = 'Explore Existing Designs';
const OPTION_B = 'Develop Your Own Collection';
const OPTION_B_COPY = 'Bring a completely new concept to life with our custom design and manufacturing capabilities.';
const CONJUNCTION = 'OR';

const PARTNERSHIP_HEADING = 'A Partnership Built Around Your Business';
const PILLARS = [
  ['20 Years of Expertise', 'Local communication, order coordination, and dedicated relationship management through Aalvis, backed directly by Aakash Jewels’ 2 decades of Manufacturing Heritage.'],
  ['Design to Manufacturing', 'In-house drawings, Corel designs, CAD development, renderings and manufacturing.'],
  ['A Dedicated US Partner', 'Direct communication, order negotiation and ongoing client relationships through Aalvis.']
];

const HOW_WE_WORK = 'How We Work';
const STEPS = [
  ['01', 'Understanding Your Requirements', 'We begin by understanding your business, design preferences, target market and specific requirements to help identify the right jewellery solutions for you.'],
  ['02', 'Bringing Your Ideas to Life', 'Whether you are selecting from existing designs or developing your own collection, we work closely with you through design development, drawings, CADs and renderings.'],
  ['03', 'Reviewing and Refining', 'We help you review designs and samples, gather feedback and make the necessary refinements before moving forward with production.'],
  ['04', 'Managing Your Order', 'From order discussions and production coordination to quality checks and shipping, we stay connected with you throughout the process, keeping your requirements and expectations at the center of every step.']
];

const FINAL_HEADING = "Let's Create Something Exceptional";
const FINAL_COPY =
  "Whether you're sourcing jewellery for your business or developing your own collection, Aalvis is ready to help bring your vision to life.";

const results = [];
const check = (name, ok, detail = '') => {
  results.push({name, ok, detail});
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};
const has = (text, needle, label) => check(label, normalise(text).includes(normalise(needle)), normalise(needle).slice(0, 60));

const browser = await chromium.launch({headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader']});
const context = await browser.newContext({viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

await page.addInitScript(() => sessionStorage.setItem('aalvis:intro', 'seen'));
const response = await page.goto(`${base}/en`, {waitUntil: 'networkidle'});
await page.waitForTimeout(800);

// ---------- no duplicate pages ----------
check('home page responds 200', response.status() === 200, String(response.status()));
const presenceStatus = await page.request.get(`${base}/en/global-presence`);
check('no separate Global Presence page', presenceStatus.status() === 404, String(presenceStatus.status()));
const companyStatus = await page.request.get(`${base}/en/company`);
check('no separate company page', companyStatus.status() === 404, String(companyStatus.status()));

// ---------- navigation ----------
const navLabels = await page.$$eval('.desktop-nav a', (links) => links.map((a) => a.textContent.trim()));
const contactLabel = (await page.locator('.nav-contact').textContent()).trim();
const fullNav = [...navLabels, contactLabel];
check('nav reads Services / What We Do / About Us / Contact Us',
  ['Services', 'What We Do', 'About Us', 'Contact Us'].join('|') === fullNav.map((label) => label.replace(/\s+/g, ' ').trim()).join('|'), fullNav.join(' | '));
for (const id of ['#services', '#what-we-do', '#about-us', '#contact']) {
  check(`nav anchor ${id} resolves to a section`, (await page.locator(id).count()) > 0);
}
const navText = (await page.locator('.site-header').innerText()).toLowerCase();
check('no Global Presence menu item', !navText.includes('global presence'));
check('no Company menu item', !/company/.test(navText));
check('Contact Us call to action in the header', /contact us/i.test(await page.locator('.nav-contact').innerText()));

// ---------- hero ----------
const heroText = await page.locator('#home').innerText();
has(heroText, HERO_TAGLINE, 'hero tagline is verbatim');
has(heroText, HERO_CONTENT, 'hero paragraph is verbatim');
// the shared .button style renders uppercase; the markup keeps the supplied casing
const heroButton = await page.locator('#home a.button').textContent();
check('hero button reads Get in Touch', normalise(heroButton) === HERO_BUTTON, normalise(heroButton));
check('hero button links to the enquiry section', (await page.locator('#home a.button').getAttribute('href')) === '#enquiry');

// ---------- what we do ----------
// .text-link is display-uppercase by design, so read raw text nodes
const what = normalise(await page.locator('#collections').textContent());
check('What We Do heading', (await page.locator('#collections h2').first().innerText()).trim() === WHAT_WE_DO);
has(what, WHAT_INTRO, 'What We Do intro is verbatim');
has(what, OPTION_A, 'Explore Existing Designs option present');
has(what, OPTION_B, 'Develop Your Own Collection option present');
has(what, OPTION_B_COPY, 'Develop Your Own Collection copy is verbatim');
check('the two options are separated by OR', /\bOR\b/.test(await page.locator('#collections .services-or').innerText()));

// ---------- who we are ----------
check('Our Story heading is Who We Are', (await page.locator('#story h2').first().innerText()).trim() === WHO_WE_ARE);
const storyText = normalise(await page.locator('#story .story-copy').innerText());
WHO_PARAGRAPHS.forEach((p, i) => has(storyText, p, `Who We Are paragraph ${i + 1} is verbatim`));

// ---------- partnership ----------
check('partnership heading is verbatim', normalise(await page.locator('#philosophy h2').innerText()) === PARTNERSHIP_HEADING, normalise(await page.locator('#philosophy h2').innerText()));
const pillarCards = await page.$$eval('#philosophy .partnership-pillar', (els) => els.map((el) => [el.querySelector('h3')?.textContent.trim(), el.querySelector('p')?.textContent]));
check('three partnership pillars', pillarCards.length === 3, `${pillarCards.length} pillars`);
PILLARS.forEach(([title, copy], i) => {
  check(`pillar ${i + 1} title: ${title}`, pillarCards[i]?.[0] === title, pillarCards[i]?.[0]);
  check(`pillar ${i + 1} copy is verbatim`, normalise(pillarCards[i]?.[1] ?? '') === normalise(copy));
});

// ---------- how we work ----------
check('process heading is How We Work', (await page.locator('#craft h2').innerText()).trim() === HOW_WE_WORK);
const stepRows = await page.$$eval('#craft .craft-row', (els) => els.map((el) => [el.querySelector('.craft-row-num')?.textContent.trim(), el.querySelector('.craft-row-title')?.textContent.trim(), el.querySelector('.craft-row-panel p')?.textContent]));
check('four process steps', stepRows.length === 4, `${stepRows.length} steps`);
STEPS.forEach(([number, title, copy], i) => {
  check(`step ${number} title: ${title}`, stepRows[i]?.[0] === number && stepRows[i]?.[1] === title, `${stepRows[i]?.[0]} ${stepRows[i]?.[1]}`);
  check(`step ${number} copy is verbatim`, normalise(stepRows[i]?.[2] ?? '') === normalise(copy));
});
const lastRow = page.locator('#craft .craft-row').nth(3);
await lastRow.locator('button').click();
await page.waitForTimeout(250);
check('step 04 expands on click', (await lastRow.locator('button').getAttribute('aria-expanded')) === 'true');

// ---------- global presence inside our story ----------
check('Global Presence block lives inside Our Story', (await page.locator('#story .story-presence').count()) === 1);
check('no Global Presence block outside Our Story', (await page.locator('.story-presence').count()) === 1);
const presenceText = normalise(await page.locator('#story .story-presence').innerText());
check('presence heading present', presenceText.includes('A World of Elegance, Connected.'));
check('presence stat labels present', /Total branches/i.test(presenceText) && /Countries served/i.test(presenceText) && /Regions/i.test(presenceText));
check('presence locations marked as sample data', /Sample locations/i.test(presenceText));
check('presence markets listed', /Chennai/.test(presenceText) && /Dubai/.test(presenceText));
// the Cesium globe mounts lazily once the block nears the viewport
await page.locator('#story .story-presence').scrollIntoViewIfNeeded();
let globeMounted = false;
for (let i = 0; i < 30 && !globeMounted; i += 1) {
  globeMounted = (await page.locator('#story .story-presence canvas').count()) >= 1;
  if (!globeMounted) await page.waitForTimeout(500);
}
check('presence globe canvas mounts on approach', globeMounted);
const storyOrder = await page.evaluate(() => {
  const copy = document.querySelector('#story .story-copy');
  const presence = document.querySelector('#story .story-presence');
  return Boolean(copy && presence && copy.compareDocumentPosition(presence) & Node.DOCUMENT_POSITION_FOLLOWING);
});
check('presence follows the story copy in the flow', storyOrder);

// ---------- closing call to action ----------
check('closing heading is verbatim', normalise(await page.locator('#enquiry h2').innerText()) === FINAL_HEADING, normalise(await page.locator('#enquiry h2').innerText()));
has(await page.locator('#enquiry').innerText(), FINAL_COPY, 'closing copy is verbatim');
check('enquiry form still present', (await page.locator('#enquiry form').count()) === 1);

// ---------- untouched features ----------
for (const id of ['collections', 'signature', 'story', 'craft', 'campaign', 'philosophy', 'enquiry']) {
  check(`section #${id} still present`, (await page.locator(`#${id}`).count()) === 1);
}
check('signature gallery intact', (await page.locator('#signature .signature-card, #signature [class*="signature"]').count()) > 0);
check('WhatsApp integration intact', (await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count()) > 0);
check('no runtime errors', errors.length === 0, errors.slice(0, 2).join(' / '));

// ---------- anchors and locales ----------
const anchorTargets = await page.$$eval('.desktop-nav a', (links) => links.map((a) => a.getAttribute('href')));
const anchorIds = await Promise.all(anchorTargets.map((href) => page.evaluate((h) => Boolean(document.querySelector(h.slice(h.indexOf('#')))), href)));
check('every nav anchor resolves', anchorIds.every(Boolean), anchorTargets.join(' '));

for (const locale of ['de', 'fr']) {
  const locPage = await context.newPage();
  await locPage.addInitScript(() => sessionStorage.setItem('aalvis:intro', 'seen'));
  await locPage.goto(`${base}/${locale}`, {waitUntil: 'domcontentloaded'});
  const text = normalise(await locPage.locator('main').innerText());
  check(`/${locale} renders the supplied copy`, text.includes(HERO_TAGLINE) && text.includes(WHO_WE_ARE));
  check(`/${locale} keeps presence in Our Story`, (await locPage.locator('#story .story-presence').count()) === 1);
  await locPage.close();
}

// ---------- mobile ----------
const mobile = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
const mp = await mobile.newPage();
await mp.addInitScript(() => sessionStorage.setItem('aalvis:intro', 'seen'));
await mp.goto(`${base}/en`, {waitUntil: 'domcontentloaded'});
await mp.waitForTimeout(500);
const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('no horizontal overflow at 390px', overflow <= 1, `${overflow}px`);
await mp.locator('.menu-toggle').click();
await mp.waitForTimeout(300);
const mobileLinks = await mp.$$eval('.mobile-nav nav a', (els) => els.map((a) => a.textContent.replace(/\s+/g, ' ').trim()));
check('mobile menu lists the four supplied destinations',
  ['Services', 'What We Do', 'About Us', 'Contact Us'].join('|') === mobileLinks.map((l) => l.replace(/^0\d/, '').trim()).join('|'), mobileLinks.join(' | '));
check('mobile menu has no Global Presence entry', !mobileLinks.join(' ').toLowerCase().includes('global presence'));
await mobile.close();
await context.close();
await browser.close();

const failed = results.filter((r) => !r.ok);
fs.mkdirSync('tests/out', {recursive: true});
fs.writeFileSync('tests/out/home-content.json', JSON.stringify(results, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
