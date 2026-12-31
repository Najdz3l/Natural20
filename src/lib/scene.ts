import { type Critical, criticalOf, type Die, type Random, type Sides } from "./dice.ts";
import { apply, axisAngle, type Face, type Matrix, multiply, norm, type Shape, SHAPES, type Vec } from "./geometry.ts";

export const STEP = 1 / 60;
export const DURATION = 1.6;
const FAST_DURATION = 0.6;

export const ANIMATIONS = ["full", "fast", "off"] as const;
export type Animation = (typeof ANIMATIONS)[number];
/** Ile razy szybciej płynie czas symulacji; ruch zostaje ten sam */
export const TIME_SCALE: Record<Exclude<Animation, "off">, number> = { full: 1, fast: DURATION / FAST_DURATION };

export type Piece = { sides: Sides; shape: Shape; labels: string[]; target: number; dropped: boolean; glow: Critical };

export type Body = Piece & {
  x: number;
  y: number;
  vx: number;
  vy: number;
  final: Matrix;
  rot: Matrix;
  axis: Vec;
  turns: number;
  lift: number;
};

export type Scene = { bodies: Body[]; radius: number; time: number; width: number; height: number };

const range = (count: number, label: (i: number) => string): string[] =>
  Array.from({ length: count }, (_, i) => label(i));

/** Zamienia wylosowaną kość na bryły: kształt, napisy na ściankach i ściankę, która ma wypaść */
export const piecesFor = (die: Die, random: Random): Piece[] => {
  const { sides, value, dropped } = die;
  const glow = criticalOf(die);
  const piece = (shape: Shape, labels: string[], target: number): Piece => ({
    sides,
    shape,
    labels,
    target,
    dropped,
    glow,
  });

  if (sides === 2) return [piece(SHAPES.coin, ["1", "2"], value - 1)];
  if (sides === 3) return [piece(SHAPES[6], ["1", "2", "3", "1", "2", "3"], value - 1 + (random(2) - 1) * 3)];
  if (sides === 100) {
    const rest = value % 100;
    return [
      piece(
        SHAPES[10],
        range(10, (i) => `${i}0`),
        Math.floor(rest / 10),
      ),
      piece(SHAPES[10], range(10, String), rest % 10),
    ];
  }
  return [
    piece(
      SHAPES[sides],
      range(sides, (i) => `${i + 1}`),
      value - 1,
    ),
  ];
};

export const createScene = (dice: Die[], width: number, height: number, random: Random): Scene => {
  const pieces = dice.flatMap((die) => piecesFor(die, random));
  const radius = Math.max(17, Math.min(40, Math.sqrt((width * height) / (pieces.length * 8))));
  const isFromLeft = random(2) === 1;
  const columns = Math.ceil(pieces.length / 4);

  const bodies = pieces.map((piece, i): Body => {
    const offset = radius + (Math.floor(i / 4) / columns) * width * 0.45;
    const speed = width * (1.3 + Math.random() * 1.2);
    const angle = (Math.random() - 0.5) * 1.6;
    const vx = Math.cos(angle) * speed * (isFromLeft ? 1 : -1);
    const vy = Math.sin(angle) * speed;

    const face = piece.shape.numbered[piece.target] as Face;
    const tilt = axisAngle(norm([Math.random() - 0.5, Math.random() - 0.5, 0]), piece.shape.tilt);
    const spin = axisAngle([0, 0, 1], (Math.random() - 0.5) * 0.9);
    const final = multiply(tilt, multiply(spin, [face.right, face.up, face.n]));

    return {
      ...piece,
      x: isFromLeft ? offset : width - offset,
      y: ((i % 4) + 0.5) * (height / 4),
      vx,
      vy,
      final,
      rot: final,
      axis: norm([vy, vx, (Math.random() - 0.5) * speed]),
      turns: 14 + Math.random() * 10,
      lift: 0,
    };
  });

  return { bodies, radius, time: 0, width, height };
};

export const isSettled = (scene: Scene): boolean => scene.time >= DURATION;

const collide = (a: Body, b: Body, reach: number): void => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy) || 0.01;
  const overlap = reach * 2 - distance;
  if (overlap <= 0) return;

  const nx = dx / distance;
  const ny = dy / distance;
  a.x -= (nx * overlap) / 2;
  a.y -= (ny * overlap) / 2;
  b.x += (nx * overlap) / 2;
  b.y += (ny * overlap) / 2;

  const push = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (push <= 0) return;
  a.vx -= push * nx * 0.85;
  a.vy -= push * ny * 0.85;
  b.vx += push * nx * 0.85;
  b.vy += push * ny * 0.85;
};

const bounce = (body: Body, { radius, width, height }: Scene): void => {
  const edge = radius * body.shape.size + 2;
  if (body.x < edge) {
    body.x = edge;
    body.vx = Math.abs(body.vx) * 0.7;
  }
  if (body.x > width - edge) {
    body.x = width - edge;
    body.vx = -Math.abs(body.vx) * 0.7;
  }
  if (body.y < edge) {
    body.y = edge;
    body.vy = Math.abs(body.vy) * 0.7;
  }
  if (body.y > height - edge) {
    body.y = height - edge;
    body.vy = -Math.abs(body.vy) * 0.7;
  }
};

/**
 * Jeden stały krok symulacji. Scena jest zmieniana w miejscu, żeby nie tworzyć obiektów w każdej klatce.
 */
export const stepScene = (scene: Scene): void => {
  scene.time += STEP;
  const left = Math.max(0, 1 - scene.time / DURATION);
  const { bodies, radius } = scene;

  for (const body of bodies) {
    body.x += body.vx * STEP;
    body.y += body.vy * STEP;
    body.vx *= 0.955;
    body.vy *= 0.955;
    body.rot = multiply(axisAngle(body.axis, body.turns * left ** 3), body.final);
    body.lift = Math.abs(Math.sin(scene.time * 9)) * left ** 2;
  }
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        collide(bodies[i] as Body, bodies[j] as Body, radius * 0.95);
      }
    }
    for (const body of bodies) bounce(body, scene);
  }
};

export const resizeScene = (scene: Scene, width: number, height: number): void => {
  const sx = scene.width ? width / scene.width : 1;
  const sy = scene.height ? height / scene.height : 1;
  for (const body of scene.bodies) {
    body.x *= sx;
    body.y *= sy;
  }
  scene.width = width;
  scene.height = height;
};

/** Indeks ścianki z napisem zwróconej najbardziej do widza */
export const topFace = ({ shape, rot }: Body): number => {
  const facing = shape.numbered.map((face) => apply(rot, face.n)[2]);
  return facing.indexOf(Math.max(...facing));
};
