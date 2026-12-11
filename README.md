# Occasion Stylist

Type an occasion, a budget and a deadline. Get a complete outfit: main piece, shoes, an accent, with the size that is in stock and the day it lands.

Built for the Sarvam take-home (case study 2). The AI is Sarvam's; the catalogue is simulated.

## Status of this build

**The deployed demo runs rules-only.** No Sarvam key is configured on the live instance, so `lib/stylist.js` picks the outfits and the page says "demo mode, no key" in the corner.

The model integration is written and tested against a stubbed Sarvam response (`scripts/test-model-path.mjs`), but it has **not** yet been exercised against the live Sarvam API from the public deployment. Set `SARVAM_API_KEY` in the host's environment and it switches to the model; that path is unverified until a real call is made and checked.

![The page after one request, in rules-only mode](docs/screenshot.png)

## Run it

```bash
npm start                       # http://localhost:3000, demo mode, no key needed
SARVAM_API_KEY=sk_... npm start # same app, with the model doing the styling
```

No dependencies and no build step. Node 18 or newer.

## Deploy it

**Render (simplest).** Push this repo, then New → Blueprint, pick the repo, and set `SARVAM_API_KEY` when it asks. `render.yaml` is already here. `npm start` is the whole build.

**Vercel.** `npx vercel --prod` with `SARVAM_API_KEY` set as an environment variable. `vercel.json` maps `/api/*` to the function in `api/index.js` and serves `public/`.

**Anything that runs Node.** `PORT` and `SARVAM_API_KEY` are the only environment variables.

## Which model does what

| Job | Model | Call |
| --- | --- | --- |
| Sentence → brief | `sarvam-105b` | `POST /v2/chat/completions` |
| Brief + shortlist → outfit | `sarvam-105b` | `POST /v2/chat/completions` |
| Voice input (Hinglish, code-mixed) | `saaras:v4`, `mode: codemix` | `POST /speech-to-text` |
| Read the look aloud (optional) | `bulbul:v2` | `POST /text-to-speech` |

That is the wiring in the code. Endpoint paths, model ids and the `api-subscription-key` header were checked against Sarvam's current API docs; none of it has been exercised against the live API from this deployment yet. The key stays on the server and is never sent to the browser.

## The point of the build

The model is not allowed to state a price, a size or a delivery date. It is given a shortlist and returns ids, and the server then checks every pick against the catalogue: does it exist, is it the right gender, is it in stock in the size asked for, does it arrive in time, does the total fit the budget. Anything that fails is dropped and shown on the page under "How this was decided". Empty slots are filled from the rules, and an over-budget outfit is repaired in a fixed order rather than silently trimmed.

That is the difference between a demo that looks right and one that is right.

## Demo mode

With no key, `lib/stylist.js` picks instead of the model, and the page says so in the corner. Same checks, same layout, less taste. Useful for a venue with bad wifi, and it keeps the demo honest about which mode it is in.

## What is simulated

The catalogue: 24 pieces, their prices, per-size stock and delivery estimates. There is no merchant, no cart, no payment and no order.

The verification, the budget repair and the delivery maths are real code, running on every request. The Sarvam client is real code too, but as deployed it is not being called: the live build is in rules-only mode until a key is set.

## Test

```bash
node scripts/test-model-path.mjs
```

Stubs Sarvam's response with a deliberately bad answer (an invented product id, a men's shoe in a women's brief) and checks that the server refuses both, fills the gap and stays inside budget.

## Layout

```
public/          the page
lib/catalog.js   the simulated catalogue
lib/brief.js     sentence -> brief (rules, plus the model's prompt)
lib/stylist.js   filtering, scoring, verification, budget repair
lib/agent.js     the model calls and the merge with the rules
lib/app.js       /api routes
server.js        local server, and any host that runs npm start
api/index.js     the same handler as a Vercel function
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for the longer version.
