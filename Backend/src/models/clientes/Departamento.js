/**
 * Modelo Mongoose: Departamento (dominio: clientes).
 *
 * Catalogo DIVIPOLA del DANE. El codigo es de dos digitos y se guarda como
 * STRING para conservar los ceros iniciales (Antioquia = "05", Atlantico = "08").
 */
import mongoose from 'mongoose';

const departamentoSchema = new mongoose.Schema(
  {
    codigo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^\d{2}$/, 'El codigo DANE del departamento debe tener 2 digitos'],
    },
    nombre: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 100,
    },
    activo: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Departamento', departamentoSchema);
