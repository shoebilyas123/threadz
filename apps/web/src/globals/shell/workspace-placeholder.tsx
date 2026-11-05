import { Sparkles } from 'lucide-react';
import { Button } from '../components/molecules/button';
import { useLayoutTier } from '../hooks/use-layout-tier';

export function WorkspacePlaceholder() {
  const tier = useLayoutTier();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <span className="bg-review-analyzing text-primary inline-flex size-14 items-center justify-center rounded-2xl">
        <Sparkles className="size-7" />
      </span>

      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Brainstormer</h1>
        <p className="text-muted-foreground max-w-prose text-sm">
          An AI that thinks with you — it reviews your notes while you write them.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button size="pill">Get started</Button>
        <Button size="pill" variant="outline">
          Learn more
        </Button>
      </div>

      <p className="text-muted-foreground font-mono text-xs">layout tier: {tier}</p>
    </main>
  );
}
