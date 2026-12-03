/**
 * Visibilidad de encuestas: el cliente solo ve que respondio, no los puntajes
 * ni los comentarios. Coordinador y analista ven el detalle completo.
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
import Solicitud from '../../src/models/servicios/Solicitud.js';
import Encuesta from '../../src/models/calidad/Encuesta.js';

let replSet;
let server;
let base;
let secuencia = 0;
let rolCliente;
let rolCoordinador;
let rolAnalista;
let tipologia;

const PUNTAJES = {
  satisfaccion_general: 5,
  tiempo_entrega: 4,
  atencion_personal: 5,
  claridad_informe: 4,
  recomendaria_servicio: true,
  comentarios: 'Muy buen servicio',
};

function siguiente() {
  secuencia += 1;
  return secuencia;
}

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri('labficat_test_encuesta_visibilidad'));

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
    Solicitud.deleteMany({}),
    Encuesta.deleteMany({}),
  ]);

  rolCliente = await Rol.create({ nombre: 'cliente' });
  rolCoordinador = await Rol.create({ nombre: 'coordinador' });
  rolAnalista = await Rol.create({ nombre: 'analista' });
  tipologia = await TipologiaPoblacional.create({
    nombre: 'Persona natural',
    codigo: 'PERSONA_NATURAL',
    es_interno: false,
    activo: true,
  });
});

async function crearUsuario(rol, rolNombre) {
  const n = siguiente();
  const usuario = await Usuario.create({
    rol: rol._id,
    nombres: 'Usuario',
    apellidos: 'Prueba',
    tipo_documento: 'CC',
    numero_documento: String(600000000 + n),
    correo: `encuesta${n}@test.local`,
  });
  return {
    usuario,
    token: firmar({ sub: String(usuario._id), rol: rolNombre }),
  };
}

async function crearEscenario({ conEncuesta = true, estado = ESTADO_SOLICITUD.INFORME_LISTO } = {}) {
  const clienteUser = await crearUsuario(rolCliente, 'cliente');
  const cliente = await Cliente.create({
    usuario: clienteUser.usuario._id,
    tipologia: tipologia._id,
    tipo_cliente: 'EXTERNO',
    acepta_tratamiento_datos: true,
    nit: null,
  });

  const solicitud = await Solicitud.create({
    cliente: cliente._id,
    estado,
    descripcion_inicial: 'Solicitud de encuesta',
  });

  let encuesta = null;
  if (conEncuesta) {
    encuesta = await Encuesta.create({
      solicitud: solicitud._id,
      ...PUNTAJES,
    });
  }

  return { clienteUser, cliente, solicitud, encuesta };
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

test('el cliente ve el estado de su encuesta pero no los puntajes', async () => {
  const { clienteUser, encuesta } = await crearEscenario();

  const mias = await pedir('/encuestas/mias', { token: clienteUser.token });
  assert.equal(mias.status, 200);
  assert.equal(mias.json.datos.total, 1);

  const item = mias.json.datos.items[0];
  assert.equal(String(item._id), String(encuesta._id));
  assert.equal(item.respondida, true);
  assert.ok(item.fecha_respuesta);
  assert.equal(item.satisfaccion_general, undefined);
  assert.equal(item.comentarios, undefined);

  const detalle = await pedir(`/encuestas/${encuesta._id}`, {
    token: clienteUser.token,
  });
  assert.equal(detalle.status, 200);
  assert.equal(detalle.json.datos.respondida, true);
  assert.equal(detalle.json.datos.satisfaccion_general, undefined);
  assert.equal(detalle.json.datos.comentarios, undefined);
});

test('coordinador y analista ven el detalle completo', async () => {
  const { encuesta } = await crearEscenario();
  const coordinador = await crearUsuario(rolCoordinador, 'coordinador');
  const analista = await crearUsuario(rolAnalista, 'analista');

  for (const actor of [coordinador, analista]) {
    const detalle = await pedir(`/encuestas/${encuesta._id}`, {
      token: actor.token,
    });
    assert.equal(detalle.status, 200);
    assert.equal(detalle.json.datos.satisfaccion_general, 5);
    assert.equal(detalle.json.datos.comentarios, 'Muy buen servicio');
  }
});

test('la respuesta del cliente al crear la encuesta tampoco expone puntajes', async () => {
  const { clienteUser, solicitud } = await crearEscenario({
    conEncuesta: false,
  });

  const res = await pedir('/encuestas', {
    method: 'POST',
    token: clienteUser.token,
    body: { solicitud: String(solicitud._id), ...PUNTAJES },
  });

  assert.equal(res.status, 201);
  assert.equal(res.json.datos.respondida, true);
  assert.equal(res.json.datos.satisfaccion_general, undefined);

  const guardada = await Encuesta.findOne({ solicitud: solicitud._id });
  assert.equal(guardada.satisfaccion_general, 5);
});
