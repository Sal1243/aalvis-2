import {cache} from 'react';
import {sanityFetch} from './sanity';
import type {Locale} from '@/i18n/routing';

type Localized = Partial<Record<Locale, string>>;
export type Collection = {slug:string; titleKey?:string; title?:Localized; description?:Localized; image:string; order?:number};
export type Piece = {slug:string; nameKey?:string; name?:Localized; description?:Localized; details?:Localized; image:string; collectionSlugs:string[]; order?:number};
export type Campaign = {title?:Localized; titleKey?:string; image:string; alt?:Localized};
export type Site = {heroImage:string; storyImage:string; craftImage:string; philosophyImage:string; whatsappNumber:string; contactEmail?:string; instagramUrl?:string; pinterestUrl?:string; seoTitle?:Localized; seoDescription?:Localized};
export type Content = {site:Site; collections:Collection[]; pieces:Piece[]; campaigns:Campaign[]};
const img = (name:string) => `/images/${name}.webp`;
export const demo:Content = {
  site: {heroImage:img('hero'), storyImage:img('campaign1'), craftImage:img('craft'), philosophyImage:img('campaign2'), whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || ''},
  collections: [
    {slug:'gold',titleKey:'c1',image:img('gold')}, {slug:'diamond',titleKey:'c2',image:img('diamond')},
    {slug:'rings',titleKey:'c3',image:img('ring')}, {slug:'necklaces',titleKey:'c4',image:img('necklace')},
    {slug:'earrings',titleKey:'c5',image:img('earrings')}, {slug:'bracelets',titleKey:'c6',image:img('bracelet')}
  ],
  pieces: [
    {slug:'sculpted-band',nameKey:'p1n',image:img('ring'),collectionSlugs:['rings','diamond']},
    {slug:'golden-hour-pendant',nameKey:'p2n',image:img('necklace'),collectionSlugs:['necklaces','gold']},
    {slug:'pearl-drop',nameKey:'p3n',image:img('earrings'),collectionSlugs:['earrings','diamond']},
    {slug:'heritage-cuff',nameKey:'p4n',image:img('bracelet'),collectionSlugs:['bracelets','gold']}
  ],
  campaigns: [
    {titleKey:'camp1',image:img('campaign1')}, {titleKey:'camp2',image:img('campaign2')},
    {titleKey:'camp3',image:img('hero')}, {titleKey:'camp4',image:img('necklace')}, {titleKey:'camp5',image:img('earrings')}
  ]
};
const query = `{
 "site": *[_type == "siteSettings"][0]{"heroImage":heroImage.asset->url,"storyImage":storyImage.asset->url,"craftImage":craftImage.asset->url,"philosophyImage":philosophyImage.asset->url,whatsappNumber,contactEmail,instagramUrl,pinterestUrl,seoTitle,seoDescription},
 "collections": *[_type == "collection" && defined(slug.current)] | order(order asc){"slug":slug.current,title,description,"image":image.asset->url,order},
 "pieces": *[_type == "piece" && defined(slug.current)] | order(order asc){"slug":slug.current,name,description,details,"image":image.asset->url,"collectionSlugs":collections[]->slug.current,order},
 "campaigns": *[_type == "campaign"] | order(order asc){title,alt,"image":image.asset->url}
}`;
// Individual image and contact fields can be edited independently in Studio.
export const getContent = cache(async ():Promise<Content> => {
  const cms = await sanityFetch<Partial<Content>>(query);
  if (!cms) return demo;
  const safeSite = Object.fromEntries(Object.entries(cms.site || {}).filter(([,value]) => value !== null && value !== undefined && value !== '')) as Partial<Site>;
  const valid = <T extends {image:string}>(items:T[]|undefined) => (items||[]).filter(item => typeof item.image === 'string' && item.image.length > 0);
  const collections=valid(cms.collections), pieces=valid(cms.pieces), campaigns=valid(cms.campaigns);
  return {site:{...demo.site,...safeSite},collections:collections.length?collections:demo.collections,pieces:pieces.length?pieces:demo.pieces,campaigns:campaigns.length?campaigns:demo.campaigns};
});
export function localized(value:Localized|undefined, locale:string, fallback=''):string {
  return value?.[locale as Locale] || value?.en || fallback;
}
export function whatsappHref(number:string, message:string) {
  const normalized=number.replace(/[^\d]/g,'');
  const target=/^\d{7,15}$/.test(normalized) ? normalized : '';
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}
export function responsiveSrcSet(src:string) {
  if (!/^\/images\/[a-z0-9-]+\.webp$/.test(src)) return undefined;
  return src.endsWith('/campaign1.webp') ? `${src.replace('.webp','-768.webp')} 428w, ${src} 768w` : `${src.replace('.webp','-768.webp')} 768w, ${src} 1408w`;
}
