# Everflow Odyssey · Galaxy branch

This branch extends the original Galaxy Explorer without replacing its WebGL renderer. Open the root to enter the journey mode; append `?astronomy=1` to restore the original astronomy interface. The stage planets are fictional learning destinations, not an astronomical scale model.

- Six stage planets, camera flight, personal stage selection, custom planets, deterministic continent map, local visit records.
- Original copyright and third-party notices remain intact. Three.js, camera flyTo and galaxy scene are reused. Terrain is original deterministic SVG, inspired by procedural map techniques; no Tinyplanet, Planet Terrain or Mapgen4 source copied yet. No continuous 3D surface descent yet.
- Crowd distribution intentionally displays unavailable. A later opt-in backend must provide aggregate counts with a minimum cohort of 10 and suppression for groups below 5; never expose identities. No user records transmitted.
- Stage is self-reported, visits are not knowledge mastery. Math and 408 links are navigation only; English/politics not yet linked. No shared authentication or Everflow cloud sync.
- Run `node .github/scripts/validate.mjs` and `node test/journey-test.mjs`. Actual browser/WebGL verification still required before deployment.

## Local world and task editor

Custom planets can be renamed, recolored or deleted (with confirmation); deletion removes that planet's local tasks and visit records. Each world/subject pair has a checklist of self-reported study tasks. Completion is task completion, not measured knowledge mastery. The state schema migrates existing saves by defaulting tasks to an empty array.

## Publication prerequisite

The fork currently has no GitHub Pages site. Repository Settings → Actions → General must allow workflows; enable the repository's fork workflows in Actions if needed. Settings → Pages → Source must use GitHub Actions before a deployment can be verified. Do not merge the Galaxy branch merely to bypass browser tests.

## Backup and restore

Export downloads an `everflow-odyssey` v1 JSON file containing only the local stage, custom planets, subject tasks and visit records. Import validates schema, file size and references; it previews counts and requires confirmation before replacing state. Malformed or unsupported backups leave current data unchanged. Backups are not sent to a server. A backup can contain personal learning plans; keep it private.

## Personal ship and stage route

Six standard study stages are connected by dashed 3D arcs. Earlier segments reflect self-reported stage order, not verified mastery. The personal ship follows the explicitly selected current stage; exploring another planet or the next stage never changes personal progress automatically. Custom planets are outside the ordered stage route. Reduced-motion preferences disable ship relocation animations.

## Solar system exploration

The Solar System entry reuses the original Galaxy Explorer solar renderer, planetary textures, orbit/time/scale controls, celestial information cards and fly-to camera. Simplified Chinese is selected on entry. The study universe remains fictional and separate from real astronomy. The Earth learning base shortcut returns to the selected study stage (or launch if unset) without changing the current-stage setting. `?solar=1` starts in the Solar System. No real-time ephemeris or planetary surface physics is claimed. Browser verification remains required.

## Rocky surface prototypes

Mercury, Earth, Moon and Mars have separate deterministic terrain profiles using the existing renderer. These are synthetic landscapes, not real DEM/geographic data or continuous physical planetary descent. Gas giants and the Sun have no solid-surface landing action. Returning to orbit restores pause/control state; terrain resources are disposed. The Earth learning base is a separate fictional study area.
