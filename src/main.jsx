import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from './Analytics.jsx';
import { Nutrition, WeightForm, Workout } from './Tracking.jsx';
import { Trainer } from './Trainer.jsx';
import { Button, ConfirmDialog, Notice } from './ui.jsx';
import { freshData, loadData, storageKey } from './model.js';
import vitalaWordmark from './assets/vitala-wordmark.svg';
import analyticsIcon from './assets/analytics.svg';
import workoutIcon from './assets/workout.svg';
import nutritionIcon from './assets/nutrition.svg';
import trainerIcon from './assets/trainer.svg';
import '@fontsource-variable/inter/wght.css';
import './foundations.css';
import './style.css';

const tabs = [
  { id: 'analytics', label: 'Overview', icon: analyticsIcon },
  { id: 'workout', label: 'Workout', icon: workoutIcon },
  { id: 'nutrition', label: 'Nutrition', icon: nutritionIcon },
  { id: 'trainer', label: 'Planner', icon: trainerIcon },
];

const unsavedWorkout = ['workout-active', 'workout-review', 'workout-discard'];
const moderatorMode = new URLSearchParams(window.location.search).get('moderator') === '1';

function ModeratorControls({ onClose, onReset, failNextMeal, setFailNextMeal }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    dialog.current.showModal();
  }, []);

  function close() {
    dialog.current.close();
    onClose();
  }

  return (
    <dialog ref={dialog} aria-labelledby="moderator-title" onCancel={event => { event.preventDefault(); close(); }}>
      <h2 id="moderator-title">Moderator controls</h2>
      <label className="demo-option">
        <input type="checkbox" checked={failNextMeal} onChange={event => setFailNextMeal(event.target.checked)} />
        Simulate the next meal save failure
      </label>
      <div className="dialog-actions">
        <Button autoFocus onClick={close}>Done</Button>
        <Button variant="text" onClick={onReset}>Reset sample data</Button>
      </div>
    </dialog>
  );
}

