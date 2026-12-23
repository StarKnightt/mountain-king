# Mountain King

A sword fight against a mountain, in a browser tab. A green valley in the morning, grass and flowers in the wind, and a hill in the
middle of it that opens its eyes and stands up. You are one small knight in a red cape. He is fifteen metres of living rock with pines
on his shoulders, a crown of broken peaks and a sword cut from one slab.
Everything is made in code with three.js on WebGPU: the valley, the giant, the knight, every movement, the sound and the music. No
downloaded pictures, models, animations or sounds.

![Starknight before the mountain king](media/stills/1-standing.jpg)

*Taken from the game as it runs. Nothing is retouched or composited.*

<p align="center">
  <a href="https://starknightt.github.io/mountain-king/"><img src="https://img.shields.io/badge/fight_it-live-e0a33a" alt="Fight it live"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-e0a33a" alt="MIT license"></a>
  <a href="https://github.com/StarKnightt/mountain-king/stargazers"><img src="https://img.shields.io/github/stars/StarKnightt/mountain-king?style=flat&color=e0a33a" alt="GitHub stars"></a>
</p>

<p align="center">
  <a href="https://buymeacoffee.com/prasenx"><img src="https://raw.githubusercontent.com/StarKnightt/StarKnightt/main/assets/support/bmc-button.png" alt="Buy me a coffee" height="44"></a>&nbsp;&nbsp;<a href="https://github.com/sponsors/StarKnightt"><img src="https://raw.githubusercontent.com/StarKnightt/StarKnightt/main/assets/support/github-sponsor.svg" alt="Sponsor on GitHub" height="44"></a>
</p>

**Play it: https://starknightt.github.io/mountain-king/**

**Read the brief it was built from: [PROMPT.md](PROMPT.md).** Unedited.

It needs WebGPU, so use a current Chrome or Edge on a computer, with a keyboard and mouse or a gamepad. There are no phone controls.

| | |
|---|---|
| ![His sword coming down](media/stills/2-the-blow.jpg) | ![A perfect parry](media/stills/3-the-parry.jpg) |
| ![Up his sword arm](media/stills/4-the-climb.jpg) | ![A hill again, with flowers](media/stills/5-the-end.jpg) |

## Running it locally

`index.html` is one self-contained file. Open it from disk in Chrome or Edge.

To change it:

```
git clone https://github.com/StarKnightt/mountain-king.git
cd mountain-king
pnpm install
pnpm dev        # live development server
pnpm build      # rebuilds index.html
```

GitHub Pages serves the root `index.html` from `main`.

## Controls

| Keyboard and mouse | Gamepad | What it does |
|---|---|---|
| **W A S D** | left stick | Move. Away from him: a short press steps back with your face to him, a long one turns and runs |
| **Shift** | LT | Sprint |
| **Left click** | X | Cut, up to three in a row |
| **E** | Y | Heavy blow |
| **Right click** | LB | Hold to block. Press as his sword lands to throw him off balance |
| **Space** | B | Roll |
| **F** | A | Jump over the ring when he stomps |
| **R** | d-pad | Heal |
| **Mouse** | right stick | Look |
| **Esc**, **M** | menu | Pause, sound |

A parry opens him up, and that is when your cuts count most. At half his strength the armour bursts and he gets faster. Parry him often enough
after that and he goes down on one knee: run up his sword arm and strike the light in his crown.

### Three ways

| | |
|---|---|
| **calm** | Slower blows, more time to parry, five heals |
| **knight** | The fight as it was meant |
| **mountain** | Opens after your first win. He holds blows back, feints, chains them, and only opens up when you parry |

| URL option | Effect |
|---|---|
| `hud=0` | No interface at all: the machine fights by itself |
| `q=low`, `q=medium`, `q=high` | Forces a picture setting. The menu has the same choice, and an automatic one |

## How it works

### Bodies from distance fields

