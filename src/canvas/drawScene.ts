import { apply, dot, type Face, norm, type Vec } from "@/lib/geometry";
import { type Body, isSettled, type Scene } from "@/lib/scene";
import { shade, type Theme } from "@/lib/themes";

const LIGHT = norm([-0.45, 0.6, 0.66]);

type View = { ctx: CanvasRenderingContext2D; dpr: number; scene: Scene; theme: Theme };

const drawShadowAndGlow = ({ ctx, scene: { radius }, theme }: View, body: Body, settled: boolean) => {
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  const x = body.x + body.lift * radius;
  ctx.ellipse(x, body.y + radius * (0.35 + body.lift), radius * 0.9, radius * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!settled || !body.glow) return;
  const color = theme[body.glow].join(",");
  const halo = ctx.createRadialGradient(body.x, body.y, radius * 0.5, body.x, body.y, radius * 1.8);
  halo.addColorStop(0, `rgba(${color},0.8)`);
  halo.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(body.x - radius * 2, body.y - radius * 2, radius * 4, radius * 4);
};

const drawDie = (view: View, body: Body) => {
  const { ctx, dpr, scene, theme } = view;
  const { radius } = scene;
  const settled = isSettled(scene);
  const size = radius * body.shape.size * (1 + body.lift * 0.35);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = settled && body.dropped ? 0.35 : 1;
  drawShadowAndGlow(view, body, settled);

  const y = body.y - body.lift * radius * 0.6;
  const project = (p: Vec): [number, number] => {
    const [px, py] = apply(body.rot, p);
    return [body.x + px * size, y - py * size];
  };
  const visible = body.shape.faces
    .map((face): { face: Face; n: Vec } => ({ face, n: apply(body.rot, face.n) }))
    .filter(({ n }) => n[2] > 0.01)
    .sort((a, b) => a.n[2] - b.n[2]);

  for (const { face, n } of visible) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath();
    face.points.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](...project(p)));
    ctx.closePath();
    ctx.fillStyle = shade(theme.dice[body.sides], 0.45 + 0.85 * Math.max(0, dot(n, LIGHT)));
    ctx.fill();
    ctx.strokeStyle = theme.edge;
    ctx.lineWidth = 1;
    ctx.stroke();

    const label = body.labels[body.shape.numbered.indexOf(face)];
    if (label === undefined) continue;
    // Napisy są najdroższe w rysowaniu, więc przy wielu kościach w locie zostają tylko te od przodu
    if (!settled && scene.bodies.length > 12 && n[2] < 0.75) continue;

    const right = apply(body.rot, face.right);
    const up = apply(body.rot, face.up);
    const [cx, cy] = project(face.center);
    const k = ((face.inner * size * body.shape.text) / 20) * dpr;
    ctx.setTransform(right[0] * k, -right[1] * k, -up[0] * k, up[1] * k, cx * dpr, cy * dpr);
    ctx.font = `800 ${label.length > 1 ? 19 : 24}px Manrope, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = theme.label;
    ctx.fillText(label, 0, 1);
    // Kreska odróżnia 6 od 9
    if ((label === "6" || label === "9") && body.labels.length > 8) ctx.fillRect(-7, 12, 14, 2.5);
  }
  ctx.globalAlpha = 1;
};

export const drawScene = (ctx: CanvasRenderingContext2D, dpr: number, scene: Scene, theme: Theme): void => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const view = { ctx, dpr, scene, theme };
  [...scene.bodies].sort((a, b) => a.y - b.y).forEach((body) => drawDie(view, body));
};
