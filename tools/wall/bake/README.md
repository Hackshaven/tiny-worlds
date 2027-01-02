# The hurricane wall's pictures

The clouds are lit here, ahead of time, so a phone only has to draw pictures. Nothing is photographed or downloaded.

    g++ -O3 -march=native -fopenmp c.cpp -o c
    for i in 0 1 2; do ./c 8 $i 1536 678 4 P$i; done        # views inside the wall, lighter to darker
    ./c 5 0 1536 678 4 E                                     # the view inside the eye
    for i in 0 1 2 3 4 5 6 7; do ./c 9 $i 256 256 4 F$i; done # loose cloud (0-5) and thin scud (6-7)
    python3 pack.py ../../../public/wall
    python3 sea.py ../../../public/wall/sea.jpg              # sea: red and green are slope, blue is foam

Views cover 85 degrees either side and from 15 degrees below level to 60 above. `pack.py` also prints each view's haze color, which `look.js` uses so the sea fades into the picture.

`../play.cjs` checks that every simulated player can finish. `../sound-check.cjs` renders the sound of one crossing and prints its loudness every two seconds.
