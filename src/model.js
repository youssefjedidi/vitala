export const sampleDay = '2026-11-08';
export const storageKey = 'vitala-phase3-v3';
export const macroKeys = ['protein', 'carbs', 'fat', 'fibre'];
export const macroLabels = { protein: 'Protein', carbs: 'Carbohydrates', fat: 'Fat', fibre: 'Fibre' };
export const sampleCalorieTarget = 2100;
export const fitnessGoals = ['Build strength', 'Lose weight', 'Maintain weight', 'Improve endurance', 'Stay active'];
export const defaultProfile = { goal: 'Build strength', days: '3', minutes: '30', equipment: 'Dumbbells', diet: 'Any diet' };

export function planGoals(profile) {
  const selected = Array.isArray(profile.goals) ? profile.goals : [profile.goal];
  return fitnessGoals.filter(goal => selected.includes(goal));
}

export function goalSelectionError(profile) {
  const selected = planGoals(profile);
  if (!selected.length) return 'Select at least one goal.';
  if (selected.includes('Lose weight') && selected.includes('Maintain weight')) {
    return 'Choose either Lose weight or Maintain weight, then continue.';
  }
  return '';
}

export function freshData() {
  return {
    workouts: [
      { id: 'w1', date: '2026-11-02', activity: 'Strength training', minutes: 35, sets: 3, reps: 8, load: 8 },
      { id: 'w2', date: '2026-11-03', activity: 'Running', minutes: 30, distance: 5 },
      { id: 'w3', date: '2026-11-05', activity: 'Strength training', minutes: 25, sets: 3, reps: 10, load: 6 },
      { id: 'w4', date: '2026-11-07', activity: 'Running', minutes: 30, distance: 4.5 },
    ],
    meals: [
      { id: 'm1', date: sampleDay, name: 'Breakfast', protein: 40, carbs: 70, fat: 20, fibre: 10 },
      { id: 'm2', date: sampleDay, name: 'Morning snack', protein: 35, carbs: 60, fat: 20, fibre: 9 },
    ],
    goals: { protein: 140, carbs: 230, fat: 65, fibre: 28, calories: sampleCalorieTarget },
    weights: [{ id: 'wt1', date: '2026-11-02', kg: 79.2 }, { id: 'wt2', date: '2026-11-05', kg: 78.7 }],
    plan: null,
  };
}

export function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && [saved.workouts, saved.meals, saved.weights].every(Array.isArray) && saved.goals) return saved;
  } catch {
    // The prototype can still open with sample data when storage is unavailable.
  }
  return freshData();
}

export function parseNumber(raw, { label, min = 0, max, whole = false }) {
  const value = Number(raw);
  if (String(raw ?? '').trim() === '' || !Number.isFinite(value) || value < min || value > max || (whole && !Number.isInteger(value))) {
    return { error: `Enter ${whole ? 'a whole number' : 'a number'} from ${min} to ${max} for ${label.toLowerCase()}.` };
  }
  return { value };
}

export function validateNumbers(values, rules) {
  const result = {};
  const errors = {};
  for (const [key, rule] of Object.entries(rules)) {
    const parsed = parseNumber(values[key], rule);
    if (parsed.error) errors[key] = parsed.error;
    else result[key] = parsed.value;
  }
  return { result, errors };
}

// An untouched guided session cannot be saved. Untimed progress needs an explicit duration.
export function guidedWorkoutReviewMinutes(session, now) {
  const elapsed = session.elapsed + (session.startedAt === null ? 0 : Math.max(0, now - session.startedAt));
  const recorded = session.exercises.some(exercise => exercise.completed || exercise.loggedSets?.length);
  if (elapsed <= 0 && !recorded) return null;
  return elapsed > 0 ? String(Math.max(1, Math.round(elapsed / 60000))) : '';
}

export const workoutDurationRule = { label: 'duration', min: 1, max: 360, whole: true };

