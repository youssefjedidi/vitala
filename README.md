# Vitala

SOEN 357 Phase 3, Group SOEN-357-S. V1 continues the final Phase 2 Output C and supports three tasks: apply a plan, record a planned workout, and log food to update daily totals.

[Public repository](https://github.com/youssefjedidi/vitala) · [Frozen V1 source](https://github.com/youssefjedidi/vitala/tree/v1)

Work on a branch from `main` and open a pull request for changes. Leave `v1` unchanged during participant testing. The GitHub workflow runs the tests and production build; it can also be started manually from Actions.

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

## V1 changes

- Planner accepts multiple goals and shows how sessions fit the selected days. Lose weight and Maintain weight require a choice between them.
- Active workouts put the exercise and its instructions first, with a smaller timer. Per-set reps, weights, undo and finish/save remain available.
- Add food stages one or more foods in a named meal. Save meal updates the diary and totals; editing and removal work on the saved meal.

The exact Output C input is `Vitala-Output-C-0.0.5.zip`. Include it separately in the team's `00_Output-C` folder. Its SHA-256 is `3af46d3ab0a4d260df3c4a4c73a2ddfd2a849f8ce145f8040ac27a26904b3558`. The [published Output C](https://vitala-soen357-c.youssefjedidi2005.workers.dev/) remains separate. V1 uses the browser storage key `vitala-phase3-v1`.

## Start a participant session

Open `/?moderator=1`, choose Moderator controls, then Reset sample data. Return to `/` for testing. Reset affects this browser and website address only. Moderator controls also offer a deliberate meal-save failure for recovery checks.

The demo day is fixed at Sunday, November 8, 2026. Select Sunday when testing today's planned workout; other days offer Start early. The starting day has two meal entries totalling 1,180 kcal and an editable target of 2,100 kcal. Four saved workouts total 120 minutes. Use the team's shared task scenarios and record template for participant sessions.

## Calculation rules

Each food's nutrients equal its per-100 g values multiplied by portion grams and divided by 100. One ounce is 28.349523125 g. Cups appear only when the food has a catalog conversion; changing units preserves the underlying weight. Daily calories round after summing. Manual entries without calories use protein × 4 + carbohydrates × 4 + fat × 9.

For example, 150 g of cooked white rice contributes 195 kcal and 100 g of roasted chicken breast contributes 165 kcal. Saving both in Lunch adds 360 kcal: the day becomes 1,540 kcal, with 560 kcal remaining against the starting target.

Workouts save elapsed minutes, rounded to a whole minute with a minimum of one. Finishing without using the timer saves the planned duration. Sets keep their individual reps and weights.

## Limits and sources

Plans use fixed presets. Meal ideas and their calorie estimates are fictional examples. Applying a plan does not calculate a personal calorie target. There are no accounts, server database, cloud sync, GPS or external recommendation service. Saved entries stay in this browser; unfinished forms and workouts do not survive a reload. Exercise drawings are schematic aids, not validated coaching material.

Food search runs locally with 5,993 Canadian Nutrient File entries. Source credit and licence are in [Canadian-Nutrient-File.txt](public/licenses/Canadian-Nutrient-File.txt); Inter's licence is in [Inter-OFL.txt](public/licenses/Inter-OFL.txt).

Technical checks do not establish participant usability or UX outcomes. Keep the version being tested fixed throughout each round and record its deployment URL with the results.
