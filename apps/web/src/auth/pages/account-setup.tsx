import { AuthShell } from '../components/molecules/auth-shell';
import { SetupForm } from '../components/organisms/setup-form';

export default function AccountSetupPage() {
  return (
    <AuthShell
      title="Set up your account"
      description="Tell us your name. A photo is optional and you can change both later."
    >
      <SetupForm />
    </AuthShell>
  );
}
