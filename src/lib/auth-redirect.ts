export function getSafeNextPath(value: string | null, fallback = '/social') {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return fallback;

  try {
    const destination = new URL(value, 'https://rdelab.in');
    if (destination.origin !== 'https://rdelab.in' || destination.pathname === '/social/auth') {
      return fallback;
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}
