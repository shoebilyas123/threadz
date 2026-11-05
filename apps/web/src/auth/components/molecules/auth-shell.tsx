import { components } from '@/globals';
import { Sparkles } from 'lucide-react';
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
          <span className="bg-review-analyzing text-primary inline-flex size-12 items-center justify-center rounded-2xl">
            <Sparkles className="size-6" />
          </span>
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
