# El Mirador · Portal editorial

Portal editorial construido con **Astro** y **Tailwind CSS v4.3**. Administra y consulta un catálogo de **22 contenidos digitales** cuya fuente es un JSON estructurado que simula la respuesta de una API externa (`meta` + `data` + `included` + `links`).

## Requisitos

- Node.js 20.3 o superior (se recomienda Node 22+)
- npm 11+
- Visual Studio Code (extensiones recomendadas en `.vscode/extensions.json`)

## Arranque

```powershell
npm install
npm run dev
```

Abre <http://localhost:4321>. Para iniciar el proyecto directamente en VS Code:

```powershell
code .
```

## Scripts

| Script            | Descripción                                     |
| ----------------- | ----------------------------------------------- |
| `npm run dev`     | Servidor de desarrollo en `localhost:4321`      |
| `npm run build`   | Compila el proyecto en `dist/`                  |
| `npm run preview` | Sirve la compilación (servidor Node standalone) |
| `npm run check`   | Comprueba tipos de TypeScript y Astro           |

## Entidades del catálogo

`src/data/catalog.json` expone `included` con entidades relacionadas y `data` con los artículos:

| Entidad       | Cantidad | Claves usadas en cada contenido       |
| ------------- | -------- | ------------------------------------- |
| Autores       | 5        | `authorId`                            |
| Categorías    | 6        | `category`                            |
| Etiquetas     | 43       | `tags[]`, `tagIds[]`                  |
| Colecciones   | 4        | `seriesId`                            |
| Estados       | 4        | `status`                              |
| Artículos     | 22       | `relatedIds[]` (relaciones declaradas)|

Los estados son `published` (19 piezas, las visibles en el portal), `scheduled` (1), `draft` (1) y `archived` (1). La vista `/gestion` permite consultar todos ellos y filtrar por estado, colección, categoría y texto.

## Estructura

```
src/
├── data/catalog.json          # "API externa" simulada con todas las entidades
├── lib/
│   ├── api.ts                 # Capa de acceso: getContents, getSeries, getStatuses, etc.
│   └── types.ts               # Tipos TypeScript del contrato JSON
├── components/
│   ├── SiteHeader.astro
│   ├── SiteFooter.astro
│   └── ContentCard.astro
├── layouts/BaseLayout.astro
├── pages/
│   ├── index.astro            # Inicio: portada, cifras, secciones y colecciones
│   ├── catalogo.astro         # Catálogo público con búsqueda, filtros y ordenación
│   ├── gestion.astro          # Panel de administración por estados de publicación
│   ├── contenido/[slug].astro # Ficha con autor, colección, etiquetas y relacionados
│   ├── 404.astro
│   └── api/
│       ├── contents.json.ts          # GET /api/contents.json (con filtros)
│       └── contents/[slug].json.ts   # GET /api/contents/{slug}.json
└── styles/global.css          # @import "tailwindcss" + @theme (Tailwind v4.3)
```

## API simulada

La capa `src/lib/api.ts` consume el JSON local con funciones asíncronas; para conectar una API real basta con sustituir el cuerpo de esas funciones por un `fetch`. Por defecto solo se devuelven contenidos `published`.

| Endpoint                                        | Descripción                              |
| ----------------------------------------------- | ---------------------------------------- |
| `/api/contents.json`                            | Contenidos publicados                    |
| `/api/contents.json?status=all`                 | Todos los estados                        |
| `/api/contents.json?status=draft`               | Solo borradores                          |
| `/api/contents.json?category=ciencia`           | Filtrar por sección                      |
| `/api/contents.json?series=ser-02`              | Filtrar por colección (id o slug)        |
| `/api/contents.json?type=entrevista`            | Filtrar por formato                      |
| `/api/contents.json?q=IA`                       | Buscar en título, extracto y tags        |
| `/api/contents.json?featured=true`              | Solo destacados                          |
| `/api/contents.json?limit=3`                    | Limitar resultados                       |
| `/api/contents/los-materiales-del-futuro.json`  | Detalle con sus entidades relacionadas  |

Ejemplo de respuesta de detalle:

```json
{
  "meta": { "status": "ok" },
  "data": { "id": "cont-015", "slug": "los-materiales-del-futuro", "status": "published" },
  "included": {
    "author": {},
    "category": {},
    "series": {},
    "publicationStatus": {},
    "tags": [],
    "related": []
  }
}
```

## Personalizar el catálogo

Edita `src/data/catalog.json`:

- `included.authors`: firmas (id, nombre, rol, avatar y biografía).
- `included.categories`: secciones (id, nombre, slug, color y descripción).
- `included.tags`: vocabulario de etiquetas (id, nombre, slug y color).
- `included.series`: colecciones editoriales (id, nombre, slug, color, descripción y categorías asociadas).
- Las portadas usan `cover` (gradiente + glifo) como respaldo e `image`/`imageAlt` para la fotografía servida desde `public/images/`.
- `included.statuses`: estados de publicación (id, nombre, color y descripción).
- `data[]`: cada contenido con `slug`, `title`, `excerpt`, `category`, `type`, `tags`/`tagIds`, `seriesId`, `relatedIds`, `status`, `authorId`, `publishedAt`, `readingMinutes`, `featured`, `cover` (gradiente + glifo), `image`/`imageAlt` (portada servida desde `public/images/`) y `body` (bloques `paragraph`, `heading` y `quote`).

Las páginas y los endpoints derivan todos sus datos de ese archivo, así que no hay que tocar los componentes para añadir contenido ni entidades.

## Conectar un Headless CMS (Strapi, Payload, Directus…)

El proyecto ya está preparado para consumir una API externa. Define en un archivo
`.env` (ver `.env.example`) la variable:

```env
CATALOG_API_URL=https://tu-instancia.strapi.app/api/articulos?populate=*
```

El endpoint remoto debe responder con la misma forma que `src/data/catalog.json`
(`meta`, `links`, `included` con `categories`, `authors`, `tags`, `series` y
`statuses`, y `data` con los artículos). Si la variable está vacía o la petición
falla, se usa automáticamente el JSON local.

En Strapi/Payload, basta con crear los modelos equivalentes (Artículo, Autor,
Categoría, Etiqueta, Colección y Estado de publicación) y exponerlos con
`populate=*` (o un transformer) para que el portal los consuma sin cambiar código.

## Notas de implementación

- Tailwind CSS v4.3 se integra mediante `@tailwindcss/vite`; la configuración de tema vive en `src/styles/global.css` dentro de `@theme`.
- El proyecto usa `output: 'server'` con el adaptador de Node para que los filtros de la API se evalúen en cada petición.
- El catálogo público y el panel de gestión se renderizan en servidor y se filtran en cliente sin recargar, manteniendo la URL sincronizada.
- Las portadas se generan con gradientes definidos en el JSON, sin depender de imágenes externas.
# El-Mirador-
