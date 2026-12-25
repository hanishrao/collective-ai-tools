import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth, type UserRole } from '../../context/AuthContext';

interface AdminUser {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
    role: UserRole;
    createdAt: string;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
    { value: 'user', label: 'User' },
    { value: 'maintainer', label: 'Maintainer' },
    { value: 'admin', label: 'Admin' },
];

const selectClassName = 'h-10 rounded-md border border-black/15 bg-white px-3 py-2 text-sm text-zinc-950 hover:border-amber-500/60 focus-visible:border-amber-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500/50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-[#1a1711] dark:text-zinc-50 dark:hover:border-amber-400/60 dark:focus-visible:border-amber-400';

function roleBadge(user: AdminUser) {
    if (user.role === 'admin') return <Badge variant="default">{user.role}</Badge>;
    if (user.role === 'maintainer') {
        return (
            <Badge
                variant="outline"
                className="border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-200"
            >
                {user.role}
            </Badge>
        );
    }
    return <Badge variant="secondary">{user.role}</Badge>;
}

async function errorMessage(res: Response, fallback: string): Promise<string> {
    const data = await res.json().catch(() => ({}));
    return data.error || data.details || data.message || `${fallback} (${res.status})`;
}

export default function AdminUsers() {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [retry, setRetry] = useState(0);
    const [refresh, setRefresh] = useState(0);
    const hasLoadedRef = useRef(false);

    const [newName, setNewName] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [newRole, setNewRole] = useState<UserRole>('user');
    const [creating, setCreating] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        fetch(`/api/admin/users?page=${page}&limit=10`, { signal: controller.signal })
            .then(res => {
                if (!res.ok) throw new Error('Failed to load users. Please try again.');
                return res.json();
            })
            .then(data => {
                if (controller.signal.aborted) return;
                hasLoadedRef.current = true;
                setUsers(data.data || []);
                setPagination(data.pagination);
            })
            .catch(() => {
                if (controller.signal.aborted) return;
                // A background refresh failing should not blank the page.
                if (hasLoadedRef.current) {
                    setActionError('Refreshing the user list failed. Reload to see the latest users.');
                } else {
                    setError('Failed to load users. Please try again.');
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [page, retry, refresh]);

    function changePage(nextPage: number) {
        setLoading(true);
        setError(null);
        setPage(nextPage);
    }

    async function handleAddUser(event: React.FormEvent) {
        event.preventDefault();
        setCreating(true);
        setFormError(null);
        setNotice(null);
        setActionError(null);
        try {
            const res = await fetch('/api/admin/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newName.trim(), email: newEmail.trim(), password: newPassword, role: newRole }),
            });
            if (!res.ok) {
                setFormError(await errorMessage(res, 'Failed to create user'));
                return;
            }
            const data = await res.json().catch(() => ({}));
            const created = data.user || data;
            setNotice(`User created: ${created.name || newName.trim()} (${created.email || newEmail.trim()}) — ${created.role || newRole}.`);
            setNewName('');
            setNewEmail('');
            setNewPassword('');
            setNewRole('user');
            // Refresh the list so the new account shows with its real id/role.
            setRefresh(value => value + 1);
        } catch (err) {
            setFormError(`Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setCreating(false);
        }
    }

    async function handleRoleChange(target: AdminUser, role: UserRole) {
        if (role === target.role) return;
        setUpdatingId(target._id);
        setActionError(null);
        setNotice(null);
        try {
            const res = await fetch(`/api/admin/users/${target._id}/role`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role }),
            });
            if (!res.ok) {
                // e.g. changing your own role, or demoting the last admin.
                // The controlled select keeps the old role, so it reverts.
                setActionError(await errorMessage(res, 'Failed to change role'));
                return;
            }
            const data = await res.json().catch(() => ({}));
            const updated = data.user || data;
            const nextRole: UserRole = updated.role || role;
            setUsers(prev => prev.map(u => (u._id === target._id ? { ...u, ...updated, _id: target._id, role: nextRole } : u)));
            setNotice(`${target.name} is now ${nextRole}. Role changes apply at their next login.`);
        } catch (err) {
            setActionError(`Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setUpdatingId(null);
        }
    }

    if (loading) return <div>Loading users...</div>;

    if (error) return (
        <div className="space-y-4">
            <p role="alert">{error}</p>
            <Button onClick={() => {
                setLoading(true);
                setError(null);
                setRetry(value => value + 1);
            }}>Retry</Button>
        </div>
    );

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">User Management</h1>

            <Card>
                <CardContent className="p-4 sm:p-6">
                    <h2 className="text-lg font-black text-zinc-950 dark:text-zinc-50">Add user</h2>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Maintainers can only review submissions. Admins can access the full admin panel.
                    </p>
                    <form onSubmit={handleAddUser} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto] lg:items-end">
                        <div className="space-y-1.5">
                            <label htmlFor="add-user-name" className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">Name</label>
                            <Input id="add-user-name" value={newName} onChange={e => setNewName(e.target.value)} required autoComplete="off" placeholder="Full name" />
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="add-user-email" className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">Email</label>
                            <Input id="add-user-email" type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} required autoComplete="off" placeholder="name@example.com" />
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="add-user-password" className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">Password</label>
                            <Input id="add-user-password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required autoComplete="new-password" placeholder="Temporary password" />
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="add-user-role" className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">Role</label>
                            <select id="add-user-role" value={newRole} onChange={e => setNewRole(e.target.value as UserRole)} className={`${selectClassName} w-full lg:w-auto`}>
                                {ROLE_OPTIONS.map(option => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </div>
                        <Button type="submit" disabled={creating}>{creating ? 'Adding…' : 'Add user'}</Button>
                    </form>
                    {formError && (
                        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
                            {formError}
                        </p>
                    )}
                </CardContent>
            </Card>

            {notice && (
                <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                    {notice}
                </p>
            )}
            {actionError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
                    {actionError}
                </p>
            )}

            {users.length === 0 && <p>No users found.</p>}
            <div className="space-y-4">
                {users.map(user => {
                    const isCurrentUser = !!currentUser && (currentUser.id === user._id || currentUser.email === user.email);
                    return (
                        <Card key={user._id}>
                            <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-4 min-w-0">
                                    <img src={user.avatar} className="w-10 h-10 shrink-0 rounded-full" alt="" />
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-zinc-950 dark:text-zinc-50">
                                            {user.name}
                                            {isCurrentUser && (
                                                <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 align-middle text-[11px] font-bold uppercase tracking-wide text-amber-900 dark:bg-amber-400/15 dark:text-amber-200">
                                                    You
                                                </span>
                                            )}
                                        </h3>
                                        <p className="truncate text-sm text-zinc-500">{user.email}</p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    {roleBadge(user)}
                                    <label className="sr-only" htmlFor={`role-${user._id}`}>Role for {user.name}</label>
                                    <select
                                        id={`role-${user._id}`}
                                        aria-label={`Role for ${user.name}`}
                                        value={user.role}
                                        disabled={updatingId === user._id}
                                        onChange={e => void handleRoleChange(user, e.target.value as UserRole)}
                                        className={selectClassName}
                                    >
                                        {ROLE_OPTIONS.map(option => (
                                            <option key={option.value} value={option.value}>{option.label}</option>
                                        ))}
                                    </select>
                                    <span className="text-sm text-zinc-400">
                                        Joined: {new Date(user.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
            {pagination.total > 0 && (
                <nav aria-label="Users pagination" className="flex flex-wrap items-center justify-between gap-4">
                    <p className="text-sm text-zinc-500">
                        Showing {(pagination.page - 1) * pagination.limit + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} users
                    </p>
                    <div className="flex items-center gap-3">
                        <Button variant="outline" onClick={() => changePage(page - 1)} disabled={page <= 1}>Previous</Button>
                        <span className="text-sm">Page {pagination.page} of {pagination.pages}</span>
                        <Button variant="outline" onClick={() => changePage(page + 1)} disabled={page >= pagination.pages}>Next</Button>
                    </div>
                </nav>
            )}
        </div>
    );
}
