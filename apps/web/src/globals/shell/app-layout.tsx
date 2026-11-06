import { Sparkles } from 'lucide-react';
import { Link, Outlet } from 'react-router';
import { UserMenu } from './user-menu';

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-border flex h-14 shrink-0 items-center justify-between border-b px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <span className="bg-review-analyzing text-primary inline-flex size-7 items-center justify-center rounded-lg">
            <Sparkles className="size-4" />
          </span>
          Brainstormer
        </Link>
        <UserMenu />
      </header>

      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  );
}
