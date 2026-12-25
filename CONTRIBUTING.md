# Contributing

## Add a bike

One JSON file per bike in `data/bikes/`, named `brand-model-year.json`. Copy an existing one.

- **Only the maker's own website or PDF** counts as a source. Do not copy from Geometry Geeks, Bike Insights
  or Bike Fit Systems: their terms do not allow it.
- `source` is the page where the numbers are, `retrieved` the day you read them.
- Only have an image or PDF of the maker's chart? Link the maker's site and say so in `note`.
- Lengths in mm, angles in degrees, sizes from small to large.
- Required per size: `label`, `stack`, `reach`, `headAngle`, `seatAngle`. Leave out what the maker does not state.
- `type` is `road`, `gravel` or `tri`.
- Do not repair a value that looks wrong. Leave the size out and note it below.

`npm test` checks every file for missing fields, impossible values and top tubes that do not match stack and reach.

### Left out because the maker's chart contradicts itself

| Bike | Size | Why |
|---|---|---|
| Canyon Endurace CF SLX 2027 | 2XL | Stack 622 mm, less than XL (633 mm) although the head tube is 21 mm longer |

## Change a rule

Rules live in `src/core/fit.ts`, sources in `docs/evidence.md` and `src/core/sources.json`.

- Every range needs a source and an evidence grade. No source, no number.
- Say who was studied. Ranges from 12 trained men are not facts about everyone.
- Write the reason for the rider, in German and English, without jargon.
- Add a test with a rider for whom the rule changes the result.

## Develop

    npm install
    npm run dev
    npm test
    npm run build
