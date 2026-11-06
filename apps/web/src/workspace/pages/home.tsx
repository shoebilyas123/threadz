import { NotebookPen } from 'lucide-react';

export default function WorkspaceHomePage() {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="bg-review-analyzing text-primary inline-flex size-12 items-center justify-center rounded-2xl">
        <NotebookPen className="size-6" />
      </span>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">No note open</h1>
        <p className="text-muted-foreground max-w-prose text-sm">
          Select a note from the sidebar, or use + to create a folder or note.
        </p>
      </div>
    </main>
  );
}
