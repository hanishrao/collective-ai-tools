import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SubmissionList from './SubmissionList';

const fetchMock = vi.mocked(global.fetch);
let categories: string[];
let submissionsOverride: unknown[] | null;
let pricingOverride: unknown[] | null;

function makeSubmission(overrides: Record<string, unknown> = {}) {
  const { data, ...rest } = overrides as { data?: Record<string, unknown> };
  return {
    _id: 'submission', type: 'tool',
    data: { name: 'Example', description: 'A tool', url: 'https://example.com', categories: ['dev'], ...data },
    user: { name: 'User', email: 'user@example.com' }, createdAt: '2026-01-01',
    ...rest,
  };
}

beforeEach(() => {
  categories = [];
  submissionsOverride = null;
  pricingOverride = null;
  fetchMock.mockImplementation(async (url, init) => ({
    ok: true,
    json: async () => String(url) === '/api/filters'
      ? { categories: [{ _id: 'dev', name: 'Development' }], ...(pricingOverride ? { pricing: pricingOverride } : {}) }
      : init?.method === 'POST' ? {} : submissionsOverride ?? [{
        _id: 'submission', type: 'tool', data: { name: 'Example', description: 'A tool', url: 'https://example.com', categories },
        user: { name: 'User', email: 'user@example.com' }, createdAt: '2026-01-01',
      }],
  }) as Response);
});

it('lets an admin categorize and approve an uncategorized tool', async () => {
  render(<SubmissionList />);
  const approve = await screen.findByRole('button', { name: 'Approve' });
  expect(approve).toBeDisabled();
  const user = userEvent.setup();
  await user.click(screen.getByPlaceholderText('Search and select categories...'));
  await user.click(screen.getByRole('button', { name: 'Development' }));
  await user.click(approve);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/admin/submissions/submission/approve', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ categories: ['dev'] }),
  })));
  expect(await screen.findByText(/No pending submissions/)).toBeInTheDocument();
});

it('keeps rejection available without a category', async () => {
  render(<SubmissionList />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Reject' }));
  await user.click(await screen.findByRole('button', { name: 'Reject & send mail' }));
  expect(await screen.findByText(/No pending submissions/)).toBeInTheDocument();
});

it('preselects existing categories', async () => {
  categories = ['dev'];
  render(<SubmissionList />);
  expect(await screen.findByRole('button', { name: 'Approve' })).toBeEnabled();
  expect(await screen.findByText('Development')).toBeInTheDocument();
});

it('retains a pending submission and its selection when approval fails', async () => {
  categories = ['dev'];
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => init?.method === 'POST'
    ? { ok: false, status: 400, json: async () => ({ error: 'Category no longer exists' }) } as Response
    : original(url, init));
  render(<SubmissionList />);
  await userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
  expect(await screen.findByText('Category no longer exists')).toBeInTheDocument();
  expect(screen.getByText('Example')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Approve' })).toBeEnabled();
});

it('reports category loading failures while leaving rejection available', async () => {
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => String(url) === '/api/filters'
    ? { ok: false, status: 500 } as Response : original(url, init));
  render(<SubmissionList />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load categories');
  expect(await screen.findByRole('button', { name: 'Reject' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Approve' })).toBeDisabled();
});

it('prefills the rejection editor, sends edits, and confirms the email was sent', async () => {
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => init?.method === 'POST'
    ? { ok: true, json: async () => ({ message: 'Submission rejected', emailSent: true }) } as Response
    : original(url, init));
  render(<SubmissionList />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Reject' }));
  const subject = await screen.findByLabelText('Email subject');
  const body = screen.getByLabelText('Email body');
  expect(subject).toHaveValue('Your submission "Example" was not approved');
  expect((body as HTMLTextAreaElement).value).toContain('Hi User,');
  expect((body as HTMLTextAreaElement).value).toContain('"Example"');
  expect(screen.getByLabelText('Send email to submitter')).toBeChecked();

  await user.clear(subject);
  await user.type(subject, 'About your Example submission');
  await user.clear(body);
  await user.type(body, 'Hi User, Example is a duplicate of an existing listing.');
  await user.click(screen.getByRole('button', { name: 'Reject & send mail' }));

  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/admin/submissions/submission/reject', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({
      emailSubject: 'About your Example submission',
      emailBody: 'Hi User, Example is a duplicate of an existing listing.',
      sendEmail: true,
    }),
  })));
  expect(await screen.findByRole('status')).toHaveTextContent('Rejected "Example" and sent the rejection email to user@example.com');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(await screen.findByText(/No pending submissions/)).toBeInTheDocument();
});

