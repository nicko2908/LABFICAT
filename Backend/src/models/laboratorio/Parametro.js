/**
 * Modelo Mongoose: Parámetro (dominio: laboratorio).
 *
 * Catálogo de parámetros que puede medir un análisis (pH, turbidez, etc.).
 * Referenciado por Análisis (que parámetros mide) y por ResultadoParametro.
 */
import mongoose from 'mongoose';

const parametroSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, unique: true, trim: true, maxlength: 100 },
    unidad_medida: { type: String, trim: true, maxlength: 100, default: null },
    activo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Parametro', parametroSchema);
