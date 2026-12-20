#!/usr/bin/env python3
"""Bakes the dotted land geometry used by the real-time global network scene.

Reads public/geo/countries.geo.json (Natural Earth 1:110m) and writes two packed
binary files consumed by components/global-network:

  public/geo/land-points.bin    N x 4 float32    x, y, z (unit sphere), brightness
  public/geo/land-outlines.bin  M x 3 float32    x, y, z unit vectors (line strip pairs)

Points sit on an even lat/lon grid with a deterministic sub-cell jitter so the
projection never shows moire, and only land points survive.
"""
import json, math, os, random, struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'public/geo/countries.geo.json')
STEP = 1.1  # degrees of latitude between dot rows


def rings():
    data = json.load(open(SRC))
    out = []
    for feature in data['features']:
        geom = feature.get('geometry') or {}
        if geom.get('type') == 'Polygon':
            polys = [geom['coordinates']]
        elif geom.get('type') == 'MultiPolygon':
            polys = geom['coordinates']
        else:
            continue
        for poly in polys:
            for ring in poly:
                if len(ring) < 3:
                    continue
                xs = [p[0] for p in ring]
                ys = [p[1] for p in ring]
                out.append((min(xs), min(ys), max(xs), max(ys), ring))
    return out


def inside(lon, lat, ring):
    x, y = lon, lat
    poly = ring[4]
    hit = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i][0], poly[i][1]
        xj, yj = poly[j][0], poly[j][1]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi:
            hit = not hit
        j = i
    return hit


def is_land(lon, lat, rings, buckets):
    for ring in buckets[int((lat + 90) / 10)]:
        if ring[0] <= lon <= ring[2] and ring[1] <= lat <= ring[3] and inside(lon, lat, ring):
            return True
    return False


def main():
    rs = rings()
    buckets = [[] for _ in range(18)]
    for ring in rs:
        lo = max(0, int((ring[1] + 90) / 10))
        hi = min(17, int((ring[3] + 90) / 10))
        for b in range(lo, hi + 1):
            buckets[b].append(ring)

    rnd = random.Random(20251203)
    points = []
    lat = -88.0
    row = 0
    while lat <= 88.0:
        n = max(6, round(360 * math.cos(math.radians(lat)) / STEP))
        offset = (180.0 / n) if row % 2 else 0.0
        for j in range(n):
            lon = -180.0 + offset + (360.0 / n) * j
            jl = lon + (rnd.random() - 0.5) * STEP * 0.34
            jt = lat + (rnd.random() - 0.5) * STEP * 0.34
            if not is_land(jl, jt, rs, buckets):
                continue
            phi, lam = math.radians(jt), math.radians(jl)
            points.append((
                math.cos(phi) * math.cos(lam),
                math.sin(phi),
                math.cos(phi) * math.sin(lam),
                0.55 + rnd.random() * 0.45,
            ))
        lat += STEP
        row += 1

    os.makedirs(os.path.join(ROOT, 'public/geo'), exist_ok=True)
    with open(os.path.join(ROOT, 'public/geo/land-points.bin'), 'wb') as fh:
        fh.write(struct.pack('<I', len(points)))
        for p in points:
            fh.write(struct.pack('<4f', *p))

    # country outlines, split into strips so no segment jumps across the map
    lines = []
    for ring in rs:
        prev = None
        for lon, la in ring[4]:
            phi, lam = math.radians(la), math.radians(lon)
            cur = (math.cos(phi) * math.cos(lam), math.sin(phi), math.cos(phi) * math.sin(lam))
            if prev is not None and abs(lon - prev[0]) < 30 and abs(la - prev[1]) < 30:
                lines.append((prev[2], cur))
            prev = (lon, la, cur)
    with open(os.path.join(ROOT, 'public/geo/land-outlines.bin'), 'wb') as fh:
        fh.write(struct.pack('<I', len(lines) * 2))
        for a, b in lines:
            fh.write(struct.pack('<3f', *a))
            fh.write(struct.pack('<3f', *b))

    print(f'{len(points)} land points, {len(lines)} outline segments')


if __name__ == '__main__':
    main()
