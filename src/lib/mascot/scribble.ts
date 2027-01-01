import type { MascotMood } from "./mood";
import {
  buildShapes,
  noise,
  OUTLINES,
  POINTS,
  TAP_SHAPES,
  type ShapeName,
} from "./shapes";

const INK = "#0b0b0c";
const PAPER = "#ffffff";
const LINE_WIDTH = 0.076;
/** The face is drawn on a 200 by 200 grid, this big in body units. */
const FACE = 1.9 / 200;
const FILLED = Object.keys(OUTLINES) as (keyof typeof OUTLINES)[];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Pull it anywhere and it wobbles home. */
class Spring {
  x = 0;
  v = 0;
  to = 0;
  constructor(
    private stiffness: number,
    private drag: number,
  ) {}
  step(dt: number) {
    for (let i = 0; i < 2; i++) {
      const h = dt / 2;
      this.v += ((this.to - this.x) * this.stiffness - this.v * this.drag) * h;
      this.x += this.v * h;
    }
  }
}

/**
 * The mascot: a ball of scribbled ink with two eyes and no mouth. All of its
 * feeling comes from the eyes and how it moves. Flat ink needs no 3D engine,
 * so this draws on a plain canvas. Positions are in body units, y up.
 */
export class Scribble {
  mood: MascotMood = "steady";
  shape: ShapeName = "ball";
  /** Off when he has legs and stands on something. */
  shadow = true;

  private shapes = buildShapes();
  /** Starts as a dot and draws itself out. */
  private line = this.shapes.ball.map((p) => ({ x: p.x * 0.05, y: p.y * 0.05, z: p.z * 0.05 }));
  private fill: Record<ShapeName, number> = { ball: 0.05, star: 0, heart: 0, dumbbell: 0, flame: 0 };
  private t = 0;
  private seed = 0;
  private nextSeed = 0;
  private shapeUntil = 0;
  private shapeIndex = -1;

  private squash = new Spring(200, 11);
  private lean = new Spring(110, 9);
  private pullX = new Spring(150, 8);
  private pullY = new Spring(150, 8);
  private y = 0;
  private vy = 0;
  private turn = 0;

  private lookX = 0;
  private lookY = 0;
  private lookAt = [0, 0] as [number, number];
  private lookUntil = 0;
  private glance = [0.35, -0.2] as [number, number];
  private nextGlance = 1.5;
  private nextBlink = 2;
  private blinkedAt = -9;
  private open = 1;
  private wide = 0;
  private brow = 0;
  private wideUntil = 0;
  private browUntil = 0;
  private sparkUntil = 0;
  private dizzyUntil = 0;
  private heldAt: number | null = null;
  private lastTap = -9;
  /** Taps in a row without a pause. Back to zero once dizzy. */
  quickTaps = 0;

  constructor(private still = false) {}

  get eyes(): "open" | "spark" | "dizzy" {
    if (this.dizzyUntil > this.t) return "dizzy";
    return this.sparkUntil > this.t ? "spark" : "open";
  }

  jump(speed: number) {
    if (this.still || this.y > 0.03) return;
    this.vy = speed;
    this.squash.v += 2.2;
  }

  /** Redraw as a shape for a moment, then go back to being a ball. */
  become(shape: ShapeName, seconds = 2.4) {
    this.shape = shape;
    this.shapeUntil = this.t + seconds;
    this.wideUntil = this.t + 0.7;
    this.squash.v -= 2.4;
  }

  celebrate() {
    this.sparkUntil = this.t + 2.2;
    this.jump(4.4);
  }

  look(x: number, y: number) {
    this.lookAt = [clamp(x / 1.3, -1, 1), clamp(-y / 1.3, -1, 1)];
    this.lookUntil = this.t + 1.6;
  }

  hold() {
    this.heldAt = this.t;
    this.squash.to = 0.2;
    this.wideUntil = this.t + 0.35;
  }

  drag(dx: number, dy: number) {
    this.squash.to = 0;
    this.pullX.to = clamp(dx * 0.7, -1, 1);
    this.pullY.to = clamp(dy * 0.7, -0.6, 0.6);
  }

  /** Finger up. Returns how long it was down, in seconds. */
  release(): number {
    const seconds = this.heldAt == null ? 0 : this.t - this.heldAt;
    this.heldAt = null;
    this.squash.to = this.pullX.to = this.pullY.to = 0;
    return seconds;
  }

  tap(heldSeconds = 0, x = 0) {
    this.quickTaps = this.t - this.lastTap < 0.7 ? this.quickTaps + 1 : 1;
    this.lastTap = this.t;
    this.lean.v += x < 0 ? 1.4 : -1.4;
    if (this.quickTaps >= 6) {
      this.quickTaps = 0;
      this.dizzyUntil = this.t + 2.3;
      this.shape = "ball";
      this.lean.v += 5;
      return;
    }
    if (heldSeconds > 0.45) {
      if (!this.still) this.turn = Math.PI * 2;
      this.jump(4.6);
      return;
    }
    this.shapeIndex = (this.shapeIndex + 1) % TAP_SHAPES.length;
    this.become(TAP_SHAPES[this.shapeIndex] ?? "star");
  }

