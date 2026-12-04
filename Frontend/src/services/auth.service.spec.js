import {
  login,
  registrar,
  obtenerPerfil,
  cambiarContrasena,
  solicitarRecuperacion,
  consumirRecuperacion,
} from "./auth.service.js";
import * as apiService from "./api.service.js";

// Mock del api.service
vi.mock("./api.service.js", () => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
}));

describe("Auth Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("login", () => {
    it("debe llamar a post con la ruta correcta y credenciales", () => {
      const credenciales = { correo: "test@test.com", contrasena: "123456" };
      login(credenciales);

      expect(apiService.post).toHaveBeenCalledWith("/auth/login", credenciales);
    });
  });

  describe("registrar", () => {
    it("debe llamar a post con la ruta correcta y datos", () => {
      const datos = { correo: "nuevo@test.com", nombre: "Test", contrasena: "123456" };
      registrar(datos);

      expect(apiService.post).toHaveBeenCalledWith("/auth/registro", datos);
    });
  });

  describe("obtenerPerfil", () => {
    it("debe llamar a get con la ruta correcta", () => {
      obtenerPerfil();

      expect(apiService.get).toHaveBeenCalledWith("/auth/perfil");
    });
  });

  describe("cambiarContrasena", () => {
    it("debe llamar a patch con la ruta correcta y datos", () => {
      const datos = { actual: "123456", nueva: "654321" };
      cambiarContrasena(datos);

      expect(apiService.patch).toHaveBeenCalledWith("/auth/contrasena", datos);
    });
  });

  describe("solicitarRecuperacion", () => {
    it("debe llamar a post con la ruta /auditoria/recuperacion/solicitar", () => {
      const correo = "recuperar@test.com";
      solicitarRecuperacion(correo);

      expect(apiService.post).toHaveBeenCalledWith(
        "/auditoria/recuperacion/solicitar",
        { correo }
      );
    });
  });

  describe("consumirRecuperacion", () => {
    it("debe llamar a post con la ruta /auditoria/recuperacion/consumir", () => {
      const datos = { codigo: "123456", nueva: "654321", correo: "test@test.com" };
      consumirRecuperacion(datos);

      expect(apiService.post).toHaveBeenCalledWith(
        "/auditoria/recuperacion/consumir",
        datos
      );
    });

    it("debe aceptar token como parámetro alternativo", () => {
      const datos = { token: "legacy-token-123", nueva: "654321" };
      consumirRecuperacion(datos);

      expect(apiService.post).toHaveBeenCalledWith(
        "/auditoria/recuperacion/consumir",
        datos
      );
    });
  });
});