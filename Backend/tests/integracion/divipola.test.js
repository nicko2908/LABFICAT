/**
 * Pruebas de integracion del catalogo DIVIPOLA y de la ubicacion DANE
 * en registro de clientes y recepcion de muestras.
 */
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

import app from '../../src/app.js';
import { ESTADO_RECEPCION_MUESTRA } from '../../src/config/constants.js';
import { sembrarDivipola } from '../../src/seeds/divipola.js';
import { resolverUbicacion } from '../../src/utils/ubicacion.js';
import { crearSolicitud } from '../../src/services/solicitud.service.js';
import {
  crearCotizacion,
  decidirCotizacion,
} from '../../src/services/cotizacion.service.js';
import { crearMuestra } from '../../src/services/muestra.service.js';
import Rol from '../../src/models/seguridad/Rol.js';
import Usuario from '../../src/models/seguridad/Usuario.js';
import Cliente from '../../src/models/clientes/Cliente.js';
import TipologiaPoblacional from '../../src/models/clientes/TipologiaPoblacional.js';
import Departamento from '../../src/models/clientes/Departamento.js';
import Municipio from '../../src/models/clientes/Municipio.js';
import Parametro from '../../src/models/laboratorio/Parametro.js';
import TipoMuestra from '../../src/models/laboratorio/TipoMuestra.js';
import Analisis from '../../src/models/laboratorio/Analisis.js';
import Muestra from '../../src/models/laboratorio/Muestra.js';
import Solicitud from '../../src/models/servicios/Solicitud.js';
import Cotizacion from '../../src/models/servicios/Cotizacion.js';
import HistorialEstadoSolicitud from '../../src/models/servicios/HistorialEstadoSolicitud.js';

let replSet;
let server;
let base;
let secuencia = 0;
let rolCliente;
let tipologiaExterna;
let tipologiaInterna;

function siguiente() {
  secuencia += 1;
  return secuencia;
}

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri('labficat_test_divipola'));

  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;

  await sembrarDivipola();
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  }
  if (replSet) await replSet.stop();
});

beforeEach(async () => {
  await Promise.all([
    Usuario.deleteMany({}),
    Cliente.deleteMany({}),
    Rol.deleteMany({}),
    TipologiaPoblacional.deleteMany({}),
    Parametro.deleteMany({}),
    TipoMuestra.deleteMany({}),
    Analisis.deleteMany({}),
    Muestra.deleteMany({}),
    Solicitud.deleteMany({}),
    Cotizacion.deleteMany({}),
    HistorialEstadoSolicitud.deleteMany({}),
  ]);

  rolCliente = await Rol.create({ nombre: 'cliente' });
  tipologiaExterna = await TipologiaPoblacional.create({
    nombre: 'Persona natural',
    codigo: 'PERSONA_NATURAL',
    es_interno: false,
  });
  tipologiaInterna = await TipologiaPoblacional.create({
    nombre: 'Aprendices SENA',
    codigo: 'APRENDICES_SENA',
    es_interno: true,
  });
});

