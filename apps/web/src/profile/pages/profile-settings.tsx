import { Hooks } from '@/globals';
import { Navigate } from 'react-router';
import { ProfileForm } from '../components/organisms/profile-form';

export default function ProfileSettingsPage() {
  const { user, isLoading } = Hooks.useSession();

  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <ProfileForm user={user} />
    </div>
  );
}
