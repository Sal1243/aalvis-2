import * as THREE from 'three';
import {
  NETWORK_CYCLE,
  NETWORK_FADE,
  NETWORK_WAVE_PERIOD,
  type NetworkLocation,
  type NetworkRoute
} from '@/lib/networkData';

/**
 * The global network engine.
 *
 * A framework-free Three.js renderer: one dotted sphere, hairline country
 * outlines, and a set of golden arcs drawn as screen-space ribbons so every
 * stroke stays exactly the same width at any zoom. React only mounts it — the
 * render loop never touches React state.
 */

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const GLOBE_RADIUS = 1;
const CAMERA_FOV = 34;

type Options = {
  container: HTMLElement;
  labels: HTMLElement;
  locations: NetworkLocation[];
  routes: NetworkRoute[];
  reducedMotion: boolean;
};

export type NetworkEngine = {
  dispose: () => void;
};

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Geographic point → unit vector. x east, y north, z through the prime-meridian plane. */
export function latLonToVector(lat: number, lon: number, radius = GLOBE_RADIUS) {
  const phi = lat * DEG;
  const lam = lon * DEG;
  return new THREE.Vector3(
    Math.cos(phi) * Math.cos(lam) * radius,
    Math.sin(phi) * radius,
    Math.cos(phi) * Math.sin(lam) * radius
  );
}

/* ------------------------------------------------------------------ shaders */

const ribbonVertex = /* glsl */ `
  attribute float aT;
  attribute float aSide;
  attribute vec3 aTangent;
  uniform float uWidthPx;
  uniform float uPixelScale;
  varying float vT;
  varying float vSide;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vec4 mvTangent = modelViewMatrix * vec4(position + aTangent * 0.002, 1.0);
    vec3 tangent = normalize(mvTangent.xyz - mvPosition.xyz);
    vec3 toCamera = normalize(-mvPosition.xyz);
    vec3 side = cross(tangent, toCamera);
    float sideLength = length(side);
    side = sideLength > 0.000001 ? side / sideLength : vec3(0.0, 1.0, 0.0);
    // uPixelScale is screen-height/2/tan(fov/2); world units per pixel is depth / that
    float worldPerPixel = (-mvPosition.z) / uPixelScale;
    mvPosition.xyz += side * (aSide * uWidthPx * 0.5) * worldPerPixel;
    vT = aT;
    vSide = aSide;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const ribbonFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uProgress;
  uniform float uWave;
  uniform float uWaveWidth;
  uniform float uHeadBoost;
  uniform float uGlow;
  varying float vT;
  varying float vSide;
  void main() {
    if (vT > uProgress) discard;
    float cover = smoothstep(0.0, 0.7, 1.0 - abs(vSide));
    float appear = 1.0 - smoothstep(uProgress - 0.02, uProgress, vT);
    float offset = (vT - uWave) / max(0.0001, uWaveWidth);
    float band = uWave >= 0.0 ? exp(-offset * offset) : 0.0;
    float alpha = uOpacity * cover * mix(0.75, 1.0, appear);
    if (uGlow > 0.5) alpha *= 0.28 + band * 1.9;
    vec3 colour = uColor * (1.0 + band * uHeadBoost);
    if (alpha <= 0.002) discard;
    gl_FragColor = vec4(colour, alpha);
  }
`;

const dotVertex = /* glsl */ `
  attribute float aBright;
  uniform float uPointSize;
  uniform float uPixelScale;
  varying float vAlpha;
  varying vec3 vNormal;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normalize(position));
    vAlpha = aBright;
    gl_PointSize = clamp(uPointSize * uPixelScale / max(0.001, -mvPosition.z), 1.0, 24.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const dotFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uLightDirection;
  uniform float uOpacity;
  varying float vAlpha;
  varying vec3 vNormal;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float edge = 1.0 - smoothstep(0.32, 0.5, d);
    float lambert = max(0.0, dot(normalize(vNormal), normalize(uLightDirection)));
    float light = 0.34 + 0.66 * lambert;
    float alpha = edge * vAlpha * light * uOpacity;
    if (alpha <= 0.004) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const atmosphereVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const atmosphereFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float fresnel = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
    float rim = fresnel * fresnel * fresnel * fresnel * fresnel * 1.1;
    gl_FragColor = vec4(uColor, rim * uIntensity);
  }
`;

