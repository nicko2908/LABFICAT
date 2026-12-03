/**
 * Pruebas de los jobs de cupones y limpieza de tokens.
 */
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

import Rol from '../../src/models/seguridad/Rol.js';
import Usuario from '../../src/models/seguridad/Usuario.js';
import Cliente from '../../src/models/clientes/Cliente.js';
import TipologiaPoblacional from '../../src/models/clientes/TipologiaPoblacional.js';
import Solicitud from '../../src/models/servicios/Solicitud.js';
import Cotizacion from '../../src/models/servicios/Cotizacion.js';
import CuponPago from '../../src/models/servicios/CuponPago.js';
import Notificacion from '../../src/models/sistema/Notificacion.js';
import TokenRecuperacion from '../../src/models/seguridad/TokenRecuperacion.js';
import { ejecutar as ejecutarRecordatorio } from '../../src/jobs/recordatorioCupon.job.js';
import { ejecutar as ejecutarVencimiento } from '../../src/jobs/vencimientoCupon.job.js';
import { ejecutar as ejecutarLimpieza } from '../../src/jobs/limpiezaTokens.job.js';

let replSet;
let secuencia = 0;
let roles;
let clienteUser;
let coordinador;
let solicitud;

function siguiente() {
  secuencia += 1;
  return secuencia;
}

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri('labficat_test_jobs'));
});

after(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  }
  if (replSet) await replSet.stop();
});

beforeEach(async () => {
  await Promise.all([
    Notificacion.deleteMany({}),
    TokenRecuperacion.deleteMany({}),
    Usuario.deleteMany({}),
    Cliente.deleteMany({}),
    Rol.deleteMany({}),
    TipologiaPoblacional.deleteMany({}),
    Solicitud.deleteMany({}),
    Cotizacion.deleteMany({}),
    CuponPago.deleteMany({}),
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

  clienteUser = await Usuario.create({
    rol: roles.cliente._id,
    nombres: 'Cliente',
    apellidos: 'Jobs',
    tipo_documento: 'CC',
    numero_documento: String(500000000 + siguiente()),
    correo: `jobs.cliente${siguiente()}@test.local`,
  });

  const cliente = await Cliente.create({
    usuario: clienteUser._id,
    tipologia: tipologia._id,
    tipo_cliente: 'EXTERNO',
    acepta_tratamiento_datos: true,
    nit: null,
  });

  solicitud = await Solicitud.create({
    cliente: cliente._id,
    estado: 'Aceptada',
    descripcion_inicial: 'Jobs',
  });

  coordinador = await Usuario.create({
    rol: roles.coordinador._id,
    nombres: 'Coordinador',
    apellidos: 'Jobs',
    tipo_documento: 'CC',
    numero_documento: String(510000000 + siguiente()),
    correo: `jobs.coord${siguiente()}@test.local`,
  });
});

async function crearCupon({ estado, fechaSolicitud, fechaVencimiento = null } = {}) {
  const cotizacion = await Cotizacion.create({
    solicitud: solicitud._id,
    valor_total: 1000,
    estado: 'ACEPTADA',
  });

  const cupon = await CuponPago.create({
    cotizacion: cotizacion._id,
    solicitado_por: coordinador._id,
    valor: 1000,
    estado,
    fecha_generacion: estado === 'GENERADO' ? new Date() : null,
    fecha_vencimiento: fechaVencimiento,
  });

  if (fechaSolicitud) {
    await CuponPago.collection.updateOne(
      { _id: cupon._id },
      { $set: { fecha_solicitud: fechaSolicitud } }
    );
  }

  return cupon;
}

test('el recordatorio notifica cupones PENDIENTES antiguos una sola vez', async () => {
  const ahora = new Date('2026-12-03T12:00:00.000Z');
  const viejo = new Date(ahora);
  viejo.setDate(viejo.getDate() - 10);

  const cupon = await crearCupon({
    estado: 'PENDIENTE',
    fechaSolicitud: viejo,
  });

  const resultado = await ejecutarRecordatorio({ ahora, umbralDias: 5 });
  assert.equal(resultado.notificados, 1);

  const recargado = await CuponPago.findById(cupon._id);
  assert.equal(recargado.recordatorios.length, 1);
  assert.equal(
    await Notificacion.countDocuments({ usuario: coordinador._id }),
    1
  );

  const segundo = await ejecutarRecordatorio({ ahora, umbralDias: 5 });
  assert.equal(segundo.notificados, 0);
  const recargado2 = await CuponPago.findById(cupon._id);
  assert.equal(recargado2.recordatorios.length, 1);
});

test('el vencimiento marca el cupon y notifica al cliente', async () => {
  const ahora = new Date('2026-12-03T12:00:00.000Z');
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);

  const cupon = await crearCupon({
    estado: 'GENERADO',
    fechaVencimiento: ayer,
  });

  const resultado = await ejecutarVencimiento({ ahora });
  assert.equal(resultado.vencidos, 1);

  const recargado = await CuponPago.findById(cupon._id);
  assert.equal(recargado.estado, 'VENCIDO');
  assert.equal(
    await Notificacion.countDocuments({ usuario: clienteUser._id }),
    1
  );
});

test('la limpieza elimina tokens vencidos y usados antiguos', async () => {
  const ahora = new Date('2026-12-03T12:00:00.000Z');
  const viejo = new Date(ahora);
  viejo.setDate(viejo.getDate() - 30);

  await TokenRecuperacion.create({
    usuario: clienteUser._id,
    token_hash: 'a'.repeat(64),
    fecha_expiracion: viejo,
  });
  const usado = await TokenRecuperacion.create({
    usuario: clienteUser._id,
    token_hash: 'b'.repeat(64),
    fecha_expiracion: new Date(ahora.getTime() + 60_000),
    usado: true,
  });
  await TokenRecuperacion.collection.updateOne(
    { _id: usado._id },
    { $set: { updatedAt: viejo } }
  );
  await TokenRecuperacion.create({
    usuario: clienteUser._id,
    token_hash: 'c'.repeat(64),
    fecha_expiracion: new Date(ahora.getTime() + 60_000),
  });

  const resultado = await ejecutarLimpieza({ ahora });
  assert.equal(resultado.eliminados, 2);
  assert.equal(await TokenRecuperacion.countDocuments({}), 1);
});
