<script lang="ts">
  import type { IntBuffer } from '@thi.ng/pixel'
  import { createHost, displace } from 'oldowan'
  import type { Placed, Pt } from 'oldowan'
  import { along, segments } from './lib/bezier'
  import type { Segment } from './lib/bezier'
  import { greyOf, pitches, scanLine } from './lib/scanner'
  import { startVoice } from './lib/voice'
  import type { Voice } from './lib/voice'

  // The canvas and the images of the 2017 sketch are 800 by 698 pixels.
  const WIDTH = 800
  const HEIGHT = 698
  /** How far from a point a press takes it, in pixels: the radius of the discs drawn at the points. */
  const RADIUS = 20
  const IMAGES = ['moonlanding2.jpg', 'moonlanding.jpg', 'NewWave.jpg', 'pixelart.png']

  const RED = 'rgb(186 45 50)'
  const YELLOW = 'rgb(247 220 89)'
  const BLUE = 'rgb(7 39 136)'
  const WHITE = 'rgb(254 254 246)'
  const ORANGE = 'rgb(255 102 0)'

  // The starting points of 2017, on a grid of tenths of the canvas above its 38 pixels of buttons.
  const dx = WIDTH / 10
  const dy = (HEIGHT - 38) / 10
  let points = $state<Pt[]>([
    { x: 3 * dx, y: 9 * dy },
    { x: dx, y: 4 * dy },
    { x: 4 * dx, y: dy },
    { x: 9 * dx, y: 5 * dy },
    { x: 8 * dx, y: 8 * dy },
  ])
  let closed = $state(false)
  /** In segments per second: 0.0006 per frame at 30 frames per second in 2017. */
  let speed = $state(0.018)
  let pitchMin = $state(52)
  let pitchMax = $state(75)
  let source = $state(IMAGES[0])
  let heard = $state<readonly number[]>([])
  /** In decibels: 0 is the master gain of 1 of the 2017 patch. */
  let volume = $state(0)
  let paused = $state(false)
  let voice = $state.raw<Voice>()
  let starting = false

  let canvas = $state<HTMLCanvasElement>()
  let image = $state.raw<HTMLImageElement>()
  let grey = $state.raw<IntBuffer>()

  const path = $derived(segments(points, closed))

  const clamp = (lo: number, hi: number, v: number): number => Math.min(hi, Math.max(lo, v))

  const host = createHost()
  const displacing = host.displacement('displace', displace, { radius: RADIUS })

  /** The positions are in pixels of the canvas, from its top left corner. */
  const placed: Placed = {
    position: (id) => {
      const point = points[Number(id)]
      return point && { x: point.x, y: point.y }
    },
    move: (id, to) => {
      const index = Number(id)
      if (points[index] === undefined) return
      points[index] = { x: clamp(0, WIDTH, to.x), y: clamp(0, HEIGHT, to.y) }
    },
  }

  $effect(() => {
    const shown = canvas
    if (shown === undefined) return
    return host.registerView({
      name: 'points',
      rect: () => shown.getBoundingClientRect(),
      // A rectangle of zero size at each point: the instrument's radius gives the reach.
      graph: () => {
        const { left, top } = shown.getBoundingClientRect()
        return points.map((point, index) => {
          const x = left + point.x
          const y = top + point.y
          return [String(index), { left: x, top: y, right: x, bottom: y }] as const
        })
      },
    })
  })
  $effect(() => host.registerPlaced('points', placed, true))
  // After the registrations: an instrument is bound to the targets that exist when it is picked up.
  $effect(() => {
    const shown = canvas
    if (shown === undefined) return
    return displacing.attach(shown)
  })

  $effect(() => {
    const loading = new Image()
    let current = true
    loading.onload = () => {
      if (!current) return
      image = loading
      grey = greyOf(loading, WIDTH, HEIGHT)
    }
    loading.src = `${import.meta.env.BASE_URL}${source}`
    return () => {
      current = false
    }
  })

  // Browsers block audio until a user gesture: the first press starts it.
  const press = () => {
    if (starting) return
    starting = true
    void startVoice().then((started) => {
      voice = started
    })
  }

  // In 2017, any key paused and resumed the sketch. A key typed into a control sets that control instead.
  const key = (event: KeyboardEvent) => {
    if (event.repeat || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
    paused = !paused
  }

  $effect(() => voice?.master(volume))
  $effect(() => voice?.hear(!paused))

  const disc = (context: CanvasRenderingContext2D, at: Pt, radius: number, fill: string) => {
    context.fillStyle = fill
    context.beginPath()
    context.arc(at.x, at.y, radius, 0, 2 * Math.PI)
    context.fill()
  }

  const line = (context: CanvasRenderingContext2D, from: Pt, to: Pt) => {
    context.beginPath()
    context.moveTo(from.x, from.y)
    context.lineTo(to.x, to.y)
    context.stroke()
  }

  /** The drawing of 2017: path, handles at the joints, polygon of points, points, controls, cursor. */
  const draw = (context: CanvasRenderingContext2D, drawn: readonly Segment[], cursor: Pt, tangent: Pt) => {
    context.clearRect(0, 0, WIDTH, HEIGHT)
    if (image !== undefined) context.drawImage(image, 0, 0, WIDTH, HEIGHT)
    if (drawn.length === 0) return

    context.strokeStyle = YELLOW
    context.lineWidth = 5
    context.beginPath()
    context.moveTo(drawn[0][0].x, drawn[0][0].y)
    for (const [, c1, c2, end] of drawn) context.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, end.x, end.y)
    context.stroke()

    context.lineWidth = 2
    const joints = closed ? drawn.length : drawn.length - 1
    for (let i = 0; i < joints; i++) line(context, drawn[i][2], drawn[(i + 1) % drawn.length][1])

    context.strokeStyle = RED
    context.lineWidth = 5
    for (let i = 0; i < points.length - 1; i++) line(context, points[i], points[i + 1])
    if (closed) {
      context.globalAlpha = 100 / 255
      line(context, points[points.length - 1], points[0])
      context.globalAlpha = 1
    }

    for (const point of points) disc(context, point, RADIUS, RED)
    for (const [start, c1, c2] of drawn) {
      disc(context, start, 7, YELLOW)
      disc(context, c1, 7, BLUE)
      disc(context, c2, 7, BLUE)
    }
    disc(context, drawn[drawn.length - 1][3], 7, YELLOW)

    disc(context, cursor, 10, WHITE)
    const across = scanLine(cursor, tangent)
    const first = across[0]
    const last = across[across.length - 1]
    context.strokeStyle = ORANGE
    context.lineWidth = 5
    // Drawn twice as long as the 11 pixels it reads, as in 2017.
    line(
      context,
      { x: 2 * first.x - cursor.x, y: 2 * first.y - cursor.y },
      { x: 2 * last.x - cursor.x, y: 2 * last.y - cursor.y },
    )
  }

  $effect(() => {
    const context = canvas?.getContext('2d')
    if (context === undefined || context === null) return
    let position = 0
    let previous = performance.now()
    const step = (now: number) => {
      const drawn = path
      const moved = paused ? 0 : (speed * (now - previous)) / 1000
      position = drawn.length === 0 ? 0 : (position + moved) % drawn.length
      previous = now
      const { point, tangent } = along(drawn, position)
      draw(context, drawn, point, tangent)
      if (grey !== undefined) heard = pitches(grey, point, tangent, pitchMin, pitchMax)
      voice?.play(heard)
      frame = requestAnimationFrame(step)
    }
    let frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  })
