import { HttpErrorResponse } from '@angular/common/http';

export type FieldErrors = Record<string, string>;

/** Mensajes visibles para el usuario según el código HTTP que devuelve la API. */
export const API_ERROR_MESSAGES: Record<number, string> = {
  0: 'No se pudo conectar con el servidor. Verifique su conexión e intente nuevamente.',
  206: 'Hay datos inválidos. Revise los campos marcados.',
  400: 'La solicitud no es válida.',
  401: 'No autorizado: solo el propietario puede modificar este producto.',
  404: 'El producto no existe o ya fue eliminado.',
};

const SERVER_ERROR_MESSAGE = 'Error del servidor. Intente nuevamente más tarde.';
const UNKNOWN_ERROR_MESSAGE = 'Ocurrió un error inesperado.';

/** Error de dominio que reciben los componentes: nunca ven HttpErrorResponse. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static fromHttpError(error: HttpErrorResponse): ApiError {
    return new ApiError(error.status, messageFor(error.status), extractFieldErrors(error.error));
  }

  /** La API responde 206 (no un 4xx) cuando el body no pasa sus validaciones. */
  static validation(body: unknown): ApiError {
    return new ApiError(206, messageFor(206), extractFieldErrors(body));
  }

  static notFound(): ApiError {
    return new ApiError(404, messageFor(404));
  }
}

export function messageFor(status: number): string {
  if (status in API_ERROR_MESSAGES) return API_ERROR_MESSAGES[status];
  return status >= 500 ? SERVER_ERROR_MESSAGE : UNKNOWN_ERROR_MESSAGE;
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof HttpErrorResponse) return ApiError.fromHttpError(error);
  return new ApiError(-1, UNKNOWN_ERROR_MESSAGE);
}

/** Toma del body los pares campo -> mensaje, p.ej. { name: 'no debe ser nulo' }. */
function extractFieldErrors(body: unknown): FieldErrors {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {};
  return Object.fromEntries(
    Object.entries(body as Record<string, unknown>).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
}
