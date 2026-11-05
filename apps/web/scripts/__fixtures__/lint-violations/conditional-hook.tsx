import { Hooks } from '@/globals';

export function CapitalisedNamespace({ enabled }: { enabled: boolean }) {
  if (enabled) {
    const tier = Hooks.useLayoutTier();
    return <span>{tier}</span>;
  }
  return null;
}
