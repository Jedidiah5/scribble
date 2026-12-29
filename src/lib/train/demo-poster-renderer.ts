"use client";

import { TALKTOFIT_DATA_BASE } from "./exercise-demos";
import type { FigureSex } from "./figure-sex";

type PlayerHandle = {
  load: (id: string, sex: FigureSex, opacity?: number[]) => Promise<boolean>;
  pause: () => void;
  seek: (frame: number) => void;
  frames: number;
  dispose: () => void;
};

const cache = new Map<string, string>();
const inflight = new Map<string, Promise<string | null>>();
const queue: Array<() => Promise<void>> = [];
let pumping = false;
let canvas: HTMLCanvasElement | null = null;
let player: PlayerHandle | null = null;

function cacheKey(clipId: string, sex: FigureSex): string {
  return `${sex}:${clipId}`;
}

function ensureCanvas(): HTMLCanvasElement {
  if (canvas) return canvas;
  const next = document.createElement("canvas");
  next.width = 224;
  next.height = 224;
  next.setAttribute("aria-hidden", "true");
  next.style.cssText =
    "position:fixed;left:-10000px;top:0;width:224px;height:224px;pointer-events:none;opacity:0;";
  document.body.appendChild(next);
  canvas = next;
  return next;
}

async function ensurePlayer(): Promise<PlayerHandle> {
  if (player) return player;
  const { ExercisePlayer } = await import("@/vendor/talktofit-player/index");
  player = new ExercisePlayer(ensureCanvas(), {
    data: TALKTOFIT_DATA_BASE,
    accent: 0x1d1d1f,
    background: null,
  }) as PlayerHandle;
  return player;
}

function waitFrames(count: number): Promise<void> {
  return new Promise((resolve) => {
    const step = (left: number) => {
      if (left <= 0) {
        resolve();
        return;
      }
      requestAnimationFrame(() => step(left - 1));
    };
    step(count);
  });
}

async function renderPoster(
  clipId: string,
  sex: FigureSex,
  shares: number[],
): Promise<string | null> {
  try {
    const next = await ensurePlayer();
    const ok = await next.load(clipId, sex, shares);
    if (!ok) return null;
    next.pause();
    const frames = next.frames;
    if (frames > 0) next.seek(Math.floor(frames / 2));
    await waitFrames(3);
    const url = ensureCanvas().toDataURL("image/jpeg", 0.84);
    return url.startsWith("data:image/jpeg") ? url : null;
  } catch {
    return null;
  }
}

async function pump(): Promise<void> {
  if (pumping) return;
  pumping = true;
  while (queue.length > 0) {
    const job = queue.shift();
    if (job) await job();
  }
  pumping = false;
}

function enqueue<T>(work: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    queue.push(async () => {
      try {
        resolve(await work());
      } catch (err) {
        reject(err);
      }
    });
    void pump();
  });
}

export function cachedDemoPoster(
  clipId: string,
  sex: FigureSex,
): string | null {
  return cache.get(cacheKey(clipId, sex)) ?? null;
}

export function requestDemoPoster(
  clipId: string,
  sex: FigureSex,
  shares: number[],
): Promise<string | null> {
  const key = cacheKey(clipId, sex);
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  const pending = inflight.get(key);
  if (pending) return pending;
  const job = enqueue(() => renderPoster(clipId, sex, shares)).then((url) => {
    if (url) cache.set(key, url);
    inflight.delete(key);
    return url;
  });
  inflight.set(key, job);
  return job;
}
