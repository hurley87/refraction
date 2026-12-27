import { apiError, apiSuccess } from '@/lib/api/response';
import { getFeaturedGuide, getPublishedGuides } from '@/lib/db/guides';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * GET /api/city-guides — public hub payload (featured story + all published guides & editorials).
 */
export async function GET() {
  try {
    const [featured, guides] = await Promise.all([
      getFeaturedGuide(),
      getPublishedGuides(),
    ]);

    const response = apiSuccess({ featured, guides });
    response.headers?.set('Cache-Control', 'no-store, max-age=0');
    return response;
  } catch (error) {
    console.error('Failed to load city guides hub:', error);
    return apiError('Failed to load city guides', 500);
  }
}
