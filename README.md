# Rover

Rover draws a smooth path over an image, the uniform cubic B-spline whose control points are 5 draggable points, and moves a cursor along the path. At each frame, a scanner reads the grey level of 11 pixels on the line perpendicular to the path at the cursor, and maps each grey level to a MIDI pitch. Black gives the lowest pitch and white the highest. Rover plays the 11 pitches on 11 sine oscillators through Tone.js.

Rover is deployed at https://martintricaud.github.io/rover/.

Rover is the TypeScript rewrite of a mini-project of January 2017, whose Processing sketch is in the first commit of this repository. In 2017, the sketch sent the pitches to a Pure Data patch, which played them.

## Use

The sound starts at the first press on the page, and any key pauses or resumes the cursor and the sound. The user drags the red points to reshape the path; a press within 20 pixels of a point takes it. The panel beside the canvas sets:
- the image under the path;
- whether the path is closed;
- the speed of the cursor, in segments of the path per second;
- the lowest and the highest pitch;
- the master volume, in decibels.

## Development

Rover depends on [olduvai](https://github.com/martintricaud/olduvai), published on npm, which `pnpm install` fetches. To work against a local checkout of olduvai instead, run `pnpm link ../olduvai` here after `pnpm build` there.

```sh
pnpm install
pnpm dev     # development server
pnpm check   # types, with svelte-check and tsc
pnpm test    # unit tests, with Vitest
pnpm build   # production build in dist/
```

The path is built in `src/lib/bezier.ts` and the scanner in `src/lib/scanner.ts`. `src/App.svelte` registers the points with an olduvai host, which moves a point when the user drags it.

## Deployment

GitHub Pages serves the `gh-pages` branch, which holds only the files of `dist/`. GitHub cannot build rover, because olduvai's repository is private, so the build runs locally:

```sh
pnpm build
git worktree add <folder> gh-pages
cp -R dist/. <folder>/
git -C <folder> add -A && git -C <folder> commit -m "Deploy rover <commit>"
git -C <folder> push origin gh-pages
git worktree remove <folder>
```
