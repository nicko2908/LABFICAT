/**
 * Rutas del modulo: cotizaciones (capa de enrutado).
 * RF-04 / RF-05.
 *
 * - El coordinador crea y gestiona las cotizaciones.
 * - El cliente consulta las suyas y firma (acepta/rechaza) en PATCH /:id/decision.
 *   La firma digital (PNG) se guarda de forma PRIVADA en Cloudflare R2; el cliente
 *   no accede a ella. Solo el coordinador la descarga (GET /:id/firma).
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import { permitir } from '../middlewares/role.middleware.js';
import validar from '../middlewares/validate.middleware.js';
import ctrl from '../controllers/cotizaciones.controller.js';
import cotizacionValidator from '../validators/cotizacion.validator.js';

const router = Router();

router.use(autenticar);

router.get('/mias', permitir('cliente'), ctrl.listarMias);
router.get('/', permitir('coordinador'), ctrl.listar);
router.get('/:id/firma', permitir('coordinador'), ctrl.descargarFirma);
router.get('/:id/excel', permitir('cliente', 'coordinador'), ctrl.exportarExcel);
router.get('/:id', permitir('cliente', 'coordinador'), ctrl.obtenerPorId);
router.post('/', permitir('coordinador'), validar(cotizacionValidator.crear), ctrl.crear);
router.post('/:id/nueva-version', permitir('coordinador'), ctrl.nuevaVersion);
router.put(
  '/:id',
  permitir('coordinador'),
  validar(cotizacionValidator.actualizar),
  ctrl.actualizar
);
router.patch(
  '/:id/decision',
  permitir('cliente'),
  validar(cotizacionValidator.decidir),
  ctrl.decidir
);

export default router;
