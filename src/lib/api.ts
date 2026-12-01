/**
 * Capa de acceso a datos.
 *
 * Por defecto consume `src/data/catalog.json`, que reproduce la forma de una
 * respuesta de API externa (meta + data + included + links). Si se define la
 * variable de entorno `CATALOG_API_URL` (o `PUBLIC_CATALOG_API_URL`), los datos
 * se obtienen de ese endpoint, lo que permite conectar un Headless CMS
 * (Strapi, Payload, Directus, etc.) sin tocar las páginas.
 *
 * El endpoint remoto debe responder con la misma forma: `meta`, `links`,
 * `included` (categories, authors, tags, series, statuses) y `data`.
 */
import rawCatalog from '../data/catalog.json';
import type {
  Author,
  CatalogResponse,
  CatalogStats,
  Category,
  Content,
  ContentQuery,
  PublicationStatus,
  Series,
  Tag,
} from './types';

const localCatalog = rawCatalog as unknown as CatalogResponse;

let cachedCatalog: Promise<CatalogResponse> | null = null;

/** Devuelve el catálogo, desde la API remota si está configurada. */
export async function fetchCatalog(): Promise<CatalogResponse> {
  if (cachedCatalog) return cachedCatalog;

  const remoteUrl =
    (import.meta.env.CATALOG_API_URL as string | undefined) ??
    (import.meta.env.PUBLIC_CATALOG_API_URL as string | undefined);

  if (!remoteUrl) {
    cachedCatalog = Promise.resolve(localCatalog);
    return cachedCatalog;
  }

  cachedCatalog = (async () => {
    try {
      const response = await fetch(remoteUrl);
      if (!response.ok) {
        throw new Error(`Error ${response.status} al consultar ${remoteUrl}`);
      }
      return (await response.json()) as CatalogResponse;
    } catch (error) {
      console.warn('[portal-editorial] No se pudo usar la API remota, se usa el JSON local.', error);
      cachedCatalog = null;
      return localCatalog;
    }
  })();

  return cachedCatalog;
}

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export async function getContents(query: ContentQuery = {}): Promise<Content[]> {
  const catalog = await fetchCatalog();
  const search = query.q ? normalize(query.q.trim()) : '';
  let items = [...catalog.data];

  if (!query.status || query.status === 'published') {
    items = items.filter((item) => item.status === 'published');
  } else if (query.status !== 'all') {
    items = items.filter((item) => item.status === query.status);
  }

  if (query.category) {
    items = items.filter((item) => item.category === query.category);
  }
  if (query.type) {
    items = items.filter((item) => item.type === query.type);
  }
  if (query.series) {
    const series = await getSeriesById(query.series);
    const seriesId = series?.id ?? query.series;
    items = items.filter((item) => item.seriesId === seriesId);
  }
  if (query.featured !== undefined) {
    items = items.filter((item) => item.featured === query.featured);
  }
  if (search) {
    items = items.filter((item) =>
      normalize(
        `${item.title} ${item.excerpt} ${item.tags.join(' ')} ${item.body.map((block) => block.text).join(' ')}`,
      ).includes(search),
    );
  }

  const sorted = items.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
  return query.limit ? sorted.slice(0, query.limit) : sorted;
}

export async function getContentBySlug(slug: string): Promise<Content | undefined> {
  const catalog = await fetchCatalog();
  return catalog.data.find((item) => item.slug === slug);
}

export async function getContentById(id: string): Promise<Content | undefined> {
  const catalog = await fetchCatalog();
  return catalog.data.find((item) => item.id === id);
}

export async function getFeaturedContents(limit = 3): Promise<Content[]> {
  return getContents({ featured: true, limit });
}

export async function getCategories(): Promise<Category[]> {
  const catalog = await fetchCatalog();
  return catalog.included.categories;
}

export async function getCategoriesWithCounts(): Promise<(Category & { count: number })[]> {
  const catalog = await fetchCatalog();
  return catalog.included.categories.map((category) => ({
    ...category,
    count: catalog.data.filter((item) => item.category === category.slug && item.status === 'published').length,
  }));
}

export async function getAuthors(): Promise<Author[]> {
  const catalog = await fetchCatalog();
  return catalog.included.authors;
}

export async function getAuthor(id: string): Promise<Author | undefined> {
  const catalog = await fetchCatalog();
  return catalog.included.authors.find((author) => author.id === id);
}

export async function getCategory(slug: string): Promise<Category | undefined> {
  const catalog = await fetchCatalog();
  return catalog.included.categories.find((category) => category.slug === slug || category.id === slug);
}

export async function getTags(): Promise<(Tag & { count: number })[]> {
  const catalog = await fetchCatalog();
  return catalog.included.tags.map((tag) => ({
    ...tag,
    count: catalog.data.filter((item) => item.tagIds.includes(tag.id) && item.status === 'published').length,
  }));
}

export async function getTagById(id: string): Promise<Tag | undefined> {
  const catalog = await fetchCatalog();
  return catalog.included.tags.find((tag) => tag.id === id);
}

export async function getSeries(): Promise<(Series & { count: number })[]> {
  const catalog = await fetchCatalog();
  return catalog.included.series.map((series) => ({
    ...series,
    count: catalog.data.filter((item) => item.seriesId === series.id && item.status === 'published').length,
  }));
}

export async function getSeriesById(id: string): Promise<Series | undefined> {
  const catalog = await fetchCatalog();
  return catalog.included.series.find((series) => series.id === id || series.slug === id);
}

export async function getStatuses(): Promise<(PublicationStatus & { count: number })[]> {
  const catalog = await fetchCatalog();
  return catalog.included.statuses.map((status) => ({
    ...status,
    count: catalog.data.filter((item) => item.status === status.id).length,
  }));
}

export async function getStatus(id: string): Promise<PublicationStatus | undefined> {
  const catalog = await fetchCatalog();
  return catalog.included.statuses.find((status) => status.id === id);
}

export async function getRelatedContents(content: Content, limit = 3): Promise<Content[]> {
  const catalog = await fetchCatalog();
  const explicit = content.relatedIds
    .map((id) => catalog.data.find((item) => item.id === id))
    .filter((item): item is Content => Boolean(item) && item!.status === 'published');

  if (explicit.length >= limit) return explicit.slice(0, limit);

  const fallback = await getContents({ category: content.category });
  const seen = new Set(explicit.map((item) => item.id));
  return [...explicit, ...fallback.filter((item) => item.id !== content.id && !seen.has(item.id))].slice(0, limit);
}

export async function getStats(): Promise<CatalogStats> {
  const catalog = await fetchCatalog();
  const byStatus: Record<string, number> = {};
  for (const status of catalog.included.statuses) {
    byStatus[status.id] = catalog.data.filter((item) => item.status === status.id).length;
  }
  return {
    contents: catalog.data.length,
    categories: catalog.included.categories.length,
    authors: catalog.included.authors.length,
    readingMinutes: catalog.data.reduce((total, item) => total + item.readingMinutes, 0),
    byStatus,
    tags: catalog.included.tags.length,
    series: catalog.included.series.length,
  };
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));

export const typeLabel: Record<string, string> = {
  articulo: 'Artículo',
  entrevista: 'Entrevista',
  guia: 'Guía',
  opinion: 'Opinión',
  noticia: 'Noticia',
  ensayo: 'Ensayo',
};
