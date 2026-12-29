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
import { CanvasFallback } from "./CanvasFallback";

export function SculpturalHeroCanvas() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webgl] = useState(() => detectWebGL());
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!webgl || !wrap || !canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0.08, 3.95);

    addStudioLights(scene);

    const root = new THREE.Group();
    scene.add(root);

    const satin = new THREE.MeshPhysicalMaterial({
      color: STUDIO.ink,
      metalness: 0.42,
      roughness: 0.28,
      clearcoat: 0.55,
      clearcoatRoughness: 0.32,
    });
    const deep = new THREE.MeshPhysicalMaterial({
      color: STUDIO.black,
      metalness: 0.5,
      roughness: 0.22,
      clearcoat: 0.4,
      clearcoatRoughness: 0.28,
    });
    const silver = new THREE.MeshStandardMaterial({
      color: STUDIO.silver,
      metalness: 0.62,
      roughness: 0.3,
    });
    const mist = new THREE.MeshStandardMaterial({
      color: STUDIO.muted,
      metalness: 0.45,
      roughness: 0.38,
    });

    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.2, 40, 96),
      satin,
    );
    torus.rotation.x = Math.PI / 2.35;
    root.add(torus);

    const ribbon = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.065, 24, 80),
      deep,
    );
    ribbon.rotation.x = Math.PI / 1.72;
    ribbon.rotation.y = 0.45;
    root.add(ribbon);

    const orbitA = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.012, 10, 96),
      silver,
    );
    orbitA.rotation.x = 1.12;
    orbitA.rotation.z = 0.28;
    root.add(orbitA);

    const orbitB = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.008, 10, 96),
      mist,
    );
    orbitB.rotation.x = 0.72;
    orbitB.rotation.y = 0.9;
    root.add(orbitB);

    const reduced = prefersReducedMotion();
    const orbit = createOrbitState(0.42, 0.16);
    let tapPulse = 0;
    const unbind = bindOrbitPointer(wrap, orbit, {
      onTap: () => {
        tapPulse = 1;
        orbit.velYaw += 0.18;
      },
    });

    const runtime = startCanvasRuntime({
      canvas,
      container: wrap,
      scene,
      camera,
      onFrame: (dt, elapsed) => {
        stepOrbit(orbit, dt, reduced, 0.62);
        tapPulse = Math.max(0, tapPulse - dt * 1.6);
        const breathe = reduced ? 0 : Math.sin(elapsed * 1.8) * 0.05;
        const bob = reduced ? 0 : Math.sin(elapsed * 2.4) * 0.03;
        root.rotation.y = orbit.yaw;
        root.rotation.x = orbit.pitch + (reduced ? 0 : Math.sin(elapsed * 0.9) * 0.05);
        root.position.y = breathe + bob;
        const squash = 1 + (reduced ? 0 : Math.sin(elapsed * 1.8) * 0.02) - tapPulse * 0.08;
        root.scale.set(squash, 1 / Math.sqrt(squash), squash);
        orbitA.rotation.z += reduced ? 0 : dt * 0.28;
        orbitB.rotation.y -= reduced ? 0 : dt * 0.2;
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
    return <CanvasFallback variant="hero" className="h-full w-full" />;
  }

  return (
    <div
      ref={wrapRef}
      className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      style={{ touchAction: "pan-y" }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-pan-y"
        style={{ touchAction: "pan-y" }}
        aria-label="Interactive satin-black sculpture. Drag sideways to rotate, tap for a bounce."
      />
    </div>
  );
}
