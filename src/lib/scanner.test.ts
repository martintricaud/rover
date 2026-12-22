import { GRAY8, intBuffer } from '@thi.ng/pixel'
import { describe, expect, it } from 'vitest'
import { SAMPLES, greyLevels, pitchOf, pitches, scanLine } from './scanner'

/** A 20 by 20 GRAY8 image whose grey level is 10 times the column, capped at 255. */
const columns = () => {
  const image = intBuffer(20, 20, GRAY8)
  for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) image.setAt(x, y, Math.min(255, 10 * x))
  return image
}

describe('scanLine', () => {
  it('lays 11 pixels across a horizontal path, centred on the cursor', () => {
    const line = scanLine({ x: 10, y: 10 }, { x: 1, y: 0 })
    expect(line).toHaveLength(SAMPLES)
    expect(line.map(({ x }) => x)).toEqual(Array(11).fill(10))
    expect(line.map(({ y }) => y)).toEqual([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5])
  })

  it('lays them along a row across a vertical path', () => {
    const line = scanLine({ x: 10, y: 10 }, { x: 0, y: 1 })
    expect(line.map(({ x }) => x)).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])
    expect(line.map(({ y }) => y)).toEqual(Array(11).fill(10))
  })

  it('ignores the length of the tangent', () => {
    expect(scanLine({ x: 10, y: 10 }, { x: 0, y: 40 })).toEqual(scanLine({ x: 10, y: 10 }, { x: 0, y: 1 }))
  })
})

describe('greyLevels', () => {
  it('reads the grey level of each pixel of the line', () => {
    expect(greyLevels(columns(), { x: 10, y: 10 }, { x: 0, y: 1 })).toEqual([
      50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150,
    ])
  })

  it('reads 0 outside the image', () => {
    const levels = greyLevels(columns(), { x: 2, y: 10 }, { x: 0, y: 1 })
    expect(levels.slice(0, 3)).toEqual([0, 0, 0])
    expect(levels.slice(3, 6)).toEqual([0, 10, 20])
  })
})

describe('pitchOf', () => {
  it('gives the minimum for black and the maximum for white', () => {
    expect(pitchOf(0, 52, 75)).toBe(52)
    expect(pitchOf(255, 52, 75)).toBe(75)
  })

  it('rounds down to a whole note', () => {
    expect(pitchOf(128, 52, 75)).toBe(63)
    expect(pitchOf(254, 52, 75)).toBe(74)
  })
})

describe('pitches', () => {
  it('maps each grey level of the line to a pitch between the minimum and the maximum', () => {
    const found = pitches(columns(), { x: 10, y: 10 }, { x: 0, y: 1 }, 52, 75)
    expect(found).toHaveLength(SAMPLES)
    expect(found).toEqual([50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150].map((grey) => pitchOf(grey, 52, 75)))
    expect(found.every((pitch) => pitch >= 52 && pitch <= 75)).toBe(true)
  })
})
