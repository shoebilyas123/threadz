import { useDroppable } from '@dnd-kit/core';

export function RootDropzone({ disabled }: { disabled: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'root', disabled });
  const ready = !disabled && isOver;

  return (
    <div
      ref={setNodeRef}
      data-drop-ready={ready ? '' : undefined}
      className="data-[drop-ready]:bg-primary/10 data-[drop-ready]:outline-primary/40 min-h-10 flex-1 rounded-md data-[drop-ready]:outline-1"
    />
  );
}
