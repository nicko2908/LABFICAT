/**
 * Rutas del modulo: usuarios.
 *
 * Solo el rol administrador puede listar, crear, editar, activar/desactivar,
 * cambiar el rol o resetear la contrasena de usuarios del personal.
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import { permitir } from '../middlewares/role.middleware.js';
import validar from '../middlewares/validate.middleware.js';
import ctrl from '../controllers/usuarios.controller.js';
import usuarioValidator from '../validators/usuario.validator.js';

const router = Router();

router.use(autenticar, permitir('administrador'));

router.get('/', ctrl.listar);
router.get('/:id', ctrl.obtenerPorId);
router.post('/', validar(usuarioValidator.crear), ctrl.crear);
router.patch('/:id', validar(usuarioValidator.actualizar), ctrl.actualizar);
router.patch(
  '/:id/estado',
  validar(usuarioValidator.cambiarEstado),
  ctrl.cambiarEstado
);
router.patch(
  '/:id/rol',
  validar(usuarioValidator.cambiarRol),
  ctrl.cambiarRol
);
router.patch(
  '/:id/contrasena',
  validar(usuarioValidator.resetContrasena),
  ctrl.resetContrasena
);

export default router;
