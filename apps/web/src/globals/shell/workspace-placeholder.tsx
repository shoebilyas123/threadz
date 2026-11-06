import { NotebookPen } from 'lucide-react';
import { useSession } from '../hooks/use-session';

export function WorkspacePlaceholder() {
  const { user } = useSession();
  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="bg-review-analyzing text-primary inline-flex size-12 items-center justify-center rounded-2xl">
        <NotebookPen className="size-6" />
      </span>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Welcome, {firstName}</h1>
        <p className="text-muted-foreground max-w-prose text-sm">
          Folders and notes arrive in the next phase. Your account is ready.
        </p>
      </div>
    </main>
  );
}
