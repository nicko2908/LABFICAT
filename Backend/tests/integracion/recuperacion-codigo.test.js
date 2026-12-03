/**
 * Pruebas de integracion del codigo numerico de recuperacion (Fase 1).
 *
 * Cubren generacion, hash, reenvio, intentos, expiracion, un solo uso y la
 * compatibilidad con tokens legados. El correo se simula con jsonTransport
 * (ver tests/setup.js), por lo que no se abre ninguna conexion SMTP.
 */
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

import app from '../../src/app.js';
import env from '../../src/config/env.js';
import Rol from '../../src/models/seguridad/Rol.js';
import Usuario from '../../src/models/seguridad/Usuario.js';
import TokenRecuperacion from '../../src/models/seguridad/TokenRecuperacion.js';
import {
  consumirRecuperacion,
  generarCodigoRecuperacion,
  hashCodigoRecuperacion,
  solicitarRecuperacion,
} from '../../src/services/auditoria.service.js';

let replSet;
let server;
let base;
let usuario;

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri('labficat_test_recuperacion'));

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
    TokenRecuperacion.deleteMany({}),
    Usuario.deleteMany({}),
    Rol.deleteMany({}),
  ]);

  const rol = await Rol.create({
    nombre: 'cliente',
    descripcion: 'Cliente de prueba',
  });

  usuario = await Usuario.create({
    rol: rol._id,
    nombres: 'Ana',
    apellidos: 'Perez',
    tipo_documento: 'CC',
    numero_documento: '12345678',
    correo: 'ana@test.local',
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

async function crearToken({ codigo = '123456', venceEn = 30, usado = false } = {}) {
  return TokenRecuperacion.create({
    usuario: usuario._id,
    token_hash: hashCodigoRecuperacion(codigo),
    fecha_expiracion: new Date(Date.now() + venceEn * 60 * 1000),
    usado,
    intentos: 0,
  });
}

test('genera codigos numericos de exactamente 6 digitos', () => {
  for (let i = 0; i < 50; i += 1) {
    assert.match(generarCodigoRecuperacion(), /^\d{6}$/);
  }
});

test('solicitar crea un token hasheado, vigente y sin codigo en claro', async () => {
  await solicitarRecuperacion('ANA@TEST.LOCAL');

  const tokens = await TokenRecuperacion.find({ usuario: usuario._id });
  assert.equal(tokens.length, 1);

  const token = tokens[0];
  assert.equal(token.usado, false);
  assert.equal(token.intentos, 0);
  assert.match(token.token_hash, /^[a-f0-9]{64}$/);
  assert.ok(token.fecha_expiracion > new Date());
  assert.ok(token.createdAt instanceof Date);
});

test('solicitar no reenvia durante la ventana y luego invalida el anterior', async () => {
  await solicitarRecuperacion(usuario.correo);
  await solicitarRecuperacion(usuario.correo);

  assert.equal(await TokenRecuperacion.countDocuments({ usuario: usuario._id }), 1);

  // Envejecer el primer token para permitir un reenvio.
  await TokenRecuperacion.collection.updateOne(
    { usuario: usuario._id },
    { $set: { createdAt: new Date(Date.now() - 120 * 1000) } }
  );

  await solicitarRecuperacion(usuario.correo);

  assert.equal(await TokenRecuperacion.countDocuments({ usuario: usuario._id }), 2);
  assert.equal(
    await TokenRecuperacion.countDocuments({ usuario: usuario._id, usado: false }),
    1
  );
});

test('consumir con el codigo correcto cambia la contrasena y marca el token', async () => {
  const token = await crearToken({ codigo: '654321' });

  await consumirRecuperacion({
    codigo: '654321',
    correo: usuario.correo,
    nueva: 'NuevaClave123*',
  });

  const recargado = await TokenRecuperacion.findById(token._id);
  assert.equal(recargado.usado, true);

  const login = await pedir('/auth/login', {
    method: 'POST',
    body: { correo: usuario.correo, contrasena: 'NuevaClave123*' },
  });
  assert.equal(login.status, 200);
});

test('un codigo solo se puede usar una vez', async () => {
  await crearToken({ codigo: '111222' });

  await consumirRecuperacion({
    codigo: '111222',
    correo: usuario.correo,
    nueva: 'NuevaClave123*',
  });

  await assert.rejects(
    () =>
      consumirRecuperacion({
        codigo: '111222',
        correo: usuario.correo,
        nueva: 'OtraClave123*',
      }),
    (err) => err.status === 400
  );
});

test('los intentos fallidos se cuentan y bloquean el codigo', async () => {
  const token = await crearToken({ codigo: '123456' });
  const max = env.negocio.codigoRecuperacionIntentos;

  for (let intento = 0; intento < max; intento += 1) {
    await assert.rejects(
      () =>
        consumirRecuperacion({
          codigo: '000000',
          correo: usuario.correo,
          nueva: 'NuevaClave123*',
        }),
      (err) => err.status === 400
    );
  }

  const recargado = await TokenRecuperacion.findById(token._id);
  assert.equal(recargado.intentos, max);

  await assert.rejects(
    () =>
      consumirRecuperacion({
        codigo: '123456',
        correo: usuario.correo,
        nueva: 'NuevaClave123*',
      }),
    (err) => err.status === 400 && /bloqueado/i.test(err.message)
  );
});

test('rechaza codigos vencidos', async () => {
  await crearToken({ codigo: '999888', venceEn: -1 });

  await assert.rejects(
    () =>
      consumirRecuperacion({
        codigo: '999888',
        correo: usuario.correo,
        nueva: 'NuevaClave123*',
      }),
    (err) => err.status === 400 && /vencido/i.test(err.message)
  );
});

test('conserva compatibilidad con tokens legados (SHA-256)', async () => {
  const plano = 'token-recuperacion-test';
  await TokenRecuperacion.create({
    usuario: usuario._id,
    token_hash: crypto.createHash('sha256').update(plano).digest('hex'),
    fecha_expiracion: new Date(Date.now() + 30 * 60 * 1000),
    usado: false,
    intentos: 0,
  });

  await consumirRecuperacion({ token: plano, nueva: 'NuevaClave123*' });

  const login = await pedir('/auth/login', {
    method: 'POST',
    body: { correo: usuario.correo, contrasena: 'NuevaClave123*' },
  });
  assert.equal(login.status, 200);
});

test('la ruta canonica /auth/recuperacion responde 202 sin exponer el codigo', async () => {
  const res = await pedir('/auth/recuperacion/solicitar', {
    method: 'POST',
    body: { correo: usuario.correo },
  });

  assert.equal(res.status, 202);
  assert.equal(res.json.datos, null);
  assert.equal(res.json.token, undefined);
  assert.equal(res.json.codigo, undefined);
  assert.equal(await TokenRecuperacion.countDocuments({ usuario: usuario._id }), 1);
});

test('el validador rechaza un codigo no numerico antes del service', async () => {
  const res = await pedir('/auth/recuperacion/consumir', {
    method: 'POST',
    body: { codigo: 'abc', nueva: 'NuevaClave123*' },
  });

  assert.equal(res.status, 400);
  assert.equal(res.json.ok, false);
  assert.ok(Array.isArray(res.json.detalles));
  assert.equal(res.json.detalles[0].campo, 'codigo');
});
