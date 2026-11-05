import { hooks } from '@/globals';

export function LowercaseNamespace({ enabled }: { enabled: boolean }) {
  if (enabled) {
    const tier = hooks.useLayoutTier();
    return <span>{tier}</span>;
  }
  return null;
}
