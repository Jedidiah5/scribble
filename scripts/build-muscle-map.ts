/**
 * Build a standing TalktoFit muscle-map GLB for one sex.
 *
 * Usage:
 *   npx tsx scripts/build-muscle-map.ts male
 *   npx tsx scripts/build-muscle-map.ts female
 *
 * Downloads MIT TalktoFit rigs/clips, poses a standing curl, paints Scribble
 * muscle groups from clip faces, writes an uncompressed GLB, then meshopt-
 * compresses it with glTF-Transform (npx, not an app dependency).
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  Asset,
  readClip,
  type ClipHeader,
  type RigHeader,
} from "../src/vendor/talktofit-player/asset";
import { Skin } from "../src/vendor/talktofit-player/skin";

type Sex = "male" | "female";

const DATA =
  "https://cdn.jsdelivr.net/gh/cihataykas/talktofit-3d-exercises@v2.2.4/data";

const MUSCLE_TO_ID: Record<string, number> = {
  Chest: 1,
  Lats: 2,
  "Upper Back": 2,
  "Lower Back": 2,
  Traps: 2,
  "Front Delts": 3,
  "Side Delts": 3,
  "Rear Delts": 3,
  Biceps: 4,
  Triceps: 5,
  Forearms: 6,
  Core: 7,
  Obliques: 7,
  "Hip Flexors": 7,
  Quads: 8,
  Adductors: 8,
  Abductors: 8,
  Tibialis: 8,
  Hamstrings: 9,
  Glutes: 10,
  Calves: 11,
};

const CLIPS = [
  "barbell-curl",
  "barbell-bench-press",
  "lat-pulldown",
  "barbell-overhead-press",
  "dumbbell-lateral-raise",
  "cable-rope-face-pulls",
  "cable-bar-pushdown",
  "front-plank-on-elbows",
  "barbell-squat",
  "lying-leg-curl",
  "barbell-hip-thrust",
  "standing-calf-raise-machine",
  "barbell-deadlift",
  "machine-leg-extension",
  "dumbbell-rear-delt-fly",
  "barbell-romanian-deadlift",
  "push-up",
  "dumbbell-incline-bench-press",
  "pull-ups",
  "kneeling-cable-crunch",
];

async function download(url: string, dest: string): Promise<void> {
  if (existsSync(dest) && readFileSync(dest).byteLength > 32) return;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  writeFileSync(dest, Buffer.from(await response.arrayBuffer()));
}

function pad4(n: number): number {
  return (n + 3) & ~3;
}

function writeGlb(opts: {
  positions: Float32Array;
  normals: Float32Array;
  muscles: Uint8Array;
  indices: Uint32Array;
  translationY: number;
  scale: number;
}): Buffer {
  const { positions, normals, muscles, indices } = opts;
  const vertexCount = muscles.length;
  const posBytes = positions.byteLength;
  const nrmBytes = normals.byteLength;
  const musBytes = pad4(muscles.byteLength);
  const idxBytes = pad4(indices.byteLength);
  const binLength = posBytes + nrmBytes + musBytes + idxBytes;
  const bin = Buffer.alloc(binLength);
  Buffer.from(positions.buffer, positions.byteOffset, posBytes).copy(bin, 0);
  Buffer.from(normals.buffer, normals.byteOffset, nrmBytes).copy(bin, posBytes);
  Buffer.from(muscles.buffer, muscles.byteOffset, muscles.byteLength).copy(
    bin,
    posBytes + nrmBytes,
  );
  Buffer.from(indices.buffer, indices.byteOffset, indices.byteLength).copy(
    bin,
    posBytes + nrmBytes + musBytes,
  );

  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;
  for (let i = 0; i < vertexCount; i++) {
    const x = positions[i * 3]!;
    const y = positions[i * 3 + 1]!;
    const z = positions[i * 3 + 2]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  const json = {
    asset: {
      version: "2.0",
      generator: "Scribble muscle-map builder",
      copyright: "Talk to Fit 3D exercises, MIT, Mustafa Cihat Aykaş",
    },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      {
        name: "body",
        mesh: 0,
        translation: [0, opts.translationY, 0],
        scale: [opts.scale, opts.scale, opts.scale],
      },
    ],
    meshes: [
      {
        name: "body",
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1, _MUSCLE: 2 },
            indices: 3,
            mode: 4,
          },
        ],
      },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: vertexCount,
        type: "VEC3",
        min: [minX, minY, minZ],
        max: [maxX, maxY, maxZ],
      },
      {
        bufferView: 1,
        componentType: 5126,
        count: vertexCount,
        type: "VEC3",
      },
      {
        bufferView: 2,
        componentType: 5121,
        count: vertexCount,
        type: "SCALAR",
      },
      {
        bufferView: 3,
        componentType: 5125,
        count: indices.length,
        type: "SCALAR",
      },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBytes, target: 34962 },
      { buffer: 0, byteOffset: posBytes, byteLength: nrmBytes, target: 34962 },
      {
        buffer: 0,
        byteOffset: posBytes + nrmBytes,
        byteLength: muscles.byteLength,
        target: 34962,
      },
      {
        buffer: 0,
        byteOffset: posBytes + nrmBytes + musBytes,
        byteLength: indices.byteLength,
        target: 34963,
      },
    ],
    buffers: [{ byteLength: binLength }],
  };

  const jsonBuf = Buffer.from(JSON.stringify(json));
  const jsonPad = pad4(jsonBuf.length) - jsonBuf.length;
  const jsonChunk = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  const total = 12 + 8 + jsonChunk.length + 8 + bin.length;
  const out = Buffer.alloc(total);
  out.write("glTF", 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(jsonChunk.length, 12);
  out.writeUInt32LE(0x4e4f534a, 16);
  jsonChunk.copy(out, 20);
  const binHeader = 20 + jsonChunk.length;
  out.writeUInt32LE(bin.length, binHeader);
  out.writeUInt32LE(0x004e4942, binHeader + 4);
  bin.copy(out, binHeader + 8);
  return out;
}

async function main() {
  const sex = (process.argv[2] === "female" ? "female" : "male") as Sex;
  const cache = join(tmpdir(), "scribble-talktofit");
  mkdirSync(join(cache, "rigs"), { recursive: true });
  mkdirSync(join(cache, "clips"), { recursive: true });

  const catalogPath = join(cache, "catalog.json");
  await download(`${DATA}/catalog.json`, catalogPath);
  const catalog = JSON.parse(readFileSync(catalogPath, "utf8")) as {
    id: string;
    muscles: { name: string }[];
  }[];
  const musclesByClip = new Map(
    catalog.map((row) => [row.id, row.muscles.map((m) => m.name)]),
  );

  const standId = "barbell-curl";
  const standClipPath = join(cache, "clips", `${standId}-${sex}.bin`);
  await download(`${DATA}/clips/${standId}-${sex}.bin`, standClipPath);
  const standRaw = readFileSync(standClipPath);
  const standClip = readClip(
    standRaw.buffer.slice(
      standRaw.byteOffset,
      standRaw.byteOffset + standRaw.byteLength,
    ),
  );
  const rigName = standClip.header.rig;
  const rigJsonPath = join(cache, "rigs", `${rigName}.json`);
  const rigBinPath = join(cache, "rigs", `${rigName}.bin`);
  await download(`${DATA}/rigs/${rigName}.json`, rigJsonPath);
  await download(`${DATA}/rigs/${rigName}.bin`, rigBinPath);
  const rigHeader = JSON.parse(readFileSync(rigJsonPath, "utf8")) as RigHeader;
  const rigBytes = readFileSync(rigBinPath);
  const rig = new Asset<RigHeader>(
    rigHeader,
    rigBytes.buffer.slice(
      rigBytes.byteOffset,
      rigBytes.byteOffset + rigBytes.byteLength,
    ),
  );

  const skin = new Skin(standClip, rig);
  skin.pose(0);

  const vertexCount = skin.points.length / 3;
  const votes = Array.from({ length: vertexCount }, () => new Map<number, number>());

  for (const clipId of CLIPS) {
    const names = musclesByClip.get(clipId);
    if (!names) {
      console.warn("skip unknown clip", clipId);
      continue;
    }
    const clipPath = join(cache, "clips", `${clipId}-${sex}.bin`);
    await download(`${DATA}/clips/${clipId}-${sex}.bin`, clipPath);
    const raw = readFileSync(clipPath);
    const clip = readClip(
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    ) as Asset<ClipHeader>;
    const faces = clip.array("faces", Uint16Array);
    const drawnIndices = rig.array("indices", Uint16Array);
    const counts = clip.header.counts;
    // faces lists only muscle triangles, group by group. counts are index
    // counts (3 per triangle); group 0 is the unpainted rest of the body.
    let triCursor = 0;
    for (let group = 1; group < counts.length; group++) {
      const triCount = Math.floor((counts[group] ?? 0) / 3);
      const muscleId = MUSCLE_TO_ID[names[group - 1] ?? ""] ?? 0;
      if (muscleId) {
        for (let t = 0; t < triCount; t++) {
          const face = faces[triCursor + t];
          if (face == null) continue;
          for (let k = 0; k < 3; k++) {
            const drawn = drawnIndices[face * 3 + k];
            if (drawn == null) continue;
            const seamless = skin.weld[drawn];
            if (seamless == null) continue;
            const bucket = votes[seamless]!;
            bucket.set(muscleId, (bucket.get(muscleId) ?? 0) + 1);
          }
        }
      }
      triCursor += triCount;
    }
  }

  const muscles = new Uint8Array(vertexCount);
  const histogram = new Array<number>(12).fill(0);
  for (let i = 0; i < vertexCount; i++) {
    let best = 0;
    let bestCount = 0;
    for (const [id, count] of votes[i]!) {
      if (count > bestCount) {
        best = id;
        bestCount = count;
      }
    }
    muscles[i] = best;
    histogram[best] = (histogram[best] ?? 0) + 1;
  }

  const positions = new Float32Array(skin.points);
  const normals = new Float32Array(skin.normals);
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;
  for (let i = 0; i < vertexCount; i++) {
    const x = positions[i * 3]!;
    const y = positions[i * 3 + 1]!;
    const z = positions[i * 3 + 2]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const half = Math.max(0.001, (maxY - minY) / 2);
  for (let i = 0; i < vertexCount; i++) {
    positions[i * 3] = (positions[i * 3]! - cx) / half;
    positions[i * 3 + 1] = (positions[i * 3 + 1]! - cy) / half;
    positions[i * 3 + 2] = (positions[i * 3 + 2]! - cz) / half;
  }

  const indices = new Uint32Array(skin.triangles.length);
  for (let i = 0; i < skin.triangles.length; i++) {
    indices[i] = skin.triangles[i]!;
  }

  const rawPath = join(cache, `muscle-map-${sex}.raw.glb`);
  const outName =
    sex === "male" ? "muscle-map-male.glb" : "muscle-map.glb";
  const outPath = join(process.cwd(), "public/models", outName);
  writeFileSync(
    rawPath,
    writeGlb({
      positions,
      normals,
      muscles,
      indices,
      translationY: 0.8508543968200684,
      scale: 0.8508543968200684,
    }),
  );

  const quantizedPath = join(cache, `muscle-map-${sex}.q.glb`);
  const quantized = spawnSync(
    "npx",
    ["--yes", "@gltf-transform/cli@4.5.1", "quantize", rawPath, quantizedPath],
    { stdio: "inherit" },
  );
  if (quantized.status !== 0) {
    throw new Error("glTF-Transform quantize failed");
  }
  const compressed = spawnSync(
    "npx",
    [
      "--yes",
      "@gltf-transform/cli@4.5.1",
      "meshopt",
      quantizedPath,
      outPath,
      "--level",
      "medium",
    ],
    { stdio: "inherit" },
  );
  if (compressed.status !== 0) {
    throw new Error("glTF-Transform compress failed");
  }

  console.log("wrote", outPath);
  console.log("vertices", vertexCount, "indices", indices.length);
  console.log("muscle histogram", histogram);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
