import { useState } from 'react';
import { defaultProfile, equipmentLabel, fitnessGoals, goalSelectionError, makePlan, planGoals, suggestedWorkoutDays, weekdays, workoutExercises } from './model.js';
import { MealIdeas, StrengthMark } from './PlanCards.jsx';
import { Button, Card, Field, PageTitle, ScreenActions } from './ui.jsx';

function GoalPicker({ profile, onToggle }) {
  const selected = planGoals(profile);
  const error = goalSelectionError(profile);
  return (
    <>
      <fieldset className="goal-options" aria-label="Fitness goals" aria-describedby="fitness-goal-help">
        {fitnessGoals.map(goal => (
          <label className="goal-option" key={goal}>
            <input type="checkbox" name="fitness-goals" value={goal} checked={selected.includes(goal)} onChange={() => onToggle(goal)} />
            {goal}
          </label>
        ))}
      </fieldset>
      <p id="fitness-goal-help" className={selected.length && error ? 'field-error' : 'description'} role={selected.length && error ? 'alert' : undefined}>
        {error || `${selected.length} ${selected.length === 1 ? 'goal' : 'goals'} selected`}
      </p>
    </>
  );
}

function Pick({ label, name, values, profile, setProfile }) {
  function change(event) {
    const value = event.target.value;
    setProfile(current => ({
      ...current, [name]: value, ...(name === 'diet' && value !== current.diet ? { mealSwaps: [] } : {}),
    }));
  }
  return (
    <Field label={label} name={name} value={profile[name]} onChange={change}>
      {values.map(value => <option key={value} value={value}>{name === 'equipment' ? equipmentLabel(value) : value}</option>)}
    </Field>
  );
}

function WorkoutDays({ selected, onToggle }) {
  return (
    <fieldset className="workout-days">
      <legend>Workout days</legend>
      <p className="description" aria-live="polite">
        {selected.length ? `${selected.length} selected · Choose 1–7 days` : 'Select at least one day.'}
      </p>
      <div className="weekday-options">
        {weekdays.map(day => (
          <button className="selection-item" type="button" key={day} aria-pressed={selected.includes(day)}
            onClick={() => onToggle(day)}>{day}</button>
        ))}
      </div>
    </fieldset>
  );
}

