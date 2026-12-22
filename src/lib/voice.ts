/**
 * The voice of the 2017 patch: one sine oscillator per pixel under the scanner, each playing the pitch
 * of its pixel. The patch summed the 11 oscillators into the output with a master gain of 1.
 */
import { getDestination, mtof, Oscillator, start } from 'tone'
import type { Unit } from 'tone'
import { SAMPLES } from './scanner'

/** In decibels: at this gain, the 11 oscillators sum to at most the full scale, so a master of 0 dB cannot clip. */
const GAIN = -20 * Math.log10(SAMPLES)
/** In seconds: how long a change of pitch glides, so that no frequency jumps and clicks. */
const GLIDE = 0.05
/** In seconds: how long the sound takes to fade in or out, and to follow the master volume. */
const FADE = 0.1

export type Voice = {
  /** Glides each oscillator to the frequency of its pitch, in MIDI notes. */
  readonly play: (pitches: readonly number[]) => void
  /** Fades the sound in or out. */
  readonly hear: (on: boolean) => void
  /** Sets the master volume, in decibels. */
  readonly master: (decibels: number) => void
}

/** `mtof` takes whole MIDI notes from 0 to 127. */
const midiNote = (pitch: number): Unit.MidiNote => Math.min(127, Math.max(0, Math.round(pitch))) as Unit.MidiNote

/**
 * Starts the audio context and the oscillators, silent. Browsers block audio until a user gesture, so this
 * must be called from the handler of one: the oscillators are created before the first `await`.
 */
export const startVoice = async (): Promise<Voice> => {
  const oscillators = Array.from({ length: SAMPLES }, () => {
    const oscillator = new Oscillator(440, 'sine').toDestination()
    oscillator.volume.value = -Infinity
    return oscillator.start()
  })
  await start()
  const playing: (number | undefined)[] = oscillators.map(() => undefined)
  return {
    play: (pitches) =>
      oscillators.forEach((oscillator, i) => {
        const pitch = pitches[i]
        if (pitch === undefined || pitch === playing[i]) return
        const frequency = mtof(midiNote(pitch))
        // The first pitch is set at once: there is nothing to glide from.
        if (playing[i] === undefined) oscillator.frequency.value = frequency
        else oscillator.frequency.rampTo(frequency, GLIDE)
        playing[i] = pitch
      }),
    hear: (on) => {
      for (const oscillator of oscillators) oscillator.volume.rampTo(on ? GAIN : -Infinity, FADE)
    },
    master: (decibels) => {
      getDestination().volume.rampTo(decibels, FADE)
    },
  }
}
