import { describe, expect, it } from 'vitest';

import {
  GARMENTS,
  buildGarment,
  expandTubes,
  loftTube,
  mergeMeshes,
  type Tube,
} from './garments';

const RING: Tube = {
  sections: [
    { c: { x: 0, y: 1, z: 0 }, rx: 0.5, rz: 0.3 },
    { c: { x: 0, y: 0, z: 0 }, rx: 0.5, rz: 0.3 },
    { c: { x: 0, y: -1, z: 0 }, rx: 0.5, rz: 0.3 },
  ],
};

describe('loftTube', () => {
  it('rejects a tube that cannot be lofted', () => {
    expect(() => loftTube({ sections: [RING.sections[0]!] }, 16, 0)).toThrow(/two sections/);
    expect(() => loftTube(RING, 2, 0)).toThrow(/three radial/);
  });

  it('emits one vertex per ring position and six indices per quad', () => {
    const mesh = loftTube(RING, 16, 0);
    expect(mesh.positions.length).toBe(3 * 16 * 3);
    expect(mesh.indices.length).toBe(2 * 16 * 6);
    expect(mesh.heights.length).toBe(3 * 16);
  });

  it('closes the ring: the seam has no gap', () => {
    // The fold function is a sum of integer harmonics, so the displacement at
    // theta just under 2pi must approach the displacement at theta = 0. A
    // non-periodic displacement opens a visible slit down the garment.
    const mesh = loftTube(RING, 720, 1.3);
    const first = mesh.positions.slice(0, 3);
    const last = mesh.positions.slice(719 * 3, 720 * 3);
    const gap = Math.hypot(
      (first[0] ?? 0) - (last[0] ?? 0),
      (first[1] ?? 0) - (last[1] ?? 0),
      (first[2] ?? 0) - (last[2] ?? 0),
    );
    expect(gap).toBeLessThan(0.02);
  });

  it('never indexes past the end of the vertex buffer', () => {
    const mesh = loftTube(RING, 24, 0.9);
    const vertices = mesh.positions.length / 3;
    for (const index of mesh.indices) expect(index).toBeLessThan(vertices);
  });

  it('is deterministic', () => {
    expect(Array.from(loftTube(RING, 24, 2).positions)).toEqual(
      Array.from(loftTube(RING, 24, 2).positions),
    );
  });
});

describe('mergeMeshes', () => {
  it('offsets each mesh indices so tubes do not share vertices', () => {
    const one = loftTube(RING, 8, 0);
    const merged = mergeMeshes([one, one]);
    const vertices = merged.positions.length / 3;

    expect(vertices).toBe((one.positions.length / 3) * 2);
    expect(merged.indices.length).toBe(one.indices.length * 2);
    for (const index of merged.indices) expect(index).toBeLessThan(vertices);

    // The second tube's first triangle must point at the second tube's
    // vertices, not back at the first tube's.
    const half = one.indices.length;
    expect(merged.indices[half]).toBe((one.indices[0] ?? 0) + one.positions.length / 3);
  });
});

describe('GARMENTS', () => {
  it('has a spec per collection, and mirrors every limb', () => {
    expect(GARMENTS).toHaveLength(3);
    for (const spec of GARMENTS) {
      const limbs = spec.tubes.filter((t) => Math.abs(t.sections[0]!.c.x) > 1e-6);
      expect(limbs.length).toBeGreaterThan(0);
      // Each limb is authored once and appears twice once expanded.
      expect(expandTubes(spec)).toHaveLength(spec.tubes.length + limbs.length);
    }
  });

  it('splits the race short hem and leaves the tight hem flat', () => {
    // The split is the detail that says "race short" at a glance, so it is
    // worth a test that it is actually in the geometry rather than only in
    // the spec.
    const hemSpread = (id: string) => {
      const spec = GARMENTS.find((g) => g.id === id)!;
      const mesh = buildGarment(spec);
      let low = Infinity;
      let high = -Infinity;
      for (let i = 0; i < mesh.heights.length; i += 1) {
        if (mesh.heights[i]! < 0.995 || mesh.pieces[i]! < 0.5) continue;
        const y = mesh.positions[i * 3 + 1]!;
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
      return high - low;
    };
    expect(hemSpread('agile-3-race-shorts-black')).toBeGreaterThan(0.2);
    expect(hemSpread('thrive-half-tight-blue')).toBeLessThan(0.1);
  });

  it('builds every garment without a degenerate or non-finite vertex', () => {
    for (const spec of GARMENTS) {
      const mesh = buildGarment(spec);
      expect(mesh.positions.length).toBeGreaterThan(0);
      for (const value of mesh.positions) expect(Number.isFinite(value)).toBe(true);
    }
  });

  it('keeps the race short above the half tight hem', () => {
    // Not decoration: the two garments differ by inseam, and if the models do
    // not show that difference the switcher is telling the customer nothing.
    const lowest = (id: string) => {
      const spec = GARMENTS.find((g) => g.id === id)!;
      const mesh = buildGarment(spec);
      let min = Infinity;
      for (let i = 1; i < mesh.positions.length; i += 3) min = Math.min(min, mesh.positions[i]!);
      return min;
    };
    expect(lowest('agile-3-race-shorts-black')).toBeGreaterThan(lowest('thrive-half-tight-blue'));
  });
});
