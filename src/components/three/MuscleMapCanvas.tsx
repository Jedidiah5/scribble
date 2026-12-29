"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

import {
  addStudioLights,
  bindOrbitPointer,
  createOrbitState,
  detectWebGL,
  prefersReducedMotion,
  startCanvasRuntime,
} from "@/lib/three/runtime";
import { muscleMapModelUrl, type FigureSex } from "@/lib/train/figure-sex";
import {
  MUSCLE_MAP_ATTRIBUTE,
  type MuscleMapGroup,
  type MuscleWeekSummary,
} from "@/lib/train/muscle-week";
import { tapHaptic } from "@/lib/ui/haptics";

const SKIN = 0xe8e8ed;

function shadeColor(
  intensity: number,
  selected: boolean,
  pulse: number,
): THREE.Color {
  if (selected) {
    const lift = 0.18 * pulse;
    return new THREE.Color(lift, lift, lift);
  }
  if (intensity <= 0) return new THREE.Color(SKIN);
  const t = Math.min(1, intensity);
  const from = { r: 0xd2, g: 0xd2, b: 0xd7 };
  const to = { r: 0x1d, g: 0x1d, b: 0x1f };
  return new THREE.Color(
    (from.r + (to.r - from.r) * t) / 255,
    (from.g + (to.g - from.g) * t) / 255,
    (from.b + (to.b - from.b) * t) / 255,
  );
}

function muscleAttribute(
  geometry: THREE.BufferGeometry,
): THREE.BufferAttribute | THREE.InterleavedBufferAttribute | null {
  const named =
    geometry.getAttribute("_MUSCLE") ?? geometry.getAttribute("_muscle");
  if (
    named instanceof THREE.BufferAttribute ||
    named instanceof THREE.InterleavedBufferAttribute
  ) {
    return named;
  }
  return null;
}

function groupForFace(
  muscle: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  index: THREE.BufferAttribute,
  faceIndex: number,
): MuscleMapGroup | null {
  const votes = new Map<number, number>();
  for (let k = 0; k < 3; k++) {
    const vertex = index.getX(faceIndex * 3 + k);
    const id = Math.round(muscle.getX(vertex));
    votes.set(id, (votes.get(id) ?? 0) + 1);
  }
  let best = 0;
  let bestCount = 0;
  for (const [id, count] of votes) {
    if (count > bestCount) {
      best = id;
      bestCount = count;
    }
  }
  return MUSCLE_MAP_ATTRIBUTE[best] ?? null;
}

