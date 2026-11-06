import { components, lib } from '@/globals';
import {
  BYO_PROVIDER_TYPES,
  type ByoLlmConfig,
  type ByoProviderType,
  isLocalUrl,
} from '@brainstormer/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { callLocalAsk } from '../../lib/call-local-llm';
import { useByoConfig } from '../../hooks/use-byo-config';
import type { PutByoConfigInput, TestByoConfigResult } from '../../api/byo-llm';

const PROVIDER_LABELS: Record<ByoProviderType, string> = {
  OPENAI_COMPATIBLE: 'OpenAI-compatible',
  ANTHROPIC: 'Anthropic',
};

/** Settings page form for connecting, editing and removing a BYO LLM configuration. */
export function ByoConfigForm() {
  const { data: config, isPending, save, remove, test } = useByoConfig();

  if (isPending) {
    return (
      <div className="space-y-3">
        <components.Skeleton className="h-9 w-full" />
        <components.Skeleton className="h-9 w-full" />
        <components.Skeleton className="h-9 w-2/3" />
      </div>
    );
  }

  return <ByoConfigFields config={config ?? null} save={save} remove={remove} test={test} />;
}

interface FieldsProps {
  config: ByoLlmConfig | null;
  save: ReturnType<typeof useByoConfig>['save'];
  remove: ReturnType<typeof useByoConfig>['remove'];
  test: ReturnType<typeof useByoConfig>['test'];
}

function ByoConfigFields({ config, save, remove, test }: FieldsProps) {
  const [enabled, setEnabled] = useState(config?.enabled ?? false);
  const [providerType, setProviderType] = useState<ByoProviderType>(
    config?.providerType ?? 'OPENAI_COMPATIBLE',
  );
  const [baseUrl, setBaseUrl] = useState(config?.baseUrl ?? '');
  const [model, setModel] = useState(config?.model ?? '');
  const [apiKey, setApiKey] = useState('');

  const currentInput = (): PutByoConfigInput => ({
    enabled,
    providerType,
    baseUrl,
    model,
    ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
  });

  const runSave = () => save.mutate(currentInput());

  const runTest = async () => {
    if (isLocalUrl(baseUrl)) {
      try {
        await callLocalAsk(
          { providerType, baseUrl, model },
          { noteSummary: null, text: 'This is a connection test.', question: 'Reply with "ok".' },
        );
        toast.success('Your local endpoint responded successfully');
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not reach your local endpoint');
      }
      return;
    }

    try {
      const result: TestByoConfigResult = await test.mutateAsync(currentInput());
      if (result.ok) toast.success('Connection successful');
      else toast.error(result.message ?? 'Connection failed');
    } catch {
      toast.error('Connection failed');
    }
  };

  const canSave = baseUrl.trim().length > 0 && model.trim().length > 0;

  return (
    <components.Card>
      <components.CardHeader>
        <components.CardTitle>Bring your own LLM</components.CardTitle>
        <components.CardDescription>
          Use your own provider key instead of the built-in model. No word cap, no usage units. A
          local endpoint (localhost or your LAN) is called from this browser, never from our server.
        </components.CardDescription>
      </components.CardHeader>

      <components.CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <components.Label htmlFor="byo-enabled">Enabled</components.Label>
          <components.Button
            id="byo-enabled"
            type="button"
            variant={enabled ? 'default' : 'outline'}
            size="sm"
            onClick={() => setEnabled((value) => !value)}
          >
            {enabled ? 'On' : 'Off'}
          </components.Button>
        </div>

        <div className="space-y-2">
          <components.Label>Provider type</components.Label>
          <div className="bg-muted flex rounded-full p-1">
            {BYO_PROVIDER_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setProviderType(type)}
                className={lib.cn(
                  'flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                  providerType === type
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground',
                )}
              >
                {PROVIDER_LABELS[type]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <components.Label htmlFor="byo-base-url">Base URL</components.Label>
          <components.Input
            id="byo-base-url"
            placeholder="https://api.openai.com/v1"
            value={baseUrl}
            onChange={(event) => setBaseUrl(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <components.Label htmlFor="byo-model">Model</components.Label>
          <components.Input
            id="byo-model"
            placeholder="gpt-4o-mini"
            value={model}
            onChange={(event) => setModel(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <components.Label htmlFor="byo-api-key">
            API key{config?.apiKeyLast4 ? ` (ending ${config.apiKeyLast4})` : ''}
          </components.Label>
          <components.Input
            id="byo-api-key"
            type="password"
            placeholder={config?.apiKeyLast4 ? 'Leave blank to keep the current key' : 'sk-...'}
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <components.Button type="button" disabled={!canSave || save.isPending} onClick={runSave}>
            {save.isPending ? 'Saving…' : 'Save'}
          </components.Button>
          <components.Button
            type="button"
            variant="outline"
            disabled={!canSave || test.isPending}
            onClick={() => void runTest()}
          >
            {test.isPending ? 'Testing…' : 'Test connection'}
          </components.Button>
          {config ? (
            <components.Button
              type="button"
              variant="ghost"
              className="text-destructive ml-auto"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              Remove
            </components.Button>
          ) : null}
        </div>
      </components.CardContent>
    </components.Card>
  );
}
