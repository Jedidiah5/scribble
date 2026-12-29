/**
 * Displacement map for a rounded glass slab: flat in the middle, bending light
 * inward near the rim. Red carries the x shift, green the y shift.
 */
export function refractionMap(
  width: number,
  height: number,
  radius: number,
  bezel: number,
): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(width, height);
  const r = Math.min(radius, width / 2, height / 2);

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const cx = px + 0.5 - width / 2;
      const cy = py + 0.5 - height / 2;
      const qx = Math.abs(cx) - (width / 2 - r);
      const qy = Math.abs(cy) - (height / 2 - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const corner = Math.hypot(ox, oy);
      const depth = r - corner - Math.min(Math.max(qx, qy), 0);

      let nx = 0;
      let ny = 0;
      if (corner > 0) {
        nx = (ox / corner) * Math.sign(cx);
        ny = (oy / corner) * Math.sign(cy);
      } else if (qx > qy) {
        nx = Math.sign(cx);
      } else {
        ny = Math.sign(cy);
      }

      const t = Math.min(1, Math.max(0, 1 - depth / bezel));
      const bend = 1 - Math.sqrt(1 - t * t);
      const i = (py * width + px) * 4;
      image.data[i] = 128 - nx * bend * 127;
      image.data[i + 1] = 128 - ny * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/**
 * Only Chromium paints an SVG filter inside backdrop-filter. Safari parses the
 * rule and then drops the whole backdrop, so feature queries cannot be trusted.
 * `userAgentData` exists in Chromium alone.
 */
export function canRefract(): boolean {
  return typeof navigator !== "undefined" && "userAgentData" in navigator;
}
