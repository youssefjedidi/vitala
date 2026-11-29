import { useEffect, useMemo, useRef, useState } from 'react';
import { loadFoodCatalog, searchFoods } from './foods.js';
import { Button, Card, ConfirmDialog, Field, PageTitle, ScreenActions } from './ui.jsx';
import { formatNumber, macroKeys, macroLabels, parseNumber, sampleDay, totals, validateNumbers } from './model.js';
import { focusFirstError, useFields } from './forms.js';
import { makeMeal, mealItems, mealTypes, upsertMeal } from './meals.js';

function entryId() { return crypto.randomUUID(); }
function macroLine(values) {
  return `${formatNumber(values.protein)} g protein · ${formatNumber(values.carbs)} g carbs · ${formatNumber(values.fat)} g fat · ${formatNumber(values.fibre)} g fibre`;
}

const portionUnits = {
  g: { label: 'Portion (g)', name: 'grams', weight: 1, increment: 10 },
  oz: { label: 'Portion (oz)', name: 'ounces', weight: 28.349523125, increment: 1 },
};

function portionDisplay(amount) {
  // Keep very small portions visibly above zero.
  return String(Number(amount < 0.01 ? amount.toPrecision(2) : amount.toFixed(2)));
}

export default function MealForm({ onBack, commit, onEdit, takeMealFailure, initialMeal }) {
  const emptyFields = { name: '', calories: '', protein: '', carbs: '', fat: '', fibre: '' };
  const fields = useFields(emptyFields, markEdit);
  const [items, setItems] = useState(() => initialMeal ? mealItems(initialMeal) : []);
  const [step, setStep] = useState(initialMeal ? 'compose' : 'food');
  const [editingItem, setEditingItem] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [portionDiscardOpen, setPortionDiscardOpen] = useState(false);
  const [itemToRemove, setItemToRemove] = useState(null);
  const mealId = useRef(initialMeal?.id ?? entryId());
  const saving = useRef(false);
  const [failedEntry, setFailedEntry] = useState(null);
  const [manual, setManual] = useState(false);
  const [mealType, setMealType] = useState(initialMeal?.mealType
    ?? (mealTypes.includes(initialMeal?.name) ? initialMeal.name : initialMeal?.name === 'Morning snack' ? 'Snack' : 'Lunch'));
  const [unit, setUnit] = useState('g');
  const [portionDraft, setPortionDraft] = useState({ quantity: '', grams: null });
  const [query, setQuery] = useState('');
  const [food, setFood] = useState(null);
  const [fibre, setFibre] = useState('');
  const [foodErrors, setFoodErrors] = useState({});
  const [catalog, setCatalog] = useState();
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [visibleCount, setVisibleCount] = useState(5);

  function markEdit() {
    setDirty(true);
    onEdit();
  }

  function cancelMeal() {
    if (dirty) setDiscardOpen(true);
    else onBack();
  }

  useEffect(() => {
    let active = true;
    loadFoodCatalog().then(
      foods => { if (active) setCatalog(foods); },
      () => { if (active) setCatalog(null); }
    );
    return () => { active = false; };
  }, [loadAttempt]);

  const matches = useMemo(() => catalog ? searchFoods(catalog, query) : [], [catalog, query]);
  const cupSize = food?.cupGrams;
  const units = { ...portionUnits, cup: { label: 'Cups', name: 'servings', weight: cupSize, increment: .5 } };
  const { label: unitLabel, name: portionField, weight: unitWeight, increment } = units[unit];
  const { quantity, grams } = portionDraft;
  const amount = grams === null ? Number(quantity) : grams / unitWeight;
  const smallerPortion = Math.max(increment, amount - increment);
  const largerPortion = Math.max(increment, amount + increment);
  const portion = parseNumber(quantity.trim() && Number((grams ?? amount * unitWeight).toFixed(4)), {
    label: 'portion (g equivalent)', min: 1, max: 5000,
  });
  const missingFibre = food?.fibre === null;
  const fibreInput = parseNumber(fibre, { label: 'fibre (g)', max: 500 });
  const scaled = food && !portion.error ? Object.fromEntries(
    ['calories', ...macroKeys].map(key => [key, key === 'fibre' && missingFibre
      ? (fibreInput.error ? null : fibreInput.value)
      : food[key] * (portion.value / 100)])
  ) : null;
  const originalItem = items.find(item => item.id === editingItem);
  const portionChanged = originalItem && food && !manual && (portion.error
    || portion.value !== originalItem.grams
    || (missingFibre && (fibreInput.error || fibreInput.value !== originalItem.fibre)));

  function leaveFoodEdit() {
    setPortionDiscardOpen(false);
    setEditingItem(null);
    setStep('compose');
  }

  function submit(event) {
    event.preventDefault();
    if (!manual) {
      const errors = {};
      if (!food) return;
      if (portion.error) errors[portionField] = portion.error;
      else if (missingFibre && fibreInput.error) errors.fibre = fibreInput.error;
      setFoodErrors(errors);
      if (Object.keys(errors).length) {
        focusFirstError(event.currentTarget, errors);
        return;
      }
      stageFood({ ...scaled, name: food.name, foodCode: food.code, grams: portion.value,
        portionUnit: unit, id: editingItem ?? entryId() });
      return;
    }

    const rules = Object.fromEntries(macroKeys.map(key => [key, { label: macroLabels[key], max: 500 }]));
    if (fields.values.calories.trim()) rules.calories = { label: 'Calories', max: 20000 };
    const { result, errors } = validateNumbers(fields.values, rules);
    const name = fields.values.name.trim();
    if (!name || name.length > 60) errors.name = 'Enter a food name of 1 to 60 characters.';
    fields.setErrors(errors);
    if (Object.keys(errors).length) {
      focusFirstError(event.currentTarget, errors);
      return;
    }
    stageFood({ ...result, name, id: editingItem ?? entryId() });
  }

  function changeQuery(event) {
    markEdit();
    setQuery(event.target.value);
    setVisibleCount(5);
  }

  function chooseFood(item) {
    markEdit();
    setFood(item);
    setUnit('g');
    setPortionDraft({ quantity: '', grams: null });
    setFibre('');
    setFoodErrors({});
  }

  function changePortion(value, exactGrams = null) {
    markEdit();
    setPortionDraft({ quantity: value, grams: exactGrams });
    setFibre('');
    setFoodErrors({});
  }

  function changeUnit(event) {
    markEdit();
    const nextUnit = event.target.value;
    if (portion.error) {
      changePortion(nextUnit === 'cup' ? '1' : '');
    } else {
      const exactGrams = grams ?? amount * unitWeight;
      setPortionDraft({ quantity: portionDisplay(exactGrams / units[nextUnit].weight), grams: exactGrams });
      setFoodErrors({});
    }
    setUnit(nextUnit);
  }

  function backToFoodSearch() {
    setManual(false);
    setFood(null);
    setUnit('g');
    setFoodErrors({});
  }

  function stageFood(entry) {
    markEdit();
    setItems(current => editingItem
      ? current.map(item => item.id === editingItem ? entry : item)
      : [...current, entry]);
    setEditingItem(null);
    setStep('compose');
  }

  function addAnotherFood() {
    setEditingItem(null);
    backToFoodSearch();
    fields.setValues(emptyFields);
    fields.setErrors({});
    setQuery('');
    setStep('food');
  }

  function editFood(item) {
    setEditingItem(item.id);
    fields.setErrors({});
    setFoodErrors({});
    const match = item.foodCode && catalog?.find(food => food.code === item.foodCode);
    if (match) {
      setManual(false);
      setFood(match);
      const nextUnit = item.portionUnit === 'cup' && !match.cupGrams ? 'g' : item.portionUnit ?? 'g';
      const weight = nextUnit === 'cup' ? match.cupGrams : portionUnits[nextUnit].weight;
      setUnit(nextUnit);
      setPortionDraft({ quantity: portionDisplay(item.grams / weight), grams: item.grams });
      setFibre(match.fibre === null ? String(item.fibre) : '');
    } else {
      setManual(true);
      setFood(null);
      fields.setValues(Object.fromEntries(Object.keys(emptyFields).map(key => [key, String(item[key] ?? '')])));
    }
    setStep('food');
  }

  function saveMeal(entry) {
    if (saving.current) return;
    if (takeMealFailure()) {
      setFailedEntry(entry);
      return;
    }
    saving.current = true;
    const saved = commit(data => upsertMeal(data, entry), `${entry.name} saved.`, 'nutrition-saved');
    if (!saved) {
      saving.current = false;
      setFailedEntry(entry);
    }
  }

  if (failedEntry) {
    return (
      <>
        <PageTitle code="ER-01" title="Meal not saved" description="Your foods are still here." />
        <Card title={failedEntry.name} description={macroLine(failedEntry)} tone="error" />
        <ScreenActions>
          <Button variant="secondary" onClick={() => setFailedEntry(null)}>Edit meal</Button>
          <Button onClick={() => saveMeal(failedEntry)}>Retry save</Button>
        </ScreenActions>
      </>
    );
  }
  const draft = makeMeal({ id: mealId.current, date: initialMeal?.date ?? sampleDay, mealType, items });
  const draftTotal = totals([draft]);
  const discardDialog = discardOpen && <ConfirmDialog title="Discard meal changes?" cancelText="Keep working" confirmText="Discard changes"
    onClose={() => setDiscardOpen(false)} onConfirm={onBack}>
    Your unsaved changes will be lost. Saved meals and daily totals will stay as they are.
  </ConfirmDialog>;

  if (step === 'compose') {
    return <>
      <PageTitle code="NU-03" title={mealType} description={`${items.length} ${items.length === 1 ? 'food' : 'foods'}`} />
      <Field label="Meal" name="meal-type" value={mealType} onChange={event => { markEdit(); setMealType(event.target.value); }}>
        {mealTypes.map(option => <option key={option}>{option}</option>)}
      </Field>
      <Card title="Foods in this meal">
        {items.length ? <ul className="meal-food-list">
          {items.map(item => <li key={item.id}>
            <div><strong>{item.name}</strong><p className="description">{item.grams ? `${formatNumber(item.grams)} g · ` : ''}{formatNumber(totals([item]).calories)} kcal</p></div>
            <div className="meal-item-actions">
              <Button variant="text" aria-label={`Edit ${item.name}`} onClick={() => editFood(item)}>Edit</Button>
              <Button variant="text" aria-label={`Remove ${item.name}`} onClick={() => setItemToRemove(item)}>Remove</Button>
            </div>
          </li>)}
        </ul> : <p className="description">Add a food before saving this meal.</p>}
        <Button variant="secondary" className="add-another-food" onClick={addAnotherFood}>＋ Add another food</Button>
      </Card>
      <Card title="Meal total">
        <p className="meal-total-energy">{formatNumber(draftTotal.calories)} kcal</p>
        <dl className="food-nutrients">{macroKeys.map(key => <div key={key}>
          <dt>{key === 'carbs' ? 'Carbs' : macroLabels[key]}</dt><dd>{formatNumber(draftTotal[key])} g</dd>
        </div>)}</dl>
      </Card>
      <ScreenActions className="meal-portion-actions">
        <Button variant="secondary" onClick={cancelMeal}>Cancel</Button>
        <Button disabled={!items.length} onClick={() => saveMeal(draft)}>Save {mealType} · {formatNumber(draftTotal.calories)} kcal</Button>
      </ScreenActions>
      {discardDialog}
      {itemToRemove && <ConfirmDialog title="Remove this food?" cancelText="Keep food" confirmText="Remove food"
        onClose={() => setItemToRemove(null)} onConfirm={() => {
          markEdit();
          setItems(current => current.filter(item => item.id !== itemToRemove.id));
          setItemToRemove(null);
        }}>{itemToRemove.name} will be removed from this meal when you save your changes.</ConfirmDialog>}
    </>;
  }
  return (
    <>
      <PageTitle code="NU-02" title={manual ? 'Enter food manually' : food ? food.name : 'Add food'}
        description={editingItem ? `Edit food in ${mealType}` : `For ${mealType}`} />
      <form className="frame-form" noValidate onSubmit={submit}>
        {manual ? (
          <Card title="Food details">
            <Field label="Food name" maxLength={60} {...fields.input('name')} />
            <Field label="Calories (kcal, optional)" inputMode="decimal" {...fields.input('calories')} />
            <div className="fields-grid">
              {macroKeys.map(key => <Field key={key} label={`${macroLabels[key]} (g)`} inputMode="decimal" {...fields.input(key)} />)}
            </div>
          </Card>
        ) : !food ? (
          <>
            <Field label="Meal" name="meal-type" value={mealType} onChange={event => {
              markEdit();
              setMealType(event.target.value);
            }}>
              {['Breakfast', 'Lunch', 'Dinner', 'Snack'].map(option => <option key={option}>{option}</option>)}
            </Field>
            <div className="food-search">
              <Field label="Search foods" name="food" type="search" value={query} onChange={changeQuery}
                placeholder="e.g. lentil soup" autoComplete="off" />
              {catalog === undefined && <p role="status" className="description">Loading foods…</p>}
              {catalog === null && (
                <>
                  <p role="status" className="description">The food list couldn’t load.</p>
                  <Button className="meal-input-mode" variant="text" onClick={() => {
                    setCatalog(undefined);
                    setLoadAttempt(attempt => attempt + 1);
                  }}>Retry food search</Button>
                </>
              )}
              {catalog && !query.trim() && matches.length > 0 && <p className="description">Suggested foods</p>}
              {matches.slice(0, visibleCount).map(item => (
                <button type="button" key={item.code} className="selection-item food-option" onClick={() => chooseFood(item)}>
                  {item.name}<span aria-hidden="true">→</span>
                </button>
              ))}
              {catalog && !matches.length && <p role="status" className="description">No foods found. Try a different name or enter the values manually.</p>}
              {matches.length > visibleCount && (
                <Button className="meal-input-mode" variant="text" onClick={() => setVisibleCount(count => count + 5)}>
                  Show more foods ({matches.length - visibleCount})
                </Button>
              )}
            </div>
            <Button className="meal-input-mode" variant="text" onClick={() => setManual(true)}>Enter macros manually</Button>
          </>
        ) : (
          <>
            <Card title="Portion">
              <div className="field-stack portion-fields">
                <Field label="Unit" name="portion-unit" value={unit} onChange={changeUnit}>
                  <option value="g">Grams</option>
                  <option value="oz">Ounces</option>
                  {cupSize && <option value="cup">250 mL cup</option>}
                </Field>
                <div className="portion-stepper">
                  <Button variant="secondary" aria-label="Decrease portion" disabled={amount <= increment}
                    onClick={() => changePortion(portionDisplay(smallerPortion), smallerPortion * unitWeight)}>−</Button>
                  <Field label={unitLabel} name={portionField} type="number" step="any" inputMode="decimal" value={quantity}
                    onChange={event => changePortion(event.target.value)}
                    error={foodErrors[portionField]} placeholder={unit === 'g' ? 'e.g. 150' : 'e.g. 5.3'} />
                  <Button variant="secondary" aria-label="Increase portion" disabled={largerPortion * unitWeight > 5000}
                    onClick={() => changePortion(portionDisplay(largerPortion), largerPortion * unitWeight)}>+</Button>
                </div>
                {unit !== 'g' && !portion.error && <p className="description">{formatNumber(portion.value)} g equivalent</p>}
                {missingFibre && (
                  <>
                    <p className="description">The catalog doesn’t list fibre for this food. Enter the amount for your portion.</p>
                    <Field label="Fibre (g)" name="fibre" inputMode="decimal" value={fibre} error={foodErrors.fibre}
                      onChange={event => { markEdit(); setFibre(event.target.value); setFoodErrors({}); }} />
                  </>
                )}
              </div>
            </Card>
            {scaled && (
              <Card title="Nutrition estimate">
                <p className="food-energy" role="status"><strong>{formatNumber(Math.round(scaled.calories))}</strong> kcal <span>{formatNumber(portion.value)} g portion</span></p>
                <dl className="food-nutrients">
                  {macroKeys.map(key => (
                    <div key={key}>
                      <dt>{key === 'carbs' ? 'Carbs' : macroLabels[key]}</dt>
                      <dd>{scaled[key] === null ? 'Unknown' : `${formatNumber(scaled[key])} g`}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            )}
            <p className="food-source">Health Canada · Canadian Nutrient File</p>
          </>
        )}
        <ScreenActions className={food && !manual ? 'meal-portion-actions' : undefined}>
          <Button variant="secondary" onClick={() => {
            if (portionChanged) setPortionDiscardOpen(true);
            else if (editingItem) leaveFoodEdit();
            else if (food || manual) backToFoodSearch();
            else if (items.length) setStep('compose');
            else cancelMeal();
          }}>Back</Button>
          {(food || manual) && <Button type="submit">{editingItem ? 'Update food' : `Add to ${mealType}`}</Button>}
        </ScreenActions>
      </form>
      {discardDialog}
      {portionDiscardOpen && <ConfirmDialog title="Discard portion changes?" cancelText="Keep editing" confirmText="Discard changes"
        onClose={() => setPortionDiscardOpen(false)} onConfirm={leaveFoodEdit}>
        {!portion.error && formatNumber(portion.value) !== formatNumber(originalItem.grams)
          ? `Your change from ${formatNumber(originalItem.grams)} g to ${formatNumber(portion.value)} g has not been applied.`
          : 'Your portion changes have not been applied.'}
      </ConfirmDialog>}
    </>
  );
}