  step(dt: number, random: () => number = Math.random) {
    this.t += dt;
    const t = this.t;
    // Playing with it wakes it up for a while.
    const sleepy = this.mood === "sleepy" && t - this.lastTap > 4;
    const proud = this.mood === "proud";
    const ease = (rate: number) => 1 - Math.exp(-dt * rate);

    if (this.shape !== "ball" && t > this.shapeUntil) this.shape = "ball";
    if (proud && this.y === 0 && random() < dt * 0.3) this.jump(2.6);
    if (proud && t > this.sparkUntil + 5) this.sparkUntil = t + 1.1;

    if (this.vy !== 0 || this.y > 0) {
      this.y += this.vy * dt;
      this.vy -= 17 * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.squash.v += Math.min(4, -this.vy * 0.9);
        this.vy = 0;
      }
    }

    // Quick darts of the eyes, then a long stare.
    if (t > this.nextGlance) {
      this.nextGlance = t + 1.4 + random() * 3;
      this.glance = random() < 0.35 ? [0, 0] : [(random() * 2 - 1) * 0.85, random() - 0.5];
      if (random() < 0.3) this.browUntil = t + 1.2;
    }
    const target =
      this.lookUntil > t ? this.lookAt : sleepy ? [Math.sin(t * 0.35) * 0.3, 0.38] : this.glance;
    this.lookX += ((target[0] ?? 0) - this.lookX) * ease(16);
    this.lookY += ((target[1] ?? 0) - this.lookY) * ease(16);
    if (t > this.nextBlink) {
      this.nextBlink = t + 1.9 + random() * 3;
      this.blinkedAt = t;
    }
    const blink = clamp(Math.abs(t - this.blinkedAt - 0.07) / 0.07);
    const dozing = sleepy && Math.sin(t * 0.7) > 0.45;
    const squinting = this.heldAt != null && t - this.heldAt > 0.18;
    const lids = squinting || dozing ? 0.05 : sleepy ? 0.46 : 1;
    this.open += (lids * blink - this.open) * ease(dozing ? 5 : 34);
    this.wide += ((this.wideUntil > t ? 1 : 0) - this.wide) * ease(16);
    this.brow += ((this.browUntil > t && !sleepy ? 1 : 0) - this.brow) * ease(11);

    for (const spring of [this.squash, this.lean, this.pullX, this.pullY]) spring.step(dt);
    this.lean.x = clamp(this.lean.x, -0.35, 0.35);
    this.turn *= Math.exp(-dt * 5);
    if (this.turn < 0.004) this.turn = 0;

