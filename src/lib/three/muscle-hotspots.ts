import * as THREE from "three";

import { MUSCLE_MAP_ATTRIBUTE, type MuscleMapGroup } from "@/lib/train/muscle-week";

/** Which way each group's dot faces, and which side of the body it sits on. */
const PLACEMENT: Record<MuscleMapGroup, { z: 1 | -1; x: 1 | -1 }> = {
  chest: { z: 1, x: -1 },
  shoulders: { z: 1, x: 1 },
  biceps: { z: 1, x: -1 },
  forearms: { z: 1, x: 1 },
  core: { z: 1, x: 1 },
  quads: { z: 1, x: -1 },
  back: { z: -1, x: 1 },
  triceps: { z: -1, x: -1 },
  glutes: { z: -1, x: 1 },
  hamstrings: { z: -1, x: -1 },
  calves: { z: -1, x: 1 },
};

export type MuscleHotspot = {
  group: MuscleMapGroup;
  position: THREE.Vector3;
  normal: THREE.Vector3;
};

type Attribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

/** One point on the skin per muscle group, in the space of the mesh's parent. */
export function findMuscleHotspots(
  mesh: THREE.Mesh,
  muscle: Attribute,
): MuscleHotspot[] {
  mesh.updateMatrix();
  const positions = mesh.geometry.getAttribute("position");
  const normals = mesh.geometry.getAttribute("normal");
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrix);
  const found = new Map<MuscleMapGroup, MuscleHotspot[]>();

  for (let i = 0; i < muscle.count; i++) {
    const group = MUSCLE_MAP_ATTRIBUTE[Math.round(muscle.getX(i))];
    if (!group) continue;
    const place = PLACEMENT[group];
    const position = new THREE.Vector3()
      .fromBufferAttribute(positions, i)
      .applyMatrix4(mesh.matrix);
    if (position.x * place.x < 0) continue;
    const normal = new THREE.Vector3()
      .fromBufferAttribute(normals, i)
      .applyMatrix3(normalMatrix)
      .normalize();
    if (normal.z * place.z < 0.6) continue;
    const list = found.get(group) ?? [];
    list.push({ group, position, normal });
    found.set(group, list);
  }

  return [...found.values()].map((points) => {
    const middle = points
      .reduce((sum, point) => sum.add(point.position), new THREE.Vector3())
      .divideScalar(points.length);
    return points.reduce((best, point) =>
      point.position.distanceToSquared(middle) <
      best.position.distanceToSquared(middle)
        ? point
        : best,
    );
  });
}
