import {headline} from '@/lib/networkData';

/**
 * Fixed headline. Lives in the DOM above the canvas so the camera can never
 * move it, and stays identical on every viewport size.
 */
export function GlobalHeadline() {
  return (
    <div className="network-headline">
      <p className="network-headline-primary">{headline.primary}</p>
      <p className="network-headline-secondary">{headline.secondary}</p>
    </div>
  );
}
