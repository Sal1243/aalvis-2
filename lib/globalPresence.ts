import {cache} from 'react';
import {sanityFetch} from './sanity';

/**
 * Global presence data.
 *
 * The reference countries and cities below are the only things the globe,
 * the counters and the location cards ever render, so replacing this file
 * (or publishing Sanity `presenceLocation` documents) is all that is needed
 * to put real business data on the page. Nothing here is presented as a
 * confirmed AALVIS branch: every record carries `sample: true` until the
 * client supplies approved data, and the page shows a "sample data" tag plus
 * a notice whenever a record is still illustrative.
 */
export type PresenceLocation = {
  id: string;
  city: string;
  country: string;
  /** ISO 3166-1 alpha-2 code, used to match the country's border geometry. */
  iso2: string;
  region: string;
  branches: number;
  lat: number;
  lng: number;
  /** Branch name, once confirmed by the client. */
  branchName?: string;
  /** Street address, once confirmed by the client. */
  address?: string;
  description?: string;
  image?: string;
  sample: boolean;
};

export type Presence = {locations: PresenceLocation[]; source: 'sample' | 'cms'};

/** Countries shown as labelled reference markets on the globe. */
export const referenceCountryCodes = ['IN', 'SG', 'MY', 'AE', 'SA', 'GB', 'US', 'CA', 'AU', 'NZ'] as const;

const img = (name: string) => `/images/${name}.webp`;

/**
 * Illustrative locations only. Real coordinates (so the geography is honest),
 * but the branch counts, photos and descriptions are placeholder content and
 * must be replaced with approved business data before launch.
 */
export const samplePresence: PresenceLocation[] = [
  {id: 'chennai', city: 'Chennai', country: 'India', iso2: 'IN', region: 'Asia', branches: 2, lat: 13.0827, lng: 80.2707, description: 'Sample flagship entry used to illustrate the experience.', image: img('gold'), sample: true},
  {id: 'mumbai', city: 'Mumbai', country: 'India', iso2: 'IN', region: 'Asia', branches: 1, lat: 19.076, lng: 72.8777, description: 'Sample atelier entry — replace with approved details.', image: img('diamond'), sample: true},
  {id: 'singapore', city: 'Singapore', country: 'Singapore', iso2: 'SG', region: 'Asia', branches: 1, lat: 1.3521, lng: 103.8198, description: 'Sample Asia-Pacific entry.', image: img('campaign2'), sample: true},
  {id: 'kuala-lumpur', city: 'Kuala Lumpur', country: 'Malaysia', iso2: 'MY', region: 'Asia', branches: 1, lat: 3.139, lng: 101.6869, description: 'Sample entry — illustrative only.', image: img('necklace'), sample: true},
  {id: 'dubai', city: 'Dubai', country: 'United Arab Emirates', iso2: 'AE', region: 'Middle East', branches: 2, lat: 25.2048, lng: 55.2708, description: 'Sample gallery entry for the demonstration.', image: img('necklace'), sample: true},
  {id: 'riyadh', city: 'Riyadh', country: 'Saudi Arabia', iso2: 'SA', region: 'Middle East', branches: 1, lat: 24.7136, lng: 46.6753, description: 'Sample entry — illustrative only.', image: img('bracelet'), sample: true},
  {id: 'london', city: 'London', country: 'United Kingdom', iso2: 'GB', region: 'Europe', branches: 1, lat: 51.5072, lng: -0.1276, description: 'Sample European salon entry.', image: img('earrings'), sample: true},
  {id: 'new-york', city: 'New York', country: 'United States', iso2: 'US', region: 'North America', branches: 2, lat: 40.7128, lng: -74.006, description: 'Sample transatlantic location entry.', image: img('campaign1'), sample: true},
  {id: 'toronto', city: 'Toronto', country: 'Canada', iso2: 'CA', region: 'North America', branches: 1, lat: 43.6532, lng: -79.3832, description: 'Sample entry — illustrative only.', image: img('ring'), sample: true},
  {id: 'sydney', city: 'Sydney', country: 'Australia', iso2: 'AU', region: 'Oceania', branches: 1, lat: -33.8688, lng: 151.2093, description: 'Sample Oceania entry for the demonstration.', image: img('hero'), sample: true},
  {id: 'auckland', city: 'Auckland', country: 'New Zealand', iso2: 'NZ', region: 'Oceania', branches: 1, lat: -36.8485, lng: 174.7633, description: 'Sample entry — illustrative only.', image: img('campaign2'), sample: true}
];

/** Optional CMS override. Documents stay `sample: true` until the client clears the flag. */
export const presenceQuery = `*[_type == "presenceLocation"] | order(order asc){
  "id": _id, city, country, iso2, region, branches, lat, lng, branchName, address, description, "image": image.asset->url, sample
}`;

export const getPresence = cache(async (): Promise<Presence> => {
  const rows = await sanityFetch<Array<Partial<PresenceLocation>>>(presenceQuery);
  const usable = (rows ?? []).filter(
    (r) =>
      typeof r.id === 'string' &&
      typeof r.city === 'string' &&
      typeof r.country === 'string' &&
      typeof r.iso2 === 'string' &&
      typeof r.region === 'string' &&
      typeof r.branches === 'number' &&
      typeof r.lat === 'number' &&
      typeof r.lng === 'number'
  );
  if (!usable.length) return {locations: samplePresence, source: 'sample'};
  return {
    locations: usable.map((r) => ({
      id: r.id as string,
      city: r.city as string,
      country: r.country as string,
      iso2: ((r.iso2 as string) || '').toUpperCase(),
      region: r.region as string,
      branches: Math.max(0, Math.round(r.branches as number)),
      lat: Math.max(-90, Math.min(90, r.lat as number)),
      lng: ((((r.lng as number) + 540) % 360) - 180),
      branchName: r.branchName,
      address: r.address,
      description: r.description,
      image: r.image,
      sample: r.sample !== false
    })),
    source: 'cms'
  };
});

export type PresenceStats = {branches: number; countries: number; markets: number};

/** Totals are derived from the same records the globe renders — never hardcoded. */
export function presenceStats(locations: PresenceLocation[]): PresenceStats {
  return {
    branches: locations.reduce((sum, l) => sum + l.branches, 0),
    countries: new Set(locations.map((l) => l.iso2 || l.country)).size,
    markets: new Set(locations.map((l) => l.region)).size
  };
}

/** Cities grouped under their country, in the order the data arrives. */
export function groupByCountry(locations: PresenceLocation[]) {
  const map = new Map<string, {iso2: string; country: string; region: string; branches: number; cities: PresenceLocation[]}>();
  for (const location of locations) {
    const key = location.iso2 || location.country;
    const entry = map.get(key);
    if (entry) {
      entry.cities.push(location);
      entry.branches += location.branches;
    } else {
      map.set(key, {iso2: location.iso2, country: location.country, region: location.region, branches: location.branches, cities: [location]});
    }
  }
  return [...map.values()];
}

/** Regional-indicator flag emoji from an ISO 3166-1 alpha-2 code. */
export function flagEmoji(iso2: string) {
  if (!/^[A-Za-z]{2}$/.test(iso2)) return '';
  return String.fromCodePoint(...[...iso2.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Latitude/longitude to a unit vector (kept for the SVG fallback globe). */
export function latLngToVector(lat: number, lng: number, radius = 1) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return {
    x: -radius * Math.sin(phi) * Math.cos(theta),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta)
  };
}
