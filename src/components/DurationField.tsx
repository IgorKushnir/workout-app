import { useId, useState } from 'react';

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

/** Whole seconds, with -5 / +5 buttons and direct entry. */
export function DurationField({ label, value, min, max, onChange }: Props) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));

  const step = (by: number) => {
    setDraft(null);
    onChange(clamp(value + by));
  };

  return (
    <div className="duration">
      <label htmlFor={id}>{label} (s)</label>
      <div className="duration-controls">
        <button type="button" onClick={() => step(-5)} disabled={value <= min} aria-label={`${label} minus 5 seconds`}>
          −5
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          value={draft ?? value}
          onChange={(event) => {
            const text = event.target.value;
            setDraft(text);
            if (text.trim() !== '') onChange(clamp(Number(text)));
          }}
          onBlur={() => setDraft(null)}
        />
        <button type="button" onClick={() => step(5)} disabled={value >= max} aria-label={`${label} plus 5 seconds`}>
          +5
        </button>
      </div>
    </div>
  );
}
