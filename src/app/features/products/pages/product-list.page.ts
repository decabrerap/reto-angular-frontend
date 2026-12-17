import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { toApiError } from '../../../core/models/api-error';
import { PAGE_SIZES, PageSize, Product } from '../models/product.model';
import { ProductService } from '../services/product.service';

/** Normaliza texto para buscar sin importar mayúsculas ni tildes. */
const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.page.html',
  styleUrls: ['./product-list.page.scss'],
  standalone: false,
})
export class ProductListPage implements OnInit {
  private readonly svc = inject(ProductService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly pageSizes = PAGE_SIZES;
  readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  readonly products = signal<Product[]>([]);
  readonly query = signal('');
  readonly pageSize = signal<PageSize>(5);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  /** F2: búsqueda por nombre o descripción. Se recalcula solo si cambian sus fuentes. */
  readonly filtered = computed(() => {
    const q = normalize(this.query());
    if (!q) return this.products();
    return this.products().filter(
      (p) => normalize(p.name).includes(q) || normalize(p.description).includes(q),
    );
  });

  /** F3: registros mostrados según el tamaño de página elegido. */
  readonly visibleProducts = computed(() => this.filtered().slice(0, this.pageSize()));

  readonly productToDelete = signal<Product | null>(null);
  readonly deleting = signal(false);

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.svc.getAll().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        const { message } = toApiError(error);
        this.products.set([]);
        this.loadError.set(message);
        this.loading.set(false);
        this.toast.error(message);
      },
    });
  }

  changePageSize(value: string): void {
    const size = Number(value) as PageSize;
    if (this.pageSizes.includes(size)) this.pageSize.set(size);
  }

  goCreate(): void {
    this.router.navigate(['/products/create']);
  }

  onEdit(product: Product): void {
    this.router.navigate(['/products/edit', product.id]);
  }

  onDelete(product: Product): void {
    this.productToDelete.set(product);
  }

  cancelDelete(): void {
    if (this.deleting()) return;
    this.productToDelete.set(null);
  }

  confirmDelete(): void {
    const product = this.productToDelete();
    if (!product) return;

    this.deleting.set(true);
    this.svc.delete(product.id).subscribe({
      next: () => {
        // Se actualiza la lista en memoria: no hace falta volver a pedirla a la API.
        this.products.update((list) => list.filter((p) => p.id !== product.id));
        this.toast.success(`Producto "${product.name}" eliminado con éxito`);
        this.closeModal();
      },
      error: (error: unknown) => {
        this.toast.error(toApiError(error).message);
        this.closeModal();
      },
    });
  }

  private closeModal(): void {
    this.deleting.set(false);
    this.productToDelete.set(null);
  }
}
