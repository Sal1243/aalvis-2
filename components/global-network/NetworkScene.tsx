'use client';

import {useEffect, useRef, useState} from 'react';
import {createNetworkEngine} from './engine';
import type {NetworkLocation, NetworkRoute} from '@/lib/networkData';

type Props = {
  locations: NetworkLocation[];
  routes: NetworkRoute[];
};

/**
 * Mounts the WebGL engine and the DOM label layer.
 *
 * React renders the markup once; everything that moves (rotation, camera,
 * arcs, labels) is driven inside the engine's own requestAnimationFrame loop,
 * so a running scene never triggers a React re-render.
 */
export function NetworkScene({locations, routes}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unsupported'>('loading');

  useEffect(() => {
    const container = containerRef.current;
    const labels = labelsRef.current;
    if (!container || !labels) return;

    let supported = false;
    try {
      const probe = document.createElement('canvas');
      supported = Boolean(
        probe.getContext('webgl2') || probe.getContext('webgl') || probe.getContext('experimental-webgl')
      );
    } catch {
      supported = false;
    }
    if (!supported) {
      setStatus('unsupported');
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const engine = createNetworkEngine({container, labels, locations, routes, reducedMotion});
    setStatus('ready');

    return () => engine.dispose();
  }, [locations, routes]);

  return (
    <div className={`network-stage is-${status}`} ref={containerRef} data-network-stage>
      <div className="network-labels" ref={labelsRef} aria-hidden="true">
        {locations.map((location) => (
          <span className="network-label" data-loc={location.id} key={location.id}>
            <i className="network-label-dot" />
            <span className="network-label-text">{location.short ?? location.name}</span>
          </span>
        ))}
      </div>

      {status === 'unsupported' && (
        <div className="network-fallback" role="img" aria-label="Dotted globe with golden connections between countries">
          <div className="network-fallback-globe" />
        </div>
      )}

      <ul className="sr-only">
        {locations.map((location) => (
          <li key={location.id}>{location.name}</li>
        ))}
      </ul>
    </div>
  );
}
