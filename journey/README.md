# Everflow Odyssey · Galaxy branch

This branch extends the original Galaxy Explorer without replacing its WebGL renderer. Open the root to enter the journey mode; append `?astronomy=1` to restore the original astronomy interface. The stage planets are fictional learning destinations, not an astronomical scale model.

- Six stage planets, camera flight, personal stage selection, custom planets, deterministic continent map, local visit records.
- Original copyright and third-party notices remain intact. Three.js, camera flyTo and galaxy scene are reused. Terrain is original deterministic SVG, inspired by procedural map techniques; no Tinyplanet, Planet Terrain or Mapgen4 source copied yet. No continuous 3D surface descent yet.
- Crowd distribution intentionally displays unavailable. A later opt-in backend must provide aggregate counts with a minimum cohort of 10 and suppression for groups below 5; never expose identities. No user records transmitted.
- Stage is self-reported, visits are not knowledge mastery. Math and 408 links are navigation only; English/politics not yet linked. No shared authentication or Everflow cloud sync.
- Run `node .github/scripts/validate.mjs` and `node test/journey-test.mjs`. Actual browser/WebGL verification still required before deployment.
