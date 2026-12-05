import locations from '../data/usa-locations-full.json';
import industries from '../data/industries.json';
import top50CityKeys from '../data/usa-static-city-keys.json';

export const prerender = true;

const siteUrl = 'https://rdelab.in';

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function GET() {
  const staticCityKeySet = new Set(top50CityKeys);
  const urls = locations.flatMap((state) =>
    state.cities
      .filter((city) => !staticCityKeySet.has(`${state.stateCode}:${city.citySlug}`))
      .flatMap((city) =>
        industries.map(
          (industry) =>
            `${siteUrl}/usa/${state.stateCode.toLowerCase()}/${city.citySlug}/${industry.slug}`,
        ),
      ),
  );
  const urlEntries = urls
    .map((url) => `<url><loc>${escapeXml(url)}</loc></url>`)
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlEntries}</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
