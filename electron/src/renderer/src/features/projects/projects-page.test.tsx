import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@/i18n';

const mocks = vi.hoisted(() => ({
  api: vi.fn(),
  remove: vi.fn(),
  rename: vi.fn(),
  edit: vi.fn(),
  replace: vi.fn(),
  active: false,
  drafts: { stories: { projectId: 'book' }, audiobook: { projectId: null } },
}));
vi.mock('@/components/workspace-sidebar', () => ({
  SecondarySidebar: ({ children }: any) => <aside>{children}</aside>,
}));
vi.mock('@/components/app-shell/workspace-header', () => ({
  WorkspaceHeader: ({ children }: any) => <header>{children}</header>,
}));
vi.mock('@/components/audio-preview-button', () => ({
  AudioPreviewButton: () => null,
}));
vi.mock('@/components/pipeline-failure', () => ({
  PipelineFailure: ({ fallback }: any) => <p role="alert">{fallback}</p>,
}));
vi.mock('@/components/profile-avatar', () => ({ ProfileAvatar: () => null }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
  useSearch: () => '',
  useLocation: () => undefined,
}));
vi.mock('@/hooks/use-profiles', () => ({
  useProfiles: () => ({ data: [] }),
  useDeleteProfile: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock('@/hooks/use-history', () => ({ useHistory: () => ({ data: [] }) }));
vi.mock('@/lib/api/client', () => ({
  apiJson: mocks.api,
  apiPath: (p: string) => p,
  describeError: (e: Error) => e.message,
}));
vi.mock('../longform/longform-session', () => ({
  useLongformSession: () => ({ active: mocks.active }),
  longformSession: { state: { active: false, drafts: mocks.drafts } },
  blankLongformDraft: () => ({}),
  editLongform: mocks.edit,
  replaceLongformDraft: mocks.replace,
}));
vi.mock('../longform/project-library', () => ({
  projectLibrary: {
    list: async () => [
      {
        id: 'book',
        mode: 'stories',
        name: 'Saved story',
        updatedAt: 2,
        draft: { script: 'Saved script', lines: [] },
      },
      {
        id: 'audio-book',
        mode: 'audiobook',
        name: 'Saved audiobook',
        updatedAt: 1,
        draft: { script: 'Book script', lines: [] },
      },
    ],
    remove: mocks.remove,
    rename: mocks.rename,
  },
}));
import { longformSession } from '../longform/longform-session';
import { projectLibrary } from '../longform/project-library';
import { ProjectsPage } from './projects-page';

let exports: { id: string; filename: string; destination_path: string }[];
let clients: QueryClient[] = [];
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mocks.active = false;
  (longformSession.state as unknown as { active: boolean }).active = false;
  exports = [
    {
      id: 'same',
      filename: 'Exported audio',
      destination_path: '/kept/audio.wav',
    },
  ];
  mocks.api.mockImplementation(async (path: string, options?: { method?: string }) => {
    if (options?.method === 'DELETE') {
      if (path === '/export/history/same') exports = [];
      return {};
    }
    if (path === '/export/history') return exports;
    if (path === '/longform/jobs') return { jobs: [] };
    return {};
  });
});
afterEach(() => {
  cleanup();
  clients.forEach((c) => c.clear());
  clients = [];
});
async function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  clients.push(client);
  render(
    <QueryClientProvider client={client}>
      <ProjectsPage />
    </QueryClientProvider>,
  );
  await screen.findByRole('checkbox', { name: 'Select Saved story' });
}
const showFilter = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));
function deletions() {
  return mocks.api.mock.calls.filter(([, options]) => options?.method === 'DELETE');
}

it('lists projects under All projects and keeps exports in their own list', async () => {
  await mount();
  expect(screen.getByRole('checkbox', { name: 'Select Saved story' })).toBeTruthy();
  expect(screen.queryByRole('checkbox', { name: 'Select Exported audio' })).toBeNull();
  expect(screen.getByRole('button', { name: /^All projects\s*2$/ })).toBeTruthy();
  expect(screen.getByText('Library')).toBeTruthy();
  expect(screen.getAllByText('Stories').length).toBe(2);
  showFilter(/^Exports/);
  expect(await screen.findByRole('checkbox', { name: 'Select Exported audio' })).toBeTruthy();
  expect(screen.queryByRole('checkbox', { name: 'Select Saved story' })).toBeNull();
});

