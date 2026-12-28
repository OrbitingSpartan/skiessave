# Skies save editor

Edits Skies of Arcadia (Dreamcast) and Skies of Arcadia Legends (GameCube) saves in the browser. USA versions only.

Open it at <https://orbitingspartan.github.io/skiessave/>. The page has no server, so saves stay on your computer.
Keep a copy of your old save until you have checked the new one in the game.

## Files

- `index.html`, `style.css`, `theme.css`: the page, its layout and its colors
- `editor.js`: opening, showing and downloading a save
- `saves.js`: the save formats, with their checksums and encryption
- `names.js`: item names and stats
- `places.js`: the places a save can be moved to

There is nothing to build. To run it locally, use `python -m http.server` in this folder and open <http://localhost:8000>.

This is a fan project, not connected to the makers of the games.
