function SquatFigure({ weighted }) {
  return (
    <svg viewBox="0 0 320 142" role="img" aria-label={weighted ? 'Goblet squat: start upright, then lower into a squat.' : 'Chair squat: start upright, then lower toward a chair.'}>
      <g fill="none" stroke="var(--vitala-line)" strokeWidth="2" strokeLinecap="round">
        <path d="M24 112h114M184 112h114" />
        {!weighted && <path d="M246 83h36v29M278 58v25" />}
      </g>
      <g fill="var(--vitala-subtle)"><circle cx="68" cy="20" r="10" /><circle cx="226" cy="31" r="10" /></g>
      <g fill="none" stroke="var(--vitala-copy)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M68 38v42l-16 28h17M68 80l17 28h17M68 43l19 14 8-10" />
        <path d="M226 48l15 26-30 12-14 22h18M241 74l24 13-18 21h18M227 52l20 7 7-8" />
      </g>
      {weighted && <g fill="var(--vitala-accent)">
        <rect x="87" y="34" width="16" height="25" rx="5" /><rect x="92" y="29" width="6" height="35" rx="3" />
        <rect x="246" y="37" width="16" height="25" rx="5" /><rect x="251" y="32" width="6" height="35" rx="3" />
      </g>}
      <g fill="var(--vitala-subtle)" fontSize="11" fontWeight="600" textAnchor="middle">
        <text x="81" y="135">Start</text><text x="241" y="135">Lower</text>
      </g>
    </svg>
  );
}

function MovementMark() {
  return (
    <svg viewBox="0 0 320 104" aria-hidden="true">
      <g fill="none" stroke="var(--vitala-line)" strokeWidth="2" strokeLinecap="round"><path d="M100 91h120M104 27h24M96 41h25" /></g>
      <circle cx="168" cy="16" r="10" fill="var(--vitala-subtle)" />
      <g fill="none" stroke="var(--vitala-copy)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M163 34l-12 27 17 13 13 14M151 61l-15 23h-16M160 39l20 13 18-5M157 39l-18 10" />
      </g>
      <path d="M208 22l10 10-10 10M217 32h-25" fill="none" stroke="var(--vitala-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ExerciseFigure({ name }) {
  if (name === 'Goblet squat') return <div className="exercise-figure"><SquatFigure weighted /></div>;
  if (name === 'Chair squat') return <div className="exercise-figure"><SquatFigure weighted={false} /></div>;
  // The cue supplies instructions; this mark does not claim to demonstrate other exercise forms.
  return <div className="exercise-figure exercise-figure-generic"><MovementMark /></div>;
}
