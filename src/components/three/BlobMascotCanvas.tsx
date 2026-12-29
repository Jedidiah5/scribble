"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import {
  blinkPhase,
  createBlob,
  updateBlob,
  welcomeGreetAmount,
} from "@/lib/three/blob";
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
import type { MuscleMapGroup } from "@/lib/train/muscle-week";
import { CanvasFallback } from "./CanvasFallback";

export type BlobMascotMode = "today" | "welcome" | "finish";

export function BlobMascotCanvas({
  happiness = 0.35,
  fullness = 0.35,
  celebrate = false,
  morphMuscle = null,
  mode = "today",
}: {
  happiness?: number;
  fullness?: number;
  celebrate?: boolean;
  morphMuscle?: MuscleMapGroup | null;
  mode?: BlobMascotMode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const moodRef = useRef({ happiness, fullness, celebrate, morphMuscle, mode });
  const [webgl] = useState(() => detectWebGL());
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    moodRef.current = { happiness, fullness, celebrate, morphMuscle, mode };
  }, [happiness, fullness, celebrate, morphMuscle, mode]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!webgl || !wrap || !canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0.12, 2.35);
    camera.lookAt(0, 0, 0);
    addStudioLights(scene);

    const blob = createBlob(0.42);
    scene.add(blob.group);

    const sparkles: THREE.Mesh[] = [];
    const sparkleMat = new THREE.MeshBasicMaterial({ color: STUDIO.ink });
    for (let i = 0; i < 12; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 8, 6),
        i % 2 === 0 ? sparkleMat : new THREE.MeshBasicMaterial({ color: STUDIO.silver }),
      );
      spark.visible = false;
      scene.add(spark);
      sparkles.push(spark);
    }

    const reduced = prefersReducedMotion();
    const orbit = createOrbitState(0.18, 0.08);
    let squish = 0;
    let wobble = 0;
    let celebrateAmt = moodRef.current.celebrate ? 1 : 0;
    let morph = 0;
    let morphHold = 0;
    let finishStarted = false;
    let wasCelebrating = moodRef.current.celebrate;

    const unbind = bindOrbitPointer(wrap, orbit, {
      yawOnly: true,
      onTap: () => {
        squish = 1;
        wobble = Math.max(wobble, 0.7);
        celebrateAmt = Math.max(celebrateAmt, 0.35);
      },
    });

    const runtime = startCanvasRuntime({
      canvas,
      container: wrap,
      scene,
      camera,
      onFrame: (dt, elapsed) => {
        const mood = moodRef.current;
        stepOrbit(orbit, dt, reduced, 0);
        blob.group.rotation.y = orbit.yaw;
        if (orbit.dragging) wobble = Math.min(1, wobble + dt * 3.2);

        if (mood.mode === "finish" && mood.morphMuscle) {
          if (!finishStarted) {
            finishStarted = true;
            morphHold = 0;
          }
          if (morph < 1 && morphHold < 1.6) {
            morph = Math.min(1, morph + dt * 0.9);
            if (morph >= 1) morphHold += dt;
          } else {
            morphHold += dt;
            if (morphHold > 1.8) morph = Math.max(0, morph - dt * 0.7);
          }
        } else {
          morph = Math.max(0, morph - dt * 1.2);
        }

        if (mood.celebrate && !wasCelebrating) celebrateAmt = 1;
        wasCelebrating = mood.celebrate;

        squish = Math.max(0, squish - dt * 2.4);
        wobble = Math.max(0, wobble - dt * 1.6);
        celebrateAmt = Math.max(0, celebrateAmt - dt * 0.55);

        const bounce = reduced
          ? 0
          : Math.abs(Math.sin(elapsed * (2.1 + mood.happiness * 3.4))) *
            (0.03 + mood.happiness * 0.08);

        updateBlob(
          blob,
          {
            happiness: mood.mode === "welcome" ? 0.72 : mood.happiness,
            fullness: mood.mode === "today" ? mood.fullness : 0.55,
            squish,
            bounce: bounce + celebrateAmt * 0.1,
            blink: blinkPhase(elapsed),
            morph,
            muscle: mood.morphMuscle,
            celebrate: celebrateAmt,
            wobble,
            greet:
              mood.mode === "welcome"
                ? welcomeGreetAmount(elapsed, reduced)
                : 0,
          },
          elapsed,
          reduced,
        );

        sparkles.forEach((spark, index) => {
          spark.visible = celebrateAmt > 0.05 && !reduced;
          if (!spark.visible) return;
          const angle = (index / sparkles.length) * Math.PI * 2 + elapsed * 2.4;
          const radius = 0.52 + (1 - celebrateAmt) * 0.34;
          spark.position.set(
            Math.cos(angle) * radius,
            0.08 + Math.sin(elapsed * 6 + index) * 0.1,
            Math.sin(angle) * radius,
          );
          spark.scale.setScalar(0.55 + celebrateAmt);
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
    return <CanvasFallback variant="blob" className="h-full w-full" />;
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
        aria-label="Scribble blob. Poke to squish, drag to wobble. Swipe up or down to scroll."
      />
    </div>
  );
}
