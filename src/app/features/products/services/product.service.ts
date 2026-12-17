import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiError } from '../../../core/models/api-error';
import {
  Product,
  ProductListResponse,
  extractProducts,
  normalizeProduct,
} from '../models/product.model';

/**
 * Acceso a la API de productos financieros. Solo conoce el contrato HTTP; el
 * header authorId y la traducción de errores viven en los interceptores.
 */
@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/bp/products`;

  getAll(): Observable<Product[]> {
    return this.http
      .get<ProductListResponse>(this.url)
      .pipe(map((response) => extractProducts(response).map(normalizeProduct)));
  }

  /** La API no expone GET por id: se busca en el listado. */
  getById(id: string): Observable<Product> {
    return this.getAll().pipe(
      map((products) => {
        const product = products.find((p) => p.id === id);
        if (!product) throw ApiError.notFound();
        return product;
      }),
    );
  }

  create(product: Product): Observable<void> {
    return this.http.post(this.url, product).pipe(map(() => undefined));
  }

  /** PUT /bp/products con el id en el body (según el contrato documentado). */
  update(product: Product): Observable<void> {
    return this.http.put(this.url, product).pipe(map(() => undefined));
  }

  /** DELETE /bp/products?id=... */
  delete(id: string): Observable<void> {
    return this.http.delete(this.url, { params: { id } }).pipe(map(() => undefined));
  }

  /** true si el id ya existe. */
  verifyId(id: string): Observable<boolean> {
    return this.http.get<boolean>(`${this.url}/verification`, { params: { id } });
  }
}
