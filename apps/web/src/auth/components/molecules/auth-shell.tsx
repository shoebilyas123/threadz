import { components } from '@/globals';
import type { ReactNode } from 'react';

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-8">
        <div className="space-y-3 text-center">
          <components.Logo className="mx-auto size-16 rounded-sm" />
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-muted-foreground text-sm text-pretty">{description}</p>
        </div>

        <components.Card className="shadow-popover">
          <components.CardContent className="pt-6">{children}</components.CardContent>
        </components.Card>

        {footer ? <div className="text-center text-sm">{footer}</div> : null}
      </div>
    </main>
  );
}