export function Trainer({ screen, go, data, commit, say, planReturn }) {
  const [profile, setProfile] = useState(data.plan ?? defaultProfile);
  const [beforeCustomize, setBeforeCustomize] = useState(null);
  const select = (label, name, values) => <Pick {...{ label, name, values, profile, setProfile }} />;
  const goalError = goalSelectionError(profile);
  const matchesSavedPlan = data.plan && Object.keys(defaultProfile).every(key => data.plan[key] === profile[key])
    && planGoals(data.plan).join() === planGoals(profile).join()
    && (data.plan.sessionDays ?? []).join() === (profile.sessionDays ?? []).join()
    && (data.plan.mealSwaps ?? []).join() === (profile.mealSwaps ?? []).join();
  const plan = goalError ? data.plan ?? makePlan(defaultProfile)
    : matchesSavedPlan && data.plan.meals?.every(meal => Number.isFinite(meal.calories)) ? data.plan : makePlan(profile);
  const selectedDays = profile.sessionDays ?? suggestedWorkoutDays[profile.days] ?? [];
  const scheduleReady = selectedDays.length > 0 && !goalError;
  const dayPicker = <WorkoutDays selected={selectedDays} onToggle={toggleDay} />;
  const goalPicker = <GoalPicker profile={profile} onToggle={toggleGoal} />;

  function toggleGoal(goal) {
    setProfile(current => {
      const selected = planGoals(current);
      const goals = fitnessGoals.filter(item => item === goal ? !selected.includes(item) : selected.includes(item));
      return { ...current, goals, goal: goals[0] ?? '' };
    });
  }

  function toggleDay(day) {
    setProfile(current => {
      const selected = current.sessionDays ?? suggestedWorkoutDays[current.days];
      const sessionDays = weekdays.filter(candidate => candidate === day
        ? !selected.includes(candidate) : selected.includes(candidate));
      return { ...current, sessionDays, days: String(sessionDays.length) };
    });
  }

  function swapMeal(slot) {
    setProfile(current => {
      const swaps = current.mealSwaps ?? [];
      return { ...current, mealSwaps: swaps.includes(slot) ? swaps.filter(item => item !== slot) : [...swaps, slot] };
    });
  }

  function applyPlan() {
    if (scheduleReady) {
      commit(data => ({ ...data, plan }), 'Plan saved. Find your workout in My Workouts and meal ideas in Nutrition.', 'trainer-applied');
    }
  }

  function dismissPlan() {
    setProfile(data.plan ?? defaultProfile);
    go(planReturn);
    say('Plan changes discarded.');
  }

  if (screen === 'trainer-goal') {
    return (
      <>
        <PageTitle code="PT-02" title="Choose your goals" description="Step 1 of 2 · Select all that apply" />
        <form className="frame-form" onSubmit={event => { event.preventDefault(); if (!goalError) go('trainer-preferences'); }}>
          <Card title="What do you want to work on?">
            {goalPicker}
          </Card>
          <ScreenActions>
            <Button variant="secondary" onClick={() => go('trainer')}>Back</Button>
            <Button type="submit" disabled={!!goalError}>Continue</Button>
          </ScreenActions>
        </form>
      </>
    );
  }

  if (screen === 'trainer-preferences' || screen === 'trainer-edit') {
    const editing = screen === 'trainer-edit';
    return (
      <>
        <PageTitle code={editing ? 'PT-05' : 'PT-03'} title={editing ? 'Edit plan' : 'Set your preferences'}
          description={editing ? 'Preview your changes before applying.' : 'Step 2 of 2'} />
        <form className="frame-form" onSubmit={event => { event.preventDefault(); if (scheduleReady) go('trainer-review'); }}>
          {editing && <Card title="Fitness goals">{goalPicker}</Card>}
          <Card title="Schedule">
            {dayPicker}
            <div className="field-stack">
              {select('Minutes per session', 'minutes', ['15', '20', '30', '45'])}
            </div>
          </Card>
          <Card title="Equipment and food">
            <div className="field-stack">
              <fieldset className="goal-options">
                <legend className="text-sm font-semibold">Available equipment</legend>
                {['Bodyweight only', 'Dumbbells', 'Basic gym'].map(equipment => (
                  <label className="goal-option" key={equipment}>
                    <input type="radio" name="available-equipment" value={equipment} checked={profile.equipment === equipment}
                      onChange={() => setProfile(current => ({ ...current, equipment }))} />
                    {equipmentLabel(equipment)}
                  </label>
                ))}
              </fieldset>
              {select('Food preferences', 'diet', ['Any diet', 'Vegetarian', 'No dairy', 'Vegetarian + no dairy'])}
            </div>
          </Card>
          <ScreenActions>
            {editing
              ? <Button variant="secondary" onClick={dismissPlan}>Cancel changes</Button>
              : <Button variant="secondary" onClick={() => go('trainer-goal')}>Back</Button>}
            <Button type="submit" disabled={!scheduleReady}>Preview plan</Button>
          </ScreenActions>
        </form>
      </>
    );
  }

  if (screen === 'trainer-customize') {
    return (
      <>
        <PageTitle code="PT-05" title="Customize plan" />
        <div className="panel preview-days">{dayPicker}</div>
        <Card title="Meal ideas">
          <ul className="plan-meals">
            {plan.meals?.map(({ slot, name, calories }) => (
              <li key={slot} className="meal-swap-row">
                <p className="meal-idea-name" aria-live="polite"><span>{slot} · about {calories} kcal</span><strong>{name}</strong></p>
                <Button variant="secondary" aria-label={`Swap ${slot.toLowerCase()}`} onClick={() => swapMeal(slot)}>Swap</Button>
              </li>
            ))}
          </ul>
        </Card>
        <ScreenActions>
          <Button variant="secondary" onClick={() => {
            setProfile(beforeCustomize);
            go('trainer-review');
          }}>Cancel</Button>
          <Button disabled={!scheduleReady} onClick={() => go('trainer-review')}>Save changes</Button>
        </ScreenActions>
      </>
    );
  }

  if (screen === 'trainer-review') {
    return (
      <>
        <PageTitle code="PT-04" title="Plan preview" description={plan.title} />
        <Card title="Your goals">
          <p className="plan-selected-goals">{planGoals(plan).join(' + ')}</p>
          <p className="description">{plan.minutes} min per session · {equipmentLabel(plan.equipment)} · {plan.diet}</p>
          <Button className="meal-ideas-action" variant="text" onClick={() => go('trainer-edit')}>
            Edit preferences <span aria-hidden="true">→</span>
          </Button>
        </Card>
        <Card title="Your week" description="Open a day to see its exercises.">
          <ul className="weekly-routines">
            {(plan.workouts ?? makePlan(plan).workouts).map(workout => (
              <li key={workout.day}>
                <details>
                  <summary><strong>{workout.day}</strong><span>{workout.title}</span><span>{workout.minutes} min</span></summary>
                  <ul className="plain-list">
                    {workoutExercises({ ...plan, ...workout }).map(({ name, minutes, sets, reps }) =>
                      <li key={name}>{name} · {sets ? `${sets} sets × ${reps} reps` : `${minutes} min`}</li>)}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        </Card>
        <MealIdeas plan={plan} compact />
        <ScreenActions>
          <div className="compact-actions">
            <Button variant="secondary" onClick={dismissPlan}>Dismiss</Button>
            <Button variant="secondary" onClick={() => {
              setBeforeCustomize(profile);
              go('trainer-customize');
            }}>Customize</Button>
          </div>
          <Button onClick={applyPlan} disabled={!scheduleReady}>Apply plan</Button>
        </ScreenActions>
      </>
    );
  }

  if (screen === 'trainer-applied') {
    return (
      <>
        <PageTitle code="PT-01" title="Planner" />
        <Card title="Plan applied" description={`${data.plan.title} · ${(data.plan.sessionDays ?? suggestedWorkoutDays[data.plan.days]).join(', ')} · ${data.plan.minutes} min per session`} tone="success" />
        <Card title="Find your plan" description="Start a session from My Workouts. Find your meal ideas in Planner and Nutrition." />
        <ScreenActions>
          <Button variant="secondary" onClick={() => go(planReturn)}>Done</Button>
          <Button onClick={() => go('workout-history')}>Go to My Workouts</Button>
        </ScreenActions>
      </>
    );
  }

  if (!data.plan) {
    return (
      <>
        <PageTitle code="PT-01" title="Fitness & Nutrition Planner" />
        <section className="trainer-feature" aria-labelledby="plan-title">
          <h2 id="plan-title">Get a plan that fits</h2>
          <p>Choose your goals and tell us what works for your schedule, equipment, and meals.</p>
          <Button className="feature-action" onClick={() => { setProfile({ ...defaultProfile, goal: '', goals: [] }); go('trainer-goal'); }}>
            Get a plan <span aria-hidden="true">→</span>
          </Button>
        </section>
      </>
    );
  }

  return (
    <>
      <PageTitle code="PT-01" title="Planner" />
      <section className="panel workout-plan" aria-labelledby="plan-title">
        <div className="plan-card-heading">
          <div>
            <p className="workout-plan-label">Your plan</p>
            <h2 id="plan-title">{data.plan.title}</h2>
            <p className="description">{data.plan.days} sessions · {data.plan.minutes} min · {equipmentLabel(data.plan.equipment)}</p>
          </div>
          {planGoals(data.plan).includes('Build strength') && <StrengthMark />}
        </div>
        <ul className="plan-schedule" aria-label="Saved workout days">
          {(data.plan.sessionDays ?? suggestedWorkoutDays[data.plan.days]).map(day => <li key={day}>{day}</li>)}
        </ul>
        <Button className="feature-action" onClick={() => {
          setProfile(data.plan);
          go('trainer-review');
        }}>Edit plan <span aria-hidden="true">→</span></Button>
      </section>
      <MealIdeas plan={data.plan} onEdit={() => { setProfile(data.plan); go('trainer-edit'); }} />
    </>
  );
}
