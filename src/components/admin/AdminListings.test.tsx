import { expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminListings from './AdminListings';

const tool = { _id: 'tool1', name: 'Spam Tool', description: 'bad', url: 'https://spam.example.com', website: 'https://spam.example.com', pricing: [{ _id: 'tier1', name: 'Freemium', slug: 'freemium' }] };
const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
    const u = String(url);
    if (u.startsWith('/api/filters')) return { ok: true, json: async () => ({ pricing: [{ _id: 'tier1', name: 'Freemium', slug: 'freemium' }, { _id: 'tier2', name: 'Paid', slug: 'paid' }] }) };
    if (u.startsWith('/api/ai-tools')) return { ok: true, json: async () => ({ data: [tool] }) };
    if (u.startsWith('/api/mcp')) return { ok: true, json: async () => ({ data: [] }) };
    if (init?.method === 'DELETE' || init?.method === 'PUT') return { ok: true, json: async () => ({ message: 'ok' }) };
    return { ok: true, json: async () => ({}) };
  });
  vi.stubGlobal('fetch', fetchMock);
});

it('delete requires a reason, then calls DELETE with it and removes the row', async () => {
  render(<AdminListings />);
  expect(await screen.findByText('Spam Tool')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Delete Spam Tool/ }));
  const confirm = screen.getByRole('button', { name: /Delete listing/ });
  expect(confirm).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: 'Bulk spam' } });
  expect(confirm).not.toBeDisabled();
  fireEvent.click(confirm);
  await waitFor(() => expect(screen.queryByText('Spam Tool')).not.toBeInTheDocument());
  expect(fetchMock).toHaveBeenCalledWith('/api/admin/ai-tools/tool1', expect.objectContaining({
    method: 'DELETE',
    body: JSON.stringify({ reason: 'Bulk spam' }),
  }));
});

it('edit saves name/description/url/pricing via PUT', async () => {
  render(<AdminListings />);
  expect(await screen.findByText('Spam Tool')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Edit Spam Tool/ }));
  fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Good Tool' } });
  fireEvent.change(screen.getByLabelText(/Pricing/), { target: { value: 'tier2' } });
  fireEvent.click(screen.getByRole('button', { name: /Save/ }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/admin/ai-tools/tool1', expect.objectContaining({ method: 'PUT' })));
  const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT');
  expect(JSON.parse(put![1].body)).toMatchObject({ name: 'Good Tool', pricing: ['tier2'] });
  expect(await screen.findByText(/updated/)).toBeInTheDocument();
});

