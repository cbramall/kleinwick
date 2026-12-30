# Kleinwick: The Ten-Second Christmas Eve

[![The village of Kleinwick at night: lit shops around a giant Christmas tree, with a tin giant reaching for the star](preview.jpg)](https://cbramall.github.io/kleinwick/)

It is Christmas Eve in Kleinwick. Again. The same ten seconds keep happening, over and over, and morning never comes.

Kleinwick is a small mystery game set in a live 3D village that runs in your browser. Follow the robin to find out where Christmas morning went, or ignore the mystery and just explore.

### [▶ Play Kleinwick](https://cbramall.github.io/kleinwick/)

It's free, with nothing to install and no account to make. Best with the sound on.

| | |
|---|---|
| ![Blech, a tin giant in a knitted scarf, with a cat in his tummy window](docs/blech.jpg) | ![A chestnut cart with red wheels, strung with lights](docs/chestnut-cart.jpg) |
| ![Villagers with full mugs in the beer garden, under a giant pretzel](docs/beer-garden.jpg) | ![Two children, a dog and a cat with a snowman in a top hat](docs/snowman.jpg) |

## Contents

- [Two ways to play](#two-ways-to-play)
- [Controls](#controls)
- [Things to try](#things-to-try)
- [Browsers, phones and download size](#browsers-phones-and-download-size)
- [Run it yourself](#run-it-yourself)
- [How it works](#how-it-works)
- [Project layout](#project-layout)
- [Tests](#tests)
- [Changing things](#changing-things)
- [Credits and licenses](#credits-and-licenses)

## Two ways to play

**Solve the mystery.** The robin leads you through twelve stops in four chapters. Each stop gives you a clue and a reason to visit the next one. The pocket watch opens a notebook with the story so far, and your clues are kept between visits, so you can leave and carry on later.

**Just explore.** Fly anywhere, visit anyone and press every button. **Show guide** hangs a garland of baubles across the top of the screen. Each bauble takes you to a different part of the village.

You can switch between the two at any time.

## Controls

| Mouse and keyboard | What it does |
|---|---|
| Point | See who's who |
| Click | Visit them |
| Drag | Look around |
| Scroll | Fly in and out |
| Right-drag, or Shift + drag | Wander sideways |
| `W` `A` `S` `D` | Stroll |
| `Q` `E` | Turn |
| Arrow keys, then `Enter` | Move from thing to thing, then look closer |
| `F` | Follow the robin (mystery only) |
| `R` | Reset the view |
| `M` | Hush the music |
| `Esc` | Close what's open, or go back to the wide view |

| Touch | What it does |
|---|---|
| Tap | Say hello |
| Tap again | Visit them |
| Drag | Look around |
| Pinch | Fly in and out |
| Slide two fingers | Wander |

The **i** button in the corner shows these in the game.

## Things to try

These buttons appear on the cards when you're just exploring:

- Ring the church bell
- Wind up Blech, the tin giant
- Tip the snowman's hat, more than once
- Switch the lights on the great tree
- Ask the accordion player for a tune
- Shake the chestnut pan, then watch the dog
- Post a letter
- Ride up in a gondola
- Look through the telescope

The **♪** button changes the music: an original tune called "Half a Song", three carols, or just the snow.

## Browsers, phones and download size

Kleinwick needs a recent version of Chrome, Edge, Firefox or Safari with WebGL 2. It's best on a computer.

| | Computer | Phone or tablet |
|---|---|---|
| First download | About 19 MB | About 15 MB |
| Surface textures | 1024 px | 512 px |
| Fine detail | Appears from further away | Appears only up close |

Touch devices get the lighter version automatically. If a phone's browser runs out of memory, the game reloads in an even lighter version and keeps your clues.

If your device is set to reduce motion, the game calms its movement.

Your clues and sound settings are saved only in your own browser. The game itself has no accounts, ads or tracking.

## Run it yourself

There's no build step and nothing to install. The game does need a web server, because browsers won't load its files straight from a folder.

```bash
git clone https://github.com/cbramall/kleinwick.git
cd kleinwick
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Any other static web server works too.

To see the lighter versions on a computer, add `?lite=1` (phone and tablet) or `?lite=2` (the lightest) to the address.

## How it works

Everything is plain JavaScript modules, HTML and CSS. The only library is [three.js](https://threejs.org), which is included in the repository.

- **The village** was modelled in Blender and is drawn live, not played back as a video. Everything that moves by itself follows a ten-second loop, which is also what the story is about.
- **The look** comes from custom shaders. Shared textures give wood, stone, wool, tin and snow their surface, stored shading darkens the corners, and stored lamplight keeps the many lamps cheap to draw. Each frame then gets moon shadows, a reflection in the pond and a soft glow.
- **Near and far versions** keep it fast. Houses, props and villagers have a detailed shape for close up and a simpler one for further away.
- **The download** is kept small by packing the shapes tightly, guessing each corner from the ones before it and storing only the difference. Textures are AVIF, with WebP for browsers that can't read it.
- **The sound** is made in the browser as you play. There are no audio files.
- **The camera** plans its flights so that it doesn't pass through walls.

## Project layout

| Path | What's inside |
|---|---|
| `index.html`, `village.css` | The page, its menus and paper scrolls |
| `play.js`, `play/` | The game: camera controls, cards, robin, notebook, guide and ending |
| `stage.js`, `stage/` | The 3D village: loading, light, shaders, movement and drawing |
| `stories.js` | The story and most of what the villagers say (**full of spoilers**) |
| `alive.js` | Villagers' chatter, and what flies over the rooftops |
| `music.js` | All the music and sound effects |
| `soft.js` | Smooths the light across the older, simpler shapes |
| `village.json`, `village_new.bin.gz` | The base village and how everything moves |
| `pilot.json`, `pilot.bin.gz` | The detailed shapes |
| `pilot_n*`, `pilot_c*`, `pilot_ao*` | Textures for surface bumps, color and corner shading. `_small` is for phones |
| `test/` | The automatic playthrough |
| `docs/` | Pictures for this page |

The Blender files and the scripts that prepare the models aren't in this repository.

## Tests

The game can play itself. Start a web server as above, then open:

<http://localhost:8000/test/?only=mystery,explore,phone,phone-explore>

It presses the same buttons a visitor would, from the first stop to the ending, at computer and phone sizes, and lists what passed and failed. It takes about a minute and never touches your saved clues.

- `?only=` picks which parts to run, separated by commas: `mystery`, `explore`, `phone`, `phone-explore`
- `&shots` also keeps a small picture of each stop

## Changing things

- **Words:** edit `stories.js`. The guide's signs are in `play/tour.js`.
- **Buttons on the cards:** see `ACTS` in `play/cards.js`. The animations are in `stage/moments.js`.
- **Guide stops:** add to `STOPS` in `play/tour.js`. Each view is a position, two angles, a distance and a line for the sign.
- **Music:** add to `TRACKS` in `music.js`.

Run the tests afterwards. The live site is served by GitHub Pages from the `main` branch, so anything pushed there goes live within a few minutes.

## Credits and licenses

Kleinwick is released under the [MIT license](LICENSE): you're welcome to use, change and share it, as long as you keep the license notice. These parts come from elsewhere:

- [three.js](https://threejs.org), MIT license: see [`three.LICENSE.txt`](three.LICENSE.txt)
- [Mountains of Christmas](https://fonts.google.com/specimen/Mountains+of+Christmas) by Tart Workshop, Apache License 2.0: see [`festive.LICENSE.txt`](festive.LICENSE.txt)
- "O Tannenbaum", "Silent Night" and "Deck the Halls" are traditional carols, arranged in code. "Half a Song" is original.
