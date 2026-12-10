# Design System — Sendero Vivo

## Product Context
- **What this is:** Aplicación web interactiva 3D en tiempo real (React 19, Three.js, Tailwind CSS v4) de exploración ecológica a través de siete biomas reactivos, donde el jugador cataloga flora y fauna, recolecta muestras, analiza redes tróficas y completa misiones de restauración.
- **Who it's for:** Jugadores curiosos, estudiantes y amantes de la naturaleza interesados en ciencia ciudadana, observación de ecosistemas y exploración contemplativa.
- **Space/industry:** Juegos interactivos de exploración ecológica y bitácoras de campo digitales (*Alba: a Wildlife Adventure*, *Firewatch*, *The Long Dark*, *Subnautica*, guías botánicas editoriales oscuras).
- **Project type:** Web app 3D con HUD periférico minimalista y modales editoriales de investigación.
- **Memorable anchor:** *Bitácora botánica serena flotando sobre un mundo 3D vivo sin ruido visual.*

## Aesthetic Direction
- **Direction:** Editorial Orgánico / Bitácora Botánica Nocturna.
- **Decoration level:** Intencional — bordes finos completos de `1px` (`white/12`–`white/15`), scrollbars sutiles (`.forest-scroll`) y halos SVG a baja opacidad (`~0.12`) bajo marcadores interactivos.
- **Mood:** Calma de cuaderno naturalista impreso combinada con rigor técnico de campo; la luz y el color saturado provienen del entorno 3D, mientras la interfaz permanece discreta y respirable.
- **Anti-patterns prohibidos:** Gradientes morados/violetas decorativos, `border-left` gruesos de acento (`3px+`), círculos decorativos detrás de iconos, tarjetas de características en grilla genérica y radios burbuja uniformes.
- **Reference archetypes:** *Firewatch* (diegesis y economía espacial), *Alba* (colección sin estrés), *The Long Dark* (HUD periférico discreto), diseño editorial botánico oscuro (*Theophrastus / Silva*).

## Typography
- **Display / Hero / Especies:** `Fredoka` (pesos `500`, `600`, `700`) — sustituye la serif formal previa por una voz amigable, orgánica y lúdica propia de un juego de exploración natural.
- **Body / UI:** `Nunito` (pesos `400`, `500`, `600`, `700`) — lectura ágil, cálida y nítida en fichas ecológicas, controles del HUD, chips y botones.
- **UI / Labels:** `Nunito` (para etiquetas legibles) y `JetBrains Mono` en micro-etiquetas técnicas (`uppercase tracking-wider`).
- **Data / Tables / Telemetría:** `JetBrains Mono` (`400`, `500`, `600`) con `font-variant-numeric: tabular-nums` (clase `.font-mono-tabular`) — obligatorio en brújula (`TopCompass`), cronómetros de eventos (`EventBannerChip`), conteos de progreso, coordenadas y mediciones de laboratorio para evitar saltos de ancho.
- **Code:** `JetBrains Mono`.
- **Loading:** Google Fonts en `index.html` (`Fredoka`, `Nunito`, `JetBrains Mono`) con fallback en `src/index.css` (`--font-display`, `--font-sans`, `--font-mono`).
- **Scale:**
  - `Display Hero`: `32px–48px` (`2rem–3rem`), `line-height: 1.1`, `Fredoka 700`
  - `Modal H2`: `24px` (`1.5rem`, `text-2xl`), `line-height: 1.2`, `Fredoka 600–700`
  - `Species / Section H3`: `18px–22px` (`1.125rem–1.375rem`), `Fredoka 600` o `Nunito 700`
  - `Body`: `14px` (`0.875rem`, `text-sm`), `line-height: 1.6`, `Nunito 400–500`
  - `UI Control / Chip`: `12px–13px` (`0.75rem–0.8125rem`), `Nunito 600`
  - `Telemetry / Micro`: `11px–12px` (`0.6875rem–0.75rem`), `JetBrains Mono 500` (`tabular-nums`)

## Color
- **Approach:** Cromo restringido y silencioso + acentos semánticos reservados exclusivamente para los 7 biomas y eventos ecológicos.
- **Canvas & Surfaces (Dark Default):**
  - Canvas base: `#0d1511` (musgo-obsidiana raíz en `html`/`body` y escena).
  - Superficie folio / modales / HUD pills: `#0e1511` (modales sólidos) y `#0e1511/92` (pills flotantes `EventBannerChip`, dock).
  - Superficie brújula: `#0d1410/88` (`TopCompass`).
  - Superficie elevada / hover: `#152019` (hover en botones de HUD) y `white/4`–`white/6` en tarjetas internas.
  - Fondo radar táctico: `#09111a` (`MapRadarModal` SVG).
