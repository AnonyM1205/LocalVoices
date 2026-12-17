import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  api: vi.fn(),
}));
vi.mock('@/lib/api/client', () => ({
  apiJson: mocks.api,
  describeError: (error: unknown) => (error instanceof Error ? error.message : String(error)),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

import { ProfileUsagePanel } from './profile-usage';

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function mount() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ProfileUsagePanel id="voice/1" />
    </QueryClientProvider>,
  );
}

it('loads scoped usage and displays synthesized clip count', async () => {
  mocks.api.mockResolvedValueOnce({ synth_total: 3, project_total_segments: 0, projects: [] });
  mount();
  expect(await screen.findByText('voice_profile.synth_clips')).toBeInTheDocument();
  expect(mocks.api).toHaveBeenCalledWith('/profiles/voice%2F1/usage', expect.anything());
});
