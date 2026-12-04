# Testing Frontend - LABFICAT

## Stack de Testing

- **Framework**: Vitest v5.x
- **Environment**: Happy DOM
- **Utils**: @vue/test-utils, @testing-library/vue

## Scripts disponibles

```bash
npm run test       # Ejecuta Vitest en modo watch (interactivo)
npm run test:run   # Ejecuta todos los tests una sola vez
npm run test:ui    # Abre la UI de Vitest
```

## Estructura de tests

Los archivos de test siguen la convención:

```
src/
├── store/
│   ├── Auth.js           # Store de autenticación
│   └── Auth.spec.js      # Tests del store
├── services/
│   ├── auth.service.js   # Servicio de auth
│   └── auth.service.spec.js  # Tests del servicio
└── tests/
    └── setup.js          # Configuración global de tests
```

## Convenciones

1. **Nombre de archivos**: `*.spec.js` o `*.test.js`
2. **Ubicación**: Mismo directorio que el archivo bajo test
3. **Imports**: Usar `import.meta` para path absolutos con `@`

## Setup global (`src/tests/setup.js`)

Incluye mocks para:
- `window.matchMedia` (Quasar)
- `ResizeObserver` (Quasar)
- `IntersectionObserver` (scroll)
- `localStorage` y `sessionStorage` (persistencia)

## Ejemplo de test

```javascript
import { setActivePinia, createPinia } from "pinia";
import { useAuthStore } from "./Auth.js";

describe("Auth Store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("debe tener token como null al inicio", () => {
    const auth = useAuthStore();
    expect(auth.token).toBeNull();
  });
});
```

## Cobertura de código

Para generar reporte de cobertura:

```bash
npm run test:run -- --coverage
```

El reporte se generará en `coverage/` con formatos:
- `html/` - Reporte visualizable
- `lcov.info` - Para CI/CD

## CI/CD

Para integrar en pipelines, usa:
```bash
npm run test:run -- --coverage --reporter=github
```

## Buenas prácticas

1. **Tests unitarios**: Enfocados en una unidad de código a la vez
2. **Mockear dependencias**: Usar `vi.mock()` para servicios externos
3. **Limpiar mocks**: Usar `vi.clearAllMocks()` en `beforeEach`
4. **Naming**: Describir el comportamiento esperado, no la implementación