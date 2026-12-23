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

## Starknight against his design sheets (22 Dec 2026)

Side by side: `stills/check/hero-side-by-side.jpg` (sheet left, game right). Not in git.

- Close: proportions, order of the layers, strap and belts, steel on the left shoulder, bracers and shins, the cloak from the
  star over the sword arm with its gold zigzag, fingerless gloves round the grip, guard with the star, bare face with heavy
  lids. The run, the overhead cut and the low block follow the poses of the second sheet.
- Second pass, after six notes: face narrower below, eyes closer, brows low, lids heavy; stubble hair by hair, a thin cut on the left
  cheek, uneven skin; hair in loose clumps of thin strands over the brow; frayed linen; wool weave, worn folds and light in the
  back of the cloak; pitted, duller steel.
- What looked like camouflage on the skirt was mostly cast shadow with no sky light in it. The shade on him is now lit.
- Not there yet: the face is still plainer than the sheet, the mouth most of all; the hair hangs straighter; the helm has fewer dents
  and no engraved lines; the scarf is smoother than coarse wool.
- On purpose: the red is brighter than on the sheets.

## How hard he is (22 Dec 2026)

`node tools/sim.mjs` lets the machine fight without pictures. Before the new look, 9 fights each: skill 0.3 won 2, 0.45 won 5,
0.65 won 7, 1.0 won 9. Lengths 112 to 208 seconds. Skill is a guess at people, not measured on people.

### Three ways (23 Dec 2026, DIFFICULTY.md)

The machine against the final build, `node tools/sim.mjs --way ...`. Skill 0.45 stands for a first evening, 0.7 for a good player, 1 for somebody with years of it. A guess at people, not measured on people.

| way | skill 0.3 | 0.45 | 0.7 | 1 | seconds |
|---|---|---|---|---|---|
| calm | 6 of 6 | 5 of 5 | | 6 of 6 | 151 to 242 |
| knight | | 2 of 8 | 8 of 8 | 8 of 8 | 131 to 234 |
| mountain | | 0 of 12 | 2 of 8 | 8 of 8 | 87 to 224 |

Earlier builds of the same day gave knight 0.45: 6 of 12, 3 of 5 and 3 of 8, so call it one win in three. (calm at 0.45 and 1 and mountain at 0.45 were measured before round 3.)

| | calm | knight | mountain |
|---|---|---|---|
| his speed, first and second half | 0.82, 0.94 | 1, 1.15 | 1.10, 1.24 |
| pause between blows, s | 1.5, 0.9 | 1.0, 0.55 | 0.55, 0.20 |
| weight of his blows | 0.6 | 1 | 1.15 |
| time in which a parry counts, s | 0.36 | 0.25 | 0.16 |
| heals, and what one gives | 5 of 55 | 3 of 42 | 2 of 34 |
| a cut while he stands firm / is open | 1.1 / 1.35 | 1 / 1.35 | 0.42 / 1.5 |
| blows held back / feints / chained | none | none | 38 % / 22 % of overhead blows / 50 % |
| a rage near the end | no | no | once, 15 s |

## Sound (22 Dec 2026)

`node tools/audio-check.mjs` renders a whole fight's sound and measures it: -18.7 LUFS over all, loudest peak -1.3 dBFS, the valley about
10 dB below the fight. Measured and looked at as a spectrum. Nobody has listened to it yet.

## Critic rounds (at most 4)

Each critic is a separate agent that did not build anything, looks at frames or plays, and may not change a file.

### Round 1, movement only (23 Dec 2026)

Verdict: "good indie: a few single poses reach good console level, but the weight shifts, reactions and jumps are well short of a big studio."
It named 10 major points. Answers, all without moving the moment a blow lands or a window opens:

- the king's leap had no push-off: a deep crouch, hips first and toes last, one knee high, the other leg behind him
- the warrior's jump the same: squash, stretch, both knees up, reach for the ground
- the killing blow had no reaction: the head is driven down, then thrown back. His lying down was left as it is, because Prasen loves it
- the king struck with his arms: he turns away and puts his weight back, the front foot falls before the blade, and he goes down into the grab
- the parry cost nothing: he is driven back more than a metre, heels ploughing the turf, one knee nearly down, and thrown half round
- the reel looked like a threat: two steps back, down on a knee with a hand in the grass, the head comes up last
- the roll floated: lowered until head, back and hips touch the ground one after the other (measured)
- run and sprint: elbow at the ribs at a right angle, more lean flat out
- the walk crept: straighter standing leg, hips over the standing foot, wider track
- the camera lost his crown in the leap, and a see-through blade covered the parry: the eye draws back in the leap, a striking blade is never see-through
- not answered: the rhythm of the three cuts (Prasen asked to keep the feel), the way he stands up (Prasen loves it)

### Round 2, looks (23 Dec 2026)

Verdict: "a strong indie game: the wide shots come close to a good console game." 9 major points. Answers:

