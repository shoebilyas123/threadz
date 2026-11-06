import { useQuery } from '@tanstack/react-query';
import { fetchTree, treeKey } from '../api/tree';
import type { Tree } from '../types/tree';

/**
 * Loads the signed-in user's full folder/note tree.
 * @returns The flat tree data, loading state and any error.
 */
export function useTree() {
  return useQuery<Tree>({ queryKey: treeKey, queryFn: fetchTree });
}
