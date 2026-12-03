/**
 * Gestion de usuarios por parte del administrador:
 *  - Solo el administrador puede crear/modificar personal.
 *  - Contrasena temporal + cambio obligatorio.
 *  - Protecciones de auto-bloqueo y ultimo administrador.
 *  - Unicidad de correo y documento.
 */
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

import app from '../../src/app.js';
import { firmar } from '../../src/utils/jwt.js';
import { ROLES } from '../../src/config/constants.js';
import Rol from '../../src/models/seguridad/Rol.js';
import Usuario from '../../src/models/seguridad/Usuario.js';
import {
  cambiarEstado as cambiarEstadoUsuario,
  cambiarRol as cambiarRolUsuario,
} from '../../src/services/usuario.service.js';

let replSet;
let server;
let base;
let secuencia = 0;
let roles;

function siguiente() {
  secuencia += 1;
  return secuencia;
}

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri('labficat_test_usuarios'));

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

  roles = {};
  for (const nombre of Object.values(ROLES)) {
    roles[nombre] = await Rol.create({ nombre });
  }
});

async function crearUsuario({
  rol,
  correo,
  documento,
  contrasena = 'Labficat123*',
  debeCambiar = false,
} = {}) {
  const n = siguiente();
  const usuario = new Usuario({
    rol: rol._id,
    nombres: 'Usuario',
    apellidos: 'Prueba',
    tipo_documento: 'CC',
    numero_documento: documento || String(700000000 + n),
    correo: correo || `usuario${n}@test.local`,
    debe_cambiar_contrasena: debeCambiar,
  });
  await usuario.establecerContrasena(contrasena);
  await usuario.save();
  return usuario;
}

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

async function crearAdmin(extra = {}) {
  const admin = await crearUsuario({
    rol: roles[ROLES.ADMINISTRADOR],
    correo: `admin${siguiente()}@test.local`,
    ...extra,
  });
  return {
    admin,
    token: tokenPara(admin, ROLES.ADMINISTRADOR),
  };
}

function datosNuevoUsuario(extra = {}) {
  const n = siguiente();
  return {
    nombres: 'Nuevo',
    apellidos: 'Usuario Nuevo',
    tipo_documento: 'CC',
    numero_documento: String(800000000 + n),
    correo: `nuevo${n}@test.local`,
    rol: ROLES.COORDINADOR,
    ...extra,
  };
}

test('el administrador crea un coordinador con contrasena temporal', async () => {
  const { token } = await crearAdmin();

  const creado = await pedir('/usuarios', {
    method: 'POST',
    token,
    body: datosNuevoUsuario(),
  });

  assert.equal(creado.status, 201);
  assert.equal(creado.json.datos.usuario.rol.nombre, ROLES.COORDINADOR);
  assert.equal(creado.json.datos.usuario.debe_cambiar_contrasena, true);
  assert.ok(creado.json.datos.contrasena_temporal);
  assert.equal(creado.json.datos.usuario.contrasena_hash, undefined);

  const { correo } = creado.json.datos.usuario;
  const temporal = creado.json.datos.contrasena_temporal;

  const login = await pedir('/auth/login', {
    method: 'POST',
    body: { correo, contrasena: temporal },
  });
  assert.equal(login.status, 200);
  assert.equal(login.json.datos.debe_cambiar_contrasena, true);

  const bloqueado = await pedir('/clientes', {
    token: login.json.datos.token,
  });
  assert.equal(bloqueado.status, 403);

  const cambio = await pedir('/auth/contrasena', {
    method: 'PATCH',
    token: login.json.datos.token,
    body: { actual: temporal, nueva: 'NuevaClave123*' },
  });
  assert.equal(cambio.status, 200);

  const loginNuevo = await pedir('/auth/login', {
    method: 'POST',
    body: { correo, contrasena: 'NuevaClave123*' },
  });
  assert.equal(loginNuevo.status, 200);
  assert.equal(loginNuevo.json.datos.debe_cambiar_contrasena, false);

  const permitido = await pedir('/clientes', {
    token: loginNuevo.json.datos.token,
  });
  assert.equal(permitido.status, 200);
});

test('solo el administrador puede gestionar usuarios', async () => {
  const coordinador = await crearUsuario({
    rol: roles[ROLES.COORDINADOR],
    correo: 'coordinador@test.local',
  });
  const token = tokenPara(coordinador, ROLES.COORDINADOR);

  const listado = await pedir('/usuarios', { token });
  assert.equal(listado.status, 403);

  const creacion = await pedir('/usuarios', {
    method: 'POST',
    token,
    body: datosNuevoUsuario(),
  });
  assert.equal(creacion.status, 403);
});

