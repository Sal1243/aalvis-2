import Link from 'next/link';
import {ArrowLeft} from 'lucide-react';
import {getTranslations} from 'next-intl/server';
import type {Locale} from '@/i18n/routing';
export async function LegalPage({locale,type}:{locale:Locale;type:'privacy'|'cookie'}){
 const t=await getTranslations({locale});
 return <main id="main-content" className="legal-page"><Link className="back-link" href={`/${locale}`}><ArrowLeft size={16}/>{t('nav_home')}</Link><span className="eyebrow">AALVIS / {t('concept_badge')}</span><h1 data-reveal>{t(type==='privacy'?'privacy_title':'cookie_title')}.</h1><p className="legal-notice" data-reveal>{t('legal_draft')}</p><div data-reveal><p>{t(type==='privacy'?'privacy_body':'cookie_body')}</p></div></main>;
}