export function workoutDurationNote(elapsed) {
  return elapsed > 0 && elapsed < 60000
    ? 'The timer rounds durations under 1 minute up to 1 minute. You can edit the duration before saving.'
    : '';
}

export function parsePortion(quantity, grams, unit) {
  const empty = String(quantity ?? '').trim() === '';
  if (empty) {
    const example = unit === 'oz' ? '5 oz' : unit === 'cup' ? '1 cup' : '100 g';
    const range = unit === 'g' ? 'Use a number from 1 to 5000.' : 'Portions must weigh between 1 g and 5 kg.';
    return { error: `Enter how much you ate, for example ${example}. ${range}` };
  }
  return parseNumber(grams, { label: 'portion (g equivalent)', min: 1, max: 5000 });
}

export function appendWorkout(data, entry) {
  return data.workouts.some(workout => workout.id === entry.id) ? data : { ...data, workouts: [...data.workouts, entry] };
}

export function calorieProgressDetails(consumed, target) {
  const difference = target - consumed;
  return {
    intake: `${formatNumber(consumed)} kcal eaten of ${formatNumber(target)} kcal daily target`,
    balance: difference < 0 ? `${formatNumber(-difference)} kcal over target` : `${formatNumber(difference)} kcal remaining`,
    value: Math.min(consumed, target),
  };
}

export function totals(meals) {
  const sum = { protein: 0, carbs: 0, fat: 0, fibre: 0 };
  let calories = 0;
  for (const meal of meals) {
    for (const key of macroKeys) sum[key] += meal[key];
    calories += meal.calories ?? (meal.protein * 4 + meal.carbs * 4 + meal.fat * 9);
  }
  return { ...sum, calories: Math.round(calories) };
}

export function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

export function daysAgo(days) {
  const date = new Date(sampleDay + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - days);
  return dateKey(date);
}

export function inPeriod(entries, period) {
  const start = period === 'Day' ? sampleDay : period === 'Week' ? daysAgo(6) : '2026-11-01';
  return entries.filter(entry => entry.date >= start && entry.date <= sampleDay);
}

export function dateLabel(date) {
  return new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
}

export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const suggestedWorkoutDays = {
  1: ['Wed'],
  2: ['Mon', 'Thu'],
  3: ['Mon', 'Wed', 'Fri'],
  4: ['Mon', 'Tue', 'Thu', 'Sat'],
  5: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat'],
  6: weekdays.filter(day => day !== 'Sun'),
  7: weekdays,
};

export function equipmentLabel(equipment) {
  return {
    'Bodyweight only': 'Bodyweight · no equipment',
    Dumbbells: 'Home · dumbbells, mat',
    'Basic gym': 'Basic gym · machines, bench, free weights',
  }[equipment] ?? equipment;
}

