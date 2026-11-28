'use client';

import { useEffect, useRef, useState } from 'react';

import { FRAGMENT_SHADER, VERTEX_SHADER } from './cloth-shader';

/**
 * Real-time cloth backdrop.
 *
 * Deliberately degrades rather than demands:
 *   - No WebGL2, or context creation fails → the CSS fallback behind it shows
 *     and nothing is logged at the user.
 *   - `prefers-reduced-motion` → one frame is drawn and the loop never starts.
 *     A still frame of this shader is a perfectly good image.
 *   - Tab hidden or canvas scrolled out of view → the loop stops. A hero that
 *     keeps a GPU busy while someone reads the footer is a battery bug.
 *
 * Resolution is capped below device pixel ratio on purpose. The image is soft
 * and organic, so rendering at 1.5x is indistinguishable from 3x and costs a
 * third of the fragments.
 */

const MAX_PIXEL_RATIO = 1.5;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('[cloth] shader failed to compile', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function ClothCanvas({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      setFailed(true);
      return;
    }

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();

    if (!vertex || !fragment || !program) {
      setFailed(true);
      return;
    }

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('[cloth] program failed to link', gl.getProgramInfoLog(program));
      setFailed(true);
      return;
    }
    gl.useProgram(program);

    // One full-screen triangle pair.
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uResolution = uniform('u_resolution');
    const uTime = uniform('u_time');
    const uScroll = uniform('u_scroll');
    const uPointer = uniform('u_pointer');

    // The hero keeps one palette in both colour schemes. It is a stated dark
    // block, the way a brand's hero photograph is, not a themed surface.
    gl.uniform3f(uniform('u_ground'), 0.055, 0.072, 0.118);
    gl.uniform3f(uniform('u_sheen'), 0.20, 0.31, 0.46);
    gl.uniform3f(uniform('u_accent'), 0.33, 0.73, 0.95);
    gl.uniform1f(uniform('u_accentAmount'), 0.1);

    const uDotFrequency = uniform('u_dotFrequency');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      const next = {
        w: Math.floor(canvas.clientWidth * ratio),
        h: Math.floor(canvas.clientHeight * ratio),
      };
      if (next.w === width && next.h === height) return;
      width = next.w;
      height = next.h;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uResolution, width, height);
      // Pitch is set in CSS pixels so the screen keeps the same density on a
      // phone as on a laptop, rather than getting finer with device ratio.
      //
      // 16px, not 11. At 11 the screen is so fine it reads as a photograph of
      // cloth and the halftone — the one thing tying the hero to the mark —
      // disappears. Past about 20 the dots merge into a lattice and the folds
      // go with them.
      gl.uniform1f(uDotFrequency, Math.max(canvas.clientHeight, 1) / 16);
    };

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (event: PointerEvent) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };

    let scroll = 0;
    const onScroll = () => {
      scroll = window.scrollY / Math.max(window.innerHeight, 1);
    };

    let frame = 0;
    let running = false;
    const start = performance.now();

    const draw = (animate: boolean) => {
      resize();
      gl.uniform1f(uTime, animate ? (performance.now() - start) / 1000 : 0);
      gl.uniform1f(uScroll, scroll);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = () => {
      if (!running) return;
      draw(true);
      frame = requestAnimationFrame(loop);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    const play = () => {
      if (running || reduceMotion.matches || document.hidden) return;
      running = true;
      frame = requestAnimationFrame(loop);
    };

    // Only run while the hero is actually on screen.
    const observer = new IntersectionObserver(
      ([entry]) => (entry?.isIntersecting ? play() : stop()),
      { threshold: 0 },
    );
    observer.observe(canvas);

    const onVisibility = () => (document.hidden ? stop() : play());
    const onMotionChange = () => {
      stop();
      if (reduceMotion.matches) draw(false);
      else play();
    };

    draw(!reduceMotion.matches);
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    reduceMotion.addEventListener('change', onMotionChange);

    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      reduceMotion.removeEventListener('change', onMotionChange);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteBuffer(buffer);
    };
  }, []);

  if (failed) return null;

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
