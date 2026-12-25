import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminGuard from './AdminGuard';
import AdminDashboard from './AdminDashboard';

const auth = vi.hoisted(() => ({ role: 'maintainer' as string }));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: '1', name: 'Test User', email: 'test@example.com', avatar: '', role: auth.role },
    loading: false,
    logout: vi.fn(),
  }),
}));

function renderAdmin(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="admin" element={<AdminGuard />}>
          <Route element={<AdminDashboard />}>
            <Route index element={<p>Overview page</p>} />
            <Route path="submissions" element={<p>Submissions page</p>} />
            <Route path="listings" element={<p>Listings page</p>} />
            <Route path="users" element={<p>Users page</p>} />
          </Route>
        </Route>
        <Route path="/" element={<p>Home page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

it('sends a maintainer landing on /admin to submissions and shows only that nav entry', async () => {
  auth.role = 'maintainer';
  renderAdmin('/admin');
  expect(await screen.findByText('Submissions page')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Submissions/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Listings/ })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Overview/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Users/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Settings/ })).not.toBeInTheDocument();
});

it('lets a maintainer open listings', async () => {
  auth.role = 'maintainer';
  renderAdmin('/admin/listings');
  expect(await screen.findByText('Listings page')).toBeInTheDocument();
});

it('redirects a maintainer away from other admin routes', async () => {
  auth.role = 'maintainer';
  renderAdmin('/admin/users');
  expect(await screen.findByText('Submissions page')).toBeInTheDocument();
  expect(screen.queryByText('Users page')).not.toBeInTheDocument();
});

it('keeps full admin access and nav for admins', async () => {
  auth.role = 'admin';
  renderAdmin('/admin/users');
  expect(await screen.findByText('Users page')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Overview/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Users/ })).toBeInTheDocument();
});

it('sends regular users home', async () => {
  auth.role = 'user';
  renderAdmin('/admin/submissions');
  expect(await screen.findByText('Home page')).toBeInTheDocument();
});
