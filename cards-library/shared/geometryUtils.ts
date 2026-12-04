import * as THREE from 'three';
import type { PathToken, FootprintGraphic } from '../types/pcb';

export type Point2D = [number, number];
export type PointMapper = (x: number, y: number) => Point2D;

const DEG2RAD = Math.PI / 180;

/**
 * Tessellate an EasyEDA Pro ARC / CARC segment from (x1, y1) to (x2, y2)
 * with CCW sweep angle `sweepDeg` in Y-up coordinates.
 */
export function tessellateArc(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  sweepDeg: number,
  minSegments = 8
): Point2D[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy);
  if (d < 1e-6 || Math.abs(sweepDeg) < 0.01) {
    return [[x2, y2]];
  }

  const rad = sweepDeg * DEG2RAD;
  const halfTan = Math.tan(rad / 2);
  if (Math.abs(halfTan) < 1e-6) {
    return [[x2, y2]];
  }

  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const h = (d * 0.5) / halfTan;
  const nx = -dy / d;
  const ny = dx / d;
  const cx = mx + nx * h;
  const cy = my + ny * h;
  const radius = Math.hypot(x1 - cx, y1 - cy);
  const startAngle = Math.atan2(y1 - cy, x1 - cx);

  const steps = Math.max(minSegments, Math.ceil(Math.abs(sweepDeg) / 5));
  const pts: Point2D[] = [];
  for (let s = 1; s <= steps; s++) {
    const a = startAngle + (rad * s) / steps;
    pts.push([cx + radius * Math.cos(a), cy + radius * Math.sin(a)]);
  }
  return pts;
}

/**
 * Convert a rectangle ['R', x, y, w, h, rotDeg, cornerRadius] in PCB Y-up space
 * (top-left at (x, y), extending +w right and -h down, rotated CCW around (x, y))
 * into a closed array of 2D points.
 */
