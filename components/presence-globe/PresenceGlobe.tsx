'use client';

import {useEffect, useRef, useState} from 'react';
import {createPresenceGlobe, type GlobeLocation, type GlobeRoute, type PresenceGlobeEngine} from './engine';

type Props = {
  locations: GlobeLocation[];
  routes: GlobeRoute[];
  /** Accessible description of the visual. */
  label: string;
  /** Caption shown under the globe while an aircraft is in the air. */
  flightLabel?: string;
};

/**
 * Client shell for the presence globe: owns the canvas container, the DOM label
 * layer and the reduced-motion switch, and hands the animation to the engine.
 */
export function PresenceGlobe({locations, routes, label, flightLabel = 'In flight'}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PresenceGlobeEngine | null>(null);
  const [flight, setFlight] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const labels = labelsRef.current;
    if (!container || !labels) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let engine: PresenceGlobeEngine;
    try {
      engine = createPresenceGlobe({
        container,
        labels,
        locations,
        routes,
        reduced: reduced.matches,
        onFlight: setFlight
      });
    } catch {
      // The parent renders the static SVG globe when WebGL is unavailable.
      container.dataset.failed = 'true';
      return;
    }
    engineRef.current = engine;
    const onReduced = (event: MediaQueryListEvent) => engine.setReduced(event.matches);
    reduced.addEventListener('change', onReduced);
    return () => {
      reduced.removeEventListener('change', onReduced);
      engine.dispose();
      engineRef.current = null;
    };
  }, [locations, routes]);

  return (
    <div className="presence-globe-stage">
      <div className="presence-globe-canvas-wrap" ref={containerRef} role="img" aria-label={label} />
      <div className="presence-globe-labels" ref={labelsRef} aria-hidden="true" />
      <p className="presence-globe-flight" aria-hidden="true">
        {flight ? (
          <>
            <span className="presence-globe-flight-dot" />
            {flightLabel} · {flight}
          </>
        ) : null}
      </p>
    </div>
  );
}
