import * as THREE from 'three';
import {LAND_DOTS_COARSE, decodeDots} from '@/lib/landDots';

/**
 * AALVIS presence globe.
 *
 * A framework-free Three.js renderer for the Global Presence block inside Our
 * Story: one softly lit sphere, a whisper-faint field of land points, glowing
 * gold location markers, crisp DOM country labels and continuous round-trip
 * flights between the reference markets.
 *
 * There are no country outlines, no borders and no imagery: the geography is
 * implied by the point field and the markers, so the earth reads as a dark,
 * softly lit object rather than a map. React only mounts the engine — the
 * render loop never touches React state.
 */

const DEG = Math.PI / 180;

export type GlobeLocation = {id: string; city: string; country: string; lat: number; lng: number};
export type GlobeRoute = {from: string; to: string};

type Options = {
  container: HTMLElement;
  labels: HTMLElement;
  locations: GlobeLocation[];
  routes: GlobeRoute[];
  reduced: boolean;
  /** Called with the route currently in the air, or null when the sky is clear. */
  onFlight?: (text: string | null) => void;
};

export type PresenceGlobeEngine = {dispose: () => void; setReduced: (value: boolean) => void};

/** Geographic point → unit vector. x east, y north, z through the prime-meridian plane. */
function latLon(lat: number, lng: number, radius = 1) {
  const phi = lat * DEG;
  const lam = lng * DEG;
  return new THREE.Vector3(
    Math.cos(phi) * Math.cos(lam) * radius,
    Math.sin(phi) * radius,
    Math.cos(phi) * Math.sin(lam) * radius
  );
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ shaders */

const sphereVertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPosW = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/**
 * Warm espresso sphere with a soft key light from the upper left and a
 * champagne fresnel rim — the surface never goes flat black, and there is no
 * coastline, border or imagery anywhere on it.
 */
const sphereFragment = /* glsl */ `
  uniform vec3 uShadow;
  uniform vec3 uLit;
  uniform vec3 uFill;
  uniform vec3 uRim;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 v = normalize(cameraPosition - vPosW);
    vec3 key = normalize(vec3(-0.78, 0.58, 0.30));   // soft key, upper left
    vec3 fill = normalize(vec3(0.72, -0.30, 0.55));  // cool fill, lower right
    vec3 bounce = normalize(vec3(0.1, -0.92, 0.38));  // warm bounce from below
    float dKey = clamp(dot(n, key), 0.0, 1.0);
    float dFill = clamp(dot(n, fill), 0.0, 1.0);
    float dBounce = clamp(dot(n, bounce), 0.0, 1.0);
    vec3 colour = uShadow + uLit * pow(dKey, 1.9) + uFill * pow(dFill, 2.6) + vec3(0.34, 0.27, 0.19) * pow(dBounce, 3.0);
    // satin sheen where the key light reflects
    float glint = pow(clamp(dot(reflect(-key, n), v), 0.0, 1.0), 90.0);
    float sheen = pow(clamp(dot(reflect(-key, n), v), 0.0, 1.0), 16.0) * 0.20 + glint * 0.55;
    colour += sheen;
    // champagne rim so the silhouette separates from the ivory page
    float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.8);
    colour += uRim * rim * (0.45 + 0.55 * dKey);
    gl_FragColor = vec4(colour, 1.0);
  }
`;

const dotVertex = /* glsl */ `
  attribute float aSeed;
  uniform float uPixelScale;
  varying float vFade;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec3 n = normalize(mat3(modelMatrix) * normal);
    vec3 v = normalize(cameraPosition - world.xyz);
    vFade = smoothstep(-0.08, 0.5, dot(n, v));
    gl_Position = projectionMatrix * viewMatrix * world;
    gl_PointSize = (1.35 + 0.55 * aSeed) * uPixelScale;
  }
`;

const dotFragment = /* glsl */ `
  uniform vec3 uColour;
  uniform float uOpacity;
  varying float vFade;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = dot(c, c);
    if (d > 0.25) discard;
    float edge = smoothstep(0.25, 0.12, d);
    gl_FragColor = vec4(uColour, uOpacity * vFade * edge);
  }
`;

/**
 * Flight path: a dotted great-circle arc. The route is always faintly visible
 * (so the network never disappears), and a brighter dotted trail follows each
 * aircraft as it travels.
 */
const arcVertex = /* glsl */ `
  attribute float aT;
  attribute float aNormalZ;
  uniform float uPixelScale;
  varying float vAlpha;
  varying float vT;
  varying float vFront;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    // analytic occlusion by the unit sphere at the origin, so no route line can
    // ever be drawn outside the globe's silhouette
    vec3 ro = cameraPosition;
    vec3 rd = normalize(world.xyz - ro);
    float tca = dot(-ro, rd);
    float dist2 = dot(ro, ro) - tca * tca;
    float hit = tca - sqrt(max(1.0 - dist2, 0.0));
    float toPoint = distance(world.xyz, ro);
    float hidden = step(0.0, tca) * step(dist2, 1.0) * step(hit, toPoint);
    vec3 n = normalize(mat3(modelMatrix) * normal);
    vec3 v = normalize(cameraPosition - world.xyz);
    float outside = smoothstep(0.80, 0.97, dist2);
    vFront = (1.0 - hidden) * (1.0 - outside) * smoothstep(-0.05, 0.2, dot(n, v));
    vT = aT;
    vAlpha = 1.0;
    gl_Position = projectionMatrix * viewMatrix * world;
    gl_PointSize = (aNormalZ > 0.5 ? 3.2 : 2.3) * uPixelScale;
  }
`;

const arcFragment = /* glsl */ `
  uniform vec3 uColour;
  uniform float uHead;
  uniform float uTrail;
  uniform float uOpacity;
  varying float vAlpha;
  varying float vT;
  varying float vFront;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = dot(c, c);
    if (d > 0.25) discard;
    float edge = smoothstep(0.25, 0.05, d);
    float travelled = step(vT, uHead);
    float behind = uHead - vT;
    float trail = travelled * (1.0 - smoothstep(uTrail * 0.25, uTrail, behind));
    float alpha = (0.20 + trail * 0.62) * vFront * edge * uOpacity;
    gl_FragColor = vec4(uColour, alpha);
  }
`;

/* ---------------------------------------------------------------- textures */

function radialTexture(inner: string, mid: string, outer: string, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.42, mid);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function ringTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.strokeStyle = 'rgba(255,241,214,0.95)';
  ctx.lineWidth = size * 0.045;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Small paper-plane silhouette: slim, elegant, readable at ~8 px. */
function aircraftGeometry() {
  const geometry = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    // nose, left wing, right wing
    0, 0, 0.55, -0.34, 0.02, -0.36, 0, 0.06, -0.16,
    0, 0, 0.55, 0, 0.06, -0.16, 0.34, 0.02, -0.36,
    // tail fin
    0, 0.06, -0.16, 0, 0.2, -0.4, 0, 0.02, -0.44
  ]);
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/* ------------------------------------------------------------------- engine */

