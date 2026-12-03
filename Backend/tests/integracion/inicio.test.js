/**
 * Pruebas del inicio consolidado y del resumen de solicitud.
 */
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

import app from '../../src/app.js';
import { firmar } from '../../src/utils/jwt.js';
import Rol from '../../src/models/seguridad/Rol.js';
import Usuario from '../../src/models/seguridad/Usuario.js';
import Cliente from '../../src/models/clientes/Cliente.js';
import TipologiaPoblacional from '../../src/models/clientes/TipologiaPoblacional.js';
import Solicitud from '../../src/models/servicios/Solicitud.js';
import Notificacion from '../../src/models/sistema/Notificacion.js';
import { crearYEnviar } from '../../src/services/notificacion.service.js';

let replSet;
let server;
let base;
let secuencia = 0;
let roles;
let clienteUser;
let clienteDoc;
let solicitud;
let otroClienteUser;
let otroClienteDoc;

function siguiente() {
  secuencia += 1;
  return secuencia;
}

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri('labficat_test_inicio'));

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
  for (const nombre of ['cliente', 'coordinador']) {
    roles[nombre] = await Rol.create({ nombre });
  }

  const tipologia = await TipologiaPoblacional.create({
    nombre: 'Persona natural',
    codigo: 'PERSONA_NATURAL',
    es_interno: false,
    activo: true,
  });

  async function crearCliente(rol) {
    const usuario = await Usuario.create({
      rol: rol._id,
      nombres: 'Cliente',
      apellidos: 'Inicio',
      tipo_documento: 'CC',
      numero_documento: String(400000000 + siguiente()),
      correo: `inicio${siguiente()}@test.local`,
    });
    const cliente = await Cliente.create({
      usuario: usuario._id,
      tipologia: tipologia._id,
      tipo_cliente: 'EXTERNO',
      acepta_tratamiento_datos: true,
      nit: null,
    });
    return { usuario, cliente };
  }

  const principal = await crearCliente(roles.cliente);
  clienteUser = principal.usuario;
  clienteDoc = principal.cliente;

  const otro = await crearCliente(roles.cliente);
  otroClienteUser = otro.usuario;
  otroClienteDoc = otro.cliente;

  solicitud = await Solicitud.create({
    cliente: clienteDoc._id,
    estado: 'Registrada',
    descripcion_inicial: 'Inicio',
  });
});

function tokenPara(usuario, rol) {
  return firmar({ sub: String(usuario._id), rol });
}

async function pedir(ruta, { token } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${ruta}`, { headers });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

test('GET /inicio devuelve la solicitud activa, pasos y no leidas', async () => {
  await crearYEnviar({
    usuario: clienteUser._id,
    titulo: 'Bienvenido',
    mensaje: 'Tiene una notificacion',
  });

  const token = tokenPara(clienteUser, 'cliente');
  const res = await pedir('/inicio', { token });

  assert.equal(res.status, 200);
  assert.equal(res.json.datos.notificaciones_no_leidas, 1);
  assert.equal(res.json.datos.solicitud._id, String(solicitud._id));
  assert.equal(res.json.datos.solicitud.pasos.length, 9);
  assert.equal(res.json.datos.solicitud.pasos[0].estado, 'completado');
  assert.equal(res.json.datos.solicitud.pasos[1].estado, 'actual');
  assert.equal(res.json.datos.solicitud.siguiente_paso, 'Cotizacion generada');
});

test('GET /solicitudes/:id/resumen autoriza por propietario', async () => {
  const token = tokenPara(clienteUser, 'cliente');
  const res = await pedir(`/solicitudes/${solicitud._id}/resumen`, { token });

  assert.equal(res.status, 200);
  assert.equal(res.json.datos.solicitud.codigo_solicitud, solicitud.codigo_solicitud);
  assert.ok(Array.isArray(res.json.datos.historial));
  assert.ok(res.json.datos.documentos);

  const tokenOtro = tokenPara(otroClienteUser, 'cliente');
  const ajeno = await pedir(`/solicitudes/${solicitud._id}/resumen`, {
    token: tokenOtro,
  });
  assert.equal(ajeno.status, 403);
});

test('GET /inicio para personal no devuelve solicitud de cliente', async () => {
  const coordinador = await Usuario.create({
    rol: roles.coordinador._id,
    nombres: 'Coordinador',
    apellidos: 'Inicio',
    tipo_documento: 'CC',
    numero_documento: String(410000000 + siguiente()),
    correo: `inicio.coord${siguiente()}@test.local`,
  });

  const token = tokenPara(coordinador, 'coordinador');
  const res = await pedir('/inicio', { token });

  assert.equal(res.status, 200);
  assert.equal(res.json.datos.rol, 'coordinador');
  assert.equal(res.json.datos.solicitud, null);
});
