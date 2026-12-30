import {Suspense} from 'react';
import Link from 'next/link';
import {ArrowDown,ArrowRight,ArrowUpRight} from 'lucide-react';
import {getTranslations,setRequestLocale} from 'next-intl/server';
import {getContent} from '@/lib/content';
import {presentContent} from '@/lib/presentation';
import {getPresence, presenceStats} from '@/lib/globalPresence';
import {finalCta, hero, howWeWork, partnership, whatWeDo, whoWeAre} from '@/lib/companyContent';
import type {Locale} from '@/i18n/routing';
import {ResponsiveImage} from '@/components/ResponsiveImage';
import {HeroOrbital} from '@/components/HeroOrbital';
import {CollectionsRail} from '@/components/CollectionsRail';
import {SignatureGallery} from '@/components/SignatureGallery';
import {CraftAccordion} from '@/components/CraftAccordion';
import {CampaignGallery} from '@/components/CampaignGallery';
import {EnquiryForm} from '@/components/EnquiryForm';
import {StoryPresence} from '@/components/StoryPresence';

export default async function Home({params}:{params:Promise<{locale:Locale}>}) {
  const {locale}=await params;setRequestLocale(locale);const t=await getTranslations({locale});
  const content=await getContent();const {collections,pieces,campaigns}=presentContent(content,locale,(key)=>t(key));
  const deliveryReady=Boolean(process.env.RESEND_API_KEY&&process.env.ENQUIRY_TO_EMAIL&&process.env.ENQUIRY_FROM_EMAIL);
  // Global presence data now feeds the Our Story section instead of a separate page.
  const presence=await getPresence();
  const presenceTotals=presenceStats(presence.locations);
  return <main id="main-content">
    <section className="hero" id="home">
      <div className="hero-copy">
        <div className="hero-topline"><span className="short-line"/><span>{t('hero_label')}</span><span className="hero-top-index">01 — 06</span></div>
        <h1><span>{hero.lead}</span>{' '}<em>{hero.rest}</em></h1>
        <p className="hero-description">{hero.content}</p>
        <div className="hero-buttons"><a href="#enquiry" className="button button-dark"><span>{hero.button}</span><ArrowUpRight size={17}/></a><a href="#collections" className="hero-secondary">{t('hero_cta2')} <ArrowRight size={16}/></a></div>
        <div className="hero-bottom"><a href="#collections" className="scroll-down"><span className="scroll-circle"><ArrowDown size={15}/></span><span>{t('gallery_hint')}</span></a><span className="hero-edition">{t('concept_badge')}</span></div>
      </div>
      <div className="hero-visual">
        <div className="hero-image-wrap"><ResponsiveImage src={content.site.heroImage} alt={`${t('image_label')} ${t('hero_label')}`} priority sizes="(max-width: 800px) 100vw, 60vw"/>
          <div className="hero-image-shade"/>
          <div className="hero-photo-top"><span>✦</span> AALVIS / {t('tagline')}</div>
          <div className="hero-image-caption"><div className="hero-caption-star">✳</div><div><strong>{t('hero_caption')}</strong><span>{t('hero_caption_small')}</span></div><ArrowUpRight size={20} strokeWidth={1}/></div>
          <div className="hero-image-side">AALVIS — {t('tagline')}</div>
        </div>
        <HeroOrbital/>
      </div>
    </section>
    <div className="manifesto-strip" aria-hidden="true"><div>{Array.from({length:4},(_,i)=><span key={i}>AALVIS <b>✦</b> {t('tagline')} <b>✦</b> {t('our_world')} <b>✦</b></span>)}</div></div>
    <section className="collections-section section-pad" id="collections"><span className="anchor-target" id="services"/>
      <div className="section-shell"><div className="section-heading" data-reveal><div><span className="eyebrow">{t('section_collections')}</span><h2>{whatWeDo.heading}</h2></div><div className="section-heading-right"><p>{whatWeDo.intro}</p>
        <div className="services-split">
          <a className="text-link" href="#collection-rail">{whatWeDo.options[0].title} <ArrowUpRight size={15}/></a>
          <span className="services-or" aria-hidden="true">{whatWeDo.conjunction}</span>
          <div className="services-develop"><strong>{whatWeDo.options[1].title}</strong><p>{whatWeDo.options[1].description}</p><a className="text-link" href="#enquiry">{t('contact_us')} <ArrowUpRight size={15}/></a></div>
        </div>
      </div></div></div>
      <div id="collection-rail"><CollectionsRail collections={collections} locale={locale}/></div>
    </section>
    <section className="signature-section section-pad" id="signature">
      <div className="section-shell"><div className="section-heading" data-reveal><div><span className="eyebrow">{t('section_signature')}</span><h2>{t('sig_h2a')} <em>{t('sig_h2b')}</em></h2></div><div className="section-heading-right"><p>{t('sig_p')}</p><span className="demo-inline">✦ {t('product_disclaimer')}</span></div></div>
        <SignatureGallery pieces={pieces} collections={collections} locale={locale} number={content.site.whatsappNumber}/>
      </div>
    </section>
    <section className="story-section" id="story"><span className="anchor-target" id="about-us"/>
      <div className="story-layout">
        <div className="story-visual" data-reveal><div className="story-arch"><ResponsiveImage src={content.site.storyImage} alt={`${t('image_label')} ${whoWeAre.heading}`} className="parallax-image" sizes="(max-width: 850px) 100vw, 52vw"/></div><div className="story-img-caption"><span>✦</span><p>{t('our_world')}<small>{t('tagline')}</small></p></div></div>
        <div className="story-copy" data-reveal><span className="eyebrow">{t('section_story')}</span><h2>{whoWeAre.heading}</h2><div className="story-divider"/>{whoWeAre.paragraphs.map((paragraph)=><p key={paragraph.slice(0,28)}>{paragraph}</p>)}<a href="#enquiry" className="text-link">{t('story_cta')} <ArrowUpRight size={15}/></a><div className="story-quote">“{t('story_quote')}”</div></div>
      </div>
      <StoryPresence locations={presence.locations} totals={presenceTotals}/>
    </section>
    <section className="craft-section" id="craft"><span className="anchor-target" id="what-we-do"/>
      <div className="craft-layout"><div className="craft-visual" data-reveal><div className="craft-visual-border"/><div className="craft-img"><ResponsiveImage src={content.site.craftImage} alt={`${t('image_label')} ${t('craft_eyebrow')}`} className="parallax-image" sizes="(max-width: 900px) 100vw, 50vw"/></div><span className="craft-image-label">AALVIS / {t('craft_eyebrow')}</span></div>
        <div className="craft-copy" data-reveal><span className="eyebrow">{t('section_craft')}</span><h2>{howWeWork.heading}</h2><CraftAccordion steps={howWeWork.steps}/><span className="craft-star">✳</span></div></div>
    </section>
    <section className="campaign-section" id="campaign"><CampaignGallery campaigns={campaigns}/></section>
    <section className="philosophy-section section-pad" id="philosophy"><div className="philosophy-image" aria-hidden="true"><ResponsiveImage src={content.site.philosophyImage} alt="" sizes="(max-width: 800px) 1px, 15vw"/></div><div className="philosophy-inner" data-reveal><span className="eyebrow">{t('phil_eyebrow')}</span><span className="philosophy-star">✳</span><h2>{partnership.headingLead} <em>{partnership.headingRest}</em></h2>
      <div className="partnership-pillars">{partnership.pillars.map((pillar)=><article className="partnership-pillar" key={pillar.title}><h3>{pillar.title}</h3><p>{pillar.copy}</p></article>)}</div>
      <a href="#enquiry" className="text-link">{t('contact_us')} <ArrowUpRight size={15}/></a></div><div className="philosophy-side left">AALVIS / 02</div><div className="philosophy-side right">{t('tagline')} / 2026</div></section>
    <section className="enquiry-section" id="enquiry"><span className="anchor-target" id="contact"/><div className="section-shell"><div className="enquiry-heading" data-reveal><span className="eyebrow">{t('section_contact')}</span><h2>{finalCta.heading}</h2><p className="enquiry-lede">{finalCta.copy}</p></div><Suspense fallback={<div/>}><EnquiryForm collections={collections} pieces={pieces} locale={locale} number={content.site.whatsappNumber} deliveryReady={deliveryReady}/></Suspense></div></section>
  </main>;
}
