# Word Pals

Word Pals is a big-letter spelling game for toddlers. A child hears a word, sees a picture, and taps or drags the letters into place. Stars stay on the device. Hold the paw for three seconds to open the grown-ups page (who is playing, word lengths, letter sounds, and reset).

This folder is the static site. GitHub Pages serves it at [https://mhardw3.github.io/word-pals/](https://mhardw3.github.io/word-pals/).

## Add a word

Edit [`js/words.js`](js/words.js). Copy a line into the group with the same letter count, and add a picture at `images/<word>.jpg` (about 600px JPEG).

- `word` — lowercase spelling the child builds
- `emoji` — fallback if the picture cannot load
- `image` — illustrated picture, such as `images/cat.jpg`
- `scene` — background theme: `home`, `farm`, `sky`, `road`, `garden`, `water`, `night`, `food`
- `say` — friendly word the voice says, such as `Cat`
- `pronounce` — optional respelling when a voice says `say` wrong (`lion` → `Lye-un`)
- `sound` — optional second line after a correct answer, such as `Meow`

```js
{ word: "cat", emoji: "🐱", image: "images/cat.jpg", scene: "home", say: "Cat", sound: "Meow" },
```

After you add files, bump `CACHE` in [`sw.js`](sw.js) and add the new picture to the precache list so phones pick up the change.

## Credits

Letter sounds and the celebration cheer in `audio/` were recorded with the Piper Lessac voice, from the phonemes inside the words (see [`js/clips.js`](js/clips.js)).
