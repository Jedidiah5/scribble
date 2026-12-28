"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import {
  addStudioLights,
  bindOrbitPointer,
  createOrbitState,
  detectWebGL,
  prefersReducedMotion,
  startCanvasRuntime,
  STUDIO,
} from "@/lib/three/runtime";
import {
  MUSCLE_MAP_GROUPS,
  type MuscleMapGroup,
  type MuscleWeekSummary,
} from "@/lib/train/muscle-week";
import { CanvasFallback } from "./CanvasFallback";

type MuscleMats = Record<MuscleMapGroup, THREE.MeshStandardMaterial>;

function shadeColor(intensity: number, selected: boolean): number {
  if (selected) return STUDIO.black;
  if (intensity <= 0) return STUDIO.fill;
  const t = Math.min(1, intensity);
  const from = { r: 0xd2, g: 0xd2, b: 0xd7 };
  const to = { r: 0x1d, g: 0x1d, b: 0x1f };
  const r = Math.round(from.r + (to.r - from.r) * t);
  const g = Math.round(from.g + (to.g - from.g) * t);
  const b = Math.round(from.b + (to.b - from.b) * t);
  return (r << 16) | (g << 8) | b;
}

function addMuscle(
  root: THREE.Group,
  group: MuscleMapGroup,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number],
  rotation?: [number, number, number],
  scale?: [number, number, number],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  if (scale) mesh.scale.set(...scale);
  mesh.userData.muscle = group;
  root.add(mesh);
  return mesh;
}

function buildFigure(mats: MuscleMats): THREE.Group {
  const root = new THREE.Group();
  const bone = new THREE.MeshStandardMaterial({
    color: STUDIO.line,
    roughness: 0.72,
    metalness: 0.04,
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 18), bone);
  head.position.set(0, 1.12, 0);
  root.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 12), bone);
  neck.position.set(0, 0.96, 0);
  root.add(neck);

  addMuscle(root, "chest", new THREE.SphereGeometry(0.16, 20, 16), mats.chest, [
    -0.12, 0.72, 0.1,
  ], undefined, [1.15, 0.85, 0.7]);
  addMuscle(root, "chest", new THREE.SphereGeometry(0.16, 20, 16), mats.chest, [
    0.12, 0.72, 0.1,
  ], undefined, [1.15, 0.85, 0.7]);

  addMuscle(
    root,
    "back",
    new THREE.SphereGeometry(0.22, 20, 16),
    mats.back,
    [0, 0.68, -0.1],
    undefined,
    [1.35, 1.15, 0.7],
  );

  addMuscle(root, "shoulders", new THREE.SphereGeometry(0.1, 16, 12), mats.shoulders, [
    -0.34, 0.8, 0,
  ]);
  addMuscle(root, "shoulders", new THREE.SphereGeometry(0.1, 16, 12), mats.shoulders, [
    0.34, 0.8, 0,
  ]);

  addMuscle(
    root,
    "arms",
    new THREE.CapsuleGeometry(0.065, 0.28, 6, 12),
    mats.arms,
    [-0.42, 0.52, 0],
  );
  addMuscle(
    root,
    "arms",
    new THREE.CapsuleGeometry(0.065, 0.28, 6, 12),
    mats.arms,
    [0.42, 0.52, 0],
  );
  addMuscle(
    root,
    "arms",
    new THREE.CapsuleGeometry(0.05, 0.24, 6, 12),
    mats.arms,
    [-0.44, 0.2, 0.02],
  );
  addMuscle(
    root,
    "arms",
    new THREE.CapsuleGeometry(0.05, 0.24, 6, 12),
    mats.arms,
    [0.44, 0.2, 0.02],
  );

  addMuscle(
    root,
    "core",
    new THREE.CapsuleGeometry(0.14, 0.22, 6, 14),
    mats.core,
    [0, 0.4, 0.04],
  );

  addMuscle(root, "glutes", new THREE.SphereGeometry(0.11, 16, 12), mats.glutes, [
    -0.1, 0.16, -0.1,
  ]);
  addMuscle(root, "glutes", new THREE.SphereGeometry(0.11, 16, 12), mats.glutes, [
    0.1, 0.16, -0.1,
  ]);

  addMuscle(
    root,
    "quads",
    new THREE.CapsuleGeometry(0.09, 0.32, 6, 12),
    mats.quads,
    [-0.12, -0.18, 0.04],
  );
  addMuscle(
    root,
    "quads",
    new THREE.CapsuleGeometry(0.09, 0.32, 6, 12),
    mats.quads,
    [0.12, -0.18, 0.04],
  );

  addMuscle(
    root,
    "hamstrings",
    new THREE.CapsuleGeometry(0.08, 0.3, 6, 12),
    mats.hamstrings,
    [-0.12, -0.18, -0.06],
  );
  addMuscle(
    root,
    "hamstrings",
    new THREE.CapsuleGeometry(0.08, 0.3, 6, 12),
    mats.hamstrings,
    [0.12, -0.18, -0.06],
  );

  addMuscle(
    root,
    "calves",
    new THREE.CapsuleGeometry(0.065, 0.26, 6, 12),
    mats.calves,
    [-0.12, -0.62, 0],
  );
  addMuscle(
    root,
    "calves",
    new THREE.CapsuleGeometry(0.065, 0.26, 6, 12),
    mats.calves,
    [0.12, -0.62, 0],
  );

  const footL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), bone);
  footL.position.set(-0.12, -0.86, 0.04);
  footL.scale.set(1, 0.55, 1.4);
  root.add(footL);
  const footR = footL.clone();
  footR.position.x = 0.12;
  root.add(footR);

  return root;
}

