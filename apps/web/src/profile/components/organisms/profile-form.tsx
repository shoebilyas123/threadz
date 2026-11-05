import { Hooks, components } from '@/globals';
import type { CurrentUser } from '@/globals';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';

export function ProfileForm({ user }: { user: CurrentUser }) {
  const updateProfile = Hooks.useUpdateProfile();
  const [name, setName] = useState(user.name ?? '');

  const saveAvatar = (fileId: string | null) => {
    updateProfile.mutate(
      { avatarFileId: fileId },
      {
        onSuccess: () => toast.success(fileId ? 'Photo updated' : 'Photo removed'),
        onError: () => toast.error('Could not update your photo'),
      },
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed === user.name) return;

    updateProfile.mutate(
      { name: trimmed },
      {
        onSuccess: () => toast.success('Name updated'),
        onError: () => toast.error('Could not update your name'),
      },
    );
  };

  return (
    <components.Card>
      <components.CardHeader>
        <components.CardTitle>Profile</components.CardTitle>
        <components.CardDescription>
          Signed in as {user.email}. Your email cannot be changed.
        </components.CardDescription>
      </components.CardHeader>

      <components.CardContent className="space-y-6">
        <components.AvatarPicker
          name={name || user.email}
          avatarUrl={user.avatarUrl}
          onChange={saveAvatar}
          disabled={updateProfile.isPending}
        />

        <form className="space-y-4" onSubmit={submit} noValidate>
          <div className="space-y-2">
            <components.Label htmlFor="profile-name">Name</components.Label>
            <components.Input
              id="profile-name"
              autoComplete="name"
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <components.Button
            type="submit"
            disabled={!name.trim() || name.trim() === user.name || updateProfile.isPending}
          >
            {updateProfile.isPending ? 'Saving…' : 'Save'}
          </components.Button>
        </form>
      </components.CardContent>
    </components.Card>
  );
}