/* ----------------------------------------------------------------- helpers */

function buildRibbon(points: THREE.Vector3[]) {
  const count = points.length;
  const positions = new Float32Array(count * 2 * 3);
  const tangents = new Float32Array(count * 2 * 3);
  const ts = new Float32Array(count * 2);
  const sides = new Float32Array(count * 2);
  const indices: number[] = [];

  // normalised arc length so the travelling wave keeps a constant speed
  const lengths = [0];
  for (let i = 1; i < count; i++) {
    lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
  }
  const total = lengths[count - 1] || 1;

  for (let i = 0; i < count; i++) {
    const previous = points[Math.max(0, i - 1)];
    const next = points[Math.min(count - 1, i + 1)];
    const tangent = next.clone().sub(previous).normalize();
    for (let s = 0; s < 2; s++) {
      const index = i * 2 + s;
      const point = points[i];
      positions[index * 3] = point.x;
      positions[index * 3 + 1] = point.y;
      positions[index * 3 + 2] = point.z;
      tangents[index * 3] = tangent.x;
      tangents[index * 3 + 1] = tangent.y;
      tangents[index * 3 + 2] = tangent.z;
      ts[index] = lengths[i] / total;
      sides[index] = s === 0 ? -1 : 1;
    }
  }
  for (let i = 0; i < count - 1; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, b, c, b, d, c);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aTangent', new THREE.BufferAttribute(tangents, 3));
  geometry.setAttribute('aT', new THREE.BufferAttribute(ts, 1));
  geometry.setAttribute('aSide', new THREE.BufferAttribute(sides, 1));
  geometry.setIndex(indices);
  return geometry;
}

/** Great-circle arc between two unit vectors, lifted off the surface. */
function arcPoints(from: THREE.Vector3, to: THREE.Vector3, segments = 160) {
  const angle = Math.acos(THREE.MathUtils.clamp(from.dot(to), -1, 1));
    // short hops bow gently; long routes hug the sphere so they never cross the headline
  const lift = Math.max(0.05, 0.09 + 0.16 * Math.min(angle, 0.6) - 0.1 * Math.max(0, angle - 0.6));
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const point = new THREE.Vector3();
    if (angle < 1e-4) {
      point.copy(from);
    } else {
      const a = Math.sin((1 - u) * angle) / Math.sin(angle);
      const b = Math.sin(u * angle) / Math.sin(angle);
      point.copy(from).multiplyScalar(a).addScaledVector(to, b);
    }
    point.normalize().multiplyScalar(GLOBE_RADIUS * (1 + lift * Math.sin(Math.PI * u)));
    points.push(point);
  }
  return points;
}

