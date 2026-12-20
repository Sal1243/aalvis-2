/**
 * Configuration for the real-time global network scene.
 *
 * Everything here is data only — add a location or a route and the scene picks
 * it up: coordinates drive the 3D anchors, the labels, the arc geometry and the
 * order in which the golden waves are drawn.
 */

export type NetworkLocation = {
  id: string;
  /** Full name, used for the accessible list. */
  name: string;
  /** Optional short form drawn next to the marker. */
  short?: string;
  /** Real coordinates, degrees. */
  lat: number;
  lon: number;
  /** Optional short code used in data attributes / analytics. */
  code?: string;
};

export type NetworkRoute = {
  id: string;
  from: string;
  to: string;
  /** Seconds into the network cycle when the wave leaves the origin. */
  start: number;
  /** Seconds the wave takes to travel the whole arc. */
  draw: number;
  /** Optional altitude of the arc, in globe radii. Defaults to a distance-based value. */
  lift?: number;
};

export const networkLocations: NetworkLocation[] = [
  {id: 'india', name: 'India', lat: 21.15, lon: 79.09, code: 'IN'},
  {id: 'uae', name: 'United Arab Emirates', short: 'UAE', lat: 23.42, lon: 53.85, code: 'AE'},
  {id: 'qatar', name: 'Qatar', lat: 25.35, lon: 51.18, code: 'QA'},
  {id: 'malaysia', name: 'Malaysia', lat: 4.21, lon: 101.98, code: 'MY'},
  {id: 'singapore', name: 'Singapore', lat: 1.35, lon: 103.82, code: 'SG'},
  {id: 'canada', name: 'Canada', lat: 56.13, lon: -106.35, code: 'CA'}
];

export const networkRoutes: NetworkRoute[] = [
  {id: 'india-uae', from: 'india', to: 'uae', start: 1.2, draw: 1.5},
  {id: 'india-qatar', from: 'india', to: 'qatar', start: 3.0, draw: 1.5},
  {id: 'india-malaysia', from: 'india', to: 'malaysia', start: 4.7, draw: 1.45},
  {id: 'india-singapore', from: 'india', to: 'singapore', start: 6.3, draw: 1.45},
  {id: 'uae-qatar', from: 'uae', to: 'qatar', start: 8.0, draw: 1.1},
  {id: 'india-canada', from: 'india', to: 'canada', start: 9.4, draw: 2.5},
  {id: 'singapore-canada', from: 'singapore', to: 'canada', start: 12.3, draw: 2.6},
  {id: 'uae-canada', from: 'uae', to: 'canada', start: 15.3, draw: 2.5},
  {id: 'malaysia-singapore', from: 'malaysia', to: 'singapore', start: 18.1, draw: 1.0},
  {id: 'qatar-malaysia', from: 'qatar', to: 'malaysia', start: 19.4, draw: 2.1}
];

/** Length of one full network cycle, in seconds. */
export const NETWORK_CYCLE = 26;
/** The last two seconds of a cycle fade the network out so the restart is never abrupt. */
export const NETWORK_FADE = 2.4;
/** Seconds a completed route keeps sending travelling waves. */
export const NETWORK_WAVE_PERIOD = 2.8;

export const headline = {
  primary: 'Manufacturer & Exporter of',
  secondary: 'Finest Gold Jewellery in The World.'
};

export const palette = {
  background: '#000000',
  globe: '#0d0f11',
  dot: '#c9c9c4',
  outline: 'rgba(190,192,190,0.16)',
  gold: '#f0d49a',
  goldDeep: '#c19a5f',
  label: 'rgba(244,242,237,0.94)',
  labelGold: '#d8b273'
};
