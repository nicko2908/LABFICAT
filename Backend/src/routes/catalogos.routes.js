/**
 * Rutas del modulo: catalogos (capa de enrutado).
 * Catalogo administrable: tipologias, tipos de muestra, parametros, etapas,
 * analisis y configuracion del sistema.
 *
 * - Lecturas: requieren sesion (cualquier rol).
 *   Excepcion: GET /tipologias es publico para el desplegable del registro (RF-01).
 * - Escrituras (crear/editar/estado) y configuracion: solo coordinador.
 */
import { Router } from 'express';
import autenticar from '../middlewares/auth.middleware.js';
import { permitir } from '../middlewares/role.middleware.js';
import validar from '../middlewares/validate.middleware.js';
import ctrl from '../controllers/catalogos.controller.js';
import catalogoValidator from '../validators/catalogo.validator.js';

const router = Router();

// ---------------------------------------------------------------------------
// Tipologias poblacionales — RF-01 / RF-21
// ---------------------------------------------------------------------------
// Publico: el formulario de registro (RF-01) necesita la lista antes de autenticarse.
router.get('/tipologias', ctrl.listarTipologias);

// ---------------------------------------------------------------------------
// DIVIPOLA - departamentos y municipios (publico para el registro)
// ---------------------------------------------------------------------------
router.get('/departamentos', ctrl.listarDepartamentos);
router.get('/departamentos/:codigo/municipios', ctrl.listarMunicipiosPorDepartamento);
router.post(
  '/tipologias',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.tipologiaCrear),
  ctrl.crearTipologia
);
router.put(
  '/tipologias/:id',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.tipologiaActualizar),
  ctrl.actualizarTipologia
);
router.patch(
  '/tipologias/:id/estado',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.estado),
  ctrl.cambiarEstadoTipologia
);

// ---------------------------------------------------------------------------
// Tipos de muestra — laboratorio
// ---------------------------------------------------------------------------
router.get('/tipos-muestra', autenticar, ctrl.listarTiposMuestra);
router.post(
  '/tipos-muestra',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.tipoMuestraCrear),
  ctrl.crearTipoMuestra
);
router.put(
  '/tipos-muestra/:id',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.tipoMuestraActualizar),
  ctrl.actualizarTipoMuestra
);
router.patch(
  '/tipos-muestra/:id/estado',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.estado),
  ctrl.cambiarEstadoTipoMuestra
);

// ---------------------------------------------------------------------------
// Parametros — laboratorio
// ---------------------------------------------------------------------------
router.get('/parametros', autenticar, ctrl.listarParametros);
router.post(
  '/parametros',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.parametroCrear),
  ctrl.crearParametro
);
router.put(
  '/parametros/:id',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.parametroActualizar),
  ctrl.actualizarParametro
);
router.patch(
  '/parametros/:id/estado',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.estado),
  ctrl.cambiarEstadoParametro
);

// ---------------------------------------------------------------------------
// Etapas de proceso — trazabilidad
// ---------------------------------------------------------------------------
router.get('/etapas', autenticar, ctrl.listarEtapas);
router.post(
  '/etapas',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.etapaCrear),
  ctrl.crearEtapa
);
router.put(
  '/etapas/:id',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.etapaActualizar),
  ctrl.actualizarEtapa
);
router.patch(
  '/etapas/:id/estado',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.estado),
  ctrl.cambiarEstadoEtapa
);

// ---------------------------------------------------------------------------
// Analisis — RF-25
// ---------------------------------------------------------------------------
router.get('/analisis', autenticar, ctrl.listarAnalisis);
router.get('/analisis/:id', autenticar, ctrl.obtenerAnalisisPorId);
router.post(
  '/analisis',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.analisisCrear),
  ctrl.crearAnalisis
);
router.put(
  '/analisis/:id',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.analisisActualizar),
  ctrl.actualizarAnalisis
);
router.patch(
  '/analisis/:id/estado',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.estado),
  ctrl.cambiarEstadoAnalisis
);

// ---------------------------------------------------------------------------
// Configuracion del sistema — RF-24 (solo coordinador)
// ---------------------------------------------------------------------------
router.get('/configuracion', autenticar, permitir('coordinador'), ctrl.listarConfiguracion);
router.get('/configuracion/:clave', autenticar, permitir('coordinador'), ctrl.obtenerConfiguracionPorClave);
router.put(
  '/configuracion/:clave',
  autenticar,
  permitir('coordinador'),
  validar(catalogoValidator.configuracion),
  ctrl.actualizarConfiguracion
);

export default router;
