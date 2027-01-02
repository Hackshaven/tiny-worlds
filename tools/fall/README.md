# The fall from space

These made the files in `public/fall`. The Python scripts are kept as a record: each reads files saved by the one before it, in the folder you run it from.

| File | What it does |
| --- | --- |
| `s2.py` | Gets cloud-free Sentinel-2 ground pictures for the four landing places |
| `pa.py` | Gets the wider Blue Marble picture around each place |
| `wind.py` | Works out the average wind at each height, place and month for 2024 and 2025 (`wind.json`) |
| `bake.py`, `bakeb.py` | Turn the pictures into the small files the page loads |
| `play.cjs` | Flies every place and month with pretend riders. Everybody has to land |
| `trip.cjs` | Goes round the whole world in a real browser, with and without the live clouds. `PART=1/3` runs a third of it |
| `shots.cjs`, `speed.cjs` | Phone-sized pictures, and how smooth it runs |

The live cloud picture is the one TerraViz uses. Its `Last-Modified` time is when NOAA joined the picture together, and some satellites looked a little earlier, so the page says "updated", not "taken".

To try a moment: `/fall/?time=2027-06-21T12:00:00Z` moves the sun, `?saved` skips the live clouds, and `?stats` shows the speed.
