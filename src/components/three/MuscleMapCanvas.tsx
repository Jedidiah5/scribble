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
import { findMuscleHotspots } from "@/lib/three/muscle-hotspots";
import { MUSCLE_COLOR } from "@/lib/train/muscle-color";
import { muscleMapModelUrl, type FigureSex } from "@/lib/train/figure-sex";
import {
  MUSCLE_MAP_ATTRIBUTE,
  MUSCLE_MAP_GROUPS,
  type MuscleMapGroup,
  type MuscleWeekSummary,
} from "@/lib/train/muscle-week";
import { tapHaptic } from "@/lib/ui/haptics";

const SKIN = 0xe8e8ed;
/** A tap this close to a dot counts as a tap on its muscle. */
const DOT_REACH = 22;

/** Where the camera rests, and how it leans in on a tapped muscle. */
const HOME = { y: 0.9, lookY: 0.88, distance: 3.15 };
const ZOOM_DISTANCE = 2.3;
const HOVER = { x: 0.72, y: 0.26, secondsPerTurn: 8 };

function shadeColor(
  intensity: number,
  selected: boolean,
  pulse: number,
): THREE.Color {
  if (selected) {
    return new THREE.Color(MUSCLE_COLOR).lerp(new THREE.Color(0xffffff), 0.35 * pulse);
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
}: {
  summary: MuscleWeekSummary;
  selected: MuscleMapGroup | null;
  facing: "front" | "back";
  sex: FigureSex;
  onSelect: (group: MuscleMapGroup | null) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const summaryRef = useRef(summary);
  const selectedRef = useRef(selected);
  const facingRef = useRef(facing);
  const onSelectRef = useRef(onSelect);
  const dotRefs = useRef(new Map<MuscleMapGroup, HTMLSpanElement>());
  const [webgl] = useState(() => detectWebGL());
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [touched, setTouched] = useState(false);
  const [retry, setRetry] = useState(0);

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
    camera.position.set(0, HOME.y, HOME.distance);
    camera.lookAt(0, HOME.lookY, 0);
    addStudioLights(scene);

    const figure = new THREE.Group();
    scene.add(figure);

    const reduced = prefersReducedMotion();
    const orbit = createOrbitState(0, 0.02);
    let lastFacing = facingRef.current;
    let snapping = false;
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

        const hotspots = findMuscleHotspots(mesh, muscle).map((spot) => ({
          ...spot,
          x: 0,
          y: 0,
          visible: false,
        }));
        const at = new THREE.Vector3();
        const facingOut = new THREE.Vector3();
        const toCamera = new THREE.Vector3();
        // The spot the camera leans in on. A tap on the body sets the exact place.
        let focus: { group: MuscleMapGroup; position: THREE.Vector3; normal: THREE.Vector3 } | null = null;
        const aim = new THREE.Vector3(0, HOME.lookY, 0);
        const aimGoal = new THREE.Vector3();
        let zoom = 0;
        let hoverTime = 0;
        const moveCamera = (dt: number) => {
          const selectedGroup = selectedRef.current;
          if (selectedGroup && focus?.group !== selectedGroup) {
            focus = hotspots.find((spot) => spot.group === selectedGroup) ?? null;
          }
          aimGoal.set(0, HOME.lookY, 0);
          let goal = 0;
          if (selectedGroup && focus) {
            facingOut.copy(focus.normal).transformDirection(figure.matrixWorld);
            // Back out again when the muscle is spun round to the far side.
            if (facingOut.z > 0) {
              goal = 1;
              at.copy(focus.position).applyMatrix4(figure.matrixWorld);
              // Stay off the very top and bottom, so the frame is not half empty.
              aimGoal.set(at.x * 0.7, THREE.MathUtils.clamp(at.y, 0.52, 1.26), 0);
            }
          }
          const ease = reduced ? 1 : 1 - Math.exp(-4.2 * dt);
          zoom += (goal - zoom) * ease;
          aim.lerp(aimGoal, ease);
          // Start each hover from the same point, so it eases in with the zoom.
          hoverTime = zoom < 0.01 ? 0 : hoverTime + dt;
          const angle = (hoverTime / HOVER.secondsPerTurn) * Math.PI * 2;
          const sway = reduced ? 0 : zoom;
          camera.position.set(
            aim.x + Math.sin(angle) * HOVER.x * sway,
            aim.y + (HOME.y - HOME.lookY) + Math.cos(angle) * HOVER.y * sway,
            HOME.distance + (ZOOM_DISTANCE - HOME.distance) * zoom,
          );
          camera.lookAt(aim);
          camera.updateMatrixWorld();
        };
        const placeDots = () => {
          for (const spot of hotspots) {
            const dot = dotRefs.current.get(spot.group);
            if (!dot) continue;
            at.copy(spot.position).applyMatrix4(figure.matrixWorld);
            facingOut.copy(spot.normal).transformDirection(figure.matrixWorld);
            toCamera.copy(camera.position).sub(at).normalize();
            const turned = facingOut.dot(toCamera);
            at.project(camera);
            spot.x = ((at.x + 1) / 2) * canvas.clientWidth;
            spot.y = ((1 - at.y) / 2) * canvas.clientHeight;
            spot.visible = turned > 0.45;
            // Fade as the muscle turns away, so dots never float over the wrong side.
            dot.style.opacity = String(
              Math.min(1, Math.max(0, (turned - 0.35) / 0.25)),
            );
            dot.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
          }
        };
        let paintedSummary: MuscleWeekSummary | null = null;
        let paintedSelected: MuscleMapGroup | null = null;
        let paintedPulse = -1;

        unbind = bindOrbitPointer(wrap, orbit, {
          yawOnly: true,
          onTap: (event) => {
            const rect = canvas.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            const nearest = hotspots
              .filter((spot) => spot.visible)
              .map((spot) => ({
                group: spot.group,
                gap: Math.hypot(spot.x - x, spot.y - y),
              }))
              .sort((a, b) => a.gap - b.gap)[0];
            let group: MuscleMapGroup | null = null;
            let tapped: typeof focus = null;
            if (nearest && nearest.gap <= DOT_REACH) {
              group = nearest.group;
            } else {
              pointer.x = (x / rect.width) * 2 - 1;
              pointer.y = -(y / rect.height) * 2 + 1;
              raycaster.setFromCamera(pointer, camera);
              const hit = raycaster.intersectObject(mesh, false)[0];
              const index = geometry.getIndex();
              if (hit?.faceIndex != null && index) {
                group = groupForFace(muscle, index, hit.faceIndex);
                if (group && hit.face) {
                  tapped = {
                    group,
                    position: figure.worldToLocal(hit.point.clone()),
                    normal: hit.face.normal.clone().transformDirection(mesh.matrix),
                  };
                }
              }
            }
            if (!group) {
              onSelectRef.current(null);
              return;
            }
            setTouched(true);
            focus = tapped;
            tapHaptic(14);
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
            if (pulse > 0) pulse = Math.max(0, pulse - dt * 3.4);
            figure.rotation.y = orbit.yaw;
            figure.rotation.x = 0.02;
            figure.updateMatrixWorld();
            moveCamera(dt);
            placeDots();
            if (
              paintedSummary !== summaryRef.current ||
              paintedSelected !== selectedRef.current ||
              paintedPulse !== pulse
            ) {
              paintedSummary = summaryRef.current;
              paintedSelected = selectedRef.current;
              paintedPulse = pulse;
              paintBody(geometry, muscle, paintedSummary, paintedSelected, pulse);
            }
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
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          selected ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-card to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-card to-transparent" />
      </div>
      <div
        aria-hidden="true"
        className={`muscle-dots ${ready ? "opacity-100" : "opacity-0"}`}
        data-idle={touched || selected ? undefined : ""}
      >
        {MUSCLE_MAP_GROUPS.map((group) => (
          <span
            key={group}
            ref={(node) => {
              if (node) dotRefs.current.set(group, node);
              else dotRefs.current.delete(group);
            }}
            className="muscle-dot"
            data-on={selected === group ? "" : undefined}
          />
        ))}
      </div>
    </div>
  );
}