it('warns when the rejection email was not sent', async () => {
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => init?.method === 'POST'
    ? { ok: true, json: async () => ({ message: 'Submission rejected', emailSent: false, emailError: 'SMTP connection refused' }) } as Response
    : original(url, init));
  render(<SubmissionList />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Reject' }));
  await user.click(await screen.findByRole('button', { name: 'Reject & send mail' }));
  const warning = await screen.findByRole('alert');
  expect(warning).toHaveTextContent('the email was NOT sent');
  expect(warning).toHaveTextContent('SMTP may not be configured');
  expect(warning).toHaveTextContent('SMTP connection refused');
  expect(await screen.findByText(/No pending submissions/)).toBeInTheDocument();
});

it('adapts the button label and payload when email is unchecked, and Cancel closes the editor', async () => {
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => init?.method === 'POST'
    ? { ok: true, json: async () => ({ message: 'Submission rejected', emailSent: false }) } as Response
    : original(url, init));
  render(<SubmissionList />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Reject' }));
  await user.click(await screen.findByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByText('Example')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Reject' }));
  await user.click(await screen.findByLabelText('Send email to submitter'));
  await user.click(screen.getByRole('button', { name: 'Reject without email' }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/admin/submissions/submission/reject', expect.objectContaining({
    method: 'POST',
    body: expect.stringContaining('"sendEmail":false'),
  })));
  expect(await screen.findByRole('status')).toHaveTextContent('Rejected "Example" without sending an email');
});

it('bulk-rejects selected submissions, replacing {name} per item and sending the email flag', async () => {
  submissionsOverride = [
    makeSubmission({ _id: 'a', data: { name: 'Alpha' } }),
    makeSubmission({ _id: 'b', data: { name: 'Beta' } }),
    makeSubmission({ _id: 'c', data: { name: 'Gamma' } }),
  ];
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => init?.method === 'POST'
    ? { ok: true, json: async () => ({ message: 'Submission rejected', emailSent: true }) } as Response
    : original(url, init));
  render(<SubmissionList />);
  const user = userEvent.setup();

  await user.click(await screen.findByLabelText('Select Alpha'));
  const selectAll = screen.getByLabelText('Select all') as HTMLInputElement;
  expect(selectAll.indeterminate).toBe(true);
  await user.click(screen.getByLabelText('Select Beta'));
  expect(await screen.findByText('2 selected')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Bulk reject' }));
  expect(await screen.findByRole('dialog')).toHaveTextContent('{name}');
  expect(screen.getByLabelText('Email subject')).toHaveValue('Your submission "{name}" was not approved');
  expect(screen.getByLabelText('Send email to submitters')).toBeChecked();
  fireEvent.change(screen.getByLabelText('Email body'), { target: { value: 'Sorry, {name} duplicates an existing listing.' } });
  await user.click(screen.getByRole('button', { name: 'Reject 2 & send mail' }));

  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/admin/submissions/a/reject', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({
      emailSubject: 'Your submission "Alpha" was not approved',
      emailBody: 'Sorry, Alpha duplicates an existing listing.',
      sendEmail: true,
    }),
  })));
  expect(fetchMock).toHaveBeenCalledWith('/api/admin/submissions/b/reject', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({
      emailSubject: 'Your submission "Beta" was not approved',
      emailBody: 'Sorry, Beta duplicates an existing listing.',
      sendEmail: true,
    }),
  }));
  expect(await screen.findByRole('status')).toHaveTextContent('Rejected 2 submissions and sent 2 rejection emails');
  expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
  expect(screen.queryByText('Beta')).not.toBeInTheDocument();
  expect(screen.getByText('Gamma')).toBeInTheDocument();
  expect(screen.queryByText('2 selected')).not.toBeInTheDocument();
});

