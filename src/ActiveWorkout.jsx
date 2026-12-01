import { useEffect, useRef, useState } from 'react';
import { Button, Card, Notice, PageTitle, ScreenActions } from './ui.jsx';
import { formatNumber, guidedWorkoutReviewMinutes, validateNumbers } from './model.js';
import ExerciseFigure from './ExerciseFigure.jsx';

const workoutSetRules = {
  reps: { label: 'reps', min: 1, max: 200, whole: true },
  load: { label: 'added weight', min: 0, max: 500 },
};

function elapsedWorkoutTime(session, now) {
  return session.elapsed + (session.startedAt === null ? 0 : Math.max(0, now - session.startedAt));
}

function WorkoutSets({ exercise, updateExercise }) {
  const logged = exercise.loggedSets ?? [];
  const draft = exercise.nextSet ?? { reps: exercise.reps, load: exercise.load };
  const setNumber = logged.length + 1;
  const [errors, setErrors] = useState({});

  function change(field, value) {
    updateExercise(item => ({ ...item, nextSet: { ...draft, [field]: value } }));
    setErrors(current => ({ ...current, [field]: undefined }));
  }

  function logSet(event) {
    event.preventDefault();
    const { result, errors: nextErrors } = validateNumbers(draft, workoutSetRules);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      const field = event.currentTarget.elements.namedItem(Object.keys(nextErrors)[0]);
      requestAnimationFrame(() => field?.focus());
      return;
    }
    updateExercise(item => {
      const sets = item.loggedSets ?? [];
      if (sets.length >= Number(item.sets)) return item;
      return {
        ...item,
        loggedSets: [...sets, result],
        nextSet: result,
        completed: sets.length + 1 === Number(item.sets),
      };
    });
  }

  function undoSet() {
    updateExercise(item => ({
      ...item, loggedSets: item.loggedSets.slice(0, -1), nextSet: item.loggedSets.at(-1), completed: false,
    }));
    setErrors({});
  }

  return (
    <Card title="Your sets">
      {logged.length > 0 && <ol className="set-log workout-set-log" aria-label="Logged sets">
        {logged.map(({ reps, load }, index) => <li key={index}><span>Set {index + 1}</span><strong>{reps} reps · {formatNumber(load)} kg</strong></li>)}
      </ol>}
      {setNumber <= Number(exercise.sets) ? (
        <form className="workout-set-form active-set-form" noValidate onSubmit={logSet}>
          <div className="workout-set-fields">
            {Object.entries({ reps: `Set ${setNumber} reps`, load: 'Added weight (kg)' }).map(([field, label]) => {
              const { min, max, whole } = workoutSetRules[field];
              const value = Number(draft[field]);
              const stepValue = Number.isFinite(value) ? value : min;
              const id = `active-${field}`;
              return (
                <div className="workout-set-field" key={field}>
                  <label htmlFor={id}>{label}</label>
                  <div className="workout-set-stepper">
                    <Button variant="secondary" aria-label={`Decrease ${label.toLowerCase()}`} disabled={value <= min}
                      onClick={() => change(field, Math.max(min, stepValue - 1))}>−</Button>
                    <input id={id} name={field} type="number" inputMode={whole ? 'numeric' : 'decimal'} step={whole ? 1 : 'any'}
                      min={min} max={max} value={draft[field]} aria-invalid={errors[field] ? true : undefined}
                      aria-describedby={errors[field] ? `${id}-error` : undefined}
                      onChange={event => change(field, event.target.value)} />
                    <Button variant="secondary" aria-label={`Increase ${label.toLowerCase()}`} disabled={value >= max}
                      onClick={() => change(field, Math.min(max, stepValue + 1))}>+</Button>
                  </div>
                  {errors[field] && <span className="field-error" role="alert" id={`${id}-error`}>{errors[field]}</span>}
                </div>
              );
            })}
          </div>
          <div className="workout-set-actions">
            <Button variant="secondary" type="submit">Log set</Button>
            {logged.length > 0 && <Button variant="secondary" onClick={undoSet}>Undo last set</Button>}
          </div>
        </form>
      ) : (
        <div className="workout-set-complete">
          <p className="description" role="status">All {exercise.sets} sets logged.</p>
          <Button variant="secondary" onClick={undoSet}>Undo last set</Button>
        </div>
      )}
    </Card>
  );
}

