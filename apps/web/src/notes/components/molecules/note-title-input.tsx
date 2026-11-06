import { useState } from 'react';

interface NoteTitleInputProps {
  value: string;
  onCommit: (name: string) => void;
}

export function NoteTitleInput({ value, onCommit }: NoteTitleInputProps) {
  const [lastValue, setLastValue] = useState(value);
  const [draft, setDraft] = useState(value);

  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value);
  }

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) onCommit(trimmed);
    else setDraft(value);
  };

  return (
    <input
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
      placeholder="Untitled"
      maxLength={120}
      aria-label="Note title"
      className="placeholder:text-muted-foreground w-full bg-transparent text-3xl font-semibold tracking-tight outline-none"
    />
  );
}