function paintBody(
  geometry: THREE.BufferGeometry,
  muscle: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  summary: MuscleWeekSummary,
  selected: MuscleMapGroup | null,
  pulse: number,
) {
  const colors = geometry.getAttribute("color");
  if (!(colors instanceof THREE.BufferAttribute)) return;
  const skin = new THREE.Color(SKIN);
  for (let i = 0; i < muscle.count; i++) {
    const group = MUSCLE_MAP_ATTRIBUTE[Math.round(muscle.getX(i))] ?? null;
    const color = group
      ? shadeColor(summary[group]?.intensity ?? 0, selected === group, pulse)
      : skin;
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  colors.needsUpdate = true;
}

export function MuscleMapCanvas({
  summary,
  selected,
  facing,
  sex,
  onSelect,
  onTapFeedback,
}: {
  summary: MuscleWeekSummary;
  selected: MuscleMapGroup | null;
  facing: "front" | "back";
  sex: FigureSex;
  onSelect: (group: MuscleMapGroup | null) => void;
  onTapFeedback?: (point: { x: number; y: number }) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const summaryRef = useRef(summary);
  const selectedRef = useRef(selected);
  const facingRef = useRef(facing);
  const onSelectRef = useRef(onSelect);
  const onTapRef = useRef(onTapFeedback);
  const [webgl] = useState(() => detectWebGL());
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    summaryRef.current = summary;
    selectedRef.current = selected;
    facingRef.current = facing;
    onSelectRef.current = onSelect;
    onTapRef.current = onTapFeedback;
  }, [summary, selected, facing, onSelect, onTapFeedback]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!webgl || !wrap || !canvas) return;

    const onLost = (event: Event) => {
      event.preventDefault();
      if (retry < 1) {
        setReady(false);
        setRetry((n) => n + 1);
      } else {
        setFailed(true);
      }
    };
    canvas.addEventListener("webglcontextlost", onLost);

    let disposed = false;
    let unbind: (() => void) | null = null;
    let runtime: { dispose: () => void } | null = null;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    camera.position.set(0, 0.9, 3.15);
    camera.lookAt(0, 0.88, 0);
    addStudioLights(scene);

    const figure = new THREE.Group();
    scene.add(figure);

    const reduced = prefersReducedMotion();
    const orbit = createOrbitState(0, 0.02);
    let lastFacing = facingRef.current;
    let snapping = false;
    let bounce = 0;
    let pulse = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    void (async () => {
      try {
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const gltf = await loader.loadAsync(muscleMapModelUrl(sex));
        if (disposed) return;

        let body: THREE.Mesh | null = null;
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) body = obj as THREE.Mesh;
        });
        const mesh = body as THREE.Mesh | null;
        if (!mesh) throw new Error("Muscle map mesh missing");

        const geometry = mesh.geometry;
        const muscle = muscleAttribute(geometry);
        if (!muscle) throw new Error("Muscle map groups missing");
        geometry.setAttribute(
          "color",
          new THREE.BufferAttribute(new Float32Array(muscle.count * 3), 3),
        );
        mesh.material = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.74,
          metalness: 0.02,
        });
        figure.add(mesh);
        paintBody(geometry, muscle, summaryRef.current, selectedRef.current, 0);

        unbind = bindOrbitPointer(wrap, orbit, {
          yawOnly: true,
          onTap: (event) => {
            const rect = canvas.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointer, camera);
            const hits = raycaster.intersectObject(mesh, false);
            const hit = hits[0];
            const index = geometry.getIndex();
            const wrapRect = wrap.getBoundingClientRect();
            onTapRef.current?.({
              x: event.clientX - wrapRect.left,
              y: event.clientY - wrapRect.top,
            });
            if (!hit || hit.faceIndex == null || !index) {
              onSelectRef.current(null);
              return;
            }
            const group = groupForFace(muscle, index, hit.faceIndex);
            if (!group) {
              onSelectRef.current(null);
              return;
            }
            tapHaptic(14);
            bounce = reduced ? 0 : 1;
            pulse = reduced ? 0 : 1;
            onSelectRef.current(selectedRef.current === group ? null : group);
          },
        });

        runtime = startCanvasRuntime({
          canvas,
          container: wrap,
          scene,
          camera,
          onFrame: (dt) => {
            if (facingRef.current !== lastFacing) {
              lastFacing = facingRef.current;
              snapping = true;
              orbit.velYaw = 0;
            }
            if (!orbit.dragging) {
              if (snapping) {
                const targetYaw = lastFacing === "back" ? Math.PI : 0;
                const damp = reduced ? 1 : 1 - Math.pow(0.0004, dt);
                const delta = targetYaw - orbit.yaw;
                const wrapped = Math.atan2(Math.sin(delta), Math.cos(delta));
                orbit.yaw += wrapped * damp;
                if (Math.abs(wrapped) < 0.01) snapping = false;
              } else {
                orbit.yaw += orbit.velYaw;
                orbit.velYaw *= Math.pow(0.08, dt);
              }
            }
            if (bounce > 0) bounce = Math.max(0, bounce - dt * 4.2);
            if (pulse > 0) pulse = Math.max(0, pulse - dt * 3.4);
            const squash = reduced ? 1 : 1 + Math.sin(bounce * Math.PI) * 0.045;
            figure.rotation.y = orbit.yaw;
            figure.rotation.x = 0.02;
            figure.scale.setScalar(squash);
            figure.position.y = reduced ? 0 : bounce * 0.04;
            paintBody(
              geometry,
              muscle,
              summaryRef.current,
              selectedRef.current,
              pulse,
            );
          },
        });

        if (!runtime) {
          unbind?.();
          setFailed(true);
          return;
        }
        setReady(true);
      } catch {
        if (!disposed) setFailed(true);
      }
    })();

    return () => {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      unbind?.();
      runtime?.dispose();
    };
  }, [webgl, sex, retry]);

  if (!webgl || failed) {
    return (
      <div className="flex h-full min-h-[28rem] w-full items-center justify-center">
        <p className="px-4 text-center font-sans text-sm text-muted">
          Muscle map unavailable right now.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className="relative h-full min-h-[28rem] w-full cursor-grab touch-pan-y active:cursor-grabbing"
      style={{ touchAction: "pan-y" }}
    >
      {!ready ? (
        <p className="absolute inset-0 flex items-center justify-center font-sans text-sm text-muted">
          Loading the muscle map…
        </p>
      ) : null}
      <canvas
        key={retry}
        ref={canvasRef}
        className="block h-full w-full touch-pan-y"
        style={{ touchAction: "pan-y" }}
        aria-label="Interactive muscle map. Drag sideways to spin, tap a muscle group to filter exercises."
      />
    </div>
  );
}
