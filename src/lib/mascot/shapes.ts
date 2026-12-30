/**
 * Scribble is one long line of POINTS points. Every shape has the same number
 * of points, so the line can slide from any shape to any other.
 * Units: the ball has a radius of about 1.
 */
export const POINTS = 300;

export type Point = { x: number; y: number; z: number };
export type ShapeName = "ball" | "star" | "heart" | "dumbbell" | "flame";
type Corner = readonly [number, number];

/** The order it goes through when tapped. */
export const TAP_SHAPES = ["star", "heart", "dumbbell", "flame"] as const;

/** Repeatable noise between -1 and 1, so the wobble is hand-drawn but testable. */
export function noise(i: number, k: number): number {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
}

const around = (count: number, at: (angle: number, i: number) => Corner) =>
  Array.from({ length: count }, (_, i) => at((i / count) * Math.PI * 2, i));

/** A smooth closed curve through a few points. */
function smooth(corners: Corner[], steps: number): Corner[] {
  const n = corners.length;
  const pick = (i: number) => corners[(i + n) % n] as Corner;
  return corners.flatMap((_, i) => {
    const [a, b, c, d] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2)];
    return Array.from({ length: steps }, (_, s): Corner => {
      const t = s / steps;
      const at = (k: 0 | 1) => {
        const m1 = (c[k] - a[k]) * 0.45;
        const m2 = (d[k] - b[k]) * 0.45;
        return (
          (2 * t ** 3 - 3 * t ** 2 + 1) * b[k] +
          (t ** 3 - 2 * t ** 2 + t) * m1 +
          (3 * t ** 2 - 2 * t ** 3) * c[k] +
          (t ** 3 - t ** 2) * m2
        );
      };
      return [at(0), at(1)];
    });
  });
}

export const OUTLINES: Record<Exclude<ShapeName, "ball">, Corner[]> = {
  star: around(10, (a, i) => {
    const r = i % 2 ? 0.62 : 1.32;
    return [Math.sin(a) * r, Math.cos(a) * r - 0.05];
  }),
  heart: around(40, (a) => [
    Math.sin(a) ** 3 * 1.22,
    ((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16) *
      1.15 +
      0.12,
  ]),
  dumbbell: ([
    [-1.36, 0.3], [-1.2, 0.3], [-1.2, 0.56], [-1.02, 0.56], [-1.02, 0.9], [-0.62, 0.9],
    [-0.62, 0.27], [0.62, 0.27], [0.62, 0.9], [1.02, 0.9], [1.02, 0.56], [1.2, 0.56],
    [1.2, 0.3], [1.36, 0.3], [1.36, -0.3], [1.2, -0.3], [1.2, -0.56], [1.02, -0.56],
    [1.02, -0.9], [0.62, -0.9], [0.62, -0.27], [-0.62, -0.27], [-0.62, -0.9], [-1.02, -0.9],
    [-1.02, -0.56], [-1.2, -0.56], [-1.2, -0.3], [-1.36, -0.3],
  ] as Corner[]),
  flame: smooth(
    [
      [0.12, 1.4], [0.42, 0.78], [0.72, 0.98], [1, 0.2], [0.86, -0.62], [0.38, -1.02],
      [-0.3, -1.04], [-0.84, -0.66], [-1.02, -0.02], [-0.8, 0.5], [-0.56, 0.3], [-0.36, 0.86],
    ],
    5,
  ),
};

/** Goes round an outline several times, a little off each time, like a pen. */
function trace(corners: Corner[], laps: number, wobble: number): Point[] {
  const next = (i: number) => corners[(i + 1) % corners.length] as Corner;
  const lengths = [0];
  corners.forEach((a, i) => {
    const b = next(i);
    lengths.push((lengths[i] as number) + Math.hypot(a[0] - b[0], a[1] - b[1]));
  });
  const total = lengths[corners.length] as number;
  return Array.from({ length: POINTS }, (_, n) => {
    const u = (n / POINTS) * laps;
    const lap = Math.floor(u);
    const along = (u - lap) * total;
    let i = 0;
    while (i < corners.length - 1 && (lengths[i + 1] as number) < along) i++;
    const a = corners[i] as Corner;
    const b = next(i);
    const from = lengths[i] as number;
    const q = (along - from) / ((lengths[i + 1] as number) - from);
    const shrink = 1 - lap * 0.035;
    return {
      x: (a[0] + (b[0] - a[0]) * q) * shrink + noise(n >> 2, 1) * wobble,
      y: (a[1] + (b[1] - a[1]) * q) * shrink + noise(n >> 2, 2) * wobble,
      z: 0,
    };
  });
}

function ball(): Point[] {
  return Array.from({ length: POINTS }, (_, i) => {
    const u = (i / POINTS) * Math.PI * 2;
    const r = 1 + noise(i, 3) * 0.05;
    const up = Math.sin(u * 3) * 0.97;
    const ring = Math.sqrt(1 - up * up);
    return {
      x: ring * Math.cos(u * 17) * r * 1.05,
      y: (up * 0.95 + Math.sin(u * 17) * 0.12) * r,
      z: ring * Math.sin(u * 17) * r * 0.75,
    };
  });
}

export function buildShapes(): Record<ShapeName, Point[]> {
  return {
    ball: ball(),
    star: trace(OUTLINES.star, 7, 0.045),
    heart: trace(OUTLINES.heart, 7, 0.045),
    dumbbell: trace(OUTLINES.dumbbell, 6, 0.035),
    flame: trace(OUTLINES.flame, 7, 0.045),
  };
}
