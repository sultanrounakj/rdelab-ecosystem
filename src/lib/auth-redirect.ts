export function getSafeNextPath(value: string | null, fallback = '/dashboard') {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return fallback;

  try {
    const destination = new URL(value, 'https://rdelab.in');
    if (
      destination.origin !== 'https://rdelab.in'
      || /^\/(?:social|genz|arcade|games|tycoon|store)(?:\/|$)/.test(destination.pathname)
      || destination.pathname === '/tools/fitness-ai'
      || /^\/dashboard\/genz(?:\/|$)/.test(destination.pathname)
      || /^\/dashboard\/(?:student|client|vendor)\/(?:ai-mates|fitness)(?:\/|$)/.test(destination.pathname)
    ) {
      return fallback;
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}
