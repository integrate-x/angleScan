# AngleFix QR

A browser-based QR rescue tool for sideways photos of projected codes, posters, and signs. Open `dist/index.html` via a static web server. The app has no backend and does not upload photos; the decoder (jsQR 1.4.0, Apache-2.0) is bundled locally.

1. Add a photo. The app tries an unmodified decode.
2. If that fails, tap the four corners of the QR pattern clockwise from top-left, excluding its white border.
3. Straighten and scan. Review the recovered content before opening a destination.

The bundled sample is synthetic and demonstrates the difference between a failed unmodified decode and a successful rectified decode. The real event code was not used. Missing detail, blur, and glare can still prevent recovery.

Run the geometry tests: `node --test tests/warp.test.cjs`. To regenerate the fixture, make `qrcode@1.5.4` available to Node and run `node tests/generate-sample.cjs`.

## v02
- The scroll film uses an original, silent motion study rendered from the synthetic fixture, not stock footage. Its scrubber also works without scrolling.
- Use Camera opens a live video stream with the browser’s consent. Taking a photo, closing the panel, or leaving the page releases its tracks. The device camera and file upload are fallbacks.
- Press, aim in the magnifier, and lift to place corners. Drag a marker or select a numbered corner to refine it. Zoom cycles through 2×, 4×, and 8×.
- Run `node --test tests/warp.test.cjs tests/camera.test.cjs`. The film can be regenerated with Pillow and FFmpeg using `python tests/render-film.py`.

## v03
The reference-inspired landing page keeps the original crop-and-decode workbench. Hero affordances are wired to the same scanner: the yellow card chooses a photo, the blue card opens live capture, the green switch flips the film between before and after, and the sample action loads a real demo photo. Anton is served locally with its bundled license.

## v04
The live hero controls float while idle and fade out as the scanner comes into view. Reduced-motion preferences disable the decorative effects. The phone layout adds a thumb-reachable Photos / Camera / Demo bar. The editor now rotates photos 90° and exports the corrected image as a PNG, even when the QR itself still can’t be decoded.

Run locally (static files, no packages): `python3 -m http.server 8000 -d dist`, then visit `http://localhost:8000`. Live camera access needs HTTPS or localhost, plus browser permission. Everything runs on the device; no photos or decoded contents are uploaded or stored by the app.
