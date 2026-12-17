import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ApiError } from '../../../core/models/api-error';
import { ToastService } from '../../../core/services/toast.service';
import { Product } from '../models/product.model';
import { ProductsModule } from '../products.module';
import { ProductService } from '../services/product.service';
import { ProductListPage } from './product-list.page';

const product = (id: string, name: string, description: string): Product => ({
  id,
  name,
  description,
  logo: '',
  date_release: '2027-01-01',
  date_revision: '2028-01-01',
});

const PRODUCTS = Array.from({ length: 12 }, (_, i) =>
  product(`p${i}`, `Producto ${i}`, `Descripción del producto ${i}`),
).concat([
  product('trj', 'Tarjeta Crédito', 'Tarjeta de consumo'),
  product('pre', 'Préstamo', 'Credito personal'),
]);

describe('ProductListPage', () => {
  let svc: { getAll: ReturnType<typeof vi.fn>; delete: ReturnType<typeof vi.fn> };
  let toast: ToastService;

  async function setup() {
    await TestBed.configureTestingModule({
      imports: [ProductsModule],
      providers: [provideRouter([])],
    })
      .overrideProvider(ProductService, { useValue: svc })
      .compileComponents();

    toast = TestBed.inject(ToastService);
    const fixture = TestBed.createComponent(ProductListPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, page: fixture.componentInstance, el };
  }

  beforeEach(() => {
    svc = { getAll: vi.fn(() => of(PRODUCTS)), delete: vi.fn(() => of(undefined)) };
  });

  it('F1/F3: muestra 5 filas por defecto y el total de resultados', async () => {
    const { el } = await setup();
    expect(el.querySelectorAll('tr[app-product-card]').length).toBe(5);
    expect(el.querySelector('.results')?.textContent).toContain('14 Resultados');
  });

  it('F3: el select cambia la cantidad de registros (5, 10, 20)', async () => {
    const { fixture, page, el } = await setup();
    const select = el.querySelector('#page-size') as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['5', '10', '20']);

    select.value = '10';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(page.pageSize()).toBe(10);
    expect(el.querySelectorAll('tr[app-product-card]').length).toBe(10);

    page.changePageSize('7');
    expect(page.pageSize()).toBe(10);
  });

  it('F2: filtra por nombre o descripción sin importar tildes ni mayúsculas', async () => {
    const { fixture, page, el } = await setup();
    const input = el.querySelector('#search') as HTMLInputElement;
    input.value = 'CREDITO';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(page.filtered().map((p) => p.id)).toEqual(['trj', 'pre']);
    expect(el.querySelector('.results')?.textContent).toContain('2 Resultados');
  });

  it('muestra un mensaje cuando la búsqueda no tiene resultados', async () => {
    const { fixture, page, el } = await setup();
    page.query.set('zzz');
    await fixture.whenStable();
    expect(el.querySelector('.state-row')?.textContent).toContain('No se encontraron productos');
  });

  it('muestra skeletons mientras carga', async () => {
    const pending = new Subject<Product[]>();
    svc.getAll = vi.fn(() => pending);
    const { fixture, el } = await setup();
    expect(el.querySelectorAll('.skeleton-row').length).toBe(5);

    pending.next(PRODUCTS);
    pending.complete();
    await fixture.whenStable();
    expect(el.querySelectorAll('.skeleton-row').length).toBe(0);
  });

  it('muestra el error de carga y permite reintentar', async () => {
    svc.getAll = vi.fn(() => throwError(() => new ApiError(0, 'Sin conexión')));
    const { fixture, el } = await setup();
    expect(el.querySelector('.state-error')?.textContent).toContain('Sin conexión');
    expect(toast.toast()?.type).toBe('error');

    svc.getAll = vi.fn(() => of(PRODUCTS));
    (el.querySelector('.state-error button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelectorAll('tr[app-product-card]').length).toBe(5);
  });

  it('F6: el modal confirma y quita el producto de la lista', async () => {
    const { fixture, page, el } = await setup();
    page.onDelete(PRODUCTS[0]);
    await fixture.whenStable();
    expect(el.querySelector('.modal-body')?.textContent).toContain('Producto 0');

    (el.querySelector('.modal-footer .btn-primary') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(svc.delete).toHaveBeenCalledWith('p0');
    expect(page.products().some((p) => p.id === 'p0')).toBe(false);
    expect(el.querySelector('.modal')).toBeNull();
    expect(toast.toast()).toEqual({ message: 'Producto "Producto 0" eliminado con éxito', type: 'success' });
  });

  it('F6: cancelar solo oculta el modal', async () => {
    const { fixture, page, el } = await setup();
    page.onDelete(PRODUCTS[0]);
    await fixture.whenStable();

    (el.querySelector('.modal-footer .btn-secondary') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelector('.modal')).toBeNull();
    expect(svc.delete).not.toHaveBeenCalled();
  });

  it('F6: si falla la eliminación muestra el error y conserva el producto', async () => {
    svc.delete = vi.fn(() => throwError(() => new ApiError(404, 'El producto no existe')));
    const { page } = await setup();
    page.onDelete(PRODUCTS[0]);
    page.confirmDelete();

    expect(toast.toast()).toEqual({ message: 'El producto no existe', type: 'error' });
    expect(page.products().length).toBe(PRODUCTS.length);
    expect(page.productToDelete()).toBeNull();
  });

  it('no cierra el modal mientras se está eliminando', async () => {
    svc.delete = vi.fn(() => new Subject<void>());
    const { page } = await setup();
    page.onDelete(PRODUCTS[0]);
    page.confirmDelete();
    page.cancelDelete();
    expect(page.productToDelete()).not.toBeNull();
  });

  it('navega a crear y editar', async () => {
    const { page } = await setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    page.goCreate();
    page.onEdit(PRODUCTS[0]);

    expect(navigate).toHaveBeenCalledWith(['/products/create']);
    expect(navigate).toHaveBeenCalledWith(['/products/edit', 'p0']);
  });
});
