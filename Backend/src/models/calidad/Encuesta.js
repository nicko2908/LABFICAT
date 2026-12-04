/**
 * Modelo Mongoose: Encuesta (dominio: calidad).
 *
 * Encuesta de satisfacción del cliente (RF-17). Una sola por INFORME.
 * Debe completarse antes de descargar el PDF de ese informe.
 *
 * Decisiones:
 *  - `informe` es la referencia fuente (unicidad 1:1 con el informe).
 *  - `solicitud` queda denormalizada al momento de responder para listados,
 *    reportes y autorizacion sin recorrer informe -> muestra -> solicitud.
 *  - puntajes en escala 1-5.
 *  - fecha_respuesta = timestamps.createdAt.
 */
import mongoose from 'mongoose';

const PUNTAJE = { type: Number, required: true, min: 1, max: 5 };

const encuestaSchema = new mongoose.Schema(
  {
    informe: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Informe',
      required: true,
      unique: true, // una encuesta por informe
      index: true,
    },

    solicitud: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Solicitud',
      required: true,
      index: true,
    },

    satisfaccion_general: PUNTAJE,
    tiempo_entrega: PUNTAJE,
    atencion_personal: PUNTAJE,
    claridad_informe: PUNTAJE,

    recomendaria_servicio: { type: Boolean, required: true },
    comentarios: { type: String, trim: true, maxlength: 500, default: null },
  },
  { timestamps: { createdAt: 'fecha_respuesta', updatedAt: true } }
);

export default mongoose.model('Encuesta', encuestaSchema);
