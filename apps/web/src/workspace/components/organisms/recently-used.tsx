import { components, lib } from '@/globals';
import { useNavigate } from 'react-router';
import { useTree } from '../../hooks/use-tree';
import { recentlyUsed } from '../../lib/build-tree';
import { FileIcon } from '../molecules/file-icon';

const RECENTLY_USED_LIMIT = 5;

/** "Recently used" row: the 5 most recently updated folders/notes, newest first. */
export function RecentlyUsed() {
  const { data: tree, isPending } = useTree();

  if (isPending) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <components.Skeleton key={index} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  const items = tree ? recentlyUsed(tree, RECENTLY_USED_LIMIT) : [];
  if (items.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-muted-foreground text-sm font-medium">Recently used</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => (
          <RecentlyUsedCard key={item.id} id={item.id} name={item.name} kind={item.kind} />
        ))}
      </div>
    </div>
  );
}

function RecentlyUsedCard({
  id,
  name,
  kind,
}: {
  id: string;
  name: string;
  kind: 'folder' | 'note';
}) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => void navigate(kind === 'folder' ? `/app/folders/${id}` : `/notes/${id}`)}
      className={lib.cn(
        'bg-card border-border hover:border-primary/50 flex flex-col gap-2 rounded-sm border p-3 text-left transition-colors',
      )}
    >
      <FileIcon kind={kind} className={kind === 'folder' ? 'text-primary size-5' : 'size-5'} />
      <span className="truncate text-sm font-medium">{name}</span>
    </button>
  );
}
