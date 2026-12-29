import * as THREE from "three";

import type { MuscleMapGroup } from "@/lib/train/muscle-week";
import { STUDIO } from "./runtime";

export type BlobMood = {
  happiness: number;
  fullness: number;
  squish: number;
  bounce: number;
  blink: number;
  morph: number;
  muscle: MuscleMapGroup | null;
  celebrate: number;
  wobble: number;
  greet: number;
};

/** Welcome screens play a short bounce-and-wave, then settle. */
export function welcomeGreetAmount(elapsed: number, reduced: boolean): number {
  if (reduced || elapsed < 0) return 0;
  if (elapsed >= 1.8) return 0;
  return 1 - elapsed / 1.8;
}

export type BlobRig = {
  group: THREE.Group;
  body: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
  bumps: THREE.Mesh[];
};

const MUSCLE_SCALE: Record<MuscleMapGroup, [number, number, number]> = {
  chest: [1.28, 0.82, 0.92],
  back: [1.22, 0.9, 0.78],
  shoulders: [1.34, 0.78, 0.88],
  biceps: [1.18, 0.86, 0.9],
  triceps: [1.16, 0.88, 0.9],
  forearms: [1.1, 0.92, 0.88],
  core: [0.82, 1.18, 0.82],
  quads: [0.9, 1.22, 0.86],
  hamstrings: [0.92, 1.16, 0.8],
  glutes: [1.16, 0.86, 1.05],
  calves: [0.78, 1.28, 0.78],
};

export function createBlob(radius = 0.28): BlobRig {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 36, 28),
    new THREE.MeshPhysicalMaterial({
      color: STUDIO.ink,
      metalness: 0.18,
      roughness: 0.22,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
    }),
  );
  group.add(body);

  const eyeMat = new THREE.MeshStandardMaterial({
    color: STUDIO.white,
    roughness: 0.35,
    metalness: 0.04,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: STUDIO.black,
    roughness: 0.4,
  });

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.22, 16, 12), eyeMat);
  const rightEye = leftEye.clone();
  leftEye.position.set(-radius * 0.32, radius * 0.16, radius * 0.78);
  rightEye.position.set(radius * 0.32, radius * 0.16, radius * 0.78);
  leftEye.userData.baseY = leftEye.position.y;
  rightEye.userData.baseY = rightEye.position.y;
  group.add(leftEye, rightEye);

  const leftPupil = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.1, 12, 10),
    pupilMat,
  );
  const rightPupil = leftPupil.clone();
  leftPupil.position.set(-radius * 0.32, radius * 0.16, radius * 0.96);
  rightPupil.position.set(radius * 0.32, radius * 0.16, radius * 0.96);
  group.add(leftPupil, rightPupil);

  const bumpMat = new THREE.MeshPhysicalMaterial({
    color: STUDIO.ink,
    metalness: 0.16,
    roughness: 0.24,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });
  const bumps: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const bump = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.42, 16, 12),
      bumpMat,
    );
    bump.visible = false;
    group.add(bump);
    bumps.push(bump);
  }

  return { group, body, leftEye, rightEye, leftPupil, rightPupil, bumps };
}

function placeBumps(rig: BlobRig, muscle: MuscleMapGroup | null, amount: number) {
  const radius = 0.28;
  const show = amount > 0.08 && muscle != null;
  for (const bump of rig.bumps) bump.visible = false;
  if (!show || !muscle) return;

  const spots: [number, number, number][] =
    muscle === "chest" || muscle === "shoulders"
      ? [
          [-0.16, 0.06, 0.16],
          [0.16, 0.06, 0.16],
        ]
      : muscle === "biceps" || muscle === "triceps" || muscle === "forearms"
        ? [
            [-0.28, 0.02, 0],
            [0.28, 0.02, 0],
          ]
        : muscle === "quads" || muscle === "hamstrings" || muscle === "calves"
          ? [
              [-0.1, -0.22, 0.04],
              [0.1, -0.22, 0.04],
            ]
          : muscle === "glutes" || muscle === "back"
            ? [
                [-0.12, -0.04, -0.16],
                [0.12, -0.04, -0.16],
              ]
            : [[0, 0.02, 0.02]];

  spots.forEach((spot, index) => {
    const bump = rig.bumps[index];
    if (!bump) return;
    bump.visible = true;
    bump.position.set(spot[0], spot[1], spot[2]);
    bump.scale.setScalar(0.35 + amount * 0.85);
  });
  void radius;
}

export function updateBlob(
  rig: BlobRig,
  mood: BlobMood,
  elapsed: number,
  reduced: boolean,
): void {
  const happy = Math.min(1, Math.max(0, mood.happiness));
  const full = Math.min(1, Math.max(0, mood.fullness));
  const breath = reduced ? 0 : Math.sin(elapsed * (1.4 + happy * 1.6)) * (0.03 + happy * 0.04);
  const bounce = reduced ? 0 : mood.bounce + mood.celebrate * 0.12;
  const squash = 1 - mood.squish * 0.28 + breath;
  const stretch = 1 / Math.sqrt(Math.max(0.55, squash));
  const morph = Math.min(1, Math.max(0, mood.morph));
  const target = mood.muscle ? MUSCLE_SCALE[mood.muscle] : ([1, 1, 1] as [number, number, number]);
  const plump = 0.9 + full * 0.18;
  const sx = (1 + (target[0] - 1) * morph) * plump;
  const sy = (1 + (target[1] - 1) * morph) * plump;
  const sz = (1 + (target[2] - 1) * morph) * plump;
  const wobble = reduced ? 0 : mood.wobble;
  const greet = reduced ? 0 : Math.min(1, Math.max(0, mood.greet));
  const greetHop = greet * (0.03 + Math.abs(Math.sin(elapsed * 7.2)) * 0.06);

  rig.body.scale.set(stretch * sx, squash * sy, stretch * sz);
  rig.group.position.y = bounce + greetHop;
  rig.group.rotation.z =
    Math.sin(elapsed * 14) * wobble * 0.18 + Math.sin(elapsed * 8.4) * greet * 0.26;
  rig.group.rotation.x = Math.cos(elapsed * 11) * wobble * 0.1;

  const blink = mood.blink > 0.55 && mood.blink < 0.72 ? 0.12 : 1;
  const eyeOpen = blink * (0.92 + happy * 0.12);
  rig.leftEye.scale.set(1, eyeOpen, 1);
  rig.rightEye.scale.set(1, eyeOpen, 1);
  rig.leftPupil.scale.set(1, eyeOpen, 1);
  rig.rightPupil.scale.set(1, eyeOpen, 1);
  const smileLift = happy * 0.03 + mood.celebrate * 0.02;
  rig.leftEye.position.y = (rig.leftEye.userData.baseY as number) + smileLift;
  rig.rightEye.position.y = (rig.rightEye.userData.baseY as number) + smileLift;
  rig.leftPupil.position.y = rig.leftEye.position.y;
  rig.rightPupil.position.y = rig.rightEye.position.y;

  placeBumps(rig, mood.muscle, morph);
}

export function blinkPhase(elapsed: number): number {
  const cycle = elapsed % 3.6;
  return cycle;
}
