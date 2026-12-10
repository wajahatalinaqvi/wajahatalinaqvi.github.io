"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  PresentationControls,
  RoundedBox,
} from "@react-three/drei";
import { layers, type Layer, type LayerId } from "@/content/layers";
import { createLayerTexture } from "@/components/three/layerTextures";

const SLAB = { w: 3.4, h: 0.16, d: 2.4 };
const KRAFT = "#E09A3E";
const COBALT = "#2F45E8";
const FLOW = 8;
const ASSEMBLE_AT = 1.5; // seconds until the keyframed assembly is done

export interface StackSceneProps {
  hovered: LayerId | null;
  onHover: (id: LayerId | null) => void;
  onSelect: (id: LayerId) => void;
  /** 0 at the top of the page, 1 once the hero has scrolled away. */
  progress: RefObject<number>;
  reduced: boolean;
  interactive: boolean;
  active: boolean;
}

// How far apart the layers sit. Opens a little at rest, fully on scroll.
function spacingFor(explode: number) {
  return THREE.MathUtils.lerp(0.44, 1.12, explode);
}

// Each layer's body is a different physical material, read top to bottom:
// frosted glass interface, lacquered cobalt app, brushed-metal backend,
// clear-coated ink integrations.
function LayerMaterial({ id, color }: { id: LayerId; color: string }) {
  if (id === "interface")
    return (
      <meshPhysicalMaterial
        color={color}
        transmission={0.55}
        thickness={0.6}
        roughness={0.32}
        ior={1.45}
        clearcoat={1}
        clearcoatRoughness={0.2}
      />
    );
  if (id === "app")
    return (
      <meshPhysicalMaterial
        color={color}
        roughness={0.38}
        clearcoat={1}
        clearcoatRoughness={0.12}
      />
    );
  if (id === "backend")
    return (
      <meshPhysicalMaterial
        color={color}
        metalness={0.75}
        roughness={0.34}
        anisotropy={0.7}
      />
    );
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={0.5}
      metalness={0.2}
      clearcoat={0.6}
      clearcoatRoughness={0.3}
    />
  );
}

// The drawn surface on top of each slab. The backend's request log scrolls.
function Face({ id, reduced }: { id: LayerId; reduced: boolean }) {
  const texture = useMemo(() => createLayerTexture(id), [id]);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame((_, delta) => {
    // eslint-disable-next-line react-hooks/immutability
    if (id === "backend" && !reduced) texture.offset.y += delta * 0.05;
  });
  return (
    <mesh
      rotation-x={-Math.PI / 2}
      position-y={SLAB.h / 2 + 0.003}
      raycast={() => null}
    >
      <planeGeometry args={[SLAB.w - 0.14, SLAB.d - 0.14]} />
      <meshStandardMaterial
        map={texture}
        transparent
        roughness={id === "interface" ? 0.55 : 0.4}
        metalness={0}
        emissive={id === "backend" ? "#ffffff" : "#000000"}
        emissiveMap={id === "backend" ? texture : null}
        emissiveIntensity={id === "backend" ? 0.55 : 0}
        polygonOffset
        polygonOffsetFactor={-1}
      />
    </mesh>
  );
}

function Slab({
  layer,
  index,
  hovered,
  explode,
  reduced,
  onHover,
  onSelect,
}: {
  layer: Layer;
  index: number;
  hovered: LayerId | null;
  explode: RefObject<number>;
  reduced: boolean;
  onHover: StackSceneProps["onHover"];
  onSelect: StackSceneProps["onSelect"];
}) {
  const group = useRef<THREE.Group>(null);
  const isHovered = hovered === layer.id;
  useFrame((_, delta) => {
    const spacing = spacingFor(explode.current);
    const target = (1.5 - index) * spacing + (isHovered ? 0.3 : 0);
    const g = group.current!;
    g.position.y = THREE.MathUtils.damp(g.position.y, target, 7, delta);
    g.position.x = THREE.MathUtils.damp(
      g.position.x,
      isHovered ? -0.18 : 0,
      7,
      delta,
    );
  });
  return (
    <group
      ref={group}
      position-y={(1.5 - index) * 0.44}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        onHover(layer.id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = "";
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta < 6) onSelect(layer.id);
      }}
    >
      {/* The keyframed assembly clip animates this inner group by name. */}
      <group name={`assembly-${layer.id}`}>
        <RoundedBox
          args={[SLAB.w, SLAB.h, SLAB.d]}
          radius={0.06}
          smoothness={4}
        >
          <LayerMaterial id={layer.id} color={layer.color} />
        </RoundedBox>
        <Face id={layer.id} reduced={reduced} />
      </group>
    </group>
  );
}

