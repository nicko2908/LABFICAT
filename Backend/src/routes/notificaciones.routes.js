/**
 * Rutas del modulo: notificaciones.
 *
 * Cada usuario ve solo sus propias notificaciones.
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import ctrl from '../controllers/notificaciones.controller.js';

const router = Router();

router.use(autenticar);

router.get('/', ctrl.listar);
router.get('/resumen', ctrl.resumen);
router.patch('/leer-todas', ctrl.marcarTodas);
router.patch('/:id/leida', ctrl.marcarLeida);

export default router;
