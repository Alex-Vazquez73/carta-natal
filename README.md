# La energía del Universo — app

Port a producción del prototipo `../La energía del Universo.dc.html`.
React 18 + Vite + TypeScript. Sin backend: todo el cálculo astronómico
ocurre en el navegador.

---

## Instalar

Este repositorio vive **fuera de Google Drive**, en `~/Sitio/carta-natal`
(Mac), junto al del archivo. Así que instalar no tiene ningún misterio:

```bash
cd ~/Sitio/carta-natal
npm install
```

### Por qué el repo no está en Drive

La carpeta del proyecto en Drive —`Claude AV/Publicados/carta-natal/`— guarda
el prototipo `.dc.html`, la guía de despliegue y el `_proyecto.yml`. **El
código no.** Y es deliberado.

Un `.git` son miles de archivos diminutos en cambio constante. Google Drive en
modo streaming los hidrata a destiempo y fabrica copias en conflicto; en un
`.md` eso es una molestia, pero en un `packfile` o en el `index` de Git deja el
repositorio inconsistente. Es la misma razón por la que el archivo vive en
`~/Sitio/archivo`.

La copia de seguridad no la hace Drive: la hacen GitHub y el clon de cada
máquina. Son tres copias, todas con el historial completo, que es más de lo que
Drive ofrecía.

### Trabajar en las dos máquinas

Con Git no hace falta que Drive sincronice nada. `git pull` al empezar,
`git push` al terminar. En Windows, clona donde prefieras fuera de `G:\`:

```bash
git clone git@github.com:Alex-Vazquez73/carta-natal.git
```

> **Nota histórica, por si te encuentras rastros.** Hasta el 2026-08-27 el
> código vivía dentro de Drive y este README pedía un enlace simbólico de
> `node_modules` a una carpeta local. Ese apaño ya no hace falta y se retiró.
> Tenía además un fallo: el destino del enlace debía llamarse `node_modules`,
> porque Node y Vite resuelven por *realpath* y suben desde la ruta física
> buscando carpetas con ese nombre. Si no, `vitest` fallaba con
> `Cannot find package '@vitest/utils'` teniendo el paquete en disco.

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
