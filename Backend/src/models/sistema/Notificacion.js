/**
 * Modelo Mongoose: Notificacion (dominio: sistema).
 *
 * Bandeja de entrada del usuario. El correo es un canal adicional: si falla el
 * SMTP, la notificacion en base de datos se conserva.
 */
import mongoose from 'mongoose';
import {
  TIPO_NOTIFICACION,
  TIPO_NOTIFICACION_LISTA,
} from '../../config/constants.js';

const referenciaSchema = new mongoose.Schema(
  {
    modelo: { type: String, trim: true, maxlength: 50, default: null },
    id: { type: mongoose.Schema.Types.ObjectId, default: null },
  },
  { _id: false }
);

const notificacionSchema = new mongoose.Schema(
  {
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
      index: true,
    },
    tipo: {
      type: String,
      required: true,
      enum: TIPO_NOTIFICACION_LISTA,
      default: TIPO_NOTIFICACION.SISTEMA,
      index: true,
    },
    titulo: { type: String, required: true, trim: true, maxlength: 120 },
    mensaje: { type: String, required: true, trim: true, maxlength: 500 },
    leida: { type: Boolean, default: false, index: true },
    leida_en: { type: Date, default: null },
    referencia: { type: referenciaSchema, default: null },
  },
  { timestamps: true }
);

// Consulta principal de la campana: no leidas por usuario, mas recientes.
notificacionSchema.index({ usuario: 1, leida: 1, createdAt: -1 });

export default mongoose.model('Notificacion', notificacionSchema);
