'use client';
import {LAND_DOTS_COARSE, decodeDots} from '@/lib/landDots';

type Props = {
  locations: {id: string; lat: number; lng: number; city?: string}[];
  selectedId: string;
  onSelect?: (id: string) => void;
  label: string;
};

const CENTRE_LNG = 55;

/** Orthographic projection used by the static fallback globe. */
function project(lat: number, lng: number) {
  const phi = (lat * Math.PI) / 180;
  const theta = ((lng - CENTRE_LNG) * Math.PI) / 180;
  return {
    x: Math.cos(phi) * Math.sin(theta),
    y: Math.sin(phi),
    z: Math.cos(phi) * Math.cos(theta)
  };
}

/**
 * Server-rendered, WebGL-free globe. Same land data as the 3D scene, projected
 * orthographically, so the page still reads as an elegant dotted world map when
 * hardware acceleration is unavailable or JavaScript never runs.
 */
export function PresenceGlobeFallback({locations, selectedId, onSelect, label}: Props) {
  const dots = decodeDots(LAND_DOTS_COARSE).filter((_, index) => index % 2 === 0);
  let path = '';
  for (const dot of dots) {
    const {x, y, z} = project(dot.lat, dot.lng);
    if (z <= 0.03) continue;
    path += `M${x.toFixed(3)} ${(-y).toFixed(3)}h.012v.012h-.012z`;
  }
  const visible = locations
    .map((location) => ({location, point: project(location.lat, location.lng)}))
    .filter(({point}) => point.z > 0.1);

  return <div className="presence-fallback" role="group" aria-label={label}>
    <svg viewBox="-1.18 -1.18 2.36 2.36" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="presence-fallback-sphere" cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#1d1a17"/>
          <stop offset="55%" stopColor="#101010"/>
          <stop offset="100%" stopColor="#050505"/>
        </radialGradient>
        <radialGradient id="presence-fallback-glow" cx="50%" cy="50%" r="50%">
          <stop offset="84%" stopColor="#b58a54" stopOpacity="0"/>
          <stop offset="100%" stopColor="#b58a54" stopOpacity="0.09"/>
        </radialGradient>
      </defs>
      <circle r="1.16" fill="url(#presence-fallback-glow)"/>
      <circle r="1" fill="url(#presence-fallback-sphere)"/>
      <circle r="1" fill="none" stroke="#b58a54" strokeOpacity="0.38" strokeWidth="0.0022"/>
      <g stroke="#8d6d43" strokeOpacity="0.14" fill="none" strokeWidth="0.003">
        {[-60, -30, 0, 30, 60].map((lat) => (
          <ellipse key={lat} cy={-Math.sin((lat * Math.PI) / 180)} rx={Math.cos((lat * Math.PI) / 180)} ry={Math.cos((lat * Math.PI) / 180) * 0.32} />
        ))}
        {[-120, -60, 0, 60, 120].map((lng) => (
          <ellipse key={lng} cy="0" rx={Math.abs(Math.cos(((lng - CENTRE_LNG) * Math.PI) / 180)) * 0.98} ry="1" opacity={Math.abs(Math.cos(((lng - CENTRE_LNG) * Math.PI) / 180)) * 0.9} />
        ))}
      </g>
      <path d={path} fill="#d9b98c" fillOpacity="0.8"/>
      {visible.map(({location, point}) => (
        <g key={location.id} transform={`translate(${point.x.toFixed(3)} ${(-point.y).toFixed(3)})`} className="presence-fallback-marker">
          <circle r={location.id === selectedId ? 0.03 : 0.022} className={location.id === selectedId ? 'is-selected' : ''}/>
          <circle r={location.id === selectedId ? 0.055 : 0.036} className="presence-fallback-halo"/>
        </g>
      ))}
    </svg>
    {onSelect && visible.map(({location, point}) => (
      <button
        key={location.id}
        type="button"
        className={`presence-fallback-pin ${location.id === selectedId ? 'is-selected' : ''}`}
        style={{left: `${(50 + point.x * 42.4).toFixed(2)}%`, top: `${(50 - point.y * 42.4).toFixed(2)}%`}}
        aria-label={location.city ?? location.id}
        aria-pressed={location.id === selectedId}
        onClick={() => onSelect(location.id)}>
        <span aria-hidden="true"/>
      </button>
    ))}
  </div>;
}
