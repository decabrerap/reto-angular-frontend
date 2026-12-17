import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const AUTHOR_ID_HEADER = 'authorId';

/** Agrega el header authorId que exige la API en todas las peticiones a ella. */
export const authorIdInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl)) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { [AUTHOR_ID_HEADER]: environment.authorId } }));
};
