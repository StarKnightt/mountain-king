# Render ready

23 December 2026. The game is built and can be played from start to finish. **The final film has not been rendered.** It waits for GO.txt.

## Start the film

1. Look at the game first: open `index.html` in Chrome (or `play-again/index.html`, the same game with the glitch key G).
2. If you like it, create an empty file `F:\mountain-king\GO.txt`.
3. Run `node tools/record.mjs --seed 21` in `F:\mountain-king`. By my two-second trial (92 ms a picture) it takes about five minutes of drawing, plus
   telling the fight twice. If it is stopped, start it again: finished parts are kept.
   After any change to the game empty the folder `.record` first, or the old sound and parts are used again.

Without GO.txt it refuses. The film is written frame by frame, 1920x1080, 60 a second, h264 at 45 Mbps aimed for, aac sound, encoded on the 4060. It
stays out of git.

## What is in it: 53 seconds

| Film | What |
|---|---|
| 0.0 | the mountain stands up |
| 12.6 | a parry, and what it is worth |
| 19.2 | the ring |
| 22.4 | the armour bursts |
| 26.4 | the second half |
| 32.8 | the leap |
| 36.4 | up his sword arm, the last blow |
| 42.0 | a hill again |
| 47.0 | quiet |

`node tools/record.mjs --plan --seed 33` shows the same for another fight. Tried so far: the plan for three fights, and two seconds of picture with sound
(the file came out at 50 Mbps). Nobody has seen the film as a whole, and the cuts have not been judged.

## Stills

Straight from the game's canvas at 1920x1080 on high, from fight 21, the one in the plan. Not retouched, and the weak ones are here too.

| | |
|---|---|
| ![](media/stills/1-standing.jpg) he stands over you | ![](media/stills/2-the-blow.jpg) the blade comes down |
| ![](media/stills/3-the-parry.jpg) **weak:** a parry. The slab opens so that you can see him, but it still covers part of him | ![](media/stills/6-the-leap.jpg) **weak:** the leap. The crown is cut off, a strip of turf hangs loose at his shoulder |
| ![](media/stills/7-the-armour-bursts.jpg) **weak:** the armour bursts. The warrior is almost out of the picture | ![](media/stills/4-the-climb.jpg) up his sword arm |
| ![](media/stills/5-the-end.jpg) a hill again | |

## Where it stands

| Asked for | Now |
|---|---|
| Won and lost | Both, in all three ways. The machine as an average player wins knight about 1 time in 5 (3 of 16), a good one 8 of 8 |
| 2 to 4 minutes | Won knight fights last about 2.5 to 4 minutes |
| 60 fps, 1080p, RTX 4060 | 97 fps on average over whole fights. **Not in every frame:** the slowest one percent are near 47 fps, worst frame 40 ms. Another program takes the card in a steady beat; I believe that is most of it, but it is not proven |
| Weak computers | Small Radeon chip: 34 fps at 1280x720, soft picture. Processor braked to a quarter: 23 fps, not solved |
| Critic, 4 rounds at most | All four done. **The last one was not clean:** it named three major faults. I worked on all three afterwards; no critic has seen the result |

## What is weak

- Loose scraps of stone and turf on him in the widest poses, best seen in the leap still above.
- Close to him his crown can leave the picture.
- Near trees look like stacked strips; the middle slopes are softer than the grass.
- Small jolts of the eye, and when he throws the warrior the warrior is out of the picture for a moment.
- 20 seconds of loading.

## What I could not check

- The sound: measured (nothing clips), but nobody has listened to it.
- A gamepad.
- Any other computer or browser.
- Whether a parry that looked right ever fails to count. Only a person can say. Press G when it happens.

More: [PERFORMANCE.md](PERFORMANCE.md), [GLITCHES.md](GLITCHES.md), [PROGRESS.md](PROGRESS.md).