export function createPresenceGlobe({
  container,
  labels,
  locations,
  routes,
  reduced,
  onFlight
}: Options): PresenceGlobeEngine {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'});
  renderer.setClearAlpha(0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'presence-globe-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  const cameraHome = new THREE.Vector3(0, 0.646, 5.05);
  camera.position.copy(cameraHome);
  camera.lookAt(0, 0, 0);

  /** Fixed axial tilt; the spin happens on the inner group. */
  const tilt = new THREE.Group();
  tilt.rotation.z = -0.32;
  scene.add(tilt);

  const globe = new THREE.Group();
  tilt.add(globe);

  /* --- the sphere ------------------------------------------------------- */
  const sphereMaterial = new THREE.ShaderMaterial({
    vertexShader: sphereVertex,
    fragmentShader: sphereFragment,
    uniforms: {
      uShadow: {value: new THREE.Color('#1f1711')},
      uLit: {value: new THREE.Color('#cfb694')},
      uFill: {value: new THREE.Color('#33291f')},
      uRim: {value: new THREE.Color('#f4dcab').multiplyScalar(0.42)}
    }
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 72), sphereMaterial);
  globe.add(sphere);

  const highlightTex = radialTexture('rgba(255,246,226,0.55)', 'rgba(255,240,214,0.10)', 'rgba(255,238,210,0)');
  const highlight = new THREE.Sprite(new THREE.SpriteMaterial({
    map: highlightTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.22
  }));
  highlight.scale.set(1.15, 1.15, 1);
  highlight.position.copy(new THREE.Vector3(-0.78, 0.58, 0.30).normalize().multiplyScalar(0.62));
  globe.add(highlight);

  /* --- whisper-faint land points ---------------------------------------- */
  const landPoints = decodeDots(LAND_DOTS_COARSE);
  const landGeometry = new THREE.BufferGeometry();
  const landPositions = new Float32Array(landPoints.length * 3);
  const landSeeds = new Float32Array(landPoints.length);
  landPoints.forEach((point, index) => {
    const v = latLon(point.lat, point.lng, 1.0015);
    landPositions[index * 3] = v.x;
    landPositions[index * 3 + 1] = v.y;
    landPositions[index * 3 + 2] = v.z;
    landSeeds[index] = Math.random();
  });
  landGeometry.setAttribute('position', new THREE.BufferAttribute(landPositions, 3));
  landGeometry.setAttribute('normal', new THREE.BufferAttribute(landPositions.slice(), 3));
  landGeometry.setAttribute('aSeed', new THREE.BufferAttribute(landSeeds, 1));
  const landMaterial = new THREE.ShaderMaterial({
    vertexShader: dotVertex,
    fragmentShader: dotFragment,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPixelScale: {value: 1},
      uColour: {value: new THREE.Color('#ffe7bf')},
      uOpacity: {value: 0.24}
    }
  });
  globe.add(new THREE.Points(landGeometry, landMaterial));

  /* --- markers ----------------------------------------------------------- */
  const haloMap = radialTexture('rgba(255,232,190,0.95)', 'rgba(226,180,116,0.42)', 'rgba(200,150,80,0)');
  const coreMap = radialTexture('rgba(255,252,244,1)', 'rgba(255,236,198,0.85)', 'rgba(226,180,116,0)');

  type Marker = {
    id: string;
    country: string;
    city: string;
    local: THREE.Vector3;
    halo: THREE.Sprite;
    core: THREE.Sprite;
    ring: THREE.Sprite;
    pulse: number;
    hoverScale: number;
    screenX: number;
    screenY: number;
    front: number;
  };

  const markers: Marker[] = locations.map((location) => {
    const local = latLon(location.lat, location.lng, 1.004);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55
    }));
    const core = new THREE.Sprite(new THREE.SpriteMaterial({
      map: coreMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1
    }));
    const ring = new THREE.Sprite(new THREE.SpriteMaterial({
      map: ringTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0
    }));
    [halo, core, ring].forEach((sprite) => {
      sprite.position.copy(local);
      globe.add(sprite);
    });
    const isHub = location.id === 'chennai';
    if (isHub) {
      halo.material = (halo.material as THREE.SpriteMaterial).clone();
      core.material = (core.material as THREE.SpriteMaterial).clone();
    }
    return {id: location.id, country: location.country, city: location.city, local, halo, core, ring, pulse: 0, hoverScale: isHub ? 0.45 : 0, screenX: 0, screenY: 0, front: 1};
  });
  const markerById = new Map(markers.map((marker) => [marker.id, marker]));

  /* --- labels (one per country, anchored on its first city) -------------- */
  type Label = {country: string; el: HTMLElement; marker: Marker; width: number; height: number; x: number; y: number; alpha: number; side: number; shown: boolean};
  const labelByCountry = new Map<string, HTMLElement>();
  const labelList: Label[] = [];
  for (const location of locations) {
    if (labelByCountry.has(location.country)) continue;
    const el = document.createElement('span');
    el.className = 'presence-globe-label';
    el.textContent = location.country;
    el.dataset.country = location.country;
    labels.appendChild(el);
    labelByCountry.set(location.country, el);
    labelList.push({country: location.country, el, marker: markerById.get(location.id)!, width: 0, height: 0, x: 0, y: 0, alpha: 0, side: 0, shown: false});
  }

  /* --- flight routes ----------------------------------------------------- */
  type RouteRuntime = {
    id: string;
    fromId: string;
    toId: string;
    fromCity: string;
    toCity: string;
    curve: THREE.QuadraticBezierCurve3;
    arc: THREE.Points;
    arcUniforms: {uHead: {value: number}; uTrail: {value: number}; uOpacity: {value: number}; uPixelScale: {value: number}};
    plane: THREE.Group;
  };

  const aircraft = aircraftGeometry();

  const routeRuntime: RouteRuntime[] = routes
    .map((route): RouteRuntime | null => {
      const from = locations.find((location) => location.id === route.from);
      const to = locations.find((location) => location.id === route.to);
      if (!from || !to) return null;
      const a = latLon(from.lat, from.lng, 1.006);
      const b = latLon(to.lat, to.lng, 1.006);
      const angle = a.angleTo(b);
      const mid = a.clone().add(b).normalize().multiplyScalar(1.006 + 0.015 + angle * 0.15);
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);

      const segments = 96;
      const positions = new Float32Array(segments * 3);
      const normals = new Float32Array(segments * 3);
      const ts = new Float32Array(segments);
      const hot = new Float32Array(segments);
      for (let i = 0; i < segments; i += 1) {
        const t = i / (segments - 1);
        const p = curve.getPointAt(t);
        positions[i * 3] = p.x;
        positions[i * 3 + 1] = p.y;
        positions[i * 3 + 2] = p.z;
        const n = p.clone().normalize();
        normals[i * 3] = n.x;
        normals[i * 3 + 1] = n.y;
        normals[i * 3 + 2] = n.z;
        ts[i] = t;
        hot[i] = i % 2 === 0 ? 1 : 0;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      geometry.setAttribute('aT', new THREE.BufferAttribute(ts, 1));
      geometry.setAttribute('aNormalZ', new THREE.BufferAttribute(hot, 1));
      const arcUniforms = {
        uHead: {value: 0},
        uTrail: {value: 0.34},
        uOpacity: {value: 1},
        uPixelScale: {value: 1}
      };
      const material = new THREE.ShaderMaterial({
        vertexShader: arcVertex,
        fragmentShader: arcFragment,
        transparent: true,
        depthWrite: false,
        uniforms: {
          ...arcUniforms,
          uColour: {value: new THREE.Color('#e8c48d')}
        }
      });
      const arc = new THREE.Points(geometry, material);
      arc.frustumCulled = false;
      globe.add(arc);

      const plane = new THREE.Group();
      const body = new THREE.Mesh(aircraft, new THREE.MeshBasicMaterial({
        color: new THREE.Color('#fff3d8'), transparent: true, opacity: 0.97, side: THREE.DoubleSide
      }));
      body.userData.isAircraft = true;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: haloMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35
      }));
      glow.userData.isGlow = true;
      plane.add(body, glow);
      plane.visible = false;
      globe.add(plane);

      return {id: `${route.from}-${route.to}`, fromId: from.id, toId: to.id, fromCity: from.city, toCity: to.city, curve, arc, arcUniforms, plane};
    })
    .filter((route): route is RouteRuntime => Boolean(route));

  /* ------------------------------------------------------------------ state */
  let width = 1;
  let height = 1;
  let dpr = 1;
  let unitsPerPixel = 0.01;
  // The earth turns continuously — one unhurried revolution every 75 s, the
  // speed of a slowly turning physical object rather than a spinning graphic.
  // Dragging adds to that rotation with inertia; scroll never touches it.
  let spin = -0.68;
  const SPIN_SPEED = (Math.PI * 2) / 75;
  let dragOffset = 0;
  let velocity = 0;
  let dragging = false;
  let zoomCurrent = 1;
  let zoomTarget = 1;
  let reducedNow = reduced;
  let disposed = false;
  let frame = 0;
  let lastFlightText = '';

  type Flight = {route: RouteRuntime; start: number; direction: 1 | -1; pulseFired: boolean};
  const ZOOM_RANGE = 0.30; // camera push-in across the whole scroll travel
  const OUTBOUND = 4.6;
  const HOLD = 0.9;
  const RETURN = 4.6;
  const CYCLE = OUTBOUND + HOLD + RETURN;
  const flights: Flight[] = [];
  let nextLaunch = 0.9;
  let routeCursor = 0;
  const MAX_FLIGHTS = 1;
  const LAUNCH_GAP = 0.3;

  const clock = new THREE.Clock();

  /* ----------------------------------------------------------- scroll zoom */
  /**
   * Camera distance is driven by scroll position only: 1.0 when the block
   * enters the viewport, 1.22 when it leaves. Nothing moves while the page is
   * still, and the damping in the loop keeps the push-in cinematic.
   */
  const measureScroll = () => {
    const rect = container.getBoundingClientRect();
    const viewport = window.innerHeight || 1;
    const travelled = viewport - rect.top;
    const span = viewport + rect.height;
    const progress = clamp(travelled / span, 0, 1);
    zoomTarget = 1 + Math.pow(progress, 0.85) * ZOOM_RANGE;
  };

  /* -------------------------------------------------------------- measuring */
  const resize = () => {
    const rect = container.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    unitsPerPixel = (2 * Math.tan((camera.fov * DEG) / 2) * camera.position.distanceTo(new THREE.Vector3(0, 0, 0))) / height;
    landMaterial.uniforms.uPixelScale.value = dpr;
    markerScale = unitsPerPixel * dpr;
    sphereRadiusPx = (height / 2) / (Math.tan((camera.fov * DEG) / 2) * camera.position.length());
    labelList.forEach((label) => {
      label.width = label.el.offsetWidth;
      label.height = label.el.offsetHeight;
    });
  };

  let markerScale = 0.01;
  let sphereRadiusPx = 100;

  /* --------------------------------------------------------------- markers */
  const markerPulse = (id: string) => {
    const marker = markerById.get(id);
    if (marker) marker.pulse = 1;
  };

  const markerPixels = (marker: Marker, corePx: number, haloPx: number, ringPx: number) => {
    marker.core.scale.set(corePx * markerScale, corePx * markerScale, 1);
    const size = haloPx * markerScale * (1 + marker.hoverScale * 0.4);
    marker.halo.scale.set(size, size, 1);
    marker.ring.scale.set(ringPx * markerScale, ringPx * markerScale, 1);
  };

  /* ------------------------------------------------------------------ loop */
  const tmp = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();
  const up = new THREE.Vector3();
  const xAxis = new THREE.Vector3();
  const yAxis = new THREE.Vector3();
  const basis = new THREE.Matrix4();

  /**
   * Country labels ride with the earth. Each frame every label is anchored to
   * its own marker in screen space (never rotated, never mirrored — the text
   * stays upright because it is DOM), placed on the side of the dot that points
   * into the globe so it stays clear of the limb, nudged vertically only as far
   * as needed to clear the other labels and the other markers, faded out as its
   * country turns toward the horizon, and hidden once it is behind the globe or
   * no longer has a clean place to sit. A little damping on the resolved
   * position keeps the motion of the rotation smooth and free of hops.
   */
  const updateLabels = (delta: number) => {
    const cx = width / 2;
    const cy = height / 2;
    const disc = sphereRadiusPx * 0.985;
    const placed: {x: number; y: number; w: number; h: number}[] = [];
    const smooth = Math.min(1, delta * 14);

    const insideDisc = (x: number, y: number, w: number, h: number) => {
      const top = y - h / 2;
      const bottom = y + h / 2;
      return [x, x + w].every((px) => Math.hypot(px - cx, top - cy) < disc && Math.hypot(px - cx, bottom - cy) < disc);
    };
    const clear = (x: number, y: number, w: number, h: number) =>
      placed.every(
        (other) =>
          Math.abs(other.x + other.w / 2 - (x + w / 2)) > (other.w + w) / 2 + 12 ||
          Math.abs(other.y - y) > (other.h + h) / 2 + 5
      );
    const clearMarkers = (x: number, y: number, w: number, h: number, owner: Marker) =>
      markers.every(
        (other) =>
          other === owner ||
          other.front < 0.28 ||
          Math.abs(other.screenX - (x + w / 2)) > w / 2 + 16 ||
          Math.abs(other.screenY - y) > h / 2 + 16
      );

    // Placement order is the data order, never the depth order: two markets a few
    // kilometres apart (Singapore and Kuala Lumpur) stay in the same slots instead
    // of trading places every time their depth ranking swaps.
    for (const label of labelList) {
      const marker = label.marker;
      // a short fade as the country turns in, a short fade before the limb, and
      // nothing in between but fully legible text
      const alpha = smoothstep(0.33, 0.45, marker.front);
      label.alpha = alpha;
      label.el.dataset.front = marker.front.toFixed(2);

      const w = label.width;
      const h = label.height;
      let slot: {x: number; y: number; side: number} | null = null;

      if (alpha > 0.5 && w > 0) {
        const step = h + 7;
        const sides = label.side === 0 ? [marker.screenX <= cx ? 1 : -1] : [label.side, -label.side];
        for (const side of sides) {
          const x = side > 0 ? marker.screenX + 13 : marker.screenX - 13 - w;
          if (x < 2 || x + w > width - 2) continue;
          for (const dy of [0, -step, step, -2 * step, 2 * step, -3 * step, 3 * step]) {
            const y = marker.screenY + dy;
            if (!insideDisc(x, y, w, h)) continue;
            if (!clear(x, y, w, h)) continue;
            if (!clearMarkers(x, y, w, h, marker)) continue;
            slot = {x, y, side};
            break;
          }
          if (slot) break;
        }
      }

      if (!slot) {
        label.alpha = 0;
        label.el.style.opacity = '0';
        label.el.style.visibility = 'hidden';
        label.side = 0;
        label.shown = false;
        continue;
      }

      placed.push({x: slot.x, y: slot.y, w, h});
      label.side = slot.side;
      if (!label.shown) {
        label.x = slot.x;
        label.y = slot.y;
        label.shown = true;
      } else {
        label.x += (slot.x - label.x) * smooth;
        label.y += (slot.y - label.y) * smooth;
      }
      label.el.style.opacity = alpha.toFixed(3);
      label.el.style.visibility = 'visible';
      label.el.style.transform = `translate3d(${label.x.toFixed(1)}px, ${(label.y - h / 2).toFixed(1)}px, 0)`;
    }
  };

  const animate = () => {
    if (disposed) return;
    frame = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;

    // the earth keeps turning on its own; a drag adds to that turn and its
    // inertia settles quickly, so the rotation reads as one continuous motion
    if (!reducedNow) spin += SPIN_SPEED * delta;
    dragOffset += velocity * delta;
    velocity *= reducedNow ? 0 : 0.92;
    if (Math.abs(velocity) < 0.0005) velocity = 0;
    globe.rotation.y = spin + dragOffset;

    // scroll-driven zoom, damped so it never jumps
    if (reducedNow) zoomCurrent = zoomTarget;
    else zoomCurrent += (zoomTarget - zoomCurrent) * Math.min(1, delta * 5.5);
    camera.position.copy(cameraHome).multiplyScalar(1 / zoomCurrent);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    // sizes follow the camera distance so markers keep a constant pixel size
    const camDist = camera.position.length();
    unitsPerPixel = (2 * Math.tan((camera.fov * DEG) / 2) * camDist) / height;
    sphereRadiusPx = (height / 2) / (Math.tan((camera.fov * DEG) / 2) * camDist);
    landMaterial.uniforms.uPixelScale.value = dpr;
    markerScale = unitsPerPixel * dpr;
    container.dataset.zoom = zoomCurrent.toFixed(3);

    const viewDir = camera.position.clone().normalize();

    // flights
    if (!reducedNow) {
      if (time >= nextLaunch && flights.length < MAX_FLIGHTS && routeRuntime.length) {
        // walk the route list in order, but never launch a leg whose endpoints
        // are on the far side of the earth — the aircraft would fly invisible
        let route = routeRuntime[routeCursor % routeRuntime.length];
        for (let i = 0; i < routeRuntime.length; i += 1) {
          const candidate = routeRuntime[(routeCursor + i) % routeRuntime.length];
          const a = markerById.get(candidate.fromId);
          const b = markerById.get(candidate.toId);
          if (a && b && a.front > 0.3 && b.front > 0.3) {
            route = candidate;
            routeCursor += i + 1;
            break;
          }
          if (i === routeRuntime.length - 1) routeCursor += 1;
        }
        flights.push({route, start: time, direction: 1, pulseFired: false});
        // the departure point lights up the moment the aircraft leaves
        markerPulse(route.fromId);
        nextLaunch = time + CYCLE + LAUNCH_GAP;
      }
    }
    const activeNames: string[] = [];

    for (let i = flights.length - 1; i >= 0; i -= 1) {
      const flight = flights[i];
      const elapsed = time - flight.start;
      const {route} = flight;

      // outbound → hold → return → clear
      let t = 0;
      let visible = true;
      const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      if (elapsed < OUTBOUND) {
        t = ease(elapsed / OUTBOUND);
        flight.direction = 1;
      } else if (elapsed < OUTBOUND + HOLD) {
        t = 1;
        flight.direction = 1;
        if (!flight.pulseFired) {
          flight.pulseFired = true;
          markerPulse(route.toId);
        }
      } else if (elapsed < CYCLE) {
        t = 1 - ease((elapsed - OUTBOUND - HOLD) / RETURN);
        flight.direction = -1;
      } else {
        markerPulse(route.fromId);
        visible = false;
        flights.splice(i, 1);
      }

      if (!visible && !reducedNow) continue;

      const point = route.curve.getPointAt(clamp(t, 0, 1));
      const tangent = route.curve.getTangentAt(clamp(t, 0, 1)).multiplyScalar(flight.direction === 1 ? 1 : -1);

      route.plane.position.copy(point);
      up.copy(point).normalize();
      xAxis.crossVectors(up, tangent).normalize();
      if (xAxis.lengthSq() < 1e-5) xAxis.set(1, 0, 0);
      yAxis.crossVectors(tangent, xAxis).normalize();
      basis.makeBasis(xAxis, yAxis, tangent.clone().normalize());
      route.plane.quaternion.setFromRotationMatrix(basis);
      // bank into the curve so the turn reads as flight, not as a sliding decal
      const turnA = route.curve.getTangentAt(Math.max(0, clamp(t, 0, 1) - 0.04));
      const turnB = route.curve.getTangentAt(Math.min(1, clamp(t, 0, 1) + 0.04));
      const bank = clamp(
        turnA.clone().cross(turnB).dot(up) * 22 * flight.direction,
        -0.42,
        0.42
      );
      route.plane.rotateZ(bank);
      // sized in pixels so the aircraft stays a small, elegant mark on every screen
      const planeScale = unitsPerPixel * 15;
      route.plane.traverse((child) => {
        if (child.userData.isAircraft) child.scale.setScalar(planeScale);
        else if (child.userData.isGlow) child.scale.set(unitsPerPixel * 13, unitsPerPixel * 13, 1);
      });

      route.arcUniforms.uHead.value = clamp(t, 0, 1);
      route.arcUniforms.uTrail.value = 0.26;
      route.arcUniforms.uOpacity.value = 1;
      route.arcUniforms.uPixelScale.value = dpr;

      // hide the aircraft when the globe is between it and the camera
      const worldPoint = point.clone().applyMatrix4(globe.matrixWorld);
      const rayDir = worldPoint.clone().sub(camera.position).normalize();
      const tca = -camera.position.dot(rayDir);
      const dist2 = camera.position.lengthSq() - tca * tca;
      const hit = tca - Math.sqrt(Math.max(1 - dist2, 0));
      const occluded = (tca > 0 && dist2 < 1 && hit < worldPoint.distanceTo(camera.position)) || dist2 > 1;
      route.plane.visible = !occluded;

      if (elapsed < OUTBOUND + HOLD) activeNames.push(`${route.fromCity} → ${route.toCity}`);
      else activeNames.push(`${route.toCity} → ${route.fromCity}`);
    }

    // idle routes keep their faint path visible with the head at the far end
    for (const route of routeRuntime) {
      const inUse = flights.some((flight) => flight.route === route);
      if (!inUse) {
        route.plane.visible = false;
        route.arcUniforms.uHead.value = 1.06;
        route.arcUniforms.uOpacity.value = 1;
        route.arcUniforms.uPixelScale.value = dpr;
      }
    }

    const flightText = activeNames.slice(0, 2).join('   ');
    if (flightText !== lastFlightText) {
      lastFlightText = flightText;
      container.dataset.flights = String(flights.length);
      onFlight?.(activeNames[0] ?? null);
    }

    // markers + labels
    for (const marker of markers) {
      tmp.copy(marker.local).applyMatrix4(globe.matrixWorld);
      tmp2.copy(tmp).normalize();
      const front = clamp(tmp2.dot(viewDir), 0, 1);
      marker.front = front;
      const projected = tmp.clone().project(camera);
      marker.screenX = (projected.x * 0.5 + 0.5) * width;
      marker.screenY = (-projected.y * 0.5 + 0.5) * height;

      marker.pulse = Math.max(0, marker.pulse - delta * 0.9);
      const pulseEase = 1 - Math.pow(marker.pulse, 2);
      const haloOpacity = smoothstep(0.08, 0.4, front) * 0.34 + marker.pulse * 0.3;
      marker.halo.material.opacity = clamp(haloOpacity, 0, 1);
      marker.core.material.opacity = clamp(smoothstep(0.05, 0.35, front), 0, 1);
      marker.ring.material.opacity = marker.pulse > 0.01 ? marker.pulse * 0.42 : 0;
      const corePx = 5.2 * (1 + marker.pulse * 0.25);
      const haloPx = 15;
      const ringPx = 7 + pulseEase * 26;
      markerPixels(marker, corePx, haloPx * (0.6 + smoothstep(0.08, 0.4, front) * 0.4), ringPx);
    }

    updateLabels(delta);
    renderer.render(scene, camera);
  };

  /* ------------------------------------------------------------- lifecycle */
  const setReduced = (value: boolean) => {
    reducedNow = value;
    if (value) {
      flights.length = 0;
      for (const route of routeRuntime) {
        route.plane.visible = false;
        route.arcUniforms.uHead.value = 1.06;
      }
      onFlight?.(null);
    }
  };

  let dragStartX = 0;
  let lastX = 0;
  let moved = false;
  const onPointerDown = (event: PointerEvent) => {
    dragging = true;
    moved = false;
    dragStartX = event.clientX;
    lastX = event.clientX;
    container.setPointerCapture?.(event.pointerId);
  };
  const onPointerMoveDrag = (event: PointerEvent) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    if (Math.abs(event.clientX - dragStartX) > 3) moved = true;
    dragOffset += dx * 0.0055;
    velocity = dx * 0.16;
  };
  const onPointerUp = (event: PointerEvent) => {
    dragging = false;
    container.releasePointerCapture?.(event.pointerId);
    if (!moved) velocity = 0;
  };

  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (reducedNow) renderer.render(scene, camera);
  });
  resizeObserver.observe(container);

  const observer = new IntersectionObserver((entries) => {
    const visible = entries.some((entry) => entry.isIntersecting);
    if (visible && !frame) {
      clock.getDelta();
      frame = requestAnimationFrame(animate);
    } else if (!visible && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }, {rootMargin: '160px'});
  observer.observe(container);

  const onScroll = () => measureScroll();
  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('resize', onScroll);
  measureScroll();

  container.addEventListener('pointermove', onPointerMoveDrag);
  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointerup', onPointerUp);
  container.addEventListener('pointerleave', onPointerUp);

  resize();
  zoomCurrent = zoomTarget;
  container.dataset.ready = 'true';
  frame = requestAnimationFrame(animate);

  return {
    setReduced,
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      container.removeEventListener('pointermove', onPointerMoveDrag);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerleave', onPointerUp);
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
        else material?.dispose?.();
      });
      renderer.dispose();
      renderer.domElement.remove();
      labels.replaceChildren();
    }
  };
}
