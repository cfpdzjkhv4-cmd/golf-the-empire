# Model village concept

One playable hole that tests a new direction for the game: a 3D model on a plinth, land you sculpt, a hole you can play yourself, and forty golfers who show whether the design works. It is a concept in browser code, not part of the app. Nothing in the app or GameCore depends on it, and Harry has not yet agreed the direction.

* `land.js`: heights, surfaces, ball physics and the forty golfers.
* `world.js`: everything drawn. `game.js`: tools, shots, scoring, camera. `percy.js`: Percy's lines.
* `vendor/`: three.js (MIT licence, included).

To run it: `python3 -m http.server` in this folder, then open http://localhost:8000.
