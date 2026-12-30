/**
 * Draws the app icon from the mascot's own ball shape and writes every size.
 *
 *   npx tsx scripts/build-icons.ts
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";

import { buildShapes, noise, POINTS } from "../src/lib/mascot/shapes";

/** Which drawing of the wobbling ball to freeze. Picked by eye. */
const DRAWING = Number(process.argv[2] ?? 5);
const INK = "#0B0B0C";
const n = (v: number) => v.toFixed(1);

function mark(radius: number): string {
  const unit = radius / 1.12;
  const points = buildShapes().ball.map((p, i) => {
    const x = p.x + noise(i, DRAWING + 9) * 0.045;
    const y = p.y + noise(i, DRAWING + 29) * 0.045;
    // Tuck in the loose end at the bottom, which looks like a tail when small.
    const pull = Math.min(1, (y < -0.8 ? 1.05 : 1.17) / Math.hypot(x, y));
    return [512 + x * pull * unit, 512 - y * pull * unit] as const;
  });
  const at = (i: number) => points[i % POINTS] ?? points[0]!;
  const half = (i: number) => {
    const [a, b] = [at(i), at(i + 1)];
    return `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
  };
  const line = Array.from({ length: POINTS }, (_, i) => {
    const [x, y] = at(i + 1);
    return `Q${n(x)} ${n(y)} ${half(i + 1)}`;
  }).join("");
  // Eyes a little bigger than on the mascot, so they hold at 28 pixels.
  const eye = (side: number) =>
    `<ellipse cx="${n(512 + side * unit * 0.25)}" cy="${n(512 - unit * 0.05)}" rx="${n(unit * 0.135)}" ry="${n(unit * 0.16)}" fill="#FFFFFF"/>`;
  return (
    `<circle cx="512" cy="512" r="${n(unit * 1.01)}" fill="${INK}"/>` +
    `<path d="M${half(0)}${line}Z" fill="none" stroke="${INK}" stroke-width="${n(unit * 0.076)}" stroke-linejoin="round"/>` +
    eye(-1) +
    eye(1)
  );
}

const svg = (radius: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="#FFFFFF"/>${mark(radius)}</svg>\n`;

const icon = svg(400);
// Android may crop a maskable icon to the middle 80%.
const maskable = svg(330);

writeFileSync("public/icon.svg", icon);
const sizes = [
  ["public/icons/icon-192.png", icon, 192],
  ["public/icons/icon-512.png", icon, 512],
  ["public/icons/icon-maskable-512.png", maskable, 512],
  ["public/icons/apple-touch-icon.png", icon, 180],
  ["public/apple-touch-icon.png", icon, 180],
] as const;
void Promise.all(
  sizes.map(([file, source, size]) =>
    sharp(Buffer.from(source))
      .resize(size, size)
      .flatten({ background: "#FFFFFF" })
      .png({ compressionLevel: 9 })
      .toFile(file),
  ),
);
