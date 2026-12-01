# Portal Editorial API (externa)

API REST independiente que sirve el catálogo editorial en formato JSON. El portal Astro
la consume configurando `CATALOG_API_URL` en su `.env`.

## Arranque

```powershell
cd external-api
npm start
```

Servidor en `http://localhost:3001`. Para desarrollo con recarga:

```powershell
npm run dev
```

## Endpoints

| Método | Ruta                                | Descripción                           |
| ------ | ----------------------------------- | ------------------------------------- |
| GET    | `/health`                           | Estado del servicio                   |
| GET    | `/api/contents`                     | Todos los contenidos (con filtros)     |
| GET    | `/api/contents?category=ciencia`     | Filtrar por sección                   |
| GET    | `/api/contents?series=ser-02`        | Filtrar por colección                 |
| GET    | `/api/contents?status=draft`         | Filtrar por estado                    |
| GET    | `/api/contents?q=IA`                 | Buscar en título, extracto y tags     |
| GET    | `/api/contents?limit=3`             | Limitar resultados                    |
| GET    | `/api/contents/:slug`               | Detalle con entidades relacionadas     |

La API devuelve la misma forma que `src/data/catalog.json` (`meta`, `links`,
`included`, `data`), por lo que el portal la consume sin cambios de código.

## Conectar con el portal

En la raíz del proyecto principal:

```env
CATALOG_API_URL=http://localhost:3001/api/contents
```

Reinicia `npm run dev` del portal.
