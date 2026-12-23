# Performance

Measured on 23 December 2026 with `tools/perf.mjs`: the real page in headless Chromium, a whole fight that the machine fights by itself, from the
menu to the end (or to the time limit). Every run printed the graphics chip it really got.

One PC: Ryzen 5 7600X, NVIDIA RTX 4060, and the small Radeon chip inside the Ryzen as the stand-in for a weak computer.

Final code, only pictures that were really drawn are counted:

| Device | Setting | Window | Drawn at | Average | 1 percent low | Worst frame |
|---|---|---|---|---|---|---|
| RTX 4060, first fight | high | 1920x1080 | 1920x1080 | **100 fps** | **63 fps** | 55 ms |
| RTX 4060, second fight | high | 1920x1080 | 1920x1080 | **100 fps** | **62 fps** | 50 ms |
| Radeon in the Ryzen | low | 1280x720 | about 700x400 | **39 fps** | 18 fps | 65 ms |

Before the last fixes (see below), not measured again:

| Device | Setting | Window | Drawn at | Average | 1 percent low | Worst frame |
|---|---|---|---|---|---|---|
| RTX 4060 | medium | 1920x1080 | 1600x900 | 130 fps | 58 fps | 40 ms |
| RTX 4060 | low | 1280x720 | 1280x720 | 195 fps | 94 fps | 75 ms |
| RTX 4060 | auto, chose high | 2560x1440 | 1920x1080 | 97 fps | 47 fps | 40 ms |
| RTX 4060, browser's processor 4x slower | auto, chose high | 1920x1080 | 1920x1080 | 23 fps | 14 fps | 190 ms |

"1 percent low" is the average of the slowest one percent of all pictures. The first 4060 fight ran just before the last small change (stones drawn once behind the loader). The Radeon run was two minutes, not a whole fight.

## The slow frames, found

On the 4060 the slowest one percent used to be near 47 fps. I had blamed another program on this PC. **That was wrong.** With a steady load and no
game the card ran evenly, so the slow frames were the game's own:

- The game sent a new picture at every beat of a 199 Hz screen, more than the card can draw. Four pictures were waiting in line, and they came out
  unevenly. Now at most two are on their way. The card answers after 11 ms instead of 38.
- Every loose stone was drawn in full detail, up to 100 m away and again for every shadow map. From afar they have a quarter of the triangles now. What stands
  in front is painted first.

What is left: over two whole fights 42 of 42,322 pictures (0.1 percent) took longer than a 60th of a second. Most took 20 ms. **One hitch of 50 to 55 ms
comes back in both fights when he leaps** (118 s and 123 s in). I do not know its cause; drawing the coarse stones once while loading did not remove it.

## Read this before believing the table

- **On this PC the game holds 60 at 1080p on high in 99.9 percent of its pictures, not in every single one.**
- Something else was using the card too: a video wallpaper and the desktop, together about a third of it at rest. I left them running.
- **On the weak chip the picture pays for the speed.** It gets there only by drawing at 55 percent of 1280x720 and stretching it, with fewer
  plants, trees and shadows. It is soft, and fast moments drop under 20 fps.
- **A slow processor is not solved.** At a quarter of this processor's speed the game runs at about 23 fps. A poorer picture does not help
  there (I measured it: 22 fps at the lowest step), so the game leaves the picture sharp and only drops what costs the processor time.
- Loading takes about 20 s here, 36 s with the slowed processor. The valley and the stones are made while you wait; the bar shows real progress.

## Memory

| Setting | Graphics memory, highest | Aim |
|---|---|---|
| high | 565 MB | under 1.5 GB |
| medium | 423 MB | |
| low | 243 MB | under 700 MB |

This is what the game itself asks the card for, counted at every WebGPU call; the browser adds its own on top.
Four whole fights one after the other on the same page (about 14 minutes): graphics memory 564 MB before and after each, page memory between 179 and
196 MB with no upward trend.

## Checked besides speed

- The same fight, blow for blow, at 30, 45, 60 and 144 pictures a second.
- No WebGPU, a phone, blocked sound, blocked storage, a lost graphics card, a tab in the background, odd window shapes: each says what is
  the matter or carries on.
- A 4K window is drawn at 1920x1080 and enlarged.
- From a key to the first changed picture handed to the screen: 9 ms in the middle, 16 ms at most, 30 presses.

## Not tested

- Any other computer. No Intel or Apple graphics, no older NVIDIA or AMD card, no laptop, no Mac, no Linux.
- Any browser but Chromium. Not Firefox, not Safari.
- A real slow processor: the 4x is the browser's own brake, not a slow machine.
- A gamepad.
- How it feels on a real screen: these are times between pictures, taken without a window.
