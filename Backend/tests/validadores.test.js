/**
 * Pruebas unitarias de los validadores de entrada (Fase 1).
 *
 * No tocan base de datos: solo verifican que la forma del cuerpo se rechace
 * con detalles por campo y que los cuerpos validos pasen sin errores.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { crearValidador, estaVacio, validarParUbicacion } from '../src/validators/comun.js';
import authValidator from '../src/validators/auth.validator.js';
import clienteValidator from '../src/validators/cliente.validator.js';
import solicitudValidator from '../src/validators/solicitud.validator.js';
import cuponValidator from '../src/validators/cupon.validator.js';
import pagoValidator from '../src/validators/pago.validator.js';
import muestraValidator from '../src/validators/muestra.validator.js';
import cotizacionValidator from '../src/validators/cotizacion.validator.js';
import ordenValidator from '../src/validators/orden.validator.js';
import informeValidator from '../src/validators/informe.validator.js';
import encuestaValidator from '../src/validators/encuesta.validator.js';
import reclamacionValidator from '../src/validators/reclamacion.validator.js';
import catalogoValidator from '../src/validators/catalogo.validator.js';

const ID = '507f1f77bcf86cd799439011';

function campos(detalles) {
  return detalles.map((detalle) => detalle.campo);
}

test('comun: distingue vacios reales y acepta opcionales ausentes', () => {
  assert.equal(estaVacio(undefined), true);
  assert.equal(estaVacio(null), true);
  assert.equal(estaVacio(''), true);
  assert.equal(estaVacio('   '), true);
  assert.equal(estaVacio('x'), false);
  assert.equal(estaVacio(0), false);

  const v = crearValidador();
  v.texto('nombre', '   ', { requerido: true });
  v.texto('ciudad', undefined, { requerido: false });
  assert.deepEqual(campos(v.resultado()), ['nombre']);
});

test('comun: valida correo, ObjectId, enum, arreglo y al menos uno', () => {
  const v = crearValidador();
  v.correo('correo', 'no-es-correo');
  v.idMongo('cliente', '123');
  v.enum('estado', 'OTRO', ['A', 'B']);
  v.arreglo('items', [], { min: 1 });
  v.alMenosUno(['a', 'b'], {});

  assert.deepEqual(campos(v.resultado()), [
    'correo',
    'cliente',
    'estado',
    'items',
    'a',
  ]);
});

test('comun: valida el par de codigos DANE de ubicacion', () => {
  const valido = crearValidador();
  validarParUbicacion(valido, {
    departamento_codigo: '68',
    municipio_codigo: '68001',
  });
  assert.deepEqual(valido.resultado(), []);

  const opcional = crearValidador();
  validarParUbicacion(opcional, {});
  assert.deepEqual(opcional.resultado(), []);

  const incompleto = crearValidador();
  validarParUbicacion(incompleto, { departamento_codigo: '68' });
  assert.ok(campos(incompleto.resultado()).includes('municipio_codigo'));

  const formato = crearValidador();
  validarParUbicacion(formato, {
    departamento_codigo: '6',
    municipio_codigo: '6801',
  });
  assert.deepEqual(campos(formato.resultado()), [
    'departamento_codigo',
    'municipio_codigo',
  ]);
});

test('auth.registro acepta un cuerpo completo y rechaza campos vacios', () => {
  const valido = {
    nombres: 'Ana',
    apellidos: 'Perez',
    tipo_documento: 'CC',
    numero_documento: '12345678',
    correo: 'ana@test.local',
    contrasena: 'Labficat123*',
    tipologia: ID,
    acepta_tratamiento_datos: true,
  };
  assert.deepEqual(authValidator.registro(valido), []);

  const detalles = authValidator.registro({
    ...valido,
    nombres: '   ',
    correo: 'ana',
    numero_documento: '12',
    contrasena: 'corta',
    acepta_tratamiento_datos: false,
  });
  const encontrados = campos(detalles);
  assert.ok(encontrados.includes('nombres'));
  assert.ok(encontrados.includes('correo'));
  assert.ok(encontrados.includes('numero_documento'));
  assert.ok(encontrados.includes('contrasena'));
  assert.ok(encontrados.includes('acepta_tratamiento_datos'));
});

test('auth.login y cambio de contrasena exigen campos', () => {
  assert.deepEqual(authValidator.login({ correo: 'a@b.co', contrasena: 'x' }), []);
  assert.deepEqual(campos(authValidator.login({})), ['correo', 'contrasena']);
  assert.deepEqual(
    campos(authValidator.cambioContrasena({ nueva: 'corta' })),
    ['actual', 'nueva']
  );
});

test('auth.consumirRecuperacion acepta codigo de 6 digitos y rechaza letras', () => {
  assert.deepEqual(
    authValidator.consumirRecuperacion({
      codigo: '123456',
      correo: 'ana@test.local',
      nueva: 'NuevaClave123*',
    }),
    []
  );

  assert.deepEqual(
    campos(
      authValidator.consumirRecuperacion({
        codigo: 'abc',
        nueva: 'NuevaClave123*',
      })
    ),
    ['codigo']
  );

  // El campo legado `token` se conserva para compatibilidad.
  assert.deepEqual(
    authValidator.consumirRecuperacion({
      token: 'token-recuperacion-test',
      nueva: 'NuevaClave123*',
    }),
    []
  );
});

test('cliente.crear exige datos de identidad y valida opcionales', () => {
  const valido = {
    nombres: 'Carlos',
    apellidos: 'Gomez',
    tipo_documento: 'CC',
    numero_documento: '200000001',
    correo: 'carlos@test.local',
  };
  assert.deepEqual(clienteValidator.crear(valido), []);

  const detalles = clienteValidator.crear({
    ...valido,
    nombres: '',
    tipo_documento: 'XX',
    telefono: '123',
    tipologia: 'no-es-id',
  });
  const encontrados = campos(detalles);
  assert.ok(encontrados.includes('nombres'));
  assert.ok(encontrados.includes('tipo_documento'));
  assert.ok(encontrados.includes('telefono'));
  assert.ok(encontrados.includes('tipologia'));
});

test('cliente.actualizar exige al menos un campo permitido', () => {
  assert.deepEqual(clienteValidator.actualizar({}), [
    { campo: 'telefono', mensaje: 'debe enviar al menos uno de: telefono, razon_social, nit, tipologia, direccion, ciudad, departamento, departamento_codigo, municipio_codigo, cargo, persona_contacto' },
  ]);
  assert.deepEqual(clienteValidator.actualizar({ ciudad: 'Medellin' }), []);
});

test('solicitud.crear deriva cliente del token y exige analisis', () => {
  const base = { descripcion_inicial: 'Analisis de agua' };

  assert.deepEqual(
    solicitudValidator.crear(
      { ...base, analisis: [ID] },
      { usuario: { rol: 'cliente' } }
    ),
    []
  );

  assert.deepEqual(
    campos(
      solicitudValidator.crear(
        { ...base, analisis: [ID] },
        { usuario: { rol: 'coordinador' } }
      )
    ),
    ['cliente']
  );

  assert.deepEqual(
    campos(
      solicitudValidator.crear(
        { ...base, analisis: [] },
        { usuario: { rol: 'cliente' } }
      )
    ),
    ['analisis']
  );
});

test('solicitud.cambiarEstado valida el enum y las longitudes', () => {
  assert.deepEqual(
    solicitudValidator.cambiarEstado({ estado: 'Aceptada', observacion: 'ok' }),
    []
  );
  assert.deepEqual(
    campos(solicitudValidator.cambiarEstado({ estado: 'NO_EXISTE' })),
    ['estado']
  );
});

test('cupon y pago validan identificadores y longitudes', () => {
  assert.deepEqual(cuponValidator.crear({ cotizacion: ID }), []);
  assert.deepEqual(campos(cuponValidator.crear({ cotizacion: '' })), ['cotizacion']);
  assert.deepEqual(campos(cuponValidator.generar({})), ['codigo_cupon']);
  assert.deepEqual(
    campos(cuponValidator.cambiarEstado({ estado: 'PENDIENTE' })),
    ['estado']
  );

  assert.deepEqual(pagoValidator.cargar({ cupon: ID }), []);
  assert.deepEqual(campos(pagoValidator.cargar({})), ['cupon']);
  assert.deepEqual(
    campos(pagoValidator.cargar({ cupon: ID, observaciones: 'x'.repeat(201) })),
    ['observaciones']
  );
  assert.deepEqual(
    campos(pagoValidator.validar({ decision: 'OTRO' })),
    ['decision']
  );
});

test('muestra.crear exige solicitud, tipo, fecha y estado', () => {
  assert.deepEqual(
    muestraValidator.crear({
      solicitud: ID,
      tipo_muestra: ID,
      fecha_recepcion: new Date().toISOString(),
      estado_recepcion: 'ACEPTADA',
    }),
    []
  );

  const encontrados = campos(muestraValidator.crear({}));
  assert.ok(encontrados.includes('solicitud'));
  assert.ok(encontrados.includes('tipo_muestra'));
  assert.ok(encontrados.includes('fecha_recepcion'));
  assert.ok(encontrados.includes('estado_recepcion'));
});

test('cotizacion valida estructura y decision', () => {
  assert.deepEqual(
    cotizacionValidator.crear({
      solicitud: ID,
      detalle: [{ analisis: ID }],
    }),
    []
  );
  assert.ok(campos(cotizacionValidator.crear({ solicitud: ID })).includes('items'));

  assert.deepEqual(
    campos(cotizacionValidator.decidir({ decision: 'ACEPTADA' })),
    ['firma_base64']
  );
  assert.deepEqual(
    campos(cotizacionValidator.decidir({ decision: 'RECHAZADA' })),
    ['motivo_rechazo']
  );
  assert.deepEqual(
    cotizacionValidator.decidir({
      decision: 'RECHAZADA',
      motivo_rechazo: 'Precio alto',
    }),
    []
  );
});

test('orden valida creacion, estado y resultados', () => {
  assert.deepEqual(
    ordenValidator.crear({ muestra: ID, analisis: ID }),
    []
  );
  assert.deepEqual(campos(ordenValidator.crear({})), ['muestra', 'analisis']);
  assert.deepEqual(
    campos(ordenValidator.cambiarEstado({ estado: 'OTRO' })),
    ['estado']
  );
  assert.deepEqual(
    ordenValidator.resultados({
      resultados: [{ parametro: ID, valor: 0 }],
    }),
    []
  );
  assert.ok(
    campos(
      ordenValidator.resultados({
        resultados: [{ parametro: 'no-id', valor: 'x' }],
      })
    ).includes('resultados[0].parametro')
  );
});

test('informe, encuesta y reclamacion validan sus cuerpos', () => {
  assert.deepEqual(campos(informeValidator.generar({})), ['muestra']);

  const encuestaValida = {
    solicitud: ID,
    satisfaccion_general: 5,
    tiempo_entrega: 4,
    atencion_personal: 5,
    claridad_informe: 4,
    recomendaria_servicio: true,
    comentarios: 'Bien',
  };
  assert.deepEqual(encuestaValidator.responder(encuestaValida), []);
  assert.ok(
    campos(
      encuestaValidator.responder({
        ...encuestaValida,
        satisfaccion_general: 9,
        recomendaria_servicio: 'si',
      })
    ).includes('satisfaccion_general')
  );

  assert.deepEqual(
    reclamacionValidator.crear({ solicitud: ID, motivo: 'Motivo' }),
    []
  );
  assert.deepEqual(
    campos(reclamacionValidator.crear({ solicitud: ID, motivo: '' })),
    ['motivo']
  );
  assert.ok(
    campos(
      reclamacionValidator.crear({
        solicitud: ID,
        motivo: 'Motivo',
        evidencias: [],
      })
    ).includes('evidencias')
  );
});

test('catalogo valida creacion y actualizacion parcial', () => {
  assert.deepEqual(catalogoValidator.tipologiaCrear({ nombre: 'Empresa' }), []);
  assert.deepEqual(
    campos(catalogoValidator.tipologiaCrear({ nombre: '' })),
    ['nombre']
  );
  assert.deepEqual(
    catalogoValidator.tipologiaActualizar({ descripcion: 'Nueva' }),
    []
  );

  assert.deepEqual(
    catalogoValidator.tipoMuestraCrear({
      nombre: 'Agua',
      estado_fisico: 'LIQUIDO',
    }),
    []
  );
  assert.deepEqual(
    catalogoValidator.tipoMuestraActualizar({ estado_fisico: 'SOLIDO' }),
    []
  );

  assert.deepEqual(
    catalogoValidator.analisisCrear({
      nombre: 'Humedad',
      tarifa_externo: 1000,
    }),
    []
  );
  assert.deepEqual(
    catalogoValidator.analisisActualizar({ tarifa_externo: 2000 }),
    []
  );
  assert.deepEqual(catalogoValidator.estado({ activo: false }), []);
  assert.deepEqual(catalogoValidator.configuracion({ valor: '5' }), []);
  assert.deepEqual(campos(catalogoValidator.configuracion({ valor: '' })), [
    'valor',
  ]);
});
