import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import ctrl from '../controllers/notificaciones.controller.js';

const router = Router();
router.use(autenticar);
router.get('/mias', ctrl.listarMias);
router.get('/resumen', ctrl.obtenerResumen);
router.patch('/marcar-todas-leidas', ctrl.marcarTodasLeidas);
router.patch('/:id/leida', ctrl.marcarLeida);

export default router;
