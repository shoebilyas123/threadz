import { useThing } from '../../hooks/use-thing';

export function Coupled() {
  return <span>{useThing()}</span>;
}
