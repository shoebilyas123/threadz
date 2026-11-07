import { Hooks, components } from '@/globals';
import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import { errorMessage } from '../../lib/error-message';
import { FormError } from '../molecules/form-error';

export function SetupForm() {
  const { user } = Hooks.useSession();
  const updateProfile = Hooks.useUpdateProfile();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? '');
  const [avatarFileId, setAvatarFileId] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);

  const pickAvatar = (fileId: string | null) => {
    setAvatarFileId(fileId);
    setAvatarUrl(fileId ? `/api/files/${fileId}` : null);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    updateProfile.mutate(
      { name: trimmed, onboard: true, ...(avatarFileId ? { avatarFileId } : {}) },
      { onSuccess: () => void navigate('/app', { replace: true }) },
    );
  };

  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      <components.AvatarPicker
        name={name || user?.email || '?'}
        avatarUrl={avatarUrl}
        onChange={pickAvatar}
        disabled={updateProfile.isPending}
      />

      <div className="space-y-2">
        <components.Label htmlFor="name">Your name</components.Label>
        <components.Input
          id="name"
          autoComplete="name"
          autoFocus
          placeholder="Shoeb Ilyas"
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </div>

      <FormError
        message={
          updateProfile.error
            ? errorMessage(updateProfile.error, 'Could not save your profile')
            : null
        }
      />

      <components.Button
        type="submit"
        className="w-full"
        disabled={!name.trim() || updateProfile.isPending}
      >
        {updateProfile.isPending ? 'Saving…' : 'Start writing'}
      </components.Button>
    </form>
  );
}
