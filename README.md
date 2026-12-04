# ParkEd

A parking game that teaches reading and math. No ads. Powered by Adlergic Labs.

The whole game is one self-contained web page, `docs/index.html`, that runs in a modern browser on a tablet, phone or computer. It has 40 levels and 11 cars.

## Build

Needs Node 18 or newer. The build installs nothing.

    node build.js          # writes docs/index.html, the published game
    node build.js --test   # writes dist/test.html, with the hooks the tests use

## Layout

- `src/shell.html`: the page skeleton
- `src/style.css`: all styles
- `src/js/`: the game code, joined in file-name order
- `src/brand.json`: outlines of the ParkEd sign logo and the "powered by Adlergic Labs" line. Generated; don't edit by hand.
- `build.js`: joins everything into one page
- `docs/`: what GitHub Pages serves: the built game (`index.html`) and its home-screen icon
- `test/`: the checks below

## Tests

    node test/fuzz.js     # every level's questions are well formed, with exactly one right answer
    node test/solve.js    # every level can be finished
    node test/shots.js    # plays through the built page in Chrome at tablet and phone sizes
    node test/drive.js    # drives a level with the keyboard only
    node test/live.js     # opens the public link the way a signed-out visitor would

Before the browser tests (`shots`, `drive`, `live`):

- build with `--test`
- run `npm ci` inside `test/` for the fonts they serve locally
- they expect Playwright and sharp under `/opt/npm-tools/node_modules` and Chrome at `/usr/bin/google-chrome`; change those paths for your machine

`shots.js` throws one error named "test boom" on purpose, to check that an unexpected error is shown on screen.

## Things to know

- Progress is saved under the key `park-it-save-v1`. Don't rename it, or players lose their progress.
- Andika and Bungee load from Google Fonts. The game falls back to system fonts when they can't load.
- A new player starts as "Driver" and sets a name and gamer tag on the License screen.
- No license has been chosen, so all rights are reserved.