test('lista solo personal y permite filtrar por rol', async () => {
  const { token } = await crearAdmin();
  await crearUsuario({
    rol: roles[ROLES.COORDINADOR],
    correo: 'coord.listado@test.local',
  });
  await crearUsuario({
    rol: roles[ROLES.CLIENTE],
    correo: 'cliente.listado@test.local',
  });

  const listado = await pedir('/usuarios', { token });
  assert.equal(listado.status, 200);
  assert.equal(listado.json.datos.total, 2);
  assert.ok(
    listado.json.datos.items.every(
      (usuario) => usuario.rol.nombre !== ROLES.CLIENTE
    )
  );

  const filtrado = await pedir(`/usuarios?rol=${ROLES.COORDINADOR}`, { token });
  assert.equal(filtrado.status, 200);
  assert.equal(filtrado.json.datos.total, 1);
  assert.equal(filtrado.json.datos.items[0].rol.nombre, ROLES.COORDINADOR);
});

test('rechaza correo o documento duplicado', async () => {
  const { token } = await crearAdmin();
  const datos = datosNuevoUsuario();

  const primero = await pedir('/usuarios', {
    method: 'POST',
    token,
    body: datos,
  });
  assert.equal(primero.status, 201);

  const mismoCorreo = await pedir('/usuarios', {
    method: 'POST',
    token,
    body: {
      ...datosNuevoUsuario(),
      correo: datos.correo,
    },
  });
  assert.equal(mismoCorreo.status, 409);

  const mismoDocumento = await pedir('/usuarios', {
    method: 'POST',
    token,
    body: {
      ...datosNuevoUsuario(),
      numero_documento: datos.numero_documento,
    },
  });
  assert.equal(mismoDocumento.status, 409);
});

test('cambia rol y estado de otro usuario', async () => {
  const { token } = await crearAdmin();
  const datos = datosNuevoUsuario();
  const creado = await pedir('/usuarios', {
    method: 'POST',
    token,
    body: datos,
  });
  const id = creado.json.datos.usuario._id;

  const rol = await pedir(`/usuarios/${id}/rol`, {
    method: 'PATCH',
    token,
    body: { rol: ROLES.ANALISTA },
  });
  assert.equal(rol.status, 200);
  assert.equal(rol.json.datos.rol.nombre, ROLES.ANALISTA);

  const estado = await pedir(`/usuarios/${id}/estado`, {
    method: 'PATCH',
    token,
    body: { activo: false },
  });
  assert.equal(estado.status, 200);
  assert.equal(estado.json.datos.activo, false);

  const login = await pedir('/auth/login', {
    method: 'POST',
    body: { correo: datos.correo, contrasena: creado.json.datos.contrasena_temporal },
  });
  assert.equal(login.status, 403);
});

test('un administrador no puede desactivarse ni cambiarse el rol', async () => {
  const { admin, token } = await crearAdmin();

  const estado = await pedir(`/usuarios/${admin._id}/estado`, {
    method: 'PATCH',
    token,
    body: { activo: false },
  });
  assert.equal(estado.status, 409);

  const rol = await pedir(`/usuarios/${admin._id}/rol`, {
    method: 'PATCH',
    token,
    body: { rol: ROLES.COORDINADOR },
  });
  assert.equal(rol.status, 409);

  const recargado = await Usuario.findById(admin._id);
  assert.equal(recargado.activo, true);
  assert.equal(String(recargado.rol), String(roles[ROLES.ADMINISTRADOR]._id));
});

test('protege al ultimo administrador activo', async () => {
  const admin = await crearUsuario({
    rol: roles[ROLES.ADMINISTRADOR],
    correo: 'unico.admin@test.local',
  });

  await assert.rejects(
    () => cambiarEstadoUsuario(admin._id, { activo: false }, 'otro-actor'),
    (err) => err.status === 409 && /al menos un administrador/i.test(err.message)
  );

  await assert.rejects(
    () => cambiarRolUsuario(admin._id, { rol: ROLES.COORDINADOR }, 'otro-actor'),
    (err) => err.status === 409 && /al menos un administrador/i.test(err.message)
  );
});

test('resetea la contrasena y vuelve a exigir el cambio', async () => {
  const { token } = await crearAdmin();
  const datos = datosNuevoUsuario();
  const creado = await pedir('/usuarios', {
    method: 'POST',
    token,
    body: datos,
  });
  const id = creado.json.datos.usuario._id;

  const reseteo = await pedir(`/usuarios/${id}/contrasena`, {
    method: 'PATCH',
    token,
    body: {},
  });
  assert.equal(reseteo.status, 200);
  assert.ok(reseteo.json.datos.contrasena_temporal);

  const login = await pedir('/auth/login', {
    method: 'POST',
    body: {
      correo: datos.correo,
      contrasena: reseteo.json.datos.contrasena_temporal,
    },
  });
  assert.equal(login.status, 200);
  assert.equal(login.json.datos.debe_cambiar_contrasena, true);
});
