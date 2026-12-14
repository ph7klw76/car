# Honda Jazz Hybrid · Walkaround

[Open the interactive tour](https://ph7klw76.github.io/car/)

Drag the car to turn it or use the arrows. The **Actual photo** preview follows the camera. Select it to inspect the full photograph. Open **Condition notes** to go straight to the photographed scuffs on the right rear wheel arch.

Turn on **Hotspots** for additional close-ups, including cabin views. **Condition notes** links directly to four areas of wear. Select **67,127 km** to see the photographed odometer reading.

## Doors and boot

Tap a door or the boot on the model, or use the five buttons below it. Each opens independently. **Driver** opens the right front door. **Open all** shows all four doors and the raised tailgate together. Rotate to see the inside of each door. Tap an exposed seat or the cargo area to enlarge the corresponding photograph. The thumbnails change with the view. Use **Close all** or **Reset view** to close everything.

## Inspection photos

The eight areas contain 53 photos. Select **Photos** for the full collection or filter it by area. Double-click or pinch to zoom, then drag to pan. Use the arrows to move between shots.

The 3D model combines a shaped silver body, simulated studio reflections, modelled alloys and details from 16 exterior photographs, including the right rear arch and bumper. The doors and tailgate rotate on hinges. Nine interior photos cover the door linings, cabin views and the single available view of the open boot. The model approximates the shape and finish. Lighting, geometry and texture mapping can change the appearance of wear. Use the full photographs to judge condition. The set does not document the engine bay or the underbody and cannot establish mechanical or hybrid battery health.

## Run locally

Download the repository ZIP, extract it, and open `index.html` in a modern browser. The 3D view uses WebGL. The photo browser also works without WebGL. No build step, Google sign-in or external asset service is required.

## Files

- `photos.js` groups the photographs and their captions. Photo numbers match the original camera numbering.
- `photos/` and `thumbs/` contain resized JPEG copies with EXIF removed and the vehicle registration masked where visible.
- `model.js` builds the geometry and maps the smaller copies in `maps/` to the car. `tour.js` controls the camera, angle preview and inspection points.
- `app.js` handles the photo viewer, gallery and notes.
- [Three.js](https://threejs.org/) is bundled under its [MIT license](vendor/three.LICENSE.txt).

