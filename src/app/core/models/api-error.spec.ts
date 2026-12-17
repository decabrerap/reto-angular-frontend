import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, messageFor, toApiError } from './api-error';

describe('ApiError', () => {
  it('asigna un mensaje según el código HTTP', () => {
    expect(messageFor(0)).toContain('No se pudo conectar');
    expect(messageFor(404)).toContain('no existe');
    expect(messageFor(503)).toContain('Error del servidor');
    expect(messageFor(418)).toBe('Ocurrió un error inesperado.');
  });

  it('extrae solo los errores por campo de tipo texto', () => {
    const error = ApiError.validation({ name: 'no debe ser nulo', code: 3, extra: null });
    expect(error.fieldErrors).toEqual({ name: 'no debe ser nulo' });
    expect(ApiError.validation(['x']).fieldErrors).toEqual({});
    expect(ApiError.validation(null).fieldErrors).toEqual({});
  });

  it('toApiError normaliza cualquier error', () => {
    const existing = ApiError.notFound();
    expect(toApiError(existing)).toBe(existing);
    expect(toApiError(new HttpErrorResponse({ status: 0 })).status).toBe(0);
    expect(toApiError('boom').status).toBe(-1);
  });
});