async function loadBinary(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Cannot load ${url}`);
  return new Uint8Array(await response.arrayBuffer());
}

/* ------------------------------------------------------------------ engine */

export function createNetworkEngine({container, labels, locations, routes, reducedMotion}: Options): NetworkEngine {
  const params = new URLSearchParams(window.location.search);
  const off = new Set((params.get('off') || '').split(',').filter(Boolean));
  // ?t=12.5 freezes the cycle at that second — used for deterministic QA frames
  const frozenTime = params.has('t') ? Number(params.get('t')) : null;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');

  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.05, 40);

  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, powerPreference: 'high-performance'});
  renderer.setClearColor('#000000', 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  const root = new THREE.Group();
  root.rotation.z = -0.22;
  scene.add(root);
  const globe = new THREE.Group();
  root.add(globe);

  // ---- sphere body: gives the silhouette and occludes the far hemisphere ----
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS * 0.995, 96, 64),
    new THREE.MeshBasicMaterial({color: new THREE.Color('#0e1013')})
  );
  globe.add(body);

  // ---- atmosphere halo ----
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS * 1.004, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: {value: new THREE.Color('#a2957c')},
        uIntensity: {value: 0.05}
      },
      vertexShader: atmosphereVertex,
      fragmentShader: atmosphereFragment,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  // the halo is kept in the scene only for tuning (?off=atmosphere removes it)
  if (!off.has('atmosphere')) scene.add(atmosphere);

  // ---- dotted land ----
  const dotMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uColor: {value: new THREE.Color('#cfcfc8')},
      uLightDirection: {value: new THREE.Vector3(-0.45, 0.55, 0.7).normalize()},
      uPointSize: {value: 0.0078},
      uPixelScale: {value: 600},
      uOpacity: {value: 0.82}
    },
    vertexShader: dotVertex,
    fragmentShader: dotFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });

  let pixelScaleValue = 600;
  let points: THREE.Points | null = null;
  let outlines: THREE.LineSegments | null = null;
  let loaded = false;

  // ---- routes ----
  type RouteRuntime = {
    config: NetworkRoute;
    core: THREE.Mesh;
    glow: THREE.Mesh;
    coreMaterial: THREE.ShaderMaterial;
    glowMaterial: THREE.ShaderMaterial;
    from: THREE.Vector3;
    to: THREE.Vector3;
  };
  const routeRuntimes: RouteRuntime[] = [];
  const locationVectors = new Map<string, THREE.Vector3>();
  locations.forEach((location) => {
    locationVectors.set(location.id, latLonToVector(location.lat, location.lon));
  });

  const markerTexture = (() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (context) {
      const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, 'rgba(255,236,199,1)');
      gradient.addColorStop(0.18, 'rgba(240,206,150,0.92)');
      gradient.addColorStop(0.45, 'rgba(196,152,88,0.28)');
      gradient.addColorStop(1, 'rgba(160,120,60,0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
    }
    return new THREE.CanvasTexture(canvas);
  })();

  const markers = new Map<string, THREE.Sprite>();
  locations.forEach((location) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: markerTexture,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        opacity: 0.5
      })
    );
    sprite.scale.setScalar(0.038);
    const vector = locationVectors.get(location.id);
    if (vector) sprite.position.copy(vector.clone().multiplyScalar(1.002));
    if (!off.has('markers')) globe.add(sprite);
    markers.set(location.id, sprite);
  });

  function addRoute(config: NetworkRoute) {
    const from = locationVectors.get(config.from);
    const to = locationVectors.get(config.to);
    if (!from || !to) return;
    const geometry = buildRibbon(arcPoints(from, to));
    const makeUniforms = (widthPx: number, waveWidth: number, headBoost: number, glow: number, colour: string) => ({
      uWidthPx: {value: widthPx},
      uPixelScale: {value: pixelScaleValue},
      uProgress: {value: 0},
      uWave: {value: -1},
      uWaveWidth: {value: waveWidth},
      uHeadBoost: {value: headBoost},
      uGlow: {value: glow},
      uOpacity: {value: 0},
      uColor: {value: new THREE.Color(colour)}
    });
    const coreMaterial = new THREE.ShaderMaterial({
      uniforms: makeUniforms(1.75, 0.035, 1.35, 0, '#f4d7a0'),
      vertexShader: ribbonVertex,
      fragmentShader: ribbonFragment,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: makeUniforms(9, 0.05, 1.1, 1, '#c69a5c'),
      vertexShader: ribbonVertex,
      fragmentShader: ribbonFragment,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const core = new THREE.Mesh(geometry, coreMaterial);
    const glow = new THREE.Mesh(geometry, glowMaterial);
    core.renderOrder = 3;
    glow.renderOrder = 2;
    globe.add(glow);
    globe.add(core);
    routeRuntimes.push({config, core, glow, coreMaterial, glowMaterial, from, to});
  }
  if (!off.has('routes')) routes.forEach(addRoute);

  // ---- labels ----
  const labelElements = new Map<string, HTMLElement>();
  const labelWidths = new Map<string, number>();
  labels.querySelectorAll<HTMLElement>('[data-loc]').forEach((element) => {
    const id = element.dataset.loc;
    if (id) labelElements.set(id, element);
  });

  /* ----------------------------------------------------------- interaction */
  const pointer = {x: 0, y: 0, targetX: 0, targetY: 0};
  const onPointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    pointer.targetX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.targetY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  };
  const onPointerLeave = () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  };
  if (!reducedMotion) {
    container.addEventListener('pointermove', onPointerMove, {passive: true});
    container.addEventListener('pointerleave', onPointerLeave, {passive: true});
  }

  /* ---------------------------------------------------------------- resize */
  let width = 1;
  let height = 1;
  let drawingHeight = 1;
  const resize = () => {
    const rect = container.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    drawingHeight = height * dpr;
    const pixelScale = drawingHeight / 2 / Math.tan((CAMERA_FOV * DEG) / 2);
    pixelScaleValue = pixelScale;
    dotMaterial.uniforms.uPixelScale.value = pixelScale;
    routeRuntimes.forEach((runtime) => {
      runtime.coreMaterial.uniforms.uPixelScale.value = pixelScale;
      runtime.glowMaterial.uniforms.uPixelScale.value = pixelScale;
    });
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  /* ------------------------------------------------------------------ loop */
  let raf = 0;
  let running = true;
  let startTime = performance.now();

  function distanceFor(fill: number) {
    const k = fill * Math.tan((CAMERA_FOV * DEG) / 2) * Math.min(1, camera.aspect);
    return Math.sqrt(1 + 1 / (k * k));
  }

  /** Keeps the sphere low in the frame so the headline always sits on black. */
  const lookTarget = new THREE.Vector3(0, 0.15, 0);

  function updateGlobe(time: number) {
    if (!reducedMotion) globe.rotation.y = time * 0.016;
  }

  function updateCamera(time: number) {
    const portrait = camera.aspect < 0.85;
    if (reducedMotion) {
      const distance = distanceFor(portrait ? 0.9 : 0.75);
      camera.position.set(Math.sin(0.192) * distance, Math.sin(0.16) * distance, Math.cos(0.192) * distance);
      camera.lookAt(lookTarget);
      return;
    }
    const cycle = (time % NETWORK_CYCLE) / NETWORK_CYCLE;
    // portrait screens get a tighter crop so the globe still dominates the frame
    const fill =
      (portrait ? 0.92 + 0.04 * Math.cos(cycle * TAU) : 0.8 + 0.055 * Math.cos(cycle * TAU));
    const distance = distanceFor(fill);
    pointer.x += (pointer.targetX - pointer.x) * 0.045;
    pointer.y += (pointer.targetY - pointer.y) * 0.045;
    const azimuth = 0.192 + 0.2 * Math.sin(cycle * TAU) + pointer.x * 0.07;
    const elevation = 0.17 + 0.09 * Math.sin(cycle * TAU + 1.7) - pointer.y * 0.05;
    camera.position.set(
      Math.sin(azimuth) * Math.cos(elevation) * distance,
      Math.sin(elevation) * distance,
      Math.cos(azimuth) * Math.cos(elevation) * distance
    );
    camera.lookAt(lookTarget);
  }

  function updateRoutes(time: number) {
    const phase = time % NETWORK_CYCLE;
    const fadeIn = smoothstep(0, 1.4, phase);
    const fadeOut = 1 - smoothstep(NETWORK_CYCLE - NETWORK_FADE, NETWORK_CYCLE, phase);
    const cycleOpacity = Math.min(fadeIn, fadeOut);
    const lit = new Map<string, number>();

    routeRuntimes.forEach((runtime) => {
      const {start, draw} = runtime.config;
      const progress = reducedMotion ? 1 : THREE.MathUtils.clamp((phase - start) / draw, 0, 1);
      const finished = progress >= 1;
      let wave = -1;
      if (!reducedMotion) {
        if (finished) {
          const elapsed = phase - (start + draw);
          if (elapsed >= 0) wave = (elapsed % NETWORK_WAVE_PERIOD) / NETWORK_WAVE_PERIOD;
        } else if (progress > 0) {
          wave = progress;
        }
      }
      const opacity = reducedMotion ? 0.95 : cycleOpacity * (progress > 0 ? 1 : 0);
      runtime.coreMaterial.uniforms.uProgress.value = progress;
      runtime.coreMaterial.uniforms.uWave.value = wave;
      runtime.coreMaterial.uniforms.uOpacity.value = opacity * 0.95;
      runtime.glowMaterial.uniforms.uProgress.value = progress;
      runtime.glowMaterial.uniforms.uWave.value = wave;
      runtime.glowMaterial.uniforms.uOpacity.value = opacity * 0.55;

      if (progress > 0) {
        const before = lit.get(runtime.config.from) ?? 0;
        const after = lit.get(runtime.config.to) ?? 0;
        lit.set(runtime.config.from, Math.max(before, 0.6));
        lit.set(runtime.config.to, Math.max(after, Math.min(1, progress) * 1.0));
      }
    });

    markers.forEach((sprite, id) => {
      const material = sprite.material as THREE.SpriteMaterial;
      const target = (lit.get(id) ?? 0) * (reducedMotion ? 0.8 : cycleOpacity);
      const current = material.opacity;
      material.opacity = current + (Math.max(0.2, target) - current) * 0.12;
      const scale = 0.03 + material.opacity * 0.035;
      sprite.scale.setScalar(scale);
    });

    // ---- country labels: anchored to the geography, then laid out so none overlap ----
    if (labelElements.size) {
      const cameraPosition = camera.position;
      const padding = 14;
      const placed: {left: number; right: number; y: number}[] = [];
      const items: {el: HTMLElement; x: number; y: number; width: number; facing: number; flip: boolean}[] = [];

      locations.forEach((location) => {
        const element = labelElements.get(location.id);
        const vector = locationVectors.get(location.id);
        if (!element || !vector) return;
        const world = vector.clone().applyMatrix4(globe.matrixWorld);
        const normal = world.clone().normalize();
        const toCamera = cameraPosition.clone().sub(world).normalize();
        const facing = normal.dot(toCamera);
        if (facing <= 0.12) {
          element.style.opacity = '0';
          element.style.visibility = 'hidden';
          return;
        }
        const projected = world.clone().project(camera);
        const x = (projected.x * 0.5 + 0.5) * width;
        const y = (-projected.y * 0.5 + 0.5) * height;
        if (x < 0 || x > width || y < 0 || y > height) {
          element.style.opacity = '0';
          element.style.visibility = 'hidden';
          return;
        }
        if (!labelWidths.has(location.id)) {
          labelWidths.set(location.id, element.offsetWidth || 84);
        }
        const labelWidth = labelWidths.get(location.id) ?? 84;
        // prefer the right of the marker, flip to the left near the right edge
        const flip = x + padding + labelWidth > width - 8;
        items.push({el: element, x, y, width: labelWidth, facing, flip});
      });

      items.sort((a, b) => a.y - b.y);
      items.forEach((item) => {
        const boxWidth = item.width + padding;
        let left = item.flip ? item.x - padding - item.width : item.x + 2;
        left = Math.max(6, Math.min(width - boxWidth - 6, left));
        let y = Math.max(30, Math.min(height - 26, item.y));
        for (let guard = 0; guard < 6; guard++) {
          const clash = placed.find(
            (other) =>
              !(left + boxWidth < other.left - 6 || left > other.right + 6 || y + 8 < other.y - 8 || y - 8 > other.y + 8)
          );
          if (!clash) break;
          y = clash.y + 17;
        }
        y = Math.min(height - 26, y);
        placed.push({left, right: left + boxWidth, y});
        const fade = smoothstep(0.12, 0.3, item.facing) * (reducedMotion ? 1 : Math.max(0.35, cycleOpacity));
        item.el.style.transform = `translate3d(${left.toFixed(1)}px, ${(y - 6).toFixed(1)}px, 0)`;
        item.el.classList.toggle('is-left', item.flip);
        item.el.style.opacity = fade.toFixed(3);
        item.el.style.visibility = fade > 0.02 ? 'visible' : 'hidden';
      });
    }
  }

  function render() {
    atmosphere.matrixAutoUpdate = true;
    renderer.render(scene, camera);
  }

  function tick() {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const now = performance.now();
    const time = reducedMotion ? 21.4 : frozenTime !== null ? frozenTime : (now - startTime) / 1000;
    updateGlobe(time);
    globe.updateMatrixWorld();
    updateCamera(time);
    updateRoutes(time);
    render();
  }

  let pausedAt = 0;
  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      pausedAt = performance.now();
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      startTime += performance.now() - pausedAt;
      raf = requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  (async () => {
    try {
      const [pointData, outlineData] = await Promise.all([
        loadBinary('/geo/land-points.bin'),
        loadBinary('/geo/land-outlines.bin')
      ]);

      const pointCount = new DataView(pointData.buffer).getUint32(0, true);
      const pointView = new Float32Array(pointData.buffer, 4, pointCount * 4);
      const positions = new Float32Array(pointCount * 3);
      const brightness = new Float32Array(pointCount);
      for (let i = 0; i < pointCount; i++) {
        positions[i * 3] = pointView[i * 4];
        positions[i * 3 + 1] = pointView[i * 4 + 1];
        positions[i * 3 + 2] = pointView[i * 4 + 2];
        brightness[i] = pointView[i * 4 + 3];
      }
      const pointGeometry = new THREE.BufferGeometry();
      pointGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pointGeometry.setAttribute('aBright', new THREE.BufferAttribute(brightness, 1));
      points = new THREE.Points(pointGeometry, dotMaterial);
      points.frustumCulled = false;
      if (!off.has('points')) globe.add(points);

      const vertexCount = new DataView(outlineData.buffer).getUint32(0, true);
      const outlineView = new Float32Array(outlineData.buffer, 4, vertexCount * 3);
      const outlineGeometry = new THREE.BufferGeometry();
      outlineGeometry.setAttribute('position', new THREE.BufferAttribute(outlineView, 3));
      outlines = new THREE.LineSegments(
        outlineGeometry,
        new THREE.LineBasicMaterial({
          color: new THREE.Color('#9aa0a4'),
          transparent: true,
          opacity: 0.14,
          depthWrite: false
        })
      );
      outlines.scale.setScalar(1.0008);
      outlines.frustumCulled = false;
      if (!off.has('outlines')) globe.add(outlines);

      loaded = true;
      container.dataset.globe = 'ready';
    } catch {
      loaded = false;
      container.dataset.globe = 'error';
    }
  })();

  raf = requestAnimationFrame(tick);

  return {
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      observer.disconnect();
      routeRuntimes.forEach((runtime) => {
        runtime.core.geometry.dispose();
        runtime.coreMaterial.dispose();
        runtime.glowMaterial.dispose();
        globe.remove(runtime.core);
        globe.remove(runtime.glow);
      });
      markers.forEach((sprite) => {
        (sprite.material as THREE.SpriteMaterial).dispose();
        globe.remove(sprite);
      });
      markerTexture.dispose();
      dotMaterial.dispose();
      if (points) {
        points.geometry.dispose();
        globe.remove(points);
      }
      if (outlines) {
        outlines.geometry.dispose();
        (outlines.material as THREE.Material).dispose();
        globe.remove(outlines);
      }
      body.geometry.dispose();
      (body.material as THREE.Material).dispose();
      atmosphere.geometry.dispose();
      (atmosphere.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      void loaded;
    }
  };
}
