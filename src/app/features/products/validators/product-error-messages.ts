import { ValidationErrors } from '@angular/forms';

export type ProductField =
  | 'id'
  | 'name'
  | 'description'
  | 'logo'
  | 'date_release'
  | 'date_revision';

const REQUIRED = 'Este campo es requerido!';

/** Mensaje por campo y por tipo de error, en orden de prioridad. */
const MESSAGES: Record<ProductField, Record<string, string>> = {
  id: {
    required: REQUIRED,
    minlength: 'Mínimo 3 caracteres.',
    maxlength: 'Máximo 10 caracteres.',
    idExists: 'ID no válido! Ya existe un producto con ese ID.',
    idVerificationFailed: 'No se pudo verificar el ID. Intente nuevamente.',
  },
  name: {
    required: REQUIRED,
    minlength: 'Mínimo 5 caracteres.',
    maxlength: 'Máximo 100 caracteres.',
  },
  description: {
    required: REQUIRED,
    minlength: 'Mínimo 10 caracteres.',
    maxlength: 'Máximo 200 caracteres.',
  },
  logo: {
    required: REQUIRED,
    pattern: 'Debe ser una URL válida (http:// o https://).',
  },
  date_release: {
    required: REQUIRED,
    notBeforeToday: 'La fecha debe ser igual o mayor a la fecha actual.',
  },
  date_revision: {
    required: REQUIRED,
    revisionNotOneYearAfter: 'Debe ser exactamente un año posterior a la fecha de liberación.',
  },
};

/**
 * Devuelve el mensaje del primer error del campo. Los errores que manda la API
 * (respuesta 206) llegan como { server: 'mensaje' } y se muestran tal cual.
 */
export function errorMessageFor(field: ProductField, errors: ValidationErrors | null): string | null {
  if (!errors) return null;
  if (typeof errors['server'] === 'string') return errors['server'];
  const key = Object.keys(MESSAGES[field]).find((k) => k in errors);
  return key ? MESSAGES[field][key] : 'Valor no válido.';
}
