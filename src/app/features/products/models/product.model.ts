import { toIsoDate } from '../../../shared/utils/date.utils';

/** Producto financiero tal como lo usa la UI. Las fechas van como 'yyyy-MM-dd'. */
export interface Product {
  id: string;
  name: string;
  description: string;
  logo: string;
  date_release: string;
  date_revision: string;
}

/**
 * Respuesta del GET: el contrato documentado es un array. También se acepta
 * `{ data: [...] }` para ser tolerante con el servidor local del reto.
 */
export type ProductListResponse = Product[] | { data?: Product[] };

export const PAGE_SIZES = [5, 10, 20] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

/** Normaliza las fechas ISO con hora de la API ('2023-02-01T00:00:00.000+00:00'). */
export function normalizeProduct(product: Product): Product {
  return {
    ...product,
    date_release: toIsoDate(product.date_release),
    date_revision: toIsoDate(product.date_revision),
  };
}

export function extractProducts(response: ProductListResponse | null | undefined): Product[] {
  if (Array.isArray(response)) return response;
  return response?.data ?? [];
}