- **Text Ink:**
  - Primario: `#f4f1ea` (pergamino cálido, nunca `#ffffff` puro en cuerpo largo).
  - Secundario: `#d6d3c9` (descripciones y etiquetas activas).
  - Metadatos / Muted: `#a5a399` y `#8b8980` (`#9c9a90` en notas secundarias).
- **Primary UI Accent:** `#34d399` (Emerald Bosque) — foco (`focus-visible:ring-emerald-400`), CTA principal (`bg-emerald-600` / `#34d399`), indicador central de brújula y salud óptima.
- **Semantic:**
  - Success / Ventana post-evento: `#34d399` (`emerald-400` / `emerald-200`)
  - Warning / Aviso próximo: `#fbbf24` (`amber-300` / `amber-400`)
  - Error / Alerta crítica: `#fb7185` (`rose-400`)
  - Info / Agua y análisis: `#38bdf8` (`sky-400`)
- **Biome Tokens (`BIOME_LABELS` en `src/game/worldData.ts` — uso estricto en identidad de bioma, eventos globales y halos SVG):**
  - `bosque` (Bosque Templado): `#34d399`
  - `humedal` (Humedal y Laguna): `#38bdf8`
  - `pradera` (Pradera Alpina): `#fbbf24`
  - `claro` (Claro Ancestral): `#a78bfa`
  - `canon` (Cañón de Basalto): `#fb7185`
  - `costa` (Costa de Manglar): `#2dd4bf` (evento `marea`)
  - `volcan` (Volcán Cumbre de Fuego): `#f97316` (evento `pulso_volcanico`)
- **Light Mode / Estrategia de Alternancia:** Modo nocturno (`#0d1511`) es el estándar por inmersión sobre el canvas 3D. Si se implementa un modo de impresión o lectura diurna ("Pergamino Diurno"), usar fondo `#f4f1ea`, superficie `#ebe6da`, tinta `#14211a` y reducir saturación de los 7 acentos de bioma en 10–20% para mantener contraste WCAG AA.

## Spacing
- **Base unit:** `4px`.
- **Density:** Compacta-cómoda en HUD periférico para maximizar visibilidad del 3D; espaciosa en modales de lectura editorial (`p-4` a `p-6`, `gap-4`).
- **Scale:** `2xs (2px)`, `xs (4px)`, `sm (8px)`, `md (16px)`, `lg (24px)`, `xl (32px)`, `2xl (48px)`, `3xl (64px)`.
- **Touch targets:** Mínimo `44px × 44px` (`min-h-[44px]`) en controles interactivos móviles (`EventBannerChip` variante `mobile`, botones de dock móvil).

## Layout
- **Approach:** Híbrido — HUD flotante periférico sin obstruir el centro del viewport 3D + grilla disciplinada dentro de modales.
- **Responsive Budgets:**
  - **Desktop (`1280×720`):** >85% del viewport libre. `TopCompass` centrado arriba (`top-4`, `hidden md:flex`), tarjeta de bioma arriba izquierda, `EventBannerChip` arriba derecha (`top-4 right-4`). Rail vertical de **Bitácora** en el borde derecho centrado (`right-4 top-1/2`, `hidden md:flex`) con Diario, Laboratorio, Red Trófica, Misiones, Mapa y Volcán. Chip de **ecosistema** abajo derecha (`bottom-3 right-4`, `hidden md:flex`) con hora, clima, Auto, Base y audio, y popover de ajustes. Belt de equipo `1–6` + Sigilo abajo centrado, desplazado a la izquierda en `md`–`xl` (`calc(50% - 160px)` / `calc(50% - 80px)`) para reservar el chip y recentrado en `2xl`. Pista de teclas abajo izquierda (`hidden xl:flex`). El dock se colapsa con `H`; en estado colapsado el rail y el chip quedan con `opacity-0` + `inert` para no recibir foco. Modales centrados hasta `max-w-5xl` y `max-h-[88vh]`.
  - **Mobile (`390×844`):** `TopCompass`, rail de Bitácora y chip de ecosistema ocultos (`hidden md:*`). El belt muestra `1–6` + Sigilo en una sola fila sin scroll horizontal: los hotkeys numéricos y `[Z]` se ocultan bajo `sm` (en táctil no aplican). Sobre el belt, una fila de tabs muestra el toggle `H` y `Bitácora` (`md:hidden`, `rounded-t-lg`, `min-h-[44px]` en el drawer); `Bitácora` abre un drawer (`w-[min(358px,92vw)]`) con los 6 módulos en grid de 2 columnas, hora/clima con Auto y Estación Base/audio. El drawer se cierra al tocar fuera, con `Escape` o al elegir un módulo (excepto los ajustes de clima/hora, que permanecen abiertos para ajustes múltiples). `EventBannerChip` se apila debajo de la tarjeta de bioma (`md:hidden`, ancho completo con `min-h-[44px]`), sin superposición con controles táctiles ni belt inferior.
  - **Controles táctiles (`isTouchDevice`):** joystick analógico de `112px` abajo izquierda (`bottom-28`, `touch-none`, `pointer capture`, zona muerta `14%`, knob `48px`) que emite `x`/`z` continuos con diagonales; acciones Sigilo, Equipo, Saltar y Escanear abajo derecha con `min-h-[44px]`. El joystick y las acciones se ocultan al colapsar el dock (`H`). El prompt contextual de interacción sube a `bottom: 236px` en táctil para no cubrir el joystick.
