import mongoose from 'mongoose';

const notificacionSchema = new mongoose.Schema(
  {
    destinatario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
      index: true,
    },
    tipo: { type: String, required: true, trim: true, maxlength: 80 },
    titulo: { type: String, required: true, trim: true, maxlength: 160 },
    mensaje: { type: String, required: true, trim: true, maxlength: 500 },
    recurso_tipo: { type: String, required: true, trim: true, maxlength: 40 },
    recurso_id: { type: mongoose.Schema.Types.ObjectId, required: true },
    ruta: { type: String, required: true, trim: true, maxlength: 300 },
    leida_en: { type: Date, default: null, index: true },
  },
  { timestamps: { createdAt: 'creada_en', updatedAt: false } }
);

notificacionSchema.index({ destinatario: 1, leida_en: 1, creada_en: -1 });

export default mongoose.model('Notificacion', notificacionSchema);
