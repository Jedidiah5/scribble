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
  stepOrbit,
  STUDIO,
} from "@/lib/three/runtime";
import {
  ringArcRadians,
  type DailyRingRatios,
} from "@/lib/today/progress-rings";
import { CanvasFallback } from "./CanvasFallback";

type RingSpec = {
  key: keyof DailyRingRatios;
  radius: number;
  tube: number;
  color: number;
};

const RINGS: RingSpec[] = [
  { key: "calories", radius: 1.08, tube: 0.07, color: STUDIO.ink },
  { key: "protein", radius: 0.84, tube: 0.065, color: STUDIO.black },
  { key: "steps", radius: 0.61, tube: 0.058, color: STUDIO.muted },
];

function makeFill(
  spec: RingSpec,
  ratio: number,
  material: THREE.Material,
): THREE.Mesh {
  const arc = Math.max(0.001, ringArcRadians(ratio));
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(spec.radius, spec.tube, 18, 80, arc),
    material,
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.rotation.z = Math.PI / 2;
  mesh.userData.ring = spec.key;
  return mesh;
}

export function ProgressRingsCanvas({ ratios }: { ratios: DailyRingRatios }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ratiosRef = useRef(ratios);
  const highlightRef = useRef<keyof DailyRingRatios | null>(null);
  const [webgl] = useState(() => detectWebGL());
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    ratiosRef.current = ratios;
  }, [ratios]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!webgl || !wrap || !canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    camera.position.set(0, 0.55, 3.15);
    camera.lookAt(0, 0, 0);
    addStudioLights(scene);

    const root = new THREE.Group();
    scene.add(root);

    const trackMat = new THREE.MeshStandardMaterial({
      color: STUDIO.line,
      roughness: 0.62,
      metalness: 0.08,
    });
    const fillMats: Record<keyof DailyRingRatios, THREE.MeshStandardMaterial> = {
      calories: new THREE.MeshStandardMaterial({
        color: STUDIO.ink,
        roughness: 0.34,
        metalness: 0.28,
      }),
      protein: new THREE.MeshStandardMaterial({
        color: STUDIO.black,
        roughness: 0.32,
        metalness: 0.3,
      }),
      steps: new THREE.MeshStandardMaterial({
        color: STUDIO.muted,
        roughness: 0.4,
        metalness: 0.22,
      }),
    };

    const fills: Partial<Record<keyof DailyRingRatios, THREE.Mesh>> = {};
    const shown: DailyRingRatios = { calories: 0, protein: 0, steps: 0 };

    for (const spec of RINGS) {
      const track = new THREE.Mesh(
        new THREE.TorusGeometry(spec.radius, spec.tube * 0.72, 14, 80),
        trackMat,
      );
      track.rotation.x = Math.PI / 2;
      root.add(track);
      const fill = makeFill(spec, 0, fillMats[spec.key]);
      fills[spec.key] = fill;
      root.add(fill);
    }

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 32, 24),
      new THREE.MeshStandardMaterial({
        color: STUDIO.fill,
        roughness: 0.7,
        metalness: 0.04,
      }),
    );
    root.add(core);
    const coreInner = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 24, 18),
      new THREE.MeshStandardMaterial({
        color: STUDIO.ink,
        roughness: 0.55,
        metalness: 0.12,
      }),
    );
    root.add(coreInner);

    const reduced = prefersReducedMotion();
    const orbit = createOrbitState(0.28, 0.42);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const unbind = bindOrbitPointer(wrap, orbit, {
      onTap: (event) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(root.children, true);
        const ring = hits
          .map((hit) => hit.object.userData.ring as keyof DailyRingRatios | undefined)
          .find(Boolean);
        if (ring) {
          highlightRef.current =
            highlightRef.current === ring ? null : ring;
        } else {
          highlightRef.current = null;
          orbit.yaw = 0.28;
          orbit.pitch = 0.42;
          orbit.velYaw = 0;
          orbit.velPitch = 0;
        }
      },
    });

    const runtime = startCanvasRuntime({
      canvas,
      container: wrap,
      scene,
      camera,
      onFrame: (dt) => {
        stepOrbit(orbit, dt, reduced, 0.12);
        root.rotation.y = orbit.yaw;
        root.rotation.x = orbit.pitch * 0.55;

        const target = ratiosRef.current;
        const lerp = reduced ? 1 : 1 - Math.pow(0.0008, dt);
        (Object.keys(shown) as (keyof DailyRingRatios)[]).forEach((key) => {
          shown[key] += (target[key] - shown[key]) * lerp;
          const spec = RINGS.find((item) => item.key === key);
          const current = fills[key];
          if (!spec || !current) return;
          if (Math.abs(shown[key] - (current.userData.ratio ?? 0)) > 0.008) {
            root.remove(current);
            current.geometry.dispose();
            const next = makeFill(spec, shown[key], fillMats[key]);
            next.userData.ratio = shown[key];
            fills[key] = next;
            root.add(next);
          }
          const active = highlightRef.current;
          fillMats[key].emissive.setHex(
            active === key ? 0x2c2c2e : 0x000000,
          );
          fillMats[key].emissiveIntensity = active === key ? 0.35 : 0;
        });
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
    return <CanvasFallback variant="rings" className="h-full w-full" />;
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
        aria-label="Interactive daily progress rings. Drag to tilt, tap a ring to highlight."
      />
    </div>
  );
}
