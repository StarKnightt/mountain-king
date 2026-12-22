# Progress

## Declared direction

- WORLD: a high alpine valley, a ring of old broken pillars, one king asleep as a hill.
- TIME: clear summer morning, sun about 29 degrees up, from the left.
- DIRECTION: world-taste "Mountain valley" with "Wildflower meadow". Camera at the warrior's height, looking up.
- REALISM 8, DENSITY 8, LIFE 8. One sun, tinted shadows; only tone mapping, bloom and haze after the picture.
- NOT: night, lava fields, grey fog, a murky frame.

## Taken from the reference photos (refs/, never committed)

- crown: the Paine towers. Separate upright blades with flat faces, not a zigzag band.
- giant: cliffs in thick flat beds with sharp broken edges; hence the two flat cuts on every plate of its body.
- moss: sits on top faces and in joints, never evenly.
- clouds: hard bright tops, flat grey bases, clear blue between.
- hero: flowers grow in drifts of one kind, with bare green between.
- motion: Muybridge. The hips lead and the arm comes last.

## How it is made

- Bodies are sculpted as distance fields in workers at load, meshed, and skinned to code-made skeletons.
- The king keeps his feet planted in the world; steps, plants and flinches sit on top of the clips.
- The ground keeps two maps: pressed grass (stands up again) and torn earth and cracks (stay).
- `tools/film.mjs` plays the piece in fixed steps for stills, strips, video and frame times; `tools/world-check.mjs`
  compares fixed cameras with the references. Both print the graphics card and stop on a software one.

## Checks

- 22 Dec 2026, world-check at 1920x1080: nothing under "must fix". It said the valley and gate were too saturated, the
  river and gate too flat and the fight too dark. Answered with a brighter, less saturated, higher-contrast grade. Not
  run again after that.
- 22 Dec 2026, first piece: see GIANT-CHECK.md for speed and the list of what looks fake.
- A 38 ms hitch at the king's first step was the torn-earth shader compiling; it is now built before the piece starts.

## Critic rounds (at most 4)

None yet. They start after the full build.