export function MuscleMapCanvas({
  summary,
  selected,
  facing,
  onSelect,
}: {
  summary: MuscleWeekSummary;
  selected: MuscleMapGroup | null;
  facing: "front" | "back";
  onSelect: (group: MuscleMapGroup | null) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const summaryRef = useRef(summary);
  const selectedRef = useRef(selected);
  const facingRef = useRef(facing);
  const onSelectRef = useRef(onSelect);
  const [webgl] = useState(() => detectWebGL());
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    summaryRef.current = summary;
    selectedRef.current = selected;
    facingRef.current = facing;
    onSelectRef.current = onSelect;
  }, [summary, selected, facing, onSelect]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!webgl || !wrap || !canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 0.12, 4.35);
    camera.lookAt(0, 0.1, 0);
    addStudioLights(scene);

    const mats = {} as MuscleMats;
    for (const group of MUSCLE_MAP_GROUPS) {
      mats[group] = new THREE.MeshStandardMaterial({
        color: STUDIO.fill,
        roughness: 0.58,
        metalness: 0.08,
      });
    }

    const figure = buildFigure(mats);
    figure.scale.setScalar(0.9);
    scene.add(figure);

    const reduced = prefersReducedMotion();
    const orbit = createOrbitState(0, 0.04);
    let lastFacing = facingRef.current;
    let snapping = false;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const unbind = bindOrbitPointer(wrap, orbit, {
      yawOnly: true,
      onTap: (event) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(figure.children, true);
        const group = hits
          .map((hit) => hit.object.userData.muscle as MuscleMapGroup | undefined)
          .find(Boolean);
        if (!group) {
          onSelectRef.current(null);
          return;
        }
        onSelectRef.current(selectedRef.current === group ? null : group);
      },
    });

    const runtime = startCanvasRuntime({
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
        figure.rotation.y = orbit.yaw;
        figure.rotation.x = 0.04;

        const current = summaryRef.current;
        const active = selectedRef.current;
        for (const group of MUSCLE_MAP_GROUPS) {
          const intensity = current[group]?.intensity ?? 0;
          mats[group].color.setHex(shadeColor(intensity, active === group));
          mats[group].emissive.setHex(active === group ? 0x3a3a3c : 0x000000);
          mats[group].emissiveIntensity = active === group ? 0.28 : 0;
        }
      },
    });

    if (!runtime) {
      unbind();
      setFailed(true);
      return;
    }

    return () => {
      unbind();
      runtime.dispose();
    };
  }, [webgl]);

  if (!webgl || failed) {
    return <CanvasFallback variant="muscle" className="h-full w-full" />;
  }

  return (
    <div
      ref={wrapRef}
      className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      style={{ touchAction: "pan-y" }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="Interactive muscle map. Drag to spin, tap a muscle group to filter exercises."
      />
    </div>
  );
}
