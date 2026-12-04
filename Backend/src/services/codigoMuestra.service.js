/**
 * Service: codigos legibles (muestra, cotización, solicitud, reclamación).
 *
 * Se mantiene este archivo como fachada del servicio genérico para no romper
 * imports existentes. La logica esta en services/código.service.js.
 */
export {
  generarCodigoMuestra,
  generarCodigoCotizacion,
  generarCodigoSolicitud,
  generarCodigoReclamacion,
  codigoCompletoCotizacion,
} from './codigo.service.js';