export function tessellateRect(
  x: number,
  y: number,
  w: number,
  h: number,
  rotDeg = 0,
  cornerRadius = 0
): Point2D[] {
  const r = Math.min(Math.max(0, cornerRadius), Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  const local: Point2D[] = [];

  if (r < 1e-4) {
    local.push([0, 0], [w, 0], [w, -h], [0, -h]);
  } else {
    const segs = 10;
    const corners: [number, number, number, number][] = [
      [w - r, -r, 0, Math.PI * 0.5], // top-right
      [r, -r, Math.PI * 0.5, Math.PI], // top-left
      [r, -h + r, Math.PI, Math.PI * 1.5], // bottom-left
      [w - r, -h + r, Math.PI * 1.5, Math.PI * 2], // bottom-right
    ];
    for (const [cx, cy, a0, a1] of corners) {
      for (let i = 0; i <= segs; i++) {
        const a = a0 + ((a1 - a0) * i) / segs;
        local.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      }
    }
  }

  const rad = rotDeg * DEG2RAD;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return local.map(([lx, ly]) => [
    x + lx * cos - ly * sin,
    y + lx * sin + ly * cos,
  ]);
}

/**
 * Trace a single EasyEDA Pro path array onto a Canvas2D context using `mapPt`.
 * Does NOT call beginPath() so multiple subpaths can be traced for evenodd fills.
 */
export function tracePathOnCanvas(
  ctx: CanvasRenderingContext2D,
  tokens: PathToken[],
  mapPt: PointMapper,
  closePolygon = false
): void {
  if (!tokens || tokens.length === 0) return;

  if (tokens[0] === 'R') {
    const x = tokens[1] as number;
    const y = tokens[2] as number;
    const w = tokens[3] as number;
    const h = tokens[4] as number;
    const rot = (tokens[5] as number) || 0;
    const rad = (tokens[6] as number) || 0;
    const pts = tessellateRect(x, y, w, h, rot, rad);
    if (pts.length === 0) return;
    const [sx, sy] = mapPt(pts[0][0], pts[0][1]);
    ctx.moveTo(sx, sy);
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = mapPt(pts[i][0], pts[i][1]);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }

  if (tokens[0] === 'CIRCLE') {
    const cx = tokens[1] as number;
    const cy = tokens[2] as number;
    const r = tokens[3] as number;
    const segs = 36;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const [px, py] = mapPt(cx + r * Math.cos(a), cy + r * Math.sin(a));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }

  let curX = tokens[0] as number;
  let curY = tokens[1] as number;
  const [mx, my] = mapPt(curX, curY);
  ctx.moveTo(mx, my);

  let i = 2;
  let cmd = 'L';
  while (i < tokens.length) {
    const tok = tokens[i];
    if (typeof tok === 'string') {
      cmd = tok;
      i += 1;
      continue;
    }

    if (cmd === 'L') {
      const nx = tokens[i] as number;
      const ny = tokens[i + 1] as number;
      const [px, py] = mapPt(nx, ny);
      ctx.lineTo(px, py);
      curX = nx;
      curY = ny;
      i += 2;
    } else if (cmd === 'ARC' || cmd === 'CARC') {
      const sweepDeg = tokens[i] as number;
      const nx = tokens[i + 1] as number;
      const ny = tokens[i + 2] as number;
      const pts = tessellateArc(curX, curY, nx, ny, sweepDeg);
      for (const [ax, ay] of pts) {
        const [px, py] = mapPt(ax, ay);
        ctx.lineTo(px, py);
      }
      curX = nx;
      curY = ny;
      i += 3;
    } else if (cmd === 'C') {
      const c1x = tokens[i] as number;
      const c1y = tokens[i + 1] as number;
      const c2x = tokens[i + 2] as number;
      const c2y = tokens[i + 3] as number;
      const nx = tokens[i + 4] as number;
      const ny = tokens[i + 5] as number;
      const [p1x, p1y] = mapPt(c1x, c1y);
      const [p2x, p2y] = mapPt(c2x, c2y);
      const [px, py] = mapPt(nx, ny);
      ctx.bezierCurveTo(p1x, p1y, p2x, p2y, px, py);
      curX = nx;
      curY = ny;
      i += 6;
    } else {
      i += 1;
    }
  }

  if (closePolygon) {
    ctx.closePath();
  }
}

/**
 * Compute axis-aligned bounding box [minX, minY, maxX, maxY] of footprint graphics.
 */
export function getGraphicsBounds(graphics: FootprintGraphic[]): [number, number, number, number] | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const pushPt = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  const scanPath = (arr: PathToken[]) => {
    if (!arr || arr.length === 0) return;
    if (arr[0] === 'R') {
      const pts = tessellateRect(
        arr[1] as number,
        arr[2] as number,
        arr[3] as number,
        arr[4] as number,
        (arr[5] as number) || 0,
        (arr[6] as number) || 0
      );
      pts.forEach(([x, y]) => pushPt(x, y));
      return;
    }
    if (arr[0] === 'CIRCLE') {
      const cx = arr[1] as number;
      const cy = arr[2] as number;
      const r = arr[3] as number;
      pushPt(cx - r, cy - r);
      pushPt(cx + r, cy + r);
      return;
    }
    let i = 0;
    let cmd = 'L';
    while (i < arr.length) {
      const tok = arr[i];
      if (typeof tok === 'string') {
        cmd = tok;
        i += 1;
        if (cmd === 'ARC' || cmd === 'CARC') {
          i += 1; // skip angle
        }
      } else {
        pushPt(arr[i] as number, arr[i + 1] as number);
        i += 2;
      }
    }
  };

  for (const g of graphics) {
    if (g.kind === 'POLY') scanPath(g.path);
    else g.paths.forEach(scanPath);
  }

  if (!Number.isFinite(minX)) return null;
  return [minX, minY, maxX, maxY];
}

/**
 * Create a Three.js rounded rectangle Shape centered at (0, 0).
 */
export function createRoundedBoardShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw, hh);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.absarc(hw - r, -hh + r, r, -Math.PI * 0.5, 0, false);
  shape.lineTo(hw, hh - r);
  shape.absarc(hw - r, hh - r, r, 0, Math.PI * 0.5, false);
  shape.lineTo(-hw + r, hh);
  shape.absarc(-hw + r, hh - r, r, Math.PI * 0.5, Math.PI, false);
  shape.lineTo(-hw, -hh + r);
  shape.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}
