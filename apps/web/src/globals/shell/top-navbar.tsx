import { Hooks as billingHooks } from '@/billing';
import { components as notesComponents } from '@/notes';
import { Hooks as reviewHooks, components as reviewComponents } from '@/reviews';
import { Mail } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useActiveEditor } from '../hooks/use-active-editor';
import { BetaRibbon } from '../components/molecules/beta-ribbon';
import { Button } from '../components/molecules/button';
import { Logo } from '../components/molecules/logo';
import { ThemeToggle } from '../components/organisms/theme-toggle';
import { UserMenu } from '../components/organisms/user-menu';

/** Top shell navbar: workspace icon, the always-on review-control pill, and the account menu. */
export function TopNavbar() {
  const navigate = useNavigate();
  const editor = useActiveEditor();
  const { settings } = reviewHooks.useReviewSettings();
  const usage = billingHooks.useUsage();
  const unitsLeft = usage.data ? Math.max(usage.data.unitsCap - usage.data.unitsUsed, 0) : null;

  return (
    <header className="border-border flex h-14 shrink-0 items-center justify-between gap-4 border-b px-4">
      <Button
        variant="ghost"
        size="icon"
        className="rounded-full"
        aria-label="Workspace home"
        onClick={() => void navigate('/app')}
      >
        <Logo className="size-9" />
      </Button>

      <div className="flex items-center gap-3">
        <div className="bg-card border-border shadow-floating flex items-center gap-1 rounded-full border px-2 py-1">
          {editor ? (
            <>
              <notesComponents.InsertMenu editor={editor} />
              <span className="bg-border h-5 w-px" />
            </>
          ) : null}
          {settings ? (
            <span className="text-muted-foreground px-1 text-xs font-medium">
              {settings.mode === 'AUTO' ? 'Auto' : 'Manual'}
            </span>
          ) : null}
          {editor ? <notesComponents.WordCount editor={editor} /> : null}
          {unitsLeft !== null ? (
            <span className="text-muted-foreground px-1 text-xs tabular-nums">
              {unitsLeft} {unitsLeft === 1 ? 'unit' : 'units'} left
            </span>
          ) : null}
          <reviewComponents.ReviewSettingsMenu />
        </div>
        <BetaRibbon />
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Contact us"
          onClick={() => void navigate('/contact')}
        >
          <Mail />
        </Button>
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
