# Honda Jazz Hybrid · Walkaround

[Open the interactive tour](https://ph7klw76.github.io/car/)

Drag the car to turn it or use the arrows. The **Actual photo** preview follows the camera. Select it to inspect the full photograph. From the opening view, turn right once for the scuffs on the right rear wheel arch.

Turn on **Hotspots** for additional close-ups, including cabin views. **Condition notes** links directly to four areas of wear. Select **67,127 km** to see the photographed odometer reading.

## Inspection photos

The eight areas contain 53 photos. Select **Photos** for the full collection or filter it by area. Double-click or pinch to zoom, then drag to pan. Use the arrows to move between shots.

The 3D model uses 16 photographs mapped onto an approximate body shape. The panels, glass and wheel faces have separate mappings. Some details may stretch at seams, and the renderer adjusts brightness and colour for the different garage lighting. Use the full photographs to judge visible wear. The set does not document the engine bay or the underbody and cannot establish mechanical or hybrid battery health.

## Run locally

Download the repository ZIP, extract it, and open `index.html` in a modern browser. The 3D view uses WebGL. The photo browser also works without WebGL. No build step, Google sign-in or external asset service is required.

## Files

- `photos.js` groups the photographs and their captions. Photo numbers match the original camera numbering.
- `photos/` and `thumbs/` contain resized JPEG copies with EXIF removed and the vehicle registration masked where visible.
- `model.js` builds the geometry and maps the smaller copies in `maps/` to the car. `tour.js` controls the camera, angle preview and inspection points.
- `app.js` handles the photo viewer, gallery and notes.
- [Three.js](https://threejs.org/) is bundled under its [MIT license](vendor/three.LICENSE.txt).