it('bulk approve skips tools with no category and names the skipped count', async () => {
  submissionsOverride = [
    makeSubmission({ _id: 'ready', data: { name: 'Ready Tool', categories: ['dev'] } }),
    makeSubmission({ _id: 'uncategorized', data: { name: 'Uncategorized Tool', categories: [] } }),
  ];
  render(<SubmissionList />);
  const user = userEvent.setup();
  await user.click(await screen.findByLabelText('Select all'));
  expect(await screen.findByText('2 selected')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Bulk approve' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Approved 1 submission. Skipped 1 selected submission with no category selected.');
  expect(fetchMock).toHaveBeenCalledWith('/api/admin/submissions/ready/approve', expect.objectContaining({ method: 'POST' }));
  expect(fetchMock).not.toHaveBeenCalledWith('/api/admin/submissions/uncategorized/approve', expect.anything());
  expect(screen.queryByText('Ready Tool')).not.toBeInTheDocument();
  expect(screen.getByText('Uncategorized Tool')).toBeInTheDocument();
  expect(screen.getByText('1 selected')).toBeInTheDocument();
});

it('bulk approve keeps going past a failure and shows it', async () => {
  submissionsOverride = [
    makeSubmission({ _id: 'ok', data: { name: 'Good Tool' } }),
    makeSubmission({ _id: 'bad', data: { name: 'Bad Tool' } }),
  ];
  const original = fetchMock.getMockImplementation();
  if (!original) throw new Error('Fetch mock is not initialized');
  fetchMock.mockImplementation(async (url, init) => init?.method === 'POST' && String(url).includes('/bad/')
    ? { ok: false, status: 400, json: async () => ({ error: 'Category no longer exists' }) } as Response
    : original(url, init));
  render(<SubmissionList />);
  const user = userEvent.setup();
  await user.click(await screen.findByLabelText('Select all'));
  await user.click(screen.getByRole('button', { name: 'Bulk approve' }));

  expect(await screen.findByText('"Bad Tool": Category no longer exists')).toBeInTheDocument();
  expect(screen.queryByText('Good Tool')).not.toBeInTheDocument();
  expect(screen.getByText('Bad Tool')).toBeInTheDocument();
});

it('shows the submitter badge only when more than one submission is pending', async () => {
  submissionsOverride = [
    makeSubmission({ _id: 'many', data: { name: 'Repeat Tool' }, submitterPendingCount: 6, submitterTotalCount: 9 }),
    makeSubmission({ _id: 'one', data: { name: 'Solo Tool' }, submitterPendingCount: 1, submitterTotalCount: 1 }),
  ];
  render(<SubmissionList />);
  const badge = await screen.findByText('6 pending from this submitter');
  expect(badge).toHaveAttribute('title', '9 total submissions from this submitter');
  expect(screen.queryByText('1 pending from this submitter')).not.toBeInTheDocument();
});

it('warns about possible duplicates with a link to the existing listing', async () => {
  submissionsOverride = [
    makeSubmission({
      _id: 'dup', data: { name: 'Copycat' },
      possibleDuplicates: [
        { name: 'Existing Tool', url: 'https://existing.example.com/tool', type: 'tool', match: 'domain' },
      ],
    }),
  ];
  render(<SubmissionList />);
  expect(await screen.findByText('Possible duplicate:')).toBeInTheDocument();
  const link = screen.getByRole('link', { name: 'Existing Tool (existing.example.com)' });
  expect(link).toHaveAttribute('href', 'https://existing.example.com/tool');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
});

it('preselects the submitted pricing tier and sends the chosen slug on approve', async () => {
  pricingOverride = [
    { _id: 'p1', name: 'Free', slug: 'free' },
    { _id: 'p2', name: 'Freemium', slug: 'freemium' },
    { _id: 'p3', name: 'Paid', slug: 'paid' },
  ];
  submissionsOverride = [
    makeSubmission({ _id: 'priced', data: { name: 'Priced Tool', categories: ['dev'], pricing: 'freemium' } }),
    makeSubmission({ _id: 'server', type: 'mcp', data: { name: 'Some Server', categories: [] } }),
  ];
  render(<SubmissionList />);
  const user = userEvent.setup();
  const dropdown = await screen.findByLabelText('Pricing tier for Priced Tool') as HTMLSelectElement;
  await waitFor(() => expect(dropdown).toHaveValue('freemium'));
  expect(screen.queryByLabelText('Pricing tier for Some Server')).not.toBeInTheDocument();

  await user.selectOptions(dropdown, 'paid');
  const approveButtons = screen.getAllByRole('button', { name: 'Approve' });
  await user.click(approveButtons[0]);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/admin/submissions/priced/approve', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({ categories: ['dev'], pricingTier: 'paid' }),
  })));
});
