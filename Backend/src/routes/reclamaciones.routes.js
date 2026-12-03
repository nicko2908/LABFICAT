/**
 * Rutas del modulo: reclamaciones (capa de enrutado).
 * RF-18.
 *
 * - El cliente registra la reclamacion y agrega evidencias.
 * - El coordinador consulta y gestiona el estado.
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import { permitir } from '../middlewares/role.middleware.js';
import validar from '../middlewares/validate.middleware.js';
import { subirEvidencias } from '../middlewares/upload.middleware.js';
import ctrl from '../controllers/reclamaciones.controller.js';
import reclamacionValidator from '../validators/reclamacion.validator.js';

const router = Router();

router.use(autenticar);

router.get('/mias', permitir('cliente'), ctrl.listarMias);
router.get('/', permitir('coordinador'), ctrl.listar);
router.get('/:id/evidencias/:evidenciaId', permitir('cliente', 'coordinador'), ctrl.descargarEvidencia);
router.get('/:id', permitir('cliente', 'coordinador'), ctrl.obtenerPorId);
router.post('/', permitir('cliente'), validar(reclamacionValidator.crear), ctrl.crear);
router.post('/:id/evidencias', permitir('cliente'), subirEvidencias, ctrl.agregarEvidencia);
router.patch(
  '/:id/estado',
  permitir('coordinador'),
  validar(reclamacionValidator.cambiarEstado),
  ctrl.cambiarEstado
);

export default router;
