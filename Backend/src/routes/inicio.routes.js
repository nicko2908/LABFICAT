/**
 * Rutas del modulo: inicio.
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import ctrl from '../controllers/inicio.controller.js';

const router = Router();

router.use(autenticar);
router.get('/', ctrl.inicio);

export default router;
