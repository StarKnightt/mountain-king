Before you start: install the skill this prompt uses with `npx -y skills add StarKnightt/world-taste -y`, then read its SKILL.md and follow it.

build "mountain king": a boss fight in the browser with three.js. a sword fight against one giant, at the level of a big studio game. you are one small warrior in a bright mountain valley in the morning. the mountain in front of you opens its eyes, stands up, and you fight it.

the feeling: it is huge and heavy, you are tiny, and every hit matters. somebody who never plays games must stop scrolling and say whoa.

the world (one place, made rich):
- a high green valley in clear morning light: long grass and flowers moving in the wind, old broken stone pillars, a shallow river, snow peaks, big soft clouds, sun low from the side so everything has shape and long light. bright and colourful. no night, no lava, no grey fog, no murky frame anywhere.
- the ground answers the fight: grass flattens, dust and earth fly, cracks stay, pillars break when it hits them, water splashes.

the giant (the star, spend the most time here):
- about 15 m tall. a king made out of the mountain itself: layered rock, moss and grass on the shoulders, small pine trees and a thin waterfall on its back, a crown of broken peaks, warm gold light deep in the cracks and in the eyes. it must read as one body with weight and muscles of stone, not boxes or loose rocks glued together.
- it holds a sword cut from one long slab of rock.
- weight: slow start, fast hit, long follow through, feet that plant and shake the ground, stones falling off with each move. no floating, no sliding feet.
- at least 7 attacks that are easy to read before they land: overhead smash, wide sweep, two step combo, stomp with a ring you jump over, hand grab, thrown boulder, a leap. phase 2 at half health: armour of rock breaks off, the gold inside is bright, it is faster.
- it reacts to you: staggers, looks at you, gets hurt where you hit it, pieces break off and stay on the ground.

the warrior:
- one readable shape: cloth, leather, worn metal, a long red cape or scarf moving in the wind, a clear face or helmet that looks good close up. own design, not from any game.
- real movement: run, sprint, dodge roll, light combo of 3, heavy hit, block, perfect parry that throws the giant off balance, heal, jump. every swing starts in the feet and hips. feet on the ground (ik). no t-pose, no snapping between moves.

the fight:
- hit stop, camera kick, sparks and stone chips, a sound with weight on every hit. blade trail only a thin clean arc.
- the finish: after enough parries it drops to a knee, you run up its sword arm and strike the light in its crown. at the end it lays its sword down, lies down, and is a mountain again with flowers growing on it. quiet. title.
- lock-on camera that always shows both of you and how big it is, never inside rock.
- fair: an average player can win in 3 to 5 tries. fight length 2 to 4 minutes.

screens: main menu, controls, pause, losing screen and winning screen as good as in F:\wave-ride (mouse locked while playing, esc frees it, nothing drawn in 3d behind menus that lags). losing and winning get their own big words, designed for this world. health of the giant as a carved line of stone with gold inside, yours small and quiet. a beautiful loader. keyboard + mouse and gamepad. ?hud=0 for recording.
sound and music made in code: wind and birds before it wakes, then drums and low choir that grow with the fight, silence after the end.
an autoplay mode that fights well, used for the film and for tests.

rules:
- everything is code: no downloaded images, textures, 3d models, animations or sound files.
- own names, own designs, own sounds. nothing copied from any existing game: no known characters, weapons, words, icons or screens.
- 60 fps at 1920x1080 on an rtx 4060 8 GB during the wildest moment of the fight.
- F:\shinobi-duel is my old boss fight and F:\wave-ride my best build. read them to learn (combat feel, menus), never change them. this one must be far above shinobi-duel.
- use my world-taste skill (F:\world-taste\skills\world-taste): read SKILL.md and its references first, choose the art direction, real reference photos into refs/ with refs.mjs (check each), world-check after every big change, slop list. references are never shipped or committed.

first check (do this before anything else):
- build only: the valley near you, the giant waking and standing up, the warrior running, one full exchange (it smashes, you dodge, you hit it 3 times, it staggers) and one parry. these must be final quality.
- write GIANT-CHECK.md with real 1920x1080 stills (valley with the sleeping mountain, eyes open, standing over you, a hit landing, the warrior close up), a strip of 12 frames of it standing up, a strip of 12 frames of the exchange, measured fps, and honestly what still looks fake. add a 15 second screen capture. commit the code, not the pictures.
- stop and wait until GIANT-GO.txt exists. wait with one long-running shell loop that sleeps. it may contain notes: follow them. only then build the rest.

after that:
- a separate critic agent (not you) looks at frames and strips next to the references and lists what looks fake, weak or boring, worst first. MAX 4 rounds, all in PROGRESS.md. one round judges only movement (weight, feet, hits), one plays the fight.
- github repo name StarKnightt/mountain-king, README, star toast and pages workflow like F:\wave-ride with the name changed.
- use pnpm. git init here, commit only as the identity in my global git config. never push, never make a repo.
- when done write RENDER-READY.md with honest stills and wait for GO.txt before rendering the final film (45 to 60 s, 1080p60, 45 Mbps h264, aac). the film starts with the mountain standing up.