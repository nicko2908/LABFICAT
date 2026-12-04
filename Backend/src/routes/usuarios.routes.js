import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import { permitir } from '../middlewares/role.middleware.js';
import ctrl from '../controllers/usuarios.controller.js';

const router = Router();

router.post('/coordinadores', autenticar, permitir('coordinador'), ctrl.crearCoordinador);

export default router;
