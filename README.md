<div align="center">

# Snug

**A watchlist as a little video shop. The things you mean to watch stand on the shelves as tapes. Free, no account, nothing to install.**<br>
Take a tape down, turn it over to read the back, and drop it in the player when you are ready.

[![licence: MIT](https://img.shields.io/badge/licence-MIT-7a3b2e)](#licence)
[![no account, no install](https://img.shields.io/badge/no%20account-no%20install-5c6371)](#how-to-use-it)
[![uploads: none](https://img.shields.io/badge/uploads-none-5c6371)](#privacy)

**[Open it in your browser](https://adi-debug-source.github.io/snug/)** · **[Download it](https://github.com/Adi-debug-source/snug/releases/latest/download/Snug.html)**

[How to use it](#how-to-use-it) · [Adding titles](#adding-titles) · [Keeping your list safe](#keeping-your-list-safe) · [Privacy](#privacy) · [Browsers](#browsers) · [Keys](#keys) · [How it works](#how-it-works) · [Licence](#licence)

</div>

![A video shop shelf of made-up tapes above an old telly, a video player with a tape in it, a red returns box and a bin](docs/snug.webp)

I made this for myself, and I open it from my Dock. It is a watchlist built as a small 3D video rental shop from the VHS days. Everything you mean to watch stands on the shelves as a tape, and you walk in and pick one. I am giving it away because I would rather people used it than paid for it.

## How to use it

Two ways. Open the live page, or download one file and open it offline.

- **The live page:** https://adi-debug-source.github.io/snug/
- **Offline:** [download `Snug.html`](https://github.com/Adi-debug-source/snug/releases/latest/download/Snug.html) and open it in your browser. It is one file, about 1.1 MB, and behaves the same.

The list on the live page and the list in a downloaded copy are separate, because each lives in the browser under its own address. To move your titles from one to the other, save them to a file and load them back in (see below).

It opens with twelve made-up tapes, one of them 'A Lighthouse Called Keith' and one 'My Cousin's Wedding, Tape 2 of 3', so there is something to try straight away. One button clears them out.

Take a tape down and turn it round in your hand: the back has the story, the cast and the rest. Drag it to the video player, or press 'Watch tonight', and the cassette goes in and its cover comes up on the old telly. When you have seen it, drop it in the returns box and put a price sticker on it from 1 to 10. Drop a tape in the bin to remove it. The bin keeps it: click the bin to look inside, then put a tape back on the shelf or delete it for good. If you cannot choose, 'Pick for me' picks one.

## Adding titles

Press 'Add a title'. Only a title and a kind are needed: film, series, anime or cartoon, documentary, short or special, or other. The year, cast, story, where to watch and the rest are optional and typed by hand. It does not look anything up.

As you type, the page draws a cover. There are 62 pictures drawn in code, and a word in the title often picks one ('moon' gets a moon). 'Another cover' shuffles it, or you can use a picture of your own. Titles in any alphabet work. Everything can be edited later. It holds up to 600 titles.

It comes with no real posters and does not fetch any, because those belong to other people.

## Keeping your list safe

The list lives in that one browser, on that one computer, and nowhere else. Clearing the browser's data clears the shop. Safari goes further: it deletes what a website has stored after seven days of using Safari without visiting it, and that applies to the live page.

So keep a copy. List > 'Save it to a file' writes your titles, ratings and pictures to one file, and 'Load a list from a file' brings them back, here or on another computer. When you load, you can add the file to what is already there or swap it in, and a swap gives you one chance to undo it.

## Privacy

Nothing is uploaded. There is no account and no tracking. Once the page itself has loaded, it makes no network requests at all.

## Browsers

Tested in Chrome and Helium on a Mac, and in the engine Safari uses on macOS 27.

Not tested in Firefox, on Windows, on Linux, or on a real phone. There is a phone layout, but I have only checked it at phone size in Chrome. It needs a browser with WebGL 2.

## Keys

- **Tab** move to the shelves
- **arrows** move between tapes
- **Enter** take a tape out
- **Esc** put it back

## How it works

Plain HTML, CSS and JavaScript, drawn with three.js. There are no photographs and no models: every cover, the shop, the telly and the wear on the boxes are drawn in code. `python3 pack.py` (standard library only) packs everything into the one `index.html`. After a change to the 3D code in `page/shop` it also needs esbuild. The checks are in `tests/shop_check.py` and run with `uv run --with playwright python tests/shop_check.py add` (or `many`, `edit`, `bin`, `file`, `bad`, `empty`).

Every tape in the picture at the top is invented.

## Licence

[MIT](LICENSE), apart from three.js (also MIT, `page/vendor/three_LICENSE.txt`) and the typefaces in `fonts/`, which are under the SIL Open Font Licence. Made by [Aditya Kumar](https://github.com/Adi-debug-source), who also makes [Walnut](https://github.com/Adi-debug-source/walnut), [Tokenmeter](https://github.com/Adi-debug-source/tokenmeter), [Bytemeter](https://github.com/Adi-debug-source/bytemeter) and [Off Limits](https://github.com/Adi-debug-source/off-limits).
