import { Link, Navigate, useSearchParams } from 'react-router';
import { AuthShell } from '../components/molecules/auth-shell';
import { CodeForm } from '../components/organisms/code-form';

export default function VerifyOtpPage() {
  const [params] = useSearchParams();
  const email = params.get('email');

  if (!email) return <Navigate to="/login" replace />;

  return (
    <AuthShell
      title="Check your email"
      description={`We sent a code to ${email}. It expires in 10 minutes.`}
      footer={
        <Link to="/login" className="text-muted-foreground hover:text-foreground underline">
          Use a different email
        </Link>
      }
    >
      <CodeForm email={email} />
    </AuthShell>
  );
}
