import { FileText, Folder } from 'lucide-react';

interface FileIconProps {
  kind: 'folder' | 'note';
  className?: string;
}

/** The folder/note icon used across the home page - folders render in the brand colour. */
export function FileIcon({ kind, className }: FileIconProps) {
  return kind === 'folder' ? (
    <Folder className={className ?? 'text-primary size-4 shrink-0'} />
  ) : (
    <FileText className={className ?? 'text-muted-foreground size-4 shrink-0'} />
  );
}
