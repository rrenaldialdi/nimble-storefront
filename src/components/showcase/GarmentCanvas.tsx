'use client';

import { useEffect, useRef } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  GLSL3,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh as ThreeMesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';

import { GARMENT_FRAGMENT, GARMENT_VERTEX } from './garment-material';
import { GARMENTS, buildGarment, buildTechLines } from './garments';

/**
 * Real-time garment viewer.
 *
 * Degrades the same way the hero does — no WebGL2, tab hidden, or scrolled out
 * of view and the loop stops. Under `prefers-reduced-motion` the model does not
 * spin on its own but can still be dragged, because the information (what the
 * back of the garment looks like) should not be reserved for people who are
 * fine with motion.
 */

const MAX_PIXEL_RATIO = 1.75;
// Finer than the hero's 16. The hero screens a whole viewport; this screens an
// object a third that size, and at 16 the garment carried too few dots to
// describe a fold.
const PITCH_CSS = 12;

/** 0 shows the whole garment; past ~1.4 it has dissolved upward. */
const HIDDEN = 1.4;

function geometryFor(index: number): BufferGeometry {
  const spec = GARMENTS[index] ?? GARMENTS[0]!;
  const mesh = buildGarment(spec);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(mesh.positions, 3));
  geometry.setAttribute('aHeight', new BufferAttribute(mesh.heights, 1));
  geometry.setIndex(new BufferAttribute(mesh.indices, 1));
  geometry.computeVertexNormals();
  return geometry;
}

function techGeometryFor(index: number): BufferGeometry {
  const spec = GARMENTS[index] ?? GARMENTS[0]!;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(buildTechLines(spec), 3));
  return geometry;
}

export function GarmentCanvas({
  garment,
  technical,
  className,
  onUnsupported,
}: {
  garment: number;
  technical: boolean;
  className?: string;
  onUnsupported: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  // Props the animation loop reads every frame. Refs rather than deps: the
  // loop must not be torn down and rebuilt when the customer picks a colour.
  const garmentRef = useRef(garment);
  const technicalRef = useRef(technical);
  garmentRef.current = garment;
  technicalRef.current = technical;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
    if (!context) {
      onUnsupported();
      return;
    }

    const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
    renderer.setClearColor(new Color(0x000000), 0);
    host.appendChild(canvas);
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';

    const scene = new Scene();
    const camera = new PerspectiveCamera(32, 1, 0.1, 50);

    const frameCamera = (index: number) => {
      const view = (GARMENTS[index] ?? GARMENTS[0]!).view;
      // Narrow viewports need the camera further back or the garment crops at
      // the sides; the multiplier is on distance only, so framing stays centred.
      const pull = camera.aspect < 0.9 ? 1.32 : 1;
      camera.position.set(0, view.height + 0.16, view.distance * pull);
      camera.lookAt(0, view.height, 0);
      camera.updateProjectionMatrix();
    };

    const pivot = new Group();
    scene.add(pivot);

    const material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: GARMENT_VERTEX,
      fragmentShader: GARMENT_FRAGMENT,
      side: DoubleSide,
      transparent: true,
      uniforms: {
        u_ground: { value: new Color(0.055, 0.072, 0.118) },
        u_accent: { value: new Color(0.33, 0.73, 0.95) },
        u_sheen: { value: new Color(0.2, 0.31, 0.46) },
        u_pitch: { value: PITCH_CSS },
        u_wireMix: { value: 0 },
        u_fade: { value: HIDDEN },
      },
    });

    const wireMaterial = new LineBasicMaterial({
      color: new Color(0.33, 0.73, 0.95),
      transparent: true,
      opacity: 0,
      depthTest: true,
    });

    let geometry = geometryFor(garmentRef.current);
    let wireGeometry = techGeometryFor(garmentRef.current);
    const mesh = new ThreeMesh(geometry, material);
    const wire = new LineSegments(wireGeometry, wireMaterial);
    pivot.add(mesh);
    pivot.add(wire);

    let shownGarment = garmentRef.current;
    let fade = HIDDEN; // start hidden, then reveal
    let fadingOut = false;

    const swapGeometry = (index: number) => {
      const next = geometryFor(index);
      const nextWire = techGeometryFor(index);
      mesh.geometry = next;
      wire.geometry = nextWire;
      geometry.dispose();
      wireGeometry.dispose();
      geometry = next;
      wireGeometry = nextWire;
      shownGarment = index;
      frameCamera(index);
    };

    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      const w = Math.floor(host.clientWidth);
      const h = Math.floor(host.clientHeight);
      if (w === width && h === height) return;
      width = w;
      height = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(h, 1);
      frameCamera(shownGarment);
      // Pitch is specified in CSS pixels, so it must be scaled into the device
      // pixels gl_FragCoord actually counts in.
      material.uniforms.u_pitch!.value = PITCH_CSS * ratio;
    };

    // --- interaction ---------------------------------------------------
    let spin = 0.35;
    let spinVelocity = 0;
    let dragging = false;
    let lastX = 0;

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      canvas.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      lastX = event.clientX;
      spin += dx * 0.009;
      spinVelocity = dx * 0.009;
    };
    const onPointerUp = (event: PointerEvent) => {
      dragging = false;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = 'grab';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let frame = 0;
    let running = false;
    let last = performance.now();

    const tick = () => {
      if (!running) return;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      resize();

      if (!dragging) {
        if (reduceMotion.matches) {
          spinVelocity *= 0.9;
        } else {
          spinVelocity += (0.22 - spinVelocity) * 0.02;
        }
        spin += spinVelocity * dt * 12;
      }
      pivot.rotation.y = spin;
      pivot.rotation.x = Math.sin(spin * 0.5) * 0.04;

      // Garment switch: dissolve upward, swap, dissolve back in.
      if (shownGarment !== garmentRef.current) fadingOut = true;
      const target = fadingOut ? HIDDEN : 0;
      fade += (target - fade) * Math.min(dt * 7, 1);
      if (fadingOut && fade > HIDDEN - 0.05) {
        swapGeometry(garmentRef.current);
        fadingOut = false;
      }
      material.uniforms.u_fade!.value = fade;

      const wireTarget = technicalRef.current ? 1 : 0;
      const wireMix = material.uniforms.u_wireMix!.value as number;
      const nextMix = wireMix + (wireTarget - wireMix) * Math.min(dt * 6, 1);
      material.uniforms.u_wireMix!.value = nextMix;
      wireMaterial.opacity = nextMix * 0.62 * (fade < 0.4 ? 1 : 0);

      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };
    const play = () => {
      if (running || document.hidden) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => (entry?.isIntersecting ? play() : stop()),
      { threshold: 0 },
    );
    observer.observe(host);

    const onVisibility = () => (document.hidden ? stop() : play());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', resize);

    resize();
    play();

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      geometry.dispose();
      wireGeometry.dispose();
      material.dispose();
      wireMaterial.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [onUnsupported]);

  return <div ref={hostRef} className={className} />;
}
