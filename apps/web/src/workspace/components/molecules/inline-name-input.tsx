import { components } from '@/globals';
import { useState } from 'react';

interface InlineNameInputProps {
  initialValue?: string;
  placeholder: string;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

export function InlineNameInput({
  initialValue = '',
  placeholder,
  onConfirm,
  onCancel,
}: InlineNameInputProps) {
  const [value, setValue] = useState(initialValue);
  const [settled, setSettled] = useState(false);

  const commit = () => {
    if (settled) return;
    setSettled(true);
    const trimmed = value.trim();
    if (trimmed) onConfirm(trimmed);
    else onCancel();
  };

  return (
    <components.Input
      autoFocus
      defaultValue={initialValue}
      placeholder={placeholder}
      className="h-7 px-2 py-0 text-sm"
      maxLength={120}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setValue(event.target.value)}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Enter') {
          event.preventDefault();
          commit();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          setSettled(true);
          onCancel();
        }
      }}
      onBlur={commit}
    />
  );
}
