# Tiny World

An early test of a science theme park the shape of the Earth. It isn't an official NOAA product.

You walk, fly or ride a monorail on ground that looks flat. Keep going in one direction and you come back to where you started.

## How the round world works

Everything that stands still is modelled on a real globe, 2,000 m in radius (`R` in `world.js`). A shader then unrolls that globe around wherever you stand. `U.k` sets how much: 0 is flat ground, 1 is the true sphere. "See the globe" moves it from 0 to 1.

You are a point on that globe with a direction (`F` in `play.js`), so there are no edges, and nothing special happens at the poles or the date line.

Distances from you are exact. Shapes far to the side are stretched a little: about 4% at 1 km, near where the haze closes in.

`WARP` squeezes the Pacific and stretches the Americas. Pictures, data and places all go through it, so they still line up.

| File | What's in it |
| --- | --- |
| `public/world.js` | The globe, the unrolling, ground, sea, places (`PLACES`), models and the monorail |
| `public/marsh.js` | The eel's creek: a trial of the realistic look on one stretch of land (ground, water, grass, trees, eel) |
| `public/ring.js` | The ring back to the world, for places you walk around in. Rides that carry you have a button instead |
| `public/play.js` | Controls, camera, cards, the small map and the main loop |
| `public/fall/` | The fall from space: a globe with live clouds, and the way into every ride. `tools/fall` explains it |
| `public/home.js` | The way back to space from each ride, and the memory of where you have been (kept on the device) |
| `public/height.png`, `land.jpg`, `sst.png` | Heights, land color and sea temperature. `tools/` made them |

## Running it

`npm install`, then `npm run dev`. There is no build step.

## Putting it online

The Worker is `tiny-world`, at <https://tiny-world.erichackathorn.workers.dev>. Once this repository is connected to it in Cloudflare, every push to `main` deploys. `public/_headers` asks search engines not to list it while it's a prototype.

## License

[Apache 2.0](LICENSE). [NOTICE](NOTICE) lists the data and libraries it uses.
