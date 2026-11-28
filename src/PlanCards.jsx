import { Button, Card } from './ui.jsx';
import { formatNumber, makePlan } from './model.js';

export function MealIdeas({ plan, onEdit, compact = false }) {
  if (!plan) return null;
  const meals = plan.meals?.every(meal => Number.isFinite(meal.calories)) ? plan.meals
    : plan.meals && makePlan(plan).meals;
  const calories = meals?.reduce((total, meal) => total + meal.calories, 0);

  return (
    <Card title="Meal ideas" description={meals ? `${plan.diet} · example day · about ${formatNumber(calories)} kcal` : plan.meal}>
      {meals && <ul className="plan-meals">
        {meals.map(({ slot, name, ingredients, calories: mealCalories }) => (
          <li key={slot}>
            <p className="meal-idea-name"><span>{slot}</span><strong>{name}</strong><span>About {mealCalories} kcal</span></p>
            {!compact && <p className="description">{ingredients}</p>}
          </li>
        ))}
      </ul>}
      {onEdit && <Button className="meal-ideas-action" variant="text" onClick={onEdit}>
        Edit meal preferences <span aria-hidden="true">→</span>
      </Button>}
    </Card>
  );
}

export function StrengthMark() {
  return (
    <span className="strength-mark" aria-hidden="true">
      <svg viewBox="0 0 56 56" fill="none" focusable="false">
        <path d="M13 38c2 5 7 8 14 8 10 0 18-5 18-12 0-5-4-8-9-8-4 0-8 2-11 6l-1-9 5-3c2-1 3-3 2-5l-2-4c-1-2-4-2-6-1l-7 5c-2 2-3 4-3 7v16Z" fill="currentColor" fillOpacity=".13" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M14 38c4 2 8 1 11-2m-7-18 4 2m6 15c2-3 6-5 9-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}
