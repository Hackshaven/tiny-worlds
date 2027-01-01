# How the dust crossing is made

1. In an empty folder, run `get.py` to download the sky and ground photos.
2. In the same folder, run `python3 bake.py ../../public/dust trees.webp`. It needs `numpy`, `scipy`, `imageio` and `pillow`. `trees.webp` is the Amazon scene's sheet of tree pictures.
3. `whale.mp3` is the first 40 seconds of the humpback song on NOAA Fisheries' "Sounds in the Ocean: Mammals" page.

Everything that moves is in `public/dust/dust.js`. West is `-z`. Add `?stats` to the address to see speed, or `?at=-1,-200` to start part of the way across.
