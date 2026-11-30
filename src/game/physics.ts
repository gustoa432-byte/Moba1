import type { Vec2, WallRect } from './types';

export function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

export function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function normalize(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: x / len, y: y / len };
}

export function pointInRect(x: number, y: number, r: WallRect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/**
 * Resolves a moving circle against all axis-aligned rectangular walls cleanly
 * using nearest-point clamping so corners feel smooth and never snag.
 */
export function resolveCircleWalls(
  x: number,
  y: number,
  radius: number,
  walls: readonly WallRect[],
): { x: number; y: number; collided: boolean } {
  let rx = x;
  let ry = y;
  let collided = false;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      const closestX = clamp(rx, w.x, w.x + w.w);
      const closestY = clamp(ry, w.y, w.y + w.h);
      const dx = rx - closestX;
      const dy = ry - closestY;
      const dSq = dx * dx + dy * dy;

      if (dSq < radius * radius) {
        collided = true;
        if (dSq > 1e-6) {
          const d = Math.sqrt(dSq);
          const push = radius - d;
          rx += (dx / d) * push;
          ry += (dy / d) * push;
        } else {
          // Center is inside rect: push out along shallowest axis
          const leftPen = rx - w.x;
          const rightPen = w.x + w.w - rx;
          const topPen = ry - w.y;
          const bottomPen = w.y + w.h - ry;
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) rx = w.x - radius;
          else if (minPen === rightPen) rx = w.x + w.w + radius;
          else if (minPen === topPen) ry = w.y - radius;
          else ry = w.y + w.h + radius;
        }
      }
    }
  }

  return { x: rx, y: ry, collided };
}

export interface RayWallHit {
  t: number;
  x: number;
  y: number;
  normalX: number;
  normalY: number;
  wall: WallRect;
}

/**
 * Slab raycast from (ox, oy) along unit direction (dx, dy) up to maxDist
 * against an optional inflated wall set.
 */
export function raycastWalls(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  maxDist: number,
  walls: readonly WallRect[],
  pad = 0,
): RayWallHit | null {
  let closest: RayWallHit | null = null;
  let bestT = maxDist;

  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    const minX = w.x - pad;
    const maxX = w.x + w.w + pad;
    const minY = w.y - pad;
    const maxY = w.y + w.h + pad;

    let tmin = -Infinity;
    let tmax = Infinity;
    let nx = 0;
    let ny = 0;

    if (Math.abs(dx) < 1e-8) {
      if (ox < minX || ox > maxX) continue;
    } else {
      const invD = 1 / dx;
      let t1 = (minX - ox) * invD;
      let t2 = (maxX - ox) * invD;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        nx = s;
        ny = 0;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }

    if (Math.abs(dy) < 1e-8) {
      if (oy < minY || oy > maxY) continue;
    } else {
      const invD = 1 / dy;
      let t1 = (minY - oy) * invD;
      let t2 = (maxY - oy) * invD;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        nx = 0;
        ny = s;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }

    if (tmin >= 0 && tmin <= bestT) {
      bestT = tmin;
      closest = {
        t: tmin,
        x: ox + dx * tmin,
        y: oy + dy * tmin,
        normalX: nx,
        normalY: ny,
        wall: w,
      };
    }
  }

  return closest;
}

export interface HookPreviewPath {
  points: Vec2[];
  bounced: boolean;
  bouncePoint: Vec2 | null;
}

/**
 * Computes exact 1-bounce bank-shot preview path for Samy's velvet rope hook
 * so players can line up ricochet grabs around the lobby columns.
 */
export function computeHookPreview(
  startX: number,
  startY: number,
  aimX: number,
  aimY: number,
  maxDist: number,
  walls: readonly WallRect[],
): HookPreviewPath {
  const dir = normalize(aimX - startX, aimY - startY);
  const firstHit = raycastWalls(startX, startY, dir.x, dir.y, maxDist, walls, 4);

  if (!firstHit) {
    return {
      points: [
        { x: startX, y: startY },
        { x: startX + dir.x * maxDist, y: startY + dir.y * maxDist },
      ],
      bounced: false,
      bouncePoint: null,
    };
  }

  const remaining = Math.max(0, maxDist - firstHit.t);
  const dot = dir.x * firstHit.normalX + dir.y * firstHit.normalY;
  const rdx = dir.x - 2 * dot * firstHit.normalX;
  const rdy = dir.y - 2 * dot * firstHit.normalY;

  const bounceOriginX = firstHit.x + firstHit.normalX * 2;
  const bounceOriginY = firstHit.y + firstHit.normalY * 2;

  const secondHit =
    remaining > 2
      ? raycastWalls(bounceOriginX, bounceOriginY, rdx, rdy, remaining, walls, 4)
      : null;

  const endPoint = secondHit
    ? { x: secondHit.x, y: secondHit.y }
    : { x: bounceOriginX + rdx * remaining, y: bounceOriginY + rdy * remaining };

  return {
    points: [
      { x: startX, y: startY },
      { x: firstHit.x, y: firstHit.y },
      endPoint,
    ],
    bounced: true,
    bouncePoint: { x: firstHit.x, y: firstHit.y },
  };
}

export function hasLineOfSight(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  walls: readonly WallRect[],
): boolean {
  const d = dist(ax, ay, bx, by);
  if (d < 1) return true;
  const dir = normalize(bx - ax, by - ay);
  const hit = raycastWalls(ax, ay, dir.x, dir.y, d, walls, 0);
  return hit === null;
}
