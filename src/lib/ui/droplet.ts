import { createSpring, springAtRest, stepSpring } from "./spring";

const SLIDE = { stiffness: 340, damping: 27 };
const FOLLOW = { stiffness: 900, damping: 52 };
const LIFT = { stiffness: 420, damping: 26 };

export type DropletParts = {
  /** Filled pill under the icons. */
  body: HTMLElement;
  /** Clipped second copy of the row, scaled up. This is the lens. */
  lens: HTMLElement;
  row: HTMLElement;
  /** Lit edge above the icons. */
  rim: HTMLElement;
};

/** How far the lens layer extends past the bar, so the droplet can swell. */
export const DROPLET_BLEED = 14;
const INSET = 5;

/**
 * Moves the tab bar droplet. Runs outside React because it paints every frame,
 * and stops its loop as soon as everything is at rest.
 */
export function createDroplet(parts: DropletParts, count: number) {
  const x = createSpring(0);
  const lift = createSpring(0);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let index = 0;
  let dragging = false;
  let frame = 0;
  let last = 0;

  const cell = () => (width - INSET * 2) / count;
  const centre = (i: number) => INSET + cell() * (i + 0.5);

  function paint() {
    const up = Math.max(0, lift.value);
    const stretch = Math.min(Math.abs(x.velocity) / 3600, 0.26);
    const w = cell() * (1 + stretch) + up * 14;
    const h = (height - INSET * 2) * (1 - stretch * 0.4) + up * 20;
    const left = x.value - w / 2;
    const top = (height - h) / 2;

    for (const el of [parts.body, parts.rim]) {
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    }
    parts.body.style.setProperty("--lift", String(Math.min(up, 1)));
    parts.rim.style.opacity = String(Math.min(up, 1));

    const b = DROPLET_BLEED;
    parts.lens.style.clipPath =
      `inset(${top + b}px ${width - left - w + b}px ` +
      `${height - top - h + b}px ${left + b}px round ${h / 2}px)`;
    parts.row.style.transformOrigin = `${x.value}px ${height / 2}px`;
    parts.row.style.transform = `scale(${1 + up * 0.2})`;
  }

  function tick(now: number) {
    const dt = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const away = Math.abs(x.target - x.value) > cell() * 0.22;
    lift.target = dragging || away ? 1 : 0;
    stepSpring(x, dragging ? FOLLOW : SLIDE, dt);
    stepSpring(lift, LIFT, dt);

    if (!dragging && springAtRest(x, 0.05) && springAtRest(lift, 0.002)) {
      x.value = x.target;
      lift.value = 0;
      x.velocity = lift.velocity = 0;
      frame = 0;
      last = 0;
      paint();
      return;
    }
    paint();
    frame = requestAnimationFrame(tick);
  }

  function run() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function jump() {
    x.value = x.target = centre(index);
    x.velocity = 0;
    paint();
  }

  return {
    resize(nextWidth: number, nextHeight: number) {
      width = nextWidth;
      height = nextHeight;
      jump();
    },
    moveTo(next: number) {
      index = next;
      dragging = false;
      if (reduced.matches || !width) {
        jump();
        return;
      }
      x.target = centre(index);
      run();
    },
    dragTo(px: number) {
      dragging = true;
      x.target = Math.min(centre(count - 1), Math.max(centre(0), px));
      if (reduced.matches) x.value = x.target;
      run();
    },
    nearest(px: number) {
      const i = Math.floor((px - INSET) / cell());
      return Math.min(count - 1, Math.max(0, i));
    },
    destroy() {
      cancelAnimationFrame(frame);
    },
  };
}

export type Droplet = ReturnType<typeof createDroplet>;
