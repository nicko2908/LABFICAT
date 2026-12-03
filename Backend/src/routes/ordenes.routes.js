/**
 * Rutas del modulo: ordenes (capa de enrutado).
 * RF-12 / RF-13 / RF-14.
 *
 * - El analista crea la orden, avanza el estado y registra resultados.
 * - El coordinador gestiona, valida y repite analisis.
 * - El cliente consulta las ordenes de sus muestras.
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import { permitir } from '../middlewares/role.middleware.js';
import validar from '../middlewares/validate.middleware.js';
import ctrl from '../controllers/ordenes.controller.js';
import ordenValidator from '../validators/orden.validator.js';

const router = Router();

router.use(autenticar);

router.get('/mias', permitir('cliente'), ctrl.listarMias);
router.get('/', permitir('coordinador', 'analista'), ctrl.listar);
router.get('/:id', permitir('cliente', 'coordinador', 'analista'), ctrl.obtenerPorId);
router.post('/', permitir('analista', 'coordinador'), validar(ordenValidator.crear), ctrl.crear);
router.patch(
  '/:id/estado',
  permitir('analista', 'coordinador'),
  validar(ordenValidator.cambiarEstado),
  ctrl.avanzarEstado
);
router.put(
  '/:id/resultados',
  permitir('analista'),
  validar(ordenValidator.resultados),
  ctrl.registrarResultados
);
router.post(
  '/:id/repetir',
  permitir('coordinador'),
  validar(ordenValidator.repetir),
  ctrl.repetir
);

export default router;
