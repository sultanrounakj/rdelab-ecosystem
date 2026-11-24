const dashboardRoles = new Set([
  'student',
  'genz',
  'client',
  'vendor',
  'admin',
  'super_admin',
]);

const selfServiceRoles = new Set(['student', 'genz', 'client', 'vendor']);

export function getDashboardPath(profileRole: unknown, metadataRole: unknown) {
  const role = typeof profileRole === 'string' && dashboardRoles.has(profileRole)
    ? profileRole
    : typeof metadataRole === 'string' && selfServiceRoles.has(metadataRole)
      ? metadataRole
      : 'genz';

  if (role === 'super_admin' || role === 'admin') return '/admin';
  if (role === 'genz') return 'https://iconi.in';
  if (role === 'student') return '/dashboard';
  return '/workspace';
}
