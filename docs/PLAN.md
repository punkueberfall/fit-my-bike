# Fit My Bike plan

Browser app for fitting road, gravel and triathlon bikes. Static site, no backend, no account.
Every recommendation says what to change, why it matters, how sure we are, and which source backs it.

## Decisions (2026-12-25)

| Topic | Decision | Why |
|---|---|---|
| Platform | TypeScript web app on GitHub Pages | A link is enough, works on phones, videos never leave the device |
| Role of AI | Pose AI measures, cited rules decide | A language model inventing angles is neither reproducible nor citable |
| Language model | Optional, user's own API key | Reads geometry screenshots, answers questions. Everything else works without it |
| Geometry data | Own open database, manufacturer pages only, source link per bike | Geometry Geeks and Bike Insights prohibit scraping; no open API found |
| UI language | German and English | Code and docs in English |
| License | MIT | Code. AGPL projects (e.g. guzlz/ai-bike-fit) are not copied from |

## Core idea

One side-view model of rider and bike drives everything. Origin is the bottom bracket, x forward, y up, mm.

    frame geometry + cockpit -> contact points (saddle, hands, pedals)
    body measurements        -> segment lengths
    both                     -> joint angles over the full pedal stroke

- Simple fit: the model predicts the angles, rules compare them with the target ranges.
- Video fit: the camera measures the same angles, the same rules judge them.
- The 2D/3D view draws exactly these points, so the picture can never disagree with the numbers.

## Phases, each ends with a check

1. **Simple fit, end to end.** Rider, mobility checks, pain, manual geometry -> reasoned result + 2D/3D model.
   Check: unit tests on hand-calculated geometry; full run in a real browser.
2. **Geometry sources.** Bike database, PDF and pasted table (local), screenshot (API key), frame size advice.
   Check: every database entry passes the schema and plausibility test; import tested on real charts.
3. **Side video.** Pose in the browser, stroke model, angles with confidence range, capture quality.
   Check: synthetic signals with known angles; sample videos compared with OpenVelo's output.
4. **Front and rear video.** Knee tracking, pelvic drop, left/right differences.
   Check: synthetic signals; reported as observations where the literature has no threshold.
5. **Release.** README, CI, GitHub Pages, contribution guide for bikes.
   Check: clean clone builds, tests pass, published page works.

## Honest limits

- Not a medical device. Red-flag symptoms lead to "see a professional", not to a millimetre value.
- 2D pose tracking has an error of several degrees. Results near a range edge are never reported as a fault.
- Change one thing at a time, in small steps, then measure again.

## Not in version 1

Accounts, cloud sync, live camera analysis, aerodynamics estimates, tyre pressure, native apps.
