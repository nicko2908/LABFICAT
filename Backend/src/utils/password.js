/**
 * Util: hasheo y verificación de contraseñas con bcryptjs.
 * Toda contraseña se guarda CIFRADA (RF-27); nunca en texto plano.
 */
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * Genera el hash de una contraseña en texto plano.
 * @param {string} plano
 * @returns {Promise<string>}
 */
async function hash(plano) {
  return bcrypt.hash(plano, SALT_ROUNDS);
}

/**
 * Compara una contraseña en texto plano contra el hash almacenado.
 * @param {string} plano
 * @param {string} hashGuardado
 * @returns {Promise<boolean>}
 */
async function comparar(plano, hashGuardado) {
  if (!plano || !hashGuardado) return false;
  return bcrypt.compare(plano, hashGuardado);
}

export { hash, comparar };
export default { hash, comparar };
