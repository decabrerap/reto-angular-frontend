import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiError } from '../models/api-error';
import { AUTHOR_ID_HEADER, authorIdInterceptor } from './author-id.interceptor';
import { apiErrorInterceptor } from './api-error.interceptor';

describe('HTTP interceptors', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  const apiUrl = `${environment.apiBaseUrl}/bp/products`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authorIdInterceptor, apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('agrega authorId a las peticiones de la API', () => {
    http.get(apiUrl).subscribe();
    const req = backend.expectOne(apiUrl);
    expect(req.request.headers.get(AUTHOR_ID_HEADER)).toBe(environment.authorId);
    req.flush([]);
  });

  it('no agrega authorId a otros dominios', () => {
    http.get('https://otro-dominio.com/recurso').subscribe();
    const req = backend.expectOne('https://otro-dominio.com/recurso');
    expect(req.request.headers.has(AUTHOR_ID_HEADER)).toBe(false);
    req.flush({});
  });

  it('convierte un 206 en ApiError con los errores por campo', async () => {
    const result = firstValueFrom(http.post(apiUrl, {}));
    backend
      .expectOne(apiUrl)
      .flush({ name: 'no debe ser nulo' }, { status: 206, statusText: 'Partial Content' });

    const error = await result.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(206);
    expect((error as ApiError).fieldErrors).toEqual({ name: 'no debe ser nulo' });
  });

  it('traduce un 401 a un mensaje para el usuario', async () => {
    const result = firstValueFrom(http.put(apiUrl, {}));
    backend.expectOne(apiUrl).flush('You must be the owner', { status: 401, statusText: 'Unauthorized' });

    const error = (await result.catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(401);
    expect(error.message).toContain('propietario');
  });

  it('deja pasar las respuestas exitosas', async () => {
    const result = firstValueFrom(http.get(apiUrl));
    backend.expectOne(apiUrl).flush([{ id: 'a' }]);
    expect(await result).toEqual([{ id: 'a' }]);
  });
});
