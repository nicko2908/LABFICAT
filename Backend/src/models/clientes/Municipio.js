/**
 * Modelo Mongoose: Municipio (dominio: clientes).
 *
 * Catalogo DIVIPOLA del DANE. El codigo es de cinco digitos y se guarda como
 * STRING (Bucaramanga = "68001"). Cada municipio pertenece a un departamento.
 */
import mongoose from 'mongoose';

const municipioSchema = new mongoose.Schema(
  {
    codigo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^\d{5}$/, 'El codigo DANE del municipio debe tener 5 digitos'],
    },
    nombre: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    departamento: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Departamento',
      required: true,
      index: true,
    },
    activo: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

// Evita dos municipios con el mismo nombre dentro del mismo departamento.
municipioSchema.index(
  { departamento: 1, nombre: 1 },
  { unique: true, name: 'uq_municipio_departamento_nombre' }
);

export default mongoose.model('Municipio', municipioSchema);
