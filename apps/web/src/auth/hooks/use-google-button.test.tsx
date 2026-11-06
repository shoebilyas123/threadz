import { render, waitFor } from '@testing-library/react';
import { StrictMode, useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { useGoogleButton as UseGoogleButtonFn } from './use-google-button';

const initialize = vi.fn<() => void>();
const renderButton = vi.fn<() => void>();

type UseGoogleButton = typeof UseGoogleButtonFn;

async function freshHook(): Promise<UseGoogleButton> {
  vi.resetModules();
  const module = await import('./use-google-button');
  return module.useGoogleButton;
}

function probeFor(useGoogleButton: UseGoogleButton) {
  return function Probe() {
    const container = useRef<HTMLDivElement>(null);
    const { configured } = useGoogleButton(container, vi.fn());
    if (!configured) return null;
    return <div data-testid="slot" ref={container} />;
  };
}

function stubScript(settle: (element: HTMLElement) => void, delayMs: number): void {
  const original = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
    const element = original(tag);
    if (tag === 'script') setTimeout(() => settle(element), delayMs);
    return element;
  });
}

const scriptLoads = (element: HTMLElement) => {
  window.google = { accounts: { id: { initialize, renderButton } } };
  element.dispatchEvent(new Event('load'));
};

const scriptFails = (element: HTMLElement) => element.dispatchEvent(new Event('error'));

beforeEach(() => {
  initialize.mockReset();
  renderButton.mockReset();
  delete window.google;
  for (const script of document.querySelectorAll('script')) script.remove();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useGoogleButton', () => {
  it('renders the Google button once the script loads', async () => {
    stubScript(scriptLoads, 20);
    const Probe = probeFor(await freshHook());

    render(<Probe />);

    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(1));
    expect(initialize).toHaveBeenCalledTimes(1);
  });

  it('still renders when StrictMode mounts the effect twice', async () => {
    stubScript(scriptLoads, 20);
    const Probe = probeFor(await freshHook());

    render(
      <StrictMode>
        <Probe />
      </StrictMode>,
    );

    await waitFor(() => expect(renderButton).toHaveBeenCalled());
  });

  it('keeps the slot mounted when the script cannot load', async () => {
    stubScript(scriptFails, 10);
    const Probe = probeFor(await freshHook());

    const screen = render(<Probe />);

    await waitFor(() => expect(screen.queryByTestId('slot')).not.toBeNull());
    expect(renderButton).not.toHaveBeenCalled();
  });

  it('loads the script once across separate mounts', async () => {
    stubScript(scriptLoads, 10);
    const Probe = probeFor(await freshHook());

    render(<Probe />);
    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(1));

    render(<Probe />);
    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(2));
    expect(document.querySelectorAll('script')).toHaveLength(1);
  });
});
