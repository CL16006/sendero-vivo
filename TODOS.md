# TODOS — Sendero Vivo

## Arquitectura y Motor 3D

### Extraer `PlayerController` y `WildlifeController` fuera de `WorldEngine.ts`
- **Qué:** Mover la cinemática/nado del jugador (~445 líneas) y los 5 rigs de locomoción de fauna (~370 líneas) desde `src/game/WorldEngine.ts` hacia controladores propios (`src/game/engine/PlayerController.ts` y `src/game/engine/WildlifeController.ts`).
- **Por qué:** Tras extraer `EnvironmentDirector.ts`, `biomeHealth.ts`, `eventScheduler.ts`, `worldWater.ts` y `speciesGating.ts`, `WorldEngine.ts` aún concentra física de movimiento y animación de fauna. Separar ambos dominios dejará el orquestador por debajo de ~2,000 líneas y permitirá pruebas unitarias aisladas de colisiones y rutas.
- **Pros:** Mejor separación de responsabilidades, menor radio de impacto en cambios futuros de movimiento/sigilo y código más legible.
- **Cons:** Tocar colisiones, salto, nado y sigilo exige cobertura dedicada para no introducir regresiones de movimiento.
- **Contexto:** Decidido en `/plan-eng-review` (commit base `d0df8a2`). El punto de entrada será extraer `updatePlayer()` y `updateSpeciesAndProps()` de `src/game/WorldEngine.ts`.
- **Depende de:** Implementación y verificación de `T1–T10` del plan de Ecosistema Vivo por Capas.

## Diseño y Sistema Visual

### Documentar sistema visual en `DESIGN.md`
- **Qué:** Ejecutar `/design-consultation` para crear `DESIGN.md` en la raíz del proyecto formalizando paleta (`#0d1511`, `#0e1511/92`, `#f4f1ea`), tipografías (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`), tokens de biomas (`BIOME_LABELS`), reglas HUD y presupuestos responsive (`1280×720` y `390×844`).
- **Por qué:** Hoy los tokens viven implícitos en `src/index.css`, `src/App.tsx` y `src/game/worldData.ts`; documentarlos evita deriva visual al añadir nuevas pantallas o modales.
- **Pros:** Fuente única de verdad para futuras iteraciones de UI y auditorías `/design-review`.
- **Cons:** Requiere una sesión dedicada sin impacto directo inmediato en gameplay.
- **Contexto:** Detectado durante el Pass 5 de `/plan-design-review` al alinear `EventBannerChip.tsx` y `MapRadarModal.tsx` con los tokens existentes.
- **Depende de:** Sin bloqueos.
