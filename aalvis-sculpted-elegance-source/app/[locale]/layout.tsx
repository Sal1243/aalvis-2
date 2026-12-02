import type {Metadata} from 'next';
import {hasLocale,NextIntlClientProvider} from 'next-intl';
import {getMessages,getTranslations,setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing,type Locale} from '@/i18n/routing';
import {getContent,localized} from '@/lib/content';
import {presentContent} from '@/lib/presentation';
import {alternateMetadata} from '@/lib/seo';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {Preloader} from '@/components/Preloader';
import {MotionSystem} from '@/components/MotionSystem';
import {PageMotion} from '@/components/PageMotion';
import {CustomCursor} from '@/components/CustomCursor';
import '@/app/globals.css';

// Canonical URLs use the current preview host unless a production URL is configured.
// Sanity fetches retain their 60-second revalidation cache on dynamic routes.
export const dynamic = 'force-dynamic';
type Props={children:React.ReactNode;params:Promise<{locale:string}>};
export function generateStaticParams(){return routing.locales.map(locale=>({locale}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {locale}=await params;const safe=hasLocale(routing.locales,locale)?locale:'en';
  const t=await getTranslations({locale:safe});const content=await getContent();
  const base=await alternateMetadata(safe);
  const title=localized(content.site.seoTitle,safe,t('seo_title'));
  const description=localized(content.site.seoDescription,safe,t('seo_description'));
  return {...base,title,description,openGraph:{title,description,type:'website',locale:safe,images:[{url:content.site.heroImage}]} };
}
export default async function RootLayout({children,params}:Props){
  const {locale}=await params;if(!hasLocale(routing.locales,locale))notFound();
  setRequestLocale(locale);
  const messages=await getMessages();const t=await getTranslations({locale});
  const content=await getContent(); const {collections}=presentContent(content,locale,(key)=>t(key));
  return <html lang={locale}><body><NextIntlClientProvider messages={messages}>
    <a className="skip-link" href="#main-content">{t('skip')}</a><Preloader/><Header locale={locale as Locale}/>
    <PageMotion>{children}</PageMotion><CustomCursor/><Footer locale={locale as Locale} site={content.site} collections={collections}/><MotionSystem/>
  </NextIntlClientProvider></body></html>;
}
