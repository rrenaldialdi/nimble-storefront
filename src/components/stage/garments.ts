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
  /** 0..1 around the garment, for panels and placed details. */
  angles: Float32Array;
  /** 0 for the body, 1 for a limb. Colour blocking stops at the armhole. */
  pieces: Float32Array;
}

/**
 * One lofted piece.
 *
 * The extras are all read from the brand's own product footage rather than
 * invented: a race short has a split up the outer thigh, its waistband is a
 * separate gathered band, and the longsleeve is panelled rather than one
 * colour. Without the first of those in particular the model reads as a tube,
 * because the split is the detail that says "race short" at a glance.
 */
export interface Tube {
  sections: Section[];
  /**
   * Where the hem rises, in radians around the piece. 0 is +x. For a leg the
   * outer thigh is 0 on the right and PI on the left.
   */
  splitTheta?: number;
  /** How far the hem rises at that angle, in model units. */
  splitRise?: number;
  /** Angular width of the rise. */
  splitWidth?: number;
  /** Multiplies the fold frequency. A waistband gathers far tighter than a leg. */
  ripple?: number;
}

export interface GarmentSpec {
  id: string;
  /** Tubes are lofted independently and merged: a body plus two legs or sleeves. */
  tubes: Tube[];
  /** Panelled garments carry a second colour on the front. See the shader. */
  panel?: { mix: number; sweep: number };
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
function fold(theta: number, s: number, seed: number, ripple = 1): number {
  const k = Math.max(1, Math.round(ripple));
  const amp = ripple > 1 ? 0.55 / ripple : 1;
  return (
    amp *
    (0.048 * Math.sin(5 * k * theta + seed + s * 2.1) +
      0.034 * Math.sin(8 * k * theta - seed * 1.7 + s * 3.4) +
      0.019 * Math.sin(13 * k * theta + seed * 0.6 - s * 1.3) +
      0.028 * Math.sin(3 * k * theta + seed * 2.2 + s * 5.0))
  );
}

/**
 * How far the hem has risen at this angle.
 *
 * Ramped in over the last third of the piece so the split opens gradually from
 * the thigh rather than appearing as a step. Periodic in theta, like the fold:
 * the distance is measured the short way round the circle, or the rise would
 * discontinue at the seam.
 */
function splitRise(theta: number, s: number, tube: Tube): number {
  const rise = tube.splitRise ?? 0;
  if (rise === 0 || tube.splitTheta === undefined) return 0;

  const width = tube.splitWidth ?? 1.15;
  let d = Math.abs(theta - tube.splitTheta) % TAU;
  if (d > Math.PI) d = TAU - d;

  const across = Math.max(0, 1 - (d / width) ** 2);
  const along = Math.max(0, (s - 0.62) / 0.38);
  return rise * across * across * (along * along);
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

/**
 * Interpolates extra cross-sections between the authored ones.
 *
 * A garment is authored with four or five sections because that is how many
 * decisions it actually takes. Shading it at four is another matter: the loft
 * creases at every authored ring and the fabric reads as folded card. This
 * fills in between with a Catmull-Rom spline, which passes through the
 * authored points rather than merely near them, so the silhouette is the one
 * that was drawn.
 */
export function resampleSections(sections: Section[], count: number): Section[] {
  if (sections.length < 2) throw new Error('resampling needs at least two sections');
  if (count < sections.length) return sections;

  const at = (i: number) => sections[Math.max(0, Math.min(sections.length - 1, i))]!;

  // Catmull-Rom through p1,p2 with p0,p3 as tangent handles.
  const spline = (p0: number, p1: number, p2: number, p3: number, t: number) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  };

  const out: Section[] = [];
  const spans = sections.length - 1;
  for (let i = 0; i < count; i += 1) {
    const u = (i / (count - 1)) * spans;
    const span = Math.min(Math.floor(u), spans - 1);
    const t = u - span;
    const [a, b, c, d] = [at(span - 1), at(span), at(span + 1), at(span + 2)];
    out.push({
      c: {
        x: spline(a.c.x, b.c.x, c.c.x, d.c.x, t),
        y: spline(a.c.y, b.c.y, c.c.y, d.c.y, t),
        z: spline(a.c.z, b.c.z, c.c.z, d.c.z, t),
      },
      rx: spline(a.rx, b.rx, c.rx, d.rx, t),
      rz: spline(a.rz, b.rz, c.rz, d.rz, t),
    });
  }
  return out;
}

/** Lofts one tube. Open at both ends — a hem shows its inside, as cloth does. */
export function loftTube(tube: Tube, radial: number, seed: number, piece = 0): Mesh {
  const sections = tube.sections;
  if (sections.length < 2) throw new Error('a tube needs at least two sections');
  if (radial < 3) throw new Error('a tube needs at least three radial segments');

  const rings = sections.length;
  const positions = new Float32Array(rings * radial * 3);
  const heights = new Float32Array(rings * radial);
  const angles = new Float32Array(rings * radial);
  const pieces = new Float32Array(rings * radial).fill(piece);

  for (let i = 0; i < rings; i += 1) {
    const section = sections[i]!;
    const prev = sections[Math.max(i - 1, 0)]!;
    const next = sections[Math.min(i + 1, rings - 1)]!;
    const tangent = norm(sub(next.c, prev.c));
    const { u, v } = frame(tangent);
    const s = i / (rings - 1);

    for (let j = 0; j < radial; j += 1) {
      const theta = (j / radial) * TAU;
      const d = 1 + fold(theta, s, seed, tube.ripple);
      const a = Math.cos(theta) * section.rx * d;
      const b = Math.sin(theta) * section.rz * d;
      const k = (i * radial + j) * 3;

      positions[k] = section.c.x + u.x * a + v.x * b;
      positions[k + 1] = section.c.y + u.y * a + v.y * b + splitRise(theta, s, tube);
      positions[k + 2] = section.c.z + u.z * a + v.z * b;
      heights[i * radial + j] = s;
      angles[i * radial + j] = j / radial;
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

  return { positions, indices, heights, angles, pieces };
}

/** Merges lofted tubes into one buffer, offsetting each tube's indices. */
export function mergeMeshes(meshes: Mesh[]): Mesh {
  const vertexCount = meshes.reduce((n, m) => n + m.positions.length / 3, 0);
  const indexCount = meshes.reduce((n, m) => n + m.indices.length, 0);

  const positions = new Float32Array(vertexCount * 3);
  const heights = new Float32Array(vertexCount);
  const angles = new Float32Array(vertexCount);
  const pieces = new Float32Array(vertexCount);
  const indices = new Uint32Array(indexCount);

  let vOffset = 0;
  let iOffset = 0;
  for (const mesh of meshes) {
    positions.set(mesh.positions, vOffset * 3);
    heights.set(mesh.heights, vOffset);
    angles.set(mesh.angles, vOffset);
    pieces.set(mesh.pieces, vOffset);
    for (let i = 0; i < mesh.indices.length; i += 1) {
      indices[iOffset + i] = mesh.indices[i]! + vOffset;
    }
    vOffset += mesh.positions.length / 3;
    iOffset += mesh.indices.length;
  }

  return { positions, indices, heights, angles, pieces };
}

/** Mirrors a piece to the other side of the body. */
function mirror(tube: Tube): Tube {
  return {
    ...tube,
    sections: tube.sections.map((s) => ({ ...s, c: { ...s.c, x: -s.c.x } })),
    // The frame's u axis stays +x on both sides, so the outer face of the
    // mirrored piece is half a turn around.
    splitTheta: tube.splitTheta === undefined ? undefined : tube.splitTheta + Math.PI,
  };
}

/**
 * The three garments, one per collection, so the switcher has a reason to
 * exist beyond showing off.
 *
 * Proportions and details are read off the brand's own product video, not
 * guessed: the race short really does have a deep split up the outer thigh and
 * a gathered elastic waistband, and the longsleeve really is panelled, with a
 * pale front and darker sides. Those three details are most of what separates
 * "a running short" from "a tube with a gap in it".
 */
export const GARMENTS: GarmentSpec[] = [
  {
    id: 'agile-3-race-shorts-black',
    view: { distance: 2.75, height: 0.1 },
    tubes: [
      // Waistband. Its own piece, gathered tight: in the footage the band is
      // visibly a different surface from the short, puckered along its length.
      {
        ripple: 5,
        sections: [
          { c: { x: 0, y: 0.6, z: 0 }, rx: 0.442, rz: 0.282 },
          { c: { x: 0, y: 0.545, z: 0 }, rx: 0.45, rz: 0.288 },
          { c: { x: 0, y: 0.485, z: 0 }, rx: 0.444, rz: 0.284 },
        ],
      },
      // The body ends flat, INSIDE the legs. Two lofted tubes cannot meet
      // along a crotch seam — every attempt to end the body at the join left
      // either a ledge round the hip or a tapered spur poking through the
      // front. So the legs start above the body's hem and run slightly deeper,
      // and what the eye reads at the hip is the legs, continuous, separating
      // into two. Which is what shorts actually look like.
      {
        sections: [
          { c: { x: 0, y: 0.54, z: 0 }, rx: 0.404, rz: 0.252 },
          { c: { x: 0, y: 0.44, z: 0 }, rx: 0.424, rz: 0.272 },
          { c: { x: 0, y: 0.34, z: 0 }, rx: 0.432, rz: 0.276 },
          { c: { x: 0, y: 0.26, z: 0 }, rx: 0.43, rz: 0.274 },
        ],
      },
      // Legs start high enough to be inside the body at the junction, and the
      // hem rises on the outer thigh — the race split.
      {
        splitTheta: 0,
        splitRise: 0.16,
        splitWidth: 0.95,
        sections: [
          { c: { x: 0.185, y: 0.46, z: 0 }, rx: 0.275, rz: 0.3 },
          { c: { x: 0.235, y: 0.12, z: 0 }, rx: 0.258, rz: 0.278 },
          { c: { x: 0.27, y: -0.16, z: 0 }, rx: 0.25, rz: 0.265 },
          { c: { x: 0.3, y: -0.4, z: 0 }, rx: 0.268, rz: 0.265 },
        ],
      },
    ],
  },
  {
    id: 'thrive-half-tight-blue',
    view: { distance: 3.5, height: -0.2 },
    tubes: [
      {
        ripple: 4,
        sections: [
          { c: { x: 0, y: 0.6, z: 0 }, rx: 0.4, rz: 0.268 },
          { c: { x: 0, y: 0.55, z: 0 }, rx: 0.406, rz: 0.272 },
          { c: { x: 0, y: 0.495, z: 0 }, rx: 0.4, rz: 0.268 },
        ],
      },
      {
        sections: [
          { c: { x: 0, y: 0.545, z: 0 }, rx: 0.366, rz: 0.24 },
          { c: { x: 0, y: 0.4, z: 0 }, rx: 0.41, rz: 0.27 },
          { c: { x: 0, y: 0.34, z: 0 }, rx: 0.392, rz: 0.258 },
          { c: { x: 0, y: 0.26, z: 0 }, rx: 0.388, rz: 0.256 },
        ],
      },
      // No split: a tight is cut close and hems flat at the knee.
      {
        sections: [
          { c: { x: 0.172, y: 0.46, z: 0 }, rx: 0.248, rz: 0.278 },
          { c: { x: 0.235, y: 0.1, z: 0 }, rx: 0.205, rz: 0.228 },
          { c: { x: 0.27, y: -0.24, z: 0 }, rx: 0.185, rz: 0.205 },
          { c: { x: 0.28, y: -0.62, z: 0 }, rx: 0.165, rz: 0.18 },
          { c: { x: 0.28, y: -0.92, z: 0 }, rx: 0.155, rz: 0.17 },
        ],
      },
    ],
  },
  {
    id: 'agile-longsleeve-tee-black-grey',
    view: { distance: 3.3, height: 0.1 },
    // Pale front panel, darker sides and sleeves, with the seam sweeping down
    // from the shoulder — the colour blocking in the product video.
    panel: { mix: 1, sweep: 0.62 },
    tubes: [
      {
        sections: [
          { c: { x: 0, y: 0.66, z: 0 }, rx: 0.36, rz: 0.2 },
          { c: { x: 0, y: 0.56, z: 0 }, rx: 0.4, rz: 0.23 },
          { c: { x: 0, y: 0.26, z: 0 }, rx: 0.41, rz: 0.24 },
          { c: { x: 0, y: -0.12, z: 0 }, rx: 0.39, rz: 0.23 },
          { c: { x: 0, y: -0.44, z: 0 }, rx: 0.42, rz: 0.25 },
        ],
      },
      // Sleeves leave the shoulder outward before they drop. Hung close to the
      // body they disappear into its silhouette, and a longsleeve whose sleeves
      // cannot be seen is selling the wrong garment.
      {
        sections: [
          { c: { x: 0.34, y: 0.6, z: 0 }, rx: 0.16, rz: 0.16 },
          { c: { x: 0.62, y: 0.46, z: 0.01 }, rx: 0.145, rz: 0.145 },
          { c: { x: 0.86, y: 0.18, z: 0.02 }, rx: 0.125, rz: 0.125 },
          { c: { x: 0.99, y: -0.14, z: 0.04 }, rx: 0.105, rz: 0.105 },
        ],
      },
    ],
  },
];

const RADIAL = 96;
const RINGS = 40;

/**
 * Expands a spec into the pieces actually lofted.
 *
 * A limb is authored once and mirrored. Anything whose first section sits off
 * the centre line is a limb; a waistband and a body do not, so they are left
 * alone. Writing both legs out by hand is how the two sides drifted apart in
 * an earlier pass.
 */
export function expandTubes(spec: GarmentSpec): Tube[] {
  return spec.tubes.flatMap((tube) =>
    Math.abs(tube.sections[0]?.c.x ?? 0) > 1e-6 ? [tube, mirror(tube)] : [tube],
  );
}

/** Builds one garment's merged mesh. Deterministic: same input, same bytes. */
export function buildGarment(spec: GarmentSpec): Mesh {
  return mergeMeshes(
    expandTubes(spec).map((tube, index) =>
      loftTube(
        { ...tube, sections: resampleSections(tube.sections, RINGS) },
        RADIAL,
        index * 1.7,
        Math.abs(tube.sections[0]?.c.x ?? 0) > 1e-6 ? 1 : 0,
      ),
    ),
  );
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

  expandTubes(spec).forEach((tube, tubeIndex) => {
    // Rings at the AUTHORED sections, not the resampled ones: a pattern has a
    // waistband, a hip and a hem, not forty evenly spaced contours.
    const mesh = loftTube(tube, ringDetail, tubeIndex * 1.7);
    const rings = tube.sections.length;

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
