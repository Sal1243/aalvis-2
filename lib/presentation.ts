import {localized, type Content} from './content';
export type PresentedCollection = {slug:string;title:string;description:string;image:string};
export type PresentedPiece = {slug:string;name:string;description:string;details:string;image:string;collectionSlugs:string[]};
export type PresentedCampaign = {title:string;image:string;alt:string};
export function presentContent(content:Content, locale:string, t:(key:string)=>string) {
  const collections:PresentedCollection[]=content.collections.map(c=>({slug:c.slug,title:localized(c.title,locale,c.titleKey?t(c.titleKey):c.slug),description:localized(c.description,locale,t('collection_intro')),image:c.image}));
  const pieces:PresentedPiece[]=content.pieces.map(p=>({slug:p.slug,name:localized(p.name,locale,p.nameKey?t(p.nameKey):p.slug),description:localized(p.description,locale,t('product_description')),details:localized(p.details,locale),image:p.image,collectionSlugs:p.collectionSlugs||[]}));
  const campaigns:PresentedCampaign[]=content.campaigns.map(c=>({title:localized(c.title,locale,c.titleKey?t(c.titleKey):t('camp_k')),image:c.image,alt:localized(c.alt,locale,t('product_disclaimer'))}));
  return {collections,pieces,campaigns};
}
