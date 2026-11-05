import { AuthShell } from '../components/molecules/auth-shell';
import { EmailForm } from '../components/organisms/email-form';
import { GoogleSignIn } from '../components/organisms/google-sign-in';

export default function LoginPage() {
  return (
    <AuthShell
      title="Sign in to Brainstormer"
      description="An AI that thinks with you while you write."
      footer={
        <span className="text-muted-foreground">
          No password needed — we email you a code each time.
        </span>
      }
    >
      <div className="space-y-5">
        <GoogleSignIn />
        <EmailForm />
      </div>
    </AuthShell>
  );
}
