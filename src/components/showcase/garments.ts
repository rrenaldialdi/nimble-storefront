/**
 * Garment geometry.
 *
 * NIMBLE has no 3D assets and no studio photography, so the showcase models are
 * built here rather than loaded. Each garment is a set of lofted cross-sections
 * — the way a pattern maker thinks about a body, and the way a tech pack draws
 * one — with a periodic fold function displacing the radius so the surface
 * reads as cloth rather than as a solid of revolution.
 *
 * Deliberately stylised. These are not photographs and the page says so; the
 * aim is a technical drawing that moves, not a render pretending to be a photo.
 *
 * Pure geometry on purpose: no three.js import, so the fold maths and the
 * winding order are unit-testable without a GPU.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** One cross-section: where it sits, and how wide it is on each axis. */
export interface Section {
  /** Centre of the section in model space. */
  c: Vec3;
  /** Half-width across the body (left to right). */
  rx: number;
  /** Half-width front to back. */
  rz: number;
}

export interface Mesh {
  positions: Float32Array;
  indices: Uint32Array;
  /** 0..1 along the garment, for the shader's fade. */
  heights: Float32Array;
}

export interface GarmentSpec {
  id: string;
  /** Tubes are lofted independently and merged: a body plus two legs or sleeves. */
  tubes: Section[][];
  /**
   * How the camera frames this garment. A half tight is twice the height of a
   * race short; one distance for all three either crops the tight's hem or
   * leaves the short swimming in empty frame.
   */
  view: { distance: number; height: number };
}

const TAU = Math.PI * 2;

/**
 * Fold displacement, as a sum of integer harmonics around the section.
 *
 * Integer harmonics matter: any function of theta used here must come back to
 * itself at theta = 2pi, or the loft opens a visible seam down one side. Noise
 * sampled on a line does not, which is why this is sines rather than fbm.
 */
