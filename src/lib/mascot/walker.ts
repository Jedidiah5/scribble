import { Scribble } from "./scribble";

const INK = "#0b0b0c";
const RADIUS = 17;
const LEG = 9;
/** Pixels a second. */
const WALK = 62;
const HOP_SECONDS = 0.62;
const HOP_HEIGHT = 30;
/** Seconds without anything to do before the phone comes out. */
const BORED = 3.8;

/** Room his drawing needs above and below the edge he stands on. */
export const WALKER_ABOVE = 96;
export const WALKER_BELOW = 14;

export type Spot = {
  x: number;
  /** The top edge he stands on. */
  y: number;
  /** Where the letters are going in, so he can look at them. */
  typingAt?: number;
};

/** Scribby with legs and a phone. He walks along an edge and hops between edges. */
export class Walker {
  readonly pal: Scribble;
  x = 0;
  y = 0;
  phone = 0;

  private placed = false;
  private hop = 1;
  private from = { x: 0, y: 0 };
  private speed = 0;
  private stride = 0;
  private face = 1;
  private t = 0;
  private busyAt = 0;

  constructor(private still = false) {
    this.pal = new Scribble(still);
    this.pal.shadow = false;
  }

  get hopping() {
    return this.hop < 1;
  }
  get walking() {
    return !this.still && !this.hopping && Math.abs(this.speed) > 5;
  }

  /** The person did something, so he puts the phone away. */
  busy() {
    this.busyAt = this.t;
  }

  /** Call when he is given a different edge to stand on. */
  leap() {
    if (this.still || !this.placed) return;
    this.from = { x: this.x, y: this.y };
    this.hop = 0;
  }

  step(dt: number, spot: Spot) {
    this.t += dt;
    if (!this.placed) {
      this.placed = true;
      // He walks in from the side the first time.
      this.x = this.still ? spot.x : spot.x + 90;
      this.y = spot.y;
    }

    if (this.hopping) {
      this.hop = Math.min(1, this.hop + dt / HOP_SECONDS);
      const h = this.hop;
      const k = h < 0.5 ? 2 * h * h : 1 - (2 - 2 * h) ** 2 / 2;
      this.x = this.from.x + (spot.x - this.from.x) * k;
      this.y = this.from.y + (spot.y - this.from.y) * k;
      this.speed = 0;
    } else {
      this.y = spot.y;
      const gap = spot.x - this.x;
      const want =
        Math.abs(gap) < 1.5 ? 0 : Math.sign(gap) * Math.min(WALK, Math.abs(gap) * 5 + 14);
      this.speed += (want - this.speed) * Math.min(1, dt * 12);
      if (this.still) this.x = spot.x;
      else this.x += this.speed * dt;
      if (Math.abs(this.speed) > 6) this.face = Math.sign(this.speed);
    }
    if (this.walking) this.stride += Math.abs(this.speed) * dt * 0.19;

    const bored = this.t - this.busyAt > BORED && !this.walking && !this.hopping;
    this.phone += ((bored ? 1 : 0) - this.phone) * (this.still ? 1 : Math.min(1, dt * 9));

    if (this.phone > 0.4) this.pal.look(0.75 + Math.sin(this.t * 1.1) * 0.18, -1.25);
    else if (this.walking) this.pal.look(this.face * 1.3, 0.1);
    else if (spot.typingAt != null) this.pal.look((spot.typingAt - this.x) / 24, -1.3);
    this.pal.step(dt);
  }

  /** `edge` is where the top edge sits on the canvas. */
  draw(g: CanvasRenderingContext2D, edge: number) {
    const air = this.hopping ? Math.sin(this.hop * Math.PI) * HOP_HEIGHT : 0;
    const walking = this.walking;
    const foot = edge - air - 1.5;
    const middle = foot - LEG - RADIUS + 2 - (walking ? Math.abs(Math.sin(this.stride)) * 2 : 0);

    g.lineCap = g.lineJoin = "round";
    g.strokeStyle = g.fillStyle = INK;
    g.lineWidth = 3.2;
    for (const side of [-1, 1]) {
      const beat = this.stride + (side > 0 ? Math.PI : 0);
      const hip = this.x + side * 5.5;
      const toe = hip + (walking ? Math.sin(beat) * 6.5 * this.face : 0);
      const down = foot - (walking ? Math.max(0, Math.cos(beat)) * 4 : 0);
      g.beginPath();
      g.moveTo(hip, middle + RADIUS - 3);
      g.lineTo((hip + toe) / 2 + (walking ? 1.5 * this.face : 0), (middle + RADIUS + down) / 2);
      g.lineTo(toe, down);
      g.lineTo(toe + 3.5 * this.face, down);
      g.stroke();
    }

    this.pal.draw(g, this.x, middle, RADIUS);
    if (this.phone > 0.02) this.drawPhone(g, this.x + 15, middle + 12 + (1 - this.phone) * 12);
  }

  private drawPhone(g: CanvasRenderingContext2D, x: number, y: number) {
    g.save();
    g.globalAlpha = this.phone;
    g.translate(x, y);
    g.rotate(-0.3);
    const box = (w: number, h: number, r: number) => {
      g.beginPath();
      // Older iPhones have no roundRect.
      if (g.roundRect) g.roundRect(-w / 2, -h / 2, w, h, r);
      else g.rect(-w / 2, -h / 2, w, h);
    };
    box(11, 18, 2.8);
    g.fillStyle = INK;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = "#f5f5f7";
    g.stroke();
    box(6.8, 12.4, 1.2);
    g.fillStyle = "#ffffff";
    g.fill();
    g.fillStyle = INK;
    // Lines roll up the screen as he scrolls.
    const roll = this.still ? 0 : (this.t * 3.8) % 4;
    for (let i = 0; i < 3; i++) g.fillRect(-2.2, 3.4 - i * 4 + 1 - roll, i % 2 ? 3 : 4.4, 1.3);
    g.beginPath();
    g.arc(-5.5, 4 + (this.still ? 0 : Math.sin(this.t * 7.7) * 0.8), 2.6, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
}
