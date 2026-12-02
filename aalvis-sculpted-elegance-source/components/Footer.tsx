import Link from 'next/link';
import {getTranslations} from 'next-intl/server';
import {ArrowUpRight, MessageCircle} from 'lucide-react';
import {Logo} from './Header';
import {LanguageSwitcher} from './LanguageSwitcher';
import {whatsappHref, type Site} from '@/lib/content';
import type {PresentedCollection} from '@/lib/presentation';
import type {Locale} from '@/i18n/routing';
export async function Footer({locale,site,collections}:{locale:Locale;site:Site;collections:PresentedCollection[]}){
  const t=await getTranslations({locale});
  const links=[['nav_home','home'],['nav_collections','collections'],['nav_signature','signature'],['nav_story','story'],['nav_craft','craft'],['nav_gallery','campaign'],['nav_contact','enquiry']] as const;
  return <>
    <footer className="footer">
      <div className="footer-top"><div className="footer-brand"><Logo locale={locale} light/><p>{t('footer_desc')}</p><span className="footer-ornament">✳</span></div>
        <div className="footer-column"><h3>{t('foot_nav')}</h3>{links.map(([key,id])=><Link key={key} href={`/${locale}/#${id}`}>{t(key)}</Link>)}</div>
        <div className="footer-column"><h3>{t('foot_coll')}</h3>{collections.map(c=><Link key={c.slug} href={`/${locale}/collections/${encodeURIComponent(c.slug)}`}>{c.title}</Link>)}</div>
        <div className="footer-column footer-contact"><h3>{t('foot_contact')}</h3><Link href={`/${locale}/#enquiry`}>{t('contact_us')} <ArrowUpRight size={13}/></Link><a href={whatsappHref(site.whatsappNumber,t('wa_general'))} target="_blank" rel="noopener noreferrer">WhatsApp <ArrowUpRight size={13}/></a>{site.contactEmail&&<a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>}{site.instagramUrl&&<a href={site.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram <ArrowUpRight size={13}/></a>}{site.pinterestUrl&&<a href={site.pinterestUrl} target="_blank" rel="noopener noreferrer">Pinterest <ArrowUpRight size={13}/></a>}{!site.instagramUrl&&!site.pinterestUrl&&<span className="footer-pending">{t('social_pending')}</span>}</div>
      </div>
      <div className="footer-word" aria-hidden="true">AALVIS</div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} AALVIS · {t('footer_demo')}</span><div><Link href={`/${locale}/privacy`}>{t('privacy_title')}</Link><Link href={`/${locale}/cookies`}>{t('cookie_title')}</Link><LanguageSwitcher locale={locale} footer/></div></div>
    </footer>
    <a className="floating-whatsapp" href={whatsappHref(site.whatsappNumber,t('wa_general'))} target="_blank" rel="noopener noreferrer" aria-label={t('wa_btn')} title={site.whatsappNumber?t('wa_btn'):t('wa_demo')}><MessageCircle size={21} strokeWidth={1.5}/><span>WhatsApp</span></a>
  </>;
}
