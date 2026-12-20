'use client';

import {useEffect, useMemo, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {PresenceGlobeFallback} from './PresenceGlobeFallback';
import {PresenceGlobe} from './presence-globe/PresenceGlobe';
import {presenceRoutes} from '@/lib/presenceRoutes';
import type {PresenceLocation, PresenceStats} from '@/lib/globalPresence';

type Props = {
  locations: PresenceLocation[];
  totals: PresenceStats;
};

/**
 * Global Presence, embedded inside the Our Story section.
 *
 * Same markets, same sample-data rules as before — visualised as a softly lit
 * 3D globe with glowing location dots, crisp country labels and continuous
 * round-trip flights between India and each reference market.
 */
export function StoryPresence({locations, totals}: Props) {
  const t = useTranslations();
  const [webgl, setWebgl] = useState<'pending' | 'yes' | 'no'>('pending');
  const [nearView, setNearView] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const probe = document.createElement('canvas');
      setWebgl(probe.getContext('webgl2') || probe.getContext('webgl') ? 'yes' : 'no');
    } catch {
      setWebgl('no');
    }
  }, []);

  // The globe only boots once it approaches the viewport.
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    if (!('IntersectionObserver' in window)) {
      setNearView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearView(true);
          observer.disconnect();
        }
      },
      {rootMargin: '600px 0px'}
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const globeLocations = useMemo(
    () => locations.map(({id, city, country, lat, lng}) => ({id, city, country, lat, lng})),
    [locations]
  );

  const markets = useMemo(() => {
    const byCountry = new Map<string, string[]>();
    locations.forEach((location) => {
      const list = byCountry.get(location.country) ?? [];
      if (!list.includes(location.city)) list.push(location.city);
      byCountry.set(location.country, list);
    });
    return [...byCountry.entries()];
  }, [locations]);

  return (
    <div className="story-presence" id="presence">
      <div className="story-presence-head" data-reveal>
        <span className="eyebrow">{t('nav_presence')}</span>
        <h3>
          {t('presence_h1a')} <em>{t('presence_h1b')}</em>
        </h3>
        <p>{t('presence_sub')}</p>
      </div>

      <div className="story-presence-body">
        <div className="story-presence-globe" data-reveal>
          <div className="presence-globe" ref={stageRef}>
            {webgl === 'no' ? (
              <PresenceGlobeFallback
                locations={locations.map((location) => ({id: location.id, lat: location.lat, lng: location.lng, city: location.city}))}
                selectedId={locations[0]?.id ?? ''}
                label={t('presence_globe_label')}
              />
            ) : (
              webgl === 'yes' &&
              nearView && (
                <PresenceGlobe
                  locations={globeLocations}
                  routes={presenceRoutes}
                  label={t('presence_globe_label')}
                  flightLabel={t('presence_flight_label')}
                />
              )
            )}
          </div>
          <span className="story-presence-caption">AALVIS / {t('nav_presence')}</span>
        </div>

        <div className="story-presence-side" data-reveal>
          <dl className="story-presence-stats">
            <div>
              <dt>{t('presence_stats_branches')}</dt>
              <dd>{totals.branches}</dd>
            </div>
            <div>
              <dt>{t('presence_stats_countries')}</dt>
              <dd>{totals.countries}</dd>
            </div>
            <div>
              <dt>{t('presence_stats_regions')}</dt>
              <dd>{totals.markets}</dd>
            </div>
          </dl>

          <ul className="story-presence-markets">
            {markets.map(([country, list]) => (
              <li key={country}>
                <strong>{country}</strong>
                <span>{list.join(' · ')}</span>
              </li>
            ))}
          </ul>

          <p className="story-presence-note">{t('presence_notice')}</p>
          <span className="story-presence-credit">{t('presence_credit')}</span>
        </div>
      </div>
    </div>
  );
}
