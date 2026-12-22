/**
 * The path of the 2017 sketch: a chain of cubic Bezier segments built from the points a user drags.
 * Each side of the polygon of points holds two control points, at a third and two thirds of its length.
 * A segment joins at the midpoint of the two control points around a point, so the path is smooth there.
 * An open path starts at the first point and ends at the last; a closed path also uses the side from the
 * last point back to the first.
 */
import type { Pt } from 'oldowan'

/** Start, first control, second control, end. */
export type Segment = readonly [Pt, Pt, Pt, Pt]

const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

/** The segments through `points`: one fewer than the points when open, as many when closed. */
export const segments = (points: readonly Pt[], closed: boolean): readonly Segment[] => {
  const n = points.length
  if (n < 2) return []
  const sides = closed ? n : n - 1
  const controls = Array.from({ length: sides }, (_, i) => {
    const a = points[i]
    const b = points[(i + 1) % n]
    return [lerp(a, b, 1 / 3), lerp(a, b, 2 / 3)] as const
  })
  // The joint between side i - 1 and side i.
  const joint = (i: number): Pt => lerp(controls[(i - 1 + sides) % sides][1], controls[i % sides][0], 0.5)
  const start = (i: number): Pt => (closed || i > 0 ? joint(i) : points[0])
  const end = (i: number): Pt => (closed || i < sides - 1 ? joint(i + 1) : points[n - 1])
  return controls.map(([c1, c2], i): Segment => [start(i), c1, c2, end(i)])
}

/** The point of the segment at `t` in [0, 1]. */
export const pointAt = ([p0, p1, p2, p3]: Segment, t: number): Pt => {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y }
}

/** The derivative of the segment at `t` in [0, 1]: its direction, not normalised. */
export const tangentAt = ([p0, p1, p2, p3]: Segment, t: number): Pt => {
  const u = 1 - t
  const a = 3 * u * u
  const b = 6 * u * t
  const c = 3 * t * t
  return {
    x: a * (p1.x - p0.x) + b * (p2.x - p1.x) + c * (p3.x - p2.x),
    y: a * (p1.y - p0.y) + b * (p2.y - p1.y) + c * (p3.y - p2.y),
  }
}

/**
 * The point and the tangent at `position`, counted in segments from the start of the path: 1.5 is the
 * middle of the second segment. The position wraps around, so the cursor loops over the path.
 */
export const along = (path: readonly Segment[], position: number): { readonly point: Pt; readonly tangent: Pt } => {
  if (path.length === 0) return { point: { x: 0, y: 0 }, tangent: { x: 0, y: 0 } }
  const wrapped = ((position % path.length) + path.length) % path.length
  const index = Math.min(Math.floor(wrapped), path.length - 1)
  const t = wrapped - index
  return { point: pointAt(path[index], t), tangent: tangentAt(path[index], t) }
}
