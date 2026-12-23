# Performance

Measured on 23 December 2026 with `tools/perf.mjs`: the real page in headless Chromium, a whole fight that the machine fights by itself, from the
menu to the end (or to the time limit). Every run printed the graphics chip it really got.

One PC: Ryzen 5 7600X, NVIDIA RTX 4060, and the small Radeon chip inside the Ryzen as the stand-in for a weak computer.

| Device | Setting | Window | Drawn at | Average | 1 percent low | Worst frame |
|---|---|---|---|---|---|---|
| RTX 4060 | high | 1920x1080 | 1920x1080 | **97 fps** | 47 fps | 40 ms |
| RTX 4060 | medium | 1920x1080 | 1600x900 | 130 fps | 58 fps | 40 ms |
| RTX 4060 | low | 1280x720 | 1280x720 | 195 fps | 94 fps | 75 ms |
| RTX 4060 | auto, chose high | 2560x1440 | 1920x1080 | 97 fps | 47 fps | 40 ms |
| Radeon in the Ryzen | low | 1280x720 | about 700x400 | **34 fps** | 17 fps | 70 ms |
| RTX 4060, browser's processor 4x slower | auto, chose high | 1920x1080 | 1920x1080 | **23 fps** | 14 fps | 190 ms |

"1 percent low" is the average of the slowest one percent of all frames. The first, fifth and last row were measured on the final code,
the others a few small changes earlier.

## Read this before believing the table

- **1080p on high runs at 97 fps on average, but it does not stay above 60 in every frame.** The slowest one percent are near 47 fps. Some program
  on this PC takes the graphics card for about 0.2 s roughly every 0.75 s; an empty sum on the card, without the game, shows the same
  beat. I believe most of the slow frames come from there, but I cannot prove it for each one.
- **The PC was not quiet.** Two other builds were being made on it. Before the runs the card was already 7 to 53 percent busy.
- **On the weak chip the picture pays for the speed.** It reaches 30 fps only by drawing at 55 percent of 1280x720 and stretching it, with fewer
  plants, trees and shadows. It is soft, and fast moments drop under 20 fps.
- **A slow processor is not solved.** At a quarter of this processor's speed the game runs at about 23 fps. A poorer picture does not help
  there (I measured it: 22 fps at the lowest step), so the game leaves the picture sharp and only drops what costs the processor time.
- Loading takes about 20 s here, 36 s with the slowed processor. The valley and the stones are made while you wait; the bar shows real progress.

## Memory

| Setting | Graphics memory, highest | Aim |
|---|---|---|
| high | 564 MB | under 1.5 GB |
| medium | 423 MB | |
| low | 243 MB | under 700 MB |

This is what the game itself asks the card for, counted by three.js; the browser adds its own on top.
Four whole fights one after the other on the same page (about 14 minutes): graphics memory 564 MB before and after each, page memory between 179 and
196 MB with no upward trend.

## Checked besides speed

- The same fight, blow for blow, at 30, 45, 60 and 144 pictures a second.
- No WebGPU, a phone, blocked sound, blocked storage, a lost graphics card, a tab in the background, odd window shapes: each says what is
  the matter or carries on.
- A 4K window is drawn at 1920x1080 and enlarged.
- From a key to the first changed picture handed to the screen: 11 ms in the middle, 20 ms at most, 30 presses.

## Not tested

- Any other computer. No Intel or Apple graphics, no older NVIDIA or AMD card, no laptop, no Mac, no Linux.
- Any browser but Chromium. Not Firefox, not Safari.
- A real slow processor: the 4x is the browser's own brake, not a slow machine.
- A gamepad.
- How it feels on a real screen: these are times between pictures, taken without a window.
