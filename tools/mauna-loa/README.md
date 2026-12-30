# How the Mauna Loa scene is made

Sunlight, shadows and soft light are worked out here once and saved into pictures and vertex colors, so a phone only has to draw.

1. `get.py` and `geo.py` download the photo textures, sky, rocks, ground shape and satellite color.
2. `sheet.py` unpacks the skies, then `land.py` bakes the ground, distant mountains and sky.
3. `bake.mjs` builds the steps, buildings and monorail and traces light onto them. It needs `three`, `three-mesh-bvh` and `meshoptimizer`.

The scripts expect sibling folders named `src`, `bake` and `site`. The plaza light comes out as `plaza.ppm` and is saved as `plaza.jpg`. `near`, `mid` and `far` are re-saved smaller by hand: 2048, 1024 and 1024 pixels.

Budget for each place: 5 MB to download, 200,000 triangles, 50 draw calls, no lights or shadows at run time.
