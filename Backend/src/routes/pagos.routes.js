/**
 * Rutas del modulo: pagos (capa de enrutado).
 * RF-07 / RF-08.
 *
 * - El cliente carga/reenvia su comprobante y consulta los suyos.
 * - La gestion y la validacion son del coordinador.
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import { permitir } from '../middlewares/role.middleware.js';
import validar from '../middlewares/validate.middleware.js';
import ctrl from '../controllers/pagos.controller.js';
import pagoValidator from '../validators/pago.validator.js';

const router = Router();

router.use(autenticar);

router.get('/mios', permitir('cliente'), ctrl.listarMios);
router.get('/', permitir('coordinador'), ctrl.listar);
router.get('/:id', permitir('cliente', 'coordinador'), ctrl.obtenerPorId);
router.post('/', permitir('cliente'), validar(pagoValidator.cargar), ctrl.cargar);
router.put(
  '/:id/reenviar',
  permitir('cliente'),
  validar(pagoValidator.reenviar),
  ctrl.reenviar
);
router.patch(
  '/:id/validar',
  permitir('coordinador'),
  validar(pagoValidator.validar),
  ctrl.validar
);

export default router;
