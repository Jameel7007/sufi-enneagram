# The Sufi Enneagram

**Live: https://jameel7007.github.io/sufi-enneagram/**

![The brass enneagram by candlelight, its three leaves unfolded](docs/readme/candle.jpg)

An inlaid-brass instrument you fold by hand, after Laleh Bakhtiar's reading of the enneagram. Three leaves mark three missing virtues. Turn each over its hinge and it lands exactly on that virtue in balance. When all three are in, the centre opens and candlelight gives way to noon.

![The same instrument at noon, with all three leaves folded in and the centre open](docs/readme/noon.jpg)

The layout is Bakhtiar's; the names of the nine illnesses are Naṣīr al-Dīn al-Ṭūsī's. The figure has no confirmed drawing before Gurdjieff showed it in 1916. [docs/sources.md](docs/sources.md) traces each claim and says which ideas are this piece's own.

## Run it

    npm install
    npm run dev            # http://localhost:5261
    npm test               # geometry proofs
    node scripts/smoke.mjs mouse|touch|keys|perf   # real input, dev server running
    npm run build          # dist/
    npm run build:single   # one self-contained HTML file

| File | What it does |
|---|---|
| `src/geometry.js` | The figure as numbers: points, hinges, balance points, the 1-4-2-8-5-7 walk |
| `src/content.js`, `src/about.js` | All the words. Sources in `docs/sources.md` |
| `src/art.js` | Draws the engraving three times: colour, material, height |
| `src/bake.js` | GPU pass that turns those drawings into worn metal, and makes the stone table |
| `src/instrument.js`, `src/candle.js` | The 3D parts |
| `src/light.js` | Candle, sun, and the two rooms the metal reflects |
| `src/main.js` | Input, animation, page |

Every push to `main` tests, builds and publishes the site.

Code: MIT, © Thomas Mooney. Fonts: Gentium Book Plus and Reem Kufi, SIL Open Font License.
