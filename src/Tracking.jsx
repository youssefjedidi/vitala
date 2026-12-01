import { useEffect, useState } from 'react';
import MealForm from './FoodLogging.jsx';
import ActiveWorkout from './ActiveWorkout.jsx';
import { focusFirstError, useFields } from './forms.js';
import { mealItems } from './meals.js';
import { MealIdeas, StrengthMark } from './PlanCards.jsx';
import { Button, Card, ConfirmDialog, Field, PageTitle, ScreenActions } from './ui.jsx';
import {
  calorieProgressDetails, dateLabel, equipmentLabel, formatNumber, inPeriod, macroKeys, macroLabels, nextWorkoutDate, sampleCalorieTarget, sampleDay, sortLatest,
  appendWorkout, guidedWorkoutReviewMinutes, workoutDurationNote, workoutDurationRule, starterWorkout, suggestedWorkoutDays, totals, validateNumbers, workoutDateLabel, workoutExercises, workoutPlanForDate,
} from './model.js';

function entryId() {
  return crypto.randomUUID();
}


function FormActions({ cancel, save = 'Save' }) {
  return <ScreenActions>{cancel && <Button variant="secondary" onClick={cancel}>Back</Button>}<Button type="submit">{save}</Button></ScreenActions>;
}


function exerciseDose(exercise) {
  if (exercise.loggedSets?.length) {
    return exercise.loggedSets.map(({ reps, load }, index) =>
      `Set ${index + 1} · ${reps} reps · ${formatNumber(load)} kg`).join(' / ');
  }
  if (!exercise.sets) return `${exercise.minutes} min`;
  const weight = Number(exercise.load) > 0 ? ` · ${exercise.load} kg` : '';
  return `${exercise.sets} sets × ${exercise.reps} reps${weight}`;
}

function WorkoutExerciseList({ exercises, collapsible = false }) {
  return (
    <ol className={`exercise-list${collapsible ? ' exercise-list-collapsible' : ''}`}>
      {exercises.map(exercise => (
        <li key={exercise.name}>
          {collapsible && exercise.cue ? <details>
            <summary className="exercise-summary">
              <strong>{exercise.name}</strong><span className="exercise-summary-dose">{exerciseDose(exercise)}</span><span className="exercise-summary-arrow" aria-hidden="true">⌄</span>
            </summary>
            <p className="description">{exercise.cue}</p>
          </details> : <>
            <div className="exercise-heading"><strong>{exercise.name}</strong><span>{exerciseDose(exercise)}</span></div>
            {exercise.cue && <p className="description">{exercise.cue}</p>}
          </>}
        </li>
      ))}
    </ol>
  );
}

function WorkoutLog({ entries }) {
  if (!entries.length) return <p className="description">No workouts logged yet.</p>;
  return (
    <ul className="history">
      {sortLatest(entries).map(entry => (
        <li key={entry.id}>
          <div><strong>{entry.activity}</strong>
            <small>{dateLabel(entry.date)}{entry.distance ? ` · ${entry.distance} km` : entry.sets ? ` · ${entry.sets} × ${entry.reps} reps` : ''}</small>
            {entry.exercises?.map(exercise => exercise.loggedSets?.length
              ? <small key={exercise.name}>{exercise.name} · {exerciseDose(exercise)}</small>
              : Number(exercise.load) > 0 && <small key={exercise.name}>{exercise.name} · {formatNumber(Number(exercise.load))} kg</small>)}
          </div>
          <span>{entry.minutes} min</span>
        </li>
      ))}
    </ul>
  );
}

function elapsedWorkoutTime(session, now) {
  return session.elapsed + (session.startedAt === null ? 0 : Math.max(0, now - session.startedAt));
}


function saveWorkout(session, fields, commit) {
  const { activity, exercises, id, scheduledFor } = session;
  const entry = {
    ...fields, activity, id, scheduledFor, date: sampleDay,
    exercises: exercises.map(({ nextSet, ...exercise }) => exercise),
  };
  commit(data => appendWorkout(data, entry), 'Workout saved. Your activity total is updated.', 'workout-saved');
}

