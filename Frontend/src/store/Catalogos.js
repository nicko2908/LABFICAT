import { computed, ref } from "vue";
import { defineStore } from "pinia";

import {
  listarAnalisis,
  listarDepartamentos,
  listarEtapas,
  listarMunicipios,
  listarParametros,
  listarTipologias,
  listarTiposMuestra,
} from "@/services/catalogos.service";

function itemsDe(datos) {
  if (Array.isArray(datos)) return datos;
  return datos?.items || [];
}

/**
 * Cache de catalogos para no repetir la misma consulta en cada formulario.
 */
export const useCatalogosStore = defineStore("catalogos", () => {
  const tipologias = ref([]);
  const tiposMuestra = ref([]);
  const parametros = ref([]);
  const etapas = ref([]);
  const analisis = ref([]);

  // Caché de departamentos y municipios (DIVIPOLA)
  const departamentos = ref([]);
  const municipiosPorDepartamento = ref(new Map());
  const cargando = ref(false);

  const tipologiasActivas = computed(() =>
    tipologias.value.filter((item) => item.activo !== false)
  );

  // Getter reactivo para municipios de un departamento
  const municipiosFiltrados = computed(() => {
    return (departamentoCodigo) => {
      if (!departamentoCodigo) return [];
      return municipiosPorDepartamento.value.get(departamentoCodigo) || [];
    };
  });

  async function cargarTipologias(forzar = false) {
    if (tipologias.value.length > 0 && !forzar) return tipologias.value;
    const respuesta = await listarTipologias({ soloActivas: true });
    tipologias.value = itemsDe(respuesta?.datos);
    return tipologias.value;
  }

  async function cargarTiposMuestra(forzar = false) {
    if (tiposMuestra.value.length > 0 && !forzar) return tiposMuestra.value;
    const respuesta = await listarTiposMuestra({ activo: true, limit: 100 });
    tiposMuestra.value = itemsDe(respuesta?.datos);
    return tiposMuestra.value;
  }

  async function cargarParametros(forzar = false) {
    if (parametros.value.length > 0 && !forzar) return parametros.value;
    const respuesta = await listarParametros({ activo: true, limit: 100 });
    parametros.value = itemsDe(respuesta?.datos);
    return parametros.value;
  }

  async function cargarEtapas(forzar = false) {
    if (etapas.value.length > 0 && !forzar) return etapas.value;
    const respuesta = await listarEtapas();
    etapas.value = itemsDe(respuesta?.datos);
    return etapas.value;
  }

  async function cargarAnalisis(forzar = false) {
    if (analisis.value.length > 0 && !forzar) return analisis.value;
    const respuesta = await listarAnalisis({ activo: true, limit: 100 });
    analisis.value = itemsDe(respuesta?.datos);
    return analisis.value;
  }

  // --- DIVIPOLA: Departamentos y Municipios ---------------------------------
  async function cargarDepartamentos(forzar = false) {
    if (departamentos.value.length > 0 && !forzar) return departamentos.value;
    const respuesta = await listarDepartamentos();
    departamentos.value = itemsDe(respuesta?.datos);
    return departamentos.value;
  }

  async function cargarMunicipios(departamentoCodigo, forzar = false) {
    if (!departamentoCodigo) return [];

    const cachedMunicipios = municipiosPorDepartamento.value.get(departamentoCodigo);
    if (cachedMunicipios && !forzar) return cachedMunicipios;

    const respuesta = await listarMunicipios(departamentoCodigo);
    const municipios = itemsDe(respuesta?.datos);
    municipiosPorDepartamento.value.set(departamentoCodigo, municipios);
    return municipios;
  }

  async function cargarTodo() {
    cargando.value = true;
    try {
      await Promise.all([
        cargarTipologias(),
        cargarTiposMuestra(),
        cargarParametros(),
        cargarEtapas(),
        cargarAnalisis(),
      ]);
    } finally {
      cargando.value = false;
    }
  }

  return {
    tipologias,
    tiposMuestra,
    parametros,
    etapas,
    analisis,
    departamentos,
    municipiosPorDepartamento,
    municipiosFiltrados,
    cargando,
    tipologiasActivas,
    cargarTipologias,
    cargarTiposMuestra,
    cargarParametros,
    cargarEtapas,
    cargarAnalisis,
    cargarDepartamentos,
    cargarMunicipios,
    cargarTodo,
  };
});
