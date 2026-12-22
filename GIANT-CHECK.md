# Giant check

22 December 2026. This is the first piece only: the valley, the king waking and standing up, the warrior running, one
exchange (it smashes, you roll, three cuts, it staggers) and one parry. It plays itself. There are no controls,
sound, menus, health or other attacks yet; those wait for GIANT-GO.txt.

See it live: `pnpm build`, serve `dist/`, open it with `?check`.

## Pictures (on this machine only, not in git)

All stills are 1920x1080 frames straight from the game's canvas, not retouched.

| | |
|---|---|
| The valley, the mountain asleep | `stills/check/1-valley.png` |
| Its eyes open | `stills/check/2-eyes-open.png` |
| Standing over you | `stills/check/3-standing-over-you.png` |
| A hit landing | `stills/check/4-a-hit-landing.png` |
| The warrior close up | `stills/check/5-warrior-close.png`, `5b-warrior-side.png` |
| The parry | `stills/check/6-the-parry.png` |
| 12 frames of it standing up | `stills/check/strip-standing-up.jpg` (evenly spaced, 5.4 s) |
| 12 frames of the exchange | `stills/check/strip-exchange.jpg` (18.1 s to 23.2 s, moments picked by hand, not evenly spaced) |
| 15 second capture | `media/giant-check.mp4` (1080p60, about 47 Mbps, no sound) |

The two warrior close-ups are posed with a free camera; the game camera never goes that near. The capture is three
stretches cut together (standing up, the exchange, the parry). It was drawn one fixed step at a time, so it shows how
the piece looks, **not** how fast it runs. Loose stones fly differently every run, so stills and capture do not match
stone for stone.

## Speed

RTX 4060, 1920x1080, 31 seconds of the piece from the first second to after the parry, no frame limit. 60 fps needs
16.7 ms.

| run | mean | half of frames under | 95% under | 99% under | worst frame |
|---|---|---|---|---|---|
| 1 | 9.2 ms | 9.3 | 10.9 | 12.5 | 16.3 |
| 2 | 10.2 ms | 10.1 | 13.8 | 15.3 | 18.5 |
| 3 | 9.8 ms | 9.6 | 13.3 | 15.3 | 18.1 |

So about 100 fps on average, and 99% of frames inside 60 fps in every run. In runs 2 and 3 a few single frames went
over (18.5 ms at worst). The machine was not quiet: around run 3 the card showed 22-25% use and 4.2 GB taken with my
test browser closed. I did not separate that from the game's own cost.

- Measured in a headless browser. I have not measured it in a normal window on a real screen.
- The first second is left out: the first frames compile shaders and an earlier run showed one of 1.8 s. A loader has to
  hide that in the full game.
- Phase 2 and the wilder attacks do not exist yet, so "the wildest moment" is not measured.

## What still looks fake, worst first

1. **During the cuts you see a leg, not a king.** Up close its head is out of frame and the warrior is small against
   dust and glowing stone. The hits read, but the best moment has the weakest picture.
2. **The slab passes right in front of the camera in the parry** and hides the warrior for a moment just before the sparks.
3. **It can read as stacked boulders** at the wrists, waist and knees when a pose stretches: gaps open and sky shows
   through. The brief says one body, and it is not fully there.
4. **The gold looks like lava in places**, orange with black, most of all on the broken shin. It should be warmer and quieter.
5. **The face is good from the front and odd from the side**: a big nose and a drooping beard of stone.
6. **The warrior is clean, like a painted figure.** Smooth armour with few scratches, plain skin, stiff hands, and
   stepped shadow edges on the scarf and fist when very close.
7. **Dust puffs have grainy edges** and at the parry they look like separate balls.
8. **Middle-distance pines are simple shapes**, and the right-hand slope has soft blurry patches.
9. **Near pines look like bundles of cards** if you stop and stare.
10. **The waterfall on its back** is a few white threads and barely shows from the front.

## Not checked

- Nobody but me has judged this yet. The separate critic comes after the full build.
- How it feels to play, since nothing is playable yet.

## Next

I am waiting for `GIANT-GO.txt` in this folder. Write notes in it if you want changes; I follow them first.
