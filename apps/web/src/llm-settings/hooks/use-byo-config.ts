import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  byoConfigKey,
  deleteByoConfig,
  fetchByoConfig,
  type PutByoConfigInput,
  putByoConfig,
  testByoConfig,
} from '../api/byo-llm';

/**
 * Reads and updates the signed-in user's BYO LLM config.
 * @returns The config (null if none is set up), and mutations to save, remove and test it.
 */
export function useByoConfig() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: byoConfigKey, queryFn: fetchByoConfig });

  const save = useMutation({
    mutationFn: (input: PutByoConfigInput) => putByoConfig(input),
    onSuccess: (config) => {
      queryClient.setQueryData(byoConfigKey, config);
      toast.success('LLM settings saved');
    },
    onError: () => toast.error('Could not save your LLM settings'),
  });

  const remove = useMutation({
    mutationFn: deleteByoConfig,
    onSuccess: () => {
      queryClient.setQueryData(byoConfigKey, null);
      toast.success('BYO LLM disconnected');
    },
    onError: () => toast.error('Could not remove your LLM settings'),
  });

  const test = useMutation({ mutationFn: (input: PutByoConfigInput) => testByoConfig(input) });

  return { ...query, save, remove, test };
}