- the last picture stood behind a pillar and a boulder: the eye now looks for a side on which nothing is in the way
- splinters between his stones: what is stretched between two plates is left out and one sees the dark core
- gold like lava in the second half: thin, in the cracks, brightest about the heart, dying away toward hands and feet
- the climb floated: his feet are set on the real stone, felt out once as he sets off
- the waterfall ran between his legs: it leaves the shoulder and falls beside the leg, and is only spray in a leap
- dust like beige murk: it thins out between the eye and the warrior and near the lens, lit from above
- trees like cut-outs, too bright in the shade: groves with clearings, more heights, hill shadow, less light through them
- smeared slopes: a clean edge between rock and turf, bushes, small stones
- the face like clay: see below, partly
- not changed: flowers, menus and the sword-red cape, which Prasen likes as they are

### Round 3, a critic who played it with real keys (23 Dec 2026)

Verdict: "a beautiful, readable boss fight with a superb ending, but not ready to show until points 1 and 2 are fixed." It played nine fights
(knight careful: lost three, won one; masher: stuck; calm masher: lost one, won one; mountain: lost one, one unfinished). Answers:

- hammering on him at half strength started the armour burst again and again, for ever: it comes once now, nothing interrupts it, and a new rule in the hunt watches for it
- in the mountain way his feet drifted apart (up to 16 m) until he floated, and the stomp landed in odd places: his feet come back under him while he winds up (8.5 m at most in 85 minutes of fights, in a stride)
- the stomp hint named the key 1.5 s too early: now "wait for the ring", "get away from his foot", and the key only when it is time
- standing at his feet and hammering was the best way to win: after the second stomp in a row he takes two long steps back and swings
- a heal asked for on the ground was lost: it is given as soon as he is up, and a cut no longer pushes it out; the hint comes only when he can heal
- a double click in the menu could pick the hardest way: the first third of a second does not count
- close to him the warrior sank behind the bars, and after a death near him he was out of sight: both fixed
- his own bar was thin: wider and thicker, still quiet
- not changed: what a parry is worth

### Round 4, the last one (23 Dec 2026)

Verdict: "a strong indie game, clearly below big-studio level. The wide valley shots and the waking giant would stop someone scrolling, but up close and in fast poses his body falls apart."
Three major points were left. All were worked on afterwards, and **no critic has judged these answers**; I looked at the pictures myself:

- his joints tore into shreds: every stone follows one bone now and keeps its shape; where the armour has burst one sees a closed dark core with thin gold veins instead of a ragged skin. A few loose scraps are still there in the widest poses
- the slab hid the parry at the moment it happened: it opens in front of him, only as wide as he is, and the eye steps to the side of a blow that is coming
- the warrior was lost in the crown after the last blow: what stands before him there opens too

And from its smaller points: fewer stomps in a row, thinner gold, the waterfall is only spray while he moves fast, knees up in the jump, darker chips.
Not done: near trees still look like stacked strips, the middle slopes are softer than the grass, close to him his crown can leave the frame.

## Starknight's helm (HERO-HELM.md, replaces every face note)

- The face is gone. A closed helm sculpted to the proportions measured on sheet-3 (width 0.17 m, height 0.245 m, one slit that falls 18 mm to
  the sides, lower edge y = -0.109 + 0.288 |x| - 0.247 z): round skull with crest, riveted band, flared tail, keeled plate in four flat faces,
  five breathing holes low on his left, one old cut across the keel. The dark inside is dark; a wet eye far back can catch the sun, nothing glows.
- Closed gloves, a shoulder of a dome over two loose plates, striped sleeves, no patches on the leather, more wool in the scarf, hair only at the back.
- He acts with the body: head up at the king, breath in the shoulders, a slump when it is over.
- Found on the way: the hero's mesh had hairline cracks where sculpting blocks meet (570 open edges on the body). Flat solids look nearer than
  they are, so neighbours disagreed about what melts there. Now culled by real distance: 24 left on the body, 0 on helm, hands, skirt, shoulder.
- New comparison: stills/check/hero-side-by-side.jpg (not committed).

## Closing checks (23 December 2026, final code)

- Hunt: 60 clumsy fights, 88 minutes. Hidden 0.05 s at most, one press lost while free, no sliding foot step, nothing endless. The rest is listed in GLITCHES.md.
- How hard (the machine plays, eight fights each; skill 0.45 stands for an average player): calm, skill 0.3: 8 of 8. knight, 0.45: 1 of 8; 0.7: 8 of 8. mountain, 0.45: 0 of 8; 0.7: 4 of 8; 1: 8 of 8.
  A won knight fight lasts 2.5 to 4 minutes. Average players may need more than the 3 to 5 tries in the brief: 1 of 8 now, 2 of 8 in an earlier run.
- Speed: 100 fps at 1080p on high, slowest one percent 62 fps, after the last fix: never more than two pictures on their way to the card, coarser stones far off. Before it was 47, and I had wrongly blamed another program. PERFORMANCE.md has the table.
- Real keys, rough handling, world-check: all fine. The recorder was tried for two seconds: picture, sound and join work. The film itself was not rendered.
