import { useState } from 'react';

type Props = { name: string; value: string; onChange: (value: string) => void };

/** Optional text, folded away so a long exercise list stays short. */
export function DescriptionInput({ name, value, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <details className="description-editor">
      <summary>{value ? 'Description ✓' : 'Add description'}</summary>
      <textarea
        aria-label={`Description of ${name}`}
        rows={3}
        value={draft ?? value}
        onChange={(event) => {
          setDraft(event.target.value);
          onChange(event.target.value);
        }}
        onBlur={() => setDraft(null)}
      />
    </details>
  );
}
