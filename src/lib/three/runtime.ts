import * as THREE from "three";

export const STUDIO = {
  white: 0xffffff,
  fill: 0xf5f5f7,
  ink: 0x1d1d1f,
  black: 0x000000,
  muted: 0x6e6e73,
  silver: 0xd2d2d7,
  line: 0xe5e5ea,
} as const;

export function cappedPixelRatio(): number {
  if (typeof window === "undefined") return 1;
  return Math.min(window.devicePixelRatio || 1, 2);
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function detectWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    const lose = (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context");
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function createStudioRenderer(
  canvas: HTMLCanvasElement,
): THREE.WebGLRenderer | null {
  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(cappedPixelRatio());
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    return renderer;
  } catch {
    return null;
  }
}

export function addStudioLights(scene: THREE.Scene): void {
  scene.add(new THREE.AmbientLight(STUDIO.white, 0.72));
  scene.add(new THREE.HemisphereLight(STUDIO.white, STUDIO.fill, 0.55));

  const key = new THREE.DirectionalLight(STUDIO.white, 1.15);
  key.position.set(2.4, 3.2, 2.6);
  scene.add(key);

  const fill = new THREE.DirectionalLight(STUDIO.fill, 0.48);
  fill.position.set(-2.2, 0.5, 1.6);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(STUDIO.white, 0.32);
  rim.position.set(0.2, -1.1, -2.2);
  scene.add(rim);
}

function disposeMaterial(material: THREE.Material): void {
  const record = material as THREE.Material & Record<string, unknown>;
  for (const value of Object.values(record)) {
    if (value && typeof value === "object" && "isTexture" in value) {
      (value as THREE.Texture).dispose();
    }
  }
  material.dispose();
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const material = mesh.material;
    if (!material) return;
    if (Array.isArray(material)) {
      for (const item of material) disposeMaterial(item);
    } else {
      disposeMaterial(material);
    }
  });
}

export function disposeRenderer(renderer: THREE.WebGLRenderer): void {
  // Do not forceContextLoss(): React StrictMode remounts the same canvas,
  // and a lost context cannot create a new WebGLRenderer.
  renderer.dispose();
}

export type CanvasRuntime = {
  renderer: THREE.WebGLRenderer;
  setSize: () => void;
  dispose: () => void;
};

/**
 * Shared renderer loop: pixel-ratio cap, pause when hidden or off-screen,
 * and full dispose on unmount.
 */
export function startCanvasRuntime(opts: {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  onFrame: (dt: number, elapsed: number) => void;
}): CanvasRuntime | null {
  const renderer = createStudioRenderer(opts.canvas);
  if (!renderer) return null;
  let last = performance.now();
  let elapsed = 0;
  let frame = 0;
  let running = true;
  let inView = true;
  let disposed = false;

  const setSize = () => {
    const width = Math.max(1, opts.container.clientWidth);
    const height = Math.max(1, opts.container.clientHeight);
    renderer.setPixelRatio(cappedPixelRatio());
    renderer.setSize(width, height, false);
    opts.camera.aspect = width / height;
    opts.camera.updateProjectionMatrix();
  };

  const tick = () => {
    if (!running || disposed) return;
    frame = requestAnimationFrame(tick);
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;
    if (document.hidden || !inView) return;
    opts.onFrame(dt, elapsed);
    renderer.render(opts.scene, opts.camera);
  };

  const onVisibility = () => {
    if (!document.hidden && inView && !disposed) {
      last = performance.now();
      renderer.render(opts.scene, opts.camera);
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      if (inView && !document.hidden && !disposed) {
        renderer.render(opts.scene, opts.camera);
      }
    },
    { threshold: 0.05 },
  );
  observer.observe(opts.container);

  const resize = new ResizeObserver(() => {
    setSize();
    if (!disposed) renderer.render(opts.scene, opts.camera);
  });
  resize.observe(opts.container);

  document.addEventListener("visibilitychange", onVisibility);
  setSize();
  renderer.render(opts.scene, opts.camera);
  tick();

  return {
    renderer,
    setSize,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      disposeObject3D(opts.scene);
      disposeRenderer(renderer);
    },
  };
}

export type OrbitState = {
  yaw: number;
  pitch: number;
  velYaw: number;
  velPitch: number;
  dragging: boolean;
  moved: boolean;
};

export function createOrbitState(
  yaw = 0.35,
  pitch = 0.18,
): OrbitState {
  return {
    yaw,
    pitch,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    moved: false,
  };
}

export type DragAxis = "undecided" | "orbit" | "scroll";

/**
 * Horizontal finger travel spins the canvas. A mostly vertical swipe is left
 * for the page to scroll. The threshold is large enough that a shaky finger
 * does not lock the wrong way immediately.
 */
export function classifyDragAxis(totalX: number, totalY: number): DragAxis {
  if (Math.abs(totalX) < 10 && Math.abs(totalY) < 10) return "undecided";
  if (Math.abs(totalY) > Math.abs(totalX) * 1.2) return "scroll";
  return "orbit";
}

