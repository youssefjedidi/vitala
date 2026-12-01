# Vitala

SOEN 357 Phase 3, Group SOEN-357-S. V4 continues the merged V3 and supports three tasks: apply a plan, record a planned workout, and log food to update daily totals.

[Public repository](https://github.com/youssefjedidi/vitala) · [Frozen V1 source](https://github.com/youssefjedidi/vitala/tree/v1)

V4 is based on merged V3 commit `c080f678052d541d1d58141c491efe289063d042`. Keep the earlier testing versions unchanged and record each version's exact deployment URL. The GitHub workflow runs the tests and production build; it can also be started manually from Actions.

## Run locally

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5200 --strictPort
```

Open http://127.0.0.1:5200/. For the production build:

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 5201 --strictPort
```

Open http://127.0.0.1:5201/. Cloudflare setup is in [DEPLOYMENT.md](DEPLOYMENT.md).

## V4 changes

- A short note explains the one-minute minimum for a sub-minute timer and says the duration can be edited before saving. The note uses the card's full width. Guided review uses a full-width duration field; run review keeps Duration and Distance together.
- An empty food portion gets a plain-language instruction and an example in the selected unit. The original 1–5000 g limit, unit conversions and nutrition calculations are retained.
- The existing 20 tests are retained, with three additional test groups for the new guidance and unchanged portion validation. These technical checks do not establish participant usability or UX outcomes.

V4 keeps the existing `vitala-phase3-v3` storage format and key. Its separate website origin isolates it from the V3 deployment.

## V3 changes (retained)

- Guided workouts cannot save without a logged set, a completed timed exercise, or positive elapsed time. The error explains how to continue; partial workouts remain supported. Finish opens a duration review screen: timed workouts prefill rounded elapsed minutes, and untimed workouts require an actual duration. Confirm or correct before saving. Running retains its existing manual duration review.
- Daily calorie progress names the eaten amount, daily target and remaining or over-target balance in visible text and the accessible progress label.
- V3 uses `vitala-phase3-v3` browser storage. Participant results and technical verification are recorded separately in the team report.

## V2 changes (retained)

- Nutrition puts Add food above a combined intake and nutrient-goals card. Each nutrient keeps its label and gram target, with a separate colour for its progress bar. Edit goals stays in the card header; the diary is one row and Meal ideas expands when needed.
- Workout keeps a compact planned-session card. Start workout opens the guided session directly; View exercises opens the complete routine and plan controls. Future sessions show the scheduled date and explain that saving today completes that scheduled session. The details screen has expandable exercise instructions and a pinned Back to workouts / Start workout row. The timer still starts manually.
- V2 stores data under `vitala-phase3-v2`, separately from V1; V3 uses its own key. The original calorie and portion calculations, meal confirmations and save/retry paths are retained.

The preserved V1 test deployment is https://ae9630e3.vitala-soen357-phase3.pages.dev/. The V2 branch preview is https://v2.vitala-soen357-phase3.pages.dev/. Record the exact deployment URL used in each Round 2 session as well.

## Features carried from V1

- Planner accepts multiple goals and shows how sessions fit the selected days. Lose weight and Maintain weight require a choice between them.
- Active workouts put the exercise and its instructions first, with a smaller timer. Per-set reps, weights, undo and finish/save remain available.
- Add food stages one or more foods in a named meal. Save meal updates the diary and totals; editing and removal work on the saved meal.

The exact Output C input is `Vitala-Output-C-0.0.5.zip`. Include it separately in the team's `00_Output-C` folder. Its SHA-256 is `3af46d3ab0a4d260df3c4a4c73a2ddfd2a849f8ce145f8040ac27a26904b3558`. The [published Output C](https://vitala-soen357-c.youssefjedidi2005.workers.dev/) remains separate. V1's `vitala-phase3-v1` browser data is left untouched.

## Start a participant session

Open `/?moderator=1`, choose Moderator controls, then Reset sample data. Return to `/` for testing. Reset affects this browser and website address only. Moderator controls also offer a deliberate meal-save failure for recovery checks.

The demo day is fixed at Sunday, November 8, 2026. Select Sunday when testing today's planned workout. Otherwise the next scheduled session is shown; Start workout lets the participant do it today and saving fulfils that scheduled slot. The starting day has two meal entries totalling 1,180 kcal and an editable target of 2,100 kcal. Four saved workouts total 120 minutes. Use the team's shared task scenarios and record template for participant sessions.

## Calculation rules

Each food's nutrients equal its per-100 g values multiplied by portion grams and divided by 100. One ounce is 28.349523125 g. Cups appear only when the food has a catalog conversion; changing units preserves the underlying weight. Daily calories round after summing. Manual entries without calories use protein × 4 + carbohydrates × 4 + fat × 9.

For example, 150 g of cooked white rice contributes 195 kcal and 100 g of roasted chicken breast contributes 165 kcal. Saving both in Lunch adds 360 kcal: the day becomes 1,540 kcal, with 560 kcal remaining against the starting target.

Guided workouts show elapsed minutes rounded to a whole minute with a minimum of one before saving. Untimed workouts require the user to enter actual minutes; the planned duration is never credited automatically. The confirmed whole-number duration (1–360 minutes) is recorded. Sets keep their individual reps and weights.

## Limits and sources

Plans use fixed presets. Meal ideas and their calorie estimates are fictional examples. Applying a plan does not calculate a personal calorie target. There are no accounts, server database, cloud sync, GPS or external recommendation service. Saved entries stay in this browser; unfinished forms and workouts do not survive a reload. Exercise drawings are schematic aids, not validated coaching material.

Food search runs locally with 5,993 Canadian Nutrient File entries. Source credit and licence are in [Canadian-Nutrient-File.txt](public/licenses/Canadian-Nutrient-File.txt); Inter's licence is in [Inter-OFL.txt](public/licenses/Inter-OFL.txt).

Technical checks do not establish participant usability or UX outcomes. Keep the version being tested fixed throughout each round and record its deployment URL with the results.
