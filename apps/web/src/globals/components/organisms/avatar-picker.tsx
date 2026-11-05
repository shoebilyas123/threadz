import { ImagePlus, X } from 'lucide-react';
import { type ChangeEvent, useRef } from 'react';
import { useUploadImage } from '../../hooks/use-update-profile';
import { Avatar, AvatarFallback, AvatarImage } from '../molecules/avatar';
import { Button } from '../molecules/button';

interface AvatarPickerProps {
  name: string;
  avatarUrl: string | null;
  onChange: (fileId: string | null) => void;
  disabled?: boolean;
}

function initials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('');
  return letters.toUpperCase() || '?';
}

export function AvatarPicker({ name, avatarUrl, onChange, disabled }: AvatarPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadImage('avatar');

  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) upload.mutate(file, { onSuccess: (result) => onChange(result.id) });
  };

  return (
    <div className="flex items-center gap-4">
      <Avatar className="size-16">
        {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
        <AvatarFallback className="text-base">{initials(name)}</AvatarFallback>
      </Avatar>

      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || upload.isPending}
            onClick={() => input.current?.click()}
          >
            <ImagePlus />
            {upload.isPending ? 'Uploading…' : 'Choose photo'}
          </Button>

          {avatarUrl ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onChange(null)}
            >
              <X />
              Remove
            </Button>
          ) : null}
        </div>

        <p className="text-muted-foreground text-xs">
          {upload.error ? 'That image was not accepted' : 'PNG, JPEG, GIF or WebP, up to 5MB'}
        </p>
      </div>

      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        className="hidden"
        onChange={choose}
      />
    </div>
  );
}
