import { APP_NAME } from '@brainstormer/shared';
import { Hooks, components } from '@/globals';
import { Link } from 'react-router';
import { ContactForm } from '../components/organisms/contact-form';
import { CONTACT_BODY, CONTACT_HEADLINE } from '../constants/copy';

export default function ContactPage() {
  const { user } = Hooks.useSession();
  const backTo = user ? '/app' : '/';

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-8">
        <div className="space-y-3 text-center">
          <components.Logo className="mx-auto size-16 rounded-sm" />
          <h1 className="text-2xl font-semibold tracking-tight">{CONTACT_HEADLINE}</h1>
          <p className="text-muted-foreground text-sm text-pretty">{CONTACT_BODY}</p>
        </div>

        <components.Card className="shadow-popover">
          <components.CardContent className="pt-6">
            <ContactForm />
          </components.CardContent>
        </components.Card>

        <div className="text-center text-sm">
          <Link to={backTo} className="text-muted-foreground hover:text-foreground underline">
            Back to {APP_NAME}
          </Link>
        </div>
      </div>
    </main>
  );
}
