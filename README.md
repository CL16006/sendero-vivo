# Sendero Vivo — Exploración Ecológica 3D

Aplicación web interactiva en 3D desarrollada con **React**, **TypeScript** y **Three.js**, donde exploras un ecosistema vivo compuesto por siete biomas, catalogas especies de flora y fauna, recolectas muestras de campo, analizas cadenas tróficas y completas misiones de restauración ecológica.

**Demo en vivo:** [https://sendero-vivo.netlify.app/](https://sendero-vivo.netlify.app/)

---

## Características principales

- **Mundo 3D procedural con Three.js:** Terreno continuo con altura variable, cuerpos de agua, vegetación, fauna animada, partículas atmosféricas y audio procedural integrado.
- **7 biomas explorables:**
  - **Bosque Templado** — Pinos, robles y estación base.
  - **Humedal y Laguna** — Aguas someras, juncos y aves acuáticas.
  - **Pradera Alpina** — Laderas soleadas, mirador y polinizadores.
  - **Claro Ancestral** — Ruinas cubiertas de musgo y bioluminiscencia.
  - **Cañón de Basalto** — Columnas volcánicas, géiseres y flora árida.
  - **Costa de Manglar** — Pozas de marea, escollera y aves marinas.
  - **Volcán Cumbre de Fuego** — Sendero de ascenso en espiral, fumarolas, cráter y flora extremófila.
- **6 herramientas de campo desbloqueables (`1`–`6`):**
  1. **Escáner de Campo:** Registra especies cercanas y lee placas geológicas.
  2. **Kit de Muestras:** Recolecta agua, suelo, ADN y esporas para analizar en laboratorio.
  3. **Binoculares Ópticos:** Zoom de largo alcance (`F`) para escanear fauna esquiva a distancia sin asustarla.
  4. **Cámaras Trampa:** Coloca hasta 3 cámaras (`F`) que fotografían fauna nocturna y esquiva.
  5. **Traje de Buceo:** Aumenta la velocidad de nado (+45%) y el alcance en aguas profundas.
  6. **Dron Ecológico:** Pilota un dron aéreo (`F`) para explorar riscos volcánicos y escanear desde el aire.
- **Módulos de investigación y progreso:**
  - **Guía de Campo (`C`):** Catálogo ilustrado de especies descubiertas e información ecológica.
  - **Laboratorio (`L`):** Análisis de muestras recolectadas y elaboración de remedios para curar fauna afectada.
  - **Red Trófica:** Mapa de relaciones ecológicas y vínculos entre productores, consumidores y descomponedores.
  - **Mapa y Radar (`M`):** Vista táctica del terreno, biomas, estaciones y puntos de interés.
  - **Misiones y Clima dinámico:** Ciclo de hora del día, condiciones climáticas y guardado automático en `localStorage`.

---

## Stack tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8 |
| **Motor 3D** | Three.js |
| **Estilos e Iconos** | Tailwind CSS v4, Lucide React, Motion |
| **Gestor / Runtime** | Bun / Node.js |

---

## Controles

| Acción | Tecla / Entrada |
| :--- | :--- |
| **Moverse** | `W` `A` `S` `D` / Flechas |
| **Saltar** | `Espacio` |
| **Agacharse / Sigilo** | `Z` o `Ctrl` izquierdo |
| **Interactuar / Escanear** | `E` |
| **Usar herramienta equipada** | `F` |
| **Cambiar herramienta** | `1` – `6` |
| **Rotar cámara / Zoom** | Arrastrar con el ratón / Rueda |
| **Abrir Mapa y Radar** | `M` |
| **Abrir Guía de Campo** | `C` |
| **Abrir Laboratorio** | `L` |
| **Ocultar / mostrar barra inferior** | `H` |
| **Cerrar modales** | `Esc` |

---

## Estructura del proyecto

```text
sendero-vivo/
├── index.html                  # Documento base y fuentes tipográficas
├── package.json                # Dependencias y scripts de desarrollo
├── vite.config.ts              # Configuración de Vite y Tailwind CSS
├── .env.example                # Plantilla de variables de entorno
└── src/
    ├── App.tsx                 # Estado principal, HUD, persistencia y modales
    ├── main.tsx                # Punto de entrada de React
    ├── index.css               # Estilos globales
    ├── components/             # Interfaz: brújula, dock, mapa, guía, lab, red trófica
    └── game/
        ├── WorldEngine.ts      # Motor 3D Three.js, físicas, cámara y ciclo del juego
        ├── worldData.ts        # Catálogo de biomas, especies, misiones y herramientas
        ├── models.ts           # Generación procedural de modelos 3D
        ├── textures.ts         # Texturas procedurales
        ├── audio.ts            # Motor de sonido ambiental y efectos
        └── types.ts            # Definiciones de tipos TypeScript
```

---

## Instalación y ejecución local

### Requisitos previos

- [Node.js](https://nodejs.org/) (v20+) o [Bun](https://bun.sh/)

### Pasos

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/CL16006/sendero-vivo.git
   cd sendero-vivo
   ```

2. **Instalar dependencias:**
   ```bash
   bun install
   # o con npm:
   npm install
   ```

3. **Configurar variables de entorno (opcional):**
   Copia `.env.example` a `.env.local` si deseas definir `GEMINI_API_KEY` o `APP_URL`:
   ```bash
   cp .env.example .env.local
   ```

4. **Iniciar el servidor de desarrollo:**
   ```bash
   bun run dev
   # o con npm:
   npm run dev
   ```

---

## Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `bun run dev` | Inicia el servidor de desarrollo de Vite en el puerto `3000` |
| `bun run build` | Compila la aplicación para producción en `dist/` |
| `bun run preview` | Previsualiza el build de producción |
| `bun run lint` | Ejecuta verificación de tipos con TypeScript (`tsc --noEmit`) |
| `bun run clean` | Elimina `dist/` y `server.js` |
