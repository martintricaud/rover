import { describe, expect, it } from 'vitest'
import { along, pointAt, segments, tangentAt } from './bezier'
import type { Segment } from './bezier'

// The starting points of the 2017 sketch, on its 800 by 698 canvas.
const POINTS = [
  { x: 240, y: 594 },
  { x: 80, y: 264 },
  { x: 320, y: 66 },
  { x: 720, y: 330 },
  { x: 640, y: 528 },
]

const close = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  expect(a.x).toBeCloseTo(b.x, 9)
  expect(a.y).toBeCloseTo(b.y, 9)
}

/** Whether two vectors point the same way. */
const sameDirection = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  expect(a.x * b.y - a.y * b.x).toBeCloseTo(0, 6)
  expect(a.x * b.x + a.y * b.y).toBeGreaterThan(0)
}

describe('segments', () => {
  it('has one segment per side of the polygon: 4 when open, 5 when closed', () => {
    expect(segments(POINTS, false)).toHaveLength(4)
    expect(segments(POINTS, true)).toHaveLength(5)
  })

  it('has no segment for fewer than two points', () => {
    expect(segments([], false)).toEqual([])
    expect(segments([POINTS[0]], true)).toEqual([])
  })

  it('starts at the first point and ends at the last when open', () => {
    const path = segments(POINTS, false)
    close(path[0][0], POINTS[0])
    close(path[path.length - 1][3], POINTS[4])
  })

  it('ends where it starts when closed', () => {
    const path = segments(POINTS, true)
    close(path[path.length - 1][3], path[0][0])
  })

  it('places the controls of a side at a third and two thirds of it', () => {
    const [, c1, c2] = segments(POINTS, false)[0]
    close(c1, { x: 240 - 160 / 3, y: 594 - 330 / 3 })
    close(c2, { x: 240 - 320 / 3, y: 594 - 660 / 3 })
  })

  it('joins each segment to the next with no gap and no turn', () => {
    for (const closed of [false, true]) {
      const path = segments(POINTS, closed)
      const joints = closed ? path.length : path.length - 1
      for (let i = 0; i < joints; i++) {
        const before = path[i]
        const after = path[(i + 1) % path.length]
        close(before[3], after[0])
        sameDirection(tangentAt(before, 1), tangentAt(after, 0))
      }
    }
  })
})

describe('pointAt and tangentAt', () => {
  const straight: Segment = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 },
    { x: 3, y: 0 },
  ]

  it('gives the ends of the segment at 0 and 1', () => {
    close(pointAt(straight, 0), { x: 0, y: 0 })
    close(pointAt(straight, 1), { x: 3, y: 0 })
  })

  it('moves at constant speed along a segment whose controls are evenly spaced on a line', () => {
    close(pointAt(straight, 0.5), { x: 1.5, y: 0 })
    close(tangentAt(straight, 0.2), { x: 3, y: 0 })
    close(tangentAt(straight, 0.9), { x: 3, y: 0 })
  })

  it('points the tangent at the ends towards the neighbouring control', () => {
    const bent: Segment = [
      { x: 0, y: 0 },
      { x: 0, y: 2 },
      { x: 4, y: 2 },
      { x: 4, y: 0 },
    ]
    close(tangentAt(bent, 0), { x: 0, y: 6 })
    close(tangentAt(bent, 1), { x: 0, y: -6 })
  })
})

describe('along', () => {
  const path = segments(POINTS, false)

  it('counts the position in segments', () => {
    close(along(path, 1.5).point, pointAt(path[1], 0.5))
    close(along(path, 2).point, pointAt(path[2], 0))
    close(along(path, 0.25).tangent, tangentAt(path[0], 0.25))
  })

  it('wraps around after the last segment and before the first', () => {
    close(along(path, 4.5).point, along(path, 0.5).point)
    close(along(path, -0.5).point, along(path, 3.5).point)
  })

  it('gives the origin for an empty path', () => {
    expect(along([], 1)).toEqual({ point: { x: 0, y: 0 }, tangent: { x: 0, y: 0 } })
  })
})
