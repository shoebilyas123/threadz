import { components } from '@/globals';
import { FileText, Folder, MoreHorizontal, Plus, Search } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { SAMPLE_FILES, SAMPLE_RECENT, type SampleFile } from '../../constants/sample-workspace';
import { usePlayInView } from '../../hooks/use-play-in-view';
import { GuidedCursor } from '../molecules/guided-cursor';

const CLICK_TARGET = SAMPLE_FILES[0]?.name;

function FileIcon({ kind }: { kind: SampleFile['kind'] }) {
  return kind === 'folder' ? (
    <Folder className="text-primary size-4" />
  ) : (
    <FileText className="text-muted-foreground size-4" />
  );
}

/**
 * Static recreation of the workspace file browser. Once scrolled into view, a guided cursor
 * glides to the first file row and "opens" it, hinting at where the next section picks up.
 */
export function MockWorkspace() {
  const { ref: sectionRef, isInView } = usePlayInView();
  const rowRef = useRef<HTMLTableRowElement>(null);
  const reduceMotion = useReducedMotion();
  const [cursor, setCursor] = useState({ x: 0, y: 0, visible: false, clicking: false });
  const [activeRow, setActiveRow] = useState<string | null>(null);

  useEffect(() => {
    if (!isInView) return;

    if (reduceMotion) {
      const timer = setTimeout(() => setActiveRow(CLICK_TARGET ?? null), 0);
      return () => clearTimeout(timer);
    }

    const container = sectionRef.current;
    const row = rowRef.current;
    if (!container || !row) return;

    const containerRect = container.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const target = {
      x: rowRect.left + 24 - containerRect.left,
      y: rowRect.top + rowRect.height / 2 - containerRect.top,
    };
    const start = { x: containerRect.width - 48, y: containerRect.height - 48 };

    const timers = [
      setTimeout(() => setCursor({ ...start, visible: true, clicking: false }), 100),
      setTimeout(() => setCursor({ ...target, visible: true, clicking: false }), 200),
      setTimeout(() => setCursor((current) => ({ ...current, clicking: true })), 1050),
      setTimeout(() => setActiveRow(CLICK_TARGET ?? null), 1100),
      setTimeout(() => setCursor((current) => ({ ...current, clicking: false })), 1500),
    ];
    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
  }, [isInView, reduceMotion, sectionRef]);

  return (
    <div ref={sectionRef} className="relative space-y-8 p-6">
      <div className="space-y-2">
        <p className="text-muted-foreground text-sm font-medium">Recently used</p>
        <div className="grid grid-cols-5 gap-3">
          {SAMPLE_RECENT.map((item) => (
            <div
              key={item.name}
              className="bg-card border-border flex flex-col gap-2 rounded-sm border p-3 text-left"
            >
              <Folder
                className={item.kind === 'folder' ? 'text-primary size-5' : 'size-5'}
                aria-hidden
              />
              <span className="truncate text-sm font-medium">{item.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <p className="text-muted-foreground text-sm font-medium">All files</p>
          <div className="relative ml-4 w-full max-w-sm">
            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <components.Input readOnly value="" placeholder="Search" className="pl-9" />
          </div>
          <components.Button size="sm" className="ml-auto gap-1.5">
            <Plus className="size-4" />
            New
          </components.Button>
        </div>

        <components.Table>
          <components.TableHeader>
            <components.TableRow className="hover:bg-transparent">
              <components.TableHead>Name</components.TableHead>
              <components.TableHead>Last modified</components.TableHead>
              <components.TableHead>Size</components.TableHead>
              <components.TableHead className="w-10" />
            </components.TableRow>
          </components.TableHeader>
          <components.TableBody>
            {SAMPLE_FILES.map((item, index) => (
              <components.TableRow
                key={item.name}
                ref={index === 0 ? rowRef : undefined}
                className={activeRow === item.name ? 'bg-muted/50' : 'hover:bg-transparent'}
              >
                <components.TableCell>
                  <span className="flex items-center gap-2">
                    <FileIcon kind={item.kind} />
                    <span className="truncate">{item.name}</span>
                  </span>
                </components.TableCell>
                <components.TableCell className="text-muted-foreground text-xs">
                  {item.modified}
                </components.TableCell>
                <components.TableCell className="text-muted-foreground text-xs">
                  {item.size ?? '—'}
                </components.TableCell>
                <components.TableCell>
                  <span className="text-muted-foreground flex size-8 items-center justify-center rounded-full">
                    <MoreHorizontal className="size-4" />
                  </span>
                </components.TableCell>
              </components.TableRow>
            ))}
          </components.TableBody>
        </components.Table>
      </div>

      <GuidedCursor x={cursor.x} y={cursor.y} visible={cursor.visible} clicking={cursor.clicking} />
    </div>
  );
}
