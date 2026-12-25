# Fit My Bike

Bike fitting for road, gravel and triathlon bikes, in the browser. Free, open source, no account.
In German and English.

![Result with the side view of rider and bike](docs/screenshot.jpg)

**Every recommendation says why.** What to change, what the setting does, why it applies to you, how sure the
evidence is, and which source it comes from. Where research has no answer, the app says that too.

## Two ways to use it

| | Simple | With video |
|---|---|---|
| You provide | Height, inseam, three mobility checks, any pain | Also 15 to 20 seconds of pedalling from the side, front and rear |
| The app does | Predicts your joint angles with a body model | Measures your joint angles with pose AI |
| Time | About 5 minutes | About 20 minutes with filming |

Pick your bike from the open database, read the maker's chart from a PDF or pasted text, or type four numbers.
The model beside it shows your position in 2D with dimensions, or in 3D.

## AI measures, rules decide

- **Pose AI** (MediaPipe) finds your joints in each frame. A stroke model turns them into angles with a range.
  It runs on your device. Videos are never uploaded.
- **Cited rules** compare the angles with published ranges and suggest the smallest change that gets you there.
  Same input, same answer. All rules are in [`src/core/fit.ts`](src/core/fit.ts), all sources in
  [`docs/evidence.md`](docs/evidence.md).
- **Claude** is optional and needs your own API key. It reads geometry screenshots and answers questions about
  your result. It never sets a value. The key stays in your browser; only the picture or report you send leaves it.

## How far to trust it

- Pose AI is typically off by 3 to 6° at knee and hip. Comparing before and after is more reliable than one number.
- On four sample clips filmed square-on, angles agreed within 3° with
  [OpenVelo](https://github.com/pgeedh/OpenVelo), which uses the same pose model. That checks the calculation, not
  the pose model itself.
- The front and rear analysis is tested with synthetic movement only, not yet with real footage.
- Inseam formulas are a starting point. In studies they left many riders outside the target angle.
- Many fitting ranges are practitioner experience, not research. The app marks each one with a grade from A to D.
- No study shows that bike fitting prevents injuries, so the app does not claim it.

Fit My Bike is not a medical device. With warning signs such as lasting numbness it shows no numbers and sends you
to a doctor.

## Bike database

One JSON file per bike in [`data/bikes`](data/bikes), copied from the maker's chart with a link to the source.
Tests check every file for impossible values. Yours is missing? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Run it

    npm install
    npm run dev

`npm test` runs the tests, `npm run build` creates the static site in `dist/`.

Built with Claude Code. Code is [MIT](LICENSE), other parts are listed in [THIRD_PARTY.md](THIRD_PARTY.md).
