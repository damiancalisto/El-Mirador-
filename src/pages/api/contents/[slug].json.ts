import type { APIRoute } from 'astro';
import { fetchCatalog, getAuthor, getCategory, getContentBySlug, getSeriesById, getStatus } from '../../../lib/api';

/** GET /api/contents/{slug}.json — detalle con sus entidades relacionadas. */
export const GET: APIRoute = async ({ params }) => {
  const content = await getContentBySlug(params.slug ?? '');

  if (!content) {
    return new Response(
      JSON.stringify({ status: 404, error: 'Contenido no encontrado', slug: params.slug }),
      {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      },
    );
  }

  const catalog = await fetchCatalog();
  const body = {
    meta: { status: 'ok', generatedAt: new Date().toISOString() },
    data: content,
    included: {
      author: await getAuthor(content.authorId),
      category: await getCategory(content.category),
      series: await getSeriesById(content.seriesId),
      publicationStatus: await getStatus(content.status),
      tags: catalog.included.tags.filter((tag) => content.tagIds.includes(tag.id)),
      related: content.relatedIds
        .map((id) => catalog.data.find((item) => item.id === id))
        .filter(Boolean)
        .map((item) => ({ id: item!.id, slug: item!.slug, title: item!.title })),
    },
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
    },
  });
};
