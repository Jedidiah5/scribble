export type Spring = { value: number; velocity: number; target: number };

export type SpringConfig = { stiffness: number; damping: number };

export function createSpring(value: number): Spring {
  return { value, velocity: 0, target: value };
}

const STEP = 1 / 240;

/**
 * Advances a spring by `dt` seconds. Sub-steps keep it stable when a slow
 * phone drops frames, and `dt` is capped so a backgrounded tab cannot fling it.
 */
export function stepSpring(
  spring: Spring,
  config: SpringConfig,
  dt: number,
): void {
  let left = Math.min(Math.max(dt, 0), 1 / 15);
  while (left > 0) {
    const h = Math.min(STEP, left);
    const force =
      config.stiffness * (spring.target - spring.value) -
      config.damping * spring.velocity;
    spring.velocity += force * h;
    spring.value += spring.velocity * h;
    left -= h;
  }
}

export function springAtRest(spring: Spring, epsilon = 0.01): boolean {
  return (
    Math.abs(spring.target - spring.value) < epsilon &&
    Math.abs(spring.velocity) < epsilon * 10
  );
}