export function nextWorkoutDate(days, from, offset = 0) {
  const date = new Date(from + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  for (let day = 0; day < 7; day += 1) {
    if (days.includes(weekdays[(date.getUTCDay() + 6) % 7])) return dateKey(date);
    date.setUTCDate(date.getUTCDate() + 1);
  }
}

export function workoutDateLabel(date) {
  return new Intl.DateTimeFormat('en-CA', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
}

const movements = {
  'Build strength': {
    Dumbbells: ['Goblet squat', 'Dumbbell row', 'Dumbbell floor press'],
    'Bodyweight only': ['Chair squat', 'Wall push-up', 'Glute bridge'],
    'Basic gym': ['Leg press', 'Seated cable row', 'Chest press'],
  },
  'Stay active': {
    Dumbbells: ['Standing march', 'Light farmer carry', 'Dumbbell step-back'],
    'Bodyweight only': ['Standing march', 'Side steps', 'Standing reach'],
    'Basic gym': ['Treadmill walk', 'Stationary cycle', 'Gentle standing mobility'],
  },
  'Lose weight': {
    Dumbbells: ['Standing march', 'Dumbbell step-back', 'Light farmer carry'],
    'Bodyweight only': ['Side steps', 'Chair squat', 'Standing march'],
    'Basic gym': ['Treadmill walk', 'Leg press', 'Stationary cycle'],
  },
  'Improve endurance': {
    Dumbbells: ['Standing march', 'Side steps', 'Light farmer carry'],
    'Bodyweight only': ['Standing march', 'Side steps', 'Chair squat'],
    'Basic gym': ['Stationary cycle', 'Treadmill walk', 'Gentle standing mobility'],
  },
};

const workoutTitles = {
  'Build strength': 'Full-body strength',
  'Lose weight': 'Low-impact movement routine',
  'Maintain weight': 'Stay active at a steady pace',
  'Improve endurance': 'Endurance session',
  'Stay active': 'Build a movement routine',
};

// Fictional menu ideas from a small catalogue for testing dietary preferences.
const yoghurt = { name: 'Yogurt and oat bowl', ingredients: 'Plain yogurt, oats, berries, pumpkin seeds', calories: 480 };
const oats = { name: 'Apple cinnamon oats', ingredients: 'Oats, oat drink, apple, cinnamon', calories: 460 };
const chickpeas = { name: 'Roasted chickpea and brown rice bowl', ingredients: 'Chickpeas, brown rice, cucumber, spinach, lemon', calories: 630 };
const chicken = { name: 'Chicken and cucumber couscous', ingredients: 'Chicken, couscous, cucumber, tomatoes, lemon', calories: 650 };
const lentils = { name: 'Tomato and lentil pasta', ingredients: 'Lentils, tomato sauce, wheat pasta, basil', calories: 620 };
const tofu = { name: 'Ginger tofu rice', ingredients: 'Tofu, rice, broccoli, carrots, ginger', calories: 610 };
const menus = {
  'Any diet': [yoghurt, chicken, lentils],
  Vegetarian: [yoghurt, chickpeas, lentils],
  'No dairy': [oats, chicken, tofu],
  'Vegetarian + no dairy': [oats, chickpeas, lentils],
};

const alternateMeals = {
  Breakfast: { name: 'Banana and almond butter toast', ingredients: 'Whole grain bread without dairy, banana, almond butter', calories: 450 },
  Lunch: { name: 'White bean and tomato salad', ingredients: 'White beans, tomatoes, cucumber, parsley, lemon', calories: 590 },
  Dinner: { name: 'Chickpea and vegetable stew', ingredients: 'Chickpeas, carrots, tomatoes, spinach', calories: 580 },
};

const shortGoals = {
  'Build strength': 'Strength',
  'Lose weight': 'Weight loss',
  'Maintain weight': 'Weight maintenance',
  'Improve endurance': 'Endurance',
  'Stay active': 'Activity',
};

function routineForGoals(goals, minutes, equipment) {
  const used = new Set();
  const blocks = goals.length === 1
    ? (movements[goals[0]] ?? movements['Stay active'])[equipment]
      .slice(0, Number(minutes) <= 20 ? 2 : 3).map(name => ({ name, goal: goals[0] }))
    : goals.map(goal => {
      const examples = (movements[goal] ?? movements['Stay active'])[equipment];
      const name = examples.find(candidate => !used.has(candidate)) ?? examples[0];
      used.add(name);
      return { name, goal };
    });
  const warmup = 3;
  const cooldown = 3;
  const activityMinutes = Number(minutes) - warmup - cooldown;
  const share = Math.floor(activityMinutes / blocks.length);
  return {
    goal: goals[0], goals, minutes,
    title: goals.length === 1 ? workoutTitles[goals[0]] : goals.map(goal => shortGoals[goal]).join(' + '),
    moves: blocks.map(block => block.name),
    warmup,
    cooldown,
    blocks: blocks.map((block, index) => ({
      ...block,
      minutes: index === blocks.length - 1 ? activityMinutes - share * index : share,
    })),
  };
}

export function makePlan(profile) {
  const error = goalSelectionError(profile);
  if (error) throw new RangeError(error);
  const { days, minutes, equipment, diet, sessionDays, mealSwaps = [] } = profile;
  const goals = planGoals(profile);
  const selectedDays = sessionDays?.length === Number(days)
    ? weekdays.filter(day => sessionDays.includes(day)) : suggestedWorkoutDays[days] ?? [];
  // Rotate goals across days. A shorter week combines goals within a session,
  // so choosing fewer days never silently removes a selected goal.
  const assignments = selectedDays.map((_, index) => goals.length <= selectedDays.length ? [goals[index % goals.length]] : []);
  if (goals.length > selectedDays.length && selectedDays.length) {
    goals.forEach((goal, index) => assignments[index % selectedDays.length].push(goal));
  }
  const workouts = selectedDays.map((day, index) => ({ day, ...routineForGoals(assignments[index], minutes, equipment) }));
  return {
    ...routineForGoals(goals, minutes, equipment),
    goal: goals[0], goals, days, minutes, equipment, diet, mealSwaps,
    sessionDays: selectedDays,
    workouts,
    meals: Object.keys(alternateMeals).map((slot, index) => ({
      ...(mealSwaps.includes(slot) ? alternateMeals[slot] : menus[diet][index]),
      slot,
    })),
  };
}

export function workoutPlanForDate(plan, date) {
  if (!plan.workouts?.length) return plan;
  const weekday = weekdays[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];
  const workout = plan.workouts.find(item => item.day === weekday) ?? plan.workouts[0];
  return { ...plan, ...workout };
}

export const starterWorkout = {
  ...makePlan({ ...defaultProfile, minutes: '25', equipment: 'Bodyweight only' }),
  title: 'Starter strength',
};

const movementCues = {
  'Goblet squat': 'Hold the weight at your chest. Sit down between your hips and stand back up.',
  'Dumbbell row': 'Brace one hand and pull the dumbbell toward your ribs.',
  'Dumbbell floor press': 'Lie on your back and press the dumbbells up from chest level.',
  'Chair squat': 'Lower toward a stable chair, then stand back up.',
  'Wall push-up': 'Bend your elbows toward the wall, then push away.',
  'Glute bridge': 'Lie on your back with knees bent. Lift your hips, then lower.',
  'Leg press': 'Press the platform away, then return slowly.',
  'Seated cable row': 'Sit tall and draw the handle toward your ribs.',
  'Chest press': 'Press forward from chest height, then return slowly.',
  'Standing march': 'Alternate lifting each knee at a comfortable pace.',
  'Light farmer carry': 'Hold a light weight at each side and walk steadily.',
  'Dumbbell step-back': 'Take a controlled step back, then return to standing.',
  'Side steps': 'Step side to side, alternating directions.',
  'Standing reach': 'Alternate reaching upward with each arm.',
  'Treadmill walk': 'Walk at a comfortable pace.',
  'Stationary cycle': 'Pedal at a steady, comfortable pace.',
  'Gentle standing mobility': 'Move your shoulders and hips gently through a comfortable range.',
  'Warm-up': 'Start with a few minutes of easy movement.',
  'Cool-down': 'Ease back to a comfortable pace.',
};

export function workoutExercises(plan) {
  const timed = ({ name, minutes }) => ({ name, cue: movementCues[name], minutes: String(minutes) });
  const blocks = plan.blocks ?? plan.moves.map(name => ({ name, minutes: 5 }));
  const exercises = blocks.map(block => (block.goal ?? plan.goal) === 'Build strength'
    ? { name: block.name, cue: movementCues[block.name], sets: '3', reps: '8', load: '0' }
    : timed(block));
  return [
    timed({ name: 'Warm-up', minutes: plan.warmup ?? 3 }),
    ...exercises,
    timed({ name: 'Cool-down', minutes: plan.cooldown ?? 3 }),
  ];
}

export function sortLatest(entries) {
  return [...entries].reverse().sort((first, second) => second.date.localeCompare(first.date));
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 }).format(value);
}