function App() {
  const [data, setData] = useState(loadData);
  const [screen, setScreen] = useState('analytics');
  const [hasNavigated, setHasNavigated] = useState(false);
  const [period, setPeriod] = useState('Week');
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [reset, setReset] = useState(false);
  const [leaveTask, setLeaveTask] = useState(null);
  const [mealEdited, setMealEdited] = useState(false);
  const [mealReturn, setMealReturn] = useState('nutrition');
  const [planReturn, setPlanReturn] = useState('trainer');
  const [failNextMeal, setFailNextMeal] = useState(false);
  const [goalReturn, setGoalReturn] = useState('analytics');
  const [weightReturn, setWeightReturn] = useState('analytics');
  const [moderatorOpen, setModeratorOpen] = useState(false);
  const moderatorButton = useRef(null);
  const view = useRef(null);
  const swipeStart = useRef(null);
  const motionDirection = useRef(0);
  const swipeSettle = useRef(null);
  const firstRender = useRef(true);
  const onMainScreen = tabs.some(tab => tab.id === screen);

  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const direction = motionDirection.current;
    motionDirection.current = 0;
    if (reducedMotion()) return;
    const distance = Math.min(60, view.current.clientWidth * .16);
    const animation = view.current?.animate([
      { opacity: .75, transform: direction ? `translate3d(${direction * distance}px, 0, 0)` : 'translateY(8px)' },
      { opacity: 1, transform: 'none' },
    ], { duration: direction ? 260 : 180, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    return () => animation?.cancel();
  }, [screen]);

  const screenTab = screen.startsWith('workout') ? 'workout'
    : screen.startsWith('trainer') ? 'trainer'
    : ['nutrition', 'meal-entry', 'nutrition-saved', 'meal-history', 'goals', 'weight-entry'].includes(screen) ? 'nutrition'
    : 'analytics';
  const activeTab = ['goals', 'goals-saved'].includes(screen) ? goalReturn
    : screen === 'weight-entry' ? 'analytics' : screenTab;

  function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function go(next) {
    clearSwipe();
    if (unsavedWorkout.includes(screen) && !unsavedWorkout.includes(next)) setSession(null);
    setHasNavigated(true);
    if (next === 'goals') setGoalReturn(screen);
    if (next === 'weight-entry') setWeightReturn(screen);
    if (next === 'meal-entry') setMealReturn(screen);
    if (next.startsWith('trainer') && screenTab !== 'trainer') {
      setPlanReturn(next === 'trainer-edit' ? screen : 'trainer');
    }
    if (next !== 'meal-entry') setMealEdited(false);
    setScreen(next);
    setNotice('');
    setError('');
    window.scrollTo(0, 0);
  }

  function openTab(id) {
    if (activeTab === id) return;
    if (unsavedWorkout.includes(screen)) setLeaveTask({ id, name: 'workout', entry: 'session' });
    else if (screen === 'meal-entry' && mealEdited) setLeaveTask({ id, name: 'meal', entry: 'meal entry' });
    else if (['trainer-goal', 'trainer-preferences', 'trainer-review', 'trainer-edit', 'trainer-customize'].includes(screen)) {
      setLeaveTask({ id, name: 'plan', entry: 'plan choices' });
    }
    else {
      motionDirection.current = Math.sign(tabs.findIndex(tab => tab.id === id) - tabs.findIndex(tab => tab.id === activeTab));
      go(id);
    }
  }

  function clearSwipe() {
    swipeStart.current = null;
    swipeSettle.current?.cancel();
    swipeSettle.current = null;
    if (view.current) view.current.style.transform = '';
  }

  function beginSwipe(event) {
    clearSwipe();
    if (!onMainScreen || event.touches.length !== 1 ||
      event.target.closest('button, a, input, select, textarea, [data-local-swipe]')) return;
    const { clientX: x, clientY: y } = event.touches[0];
    if (x < 24 || x > document.documentElement.clientWidth - 24) return;
    swipeStart.current = { x, y, axis: null, offset: 0 };
  }

  function moveSwipe(event) {
    const start = swipeStart.current;
    if (!start || event.touches.length !== 1 || start.axis === 'vertical') return;
    const { clientX, clientY } = event.touches[0];
    const dx = clientX - start.x;
    const dy = clientY - start.y;
    if (!start.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 10) {
      start.axis = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'horizontal' : 'vertical';
    }
    if (start.axis !== 'horizontal' || reducedMotion()) return;
    const neighbor = tabs[tabs.findIndex(tab => tab.id === screen) + (dx < 0 ? 1 : -1)];
    start.offset = Math.sign(dx) * Math.min(Math.abs(dx) * (neighbor ? .78 : .22), view.current.clientWidth * .24);
    view.current.style.transform = `translate3d(${start.offset}px, 0, 0)`;
  }

  function settleSwipe() {
    const offset = swipeStart.current?.offset ?? 0;
    clearSwipe();
    if (!offset || reducedMotion()) return;
    swipeSettle.current = view.current.animate([
      { transform: `translate3d(${offset}px, 0, 0)` },
      { transform: 'none' },
    ], { duration: 200, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }

  function endSwipe(event) {
    const start = swipeStart.current;
    if (!start || event.touches.length) return;
    const { clientX, clientY } = event.changedTouches[0];
    const dx = clientX - start.x;
    if (start.axis !== 'horizontal' || Math.abs(dx) < Math.min(84, view.current.clientWidth * .21) ||
        Math.abs(dx) < Math.abs(clientY - start.y) * 1.25) {
      settleSwipe();
      return;
    }
    const direction = dx < 0 ? 1 : -1;
    const target = tabs[tabs.findIndex(tab => tab.id === screen) + direction];
    if (target) openTab(target.id);
    else settleSwipe();
  }

  function commit(update, message, next) {
    const updated = update(data);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      setError('Vitala could not save this change. Your entry is still here. Allow browser storage, then try saving again.');
      return false;
    }
    setData(updated);
    go(next);
    setNotice(message);
    return true;
  }

  function takeMealFailure() {
    if (!failNextMeal) return false;
    setFailNextMeal(false);
    return true;
  }

  return (
    <>
      <div className="app-shell">
        <a href="#main" className="skip-link">Skip to content</a>
        <header className="brand-bar">
          <img className="brand-wordmark" src={vitalaWordmark} alt="Vitala" width="193" height="73" />
        </header>
        <main id="main" tabIndex={-1} ref={view} className={`frame-content ${onMainScreen ? 'swipe-screen' : ''}`} onTouchStart={beginSwipe} onTouchMove={moveSwipe} onTouchEnd={endSwipe} onTouchCancel={settleSwipe}>
          <Notice error>{error}</Notice>
          {screen.startsWith('workout') && <Workout {...{ screen, go, data, session, setSession, commit }} />}
          {['nutrition', 'meal-entry', 'nutrition-saved', 'meal-history', 'goals'].includes(screen) && <Nutrition
            {...{ screen, data, go, commit, goalReturn, mealReturn, takeMealFailure }} onMealEdit={() => setMealEdited(true)} />}
          {screenTab === 'trainer' && <Trainer {...{ screen, go, data, commit, planReturn }} say={setNotice} />}
          {screen === 'weight-entry' && <WeightForm {...{ go, commit, weightReturn }} />}
          {screenTab === 'analytics' && <Analytics {...{ screen, data, go, period, setPeriod, goalReturn, hasNavigated }} />}
          {screen === 'analytics' && <footer className="description prototype-notice">Sample prototype for learning and educational purposes only. Not for commercial use or commercial testing.</footer>}
          <span className="sr-only" role="status">{notice}</span>
        </main>
        {moderatorMode && <div className="moderator-action">
          <button className="button button-text" type="button" aria-haspopup="dialog" onClick={() => setModeratorOpen(true)} ref={moderatorButton}>Moderator controls</button>
        </div>}
        <nav aria-label="Main navigation" className="app-nav">
          {tabs.map(({ id, label, icon }) => (
            <button className="selection-item" key={id} type="button" aria-current={id === activeTab ? 'page' : undefined} onClick={() => openTab(id)}>
              <span aria-hidden="true" className="nav-icon" style={{ '--icon': `url("${icon}")` }} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>
      {moderatorOpen && <ModeratorControls {...{ failNextMeal, setFailNextMeal }} onReset={() => setReset(true)}
        onClose={() => { setModeratorOpen(false); moderatorButton.current?.focus(); }} />}
      {leaveTask && <ConfirmDialog title={`Leave this ${leaveTask.name}?`} cancelText="Keep working" confirmText="Discard and leave"
        onClose={() => setLeaveTask(null)} onConfirm={() => { go(leaveTask.id); setLeaveTask(null); }}>
        Leaving discards your unsaved {leaveTask.entry}.
      </ConfirmDialog>}
      {reset && <ConfirmDialog title="Reset sample data?" cancelText="Keep entries" confirmText="Reset data" onClose={() => setReset(false)} onConfirm={() => {
        setReset(false);
        setModeratorOpen(false);
        setFailNextMeal(false);
        setPeriod('Week');
        commit(freshData, 'Sample data reset.', 'analytics');
      }}>This restores the original demo entries in this browser.</ConfirmDialog>}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
