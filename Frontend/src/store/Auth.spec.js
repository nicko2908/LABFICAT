import { setActivePinia, createPinia } from "pinia";
import { useAuthStore } from "./Auth.js";

describe("Auth Store", () => {
  beforeEach(() => {
    // Crear una nueva instancia de Pinia para cada test
    setActivePinia(createPinia());
  });

  describe("Estado inicial", () => {
    it("debe tener token, usuario y cliente como null", () => {
      const auth = useAuthStore();
      expect(auth.token).toBeNull();
      expect(auth.usuario).toBeNull();
      expect(auth.cliente).toBeNull();
    });

    it("estaAutenticado debe ser false al inicio", () => {
      const auth = useAuthStore();
      expect(auth.estaAutenticado).toBe(false);
    });

    it("rol debe ser null al inicio", () => {
      const auth = useAuthStore();
      expect(auth.rol).toBeNull();
    });

    it("nombreUsuario debe ser 'Invitado' al inicio", () => {
      const auth = useAuthStore();
      expect(auth.nombreUsuario).toBe("Invitado");
    });
  });

  describe("guardarSesion", () => {
    it("debe guardar token, usuario y cliente", () => {
      const auth = useAuthStore();
      const respuesta = {
        token: "test-token-123",
        usuario: { id: 1, nombres: "Juan", apellidos: "Pérez", correo: "juan@test.com" },
        cliente: { id: 1, nombre: "Cliente Test" },
      };

      auth.guardarSesion(respuesta);

      expect(auth.token).toBe("test-token-123");
      expect(auth.usuario).toEqual(respuesta.usuario);
      expect(auth.cliente).toEqual(respuesta.cliente);
      expect(auth.estaAutenticado).toBe(true);
    });

    it("debe manejar respuesta sin token", () => {
      const auth = useAuthStore();
      const respuesta = {
        usuario: { id: 1, nombres: "Juan" },
      };

      auth.guardarSesion(respuesta);

      expect(auth.token).toBeNull();
      expect(auth.usuario).toEqual(respuesta.usuario);
      expect(auth.estaAutenticado).toBe(false);
    });
  });

  describe("actualizarPerfil", () => {
    it("debe actualizar usuario sin cambiar cliente", () => {
      const auth = useAuthStore();
      auth.guardarSesion({
        token: "token-123",
        usuario: { id: 1, nombres: "Juan" },
        cliente: { id: 1, nombre: "Cliente" },
      });

      auth.actualizarPerfil({
        usuario: { id: 1, nombres: "Juan Actualizado" },
      });

      expect(auth.usuario.nombres).toBe("Juan Actualizado");
      expect(auth.cliente.nombre).toBe("Cliente");
    });

    it("debe actualizar cliente sin cambiar usuario", () => {
      const auth = useAuthStore();
      auth.guardarSesion({
        token: "token-123",
        usuario: { id: 1, nombres: "Juan" },
        cliente: { id: 1, nombre: "Cliente" },
      });

      auth.actualizarPerfil({
        cliente: { id: 1, nombre: "Cliente Actualizado" },
      });

      expect(auth.usuario.nombres).toBe("Juan");
      expect(auth.cliente.nombre).toBe("Cliente Actualizado");
    });
  });

  describe("cerrarSesion", () => {
    it("debe limpiar token, usuario y cliente", () => {
      const auth = useAuthStore();
      auth.guardarSesion({
        token: "token-123",
        usuario: { id: 1, nombres: "Juan" },
        cliente: { id: 1, nombre: "Cliente" },
      });

      auth.cerrarSesion();

      expect(auth.token).toBeNull();
      expect(auth.usuario).toBeNull();
      expect(auth.cliente).toBeNull();
      expect(auth.estaAutenticado).toBe(false);
    });
  });

  describe("computed properties", () => {
    it("debe detectar el rol correctamente", () => {
      const auth = useAuthStore();

      auth.guardarSesion({
        token: "token-123",
        usuario: { rol: "cliente" },
      });
      expect(auth.esCliente).toBe(true);
      expect(auth.esCoordinador).toBe(false);
      expect(auth.esAnalista).toBe(false);

      auth.cerrarSesion();
      auth.guardarSesion({
        token: "token-123",
        usuario: { rol: "coordinador" },
      });
      expect(auth.esCliente).toBe(false);
      expect(auth.esCoordinador).toBe(true);
      expect(auth.esAnalista).toBe(false);
    });
  });
});