import { MealIdeas } from './PlanCards.jsx';
import { Button, Card, PageTitle, ScreenActions } from './ui.jsx';
import { dateLabel, daysAgo, formatNumber, inPeriod, macroKeys, macroLabels, sampleDay, sortLatest, suggestedWorkoutDays, totals } from './model.js';
import { useRef } from 'react';

const ranges = ['Day', 'Week', 'Month'];

const weekday = new Intl.DateTimeFormat('en-CA', { weekday: 'short', timeZone: 'UTC' });

function SessionBars({ workouts, period = 'Week' }) {
  const count = period === 'Month' ? Number(sampleDay.slice(-2)) : 7;
  const days = Array.from({ length: count }, (_, index) => daysAgo(count - index - 1));
  const durations = days.map(day => workouts.filter(workout => workout.date === day).reduce((sum, entry) => sum + entry.minutes, 0));
  const max = Math.ceil(Math.max(...durations, 20) / 20) * 20;
  return (
    <div className="session-chart" role="img" aria-label={`Workout minutes. ${days.map((day, i) => `${dateLabel(day)}: ${durations[i]} minutes`).join(', ')}`}>
      <div className="chart-scale" aria-hidden="true"><span>{max}</span><span>{max / 2}</span><span>0</span></div>
      <div className="session-bars" aria-hidden="true">
        {durations.map((minutes, i) => (
          <div className="session-bar" key={days[i]}>
            <div className="bar-slot"><i className={minutes ? 'bar-filled' : ''} style={{ height: minutes ? minutes / max * 100 + '%' : '2px' }} /></div>
            <span>{period === 'Week' ? weekday.format(new Date(days[i] + 'T00:00:00Z')) : Number(days[i].slice(-2))}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActivitySummary({ period, setPeriod, workouts, minutes, go }) {
  const start = useRef(null);
  return (
    <section className="activity-board" aria-labelledby="activity-title">
      <div className="activity-top">
        <h2 id="activity-title">Workout activity</h2>
        <div className="segments" role="group" aria-label="Analytics period">
          {ranges.map(range => <button className="selection-item" key={range} type="button" aria-pressed={range === period} onClick={() => setPeriod(range)}>{range}</button>)}
        </div>
      </div>
      <div className="activity-body" data-local-swipe
        onTouchStart={event => { start.current = event.touches.length === 1 ? event.touches[0] : null; }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={event => {
          const first = start.current;
          start.current = null;
          if (!first || event.touches.length) return;
          const end = event.changedTouches[0];
          const dx = end.clientX - first.clientX;
          if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(end.clientY - first.clientY) * 1.5) return;
          const next = ranges[ranges.indexOf(period) + (dx < 0 ? 1 : -1)];
          if (next) setPeriod(next);
        }}>
        <div className="activity-reading" key={period}>
          <div className="activity-metrics">
            <p><strong>{minutes}</strong> min</p>
            <p><strong>{workouts.length}</strong> {workouts.length === 1 ? 'session' : 'sessions'}</p>
          </div>
          {period === 'Day'
            ? <p className="activity-day">{workouts.length ? `Activity for ${dateLabel(sampleDay)}` : 'No workouts logged for this day.'}</p>
            : <SessionBars {...{ workouts, period }} />}
        </div>
      </div>
      <Button variant="board" onClick={() => go('progress-detail')}>View workout activity <span aria-hidden="true">→</span></Button>
    </section>
  );
}

export function Analytics({ screen, data, go, period, setPeriod, goalReturn, hasNavigated }) {
  const consumed = totals(data.meals.filter(meal => meal.date === sampleDay));
  const workouts = inPeriod(data.workouts, period);
  const minutes = workouts.reduce((sum, entry) => sum + entry.minutes, 0);

  if (screen === 'nutrition-detail') {
    return (
      <>
        <PageTitle code="AN-03" title="Nutrition detail" description={`${dateLabel(sampleDay)} · ${formatNumber(consumed.calories)} kcal`} />
        <div className="dashboard-pair">
          {macroKeys.map(key => <Card key={key} title={macroLabels[key]}
            description={`${formatNumber(consumed[key])} / ${formatNumber(data.goals[key])} g`} />)}
        </div>
        <MealIdeas plan={data.plan} onEdit={() => go('trainer-edit')} />
        <ScreenActions><Button onClick={() => go('analytics')}>Back</Button></ScreenActions>
      </>
    );
  }

  if (['weight-history', 'weight-detail'].includes(screen)) {
    const history = sortLatest(data.weights);
    const latest = history[0];
    const first = history.at(-1);
    const delta = latest.kg - first.kg;
    const showHistory = screen === 'weight-history';
    return (
      <>
        <PageTitle code={showHistory ? 'WT-02' : 'AN-04'} title={showHistory ? 'Weight history' : 'Weight detail'} />
        {showHistory
          ? <Card title="Measurements" tone="success"><ul className="history">{history.map(entry => <li key={entry.id}><span>{dateLabel(entry.date)}</span><strong>{entry.kg.toFixed(1)} kg</strong></li>)}</ul></Card>
          : <Card title="Latest weight" description={`${latest.kg.toFixed(1)} kg`} tone="success" />}
        <Card title={showHistory ? 'Sample target' : 'Trend'} description={showHistory ? '77.0 kg' : `${delta > 0 ? '+' : ''}${delta.toFixed(1)} kg since ${dateLabel(first.date)}`} />
        <ScreenActions>
          {!showHistory && <Button variant="secondary" onClick={() => go('weight-entry')}>Record Weight</Button>}
          <Button onClick={() => go(showHistory ? 'weight-detail' : 'analytics')}>{showHistory ? 'View Detail' : 'Done'}</Button>
        </ScreenActions>
      </>
    );
  }

  if (screen === 'goals-saved') {
    return (
      <>
        <PageTitle code="AN-01" title="Goals updated" description="Your new daily targets" />
        <Card title="Daily nutrition targets" tone="success">
          <ul className="plain-list">
            <li>Calories · {formatNumber(data.goals.calories)} kcal</li>
            {macroKeys.map(key => <li key={key}>{macroLabels[key]} · {formatNumber(data.goals[key])} g</li>)}
          </ul>
        </Card>
        <ScreenActions><Button onClick={() => go(goalReturn)}>Done</Button></ScreenActions>
      </>
    );
  }

  if (screen === 'progress-detail') {
    return (
      <>
        <PageTitle code="AN-01" title="Workout activity" description={`${period} · through ${dateLabel(sampleDay)}`} />
        <Card title="Progress summary" description={`${workouts.length} sessions · ${minutes} minutes`}>
          {period !== 'Day' && <SessionBars {...{ workouts, period }} />}
        </Card>
        <Card title="Workout history" description="View your logged workouts." onClick={() => go('workout-log')} />
        <ScreenActions><Button onClick={() => go('analytics')}>Back</Button></ScreenActions>
      </>
    );
  }

  const latest = sortLatest(data.weights)[0];
  return (
    <>
      <PageTitle code="AN-01" title="Your activity" focus={hasNavigated} />
      <ActivitySummary {...{ period, setPeriod, workouts, minutes, go }} />
      <div className="dashboard-pair">
        <Card title="Nutrition detail" description={`${formatNumber(consumed.calories)} kcal on ${dateLabel(sampleDay)}`} onClick={() => go('nutrition-detail')} tone="soft" />
        <Card title="Weight detail" description={`${latest.kg.toFixed(1)} kg · ${dateLabel(latest.date)}`} onClick={() => go('weight-detail')} tone="soft" />
      </div>
      <div className="compact-actions dashboard-actions">
        <Button variant="secondary" onClick={() => go('goals')}>Edit goals</Button>
        <Button variant="secondary" onClick={() => go('weight-entry')}>Record weight</Button>
      </div>
      {data.plan && <Card title="Your plan"
        description={`${(data.plan.sessionDays ?? suggestedWorkoutDays[data.plan.days]).join(', ')} · ${data.plan.minutes} min per session`}
        onClick={() => go('trainer')} />}
    </>
  );
}
