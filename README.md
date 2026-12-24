# Kleinwick: The Ten-Second Christmas Eve

A tiny Christmas village stuck in the same ten seconds. Follow the robin to find out why, or just explore.

**Play it: https://cbramall.github.io/kleinwick/**

Click things to visit them, drag to look around, scroll to fly in, right-drag or Shift + drag to pan, W A S D to stroll, R to reset the view. While exploring, Show guide hangs up a garland that takes you round the village. On a touch screen: tap once to say hello and again to visit, drag to look around, pinch to zoom, slide two fingers to wander. Best on a computer; the first visit downloads about 19 MB (15 MB on a phone).

The village was modelled in Blender and is drawn live in the browser with [three.js](https://threejs.org) (MIT, see `three.LICENSE.txt`). Titles are set in [Mountains of Christmas](https://fonts.google.com/specimen/Mountains+of+Christmas) by Tart Workshop (Apache 2.0, see `festive.LICENSE.txt`). There is no build step: serve this folder with any web server, for example `python3 -m http.server`.

## Finding your way around
- `play.js` starts the game and keeps it ticking; its parts are in `play/` (camera, robin, cards, notebook, tour, ending...). The words are in `stories.js`.
- `stage.js` is the 3D village; its parts are in `stage/` (light, shaders, props, camera, moments, picking...).
- `test/` plays the whole game by itself: open `test/` in a browser and it presses every button, from the first stop to Christmas morning, and lists what it checked. Your own clues are not touched. Add `?only=mystery,explore,phone,phone-explore` for everything, `?shots` for pictures.
