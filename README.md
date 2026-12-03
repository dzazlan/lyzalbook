# Lyzal's Sticker Book

A cozy sticker collection book for iPad (landscape). Take or choose a photo, and the magic scissors cut out the main subject and turn it into a white-bordered sticker. Then stick it anywhere in the book.

## Features
- Book with page-turn physics: drag a page with your finger, flick it, or tap the arrows / page edges
- Automatic subject cutout that runs on the iPad itself, with erase / bring-back brushes for touch-ups
- White die-cut border (thin, medium or thick)
- Free placement: drag, pinch to resize, twist to rotate (or use the round handle)
- Peel-off and stick-down animations, plus page and sticker sounds
- Sticker names and "collected" dates
- Save any sticker to Photos or AirDrop it to a phone (with border, or just the cutout)
- Add more pages any time

## Run it
Turn on GitHub Pages (Settings → Pages → Deploy from branch → `main` / root), then open the Pages link on the iPad in Safari. Use **Share → Add to Home Screen** to get a full-screen app.

Stickers are saved on the iPad in the browser's storage. Opening it from the Home Screen icon helps Safari keep them safe.

## Notes
- The first cutout downloads the cutout model (about 40 MB) and needs the internet. After that it's cached.
- Cutouts use [@imgly/background-removal](https://github.com/imgly/background-removal-js) (AGPL-3.0), loaded from jsDelivr.
