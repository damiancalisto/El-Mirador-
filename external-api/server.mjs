import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, '..', 'src', 'data', 'catalog.json');
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '0.0.0.0';

const catalog = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

const normalize = (value) =>
  String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

function sendJson(res, status, body) {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'public, max-age=30',
  });
  res.end(payload);
}

function filterItems(params) {
  let items = [...catalog.data];

  // Por defecto se devuelven todos los estados (la API es externa y completa).
  // Si se indica ?status= se filtra por ese estado concreto.
  const status = params.get('status');
  if (status && status !== 'all') {
    items = items.filter((item) => item.status === status);
  }

  const category = params.get('category');
  if (category) items = items.filter((item) => item.category === category);

  const type = params.get('type');
  if (type) items = items.filter((item) => item.type === type);

  const series = params.get('series');
  if (series) {
    const found = catalog.included.series.find((s) => s.id === series || s.slug === series);
    const seriesId = found ? found.id : series;
    items = items.filter((item) => item.seriesId === seriesId);
  }

  const featured = params.get('featured');
  if (featured === 'true') items = items.filter((item) => item.featured === true);
  if (featured === 'false') items = items.filter((item) => item.featured === false);

  const q = params.get('q');
  if (q) {
    const needle = normalize(q.trim());
    items = items.filter((item) =>
      normalize(`${item.title} ${item.excerpt} ${item.tags.join(' ')}`).includes(needle),
    );
  }

  items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  const limit = Number(params.get('limit'));
  if (Number.isInteger(limit) && limit > 0) items = items.slice(0, limit);

  return items;
}

function buildEnvelope(items, params, self) {
  return {
    meta: {
      ...catalog.meta,
      api: 'Portal Editorial External API',
      generatedAt: new Date().toISOString(),
      total: items.length,
      filters: {
        category: params.get('category'),
        type: params.get('type'),
        series: params.get('series'),
        status: params.get('status'),
        q: params.get('q'),
        featured: params.get('featured'),
        limit: params.get('limit'),
      },
    },
    links: { ...catalog.links, self },
    included: catalog.included,
    data: items,
  };
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  if (pathname === '/health') {
    sendJson(res, 200, { status: 'ok', service: 'portal-editorial-api', version: catalog.meta.version });
    return;
  }

  if (pathname === '/api/contents') {
    const items = filterItems(url.searchParams);
    sendJson(res, 200, buildEnvelope(items, url.searchParams, pathname + url.search));
    return;
  }

  const detailMatch = pathname.match(/^\/api\/contents\/([^/]+)$/);
  if (detailMatch) {
    const slug = decodeURIComponent(detailMatch[1]);
    const content = catalog.data.find((item) => item.slug === slug);
    if (!content) {
      sendJson(res, 404, { status: 404, error: 'Contenido no encontrado', slug });
      return;
    }
    const author = catalog.included.authors.find((a) => a.id === content.authorId);
    const category = catalog.included.categories.find((c) => c.id === content.category);
    const series = catalog.included.series.find((s) => s.id === content.seriesId);
    const publicationStatus = catalog.included.statuses.find((s) => s.id === content.status);
    const tags = catalog.included.tags.filter((t) => content.tagIds.includes(t.id));
    const related = content.relatedIds
      .map((id) => catalog.data.find((item) => item.id === id))
      .filter(Boolean)
      .map((item) => ({ id: item.id, slug: item.slug, title: item.title }));

    sendJson(res, 200, {
      meta: { status: 'ok', generatedAt: new Date().toISOString() },
      data: content,
      included: { author, category, series, publicationStatus, tags, related },
    });
    return;
  }

  sendJson(res, 404, { status: 404, error: 'Ruta no encontrada', path: pathname });
});

server.listen(PORT, HOST, () => {
  console.log(`Portal Editorial API escuchando en http://localhost:${PORT}`);
  console.log(`  GET /health`);
  console.log(`  GET /api/contents?category=&type=&series=&status=&q=&featured=&limit=`);
  console.log(`  GET /api/contents/:slug`);
});

server.on('error', (error) => {
  console.error('Error del servidor:', error);
  process.exit(1);
});
