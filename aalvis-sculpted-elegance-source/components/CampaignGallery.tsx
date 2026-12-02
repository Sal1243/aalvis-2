'use client';
import {useRef,useState} from 'react';
import {ArrowLeft,ArrowRight} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {ResponsiveImage} from './ResponsiveImage';
import type {PresentedCampaign} from '@/lib/presentation';
export function CampaignGallery({campaigns}:{campaigns:PresentedCampaign[]}){
  const t=useTranslations(); const [index,setIndex]=useState(0);const ref=useRef<HTMLDivElement>(null);
  function move(n:number){
    const next=Math.max(0,Math.min(campaigns.length-1,index+n));setIndex(next);
    if(ref.current?.classList.contains('is-pinned')) window.dispatchEvent(new CustomEvent('aalvis:campaign-go',{detail:next/Math.max(campaigns.length-1,1)}));
    else ref.current?.scrollBy({left:n*ref.current.clientWidth*.7,behavior:'smooth'});
  }
  return <div className="campaign-stage" data-campaign-stage>
    <div className="campaign-head" data-reveal>
      <div><span className="eyebrow">{t('section_campaign')}</span><h2>{t('campaign_heading')} <em>{t('campaign_emphasis')}</em></h2></div>
      <div className="campaign-head-right"><p>{t('campaign_intro')}</p><div className="rail-controls"><button onClick={()=>move(-1)} aria-label={t('prev')}><ArrowLeft size={17}/></button><button onClick={()=>move(1)} aria-label={t('next')}><ArrowRight size={17}/></button></div></div>
    </div>
    <div className="campaign-window" data-campaign-window ref={ref} role="region" tabIndex={0} aria-label={t('section_campaign')} onKeyDown={event=>{if(event.key==='ArrowRight'){event.preventDefault();move(1);}else if(event.key==='ArrowLeft'){event.preventDefault();move(-1);}}}>

      <div className="campaign-track" data-campaign-track>{campaigns.map((c,i)=><figure className={`campaign-item campaign-item-${i%3}`} key={`${c.image}-${i}`}><div className="campaign-picture"><ResponsiveImage src={c.image} alt={c.alt} sizes="(max-width: 700px) 82vw, 37vw"/></div><figcaption><span>0{i+1} / 0{campaigns.length}</span><strong>{c.title}</strong></figcaption></figure>)}</div>
    </div>
    <div className="campaign-foot"><span>{t('gallery_hint')}</span><span>✦</span><span>AALVIS / {t('tagline')}</span></div>
  </div>;
}
