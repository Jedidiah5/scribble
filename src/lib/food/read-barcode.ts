"use client";

/** Finds a product barcode in a video frame. Null when there is none in view. */
export type FrameReader = (video: HTMLVideoElement) => Promise<string | null>;

const MIN_DIGITS = 8;
/** Wide enough to tell the thin bars apart, small enough to read several times a second. */
const FRAME_WIDTH = 1080;

const digits = (text: string | undefined) => {
  const value = text?.replace(/\D/g, "") ?? "";
  return value.length >= MIN_DIGITS ? value : null;
};

/** The phone's own reader, which copes with any angle. Not available on iPhone. */
function nativeReader(): FrameReader {
  const detector = new BarcodeDetector({
    formats: ["ean_13", "ean_8", "upc_a", "upc_e"],
  });
  return async (video) => digits((await detector.detect(video))[0]?.rawValue);
}

/**
 * The reader for iPhone. It finds bars that run up or across the frame, so
 * every other look turns the frame 45° to cover the angles in between.
 */
async function wasmReader(): Promise<FrameReader> {
  const { prepareZXingModule, readBarcodes } = await import("zxing-wasm/reader");
  const wasm = new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).href;
  await prepareZXingModule({
    overrides: {
      locateFile: (path: string, prefix: string) =>
        path.endsWith(".wasm") ? wasm : prefix + path,
    },
    fireImmediately: true,
  });

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  let tilted = false;

  return async (video) => {
    if (!context || !video.videoWidth) return null;
    const scale = Math.min(1, FRAME_WIDTH / Math.min(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);
    // Tilted, the corners are cut off. The middle is what people aim with.
    const side = Math.min(width, height);
    canvas.width = tilted ? side : width;
    canvas.height = tilted ? side : height;
    context.translate(canvas.width / 2, canvas.height / 2);
    if (tilted) context.rotate(Math.PI / 4);
    context.drawImage(video, -width / 2, -height / 2, width, height);
    tilted = !tilted;

    const found = await readBarcodes(
      context.getImageData(0, 0, canvas.width, canvas.height),
      {
        formats: ["EAN13", "EAN8", "UPCA", "UPCE"],
        tryHarder: true,
        tryRotate: true,
        tryInvert: false,
        maxNumberOfSymbols: 1,
      },
    );
    return digits(found[0]?.text);
  };
}

export async function createFrameReader(): Promise<FrameReader> {
  if (typeof window.BarcodeDetector === "function") {
    try {
      const formats = await BarcodeDetector.getSupportedFormats();
      if (formats.includes("ean_13")) return nativeReader();
    } catch {
      // Fall through to the reader that works everywhere.
    }
  }
  return wasmReader();
}
