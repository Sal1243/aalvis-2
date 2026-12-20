/**
 * Round-trip connections flown on the presence globe.
 *
 * Every endpoint is a location that already exists in `lib/globalPresence.ts`:
 * nothing here invents a market. Chennai (India) is the hub, so each route is a
 * return journey — India → market → India — and the list order decides the
 * launch sequence, starting with the India ↔ Singapore link.
 */
export type PresenceRoute = {from: string; to: string};

export const presenceRoutes: PresenceRoute[] = [
  {from: 'chennai', to: 'singapore'},
  {from: 'chennai', to: 'dubai'},
  {from: 'chennai', to: 'kuala-lumpur'},
  {from: 'chennai', to: 'riyadh'},
  {from: 'chennai', to: 'london'},
  {from: 'chennai', to: 'new-york'},
  {from: 'chennai', to: 'sydney'},
  {from: 'chennai', to: 'toronto'},
  {from: 'chennai', to: 'auckland'}
];
