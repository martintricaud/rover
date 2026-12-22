# Rover

Rover draws a cubic Bezier path from 5 points over an image, and moves a cursor along the path. At each frame, a scanner reads the grey level of 11 pixels on the line perpendicular to the path at the cursor, and maps each grey level to a MIDI pitch. Black gives the lowest pitch and white the highest.

Rover is the TypeScript rewrite of a mini-project of January 2017, whose Processing sketch is in the first commit of this repository. In 2017, the sketch sent the pitches to a Pure Data patch. The rewrite does not play them yet.

## Use

The user drags the red points to reshape the path; a press within 20 pixels of a point takes it. The panel beside the canvas sets:
- the image under the path;
- whether the path is closed;
- the speed of the cursor, in segments of the path per second;
- the lowest and the highest pitch.

## Development

Rover depends on [oldowan](../oldowan) through `link:../oldowan`, and reads oldowan's built `dist/`. `pnpm build` must run in `../oldowan` before the commands below.

```sh
pnpm install
pnpm dev     # development server
pnpm check   # types, with svelte-check and tsc
pnpm test    # unit tests, with Vitest
pnpm build   # production build in dist/
```

The path is built in `src/lib/bezier.ts` and the scanner in `src/lib/scanner.ts`. `src/App.svelte` registers the points with an oldowan host, which moves a point when the user drags it.
