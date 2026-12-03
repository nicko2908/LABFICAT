/**
 * Rutas del modulo: muestras (capa de enrutado).
 * RF-09 / RF-10 / RF-11 / RF-22.
 *
 * - Lectura: coordinador, analista y cliente propietario.
 * - Recepcion, edicion, priorizacion y rotulo: solo coordinador.
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import { permitir } from '../middlewares/role.middleware.js';
import validar from '../middlewares/validate.middleware.js';
import ctrl from '../controllers/muestras.controller.js';
import muestraValidator from '../validators/muestra.validator.js';

const router = Router();

router.use(autenticar);

router.get('/mias', permitir('cliente'), ctrl.listarMias);
router.get('/', permitir('coordinador', 'analista'), ctrl.listar);
router.get('/:id/acta-recepcion', permitir('cliente', 'coordinador', 'analista'), ctrl.exportarActa);
router.get('/:id/rotulo', permitir('cliente', 'coordinador', 'analista'), ctrl.descargarRotulo);
router.get('/:id', permitir('cliente', 'coordinador', 'analista'), ctrl.obtenerPorId);
router.post(
  '/',
  permitir('coordinador'),
  validar(muestraValidator.crear),
  ctrl.crear
);
router.put(
  '/:id',
  permitir('coordinador'),
  validar(muestraValidator.actualizar),
  ctrl.actualizar
);
router.patch(
  '/:id/prioridad',
  permitir('coordinador'),
  validar(muestraValidator.cambiarPrioridad),
  ctrl.cambiarPrioridad
);
router.post('/:id/rotulo', permitir('coordinador'), ctrl.generarRotulo);

export default router;