- **Grid:** 12 columnas / `grid-cols-1 lg:grid-cols-12` o `md:grid-cols-12` dentro de modales de archivo y detalle.
- **Max content width:** `max-w-5xl` (`1024px`) para modales amplios (`FieldGuideModal`, `LabModal`, `FoodWebModal`); `max-w-3xl` / `max-w-2xl` para `MissionsModal` y `MapRadarModal`.
- **Border radius:** Escala jerárquica — `sm: 6px` (`rounded-md`, tabs/inputs pequeños), `md: 8px–12px` (`rounded-lg` / `rounded-xl`, botones, tarjetas internas y pills HUD), `lg: 16px` (`rounded-2xl`, contenedores de modales), `full: 9999px` (barras de progreso, puntos indicadores y scrollbar thumb).

## Motion
- **Approach:** Intencional — transiciones funcionales que refuerzan calma sin distraer del mundo 3D.
- **Easing:** Entrada `ease-out` (`cubic-bezier(0.16, 1, 0.3, 1)`), salida `ease-in`, desplazamiento `ease-in-out`.
- **Duration:** `micro (50–100ms)` para hovers/focos, `short (150–250ms)` para pills, tabs y botones (`transition-colors`), `medium (250–400ms)` para apertura/cierre de modales y dock.
- **Accessibility:** Respetar estrictamente `@media (prefers-reduced-motion: reduce)` ya definido en `src/index.css` (`0.01ms` en animaciones y transiciones) y usar `motion-reduce:animate-none` en elementos animados del HUD.

## Known Design Drift (Tracked)
- `src/components/LabModal.tsx` y `src/components/FoodWebModal.tsx` utilizan actualmente superficies azul pizarra (`bg-[#0b1116]`, `slate-800`, `slate-100`) heredadas de una iteración previa. Deben alinearse progresivamente al folio musgo-obsidiana (`#0e1511`, bordes `white/15`, texto `#f4f1ea`) para mantener coherencia de bitácora en toda la aplicación.

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-12-10 | Creación inicial de `DESIGN.md` con estética de Bitácora Botánica Nocturna (`#0d1511`, `#0e1511`, `#f4f1ea`, `Fraunces` / `Plus Jakarta Sans` / `JetBrains Mono`) | Formaliza los tokens emergentes en `src/index.css`, `index.html`, `worldData.ts`, `EventBannerChip.tsx` y `MapRadarModal.tsx` tras `/design-consultation` y vista previa HTML validada. |
| 2026-12-10 | Reservar los 7 colores de `BIOME_LABELS` solo para identidad ecológica, eventos globales y halos SVG; cromo base monocromo | Evita ruido cromático arcade y garantiza lectura instantánea de biomas y eventos activos. |
| 2026-12-10 | Registrar deriva de `LabModal.tsx` y `FoodWebModal.tsx` (`#0b1116` → `#0e1511`) | Unifica toda la experiencia bajo la misma metáfora de bitácora sin romper la señal científica de `JetBrains Mono`. |
| 2026-12-10 | Cambiar tipografía principal a `Fredoka` (display) + `Nunito` (cuerpo/UI), manteniendo `JetBrains Mono` | Sustituye la serif formal `Fraunces` por una tipografía amigable y orgánica más acorde a un juego 3D de exploración ecológica. |
| 2026-12-10 | Reorganizar el HUD: rail derecho de Bitácora, chip de ecosistema abajo derecha y belt de equipo; drawer de Bitácora en móvil | Separa navegación editorial (módulos) de estado ambiental y acciones de equipo, evita una barra inferior saturada y documenta el desplazamiento del belt en `md`–`xl` para no colisionar con el chip. |
| 2026-12-10 | Sustituir el D-pad táctil de 4 botones por un joystick analógico de `112px` | El D-pad de `36px` no cumplía el mínimo de `44px`, no permitía diagonales y podía dejar al jugador caminando al soltar el dedo fuera del botón; el joystick con pointer capture da movimiento continuo y predecible. |
