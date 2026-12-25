import { beforeEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminUsers from './AdminUsers';

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: '1', name: 'User 1', email: 'user1@example.com', avatar: '', role: 'admin' },
    loading: false,
  }),
}));

const fetchMock = vi.mocked(global.fetch);
beforeEach(() => {
  fetchMock.mockImplementation(async input => {
    const page = Number(new URL(String(input), 'https://example.com').searchParams.get('page') || 1);
    const start = (page - 1) * 10;
    return { ok: true, json: async () => ({
      data: Array.from({ length: Math.min(10, 38 - start) }, (_, index) => ({
        _id: String(start + index + 1), name: `User ${start + index + 1}`,
        email: `user${start + index + 1}@example.com`, role: 'user', createdAt: '2026-01-01',
      })),
      pagination: { page, limit: 10, total: 38, pages: 4 },
    }) } as Response;
  });
});

it('makes all 38 users reachable across four pages and supports going back', async () => {
  render(<AdminUsers />);
  const user = userEvent.setup();
  expect(await screen.findByText('Showing 1 to 10 of 38 users')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  const seen = new Set<string>();
  for (let page = 1; page <= 4; page++) {
    await screen.findByText(`Page ${page} of 4`);
    for (const name of screen.getAllByRole('heading', { level: 3 })) seen.add(name.textContent || '');
    if (page < 4) await user.click(screen.getByRole('button', { name: 'Next' }));
  }
  expect(seen.size).toBe(38);
  expect(screen.getByText('Showing 31 to 38 of 38 users')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Previous' }));
  expect(await screen.findByText('Showing 21 to 30 of 38 users')).toBeInTheDocument();
});

it('shows an empty state without invalid page counts', async () => {
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } }) } as Response);
  render(<AdminUsers />);
  expect(await screen.findByText('No users found.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
});

it('reports HTTP failures and lets the admin retry', async () => {
  fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ error: 'Server error' }) } as Response);
  render(<AdminUsers />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load users');
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('Showing 1 to 10 of 38 users')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
});

it('marks the current user and shows a distinct maintainer badge', async () => {
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({
    data: [
      { _id: '1', name: 'User 1', email: 'user1@example.com', role: 'admin', createdAt: '2026-01-01' },
      { _id: '2', name: 'Mina Maintainer', email: 'mina@example.com', role: 'maintainer', createdAt: '2026-01-01' },
    ],
    pagination: { page: 1, limit: 10, total: 2, pages: 1 },
  }) } as Response);
  render(<AdminUsers />);
  expect(await screen.findByText('You')).toBeInTheDocument();
  expect(screen.getByText('maintainer')).toBeInTheDocument();
  expect(screen.getByLabelText('Role for Mina Maintainer')).toHaveValue('maintainer');
});

it('adds a user with the selected role, shows success and refreshes the list', async () => {
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => {
    if (init?.method === 'POST') {
      return { ok: true, status: 201, json: async () => ({
        _id: '99', name: 'Mina Maintainer', email: 'mina@example.com', role: 'maintainer', createdAt: '2026-01-02',
      }) } as Response;
    }
    return original(url, init);
  });
  render(<AdminUsers />);
  const user = userEvent.setup();
  await screen.findByText('Showing 1 to 10 of 38 users');
  await user.type(screen.getByLabelText('Name'), 'Mina Maintainer');
  await user.type(screen.getByLabelText('Email'), 'mina@example.com');
  await user.type(screen.getByLabelText('Password'), 'temporary-password');
  await user.selectOptions(screen.getByLabelText('Role'), 'maintainer');
  const getsBefore = fetchMock.mock.calls.filter(([, init]) => !init?.method).length;
  await user.click(screen.getByRole('button', { name: 'Add user' }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/admin/users', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({ name: 'Mina Maintainer', email: 'mina@example.com', password: 'temporary-password', role: 'maintainer' }),
  })));
  expect(await screen.findByRole('status')).toHaveTextContent('User created: Mina Maintainer (mina@example.com) — maintainer');
  // List was refreshed after creation and the form was cleared.
  await waitFor(() => expect(fetchMock.mock.calls.filter(([, init]) => !init?.method).length).toBeGreaterThan(getsBefore));
  expect(screen.getByLabelText('Name')).toHaveValue('');
  expect(screen.getByLabelText('Password')).toHaveValue('');
});

it('surfaces a duplicate-email error when adding a user', async () => {
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => init?.method === 'POST'
    ? { ok: false, status: 409, json: async () => ({ error: 'A user with this email already exists' }) } as Response
    : original(url, init));
  render(<AdminUsers />);
  const user = userEvent.setup();
  await screen.findByText('Showing 1 to 10 of 38 users');
  await user.type(screen.getByLabelText('Name'), 'Copy Cat');
  await user.type(screen.getByLabelText('Email'), 'user1@example.com');
  await user.type(screen.getByLabelText('Password'), 'temporary-password');
  await user.click(screen.getByRole('button', { name: 'Add user' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('A user with this email already exists');
  expect(screen.getByLabelText('Email')).toHaveValue('user1@example.com');
});

it('changes a role via PATCH and updates the row', async () => {
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => init?.method === 'PATCH'
    ? { ok: true, json: async () => ({ _id: '2', name: 'User 2', email: 'user2@example.com', role: 'maintainer', createdAt: '2026-01-01' }) } as Response
    : original(url, init));
  render(<AdminUsers />);
  const user = userEvent.setup();
  await screen.findByText('Showing 1 to 10 of 38 users');
  await user.selectOptions(screen.getByLabelText('Role for User 2'), 'maintainer');
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/admin/users/2/role', expect.objectContaining({
    method: 'PATCH', body: JSON.stringify({ role: 'maintainer' }),
  })));
  expect(await screen.findByRole('status')).toHaveTextContent('User 2 is now maintainer');
  expect(screen.getByLabelText('Role for User 2')).toHaveValue('maintainer');
  expect(screen.getByText('maintainer')).toBeInTheDocument();
});

it('surfaces self-change and last-admin role errors and reverts the select', async () => {
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => {
    if (init?.method === 'PATCH' && String(url).includes('/1/')) {
      return { ok: false, status: 400, json: async () => ({ error: 'You cannot change your own role' }) } as Response;
    }
    if (init?.method === 'PATCH') {
      return { ok: false, status: 400, json: async () => ({ error: 'Cannot demote the last admin' }) } as Response;
    }
    return original(url, init);
  });
  render(<AdminUsers />);
  const user = userEvent.setup();
  await screen.findByText('Showing 1 to 10 of 38 users');
  await user.selectOptions(screen.getByLabelText('Role for User 1'), 'maintainer');
  expect(await screen.findByRole('alert')).toHaveTextContent('You cannot change your own role');
  expect(screen.getByLabelText('Role for User 1')).toHaveValue('user');
  await user.selectOptions(screen.getByLabelText('Role for User 2'), 'admin');
  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot demote the last admin');
  expect(screen.getByLabelText('Role for User 2')).toHaveValue('user');
});