// One clip assembles the stack: each layer drops in from above, tilted, and
// settles flat, staggered top to bottom with smooth interpolation.
function buildAssemblyClip() {
  const tracks: THREE.KeyframeTrack[] = [];
  const flat = new THREE.Quaternion();
  layers.forEach((layer, i) => {
    const start = 0.12 + i * 0.14;
    const end = start + 0.95;
    const name = `assembly-${layer.id}`;
    const height = 3.2 + i * 0.6;
    const drop = new THREE.VectorKeyframeTrack(
      `${name}.position`,
      [0, start, end],
      [0, height, 0, 0, height, 0, 0, 0, 0],
    );
    drop.setInterpolation(THREE.InterpolateSmooth);
    const tilt = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0.25, -0.5 + i * 0.2, 0.18),
    );
    tracks.push(
      drop,
      new THREE.QuaternionKeyframeTrack(
        `${name}.quaternion`,
        [0, start, end],
        [...tilt.toArray(), ...tilt.toArray(), ...flat.toArray()],
      ),
      new THREE.VectorKeyframeTrack(
        `${name}.scale`,
        [0, start, start + 0.01, end],
        [0, 0, 0, 0, 0, 0, 0.6, 0.6, 0.6, 1, 1, 1],
      ),
    );
  });
  return new THREE.AnimationClip("assemble", -1, tracks);
}

