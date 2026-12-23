# Glitches: what was found, how, and what is left

Everything here was measured in the test build. The fight itself is reckoned 120 times a second, always in steps of the same length.

## How it was hunted

- **G key** (test build only): keeps the last 12 seconds and marks the moment. `node tools/replay.mjs notes.json` tells the same fight again, step for step, and shows the frames round the mark. Checked on the real page: 84 of 84 written states match.
- **`node tools/hunt.mjs`**: clumsy fights (mashing, double and late presses, walking off, hugging him, running into the edges), about 30 rules checked at every step, every broken rule saved as a replay. The last run: 100 fights, 117 minutes, 32,222 presses.
- **`node tools/steady.mjs`**: one fight drawn at 199, 60, 30 fps and with uneven frames of 6 to 40 ms, every picture held against the true path (`stills/check/steady.png`).
- **`node tools/hands.mjs`**: the real page with real keys and mouse.
- **`node tools/run-strip.mjs`**: the walk, run and sprint from behind and from the side, with a graph of both feet.

## From the recording

| what was seen | cause | now |
|---|---|---|
| the pillar fills the screen for two seconds | the eye only avoided the king, not columns | the eye moves in front or swings round, and what still blocks turns see-through. Longest time hidden in 100 fights: **0.033 s** (limit was 0.25) |
| running away with catwalk legs, cape like a bib | no movement of its own for going away from him | S held softly or while guarding: steps back, face to him. Held on, or with sprint: he turns, runs, and looks back over his shoulder. The cape streams behind him |
| white ball on the right shoulder | the shirt came through the cape | gone |
| a boulder through the eye | nothing kept it away | the eye steps aside. Nearest in 100 fights: **3.07 m** |
| river without splashes, knees cut off flat | no answer from the water | splash and rings with each step, white water round the legs, slower steps, wet leather, drops from the cape |
| torn earth in dark pixel steps | the map was read without softening | soft edges, brown soil, stones and roots |
| hint text on top of him | placed too high, shown every time | lower, and each hint only until it was done twice |

## The run

Built again from real strides. Feet land 9 to 11 cm left and right of the line and never cross it. A foot on the ground does not slide (0.000 m/s). The knee is bent 27 to 55 degrees while it carries him, and he lands on the heel or midfoot. Walk, run and sprint have their own strides (1.60, 3.15 and 4.00 m) and their own poses. Proof: `stills/check/run-strip.jpg`, `run-feet.png`.

## Found by the machine and fixed

- **Loose stone was reckoned twice**, once with the fight and once with every picture. Boulders and rubble fell too fast, and differently on every screen. Now all four frame rates agree within 1 mm.
- The upper body jerked by up to 0.8 m in one frame at the end of every roll.
- A foot jumped up to a metre when a step began half way through.
- Death in the king's hand put him on the ground 9 m below in one frame. Now he falls.
- The hand caught him with a jump of up to 2 m. Now it closes on him.
- A guarded stomp also hit with its own ring 0.14 s later. One blow counts once now.
- Health could go below zero after the end.
- The eye went straight through the warrior when he turned fast, and whipped round when the king leapt over. Now it goes round him and glides.
- Circling the king kept him turning for up to 8 s without a blow. He answers with his foot now.
- Between two of the king's limbs the warrior was shaken to and fro.
- The king shifted by 0.6 m when a movement ended on sloping ground.
- A click during another move could run out before its turn. Now it waits: 0 presses lost while he was free to act.
- A direction key held while a scene was skipped, or through a pause, was forgotten.
- Two footstep sounds at once when starting or stopping.

## Found later, by a critic who played it and by measuring

- Hammering on him at half strength started the armour burst again and again. It comes once now.
- In the mountain way his feet drifted apart, up to 16 m. Now they come back under him.
- A heal asked for on the ground was lost. A heal asked for at full health now does not stand in the way of the next move.
- In the middle of a fight the cape suddenly cost eight times its time, and a third of the frame rate was gone. Its sums are written plainly now, so the browser keeps them fast.
- Freezes at the first click and as the last scene began.

## Checked and found good

- Key to the first changed picture: middle 11 ms, longest 20 ms, 30 of 30 answered.
- Two direction keys at once go diagonally. Roll and cut pressed in the same moment: the roll wins and the cut is dropped, on purpose.
- Losing the mouse or the window pauses the fight. Nothing goes on behind the pause.
- The same fight told six times in a row, after other fights, is identical: a restart leaves nothing behind.
- No hit without contact, no blade through him without a hit, no hit during a roll, no endless move, no second phase twice, no NaN.
- Hit shapes drawn over the picture: `stills/check/hit-shapes.jpg`.
- Trees cannot hide him: none stand inside the ring he can reach.

## Still open

- In the last 117 minutes of clumsy play 14 small things were left: 8 short jolts of the eye (6 to 16 cm of sudden change, mostly while a blow shakes it), 3 times the eye touched his shin or arm for a few steps (the stone is see-through there), once he stood in the king's foot for 0.3 s, once he was out of the picture for 0.3 s after being thrown, once the head moved very fast at the start of a roll.
- **Short stutters of 35 to 55 ms about every 0.75 s were measured in the page. They are not the game's**: an empty sum on the graphics card without the game shows the same beat. Some other program on this PC takes the card for about 0.2 s each time. They can be felt while playing.
- Weaker machines: see PERFORMANCE.md. A slow processor stays under 30 fps.
- When he throws the warrior out of his fist, the warrior is out of the picture for a moment (4 times in the last 60 clumsy fights).
- At the start of a roll the head moves very fast for a step (9 times in those 60 fights).
- "A parry that looked right but did not count" was not found by the machine, but only a person can say what looked right. Please press G when it happens.
- Nobody has listened to the sound. Measured only: nothing clips, 13 sharp onsets in 212 s, which I take to be blows and not clicks.
- The gamepad was not tried.
