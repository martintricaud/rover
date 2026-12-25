/**
 * The scanner of the 2017 sketch: at the cursor, 11 pixels on the line perpendicular to the path, the
 * cursor's pixel in the middle and 5 on each side. Each pixel's grey level sets one pitch.
 */
import { GRAY8, intBufferFromImage } from '@thi.ng/pixel'
import type { IntBuffer } from '@thi.ng/pixel'
import type { Pt } from 'olduvai'

export const SAMPLES = 11

/** What the scanner reads of an image: a grey level from 0 to 255 per pixel, and 0 outside the image. */
export type Grey = Pick<IntBuffer, 'getAt'>

/** Converted once, when the image loads. */
export const greyOf = (image: HTMLImageElement, width: number, height: number): IntBuffer =>
  intBufferFromImage(image, GRAY8, width, height)

/** The pixels under the scanner, one pixel apart, from one side of the path to the other. */
export const scanLine = (at: Pt, tangent: Pt): readonly Pt[] => {
  const across = Math.atan2(tangent.y, tangent.x) - Math.PI / 2
  const dx = Math.cos(across)
  const dy = Math.sin(across)
  const half = (SAMPLES - 1) / 2
  return Array.from({ length: SAMPLES }, (_, i) => ({
    x: Math.floor(at.x + dx * (i - half)),
    y: Math.floor(at.y + dy * (i - half)),
  }))
}

export const greyLevels = (image: Grey, at: Pt, tangent: Pt): readonly number[] =>
  scanLine(at, tangent).map(({ x, y }) => image.getAt(x, y))

/** Black gives `min` and white gives `max`, in whole MIDI notes, rounded down as in 2017. */
export const pitchOf = (grey: number, min: number, max: number): number => Math.trunc(min + (grey / 255) * (max - min))

export const pitches = (image: Grey, at: Pt, tangent: Pt, min: number, max: number): readonly number[] =>
  greyLevels(image, at, tangent).map((grey) => pitchOf(grey, min, max))