it('confirms single export deletion, supports cancellation, and refreshes the list', async () => {
  await mount();
  showFilter(/^Exports/);
  fireEvent.click(screen.getByRole('button', { name: 'Delete Exported audio' }));
  let dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText(/Exported files.*kept/)).toBeTruthy();
  expect(deletions()).toHaveLength(0);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(deletions()).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Delete Exported audio' }));
  dialog = screen.getByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
  await waitFor(() =>
    expect(screen.queryByRole('checkbox', { name: 'Select Exported audio' })).toBeNull(),
  );
  expect(deletions().map(([path]) => path)).toEqual(['/export/history/same']);
});

it('bulk deletion retains failures for retry and does not repeat successful deletes', async () => {
  await mount();
  let fail = true;
  mocks.remove.mockImplementation(async (id: string) => {
    if (id === 'audio-book' && fail) throw new Error('Disk unavailable');
  });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Saved audiobook' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Saved story' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete selected (2)' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
  await screen.findByRole('alert');
  expect(screen.getByRole('alert').textContent).toContain('Disk unavailable');
  expect(within(screen.getByRole('dialog')).queryByText('Saved story')).toBeNull();
  fail = false;
  await waitFor(() =>
    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Retry' }),
    ).not.toBeDisabled(),
  );
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(mocks.remove).toHaveBeenCalledTimes(3);
});

it('clears hidden selections when searching and selects only visible rows', async () => {
  await mount();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Saved audiobook' }));
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'story' },
  });
  expect(screen.queryByRole('button', { name: /Delete selected/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Select visible' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete selected (1)' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(mocks.remove).toHaveBeenCalledWith('book');
});

it('detaches deleted longform drafts and blocks deletion during generation', async () => {
  await mount();
  fireEvent.click(screen.getByRole('button', { name: 'Delete Saved story' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(mocks.edit).toHaveBeenCalledWith('stories', { projectId: null }));
  expect(mocks.remove).toHaveBeenCalledWith('book');
  cleanup();
  mocks.active = true;
  await mount();
  expect(screen.getByRole('button', { name: 'Delete Saved story' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Select visible' })).toBeDisabled();
});

it('shows a localized error when longform work starts before a rename applies', async () => {
  await mount();
  fireEvent.click(screen.getByRole('button', { name: 'Rename Saved story' }));
  (longformSession.state as unknown as { active: boolean }).active = true;
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
  expect((await screen.findByRole('alert')).textContent).toBe(
    'Longform work is active. Try again when it finishes.',
  );
});

it('the Enter that commits an IME composition does not submit a rename', async () => {
  await mount();
  fireEvent.click(screen.getByRole('button', { name: /Rename Saved story/i }));
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: 'Renamed' } });
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
  expect(mocks.rename).not.toHaveBeenCalled();
  expect(screen.getByRole('textbox')).toBe(input);
  fireEvent.keyDown(input, { key: 'Enter' });
  await waitFor(() => expect(mocks.rename).toHaveBeenCalledWith('book', 'Renamed'));
});

it('opens a saved story through the explicit replacement boundary', async () => {
  await mount();
  fireEvent.click(screen.getByRole('button', { name: 'Saved story' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  await waitFor(() =>
    expect(mocks.replace).toHaveBeenCalledWith(
      'stories',
      expect.objectContaining({ script: 'Saved script', projectId: 'book' }),
    ),
  );
  expect(mocks.edit).not.toHaveBeenCalled();
});

it('reports active longform work, not a missing project, when a render starts while opening', async () => {
  const list = vi.spyOn(projectLibrary, 'list').mockImplementation(async () => {
    (longformSession.state as unknown as { active: boolean }).active = true;
    return [
      { id: 'book', mode: 'stories', name: 'Saved story', updatedAt: 1, draft: { lines: [] } },
    ] as never;
  });
  await mount();
  fireEvent.click(screen.getByRole('button', { name: 'Saved story' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  expect((await screen.findByRole('alert')).textContent).toBe(
    'Longform work is active. Try again when it finishes.',
  );
  expect(mocks.replace).not.toHaveBeenCalled();
  list.mockRestore();
});

it('restores matching projects when clearing an empty search from the results pane', async () => {
  await mount();
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'missing project' } });
  fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(search).toHaveValue('');
  expect(screen.getByRole('checkbox', { name: 'Select Saved story' })).toBeVisible();
});

it('links an empty transcripts library to its workspace', async () => {
  await mount();
  showFilter(/^Transcripts/);
  expect(screen.getByRole('link', { name: 'Transcribe' })).toHaveAttribute(
    'href',
    '/transcriptions',
  );
});
