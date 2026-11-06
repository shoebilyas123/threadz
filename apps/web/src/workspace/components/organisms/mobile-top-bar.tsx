import { components } from '@/globals';
import { Menu, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Sidebar } from './sidebar';

export function MobileTopBar() {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-border flex h-12 shrink-0 items-center gap-3 border-b px-3">
      <components.Sheet open={open} onOpenChange={setOpen}>
        <components.SheetTrigger asChild>
          <components.Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Open sidebar"
          >
            <Menu className="size-5" />
          </components.Button>
        </components.SheetTrigger>
        <components.SheetContent side="left" className="w-80 p-0">
          <components.SheetHeader className="sr-only">
            <components.SheetTitle>Brainstormer</components.SheetTitle>
          </components.SheetHeader>
          <Sidebar className="h-full" onNavigate={() => setOpen(false)} />
        </components.SheetContent>
      </components.Sheet>

      <span className="flex items-center gap-2 text-sm font-semibold">
        <span className="bg-review-analyzing text-primary inline-flex size-6 items-center justify-center rounded-md">
          <Sparkles className="size-3.5" />
        </span>
        Brainstormer
      </span>
    </div>
  );
}