    const goal = this.shapes[this.shape];
    const slide = this.still ? 1 : ease(8);
    for (let i = 0; i < POINTS; i++) {
      const p = this.line[i];
      const to = goal[i];
      if (!p || !to) continue;
      const k = clamp(slide * (0.6 + 0.8 * (((i * 37) % 100) / 100)));
      p.x += (to.x - p.x) * k;
      p.y += (to.y - p.y) * k;
      p.z += (to.z - p.z) * k;
    }
    for (const name of Object.keys(this.fill) as ShapeName[]) {
      const shown = name === this.shape;
      const k = this.still ? 1 : ease(shown ? 7 : 20);
      this.fill[name] = mix(this.fill[name], shown ? 1 : 0, k);
    }
    // A new wobble every few frames, like flicking through drawings.
    if (!this.still && t > this.nextSeed) {
      this.nextSeed = t + (sleepy ? 0.26 : 0.15);
      this.seed++;
    }
  }

  /** `unit` is how many pixels one body unit is. The ball's centre goes to x, y. */
  draw(g: CanvasRenderingContext2D, x: number, y: number, unit: number) {
    const t = this.t;
    const sleepy = this.mood === "sleepy";
    const breath = this.still ? 0 : Math.sin(t * (sleepy ? 1.2 : 2.1)) * (sleepy ? 0.028 : 0.014);
    const squash = clamp(
      this.squash.x + breath + (sleepy ? 0.07 : 0) - clamp(this.vy * 0.022, -0.1, 0.12),
      -0.35,
      0.4,
    );
    const tall = 1 - squash;
    const broad = 1 / Math.sqrt(tall);
    const px = Math.abs(this.pullX.x);
    const py = Math.abs(this.pullY.x);

    g.save();
    g.translate(x, y);
    g.scale(unit, -unit);
    g.lineCap = g.lineJoin = "round";
    if (this.shadow) this.drawShadow(g, broad);
    g.translate(this.pullX.x * 0.6, this.y - (1 - tall) * 0.95 + this.pullY.x * 0.5);
    g.rotate(
      this.lean.x + (this.eyes === "dizzy" && !this.still ? Math.sin(t * 6) * 0.1 : 0) + (sleepy ? 0.05 : 0),
    );
    g.scale(broad * (1 + px * 0.28 - py * 0.1), tall * (1 + py * 0.28 - px * 0.1));
    this.drawBody(g);
    if (Math.cos(this.turn) > 0.1) this.drawEyes(g);
    g.restore();
  }

  private drawShadow(g: CanvasRenderingContext2D, broad: number) {
    const air = clamp(this.y / 1.1);
    g.save();
    g.translate(this.pullX.x * 0.5, -1.2);
    g.scale((1 - air * 0.45) * broad, (1 - air * 0.45) * 0.17);
    const soft = g.createRadialGradient(0, 0, 0.05, 0, 0, 1.02);
    soft.addColorStop(0, `rgba(0,0,0,${0.26 * (1 - air * 0.6)})`);
    soft.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = soft;
    g.fillRect(-1.1, -1.1, 2.2, 2.2);
    g.restore();
  }

  private drawBody(g: CanvasRenderingContext2D) {
    g.fillStyle = g.strokeStyle = INK;
    if (this.fill.ball > 0.01) {
      g.beginPath();
      g.arc(0, 0, 1.01 * this.fill.ball, 0, Math.PI * 2);
      g.fill();
    }
    for (const name of FILLED) {
      const size = this.fill[name] * 0.985;
      if (size < 0.01) continue;
      g.beginPath();
      for (const [cx, cy] of OUTLINES[name]) g.lineTo(cx * size, cy * size);
      g.closePath();
      g.fill();
    }

    const cos = Math.cos(this.turn);
    const sin = Math.sin(this.turn);
    const set = this.seed % 7;
    const at = (i: number): [number, number] => {
      const n = i % POINTS;
      const p = this.line[n] ?? { x: 0, y: 0, z: 0 };
      return [p.x * cos + p.z * sin + noise(n, set + 9) * 0.045, p.y + noise(n, set + 29) * 0.045];
    };
    g.lineWidth = LINE_WIDTH;
    g.beginPath();
    let [ax, ay] = at(0);
    for (let i = 1; i <= POINTS + 1; i++) {
      const [bx, by] = at(i);
      if (i === 1) g.moveTo((ax + bx) / 2, (ay + by) / 2);
      else g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
      ax = bx;
      ay = by;
    }
    g.stroke();
  }

  private drawEyes(g: CanvasRenderingContext2D) {
    const t = this.t;
    const set = this.seed % 5;
    const size = FACE * (this.shape === "ball" ? 1 : 0.86);
    g.save();
    g.translate(this.lookX * 0.06 + Math.sin(this.turn) * 0.8, 0);
    g.scale(size, -size);
    g.translate(-100, -100);
    g.fillStyle = g.strokeStyle = PAPER;
    for (const s of [-1, 1]) {
      const near = 1 - s * this.lookX * 0.13;
      const x = 100 + s * 24 * (1 - Math.abs(this.lookX) * 0.1) + this.lookX * 19;
      const y = 96 + this.lookY * 17 + s * this.brow * 3;
      const r = 12.5 * near * (1 + this.wide * 0.26) * (s > 0 ? 1 + this.brow * 0.16 : 1 - this.brow * 0.2);
      g.beginPath();
      if (this.eyes === "dizzy") {
        for (let a = 0; a < 13; a += 0.3) {
          const angle = a + (this.still ? 0 : t * 8 * s);
          g.lineTo(x + Math.cos(angle) * a * 1.15, y + Math.sin(angle) * a * 1.15);
        }
        g.lineWidth = 5.5;
        g.stroke();
      } else if (this.eyes === "spark") {
        const beat = this.still ? 1 : 1 + 0.14 * Math.sin(t * 13 + s);
        for (let k = 0; k < 4; k++) {
          const angle = (k * Math.PI) / 4 + noise(k, set) * 0.09;
          const length = (k % 2 ? 11 : 16) * beat;
          g.moveTo(x - Math.cos(angle) * length, y - Math.sin(angle) * length);
          g.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
        }
        g.lineWidth = 5.5;
        g.stroke();
      } else if (this.open < 0.2) {
        g.moveTo(x - r * 1.05, y + noise(s + 3, set) * 1.4);
        g.quadraticCurveTo(x, y + 2 + noise(s + 5, set) * 1.4, x + r * 1.05, y + noise(s + 7, set) * 1.4);
        g.lineWidth = 6.5;
        g.stroke();
      } else {
        // The lid cuts the eye flat from the top.
        const lid = -r * 1.16 + (1 - this.open) * r * 2.32;
        for (let i = 0; i < 22; i++) {
          const angle = (i / 22) * Math.PI * 2;
          const q = r * (1 + noise(i, set + s) * 0.045);
          g.lineTo(x + Math.cos(angle) * q, y + Math.max(Math.sin(angle) * q * 1.16, lid));
        }
        g.closePath();
        g.fill();
      }
    }
    g.restore();
  }
}
