/**
 * The shape of a lightning bolt. No drawing here, only points, so it is easy to test.
 *
 * Start with a straight line, push the middle to the side, and do the same again with
 * both halves. Each round pushes less. Real lightning looks like that too.
 */
export interface Point {
  x: number;
  y: number;
}

export interface Branch {
  points: Point[];
  /** 1 for the main bolt, less for the small ones. */
  width: number;
}

export type Random = () => number;

/** Random numbers that repeat for the same seed (mulberry32). */
export function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function jagged(from: Point, to: Point, random: Random, rounds = 5, sway = 0.17): Point[] {
  let points = [from, to];
  let push = Math.hypot(to.x - from.x, to.y - from.y) * sway;
  for (let round = 0; round < rounds; round += 1) {
    points = points.flatMap((point, i) => {
      const next = points[i + 1];
      if (!next) return [point];
      const length = Math.hypot(next.x - point.x, next.y - point.y) || 1;
      const side = (random() - 0.5) * 2 * push;
      // Push at a right angle to the line.
      const middle = {
        x: (point.x + next.x) / 2 - ((next.y - point.y) / length) * side,
        y: (point.y + next.y) / 2 + ((next.x - point.x) / length) * side,
      };
      return [point, middle];
    });
    push *= 0.56;
  }
  return points;
}

export function makeBolt(from: Point, to: Point, random: Random, branches = 5): Branch[] {
  const main = jagged(from, to, random);
  const reach = Math.hypot(to.x - from.x, to.y - from.y);
  const bolt: Branch[] = [{ points: main, width: 1 }];
  for (let i = 0; i < branches; i += 1) {
    const start = main[Math.floor(main.length * (0.1 + random() * 0.65))]!;
    const length = reach * (0.12 + random() * 0.22);
    const angle = Math.atan2(to.y - from.y, to.x - from.x) + (random() < 0.5 ? -1 : 1) * (0.35 + random() * 0.6);
    const end = { x: start.x + Math.cos(angle) * length, y: start.y + Math.sin(angle) * length };
    bolt.push({ points: jagged(start, end, random, 3, 0.2), width: 0.25 + random() * 0.25 });
  }
  return bolt;
}

/** Turns a line into one flat ribbon, thinner toward the end. Neighbours share their corners, so there are no gaps. */
export function ribbon({ points, width }: Branch, thickness: number, z: number): number[] {
  const sides = points.map((point, i) => {
    const before = points[i - 1] ?? point;
    const after = points[i + 1] ?? point;
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    const half = thickness * width * (width === 1 ? 1 : 1 - (i / points.length) * 0.8) * 0.5;
    const nx = (-(after.y - before.y) / length) * half;
    const ny = ((after.x - before.x) / length) * half;
    return { left: [point.x + nx, point.y + ny, z], right: [point.x - nx, point.y - ny, z] };
  });
  return sides.slice(0, -1).flatMap((a, i) => {
    const b = sides[i + 1]!;
    return [...a.left, ...a.right, ...b.left, ...b.left, ...a.right, ...b.right];
  });
}
