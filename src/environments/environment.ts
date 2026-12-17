/** Configuración de producción: la app llama directo a la API. */
export const environment = {
  production: true,
  apiBaseUrl:
    'https://tribu-ti-staffing-desarrollo-afangwbmcrhucqfh.z01.azurefd.net/ipf-msa-productosfinancieros',
  /** Identificador del Oficial de Cuenta: debe ser el mismo en todas las peticiones. */
  authorId: 'reto-front-angular',
};
