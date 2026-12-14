# Honda Jazz Hybrid · Walkaround

[Open the interactive tour](https://ph7klw76.github.io/car/)

Drag the silver hatchback to explore it from any side. Choose a blue plus sign to see a photo, or the amber point to inspect the right rear wheel arch. **Condition notes** links directly to four close-ups. Select **67,127 km** to see the photographed odometer reading.

## Inspection photos

The eight areas contain 53 photos. Select **Photos** for the full collection or filter it by area. Double-click or pinch to zoom, then drag to pan. Use the arrows to move between shots.

The 3D model is an illustrative navigation aid based on the vehicle in the photographs. Its shape, finish and proportions are approximate. Use the photographs to judge visible wear. The set does not document the engine bay or the underbody and cannot establish mechanical or hybrid battery health.

## Run locally

Download the repository ZIP, extract it, and open `index.html` in a modern browser. The 3D view uses WebGL. The photo browser also works without WebGL. No build step, Google sign-in or external asset service is required.

## Files

- `photos.js` groups the photographs and their captions. Photo numbers match the original camera numbering.
- `photos/` and `thumbs/` contain resized JPEG copies with EXIF removed and the vehicle registration masked where visible.
- `model.js` builds the car geometry. `tour.js` controls the camera and maps the inspection points to photos.
- `app.js` handles the photo viewer, gallery and notes.
- [Three.js](https://threejs.org/) is bundled under its [MIT license](vendor/three.LICENSE.txt).

