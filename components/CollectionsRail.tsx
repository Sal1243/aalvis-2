'use client';
import {useRef} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {ResponsiveImage} from './ResponsiveImage';
import type {PresentedCollection} from '@/lib/presentation';
import type {Locale} from '@/i18n/routing';
export function CollectionsRail({collections,locale}:{collections:PresentedCollection[];locale:Locale}) {
  const ref=useRef<HTMLDivElement>(null); const t=useTranslations();
  const drag=useRef({down:false,moved:false,start:0,scroll:0});
  const move=(direction:number)=>{const el=ref.current;if(el) el.scrollBy({left:direction*el.clientWidth*.62,behavior:'smooth'});};
  return <>
    <div className="rail-topline"><span>{t('drag')}</span><div className="rail-controls"><button onClick={()=>move(-1)} aria-label={t('prev')}><ArrowLeft size={17}/></button><button onClick={()=>move(1)} aria-label={t('next')}><ArrowRight size={17}/></button></div></div>
    <div className="collection-rail" ref={ref} role="region" tabIndex={0} aria-label={t('section_collections')} onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();move(1);}else if(e.key==='ArrowLeft'){e.preventDefault();move(-1);}}}
      onPointerDown={e=>{if(e.pointerType==='mouse'&&e.button===0&&ref.current) drag.current={down:true,moved:false,start:e.clientX,scroll:ref.current.scrollLeft};}}
      onPointerMove={e=>{if(!drag.current.down||!ref.current)return;const delta=e.clientX-drag.current.start;if(Math.abs(delta)>5){drag.current.moved=true;ref.current.classList.add('dragging');ref.current.scrollLeft=drag.current.scroll-delta;}}}
      onPointerUp={()=>{drag.current.down=false;ref.current?.classList.remove('dragging');}}
      onPointerLeave={()=>{drag.current.down=false;ref.current?.classList.remove('dragging');}}
      onClickCapture={e=>{if(drag.current.moved){e.preventDefault();e.stopPropagation();drag.current.moved=false;}}}>
      {collections.map((c,i)=><article className={`collection-item collection-item-${i%3}`} key={c.slug}>
        <Link className="collection-image" href={`/${locale}/collections/${encodeURIComponent(c.slug)}`} aria-label={`${t('view_collection')}: ${c.title}`}>
          <ResponsiveImage src={c.image} alt={`${t('image_label')} ${c.title}`} sizes="(max-width: 700px) 78vw, 34vw"/>
          <span className="image-corner"><ArrowUpRight size={19} strokeWidth={1.25}/></span>
        </Link>
        <div className="collection-caption"><div><span className="item-number">0{i+1} / 0{collections.length}</span><h3>{c.title}</h3></div><Link className="collection-text-link" href={`/${locale}/collections/${encodeURIComponent(c.slug)}`}>{t('view_collection')} <ArrowUpRight size={14}/></Link></div>
      </article>)}
    </div>
  </>;
}
