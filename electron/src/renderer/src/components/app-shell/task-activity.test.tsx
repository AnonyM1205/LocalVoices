import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

const task = vi.hoisted(() => ({
  retryTake: vi.fn(),
  clearFinished: vi.fn(),
  navigate: vi.fn(),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => task.navigate }));
vi.mock('@/hooks/use-generate', () => ({
  useGenerationActivity: () => ({
    queue: [{ id: 'take-1', label: 'Saved script', mode: 'design', status: 'failed' }],
    retryFailed: task.retryTake,
    clearFinished: task.clearFinished,
  }),
}));

import { TaskActivityList, useTaskActivity } from './task-activity';

function Panel({ enabled = false }: { enabled?: boolean }) {
  const { tasks } = useTaskActivity(enabled, true);
  return <TaskActivityList tasks={tasks} />;
}

it('shows a failed take and lets the user retry or clear it', () => {
  render(<Panel />);
  const rows = screen.getAllByRole('article');
  expect(rows).toHaveLength(1);
  fireEvent.click(within(rows[0]).getByRole('button', { name: 'common.retry' }));
  expect(task.retryTake).toHaveBeenCalledWith('take-1');
  fireEvent.click(within(rows[0]).getByRole('button', { name: 'generationQueue.clear_finished' }));
  expect(task.clearFinished).toHaveBeenCalledOnce();
});
