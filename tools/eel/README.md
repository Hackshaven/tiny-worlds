# How the eel ride is made

Nothing is baked. Every animal, the seaweed and the sounds are made in `public/eel/eel.js` when the page loads. It borrows three pictures from `public/dust`: `sea.jpg`, `noise.jpg` and `storm.jpg`.

Out to sea is `-z`. `KF` is the eel's path and `dayAt` is the time of day, both by place, so a slow rider misses nothing. The rider drifts along by themselves. Holding a finger, the mouse or the arrow keys steers.

Add `?stats` to the address to see speed, or `?at=-200` to start partway: Gulf Stream -60, shark -95, jellies -190, evening climb -285, seaweed -345, night hunters -404, losing the eel -455.

`-z` is southeast, from South Carolina to the southwest Sargasso Sea. `sunAt` moves the sun to match.

The extra things to do are for people who steer. A shark (`lunge`, `hunt`) aims at you only if it can see you: by day unless you dive well below the eel's path, at night only while your swimming makes the water glow. Someone who never touches the screen is never hit. Touching five jellies brings the giant squid.

You can lose the eel (`lose`, `losing`, `find`) by getting bumped or by wandering well off her path. She leaves a trail; catching six of its big lights finds her. Otherwise she drifts back by herself within about 13 seconds. There is room to stray near the turtles and while diving from the shark.
