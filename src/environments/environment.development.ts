/**
 * Configuración de desarrollo: la URL es relativa y `ng serve` la reenvía con
 * proxy.conf.json, evitando problemas de CORS en local.
 */
export const environment = {
  production: false,
  apiBaseUrl: '/ipf-msa-productosfinancieros',
  authorId: 'reto-front-angular',
};
