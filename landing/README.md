# Office Hours landing page

Static page, no build step. Open it through any local server:

```bash
python3 -m http.server 4321 -d landing
```

Then go to http://localhost:4321.

Every "Try the sample lesson" button goes through `go.html`, which is the one place the app's address lives. It points at `http://localhost:3000/` for now; change the two URLs in that file when the app is deployed.

## What's in here

- `index.html`, `style.css`, `main.js`: the page.
- `media/`: every picture and clip is a capture of the app running the searching lesson (linear and binary search): lobby, cold quiz, the call, crops of the board.
- `brand/`: the logo mark (a clock whose hands make a check) and the favicon, the same ones the app uses.
- `fonts/`: Inter and Kalam, self-hosted (both under the SIL Open Font License).

The quiz card in the "Did it land?" section uses the lesson's real quiz questions, with answers from a scripted demo run, and says so on the card. Swap in a real student's summary once there is one.
