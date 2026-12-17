import { HttpErrorResponse, HttpEventType, HttpInterceptorFn } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { ApiError } from '../models/api-error';

const PARTIAL_CONTENT = 206;

/**
 * Centraliza el manejo de errores HTTP:
 * - Traduce HttpErrorResponse a ApiError con un mensaje para el usuario.
 * - Convierte la respuesta 206 (validación de la API) en error: Angular la
 *   trata como éxito y, sin esto, un producto inválido parecería guardado.
 */
export const apiErrorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    map((event) => {
      if (event.type === HttpEventType.Response && event.status === PARTIAL_CONTENT) {
        throw ApiError.validation(event.body);
      }
      return event;
    }),
    catchError((error: unknown) =>
      throwError(() => (error instanceof HttpErrorResponse ? ApiError.fromHttpError(error) : error)),
    ),
  );