async function pedir(ruta, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${ruta}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

function datosRegistro(extra = {}) {
  return {
    nombres: 'Ana',
    apellidos: 'Perez',
    tipo_documento: 'CC',
    numero_documento: String(100000000 + siguiente()),
    correo: `ubicacion${siguiente()}@test.local`,
    contrasena: 'Labficat123*',
    tipologia: String(tipologiaExterna._id),
    departamento_codigo: '68',
    municipio_codigo: '68001',
    acepta_tratamiento_datos: true,
    ...extra,
  };
}

async function crearEscenarioInterno() {
  const usuario = await Usuario.create({
    rol: rolCliente._id,
    nombres: 'Cliente',
    apellidos: 'Interno',
    tipo_documento: 'CC',
    numero_documento: String(200000000 + siguiente()),
    correo: `interno${siguiente()}@test.local`,
  });

  const cliente = await Cliente.create({
    usuario: usuario._id,
    tipologia: tipologiaInterna._id,
    tipo_cliente: 'INTERNO',
    acepta_tratamiento_datos: true,
  });

  const parametro = await Parametro.create({
    nombre: `Parametro ${siguiente()}`,
    unidad_medida: 'mg/L',
  });
  const tipoMuestra = await TipoMuestra.create({
    nombre: `Tipo ${siguiente()}`,
    estado_fisico: 'LIQUIDO',
  });
  const analisis = await Analisis.create({
    nombre: `Analisis ${siguiente()}`,
    tarifa_externo: 1000,
    cantidad_minima: 300,
    unidad_cantidad: 'ml',
    parametros: [parametro._id],
    tipos_muestra: [tipoMuestra._id],
    activo: true,
  });

  const solicitud = await crearSolicitud({
    clienteId: cliente._id,
    analisis: [analisis._id],
    usuarioId: usuario._id,
  });

  const cotizacion = await crearCotizacion({
    solicitudId: solicitud._id,
    detalle: [{ analisis: analisis._id }],
    usuarioId: usuario._id,
  });

  await decidirCotizacion({
    cotizacionId: cotizacion._id,
    decision: 'ACEPTADA',
    firma: { ruta: 'firmas/test.png', hash: 'hash-test' },
    usuarioId: usuario._id,
  });

  return {
    usuario,
    cliente,
    tipoMuestra,
    analisis,
    solicitud: await Solicitud.findById(solicitud._id),
  };
}

test('el catalogo publico devuelve los 33 departamentos y sus municipios', async () => {
  const departamentos = await pedir('/catalogos/departamentos');
  assert.equal(departamentos.status, 200);
  assert.equal(departamentos.json.datos.length, 33);

  const santander = departamentos.json.datos.find(
    (departamento) => departamento.codigo === '68'
  );
  assert.equal(santander.nombre, 'Santander');
  assert.equal(santander._id, undefined);

  const municipios = await pedir('/catalogos/departamentos/68/municipios');
  assert.equal(municipios.status, 200);
  assert.equal(municipios.json.datos.length, 87);
  assert.ok(
    municipios.json.datos.some(
      (municipio) => municipio.codigo === '68001' && municipio.nombre === 'Bucaramanga'
    )
  );
  assert.ok(
    municipios.json.datos.every((municipio) => municipio.codigo.startsWith('68'))
  );
});

test('el catalogo rechaza codigos invalidos o inexistentes', async () => {
  const invalido = await pedir('/catalogos/departamentos/6/municipios');
  assert.equal(invalido.status, 400);

  const inexistente = await pedir('/catalogos/departamentos/00/municipios');
  assert.equal(inexistente.status, 404);
});

test('resolverUbicacion valida la pareja y deriva los nombres', async () => {
  const ubicacion = await resolverUbicacion({
    departamentoCodigo: '68',
    municipioCodigo: '68001',
  });

  assert.equal(ubicacion.departamento_codigo, '68');
  assert.equal(ubicacion.municipio_codigo, '68001');
  assert.equal(ubicacion.departamento, 'Santander');
  assert.equal(ubicacion.municipio, 'Bucaramanga');

  await assert.rejects(
    () =>
      resolverUbicacion({
        departamentoCodigo: '68',
        municipioCodigo: '11001',
      }),
    (err) => err.status === 400 && /no pertenece/i.test(err.message)
  );

  await assert.rejects(
    () => resolverUbicacion({ departamentoCodigo: '68' }),
    (err) => err.status === 400 && /juntos/i.test(err.message)
  );
});

test('el registro guarda codigos y nombres derivados del catalogo', async () => {
  const res = await pedir('/auth/registro', {
    method: 'POST',
    body: datosRegistro(),
  });

  assert.equal(res.status, 201);
  assert.equal(res.json.datos.cliente.departamento_codigo, '68');
  assert.equal(res.json.datos.cliente.municipio_codigo, '68001');
  assert.equal(res.json.datos.cliente.departamento, 'Santander');
  assert.equal(res.json.datos.cliente.ciudad, 'Bucaramanga');
});

test('el registro rechaza un municipio de otro departamento y codigos incompletos', async () => {
  const cruzado = await pedir('/auth/registro', {
    method: 'POST',
    body: datosRegistro({ municipio_codigo: '11001' }),
  });
  assert.equal(cruzado.status, 400);
  assert.match(cruzado.json.mensaje, /no pertenece/i);

  const incompleto = await pedir('/auth/registro', {
    method: 'POST',
    body: datosRegistro({ municipio_codigo: undefined }),
  });
  assert.equal(incompleto.status, 400);
  assert.ok(
    (incompleto.json.detalles || []).some(
      (detalle) => detalle.campo === 'municipio_codigo'
    )
  );
});

test('la recepcion de muestra guarda departamento y municipio de recoleccion', async () => {
  const escenario = await crearEscenarioInterno();

  const muestra = await crearMuestra({
    solicitudId: escenario.solicitud._id,
    tipoMuestraId: escenario.tipoMuestra._id,
    usuarioId: escenario.usuario._id,
    unidadMedida: 'ml',
    fechaRecepcion: new Date(),
    estadoRecepcion: ESTADO_RECEPCION_MUESTRA.ACEPTADA,
    cantidadRecibida: 300,
    departamentoCodigo: '68',
    municipioCodigo: '68001',
  });

  assert.equal(muestra.departamento_codigo, '68');
  assert.equal(muestra.municipio_codigo, '68001');
  assert.equal(muestra.departamento_recoleccion, 'Santander');
  assert.equal(muestra.municipio_recoleccion, 'Bucaramanga');
});

test('la recepcion de muestra rechaza un municipio de otro departamento', async () => {
  const escenario = await crearEscenarioInterno();

  await assert.rejects(
    () =>
      crearMuestra({
        solicitudId: escenario.solicitud._id,
        tipoMuestraId: escenario.tipoMuestra._id,
        usuarioId: escenario.usuario._id,
        unidadMedida: 'ml',
        fechaRecepcion: new Date(),
        estadoRecepcion: ESTADO_RECEPCION_MUESTRA.ACEPTADA,
        cantidadRecibida: 300,
        departamentoCodigo: '68',
        municipioCodigo: '11001',
      }),
    (err) => err.status === 400 && /no pertenece/i.test(err.message)
  );
});
