import { divisionContains, type AdministrativeDivision } from './administrativeDivisions';

type Point = readonly number[];
const MIN_VISIBLE_SHARE = 0.6;

function cross(a: Point, b: Point, p: Point) {
  return (b[0]! - a[0]!) * (p[1]! - a[1]!) - (b[1]! - a[1]!) * (p[0]! - a[0]!);
}

function signedArea(ring: readonly Point[]) {
  const origin = ring[0];
  if (!origin) return 0;
  let area = 0;
  for (let i = 1; i < ring.length - 1; i++) area += cross(origin, ring[i]!, ring[i + 1]!);
  return area / 2;
}

/** 用视域的四条地面边逐条裁剪行政区环，保留凹形和内环的实际面积。 */
function clippedArea(ring: Point[], viewport: Point[], orientation: number) {
  let points = ring;
  for (const [i, a] of viewport.entries()) {
    if (!points.length) break;
    const b = viewport[(i + 1) % viewport.length]!;
    const input = points;
    points = [];
    let previous = input[input.length - 1]!;
    let previousSide = orientation * cross(a, b, previous);
    for (const point of input) {
      const side = orientation * cross(a, b, point);
      if ((previousSide >= 0) !== (side >= 0)) {
        const t = previousSide / (previousSide - side);
        points.push([previous[0]! + t * (point[0]! - previous[0]!), previous[1]! + t * (point[1]! - previous[1]!)]);
      }
      if (side >= 0) points.push(point);
      previous = point;
      previousSide = side;
    }
  }
  return Math.abs(signedArea(points));
}

/** 仅选择至少六成面积可见的一个镇街，优先选中地图区域中心所在镇街。 */
export function findVisibleTownship(divisions: AdministrativeDivision[], viewport: Point[], center: [number, number]) {
  const orientation = Math.sign(signedArea(viewport));
  if (!orientation) return undefined;
  const xs = viewport.map(point => point[0]!);
  const ys = viewport.map(point => point[1]!);
  const west = Math.min(...xs), east = Math.max(...xs), south = Math.min(...ys), north = Math.max(...ys);
  const centered = divisions.find(division => divisionContains(division, ...center));
  let best: AdministrativeDivision | undefined;
  let bestArea = 0;
  for (const division of centered ? [centered] : divisions) {
    const [w, s, e, n] = division.bbox;
    if (w >= east || e <= west || s >= north || n <= south) continue;
    let total = 0;
    let visible = 0;
    for (const rings of division.polygons) {
      for (const [i, ring] of rings.entries()) {
        const sign = i === 0 ? 1 : -1;
        total += sign * Math.abs(signedArea(ring));
        visible += sign * clippedArea(ring, viewport, orientation);
      }
    }
    if (total <= 0 || visible < total * MIN_VISIBLE_SHARE) continue;
    if (visible > bestArea) {
      best = division;
      bestArea = visible;
    }
  }
  return best;
}
