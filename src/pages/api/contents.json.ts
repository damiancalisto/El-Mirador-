import type { APIRoute } from 'astro';
import { fetchCatalog, getContents } from '../../lib/api';

/**
 * GET /api/contents.json
 * Respuesta JSON con la misma forma que la fuente local: meta + data + included.
 * Filtros: category, type, series (id o slug), status (id | all), q, featured, limit.
 */
export const GET: APIRoute = async ({ url }) => {
  const params = url.searchParams;
  const rawLimit = Number(params.get('limit'));
  const featuredParam = params.get('featured');

  const items = await getContents({
    category: params.get('category') ?? undefined,
    type: params.get('type') ?? undefined,
    series: params.get('series') ?? undefined,
    status: params.get('status') ?? undefined,
    q: params.get('q') ?? undefined,
    featured: featuredParam === 'true' ? true : featuredParam === 'false' ? false : undefined,
    limit: Number.isInteger(rawLimit) && rawLimit > 0 ? rawLimit : undefined,
  });

  const catalog = await fetchCatalog();
  const body = {
    meta: {
      ...catalog.meta,
      generatedAt: new Date().toISOString(),
      total: items.length,
      filters: {
        category: params.get('category'),
        type: params.get('type'),
        series: params.get('series'),
        status: params.get('status'),
        q: params.get('q'),
        featured: featuredParam,
        limit: params.get('limit'),
      },
    },
    links: { ...catalog.links, self: url.pathname + url.search },
    included: catalog.included,
    data: items,
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
    },
  });
};
