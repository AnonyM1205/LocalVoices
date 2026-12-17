import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const where = vi.hoisted(() => ({ path: '/clone', address: '' }));

vi.mock('@tanstack/react-router', () => ({
  Outlet: () => <main data-page="live" />,
  CatchBoundary: ({ children }: { children: unknown }) => <>{children as never}</>,
  useRouter: () => ({
    routesByPath: {},
    options: {},
  }),
  useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
    select({
      location: { pathname: where.address || where.path },
      matches: [{ fullPath: '/' }, { fullPath: where.path }],
    }),
}));
import { KeepAliveOutlet } from './keep-alive-outlet';

afterEach(cleanup);

it('renders the current route outlet when no routes are kept alive', () => {
  where.path = '/clone';
  const { container } = render(<KeepAliveOutlet />);
  expect(container.querySelector('main')?.dataset.page).toBe('live');
  expect(container.querySelectorAll('main')).toHaveLength(1);
});

it('hides the outlet while parked', () => {
  where.path = '/clone';
  const { container } = render(<KeepAliveOutlet parked />);
  expect(container.querySelectorAll('main')).toHaveLength(0);
});