The king, his sword, the knight and every loose stone are described as solids that melt into each other, cut into a mesh while the page
loads, and hung on skeletons made in code. Nothing is loaded from a file.

### Weight

His feet are planted in the world and stay there; steps, blows and flinches sit on top. Hips lead, the back follows, the arms come after and the
blade last. The knight runs with measured strides: walk, run and sprint are three movements, and a foot on the ground does not slide.

### The ground remembers

Two maps are painted while you fight: pressed grass, which stands up again, and torn earth and cracks, which stay. Every blade of grass is
placed by the graphics card and reads both.

### Always the same fight

The fight is reckoned 120 times a second and drawn between the steps, so it is the same at 30 and at 144 pictures a second. A fight is its seed
and the keys that were pressed, and can be told again exactly.

### Sound without samples

Steel, stone, drums, a low choir and the valley's echo are oscillators and noise through Web Audio. Birds and wind before he wakes,
drums and voices that grow with the fight, and quiet at the end.

## Performance

Measured on one PC, with other work running beside it:

| Device | Setting | Average | Slowest 1 percent | Worst frame |
|---|---|---|---|---|
| RTX 4060, 1920x1080 | high | 97 fps | 47 fps | 40 ms |
| Radeon inside a Ryzen 7600X, 1280x720 | low, drawn at 55 percent | 34 fps | 17 fps | 70 ms |
| RTX 4060, processor braked to a quarter | auto | 23 fps | 14 fps | 190 ms |

No other computer has been tried. It takes about 20 seconds to load, because the valley and the giant are made while you wait.

If a machine is too slow the picture gives way before the frame rate does, in small steps. More in [PERFORMANCE.md](PERFORMANCE.md).

## What is not good enough yet

- In his widest poses a few loose scraps of stone still hang on him, and close to him his crown can leave the picture.
- Trees near you look like stacked strips, and the middle slopes are softer than the grass in front of them.
- On a slow processor it does not reach 30 fps.
- Now and then the eye jolts by a few centimetres, or touches his shin for a moment.
- Nobody has tried it with a gamepad yet. The sound was measured, not judged by ear.

## Tools

The tools drive the page in headless Chromium and refuse to run on a software renderer. They were written for Windows with an NVIDIA GPU.
Install their browser once with `pnpm exec playwright install chromium`.

| Command | What it does |
|---|---|
| `pnpm fight` | Lets the machine fight many times without pictures: how hard is he? |
| `pnpm hunt` | A hundred clumsy fights, checked at every step against some thirty rules |
| `node tools/steady.mjs notes.json` | One fight at four frame rates, every picture measured against the true path |
| `node tools/perf.mjs --chip 4060 --q auto --size 1920x1080` | Frame times and memory over a whole fight |
| `node tools/hands.mjs`, `node tools/rough.mjs` | Real keys and mouse; everything that can go wrong round the game |
| `node tools/run-strip.mjs` | The knight's walk, run and sprint, frame by frame, with a graph of his feet |
| `pnpm audio`, `pnpm check` | Measures the sound; screenshots beside reference photos, which are not in the repository |

## How it was built

Claude built it in Claude Code from the brief in [PROMPT.md](PROMPT.md), using the
[world-taste](https://github.com/StarKnightt/world-taste) skill for art direction, with notes from Prasenjit after playing it. Four rounds of review by separate agents that had built nothing went into it. The last one still named three major faults; they were worked
on afterwards, and nobody has reviewed those last changes. All of it is in [PROGRESS.md](PROGRESS.md), and the hunt for glitches in [GLITCHES.md](GLITCHES.md).

## Credits

Built with [three.js](https://threejs.org) (MIT), Vite and Playwright. Reference photos were used only as local visual targets; they are not part of
the page and not in the repository.

## Licence

MIT. See [LICENSE](LICENSE).

Built by [Prasenjit Nayak](https://prasen.dev) ([@prasenx](https://x.com/prasenx)).
