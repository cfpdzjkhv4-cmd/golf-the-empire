# Model village empire

Browser concept of the whole game in 3D: a map of Britain, live land auctions, rivals, and 9 or 18 hole clubs that run as a business.

Run it with `python3 -m http.server` in this folder, then open http://localhost:8000.

* `map.js` the map model, `front.js` its screens, `empire.js` market, auctions and rivals
* `land.js` course generator and shot physics, `rate.js` rates holes in the background, `club.js` the business rules
* `world.js` the course model, `kit.js` city, town, village, farmland and hills around it, `game.js` ties it together
* `data.js` is generated from the plots, towns and map in GameCore

Not in it: saving, events, challenges, the tutorial, administration deadlines for debt. three.js is in `vendor/` under its MIT licence.
