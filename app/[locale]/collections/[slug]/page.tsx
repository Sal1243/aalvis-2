import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {getTranslations,setRequestLocale} from 'next-intl/server';
import {ArrowLeft,ArrowUpRight} from 'lucide-react';
import {getContent,whatsappHref} from '@/lib/content';
import {presentContent} from '@/lib/presentation';
import {alternateMetadata} from '@/lib/seo';
import type {Locale} from '@/i18n/routing';
import {ResponsiveImage} from '@/components/ResponsiveImage';
type Props={params:Promise<{locale:Locale;slug:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {locale,slug}=await params;const t=await getTranslations({locale});const content=await getContent();
  const {collections}=presentContent(content,locale,(key)=>t(key));const c=collections.find(x=>x.slug===slug);
  return {...await alternateMetadata(locale,`/collections/${encodeURIComponent(slug)}`),title:c?`${c.title} | AALVIS`:t('seo_title'),description:c?.description||t('seo_description')};
}
export default async function CollectionPage({params}:Props){
  const {locale,slug}=await params;setRequestLocale(locale);const t=await getTranslations({locale});const content=await getContent();const {collections,pieces}=presentContent(content,locale,(key)=>t(key));
  const collection=collections.find(c=>c.slug===slug);if(!collection)notFound();
  const selected=pieces.filter(p=>p.collectionSlugs.includes(slug));
  return <main id="main-content" className="collection-page">
    <section className="collection-hero"><div className="collection-hero-copy"><Link href={`/${locale}/#collections`} className="back-link"><ArrowLeft size={16}/>{t('back')}</Link><span className="eyebrow">{t('section_collections')}</span><h1>{collection.title}<em>.</em></h1><p>{collection.description}</p><a className="button button-dark" href="#collection-pieces"><span>{t('explore_gallery')}</span><ArrowUpRight size={16}/></a><span className="demo-inline">✦ {t('product_disclaimer')}</span></div><div className="collection-hero-image"><ResponsiveImage src={collection.image} alt={`${t('image_label')} ${collection.title}`} priority sizes="(max-width: 800px) 100vw, 55vw"/><span>{t('collection_caption')} / AALVIS</span></div></section>
    <section className="collection-pieces section-pad" id="collection-pieces"><div className="section-shell"><div className="section-heading" data-reveal><div><span className="eyebrow">{t('illustrative')}</span><h2>{t('collection_pieces')}</h2></div><p className="demo-inline">{t('product_disclaimer')}</p></div>
      {selected.length?<div className="piece-list">{selected.map((p,i)=>{
        const query=new URLSearchParams({piece:p.slug,collection:collection.slug});const wa=whatsappHref(content.site.whatsappNumber,`${t('wa_msg')} “${p.name}” (${collection.title}).`);
        return <article className="piece-card" key={p.slug} data-reveal><div className="piece-card-photo"><ResponsiveImage src={p.image} alt={`${t('image_label')} ${p.name}`} sizes="(max-width: 800px) 100vw, 50vw"/><span>0{i+1}</span></div><div className="piece-card-copy"><span className="mini-label">{collection.title}</span><h3>{p.name}</h3><p>{p.description}</p>{p.details&&<p>{p.details}</p>}<div className="piece-actions"><Link className="button button-dark" href={`/${locale}?${query.toString()}#enquiry`}><span>{t('enquire')}</span><ArrowUpRight size={16}/></Link><a className="text-link" href={wa} target="_blank" rel="noopener noreferrer">{t('wa_piece')} <ArrowUpRight size={14}/></a></div></div></article>;
      })}</div>:<p>{t('no_pieces')}</p>}
      <div className="collection-page-bottom"><Link href={`/${locale}/#collections`} className="text-link"><ArrowLeft size={15}/>{t('view_all')}</Link><Link href={`/${locale}?collection=${encodeURIComponent(collection.slug)}#enquiry`} className="text-link">{t('contact_us')} <ArrowUpRight size={15}/></Link></div>
    </div></section>
  </main>;
}
