const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function redirectLegacyCareerDetail(url: URL, currentPath: string) {
  const id = url.searchParams.get('id');
  const destination = id && UUID_PATTERN.test(id) ? `${currentPath}/${id}` : currentPath;

  return new Response(null, {
    status: 301,
    headers: { Location: new URL(destination, url).toString() },
  });
}
