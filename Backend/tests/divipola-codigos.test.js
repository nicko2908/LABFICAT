import test from 'node:test';
import assert from 'node:assert/strict';

import { validarCodigos } from '../src/services/divipola.service.js';

test('validarCodigos acepta un municipio dentro de su departamento', async () => {
  await assert.doesNotReject(() =>
    validarCodigos({ departamento_codigo: '05', municipio_codigo: '05001' })
  );
});

test('validarCodigos rechaza un municipio de otro departamento', async () => {
  await assert.rejects(
    () =>
      validarCodigos({
        departamento_codigo: '05',
        municipio_codigo: '11001',
      }),
    (error) => error.status === 400 && /no pertenece/.test(error.message)
  );
});
