import type {Metadata} from 'next';
import {setRequestLocale} from 'next-intl/server';
import {alternateMetadata} from '@/lib/seo';
import {NetworkExperience} from '@/components/global-network/NetworkExperience';
import type {Locale} from '@/i18n/routing';

type Props = {params: Promise<{locale: Locale}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const title = 'Global Network | AALVIS';
  const description =
    'A real-time dotted globe of the AALVIS world, with golden routes travelling between India, the Gulf, South-East Asia and North America.';
  return {
    ...(await alternateMetadata(locale, '/global-network')),
    title,
    description,
    openGraph: {title, description, type: 'website', locale}
  };
}

export default async function GlobalNetworkPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return (
    <main id="main-content" className="network-page">
      <NetworkExperience locale={locale} />
    </main>
  );
}
