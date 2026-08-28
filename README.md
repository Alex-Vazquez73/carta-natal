# La energía del Universo — app

Port a producción del prototipo `../La energía del Universo.dc.html`.
React 18 + Vite + TypeScript. Sin backend: todo el cálculo astronómico
ocurre en el navegador.

---

## ⚠️ Antes de instalar: `node_modules` y Google Drive

Esta carpeta vive dentro de Google Drive en modo streaming, sincronizada
entre tu Mac y tu Windows. `node_modules` son decenas de miles de archivos
pequeños: si dejas que Drive los sincronice, vas a tener sincronización
eterna, copias en conflicto y builds corruptos al cambiar de máquina.

**El código fuente sí debe estar en Drive** (son unos pocos KB y quieres
editarlo desde ambas máquinas). `node_modules` no.

La solución es un enlace simbólico a un directorio local fuera de Drive.
Hazlo **una vez en cada máquina**, antes del primer `npm install`.

### Mac

```bash
mkdir -p ~/.node-cache/carta-natal/node_modules
cd "$HOME/Library/CloudStorage/GoogleDrive-alejvz@gmail.com/My Drive/Claude AV/01_Proyectos/Activos/carta-natal/app"
ln -s ~/.node-cache/carta-natal/node_modules node_modules
npm install
```

> La carpeta se llama **`My Drive`** en este Mac, no `Mi unidad`: Google Drive
> for Desktop la nombra según el idioma del sistema, y en Windows sí aparece
> traducida. Si `cd` falla, comprueba el nombre real con
> `ls "$HOME/Library/CloudStorage/GoogleDrive-alejvz@gmail.com/"`.

### Windows (PowerShell **como administrador**)

```powershell
mkdir "$env:LOCALAPPDATA\node-cache\carta-natal\node_modules" -Force
cd "G:\Mi unidad\Claude AV\01_Proyectos\Activos\carta-natal\app"
New-Item -ItemType Junction -Path node_modules -Target "$env:LOCALAPPDATA\node-cache\carta-natal\node_modules"
npm install
```

> **La carpeta de destino tiene que llamarse `node_modules`.** No es capricho
> de nomenclatura. Node y Vite resuelven los módulos por *realpath*: al
> importar, siguen el enlace hasta la ruta física y desde ahí suben buscando
> carpetas llamadas `node_modules`. Si el destino se llama `carta-natal`,
> `vitest` arranca desde `~/.node-cache/carta-natal/vitest/` y sube hasta la
> raíz del disco sin encontrar jamás a sus propios paquetes.
>
> El síntoma no señala la causa: `Cannot find package '@vitest/utils'` con el
> paquete presente en disco, y una veintena de errores de tipos en archivos
> que están perfectamente. Ocurrió el 2026-08-27.

> **Comprueba el enlace después de instalar.** `npm install` puede sustituir
> el symlink por una carpeta real —pasó el 2026-08-27, dejando 131 MB dentro
> de Drive—. Verifícalo con `ls -ld node_modules`: debe empezar por `l` y
> mostrar la flecha. Si es un directorio de verdad, sácalo:
>
> ```bash
> mv node_modules ~/.node-cache/carta-natal/node_modules
> ln -s ~/.node-cache/carta-natal/node_modules node_modules
> ```

`node_modules` y `dist` ya están en `.gitignore`, así que Git tampoco los verá.

---

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con HMR en `localhost:5173` |
| `npm run build` | Comprueba tipos y compila a `dist/` |
| `npm run preview` | Sirve el build de producción en local |
| `npm run typecheck` | Solo comprobación de tipos, sin compilar |
| `npm test` | Suite Vitest (tests del núcleo astronómico) |
| `npm run test:watch` | Tests en modo watch |

---

## Estructura

```
src/
├── astro/        Núcleo astronómico. TypeScript puro, cero dependencias,
│                 cero React. Es el corazón de la app y se testea aparte.
├── components/   Componentes reutilizables (fondo, tooltips, tarjetas…)
├── screens/      Una pantalla por pestaña de navegación
├── hooks/        useHover, usePersistedState, useMediaQuery
└── styles/       tokens.ts (design system) + global.css (reset y keyframes)
```

