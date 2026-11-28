/**
 * Cloth shader.
 *
 * A full-screen fragment shader, with no geometry and no 3D library. The
 * folds come from domain-warped fractal noise, which produces fabric-like
 * drape far more convincingly than a low-poly mesh would, and the whole thing
 * is a few kilobytes rather than the ~150KB a 3D library would add to the
 * first page a customer loads.
 *
 * Lighting is deliberately fabric lighting rather than plastic: a broad, soft
 * sheen rather than a tight specular dot, because textiles scatter light along
 * the weave. The weave itself is a high-frequency modulation on top.
 */

export const VERTEX_SHADER = /* glsl */ `#version 300 es
in vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

export const FRAGMENT_SHADER = /* glsl */ `#version 300 es
precision highp float;

uniform vec2  u_resolution;
uniform float u_time;
uniform float u_scroll;
uniform vec2  u_pointer;
uniform vec3  u_ground;
uniform vec3  u_sheen;
uniform vec3  u_accent;
uniform float u_accentAmount;
uniform float u_dotFrequency;

out vec4 fragColor;

// -- noise ------------------------------------------------------------------

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(dot(hash(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
        dot(hash(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(hash(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
        dot(hash(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
    u.y);
}

// Three octaves. A fourth adds crunch that reads as foil rather than cloth,
// and costs noticeably more on the mid-range Android phones most of this
// site's traffic arrives on.
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

/**
 * Height of the drape at p. Two levels of domain warp: the first bends the
 * field into folds, the second breaks their regularity so the cloth does not
 * read as corrugation.
 */
float drape(vec2 p, float t) {
  // Warp strength is kept low on purpose. Turn it up and the folds stop
  // reading as cloth and start reading as poured liquid.
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.06)), fbm(p + vec2(5.2, 1.3)));
  vec2 r = vec2(fbm(p + 1.7 * q + vec2(1.7, 9.2) + t * 0.035),
                fbm(p + 1.7 * q + vec2(8.3, 2.8)));
  return fbm(p + 1.5 * r);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);

  // Scroll pulls the drape downward; the pointer tilts it. Both are gentle —
  // this is a backdrop, not a toy, and it sits behind readable type.
  float t = u_time;
  p += vec2(u_pointer.x * 0.06, u_pointer.y * 0.06);
  p.y += u_scroll * 0.35;

  // Folds are stretched along the vertical: hanging fabric drapes with the
  // grain, it does not ripple evenly in all directions.
  vec2 sp = vec2(p.x * 1.25, p.y * 0.62);

  float h = drape(sp, t);

  // Normal from the height gradient. Three samples rather than four: the
  // diagonal pair is enough for lighting this soft.
  float e = 0.018;
  float hx = drape(sp + vec2(e, 0.0), t);
  float hy = drape(sp + vec2(0.0, e), t);
  // A large z flattens the normals. Textile is a soft surface; sharp normals
  // are what made the first pass look like metal.
  vec3 n = normalize(vec3((h - hx) / e, (h - hy) / e, 4.2));

  vec3 lightDir = normalize(vec3(-0.45, 0.75, 0.55));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);

  // Half-Lambert. Textile scatters light into its own shadow side rather than
  // dropping to black the way a hard surface does.
  float lambert = dot(n, lightDir) * 0.5 + 0.5;
  lambert *= lambert;

  // Fabric sheen: broad and low, never a tight highlight.
  vec3 halfVec = normalize(lightDir + viewDir);
  float sheen = pow(max(dot(n, halfVec), 0.0), 1.8) * 0.22;
  float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 3.4);

  // Weave. High frequency, very low amplitude — felt rather than seen.
  float weave = (sin(sp.x * 520.0) * sin(sp.y * 520.0)) * 0.007;

  // Luminance of the lit cloth. This is the image the halftone screens.
  float lum = lambert * 0.72 + sheen * 1.6 + rim * 0.22 + weave;
  lum = clamp(lum, 0.0, 1.0);

  // Density ramp. uv.y is 0 at the BOTTOM in GL, so this runs the screen dense
  // along the top edge and clear at the bottom — matching the brand mark, and
  // leaving the wordmark and tagline on settled ground.
  float fade = smoothstep(0.02, 0.92, uv.y);
  lum *= fade;

  // --- Halftone --------------------------------------------------------
  // The mark is a dithered image, not a dot grid: its dots vary because they
  // sample a picture underneath. Same here — dot AREA tracks the cloth's
  // luminance, so folds read as bright clusters and shadows thin out.
  //
  // The screen is rotated off-axis. A grid aligned to the pixel axes reads as
  // a regular polka pattern, which is exactly what makes cheap halftones look
  // cheap.
  float ang = 0.4363; // ~25 degrees
  mat2 screenRot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 cellUv = screenRot * vec2(uv.x * aspect, uv.y) * u_dotFrequency;

  vec2 cell = fract(cellUv) - 0.5;
  // Jitter each cell slightly so the lattice never resolves into rows.
  vec2 id = floor(cellUv);
  float jitter = fract(sin(dot(id, vec2(41.3, 289.1))) * 43758.5453);
  cell += (jitter - 0.5) * 0.14;

  // Area proportional to luminance means radius follows its square root.
  // Lifted slightly off zero so the sparse regions still carry a faint screen
  // rather than cutting to flat navy.
  float radius = sqrt(lum) * 0.72;
  float d = length(cell);
  // Softness scales with cell size so dots stay smooth at every resolution.
  float aa = fwidth(d) * 1.4 + 0.004;
  float dot_ = smoothstep(radius + aa, radius - aa, d);

  // --- Compose ---------------------------------------------------------
  vec3 colour = u_ground;

  // A faint continuous wash under the screen, so the frame is not pure dots
  // and the cloth still reads as a lit surface.
  colour += u_sheen * lum * 0.3;

  // The dots. The mark's screen is luminous, so these run bright and gain
  // further where the cloth catches light — the brightest clusters sit on the
  // fold crests, which is what makes the field read as an image rather than a
  // pattern.
  vec3 dotColour = mix(u_accent * 0.48, u_accent * 1.16, lum);
  colour = mix(colour, dotColour, dot_ * (0.45 + lum * 0.55));

  colour += u_accent * rim * u_accentAmount * fade;

  // Ease the very top edge down so the screen slides under the header instead
  // of butting against it.
  colour *= mix(1.0, 0.78, smoothstep(0.84, 1.0, uv.y));

  // Dither before the 8-bit write, or wide soft gradients band visibly.
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) / 255.0;
  fragColor = vec4(colour + dither, 1.0);
}
`;
