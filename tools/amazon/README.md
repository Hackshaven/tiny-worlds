# How the Amazon scene is made

A detailed tree here has one to three million triangles. Each of the four is lit once, photographed from 32 directions, and every far tree is one of those pictures. Only the few trees beside you are built from leaf clusters.

1. `g2.py` downloads the models and textures, `site.py` finds a real forest edge in the satellite scene, `win.py` cuts out the ground picture.
2. `light.py a|b|c|d` works out how much sun and sky reaches each leaf. `imp.js a|b|c|d` takes the pictures. `atlas.py` packs them into one sheet.
3. `props.mjs` builds the tower, lift, plants and close-up crowns. It needs `three` and `meshoptimizer`.
4. `land.py` places the trees, drops their shadows onto the ground, and writes every picture.

The scripts expect sibling folders `src`, `bake` and `site/amazon`. Trees must not be turned: the sun is baked in, at azimuth 62, elevation 30.
Same budget as Mauna Loa: 5 MB, 200,000 triangles, 50 draw calls, no lights or shadows at run time.
