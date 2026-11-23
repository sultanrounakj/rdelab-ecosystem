import type { APIRoute } from 'astro';
import { redirectLegacyCareerDetail } from '../../lib/legacy-career-redirect';

export const GET: APIRoute = ({ url }) => redirectLegacyCareerDetail(url, '/careers/scholarships');
