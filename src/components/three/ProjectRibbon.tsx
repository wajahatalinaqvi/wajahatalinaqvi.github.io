"use client";

import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import type { Project } from "@/content/projects";

const GAP = 3.55;
const W = 3.0;
const H = 2.0;
// The ribbon loops: it holds at least this many plates (repeating the projects)
// so there is always a plate on both sides of the one in focus.
const MIN_PLATES = 7;

/** Always-positive modulo. */
const mod = (value: number, n: number) => ((value % n) + n) % n;
/** Distance from 0 on a loop of length n, in [-n/2, n/2). */
const wrap = (value: number, n: number) => mod(value + n / 2, n) - n / 2;

const vertex = /* glsl */ `
  uniform float uBend;
  uniform float uVelocity;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    // The strip curves away from the viewer toward its ends...
    world.z -= world.x * world.x * uBend;
    // ...and the planes billow with drag speed.
    world.z += sin(uv.x * 3.14159) * uVelocity * 0.06;
    world.y += sin(uv.x * 3.14159) * uVelocity * 0.025;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uFocus;
  uniform vec3 uInk;
  uniform vec3 uPaper;
  uniform float uAspect;
  varying vec2 vUv;
  float roundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  void main() {
    vec2 uv = (vUv - 0.5) * mix(0.9, 1.0, uFocus) + 0.5;
    vec4 tex = texture2D(uMap, uv);
    float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    vec3 duo = mix(uInk, uPaper, smoothstep(0.05, 0.95, lum));
    vec3 color = mix(duo, tex.rgb, uFocus);
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float d = roundedBox(p, vec2(uAspect * 0.5, 0.5), 0.045);
    float alpha = 1.0 - smoothstep(-0.002, 0.002, d);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

interface RibbonState {
  offset: number;
  target: number;
  velocity: number;
}

function Plate({
  project,
  index,
  count,
  state,
  hovered,
  onPick,
  onHover,
}: {
  project: Project;
  /** This plate's place on the loop, and the number of plates on it. */
  index: number;
  count: number;
  state: RefObject<RibbonState>;
  hovered: RefObject<number | null>;
  onPick: (index: number) => void;
  onHover: (index: number | null) => void;
}) {
  const texture = useTexture(project.image, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
  });
  const mesh = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uMap: { value: texture },
      uFocus: { value: 0 },
      uBend: { value: 0.045 },
      uVelocity: { value: 0 },
      uAspect: { value: W / H },
      uInk: { value: new THREE.Color("#2f45e8") },
      uPaper: { value: new THREE.Color("#e4e7e1") },
    }),
    [texture],
  );
  useFrame((_, delta) => {
    const s = state.current!;
    const m = mesh.current!;
    m.position.x = wrap(index - s.offset, count) * GAP;
    const isActive = Math.abs(wrap(index - s.target, count)) < 0.5;
    const isFocus = isActive || hovered.current === index;
    const u = material.current!.uniforms;
    u.uFocus.value = THREE.MathUtils.damp(
      u.uFocus.value,
      isFocus ? 1 : 0,
      6,
      delta,
    );
    u.uVelocity.value = s.velocity;
    const scale = THREE.MathUtils.damp(
      m.scale.x,
      isActive ? 1.08 : 0.92,
      6,
      delta,
    );
    m.scale.setScalar(scale);
  });
  return (
    <mesh
      ref={mesh}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta < 6) onPick(index);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHover(index);
      }}
      onPointerOut={() => onHover(null)}
    >
      <planeGeometry args={[W, H, 32, 12]} />
      <shaderMaterial
        ref={material}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
      />
    </mesh>
  );
}

// The ribbon's scroll state is shared, mutable frame-loop data by design.
/* eslint-disable react-hooks/immutability */
function Driver({
  state,
  reduced,
}: {
  state: RefObject<RibbonState>;
  reduced: boolean;
}) {
  const invalidate = useThree((s) => s.invalidate);
  useFrame((_, delta) => {
    const s = state.current!;
    const prev = s.offset;
    s.offset = reduced
      ? s.target
      : THREE.MathUtils.damp(s.offset, s.target, 6, Math.min(delta, 0.05));
    const v = (s.offset - prev) / Math.max(delta, 1e-3);
    s.velocity = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(s.velocity, v, 0.2),
      -8,
      8,
    );
    if (Math.abs(s.offset - s.target) > 1e-3) invalidate();
  });
  return null;
}

/* eslint-enable react-hooks/immutability */

export default function ProjectRibbon({
  items,
  active,
  onActive,
  onOpen,
  reduced,
  surface,
}: {
  items: Project[];
  active: number;
  onActive: (index: number) => void;
  onOpen: (index: number) => void;
  reduced: boolean;
  /** The element that receives drag gestures. */
  surface: RefObject<HTMLElement | null>;
}) {
  const state = useRef<RibbonState>({
    offset: active,
    target: active,
    velocity: 0,
  });
  const hovered = useRef<number | null>(null);
  const activeRef = useRef(active);
  const n = items.length;
  const copies = Math.max(1, Math.ceil(MIN_PLATES / n));
  const plates = n * copies;

  // Follow the active project when it changes from outside (arrows, keys),
  // the short way round, so stepping past the last project carries on to the first.
  useEffect(() => {
    activeRef.current = active;
    const s = state.current;
    const here = Math.round(s.target);
    s.target = here + wrap(active - mod(here, n), n);
  }, [active, n]);

  // Drag anywhere on the surface; release snaps to the nearest project.
  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    let startX = 0;
    let startTarget = 0;
    let dragging = false;
    const down = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      dragging = true;
      startX = event.clientX;
      startTarget = state.current.target;
      el.dataset.dragging = "true";
    };
    const move = (event: PointerEvent) => {
      if (!dragging) return;
      const unit = el.clientWidth / 4.2;
      state.current.target = startTarget - (event.clientX - startX) / unit;
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      delete el.dataset.dragging;
      const snapped = Math.round(state.current.target);
      state.current.target = snapped;
      const index = mod(snapped, n);
      if (index !== activeRef.current) {
        activeRef.current = index;
        onActive(index);
      }
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [n, onActive, surface]);

  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      frameloop={reduced ? "demand" : "always"}
      camera={{ position: [0, 0, 6.1], fov: 30 }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden="true"
    >
      <Driver state={state} reduced={reduced} />
      <Suspense fallback={null}>
        {Array.from({ length: plates }, (_, i) => (
          <Plate
            key={i}
            project={items[i % n]}
            index={i}
            count={plates}
            state={state}
            hovered={hovered}
            onHover={(index) => {
              hovered.current = index;
              document.body.style.cursor = index === null ? "" : "pointer";
            }}
            onPick={(plate) => {
              const s = state.current;
              const offset = Math.round(wrap(plate - s.target, plates));
              if (offset === 0) return onOpen(mod(plate, n));
              // Glide to the picked plate where it is, then report its project.
              s.target = Math.round(s.target) + offset;
              activeRef.current = mod(plate, n);
              onActive(activeRef.current);
            }}
          />
        ))}
      </Suspense>
    </Canvas>
  );
}
