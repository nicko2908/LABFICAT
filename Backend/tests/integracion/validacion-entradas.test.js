/**
 * Pruebas de integracion de la capa de validacion HTTP (Fase 1).
 *
 * Verifican que los endpoints rechacen cuerpos vacios o mal formados con 400
 * y detalles por campo, sin llegar a los services.
 */
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

import app from '../../src/app.js';
import { firmar } from '../../src/utils/jwt.js';
import Rol from '../../src/models/seguridad/Rol.js';
import Usuario from '../../src/models/seguridad/Usuario.js';

let replSet;
let server;
let base;
let tokenCoord;
let tokenCliente;

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri('labficat_test_validacion'));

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
  await Promise.all([Usuario.deleteMany({}), Rol.deleteMany({})]);

  const rolCoord = await Rol.create({ nombre: 'coordinador' });
  const rolCliente = await Rol.create({ nombre: 'cliente' });

  const coordinador = await Usuario.create({
    rol: rolCoord._id,
    nombres: 'Coordinador',
    apellidos: 'Prueba',
    tipo_documento: 'CC',
    numero_documento: '900000001',
    correo: 'coordinador@test.local',
  });

  const cliente = await Usuario.create({
    rol: rolCliente._id,
    nombres: 'Cliente',
    apellidos: 'Prueba',
    tipo_documento: 'CC',
    numero_documento: '900000002',
    correo: 'cliente@test.local',
  });

  tokenCoord = firmar({ sub: String(coordinador._id), rol: 'coordinador' });
  tokenCliente = firmar({ sub: String(cliente._id), rol: 'cliente' });
});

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

function campos(res) {
  return (res.json?.detalles || []).map((detalle) => detalle.campo);
}

test('registro y login rechazan campos vacios con detalles', async () => {
  const registro = await pedir('/auth/registro', {
    method: 'POST',
    body: {
      nombres: '   ',
      apellidos: 'Perez',
      tipo_documento: 'CC',
      numero_documento: '12345678',
      correo: 'ana@test.local',
      contrasena: 'Labficat123*',
      tipologia: '507f1f77bcf86cd799439011',
      acepta_tratamiento_datos: true,
    },
  });
  assert.equal(registro.status, 400);
  assert.ok(campos(registro).includes('nombres'));

  const login = await pedir('/auth/login', { method: 'POST', body: {} });
  assert.equal(login.status, 400);
  assert.deepEqual(campos(login), ['correo', 'contrasena']);
});

test('cambio de contrasena exige la nueva con longitud minima', async () => {
  const res = await pedir('/auth/contrasena', {
    method: 'PATCH',
    token: tokenCliente,
    body: { actual: 'x', nueva: 'corta' },
  });

  assert.equal(res.status, 400);
  assert.deepEqual(campos(res), ['nueva']);
});

test('clientes rechaza identidad incompleta y actualizacion vacia', async () => {
  const crear = await pedir('/clientes', {
    method: 'POST',
    token: tokenCoord,
    body: {
      nombres: 'Carlos',
      apellidos: '   ',
      tipo_documento: 'CC',
      numero_documento: '200000001',
      correo: 'carlos@test.local',
    },
  });
  assert.equal(crear.status, 400);
  assert.ok(campos(crear).includes('apellidos'));

  const actualizar = await pedir('/clientes/507f1f77bcf86cd799439011', {
    method: 'PUT',
    token: tokenCoord,
    body: {},
  });
  assert.equal(actualizar.status, 400);
  assert.ok(campos(actualizar).includes('telefono'));
});

test('solicitudes exige analisis no vacio y ids validos', async () => {
  const vacio = await pedir('/solicitudes', {
    method: 'POST',
    token: tokenCliente,
    body: { analisis: [] },
  });
  assert.equal(vacio.status, 400);
  assert.ok(campos(vacio).includes('analisis'));

  const invalido = await pedir('/solicitudes', {
    method: 'POST',
    token: tokenCliente,
    body: { analisis: ['no-es-id'] },
  });
  assert.equal(invalido.status, 400);
  assert.ok(campos(invalido).includes('analisis[0]'));
});

test('cupones y pagos rechazan identificadores vacios', async () => {
  const cupon = await pedir('/cupones', {
    method: 'POST',
    token: tokenCoord,
    body: { cotizacion: '' },
  });
  assert.equal(cupon.status, 400);
  assert.ok(campos(cupon).includes('cotizacion'));

  const pago = await pedir('/pagos', {
    method: 'POST',
    token: tokenCliente,
    body: { cupon: 'no-es-id' },
  });
  assert.equal(pago.status, 400);
  assert.ok(campos(pago).includes('cupon'));

  const validar = await pedir('/pagos/507f1f77bcf86cd799439011/validar', {
    method: 'PATCH',
    token: tokenCoord,
    body: { decision: 'OTRO' },
  });
  assert.equal(validar.status, 400);
  assert.ok(campos(validar).includes('decision'));
});

test('muestras valida recepcion, prioridad y actualizacion', async () => {
  const crear = await pedir('/muestras', {
    method: 'POST',
    token: tokenCoord,
    body: {},
  });
  assert.equal(crear.status, 400);
  const faltantes = campos(crear);
  assert.ok(faltantes.includes('solicitud'));
  assert.ok(faltantes.includes('tipo_muestra'));
  assert.ok(faltantes.includes('fecha_recepcion'));
  assert.ok(faltantes.includes('estado_recepcion'));

  const prioridad = await pedir(
    '/muestras/507f1f77bcf86cd799439011/prioridad',
    {
      method: 'PATCH',
      token: tokenCoord,
      body: { nivel: 99, motivo: '' },
    }
  );
  assert.equal(prioridad.status, 400);
  assert.ok(campos(prioridad).includes('nivel'));
  assert.ok(campos(prioridad).includes('motivo'));

  const actualizar = await pedir('/muestras/507f1f77bcf86cd799439011', {
    method: 'PUT',
    token: tokenCoord,
    body: {},
  });
  assert.equal(actualizar.status, 400);
  assert.ok(campos(actualizar).includes('nombre'));
});
