import { useMemo, useState } from 'preact/hooks';
import type { ProfileRole } from '../../types/supabase';

export interface AdminUser {
  id: string;
  fullName: string | null;
  email: string | null;
  role: ProfileRole | null;
  joinedAt: string;
  status: string | null;
  accountDetails?: {
    fields: Array<{ label: string; value: string }>;
    hasPhoto: boolean;
  };
}

interface Props {
  users: AdminUser[];
  loadError?: string | null;
  title?: string;
  description?: string;
}

const roleLabels: Record<ProfileRole, string> = {
  student: 'Student',
  genz: 'Gen-Z',
  client: 'B2B Client',
  vendor: 'Vendor',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

const roleStyles: Record<ProfileRole, string> = {
  student: 'border-sky-400/20 bg-sky-400/10 text-sky-300',
  genz: 'border-pink-400/20 bg-pink-400/10 text-pink-300',
  client: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
  vendor: 'border-orange-400/20 bg-orange-400/10 text-orange-300',
  admin: 'border-red-400/20 bg-red-400/10 text-red-300',
  super_admin: 'border-violet-400/20 bg-violet-400/10 text-violet-300',
};

function isProfileRole(value: string): value is ProfileRole {
  return value === 'student'
    || value === 'genz'
    || value === 'client'
    || value === 'vendor'
    || value === 'admin'
    || value === 'super_admin';
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export default function UserManagementTable({
  users,
  loadError = null,
  title = 'All Registered Users',
  description = 'Search accounts and filter the directory by role.',
}: Props) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<ProfileRole | 'all'>('all');
  const [profilePhotoUrls, setProfilePhotoUrls] = useState<Record<string, string>>({});
  const [profilePhotoErrors, setProfilePhotoErrors] = useState<Record<string, string>>({});
  const [loadingProfilePhoto, setLoadingProfilePhoto] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      const matchesSearch = !query
        || (user.fullName?.toLowerCase().includes(query) ?? false)
        || (user.email?.toLowerCase().includes(query) ?? false);
      return matchesRole && matchesSearch;
    });
  }, [users, search, roleFilter]);

  async function loadProfilePhoto(userId: string) {
    setLoadingProfilePhoto(userId);
    setProfilePhotoErrors((current) => ({ ...current, [userId]: '' }));
    try {
      const response = await fetch(`/api/admin/profile-photo?userId=${encodeURIComponent(userId)}`, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok || typeof result !== 'object' || result === null || !('url' in result) || typeof result.url !== 'string') {
        throw new Error('Photo could not be loaded. Please try again.');
      }
      setProfilePhotoUrls((current) => ({ ...current, [userId]: result.url }));
    } catch (error) {
      setProfilePhotoErrors((current) => ({
        ...current,
        [userId]: error instanceof Error ? error.message : 'Photo could not be loaded. Please try again.',
      }));
    } finally {
      setLoadingStudentPhoto(null);
    }
  }

  return (
    <section class="space-y-5">
      <div class="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-indigo-300">Directory</p>
          <h1 class="mt-2 text-3xl font-extrabold tracking-tight text-white">{title}</h1>
          <p class="mt-2 text-sm text-slate-400">{description}</p>
        </div>
        <div class="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_190px] xl:w-[510px]">
          <label class="relative block">
            <span class="sr-only">Search users</span>
            <svg class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke-width="2"></circle><path stroke-linecap="round" stroke-width="2" d="m20 20-4-4"></path></svg>
            <input
              type="search"
              value={search}
              onInput={(event) => setSearch(event.currentTarget.value)}
              placeholder="Search name or email"
              class="w-full rounded-xl border border-white/[0.08] bg-[#141a27] py-3 pl-10 pr-4 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-400/10"
            />
          </label>
          <label>
            <span class="sr-only">Filter by role</span>
            <select
              value={roleFilter}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setRoleFilter(value === 'all' || isProfileRole(value) ? value : 'all');
              }}
              class="w-full rounded-xl border border-white/[0.08] bg-[#141a27] px-3.5 py-3 text-sm text-slate-200 outline-none transition focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-400/10"
            >
              <option value="all">All roles</option>
              <option value="student">Student</option>
              <option value="genz">Gen-Z</option>
              <option value="client">B2B Client</option>
              <option value="vendor">Vendor</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </label>
        </div>
      </div>

      <div class="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141a27]">
        <div class="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
          <p class="text-sm font-bold text-white">User directory</p>
          <span class="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[10px] font-bold text-slate-400">
            {loadError ? 'Unavailable' : `${filteredUsers.length} of ${users.length} users`}
          </span>
        </div>

        {loadError ? (
          <p class="px-5 py-10 text-sm text-red-300" role="alert">{loadError}</p>
        ) : filteredUsers.length === 0 ? (
          <p class="px-5 py-10 text-center text-sm text-slate-400">
            {users.length === 0 ? 'No registered users were found.' : 'No users match these filters.'}
          </p>
        ) : (
          <div class="overflow-x-auto">
            <table class="w-full min-w-[1100px] text-left">
              <thead>
                <tr class="border-b border-white/[0.07] bg-white/[0.02] text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  <th scope="col" class="px-5 py-3.5">User Details</th>
                  <th scope="col" class="px-4 py-3.5">Role</th>
                  <th scope="col" class="px-4 py-3.5">Account Profile</th>
                  <th scope="col" class="px-4 py-3.5">Joined Date</th>
                  <th scope="col" class="px-4 py-3.5">Status</th>
                  <th scope="col" class="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/[0.06]">
                {filteredUsers.map((user) => (
                  <tr key={user.id} class="transition hover:bg-white/[0.025]">
                    <td class="px-5 py-4">
                      <p class="max-w-[260px] truncate text-sm font-bold text-slate-100">{user.fullName?.trim() || 'Unnamed account'}</p>
                      <p class="mt-1 max-w-[260px] truncate text-xs text-slate-500">{user.email || 'Email unavailable'}</p>
                    </td>
                    <td class="px-4 py-4">
                      {user.role ? (
                        <span class={`inline-flex rounded-lg border px-2.5 py-1 text-[10px] font-bold ${roleStyles[user.role]}`}>
                          {roleLabels[user.role]}
                        </span>
                      ) : (
                        <span class="text-xs text-slate-500">Unassigned</span>
                      )}
                    </td>
                    <td class="px-4 py-4">
                      {user.accountDetails ? (
                        <details class="max-w-sm">
                          <summary class="cursor-pointer text-xs font-bold text-indigo-200 hover:text-white">View details</summary>
                          <dl class="mt-3 grid gap-2 rounded-xl border border-white/[0.08] bg-black/10 p-3 text-xs">
                            {user.accountDetails.fields.map(({ label, value }) => (
                              <div class="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
                                <dt class="text-slate-500">{label}</dt>
                                <dd class="break-words text-slate-200">{value}</dd>
                              </div>
                            ))}
                            {user.accountDetails.hasPhoto && (
                              <div class="border-t border-white/[0.08] pt-2">
                                <button
                                  type="button"
                                  onClick={() => void loadProfilePhoto(user.id)}
                                  disabled={loadingProfilePhoto === user.id}
                                  class="text-indigo-200 hover:text-white"
                                >
                                  {loadingProfilePhoto === user.id ? 'Loading photo…' : profilePhotoUrls[user.id] ? 'Refresh private photo' : 'View private photo'}
                                </button>
                                {profilePhotoErrors[user.id] && <p class="mt-1 text-red-300" role="alert">{profilePhotoErrors[user.id]}</p>}
                                {profilePhotoUrls[user.id] && <img src={profilePhotoUrls[user.id]} alt="Account profile photo" class="mt-2 h-32 w-32 rounded-xl object-cover" />}
                              </div>
                            )}
                          </dl>
                        </details>
                      ) : user.role === 'student' || user.role === 'client' || user.role === 'vendor' || user.role === 'genz' ? (
                        <span class="text-xs text-slate-500">Not provided</span>
                      ) : (
                        <span class="text-xs text-slate-600">—</span>
                      )}
                    </td>
                    <td class="whitespace-nowrap px-4 py-4 text-xs text-slate-400">{formatDate(user.joinedAt)}</td>
                    <td class="px-4 py-4">
                      <span class={`inline-flex items-center gap-1.5 text-xs font-semibold ${user.status?.toLowerCase() === 'active' ? 'text-emerald-300' : 'text-slate-300'}`}>
                        <span class={`h-1.5 w-1.5 rounded-full ${user.status?.toLowerCase() === 'active' ? 'bg-emerald-400' : 'bg-slate-400'}`}></span>
                        {user.status || 'Unknown'}
                      </span>
                    </td>
                    <td class="px-5 py-4 text-right">
                      {user.email ? (
                        <a href={`mailto:${user.email}`} class="rounded-lg border border-white/[0.08] px-3 py-1.5 text-[11px] font-bold text-slate-300 transition hover:border-indigo-400/30 hover:text-indigo-200">
                          Email
                        </a>
                      ) : (
                        <span class="text-xs text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
