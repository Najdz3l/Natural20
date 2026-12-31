export type Vec = [number, number, number];
export type Matrix = [Vec, Vec, Vec];

export type Face = {
  n: Vec;
  center: Vec;
  points: Vec[];
  /** Kierunek "góry" i "prawej" napisu */
  up: Vec;
  right: Vec;
  /** Promień koła wpisanego w ścianę */
  inner: number;
};

export type Shape = {
  faces: Face[];
  /** Ścianki z napisami, w kolejności wartości */
  numbered: Face[];
  size: number;
  text: number;
  tilt: number;
};

export type ShapeId = "coin" | 4 | 6 | 8 | 10 | 12 | 20;

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const scale = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s];
const length = (a: Vec): number => Math.hypot(...a);
export const norm = (a: Vec): Vec => scale(a, 1 / length(a));
const mean = (points: Vec[]): Vec =>
  scale(
    points.reduce<Vec>((sum, p) => [sum[0] + p[0], sum[1] + p[1], sum[2] + p[2]], [0, 0, 0]),
    1 / points.length,
  );

export const apply = (m: Matrix, v: Vec): Vec => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];

export const multiply = (a: Matrix, b: Matrix): Matrix => {
  const row = (r: Vec): Vec => [
    r[0] * b[0][0] + r[1] * b[1][0] + r[2] * b[2][0],
    r[0] * b[0][1] + r[1] * b[1][1] + r[2] * b[2][1],
    r[0] * b[0][2] + r[1] * b[1][2] + r[2] * b[2][2],
  ];
  return [row(a[0]), row(a[1]), row(a[2])];
};

export const axisAngle = ([x, y, z]: Vec, angle: number): Matrix => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  return [
    [c + x * x * k, x * y * k - z * s, x * z * k + y * s],
    [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
    [z * x * k - y * s, z * y * k + x * s, c + z * z * k],
  ];
};

const makeFace = (n: Vec, points: Vec[], up: Vec, center: Vec): Face => {
  const inner = Math.min(
    ...points.map((p, i) => length(sub(mean([p, points[(i + 1) % points.length] as Vec]), center))),
  );
  return { n, center, points, up, right: cross(up, n), inner };
};

// Ściany bryły wypukłej: płaszczyzny, po których jednej stronie leżą wszystkie wierzchołki
const hull = (raw: Vec[], upOf: (points: Vec[], center: Vec) => Vec): Face[] => {
  const radius = Math.max(...raw.map(length));
  const points = raw.map((p) => scale(p, 1 / radius));
  const faces: Face[] = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      for (let k = j + 1; k < points.length; k++) {
        const a = points[i] as Vec;
        let n = norm(cross(sub(points[j] as Vec, a), sub(points[k] as Vec, a)));
        let d = dot(n, a);
        if (d < 0) {
          n = scale(n, -1);
          d = -d;
        }
        if (faces.some((face) => dot(face.n, n) > 0.9999)) continue;
        if (points.some((p) => dot(n, p) > d + 1e-6)) continue;

        const on = points.filter((p) => Math.abs(dot(n, p) - d) < 1e-6);
        const center = mean(on);
        const x = norm(sub(on[0] as Vec, center));
        const y = cross(n, x);
        const angle = (p: Vec) => Math.atan2(dot(sub(p, center), y), dot(sub(p, center), x));
        on.sort((first, second) => angle(first) - angle(second));
        faces.push(makeFace(n, on, norm(sub(upOf(on, center), center)), center));
      }
    }
  }
  return faces;
};

const farthest = (points: Vec[], center: Vec): Vec =>
  points.reduce((best, p) => (length(sub(p, center)) > length(sub(best, center)) ? p : best));
const edgeMiddle = (points: Vec[]): Vec => mean(points.slice(0, 2));
// Na d10 góra napisu wskazuje wierzchołek bryły
const apexOf = (points: Vec[]): Vec => points.find((p) => Math.abs(p[2]) > 0.5) as Vec;

// Przeciwległe ściany sumują się do liczby ścian + 1, jak na prawdziwych kościach
const pairOpposites = (faces: Face[]): Face[] => {
  const ordered = new Array<Face>(faces.length);
  const left = [...faces];
  for (let i = 0; left.length; i++) {
    const face = left.shift() as Face;
    const at = left.findIndex((other) => dot(other.n, face.n) < -0.999);
    ordered[i] = face;
    if (at >= 0) ordered[faces.length - 1 - i] = left.splice(at, 1)[0] as Face;
  }
  return ordered;
};

const solid = (faces: Face[], size: number, text: number, tilt = 0.22): Shape => {
  const ordered = pairOpposites(faces);
  return { faces: ordered, numbered: ordered, size, text, tilt };
};

const buildShapes = (): Record<ShapeId, Shape> => {
  const phi = (1 + Math.sqrt(5)) / 2;
  const signs = [-1, 1];
  const tetra: Vec[] = [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ];
  const cube = signs.flatMap((x) => signs.flatMap((y) => signs.map((z): Vec => [x, y, z])));
  const octa: Vec[] = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  const dodeca: Vec[] = [
    ...cube,
    ...signs.flatMap((a) =>
      signs.flatMap((b): Vec[] => [
        [0, a / phi, b * phi],
        [a / phi, b * phi, 0],
        [a * phi, 0, b / phi],
      ]),
    ),
  ];
  const icosa = signs.flatMap((a) =>
    signs.flatMap((b): Vec[] => [
      [0, a, b * phi],
      [a, b * phi, 0],
      [a * phi, 0, b],
    ]),
  );

  const c = Math.cos(Math.PI / 5);
  const z = 0.105;
  const apex = (z * (1 + c)) / (1 - c);
  const trapezo: Vec[] = [
    [0, 0, apex],
    [0, 0, -apex],
    ...Array.from({ length: 10 }, (_, i): Vec => {
      const a = (i * Math.PI) / 5;
      return [Math.cos(a), Math.sin(a), i % 2 ? -z : z];
    }),
  ];
  const disc = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).flatMap((a): Vec[] => [
    [Math.cos(a), Math.sin(a), 0.16],
    [Math.cos(a), Math.sin(a), -0.16],
  ]);
  const coin = hull(disc, farthest);

  return {
    coin: {
      faces: coin,
      numbered: coin.filter((face) => Math.abs(face.n[2]) > 0.9),
      size: 0.95,
      text: 0.8,
      tilt: 0.22,
    },
    4: solid(hull(tetra, farthest), 1.3, 0.95, 0.68),
    6: solid(hull(cube, edgeMiddle), 1.12, 1.1),
    8: solid(hull(octa, farthest), 1.15, 1),
    10: solid(hull(trapezo, apexOf), 1.1, 1),
    12: solid(hull(dodeca, farthest), 1.05, 0.95),
    20: solid(hull(icosa, farthest), 1.12, 1.05),
  };
};

export const SHAPES = buildShapes();