/**
 * Pointer and touch drag with inertia.
 *
 * Phones were dropping the gesture: `touch-action: pan-y` lets the browser
 * claim the touch, Chrome/Safari then fire `pointercancel` after a couple of
 * `pointermove`s, and the old listener stopped there. Touch events keep
 * arriving, so touch is tracked separately and `preventDefault` runs only
 * once the drag is clearly sideways.
 */
export function bindOrbitPointer(
  el: HTMLElement,
  state: OrbitState,
  opts?: {
    yawOnly?: boolean;
    pitchLimit?: number;
    onTap?: (event: { clientX: number; clientY: number }) => void;
  },
): () => void {
  const pitchLimit = opts?.pitchLimit ?? 0.7;
  let activeId: number | null = null;
  let lastX = 0;
  let lastY = 0;
  let startX = 0;
  let startY = 0;
  let axis: DragAxis = "undecided";
  let fromTouch = false;

  const begin = (id: number, x: number, y: number, touch: boolean) => {
    activeId = id;
    fromTouch = touch;
    lastX = x;
    lastY = y;
    startX = x;
    startY = y;
    axis = "undecided";
    state.dragging = true;
    state.moved = false;
    state.velYaw = 0;
    state.velPitch = 0;
  };

  const applyDelta = (dx: number, dy: number) => {
    state.moved = true;
    state.yaw += dx * 0.01;
    state.velYaw = dx * 0.01;
    if (!opts?.yawOnly) {
      state.pitch = Math.max(
        -pitchLimit,
        Math.min(pitchLimit, state.pitch + dy * 0.008),
      );
      state.velPitch = dy * 0.008;
    }
  };

  const move = (id: number, x: number, y: number, prevent: () => void) => {
    if (activeId !== id || !state.dragging) return;
    const dx = x - lastX;
    const dy = y - lastY;
    if (axis === "undecided") {
      axis = classifyDragAxis(x - startX, y - startY);
      if (axis === "scroll") {
        state.dragging = false;
        activeId = null;
        return;
      }
      if (axis === "undecided") return;
    }
    if (axis !== "orbit") return;
    prevent();
    applyDelta(dx, dy);
    lastX = x;
    lastY = y;
  };

  const end = (id: number, x: number, y: number) => {
    if (activeId !== id) return;
    const wasTap =
      !state.moved &&
      Math.abs(x - startX) < 10 &&
      Math.abs(y - startY) < 10;
    state.dragging = false;
    activeId = null;
    axis = "undecided";
    fromTouch = false;
    if (wasTap) opts?.onTap?.({ clientX: x, clientY: y });
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    if (event.button !== 0) return;
    begin(event.pointerId, event.clientX, event.clientY, false);
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      /* capture is optional */
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch" || fromTouch) return;
    move(event.pointerId, event.clientX, event.clientY, () => {
      event.preventDefault();
    });
  };

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerType === "touch" || fromTouch) return;
    end(event.pointerId, event.clientX, event.clientY);
    try {
      el.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  };

  const onTouchStart = (event: TouchEvent) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!touch) return;
    begin(touch.identifier, touch.clientX, touch.clientY, true);
  };

  const onTouchMove = (event: TouchEvent) => {
    if (!fromTouch) return;
    const touch = [...event.touches].find((item) => item.identifier === activeId);
    if (!touch) return;
    move(touch.identifier, touch.clientX, touch.clientY, () => {
      if (event.cancelable) event.preventDefault();
    });
  };

  const onTouchEnd = (event: TouchEvent) => {
    if (!fromTouch || activeId == null) return;
    const touch = [...event.changedTouches].find(
      (item) => item.identifier === activeId,
    );
    if (!touch) return;
    end(touch.identifier, touch.clientX, touch.clientY);
  };

  el.style.touchAction = "pan-y";
  el.addEventListener("pointerdown", onPointerDown);
  el.addEventListener("pointermove", onPointerMove);
  el.addEventListener("pointerup", onPointerUp);
  el.addEventListener("pointercancel", onPointerUp);
  el.addEventListener("touchstart", onTouchStart, { passive: true });
  el.addEventListener("touchmove", onTouchMove, { passive: false });
  el.addEventListener("touchend", onTouchEnd);
  el.addEventListener("touchcancel", onTouchEnd);

  return () => {
    el.removeEventListener("pointerdown", onPointerDown);
    el.removeEventListener("pointermove", onPointerMove);
    el.removeEventListener("pointerup", onPointerUp);
    el.removeEventListener("pointercancel", onPointerUp);
    el.removeEventListener("touchstart", onTouchStart);
    el.removeEventListener("touchmove", onTouchMove);
    el.removeEventListener("touchend", onTouchEnd);
    el.removeEventListener("touchcancel", onTouchEnd);
  };
}

export function stepOrbit(
  state: OrbitState,
  dt: number,
  reducedMotion: boolean,
  autoYaw = 0.18,
): void {
  if (!state.dragging) {
    const damp = Math.pow(0.08, dt);
    state.yaw += state.velYaw;
    state.velYaw *= damp;
    if (!reducedMotion) {
      state.pitch += state.velPitch;
      state.velPitch *= damp;
    } else {
      state.velPitch = 0;
    }
    if (!reducedMotion && Math.abs(state.velYaw) < 0.0004) {
      state.yaw += autoYaw * dt;
    }
  }
}