export default function ActiveWorkout({ session, setSession, onCancel, onFinish, onReviewRun }) {
  const [now, setNow] = useState(() => performance.now());
  const [saveAttempted, setSaveAttempted] = useState(false);
  const exerciseIndex = session.exerciseIndex ?? 0;
  const exercise = session.exercises[exerciseIndex];
  const isRunning = session.startedAt !== null;
  const exerciseHeading = useRef(null);

  useEffect(() => {
    exerciseHeading.current?.focus();
  }, [exerciseIndex]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => setNow(performance.now()), 250);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  function toggleTimer() {
    const time = performance.now();
    setNow(time);
    setSession(current => current.startedAt === null
      ? { ...current, startedAt: time }
      : { ...current, elapsed: elapsedWorkoutTime(current, time), startedAt: null });
  }

  function updateExercise(update) {
    setSession(current => ({
      ...current,
      exercises: current.exercises.map((item, index) => index === exerciseIndex ? update(item) : item),
    }));
  }

  const seconds = Math.floor(elapsedWorkoutTime(session, now) / 1000);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const timerLabel = isRunning ? 'Pause timer' : session.elapsed ? 'Resume timer' : 'Start timer';

  return (
    <>
      {exercise ? <header className="active-workout-heading" data-screen-code="WK-07">
        <p className="description">{session.activity} · Exercise {exerciseIndex + 1} of {session.exercises.length}</p>
      </header> : <PageTitle code="WK-03" title={session.activity} description="Use the timer and add your distance if you tracked it." />}
      <div className="frame-form active-workout">
        {exercise && <section className="panel active-exercise" aria-labelledby="current-exercise-name">
          <h1 ref={exerciseHeading} tabIndex={-1} id="current-exercise-name">{exercise.name}</h1>
          <p className="exercise-prescription">Planned: {exercise.sets ? `${exercise.sets} sets × ${exercise.reps} reps` : `${exercise.minutes} min`}</p>
          <ExerciseFigure name={exercise.name} />
          <p className="exercise-cue">{exercise.cue}</p>
        </section>}
        <section className={`session-summary ${exercise ? 'compact-session-timer' : ''}`} aria-label="Workout timer">
          <div>
            <h2>Elapsed · {session.minutes} min planned</h2>
            <p className="session-time" role="timer" aria-label="Elapsed workout time">{clock}</p>
          </div>
          <Button variant="secondary" onClick={toggleTimer}>{timerLabel}</Button>
        </section>
        {exercise && (exercise.sets ? <WorkoutSets key={exercise.name} exercise={exercise} updateExercise={updateExercise} />
          : <Card title="Exercise progress">
            <label className="demo-option">
              <input type="checkbox" checked={exercise.completed ?? false}
                onChange={event => updateExercise(item => ({ ...item, completed: event.target.checked }))} />
              Mark complete
            </label>
          </Card>)}
        {session.exercises.length > 1 && <div className="compact-actions exercise-navigation">
          <Button variant="secondary" disabled={exerciseIndex === 0} onClick={() => setSession(current => ({ ...current, exerciseIndex: exerciseIndex - 1 }))}>Previous exercise</Button>
          <Button variant="secondary" disabled={exerciseIndex === session.exercises.length - 1} onClick={() => setSession(current => ({ ...current, exerciseIndex: exerciseIndex + 1 }))}>Next exercise</Button>
        </div>}
        <ScreenActions className="active-workout-actions">
          {exercise && saveAttempted && guidedWorkoutReviewMinutes(session, now) === null && (
            <Notice error>Log a set, mark an exercise complete, or use the timer before saving.</Notice>
          )}
          {exercise ? <Button onClick={() => { if (onFinish() === false) setSaveAttempted(true); }}>Finish and review workout</Button> : <Button onClick={onReviewRun}>Review run</Button>}
          <Button variant="text" onClick={onCancel}>Discard workout</Button>
        </ScreenActions>
      </div>
    </>
  );
}