### La regla del módulo `astro/`

`src/astro/` no importa React, no toca el DOM y no sabe que existe una UI.
Recibe datos de nacimiento y devuelve objetos planos. Esto no es purismo:
es lo que permite testear la parte que de verdad puede estar mal —los
cálculos— sin montar un solo componente.

### La regla de los tokens

Ningún componente escribe un color a mano. Todo hex, gradiente, radio y
duración de animación sale de `src/styles/tokens.ts`. Si un valor no está
ahí, se añade ahí primero.

---

## Decisiones de arquitectura

**Estilos inline, no Tailwind ni CSS Modules.** El prototipo ya está escrito
como style objects, y el diseño usa gradientes de cuatro paradas,
`conic-gradient`, `backdrop-filter` y keyframes propios. En Tailwind todo eso
acaba en clases arbitrarias `[...]`, que es lo peor de ambos mundos. Solo va a
`global.css` lo que no puede expresarse inline: pseudo-elementos,
pseudo-clases y `@keyframes`.

**Vite, no Next.js.** No hay backend, no hay SSR que ganar. El cálculo depende
de `Intl` y `localStorage`, ambos exclusivos del cliente.

**Fuentes autohospedadas vía `@fontsource`.** El prototipo las cargaba con un
`<link>` a Google Fonts. Autohospedarlas elimina una petición a terceros y
mantiene la app funcional sin red — que es todo el sentido de calcular en el
navegador.

---

## Lo que este port corrige respecto al prototipo

El prototipo es una referencia de diseño de alta fidelidad, no código de
producción. Estas limitaciones suyas **no se heredan**:

- **Accesibilidad.** Los tooltips de la rueda y de los cuadrantes solo
  respondían a `onMouseEnter` — sin teclado, sin touch. En móvil la pantalla
  estrella era decorativa. Aquí se resuelven con foco y touch desde el diseño,
  no como parche.
- **Foco visible.** No existía ningún indicador. Ahora hay `:focus-visible`
  dorado en todo elemento interactivo.
- **`prefers-reduced-motion`.** El fondo tiene tres blobs animados, estrellas
  parpadeando y dos SVG rotando en bucle. Ahora se congelan si el sistema lo
  pide.
- **Export.** `downloadChart` producía un SVG, que nadie puede compartir.
  Se añade PNG.
- **Geocoding.** Las 49 ciudades hardcodeadas pasan a búsqueda real vía
  Open-Meteo, con fallback a casas Whole Sign en latitudes circumpolares,
  donde Placidus es matemáticamente indefinido.

---

## Búsqueda de ciudades

Funciona en dos capas, y el orden importa:

1. **Lista local** (`src/data/cities.ts`, 49 ciudades) — responde en el mismo
   fotograma en que el usuario teclea. Nombres curados en español.
2. **Open-Meteo** (`src/data/geocoding.ts`) — el resto del mundo, con 320 ms
   de retardo y cancelación de peticiones obsoletas.

Se eligió Open-Meteo sobre Nominatim porque no exige clave, no impone
atribución en pantalla, permite uso comercial y —lo decisivo— **devuelve el
identificador IANA de zona horaria** de cada resultado. Sin ese dato habría
que deducir la zona a partir de las coordenadas, lo que requiere una tabla de
polígonos de varios megabytes.

**Si la red falla, la lista local sigue funcionando.** Una app que calcula
íntegramente en el cliente no debería quedarse inservible porque un buscador
de ciudades esté caído. Hay un test que lo verifica generando una carta con
`fetch` rechazando siempre.

### La consecuencia inesperada del geocoding libre

Las 49 ciudades de la lista están todas por debajo de los 53° de latitud, así
que Placidus siempre estaba definido para ellas. Con búsqueda libre el usuario
puede escribir Tromsø (69.7° N), y ahí hay grados del zodiaco que nunca salen
ni se ponen: Placidus deja de tener solución.

`computeCusps` lo detecta y cae a Whole Sign, y la interfaz lo dice — al
elegir la ciudad y otra vez en la cabecera de la carta. Mostrar en silencio
unas casas que no son las que el usuario espera sería peor que no calcularlas.

---

## Estado

Ver `../_proyecto.yml` para el avance por fases.