function fold(theta: number, s: number, seed: number): number {
  return (
    0.048 * Math.sin(5 * theta + seed + s * 2.1) +
    0.034 * Math.sin(8 * theta - seed * 1.7 + s * 3.4) +
    0.019 * Math.sin(13 * theta + seed * 0.6 - s * 1.3) +
    0.028 * Math.sin(3 * theta + seed * 2.2 + s * 5.0)
  );
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function norm(v: Vec3): Vec3 {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

/**
 * Frame for a section, built from the local tangent.
 *
 * The helper axis is swapped when the tangent is close to vertical. Without
 * that swap a vertical tube — which is most of a garment — hits the degenerate
 * case where the cross product collapses and the ring inverts.
 */
function frame(tangent: Vec3): { u: Vec3; v: Vec3 } {
  const helper: Vec3 = Math.abs(tangent.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 };
  const u = norm(cross(helper, tangent));
  const v = norm(cross(tangent, u));
  return { u, v };
}

/** Lofts one tube. Open at both ends — a hem shows its inside, as cloth does. */
export function loftTube(sections: Section[], radial: number, seed: number): Mesh {
  if (sections.length < 2) throw new Error('a tube needs at least two sections');
  if (radial < 3) throw new Error('a tube needs at least three radial segments');

  const rings = sections.length;
  const positions = new Float32Array(rings * radial * 3);
  const heights = new Float32Array(rings * radial);

  for (let i = 0; i < rings; i += 1) {
    const section = sections[i]!;
    const prev = sections[Math.max(i - 1, 0)]!;
    const next = sections[Math.min(i + 1, rings - 1)]!;
    const tangent = norm(sub(next.c, prev.c));
    const { u, v } = frame(tangent);
    const s = i / (rings - 1);

    for (let j = 0; j < radial; j += 1) {
      const theta = (j / radial) * TAU;
      const d = 1 + fold(theta, s, seed);
      const a = Math.cos(theta) * section.rx * d;
      const b = Math.sin(theta) * section.rz * d;
      const k = (i * radial + j) * 3;

      positions[k] = section.c.x + u.x * a + v.x * b;
      positions[k + 1] = section.c.y + u.y * a + v.y * b;
      positions[k + 2] = section.c.z + u.z * a + v.z * b;
      heights[i * radial + j] = s;
    }
  }

  // Two triangles per quad, wound counter-clockwise seen from outside.
  const indices = new Uint32Array((rings - 1) * radial * 6);
  let t = 0;
  for (let i = 0; i < rings - 1; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const jNext = (j + 1) % radial;
      const a = i * radial + j;
      const b = i * radial + jNext;
      const c = (i + 1) * radial + j;
      const d = (i + 1) * radial + jNext;

      indices[t] = a;
      indices[t + 1] = c;
      indices[t + 2] = b;
      indices[t + 3] = b;
      indices[t + 4] = c;
      indices[t + 5] = d;
      t += 6;
    }
  }

  return { positions, indices, heights };
}

/** Merges lofted tubes into one buffer, offsetting each tube's indices. */
export function mergeMeshes(meshes: Mesh[]): Mesh {
  const vertexCount = meshes.reduce((n, m) => n + m.positions.length / 3, 0);
  const indexCount = meshes.reduce((n, m) => n + m.indices.length, 0);

  const positions = new Float32Array(vertexCount * 3);
  const heights = new Float32Array(vertexCount);
  const indices = new Uint32Array(indexCount);

  let vOffset = 0;
  let iOffset = 0;
  for (const mesh of meshes) {
    positions.set(mesh.positions, vOffset * 3);
    heights.set(mesh.heights, vOffset);
    for (let i = 0; i < mesh.indices.length; i += 1) {
      indices[iOffset + i] = mesh.indices[i]! + vOffset;
    }
    vOffset += mesh.positions.length / 3;
    iOffset += mesh.indices.length;
  }

  return { positions, indices, heights };
}

function leg(side: 1 | -1, sections: Section[]): Section[] {
  return sections.map((s) => ({ ...s, c: { ...s.c, x: s.c.x * side } }));
}

/**
 * The three garments, one per collection, so the switcher has a reason to
 * exist beyond showing off. Proportions follow the published size charts:
 * the race short's 3" inseam really is a third of the half tight's leg.
 */
export const GARMENTS: GarmentSpec[] = [
  {
    id: 'agile-3-race-shorts-black',
    view: { distance: 2.5, height: 0.08 },
    tubes: [
      // The body stops at the hip. Carry it lower and it hangs over the leg
      // openings as a skirt, which is exactly what a short is not.
      [
        { c: { x: 0, y: 0.54, z: 0 }, rx: 0.42, rz: 0.26 },
        { c: { x: 0, y: 0.4, z: 0 }, rx: 0.46, rz: 0.29 },
        { c: { x: 0, y: 0.24, z: 0 }, rx: 0.5, rz: 0.33 },
        { c: { x: 0, y: 0.13, z: 0 }, rx: 0.51, rz: 0.34 },
      ],
      leg(-1, [
        { c: { x: 0.24, y: 0.16, z: 0 }, rx: 0.26, rz: 0.3 },
        { c: { x: 0.28, y: -0.1, z: 0 }, rx: 0.24, rz: 0.26 },
        { c: { x: 0.31, y: -0.36, z: 0 }, rx: 0.27, rz: 0.27 },
      ]),
      leg(1, [
        { c: { x: 0.24, y: 0.16, z: 0 }, rx: 0.26, rz: 0.3 },
        { c: { x: 0.28, y: -0.1, z: 0 }, rx: 0.24, rz: 0.26 },
        { c: { x: 0.31, y: -0.36, z: 0 }, rx: 0.27, rz: 0.27 },
      ]),
    ],
  },
  {
    id: 'thrive-half-tight-blue',
    view: { distance: 3.5, height: -0.2 },
    tubes: [
      [
        { c: { x: 0, y: 0.54, z: 0 }, rx: 0.38, rz: 0.25 },
        { c: { x: 0, y: 0.38, z: 0 }, rx: 0.41, rz: 0.27 },
        { c: { x: 0, y: 0.24, z: 0 }, rx: 0.44, rz: 0.29 },
        { c: { x: 0, y: 0.16, z: 0 }, rx: 0.44, rz: 0.29 },
      ],
      // Legs wide enough apart that the inseam is a gap, not an overlap. At
      // ±0.23 with a 0.24 radius the two tubes met in the middle and the
      // garment read as a skirt.
      leg(-1, [
        { c: { x: 0.25, y: 0.18, z: 0 }, rx: 0.21, rz: 0.27 },
        { c: { x: 0.27, y: -0.24, z: 0 }, rx: 0.185, rz: 0.21 },
        { c: { x: 0.28, y: -0.62, z: 0 }, rx: 0.165, rz: 0.18 },
        { c: { x: 0.28, y: -0.92, z: 0 }, rx: 0.155, rz: 0.17 },
      ]),
      leg(1, [
        { c: { x: 0.25, y: 0.18, z: 0 }, rx: 0.21, rz: 0.27 },
        { c: { x: 0.27, y: -0.24, z: 0 }, rx: 0.185, rz: 0.21 },
        { c: { x: 0.28, y: -0.62, z: 0 }, rx: 0.165, rz: 0.18 },
        { c: { x: 0.28, y: -0.92, z: 0 }, rx: 0.155, rz: 0.17 },
      ]),
    ],
  },
  {
    id: 'agile-longsleeve-tee-black-grey',
    view: { distance: 3.15, height: 0.14 },
    tubes: [
      [
        { c: { x: 0, y: 0.66, z: 0 }, rx: 0.36, rz: 0.2 },
        { c: { x: 0, y: 0.56, z: 0 }, rx: 0.4, rz: 0.23 },
        { c: { x: 0, y: 0.26, z: 0 }, rx: 0.41, rz: 0.24 },
        { c: { x: 0, y: -0.06, z: 0 }, rx: 0.39, rz: 0.23 },
        { c: { x: 0, y: -0.34, z: 0 }, rx: 0.42, rz: 0.25 },
      ],
      // Sleeves leave the shoulder outward before they drop. Hung close to the
      // body they disappear into its silhouette, and a longsleeve whose sleeves
      // cannot be seen is selling the wrong garment.
      leg(-1, [
        { c: { x: 0.34, y: 0.6, z: 0 }, rx: 0.16, rz: 0.16 },
        { c: { x: 0.62, y: 0.46, z: 0.01 }, rx: 0.145, rz: 0.145 },
        { c: { x: 0.86, y: 0.18, z: 0.02 }, rx: 0.125, rz: 0.125 },
        { c: { x: 0.99, y: -0.14, z: 0.04 }, rx: 0.105, rz: 0.105 },
      ]),
      leg(1, [
        { c: { x: 0.34, y: 0.6, z: 0 }, rx: 0.16, rz: 0.16 },
        { c: { x: 0.62, y: 0.46, z: 0.01 }, rx: 0.145, rz: 0.145 },
        { c: { x: 0.86, y: 0.18, z: 0.02 }, rx: 0.125, rz: 0.125 },
        { c: { x: 0.99, y: -0.14, z: 0.04 }, rx: 0.105, rz: 0.105 },
      ]),
    ],
  },
];

const RADIAL = 72;

/** Builds one garment's merged mesh. Deterministic: same input, same bytes. */
export function buildGarment(spec: GarmentSpec): Mesh {
  return mergeMeshes(spec.tubes.map((tube, index) => loftTube(tube, RADIAL, index * 1.7 + 0.4)));
}

/**
 * Line pairs for the technical view.
 *
 * Not `WireframeGeometry` over the render mesh: at 72 radial segments that is
 * several thousand edges and reads as noise rather than as construction. This
 * draws what a pattern actually has — the cross-section rings, and a handful
 * of vertical seams running down each piece.
 */
export function buildTechLines(spec: GarmentSpec, seams = 12, ringDetail = 48): Float32Array {
  const points: number[] = [];

  spec.tubes.forEach((tube, tubeIndex) => {
    const mesh = loftTube(tube, ringDetail, tubeIndex * 1.7 + 0.4);
    const rings = tube.length;

    const at = (ring: number, step: number) => {
      const k = (ring * ringDetail + (step % ringDetail)) * 3;
      return [mesh.positions[k]!, mesh.positions[k + 1]!, mesh.positions[k + 2]!] as const;
    };

    for (let ring = 0; ring < rings; ring += 1) {
      for (let step = 0; step < ringDetail; step += 1) {
        points.push(...at(ring, step), ...at(ring, step + 1));
      }
    }

    const stride = Math.max(1, Math.round(ringDetail / seams));
    for (let step = 0; step < ringDetail; step += stride) {
      for (let ring = 0; ring < rings - 1; ring += 1) {
        points.push(...at(ring, step), ...at(ring + 1, step));
      }
    }
  });

  return new Float32Array(points);
}
