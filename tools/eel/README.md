# How the eel ride is made

Nothing is baked. Every animal, the seaweed and the sounds are made in `public/eel/eel.js` when the page loads. It borrows three pictures from `public/dust`: `sea.jpg`, `noise.jpg` and `storm.jpg`.

Out to sea is `-z`. `KF` is the eel's path and `dayAt` is the time of day, both by place, so a slow rider misses nothing. The rider drifts along by themselves. Holding a finger, the mouse or the arrow keys steers.

Add `?stats` to the address to see speed, or `?at=-200` to start partway: shark -95, jellies -190, evening climb -285, seaweed -345, losing the eel -455.
