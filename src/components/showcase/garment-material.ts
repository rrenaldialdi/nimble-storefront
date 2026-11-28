/**
 * Garment material.
 *
 * The same halftone the hero uses, applied to real geometry. The screen is in
 * SCREEN space, not on the surface: a printed halftone belongs to the paper,
 * not to the thing photographed, so the dots stay a fixed size while the
 * garment turns underneath them. Mapping the screen onto the mesh instead
 * would make the dots swim, which reads as a texture and loses the whole idea.
 *
 * Lighting constants are copied from `hero/cloth-shader.ts` rather than
 * re-derived, so the hero and the showcase are lit by the same lamp.
 */

export const GARMENT_VERTEX = /* glsl */ `
out vec3 vNormal;
out vec3 vView;
out float vHeight;

in float aHeight;

void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 viewPos = modelViewMatrix * vec4(position, 1.0);
  vView = -viewPos.xyz;
  vHeight = aHeight;
  gl_Position = projectionMatrix * viewPos;
}
`;

export const GARMENT_FRAGMENT = /* glsl */ `
precision highp float;

uniform vec3  u_ground;
uniform vec3  u_accent;
uniform vec3  u_sheen;
uniform float u_pitch;      // halftone cell, in device pixels
uniform float u_wireMix;    // 0 solid, 1 technical
uniform float u_fade;       // reveal, 0..1

in vec3 vNormal;
in vec3 vView;
in float vHeight;

out vec4 fragColor;

void main() {
  // Double-sided: a hem shows its inside, and an inward-facing normal would
  // light it as though the lamp were behind the fabric.
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 viewDir = normalize(vView);
  vec3 lightDir = normalize(vec3(-0.45, 0.75, 0.55));

  float lambert = dot(n, lightDir) * 0.5 + 0.5;
  lambert *= lambert;

  // Fill from the opposite side. With a key light alone the shadow half drops
  // to bare navy and the garment reads as two flat shapes rather than as one
  // round object — a studio would never light a product that way.
  vec3 fillDir = normalize(vec3(0.72, -0.15, 0.42));
  float fill = dot(n, fillDir) * 0.5 + 0.5;
  fill *= fill;

  vec3 halfVec = normalize(lightDir + viewDir);
  float sheen = pow(max(dot(n, halfVec), 0.0), 1.8) * 0.22;
  float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 2.6);

  // Weighted toward the key. An even split between key and fill flattens the
  // tonal range to the point where every dot is the same size and the screen
  // stops describing a form at all.
  float lum = clamp(0.03 + lambert * 0.78 + fill * 0.14 + sheen * 1.3 + rim * 0.2, 0.0, 1.0);
  lum = pow(lum, 1.25);

  // Reveal runs bottom to top, the way the mark's own screen does.
  float reveal = smoothstep(u_fade - 0.35, u_fade + 0.05, 1.0 - vHeight);
  if (reveal <= 0.001) discard;

  float ang = 0.4363; // ~25 degrees, same screen angle as the hero
  mat2 screenRot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 cell = fract(screenRot * gl_FragCoord.xy / u_pitch) - 0.5;

  // Capped below the point where neighbouring dots fully merge. Past ~0.6 the
  // highlights flood into flat colour and the negative space between dots
  // turns into four-pointed stars, which reads as a pattern, not as light.
  float radius = sqrt(lum) * 0.58;
  float d = length(cell);
  float aa = fwidth(d) * 1.4 + 0.01;
  float dot_ = smoothstep(radius + aa, radius - aa, d);

  vec3 colour = u_ground + u_sheen * lum * 0.35;
  vec3 dotColour = mix(u_accent * 0.5, u_accent * 1.18, lum);
  colour = mix(colour, dotColour, dot_ * (0.5 + lum * 0.5));

  // Technical mode: the screen drops away and the surface reads as the lit
  // shell under it, so the wireframe drawn on top has something to sit on.
  colour = mix(colour, u_ground + u_accent * lum * 0.18, u_wireMix);

  colour += u_accent * rim * 0.12;

  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) / 255.0;
  fragColor = vec4(colour + dither, reveal);
}
`;
