import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiError } from '../../../core/models/api-error';
import { Product } from '../models/product.model';
import { ProductService } from './product.service';

const URL = `${environment.apiBaseUrl}/bp/products`;

const apiProduct = {
  id: 'trj-crd',
  name: 'Tarjetas de Credito',
  description: 'Tarjeta de consumo bajo la modalidad de credito',
  logo: 'https://example.com/visa.jpg',
  date_release: '2023-02-01T00:00:00.000+00:00',
  date_revision: '2024-02-01T00:00:00.000+00:00',
};

const product: Product = { ...apiProduct, date_release: '2023-02-01', date_revision: '2024-02-01' };

describe('ProductService', () => {
  let svc: ProductService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    svc = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getAll acepta el array del contrato y normaliza las fechas', async () => {
    const result = firstValueFrom(svc.getAll());
    http.expectOne(URL).flush([apiProduct]);
    expect(await result).toEqual([product]);
  });

  it('getAll también tolera la forma { data: [...] }', async () => {
    const result = firstValueFrom(svc.getAll());
    http.expectOne(URL).flush({ data: [apiProduct] });
    expect(await result).toEqual([product]);
  });

  it('getById devuelve el producto o un ApiError 404', async () => {
    const found = firstValueFrom(svc.getById('trj-crd'));
    http.expectOne(URL).flush([apiProduct]);
    expect(await found).toEqual(product);

    const missing = firstValueFrom(svc.getById('nope'));
    http.expectOne(URL).flush([apiProduct]);
    const error = (await missing.catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(404);
  });

  it('create hace POST al endpoint', () => {
    svc.create(product).subscribe();
    const req = http.expectOne(URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(product);
    req.flush({});
  });

  it('update hace PUT a /bp/products con el id en el body', () => {
    svc.update(product).subscribe();
    const req = http.expectOne(URL);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.id).toBe('trj-crd');
    req.flush({});
  });

  it('delete envía el id como query param', () => {
    svc.delete('trj-crd').subscribe();
    const req = http.expectOne(`${URL}?id=trj-crd`);
    expect(req.request.method).toBe('DELETE');
    req.flush('Product successfully removed');
  });

  it('verifyId consulta /verification?id=', async () => {
    const result = firstValueFrom(svc.verifyId('trj-crd'));
    http.expectOne(`${URL}/verification?id=trj-crd`).flush(true);
    expect(await result).toBe(true);
  });
});
