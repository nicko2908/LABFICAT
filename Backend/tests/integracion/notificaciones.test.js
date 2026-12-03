/**
 * Pruebas del modulo de notificaciones.
 */
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

import app from '../../src/app.js';
import { firmar } from '../../src/utils/jwt.js';
import { TIPO_NOTIFICACION } from '../../src/config/constants.js';
import Rol from '../../src/models/seguridad/Rol.js';
import Usuario from '../../src/models/seguridad/Usuario.js';
import Cliente from '../../src/models/clientes/Cliente.js';
import TipologiaPoblacional from '../../src/models/clientes/TipologiaPoblacional.js';
import Solicitud from '../../src/models/servicios/Solicitud.js';
import Notificacion from '../../src/models/sistema/Notificacion.js';
import {
  crearYEnviar,
  notificarClienteSolicitud,
  notificarCoordinadores,
} from '../../src/services/notificacion.service.js';

let replSet;
let server;
let base;
let secuencia = 0;
let roles;
let clienteDoc;
let clienteUser;
let coordinador;
let administrador;
let solicitud;

function siguiente() {
  secuencia += 1;
  return secuencia;
}

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri('labficat_test_notificaciones'));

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
    Notificacion.deleteMany({}),
    Usuario.deleteMany({}),
    Cliente.deleteMany({}),
    Rol.deleteMany({}),
    TipologiaPoblacional.deleteMany({}),
    Solicitud.deleteMany({}),
  ]);

  roles = {};
  for (const nombre of ['cliente', 'coordinador', 'administrador']) {
    roles[nombre] = await Rol.create({ nombre });
  }

  clienteUser = await Usuario.create({
    rol: roles.cliente._id,
    nombres: 'Cliente',
    apellidos: 'Notificaciones',
    tipo_documento: 'CC',
    numero_documento: String(300000000 + siguiente()),
    correo: `noti.cliente${siguiente()}@test.local`,
  });

  const tipologia = await TipologiaPoblacional.create({
    nombre: 'Persona natural',
    codigo: 'PERSONA_NATURAL',
    es_interno: false,
    activo: true,
  });

  clienteDoc = await Cliente.create({
    usuario: clienteUser._id,
    tipologia: tipologia._id,
    tipo_cliente: 'EXTERNO',
    acepta_tratamiento_datos: true,
    nit: null,
  });

  solicitud = await Solicitud.create({
    cliente: clienteDoc._id,
    estado: 'Registrada',
    descripcion_inicial: 'Notificaciones',
  });

  coordinador = await Usuario.create({
    rol: roles.coordinador._id,
    nombres: 'Coordinador',
    apellidos: 'Notificaciones',
    tipo_documento: 'CC',
    numero_documento: String(310000000 + siguiente()),
    correo: `noti.coord${siguiente()}@test.local`,
  });

  administrador = await Usuario.create({
    rol: roles.administrador._id,
    nombres: 'Administrador',
    apellidos: 'Notificaciones',
    tipo_documento: 'CC',
    numero_documento: String(320000000 + siguiente()),
    correo: `noti.admin${siguiente()}@test.local`,
  });
});

function tokenPara(usuario, rol) {
  return firmar({ sub: String(usuario._id), rol });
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

test('crearYEnviar guarda la notificacion y el usuario la consulta por HTTP', async () => {
  const creada = await crearYEnviar({
    usuario: clienteUser._id,
    tipo: TIPO_NOTIFICACION.SOLICITUD,
    titulo: 'Solicitud creada',
    mensaje: 'Su solicitud fue registrada',
    referencia: { modelo: 'Solicitud', id: solicitud._id },
  });
  assert.ok(creada);
  assert.equal(creada.leida, false);

  const token = tokenPara(clienteUser, 'cliente');

  const listado = await pedir('/notificaciones', { token });
  assert.equal(listado.status, 200);
  assert.equal(listado.json.datos.total, 1);
  assert.equal(listado.json.datos.items[0].titulo, 'Solicitud creada');

  const resumen = await pedir('/notificaciones/resumen', { token });
  assert.equal(resumen.status, 200);
  assert.equal(resumen.json.datos.no_leidas, 1);
  assert.equal(resumen.json.datos.items.length, 1);

  const leida = await pedir(`/notificaciones/${creada._id}/leida`, {
    method: 'PATCH',
    token,
  });
  assert.equal(leida.status, 200);
  assert.equal(leida.json.datos.leida, true);

  const resumen2 = await pedir('/notificaciones/resumen', { token });
  assert.equal(resumen2.json.datos.no_leidas, 0);
});

test('leer-todas marca solo las notificaciones del usuario', async () => {
  await crearYEnviar({
    usuario: clienteUser._id,
    titulo: 'Uno',
    mensaje: 'Mensaje uno',
  });
  await crearYEnviar({
    usuario: clienteUser._id,
    titulo: 'Dos',
    mensaje: 'Mensaje dos',
  });
  await crearYEnviar({
    usuario: coordinador._id,
    titulo: 'Ajena',
    mensaje: 'No debe marcarse',
  });

  const token = tokenPara(clienteUser, 'cliente');
  const res = await pedir('/notificaciones/leer-todas', {
    method: 'PATCH',
    token,
  });

  assert.equal(res.status, 200);
  assert.equal(res.json.datos.actualizadas, 2);
  assert.equal(await Notificacion.countDocuments({ leida: false }), 1);
});

test('un usuario no puede marcar como leida una notificacion ajena', async () => {
  const ajena = await crearYEnviar({
    usuario: coordinador._id,
    titulo: 'Ajena',
    mensaje: 'Privada',
  });

  const token = tokenPara(clienteUser, 'cliente');
  const res = await pedir(`/notificaciones/${ajena._id}/leida`, {
    method: 'PATCH',
    token,
  });

  assert.equal(res.status, 404);
});

test('notificarClienteSolicitud resuelve el usuario del cliente', async () => {
  await notificarClienteSolicitud(solicitud._id, {
    tipo: TIPO_NOTIFICACION.SOLICITUD,
    titulo: 'Estado actualizado',
    mensaje: 'Su solicitud cambio de estado',
  });

  const notificaciones = await Notificacion.find({ usuario: clienteUser._id });
  assert.equal(notificaciones.length, 1);
  assert.equal(notificaciones[0].titulo, 'Estado actualizado');
});

test('notificarCoordinadores incluye coordinador y administrador activos', async () => {
  const creadas = await notificarCoordinadores({
    tipo: TIPO_NOTIFICACION.PAGO,
    titulo: 'Pago reportado',
    mensaje: 'Hay un pago pendiente',
  });

  assert.equal(creadas.length, 2);
  assert.equal(await Notificacion.countDocuments({}), 2);
  assert.equal(
    await Notificacion.countDocuments({ usuario: coordinador._id }),
    1
  );
  assert.equal(
    await Notificacion.countDocuments({ usuario: administrador._id }),
    1
  );
});