</script>

<svelte:window onpointerdowncapture={press} onkeydown={key} />

<main>
  <canvas bind:this={canvas} width={WIDTH} height={HEIGHT} data-container="points"></canvas>
  <form onsubmit={(event) => event.preventDefault()}>
    <label>
      Image
      <select bind:value={source}>
        {#each IMAGES as name (name)}
          <option value={name}>{name}</option>
        {/each}
      </select>
    </label>
    <label>
      <input type="checkbox" bind:checked={closed} />
      Closed path
    </label>
    <label>
      Speed, in segments per second
      <input type="range" min="0" max="0.5" step="0.001" bind:value={speed} />
      <output>{speed}</output>
    </label>
    <label>
      Lowest pitch, in MIDI notes
      <input type="range" min="0" max="127" step="1" bind:value={pitchMin} />
      <output>{pitchMin}</output>
    </label>
    <label>
      Highest pitch, in MIDI notes
      <input type="range" min="0" max="127" step="1" bind:value={pitchMax} />
      <output>{pitchMax}</output>
    </label>
    <label>
      Volume, in decibels
      <input type="range" min="-60" max="0" step="1" bind:value={volume} />
      <output>{volume}</output>
    </label>
    <p>{paused ? 'Paused: press a key to resume.' : 'Press a key to pause.'}</p>
    <p>Pitches under the scanner: <output>{heard.join(' ')}</output></p>
  </form>
</main>

<style>
  :global(body) {
    margin: 0;
    font-family: system-ui, sans-serif;
  }

  main {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    padding: 1rem;
  }

  canvas {
    display: block;
    touch-action: none;
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-width: 16rem;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  label:has(input[type='checkbox']) {
    flex-direction: row;
    align-items: center;
  }
</style>
