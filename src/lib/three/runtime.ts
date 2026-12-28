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
    return Boolean(
      canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl"),
    );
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

/**
 * Pointer drag with inertia. Vertical page scroll wins until the gesture
 * is clearly a drag on the canvas.
 */
export function bindOrbitPointer(
  el: HTMLElement,
  state: OrbitState,
  opts?: {
    yawOnly?: boolean;
    pitchLimit?: number;
    onTap?: (event: PointerEvent) => void;
  },
): () => void {
  const pitchLimit = opts?.pitchLimit ?? 0.7;
  let pointerId: number | null = null;
  let lastX = 0;
  let lastY = 0;
  let startX = 0;
  let startY = 0;
  let axis: "undecided" | "orbit" | "scroll" = "undecided";

  const onDown = (event: PointerEvent) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    pointerId = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    startX = event.clientX;
    startY = event.clientY;
    axis = "undecided";
    state.dragging = true;
    state.moved = false;
    state.velYaw = 0;
    state.velPitch = 0;
  };

  const onMove = (event: PointerEvent) => {
    if (pointerId !== event.pointerId || !state.dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    const totalX = event.clientX - startX;
    const totalY = event.clientY - startY;

    if (axis === "undecided") {
      if (Math.abs(totalX) < 8 && Math.abs(totalY) < 8) return;
      if (Math.abs(totalY) > Math.abs(totalX) * 1.15) {
        axis = "scroll";
        state.dragging = false;
        pointerId = null;
        return;
      }
      axis = "orbit";
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        /* capture is optional */
      }
    }

    if (axis !== "orbit") return;
    event.preventDefault();
    state.moved = true;
    state.yaw += dx * 0.008;
    state.velYaw = dx * 0.008;
    if (!opts?.yawOnly) {
      state.pitch = Math.max(
        -pitchLimit,
        Math.min(pitchLimit, state.pitch + dy * 0.006),
      );
      state.velPitch = dy * 0.006;
    }
    lastX = event.clientX;
    lastY = event.clientY;
  };

  const onUp = (event: PointerEvent) => {
    if (pointerId !== event.pointerId) return;
    const wasTap =
      !state.moved &&
      Math.abs(event.clientX - startX) < 8 &&
      Math.abs(event.clientY - startY) < 8;
    state.dragging = false;
    pointerId = null;
    axis = "undecided";
    try {
      el.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
    if (wasTap) opts?.onTap?.(event);
  };

  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);

  return () => {
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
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
