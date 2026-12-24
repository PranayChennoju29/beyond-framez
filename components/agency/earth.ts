import land from "./land.json";

// Natural Earth 1:110m land polygons, sampled at 1.25° latitude intervals.
// Each row contains pairs of land boundaries in tenths of a degree longitude.
// https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/
const turn = 2 * Math.PI;
const pitch = 0.32;
const cosTilt = Math.cos(pitch);
const sinTilt = Math.sin(pitch);

function spherePoint(latitude: number, longitude: number) {
  const r = Math.cos(latitude);
  return [r * Math.sin(longitude), Math.sin(latitude), r * Math.cos(longitude)];
}

// Keep the spacing between dots even as the parallels shrink towards the poles.
const points = land.flatMap((bounds, row) => {
  const latitude = ((row + .5) / land.length - .5) * Math.PI;
  const count = Math.round(land.length * 2 * Math.cos(latitude));
  const dots = [];
  for (let i = 0; i < bounds.length; i += 2) {
    const start = Math.ceil(bounds[i] * count / 3600);
    const end = Math.ceil(bounds[i + 1] * count / 3600);
    for (let j = start; j < end; j++) dots.push(spherePoint(latitude, turn * j / count));
  }
  return dots;
});

const meridians = Array.from({ length: 24 }, (_, i) =>
  Array.from({ length: 81 }, (_, j) => spherePoint((j / 80 - .5) * Math.PI, i * turn / 24)));
const parallels = Array.from({ length: 11 }, (_, i) =>
  Array.from({ length: 161 }, (_, j) => spherePoint((i - 5) * turn / 24, j * turn / 160)));

export function drawEarth(ctx: CanvasRenderingContext2D, rotation: number) {
  const radius = ctx.canvas.width / 2;
  const sin = Math.sin(rotation);
  const cos = Math.cos(rotation);
  ctx.clearRect(0, 0, radius * 2, radius * 2);
  ctx.save();
  ctx.translate(radius, radius);
  ctx.rotate(-.15);
  ctx.scale(radius * .995, -radius * .995);

  // Orthographic projection. Hide line segments and points on the far side.
  ctx.beginPath();
  for (const line of [...meridians, ...parallels]) {
    let visible = false;
    for (const [x, y, z] of line) {
      const depth = z * cos - x * sin;
      if (depth * cosTilt + y * sinTilt <= 0) {
        visible = false;
        continue;
      }
      const u = x * cos + z * sin;
      const v = y * cosTilt - depth * sinTilt;
      if (visible) ctx.lineTo(u, v);
      else ctx.moveTo(u, v);
      visible = true;
    }
  }
  ctx.strokeStyle = "rgba(255,92,92,.25)";
  ctx.lineWidth = .0027;
  ctx.stroke();

  const light = ctx.createLinearGradient(-.6, 1, .8, -.8);
  light.addColorStop(0, "#ffe7dd");
  light.addColorStop(.28, "#ff7970");
  light.addColorStop(.55, "#ff353b");
  light.addColorStop(1, "#a00e19");
  ctx.fillStyle = light;
  ctx.beginPath();
  for (const [x, y, z] of points) {
    const depth = z * cos - x * sin;
    const front = depth * cosTilt + y * sinTilt;
    if (front <= 0) continue;
    const u = x * cos + z * sin;
    const v = y * cosTilt - depth * sinTilt;
    const size = .0026 + .0034 * Math.sqrt(front);
    ctx.moveTo(u + size, v);
    ctx.arc(u, v, size, 0, turn);
  }
  ctx.fill();
  ctx.restore();
}
