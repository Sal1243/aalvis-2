'use client';
import {useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight} from 'lucide-react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {useTranslations} from 'next-intl';
import {ResponsiveImage} from './ResponsiveImage';
import {whatsappHref} from '@/lib/content';
import type {PresentedCollection, PresentedPiece} from '@/lib/presentation';
import type {Locale} from '@/i18n/routing';
export function SignatureGallery({pieces,collections,locale,number}:{pieces:PresentedPiece[];collections:PresentedCollection[];locale:Locale;number:string}) {
  const t=useTranslations(); const [index,setIndex]=useState(0); const reduced=useReducedMotion();
  if(!pieces.length)return null;
  const p=pieces[index%pieces.length], primary=p.collectionSlugs[0]||'', collection=collections.find(c=>c.slug===primary);
  const wa=whatsappHref(number,`${t('wa_msg')} “${p.name}”${collection?` (${collection.title})`:''}.`);
  const params=new URLSearchParams({piece:p.slug,collection:primary});
  function move(n:number){setIndex(i=>(i+n+pieces.length)%pieces.length)}
  return <div className="signature-layout" data-reveal>
    <div className="signature-visual">
      <AnimatePresence mode="wait"><motion.div key={p.slug} className="signature-picture" initial={reduced?false:{opacity:0,scale:1.04}} animate={{opacity:1,scale:1}} exit={{opacity:0}} transition={{duration:.42}}><ResponsiveImage src={p.image} alt={`${t('image_label')} ${p.name}`} sizes="(max-width: 800px) 100vw, 58vw"/></motion.div></AnimatePresence>
      <div className="sig-image-tag"><span>✦</span><div>{t('our_world')}<small>{t('hero_caption_small')}</small></div></div>
      <div className="sig-image-number">0{index+1} <span>/ 0{pieces.length}</span></div>
    </div>
    <div className="signature-info">
      <div className="signature-info-inner">
        <span className="mini-label">{t('illustrative')} <i/></span>
        <AnimatePresence mode="wait"><motion.div key={p.slug} initial={reduced?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.3}}>
          <h3>{p.name}</h3><p className="sig-description">{p.description}</p>
          <div className="sig-meta"><span>{t('f_coll')}</span><strong>{collection?.title || '—'}</strong></div>
          {p.details && <div className="sig-meta"><span>{t('craft_eyebrow')}</span><strong>{p.details}</strong></div>}
          <div className="sig-actions"><Link className="button button-dark" href={`/${locale}?${params.toString()}#enquiry`}><span>{t('enquire')}</span><ArrowUpRight size={16}/></Link><a className="text-link" href={wa} target="_blank" rel="noopener noreferrer">{t('wa_piece')} <ArrowUpRight size={14}/></a></div>
        </motion.div></AnimatePresence>
        <div className="signature-bottom"><div className="signature-pagination">{pieces.map((piece,i)=><button key={piece.slug} className={i===index?'active':''} onClick={()=>setIndex(i)} aria-label={`${i+1}: ${piece.name}`} aria-current={i===index?'true':undefined}>0{i+1}</button>)}</div><div className="rail-controls"><button onClick={()=>move(-1)} aria-label={t('prev')}><ArrowLeft size={17}/></button><button onClick={()=>move(1)} aria-label={t('next')}><ArrowRight size={17}/></button></div></div>
      </div>
    </div>
  </div>;
}
