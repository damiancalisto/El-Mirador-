/** Tipos que describen la respuesta del catálogo (API simulada). */

export interface Category {
  id: string;
  name: string;
  slug: string;
  color: string;
  description: string;
}

export interface Author {
  id: string;
  name: string;
  role: string;
  avatar: string;
  bio: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  color: string;
}

export interface Series {
  id: string;
  name: string;
  slug: string;
  color: string;
  description: string;
  categoryIds: string[];
}

export interface PublicationStatus {
  id: string;
  name: string;
  color: string;
  description: string;
}

export type ContentType = 'articulo' | 'entrevista' | 'guia' | 'opinion' | 'noticia' | 'ensayo';
export type StatusId = 'published' | 'scheduled' | 'draft' | 'archived';

export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: string; cite: string };

export interface Content {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  type: ContentType;
  tags: string[];
  tagIds: string[];
  seriesId: string;
  relatedIds: string[];
  status: StatusId;
  authorId: string;
  publishedAt: string;
  readingMinutes: number;
  featured: boolean;
  cover: { from: string; to: string; glyph: string };
  image: string;
  imageAlt: string;
  body: Block[];
}

export interface CatalogMeta {
  api: string;
  version: string;
  generatedAt: string;
  total: number;
  page: number;
  perPage: number;
  status: string;
}

export interface CatalogResponse {
  meta: CatalogMeta;
  links: { self: string; collection: string; next: string | null };
  included: {
    categories: Category[];
    authors: Author[];
    tags: Tag[];
    series: Series[];
    statuses: PublicationStatus[];
  };
  data: Content[];
}

export interface ContentQuery {
  category?: string;
  type?: string;
  series?: string;
  status?: string;
  q?: string;
  limit?: number;
  featured?: boolean;
}

export interface CatalogStats {
  contents: number;
  categories: number;
  authors: number;
  readingMinutes: number;
  byStatus: Record<string, number>;
  tags: number;
  series: number;
}
