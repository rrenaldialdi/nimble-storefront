/**
 * Garment material: a studio render of technical fabric.
 *
 * There is no halftone here. Screening the product was coherent with the mark
 * but it cost the thing a customer actually wants to judge — what the fabric
 * looks like — and on a near-white ground a dot screen reads as a pattern
 * printed on the garment rather than as light falling across it.
 *
 * What replaces it is a cheap approximation of a softbox studio:
 *
 *   - A large wrapped key, so the terminator is soft the way it is under a
 *     scrim rather than the hard line a point light gives.
 *   - A gradient environment sampled by the world normal, standing in for the
 *     bounce off a white cyclorama. This is what stops the shadow side going
 *     dead, and it is why the garment sits in the page rather than on it.
 *   - Sheen at grazing angles. Woven synthetics are retroreflective at the
 *     edges; without it nylon reads as rubber.
 *   - Micro-fuzz on the normal, below the threshold of being seen as texture
 *     but above the threshold of being felt as cloth.
 *
 * Output is filmic rather than linear-clipped: a studio highlight that clips
 * to flat white is the single clearest tell of a real-time render.
 */

export const GARMENT_VERTEX = /* glsl */ `
out vec3 vNormal;
out vec3 vWorldNormal;
out vec3 vView;
out vec3 vObject;
out float vHeight;
out float vAngle;
out float vPiece;

in float aHeight;
in float aAngle;
in float aPiece;

void main() {
  vNormal = normalize(normalMatrix * normal);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vObject = position;
  vec4 viewPos = modelViewMatrix * vec4(position, 1.0);
  vView = -viewPos.xyz;
  vHeight = aHeight;
  vAngle = aAngle;
  vPiece = aPiece;
  gl_Position = projectionMatrix * viewPos;
}
`;

export const GARMENT_FRAGMENT = /* glsl */ `
precision highp float;

uniform vec3  u_colour;      // the garment's own colourway, linear
uniform vec3  u_panelColour; // the second colour on a blocked garment
uniform float u_panelMix;    // 0 single colour, 1 blocked
uniform float u_panelSweep;  // how far the seam curves as it drops
uniform vec3  u_sky;         // cyclorama above
uniform vec3  u_floor;       // bounce below
uniform float u_roughness;
uniform float u_wireMix;     // 0 render, 1 technical
uniform float u_fade;        // reveal, 0..1

in vec3 vNormal;
in vec3 vWorldNormal;
in vec3 vView;
in vec3 vObject;
in float vHeight;
in float vAngle;
in float vPiece;

out vec4 fragColor;

// -- micro-fuzz -------------------------------------------------------------

float hash31(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
    f.z);
}

// -- tone -------------------------------------------------------------------

// Filmic shoulder. Highlights roll off instead of clipping, which is most of
// the difference between "render" and "screenshot of a game".
vec3 tonemap(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 wn = normalize(vWorldNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 v = normalize(vView);

  // Fabric is not smooth at the scale light cares about. Both terms are
  // deliberately above the frequency at which they would be seen as patches:
  // an earlier pass ran the fuzz an octave lower and the garment came out
  // blotchy, like worn leather rather than woven nylon.
  float fuzz = vnoise(vObject * 430.0) - 0.5;
  float weave = vnoise(vObject * vec3(900.0, 60.0, 900.0)) - 0.5;
  n = normalize(n + vec3(fuzz * 0.035 + weave * 0.014));

  // Reveal, bottom to top.
  float reveal = smoothstep(u_fade - 0.3, u_fade + 0.05, 1.0 - vHeight);
  if (reveal <= 0.003) discard;

  // --- lights ---------------------------------------------------------
  vec3 key = normalize(vec3(-0.55, 0.78, 0.62));
  vec3 fillDir = normalize(vec3(0.85, 0.1, 0.35));
  vec3 backDir = normalize(vec3(0.15, 0.35, -0.9));

  // Wrapped diffuse: a softbox lights past the geometric terminator.
  float wrap = 0.55;
  float kd = max(0.0, (dot(n, key) + wrap) / (1.0 + wrap));
  kd *= kd;

  float fd = max(0.0, (dot(n, fillDir) + 0.7) / 1.7) * 0.34;
  float bd = max(0.0, dot(n, backDir)) * 0.22;

  // Environment: the cyclorama above, its bounce below.
  vec3 env = mix(u_floor, u_sky, clamp(wn.y * 0.5 + 0.5, 0.0, 1.0));

  // --- colour blocking -------------------------------------------------
  // The pale front panel, with the seam sweeping down and in from the
  // shoulder. Body only: the sleeves on this garment are a single colour, and
  // running the mask through them would put a stripe down each arm.
  float toFront = abs(fract(vAngle - 0.25 + 0.5) - 0.5);
  float panelWidth = 0.175 + u_panelSweep * (0.4 - vHeight) * 0.46;
  float panelMask =
    smoothstep(panelWidth + 0.018, panelWidth - 0.018, toFront) *
    u_panelMix *
    step(vPiece, 0.5);
  vec3 base = mix(u_colour, u_panelColour, panelMask);

  vec3 diffuse = base * (kd * 0.95 + fd + bd + env * 0.62);

  // --- sheen -----------------------------------------------------------
  // Grazing-angle retroreflection, the thing that makes nylon look like nylon.
  // Broad and weak: a tight bright fresnel is what reads as latex, and a matte
  // woven short has almost none of it.
  float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6);
  vec3 sheen = mix(base, vec3(1.0), 0.5) * fres * mix(0.2, 0.08, u_roughness);

  // A broad soft specular from the key, spread wide by roughness. Kept low —
  // a running short reflects a softbox as a smear, not as a highlight.
  vec3 h = normalize(key + v);
  float spec = pow(max(dot(n, h), 0.0), mix(20.0, 4.0, u_roughness)) * mix(0.1, 0.02, u_roughness);

  vec3 colour = diffuse + sheen + spec;

  // Technical view: drop to a flat shell so the construction lines on top read.
  vec3 flat_ = mix(base, u_sky, 0.55) * (0.55 + kd * 0.3);
  colour = mix(colour, flat_, u_wireMix);

  colour = tonemap(colour * 1.08);
  colour = pow(colour, vec3(1.0 / 2.2));

  // Dither before the 8-bit write, or the soft gradients across a shoulder band.
  float dither = (hash31(vec3(gl_FragCoord.xy, 0.5)) - 0.5) / 255.0;
  fragColor = vec4(colour + dither, reveal);
}
`;
