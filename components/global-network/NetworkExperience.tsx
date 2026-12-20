'use client';

import Link from 'next/link';
import {GlobalHeadline} from './GlobalHeadline';
import {NetworkScene} from './NetworkScene';
import {networkLocations, networkRoutes} from '@/lib/networkData';
import type {Locale} from '@/i18n/routing';

type Props = {locale: Locale};

/**
 * The full-bleed global network experience: headline, live 3D network, and the
 * only two pieces of chrome the page carries.
 */
export function NetworkExperience({locale}: Props) {
  return (
    <div className="network-experience">
      <NetworkScene locations={networkLocations} routes={networkRoutes} />
      <GlobalHeadline />
      <nav className="network-chrome" aria-label="AALVIS">
        <Link className="network-wordmark" href={`/${locale}`}>
          AALVIS
        </Link>
        <Link className="network-exit" href={`/${locale}/#story`}>
          Global presence
        </Link>
      </nav>
    </div>
  );
}
