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


## Version 12 — Design your own book
- Tap **Design** at the top of the app to choose from nine styles (aviation, ocean, space, dinosaur, garden, rainbow, football, classic journal and a blank design), or customize your own.
- Change the cover, binding, paper and background colors; cover layout, finish and pattern; lettering, page ruling, grain and tape/doodles. Add a personal cover photo and edit the cover name, title, inside name and back message.
- The preview is editable without changing the real book until **Save my book** is pressed. Designs are stored locally alongside existing sticker placements and names. Cancelled design changes do not affect the book.
- Paper colors, patterns and decorations are applied to the animated page-curl textures too. The existing physical page-turn and sticker-peel systems remain, with refined fold lighting, lift shadows and sticker backing.
- Sticker saves now wait for local storage writes; retry an unsuccessful save instead of losing an unsaved sticker on reload.

Existing v11 albums are loaded from the same IndexedDB database without clearing their contents. Each iPad/browser installation keeps its own local design and collection; they are not synchronized. Individual PNG exports remain available, but a complete album backup is not yet included.

## Run it
Turn on GitHub Pages (Settings → Pages → Deploy from branch → `main` / root), then open the Pages link on the iPad in Safari. Use **Share → Add to Home Screen** to get a full-screen app.

Stickers are saved on the iPad in the browser's storage. Opening it from the Home Screen icon helps Safari keep them safe.

## Notes
- The first cutout downloads the cutout model (about 40 MB) and needs the internet. After that it's cached.
- Cutouts use [@imgly/background-removal](https://github.com/imgly/background-removal-js) (AGPL-3.0), loaded from jsDelivr.
