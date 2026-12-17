import { render } from '@testing-library/react';
import { act } from 'react';
import { expect, it, vi } from 'vitest';

const loaded = vi.hoisted(() => vi.fn());
vi.mock('./voice-studio-agent', () => {
  loaded();
  return { VoiceStudioAgent: () => <div data-testid="agent" /> };
});

import { RepairAgentDock } from './repair-agent-dock';
import { REPAIR_AGENT_OPEN_EVENT } from '@/lib/repair-agent-events';

it('stays deferred while idle and mounts once opened', async () => {
  const view = render(<RepairAgentDock />);
  expect(view.queryByTestId('agent')).toBeNull();
  expect(loaded).not.toHaveBeenCalled();
  await act(async () => {
    window.dispatchEvent(new Event(REPAIR_AGENT_OPEN_EVENT));
  });
  expect(await view.findByTestId('agent')).toBeTruthy();
});