export function Workout({ screen, go, data, session, setSession, commit }) {
  useEffect(() => {
    if (screen !== 'workout-discard') return;
    const handleEscape = event => {
      if (event.key === 'Escape') go('workout-active');
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [screen, go]);

  function start(plan, scheduledFor) {
    setSession({
      id: entryId(),
      activity: plan?.title ?? 'Running',
      minutes: Number(plan?.minutes ?? 30),
      exercises: plan ? workoutExercises(plan) : [],
      scheduledFor,
      elapsed: 0,
      startedAt: null,
    });
    go('workout-active');
  }

  function finish() {
    const now = performance.now();
    const minutes = guidedWorkoutReviewMinutes(session, now);
    if (minutes === null) return false;
    setSession(current => ({ ...current, elapsed: elapsedWorkoutTime(current, now), startedAt: null, draft: { minutes, distance: '' } }));
    go('workout-review');
    return true;
  }

  function reviewRun() {
    const now = performance.now();
    setSession(current => {
      const elapsed = elapsedWorkoutTime(current, now);
      const draft = {
        minutes: current.manualDuration ?? (elapsed > 0 ? String(Math.ceil(elapsed / 60000)) : ''),
        distance: current.draft?.distance ?? '',
      };
      return { ...current, elapsed, startedAt: null, draft };
    });
    go('workout-review');
  }

  if (screen === 'workout-discard') {
    return (
      <>
        <PageTitle code="WK-09" title="Discard this workout?" description="Your session and exercise changes will be lost." />
        <ScreenActions>
          <Button variant="secondary" onClick={() => go('workout')}>Discard</Button>
          <Button onClick={() => go('workout-active')}>Keep going</Button>
        </ScreenActions>
      </>
    );
  }
  if (screen === 'workout-review') {
    return <WorkoutReview session={session}
      onBack={draft => {
        setSession(current => ({
          ...current,
          draft,
          manualDuration: draft.minutes === current.draft.minutes ? current.manualDuration : draft.minutes,
        }));
        go('workout-active');
      }} commit={commit} />;
  }
  if (screen === 'workout-active') {
    return <ActiveWorkout {...{ session, setSession }} onFinish={finish} onReviewRun={reviewRun} onCancel={() => go('workout-discard')} />;
  }
  if (screen === 'workout-saved') {
    const workouts = inPeriod(data.workouts, 'Week');
    const total = workouts.reduce((sum, entry) => sum + entry.minutes, 0);
    const logged = data.workouts.at(-1)?.exercises?.filter(exercise => exercise.loggedSets?.length) ?? [];
    return (
      <>
        <PageTitle code="AN-01" title="Workout" />
        <Card title="Workout saved" description={`This week · ${workouts.length} sessions · ${total} minutes`} tone="success" />
        {logged.length > 0 && <Card title="Sets logged"><WorkoutExerciseList exercises={logged} /></Card>}
        <ScreenActions>
          <Button onClick={() => go('workout')}>Back to workouts</Button>
          <Button variant="secondary" onClick={() => go('analytics')}>View Overview</Button>
        </ScreenActions>
      </>
    );
  }
  if (screen === 'workout-log') {
    return (
      <>
        <PageTitle code="WK-04" title="Workout history" />
        <Card title="Logged sessions"><WorkoutLog entries={data.workouts} /></Card>
        <ScreenActions><Button variant="secondary" onClick={() => go('workout')}>Back to workouts</Button></ScreenActions>
      </>
    );
  }

  const savedPlan = data.plan ?? starterWorkout;
  const today = data.workouts.filter(entry => entry.date === sampleDay);
  const scheduledDays = savedPlan.sessionDays ?? suggestedWorkoutDays[savedPlan.days];
  const scheduledToday = data.plan && nextWorkoutDate(scheduledDays, sampleDay) === sampleDay;
  const completedDates = new Set(data.workouts.map(entry => entry.scheduledFor));
  let scheduledFor = data.plan ? nextWorkoutDate(scheduledDays, sampleDay) : null;
  while (scheduledFor && completedDates.has(scheduledFor)) scheduledFor = nextWorkoutDate(scheduledDays, scheduledFor, 1);
  const plan = workoutPlanForDate(savedPlan, scheduledFor ?? sampleDay);
  const exercises = workoutExercises(plan);

  const dueToday = scheduledFor === sampleDay;
  const nextLabel = scheduledFor ? workoutDateLabel(scheduledFor) : '';
  const planDescription = `${plan.minutes} min · ${equipmentLabel(plan.equipment)} · ${plan.moves.length} ${plan.goal === 'Build strength' ? 'exercises' : 'activities'}`;
  const isDetail = screen === 'workout-history';
  const cardTitle = !data.plan ? 'Suggested workout' : dueToday ? 'Today’s workout' : 'Next planned workout';
  const todayMessage = scheduledToday ? 'Today’s planned workout is logged.' : 'No workout scheduled for today.';

  return (
    <>
      <PageTitle code={isDetail ? 'WK-04' : 'WK-01'} title={isDetail ? plan.title : 'Workout'} description={`Today · ${workoutDateLabel(sampleDay)}`} />
      {!isDetail && data.plan && !dueToday && <p className="workout-day-note">{todayMessage}</p>}
      {isDetail && data.plan && <div className="workout-schedule-note">
        <p><strong>{dueToday ? 'Scheduled for today' : `Scheduled for ${nextLabel}`}</strong></p>
        {!dueToday && <p className="description">Saving it today completes this scheduled session.</p>}
      </div>}
      <section className={`panel workout-plan ${isDetail ? 'workout-details-card' : 'planned-workout-card'}`} aria-labelledby="workout-plan-title">
        <div className="plan-card-heading">
          <div>
            {!isDetail && data.plan && !dueToday && <p className="workout-plan-label">Scheduled for {nextLabel}</p>}
            <h2 id="workout-plan-title">{isDetail ? 'Exercises' : cardTitle}</h2>
            {!isDetail && <p className="workout-routine-name">{plan.title}</p>}
            <p className="description">{planDescription}</p>
          </div>
          {isDetail
            ? <Button variant="text" className="workout-plan-edit" onClick={() => go(data.plan ? 'trainer-edit' : 'trainer')}>{data.plan ? 'Edit plan' : 'Create a plan'}</Button>
            : plan.goal === 'Build strength' && <StrengthMark />}
        </div>
        {isDetail ? <WorkoutExerciseList exercises={exercises} collapsible /> : (
          <div className="workout-start-actions">
            <Button className="feature-action" onClick={() => start(plan, scheduledFor ?? undefined)}>Start workout <span aria-hidden="true">→</span></Button>
            {data.plan && !dueToday && <p className="description workout-start-note">Saving it today completes this scheduled session.</p>}
            <Button variant="text" className="workout-exercises-link" onClick={() => go('workout-history')}>View exercises <span aria-hidden="true">→</span></Button>
          </div>
        )}
      </section>
      {isDetail && <ScreenActions className="workout-detail-actions">
        <Button variant="secondary" onClick={() => go('workout')}>Back to workouts</Button>
        <Button onClick={() => start(plan, scheduledFor ?? undefined)}>Start workout</Button>
      </ScreenActions>}
      {!isDetail && today.length > 0 && <Card title="Logged today"><WorkoutLog entries={today} /></Card>}
      {!isDetail && (
        <section className="workout-feature">
          <div className="track-lines" aria-hidden="true"><i /><i /><i /><i /></div>
          <h2>Running</h2>
          <p>Outdoor run</p>
          <Button variant="secondary" className="feature-action" onClick={() => start()}>Start running <span aria-hidden="true">→</span></Button>
        </section>
      )}
      {!isDetail && <Button variant="text" onClick={() => go('workout-log')}>Workout history</Button>}
    </>
  );
}

function WorkoutReview({ session, onBack, commit }) {
  const { activity, draft } = session;
  const fields = useFields(draft);
  const guided = session.exercises.length > 0;
  const durationHelp = workoutDurationNote(session.elapsed) || (guided
    ? `${session.elapsed > 0 ? 'Check the timer-based duration and correct it if needed.' : 'Enter the actual time spent. Planned minutes are not recorded automatically.'} Only the confirmed duration is saved.`
    : '');
  const rules = { minutes: workoutDurationRule };
  if (!guided && fields.values.distance.trim()) rules.distance = { label: 'distance', min: 0.1, max: 100 };

  function submit(event) {
    event.preventDefault();
    const { result, errors } = validateNumbers(fields.values, rules);
    fields.setErrors(errors);
    if (Object.keys(errors).length) { focusFirstError(event.currentTarget, errors); return; }
    saveWorkout(session, result, commit);
  }

  return (
    <>
      <PageTitle code="WK-08" title={guided ? "Review and save workout" : "Review and save run"} />
      <form className="frame-form" noValidate onSubmit={submit}>
        <Card title="Session summary" description={activity}>
          <div className={guided ? 'field-stack' : 'fields-grid'}>
            <Field label="Duration (min)" inputMode="numeric" {...fields.input('minutes')}
              aria-describedby={[fields.errors.minutes && 'field-minutes-error', durationHelp && 'duration-help'].filter(Boolean).join(' ') || undefined} />
            {!guided && <Field label="Distance (km, optional)" inputMode="decimal" {...fields.input('distance')} />}
          </div>
          {durationHelp && <p className="description" id="duration-help">{durationHelp}</p>}
        </Card>
        <FormActions cancel={() => onBack(fields.values)} save={guided ? "Save workout" : "Save run"} />
      </form>
    </>
  );
}

function macroLine(values) {
  return `${formatNumber(values.protein)} g protein · ${formatNumber(values.carbs)} g carbs · ${formatNumber(values.fat)} g fat · ${formatNumber(values.fibre)} g fibre`;
}

function CalorieProgress({ consumed, target }) {
  const { intake, balance, value } = calorieProgressDetails(consumed, target);
  return (
    <div className="calorie-progress">
      <p><strong>{formatNumber(consumed)}</strong> <span>kcal eaten of {formatNumber(target)} kcal daily target</span></p>
      <progress aria-label="Daily calorie progress" aria-valuetext={`${intake}. ${balance}`} value={value} max={target} />
      <p className="description">{balance}</p>
    </div>
  );
}

export function Nutrition({ screen, data, go, commit, goalReturn, mealReturn, onMealEdit, takeMealFailure }) {
  const [mealToRemove, setMealToRemove] = useState(null);
  const [editingMeal, setEditingMeal] = useState(null);
  function addFood() { setEditingMeal(null); go('meal-entry'); }
  if (screen === 'meal-entry') return <MealForm key={editingMeal?.id ?? 'new'} initialMeal={editingMeal}
    onBack={() => go(mealReturn)} commit={commit} onEdit={onMealEdit} takeMealFailure={takeMealFailure} />;
  if (screen === 'goals') return <GoalForm data={data} commit={commit} go={go} goalReturn={goalReturn} />;
  const todaysMeals = data.meals.filter(meal => meal.date === sampleDay);
  const summary = totals(todaysMeals);
  const calorieTarget = data.goals.calories ?? sampleCalorieTarget;
  if (screen === 'meal-history') {
    return (
      <>
        <PageTitle code="NU-01" title="Today's food diary" description={dateLabel(sampleDay)} />
        <Card title="Daily calorie progress"><CalorieProgress consumed={summary.calories} target={calorieTarget} /></Card>
        <Card title="Logged meals">{todaysMeals.length ? <div className="diary-meals">
          {sortLatest(todaysMeals).map(meal => (
            <article className="diary-meal" key={meal.id}>
              <div className="diary-meal-heading"><h3>{meal.name}</h3><strong>{formatNumber(totals([meal]).calories)} kcal</strong></div>
              {meal.items ? <ul className="diary-foods">{mealItems(meal).map(item => <li key={item.id}>
                <span>{item.name}</span><small>{item.grams ? `${formatNumber(item.grams)} g · ` : ''}{formatNumber(totals([item]).calories)} kcal</small>
              </li>)}</ul> : <p className="description">{meal.grams ? `${formatNumber(meal.grams)} g · ` : ''}{macroLine(meal)}</p>}
              <div className="compact-actions">
                <Button variant="secondary" aria-label={`Edit meal ${meal.name}`} onClick={() => { setEditingMeal(meal); go('meal-entry'); }}>Edit meal</Button>
                <Button variant="text" aria-label={`Remove meal ${meal.name}`} onClick={() => setMealToRemove(meal)}>Remove meal</Button>
              </div>
            </article>
          ))}
        </div> : <p className="description">No meals logged today.</p>}</Card>
        <ScreenActions>
          <Button variant="secondary" onClick={addFood}>Add food</Button>
          <Button onClick={() => go('nutrition')}>Done</Button>
        </ScreenActions>
        {mealToRemove && <ConfirmDialog title="Remove this meal?" cancelText="Keep meal" confirmText="Remove meal"
          onClose={() => setMealToRemove(null)} onConfirm={() => {
            const saved = commit(current => ({ ...current, meals: current.meals.filter(meal => meal.id !== mealToRemove.id) }),
              `${mealToRemove.name} removed. Daily intake updated.`, 'meal-history');
            if (saved) setMealToRemove(null);
          }}>
          {mealToRemove.name} will be removed from today's food diary and daily totals.
        </ConfirmDialog>}
      </>
    );
  }
  if (screen === 'nutrition-saved') {
    return (
      <>
        <PageTitle code="NU-05" title="Nutrition" />
        <Card title="Meal saved" description={`${formatNumber(summary.calories)} kcal today`} tone="success" />
        <Card title="Updated daily intake" description={macroLine(summary)} />
        <ScreenActions>
          <Button variant="secondary" onClick={() => go('meal-history')}>View food diary</Button>
          <Button onClick={() => go('nutrition')}>Done</Button>
        </ScreenActions>
      </>
    );
  }
  return (
    <>
      <PageTitle code="NU-01" title="Nutrition" description={dateLabel(sampleDay)} />
      <Button className="nutrition-add-food" onClick={addFood}>Add food <span aria-hidden="true">＋</span></Button>
      <section className="panel nutrition-intake" aria-labelledby="nutrition-intake-title">
        <div className="nutrition-card-header"><h2 id="nutrition-intake-title">Daily intake</h2><Button variant="text" onClick={() => go('goals')}>Edit goals</Button></div>
        <CalorieProgress consumed={summary.calories} target={calorieTarget} />
        <dl className="macro-grid" aria-label="Nutrient goals">
          {macroKeys.map(key => (
            <div className={`macro-item nutrient-${key}`} key={key}>
              <dt><i aria-hidden="true" />{macroLabels[key]}</dt>
              <dd>{formatNumber(summary[key])} <span>/ {formatNumber(data.goals[key])} g</span></dd>
              <div className="macro-track" aria-hidden="true"><i style={{ width: Math.min(summary[key] / data.goals[key], 1) * 100 + '%' }} /></div>
            </div>
          ))}
        </dl>
      </section>
      <Button variant="secondary" className="nutrition-diary-link" onClick={() => go('meal-history')}>Today's food diary <span aria-hidden="true">→</span></Button>
      <details className="meal-ideas-disclosure"><summary>Meal ideas <span aria-hidden="true">⌄</span></summary>
        {data.plan
          ? <MealIdeas plan={data.plan} onEdit={() => go('trainer-edit')} />
          : <Card title="Meal ideas" description="Get meal ideas based on your food preferences.">
              <Button className="meal-ideas-action" variant="text" onClick={() => go('trainer')}>Open Planner <span aria-hidden="true">→</span></Button>
            </Card>}
      </details>
    </>
  );
}


function GoalForm({ data, go, commit, goalReturn }) {
  const fields = useFields({ ...Object.fromEntries(macroKeys.map(key => [key, String(data.goals[key])])),
    calories: String(data.goals.calories ?? sampleCalorieTarget) });
  const rules = { ...Object.fromEntries(macroKeys.map(key => [key, { label: macroLabels[key], min: 1, max: 500 }])),
    calories: { label: 'Daily calorie target', min: 1, max: 20000, whole: true } };
  function submit(event) {
    event.preventDefault();
    const { result, errors } = validateNumbers(fields.values, rules);
    fields.setErrors(errors);
    if (Object.keys(errors).length) { focusFirstError(event.currentTarget, errors); return; }
    commit(data => ({ ...data, goals: result }), 'Goals saved. Progress now uses your new targets.', 'goals-saved');
  }
  return (
    <>
      <PageTitle code="NU-09" title="Set nutrition goals" description="Daily targets" />
      <form className="frame-form" noValidate onSubmit={submit}>
        <Card title="New targets"><div className="fields-grid">
          <Field label="Daily calorie target (kcal)" inputMode="numeric" {...fields.input('calories')} />
          {macroKeys.map(key => <Field key={key} label={`${macroLabels[key]} (g)`} inputMode="decimal" {...fields.input(key)} />)}
        </div></Card>
        <FormActions cancel={() => go(goalReturn)} save="Save Goals" />
      </form>
    </>
  );
}

export function WeightForm({ go, commit, weightReturn }) {
  const fields = useFields({ weight: '78.4', date: sampleDay });
  function submit(event) {
    event.preventDefault();
    const { result, errors } = validateNumbers(fields.values, { weight: { label: 'weight', min: 20, max: 400 } });
    const date = fields.values.date;
    if (!date || date < '2026-11-01' || date > sampleDay) errors.date = 'Choose a sample date from November 1 to 8.';
    fields.setErrors(errors);
    if (Object.keys(errors).length) { focusFirstError(event.currentTarget, errors); return; }
    const entry = { id: entryId(), date, kg: result.weight };
    commit(data => ({ ...data, weights: [...data.weights, entry] }), 'Weight recorded. Your history is updated.', 'weight-history');
  }
  return (
    <>
      <PageTitle code="WT-01" title="Record weight" description="New measurement" />
      <form className="frame-form" noValidate onSubmit={submit}>
        <Card title="Weight"><Field label="Weight (kg)" inputMode="decimal" {...fields.input('weight')} /></Card>
        <Card title="When"><Field label="Date" type="date" min="2026-11-01" max={sampleDay} {...fields.input('date')} /></Card>
        <FormActions cancel={() => go(weightReturn)} />
      </form>
    </>
  );
}