// Requests (kraft) travel down from the interface to the integrations;
// responses (cobalt) come back up beside them.
function Flow({
  explode,
  reduced,
}: {
  explode: RefObject<number>;
  reduced: boolean;
}) {
  const requests = useRef<THREE.InstancedMesh>(null);
  const responses = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: FLOW }, (_, i) => ({
        x: ((i * 0.618) % 1) * 2.4 - 1.2,
        z: ((i * 0.381 + 0.2) % 1) * 1.4 - 0.7,
        phase: i / FLOW,
        spin: (i % 2 ? 1 : -1) * (0.4 + (i % 3) * 0.2),
      })),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((state) => {
    const t = reduced ? 0 : state.clock.elapsedTime;
    const spacing = spacingFor(explode.current);
    const top = 1.5 * spacing + 1.3;
    const bottom = -1.5 * spacing - 0.4;
    const appear = reduced
      ? 1
      : THREE.MathUtils.smoothstep(t, ASSEMBLE_AT, ASSEMBLE_AT + 0.6);
    seeds.forEach((seed, i) => {
      const p = (t * 0.09 + seed.phase) % 1;
      const fade = Math.min(1, p / 0.08, (1 - p) / 0.12) * appear;
      dummy.position.set(seed.x, THREE.MathUtils.lerp(top, bottom, p), seed.z);
      dummy.rotation.set(0.3, t * seed.spin + i, 0.15);
      dummy.scale.setScalar(Math.max(0.001, fade));
      dummy.updateMatrix();
      requests.current!.setMatrixAt(i, dummy.matrix);
      // The response returns half a cycle later, a little to the side.
      const q = (p + 0.5) % 1;
      const fadeUp = Math.min(1, q / 0.12, (1 - q) / 0.08) * appear;
      dummy.position.set(
        seed.x + 0.22,
        THREE.MathUtils.lerp(bottom, top, q),
        seed.z - 0.18,
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(Math.max(0.001, fadeUp));
      dummy.updateMatrix();
      responses.current!.setMatrixAt(i, dummy.matrix);
    });
    requests.current!.instanceMatrix.needsUpdate = true;
    responses.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh
        ref={requests}
        args={[undefined, undefined, FLOW]}
        raycast={() => null}
      >
        <boxGeometry args={[0.18, 0.13, 0.18]} />
        <meshStandardMaterial color={KRAFT} roughness={0.8} />
      </instancedMesh>
      <instancedMesh
        ref={responses}
        args={[undefined, undefined, FLOW]}
        raycast={() => null}
      >
        <sphereGeometry args={[0.075, 20, 14]} />
        <meshStandardMaterial
          color={COBALT}
          emissive={COBALT}
          emissiveIntensity={0.6}
          roughness={0.3}
        />
      </instancedMesh>
    </>
  );
}

function Stack({
  hovered,
  onHover,
  onSelect,
  progress,
  reduced,
}: StackSceneProps) {
  const root = useRef<THREE.Group>(null);
  const explode = useRef(0);
  const mixer = useRef<THREE.AnimationMixer | null>(null);

  useEffect(() => {
    if (reduced) return;
    const target = root.current!;
    const m = new THREE.AnimationMixer(target);
    const action = m.clipAction(buildAssemblyClip());
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    mixer.current = m;
    return () => {
      m.stopAllAction();
      m.uncacheRoot(target);
      mixer.current = null;
    };
  }, [reduced]);

  useFrame((state, delta) => {
    // A long frame simply finishes the one-shot clip sooner.
    mixer.current?.update(delta);
    const t = state.clock.elapsedTime;
    // After assembling, the layers open; scrolling opens them fully.
    const intro = reduced
      ? 1
      : THREE.MathUtils.smoothstep(t, ASSEMBLE_AT - 0.3, ASSEMBLE_AT + 0.9);
    const scroll = reduced ? 0 : (progress.current ?? 0);
    explode.current = THREE.MathUtils.damp(
      explode.current,
      intro * (0.5 + 0.5 * scroll),
      5,
      delta,
    );
    if (!reduced) {
      const g = root.current!;
      g.rotation.y = THREE.MathUtils.damp(
        g.rotation.y,
        Math.sin(t * 0.22) * 0.16 + state.pointer.x * 0.22,
        3,
        delta,
      );
      g.rotation.x = THREE.MathUtils.damp(
        g.rotation.x,
        -state.pointer.y * 0.06,
        3,
        delta,
      );
    }
  });
  return (
    <group ref={root}>
      {layers.map((layer, i) => (
        <Slab
          key={layer.id}
          layer={layer}
          index={i}
          hovered={hovered}
          explode={explode}
          reduced={reduced}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}
      <Flow explode={explode} reduced={reduced} />
    </group>
  );
}

export default function StackScene(props: StackSceneProps) {
  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      frameloop={!props.active ? "never" : props.reduced ? "demand" : "always"}
      camera={{ position: [7.6, 5.4, 8.8], fov: 27 }}
      gl={{ antialias: true, alpha: true }}
      onPointerMissed={() => props.onHover(null)}
      aria-hidden="true"
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 9, 5]} intensity={1.6} />
      <directionalLight
        position={[-6, 2, -3]}
        intensity={0.5}
        color="#C9D0FF"
      />
      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={1.8}
          position={[0, 6, 4]}
          scale={[10, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          position={[-6, 1, 0]}
          rotation-y={Math.PI / 2}
          scale={[6, 2, 1]}
        />
        <Lightformer
          form="ring"
          intensity={0.6}
          color="#C9D0FF"
          position={[5, 3, -4]}
          scale={3}
        />
      </Environment>
      <PresentationControls
        enabled={props.interactive}
        global
        cursor={props.interactive}
        snap
        speed={1.3}
        polar={[-0.12, 0.32]}
        azimuth={[-0.9, 0.9]}
      >
        <group position={[-0.85, 0.15, 0.45]}>
          <Stack {...props} />
        </group>
      </PresentationControls>
      <ContactShadows
        position={[0, -2.55, 0]}
        scale={10}
        blur={2.6}
        far={5}
        opacity={0.28}
        color="#16181D"
        resolution={512}
      />
    </Canvas>
  );
}
