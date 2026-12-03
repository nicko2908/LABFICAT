/**
 * Rutas del modulo: informes (capa de enrutado).
 * RF-15 / RF-16 / RF-17.
 *
 * - El coordinador genera, lista y registra el envio.
 * - El cliente consulta los suyos y descarga (bloqueado sin encuesta).
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import { permitir } from '../middlewares/role.middleware.js';
import validar from '../middlewares/validate.middleware.js';
import ctrl from '../controllers/informes.controller.js';
import informeValidator from '../validators/informe.validator.js';

const router = Router();

router.use(autenticar);

router.get('/mios', permitir('cliente'), ctrl.listarMios);
router.get('/', permitir('coordinador'), ctrl.listar);
router.get('/:id/pdf', permitir('cliente', 'coordinador'), ctrl.descargarPdf);
router.get('/:id', permitir('cliente', 'coordinador'), ctrl.obtenerPorId);
router.post('/', permitir('coordinador'), validar(informeValidator.generar), ctrl.generar);
router.patch('/:id/envio', permitir('coordinador'), ctrl.registrarEnvio);
router.patch('/:id/descarga', permitir('cliente'), ctrl.registrarDescarga);

export default router;
