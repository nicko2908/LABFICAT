/**
 * Reglas de negocio de la solicitud:
 *  - Una sola solicitud activa por cliente.
 *  - El cliente puede desistir en estados tempranos.
 */
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

import app from '../../src/app.js';
import { firmar } from '../../src/utils/jwt.js';
import { ESTADO_SOLICITUD } from '../../src/config/constants.js';
import Rol from '../../src/models/seguridad/Rol.js';
import Usuario from '../../src/models/seguridad/Usuario.js';
import Cliente from '../../src/models/clientes/Cliente.js';
import TipologiaPoblacional from '../../src/models/clientes/TipologiaPoblacional.js';
import Analisis from '../../src/models/laboratorio/Analisis.js';
import Solicitud from '../../src/models/servicios/Solicitud.js';
import HistorialEstadoSolicitud from '../../src/models/servicios/HistorialEstadoSolicitud.js';

let replSet;
let server;
let base;
let secuencia = 0;
let rolCliente;
let tipologia;
let analisis;

function siguiente() {
  secuencia += 1;
  return secuencia;
}

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri('labficat_test_reglas_solicitud'));

  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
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
    Analisis.deleteMany({}),
    Solicitud.deleteMany({}),
    HistorialEstadoSolicitud.deleteMany({}),
  ]);

  rolCliente = await Rol.create({ nombre: 'cliente' });
  tipologia = await TipologiaPoblacional.create({
    nombre: 'Persona natural',
    codigo: 'PERSONA_NATURAL',
    es_interno: false,
    activo: true,
  });
  analisis = await Analisis.create({
    nombre: 'Analisis de reglas',
    tarifa_externo: 1000,
    activo: true,
  });
});

async function crearCliente() {
  const n = siguiente();
  const usuario = await Usuario.create({
    rol: rolCliente._id,
    nombres: 'Cliente',
    apellidos: 'Prueba',
    tipo_documento: 'CC',
    numero_documento: String(500000000 + n),
    correo: `reglas${n}@test.local`,
  });
  const cliente = await Cliente.create({
    usuario: usuario._id,
    tipologia: tipologia._id,
    tipo_cliente: 'EXTERNO',
    acepta_tratamiento_datos: true,
    nit: null,
  });
  return {
    usuario,
    cliente,
    token: firmar({ sub: String(usuario._id), rol: 'cliente' }),
  };
}

async function pedir(ruta, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${ruta}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function crearSolicitudHttp(token) {
  return pedir('/solicitudes', {
    method: 'POST',
    token,
    body: { analisis: [String(analisis._id)] },
  });
}

test('un cliente no puede tener dos solicitudes activas', async () => {
  const cliente = await crearCliente();

  const primera = await crearSolicitudHttp(cliente.token);
  assert.equal(primera.status, 201);
  assert.equal(primera.json.datos.estado, ESTADO_SOLICITUD.REGISTRADA);

  const segunda = await crearSolicitudHttp(cliente.token);
  assert.equal(segunda.status, 409);
  assert.equal(segunda.json.detalles.solicitud, primera.json.datos._id);
  assert.equal(
    segunda.json.detalles.codigo_solicitud,
    primera.json.datos.codigo_solicitud
  );
});

test('desistir libera al cliente y registra el historial', async () => {
  const cliente = await crearCliente();

  const primera = await crearSolicitudHttp(cliente.token);
  assert.equal(primera.status, 201);

  const desistida = await pedir(`/solicitudes/${primera.json.datos._id}/desistir`, {
    method: 'PATCH',
    token: cliente.token,
    body: { motivo: 'Ya no necesito el analisis' },
  });

  assert.equal(desistida.status, 200);
  assert.equal(desistida.json.datos.estado, ESTADO_SOLICITUD.DESISTIDA);
  assert.equal(
    desistida.json.datos.motivo_desistimiento,
    'Ya no necesito el analisis'
  );

  const historial = await HistorialEstadoSolicitud.find({
    solicitud: primera.json.datos._id,
  }).sort({ fecha_hora: 1 });

  assert.equal(historial.length, 2);
  assert.equal(historial[1].estado, ESTADO_SOLICITUD.DESISTIDA);

  const segunda = await crearSolicitudHttp(cliente.token);
  assert.equal(segunda.status, 201);
});

test('desistir exige motivo y solo el propietario puede hacerlo', async () => {
  const cliente = await crearCliente();
  const otro = await crearCliente();

  const solicitud = await crearSolicitudHttp(cliente.token);
  assert.equal(solicitud.status, 201);

  const sinMotivo = await pedir(`/solicitudes/${solicitud.json.datos._id}/desistir`, {
    method: 'PATCH',
    token: cliente.token,
    body: {},
  });
  assert.equal(sinMotivo.status, 400);
  assert.ok(
    (sinMotivo.json.detalles || []).some((detalle) => detalle.campo === 'motivo')
  );

  const ajeno = await pedir(`/solicitudes/${solicitud.json.datos._id}/desistir`, {
    method: 'PATCH',
    token: otro.token,
    body: { motivo: 'No es mia' },
  });
  assert.equal(ajeno.status, 403);

  const sigueActiva = await Solicitud.findById(solicitud.json.datos._id);
  assert.equal(sigueActiva.estado, ESTADO_SOLICITUD.REGISTRADA);
});

test('no se puede desistir cuando la solicitud ya esta en analisis', async () => {
  const cliente = await crearCliente();
  const solicitud = await crearSolicitudHttp(cliente.token);

  await Solicitud.findByIdAndUpdate(solicitud.json.datos._id, {
    $set: { estado: ESTADO_SOLICITUD.EN_ANALISIS },
  });

  const res = await pedir(`/solicitudes/${solicitud.json.datos._id}/desistir`, {
    method: 'PATCH',
    token: cliente.token,
    body: { motivo: 'Tarde' },
  });

  assert.equal(res.status, 409);
  const recargada = await Solicitud.findById(solicitud.json.datos._id);
  assert.equal(recargada.estado, ESTADO_SOLICITUD.EN_ANALISIS);
});
