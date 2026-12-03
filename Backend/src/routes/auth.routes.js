/**
 * Rutas del modulo: auth.
 * Registro y login son PUBLICOS; perfil y cambio de contrasena exigen sesion.
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import validar from '../middlewares/validate.middleware.js';
import {
  loginLimiter,
  recuperacionLimiter,
  registroLimiter,
} from '../middlewares/security.middleware.js';
import ctrl from '../controllers/auth.controller.js';
import recuperacionCtrl from '../controllers/auditoria.controller.js';
import authValidator from '../validators/auth.validator.js';

const router = Router();

// Publicas (RF-01 / RF-02 / RF-27)
router.post('/registro', registroLimiter, validar(authValidator.registro), ctrl.registrar);
router.post('/login', loginLimiter, validar(authValidator.login), ctrl.login);

// Recuperacion de contrasena (RF-27). Ruta canonica; /auditoria/recuperacion/*
// se conserva como alias para no romper el frontend actual.
router.post(
  '/recuperacion/solicitar',
  recuperacionLimiter,
  validar(authValidator.solicitarRecuperacion),
  recuperacionCtrl.solicitarRecuperacion
);
router.post(
  '/recuperacion/consumir',
  recuperacionLimiter,
  validar(authValidator.consumirRecuperacion),
  recuperacionCtrl.consumirRecuperacion
);

// Requieren sesion
router.get('/perfil', autenticar, ctrl.obtenerPerfil);
router.patch(
  '/contrasena',
  autenticar,
  validar(authValidator.cambioContrasena),
  ctrl.cambiarContrasena
);

export default router;
