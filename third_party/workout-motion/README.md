# workout-motion

[FebruarySea Design Assets](https://github.com/februarysea/FebruarySea-Design-Assets/tree/main) · [Gallery](https://jichunhou.me/FebruarySea-Design-Assets/) · [简体中文](README.zh-CN.md)

This branch contains the drawing engine for 500 SVG exercises in FebruarySea Design Assets. The framework-independent H2 API can render a single frame in Node.js or play a motion in a browser. It has no runtime dependencies. The gallery and other design assets live on the main branch.

## Build the engine

Use Node.js 20 or later and pnpm 10.28.2. To work with this branch alone, run

```sh
git clone -b workout-motion --single-branch https://github.com/februarysea/FebruarySea-Design-Assets.git workout-motion
cd workout-motion
pnpm install --frozen-lockfile
pnpm check
pnpm build
```

The build writes JavaScript and TypeScript declarations to `dist/`, one still per motion to `assets/<id>.svg` and the catalog to `assets/manifest.json`. Each still uses phase 0.2. Use the motion ID as the stable key, since the order of the catalog can change.

## Render a frame

Save this file as `frame.mjs` in the project root and run `node frame.mjs`.

```js
import { writeFile } from 'node:fs/promises';
import { exerciseIds, getExercise, renderSvg } from './dist/h2.js';

const id = 'box-jump';
console.log(exerciseIds.length, getExercise(id).keyframes);
const svg = renderSvg(id, { phase: 0.225, size: 512, title: 'Box jump' });
await writeFile('box-jump.svg', svg);
```

A phase spans 0 to 1 over one cycle. When `isometric` is true, the pose stays still. The H2 entry is `@februarysea/workout-motion/h2` when installed as a package. The package root retains seven legacy drawings for compatibility.

## Play a motion

Serve the project over HTTP. Place this HTML beside `dist/` and open it in a browser. Keep the full directory together so the module imports resolve.

```html
<div id="motion" style="width:320px;height:320px;background:#151718"></div>
<button id="play">Play</button>
<button id="pause">Pause</button>
<script type="module">
  import { createPlayer } from './dist/h2.js';
  const player = createPlayer(document.querySelector('#motion'), 'box-jump', {
    autoplay: false, title: 'Box jump'
  });
  document.querySelector('#play').onclick = () => player.play();
  document.querySelector('#pause').onclick = () => player.pause();
</script>
```

Use `player.seek(0.225)` to pick a frame and `player.setSpeed(0.5)` for half speed. Call `player.destroy()` before removing the host. Playback respects reduced-motion preferences by default.

These illustrations are for visualization. See the [license](LICENSE), [required notice](NOTICE) and [commercial permission information](COMMERCIAL-LICENSE.md).
