import { APP_NAME } from '@brainstormer/shared';
import { cn } from '../../lib/cn';

export function Logo({ className }: { className?: string }) {
  return <img src="/logo.svg" alt={APP_NAME} className={cn('h-12 w-12', className)} />;
}
