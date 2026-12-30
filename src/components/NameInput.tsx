import { useState } from 'react';

type Props = { label: string; value: string; onChange: (value: string) => void };

/** Saves as you type. A blank name is never saved. */
export function NameInput({ label, value, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      aria-label={label}
      value={draft ?? value}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        if (text.trim() !== '') onChange(text.trim());
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
    />
  );
}
