# Mate

Un framework de UI de vidrio esmerilado. Más de 70 componentes en CSS y JavaScript, sin dependencias y sin build obligatorio.

Mate toma la idea de Bootstrap (clases legibles, atributos `data-*`, un CSS y un JS) y le suma lo que casi ningún framework trae: paleta de comandos, OTP, uptime, gauge, terminal, dock con lupa, menú contextual, antes y después. Todo con la misma estética: paneles translúcidos, orbes oscuros que se encienden desde abajo y una sola variable de luz, `--glow`.

> El nombre viene de dos lados: el vidrio *mate* (esmerilado) y el mate que se ceba.

## Instalación

Copiá `dist/mate.css` y `dist/mate.js` a tu proyecto:

```html
<html lang="es" data-mode="night">
<head>
  <link rel="stylesheet" href="mate.css">
  <script src="mate.js" defer></script>
</head>
<body>
  <div class="backdrop"></div>
  …
</body>
</html>
```

El vidrio necesita algo detrás: `.backdrop` dibuja luces fuera de foco fijas al viewport. También podés usar tu propia foto o degradé.

Para los íconos, pegá el contenido de `dist/mate-icons.svg` al principio del `<body>` y usalos así:

```html
<svg class="icon"><use href="#i-home"/></svg>
```

La fuente sugerida es Geist, con Geist Mono para código (las dos están en Google Fonts). Si no las cargás, Mate usa Inter o las fuentes del sistema.

## Conceptos

**Luz.** Cada componente lee `--glow`. Las clases `glow-azul`, `glow-celeste`, `glow-yerba`, `glow-sol`, `glow-brasa`, `glow-malbec`, `glow-dulce`, `glow-accent` y `glow-none` la cambian en cualquier elemento y sus hijos. `--glow-k` regula cuánta luz escapa de orbes, botones y barras: `0` es sobrio, `1` es expresivo, y el valor por defecto es `.6`.

| Token | Color | Uso |
|---|---|---|
| `--azul` | `#2d6ae6` | acento por defecto |
| `--celeste` | `#74acdf` | info |
| `--yerba` | `#4fd18b` | éxito |
| `--sol` | `#f6b40e` | aviso |
| `--brasa` | `#ff5a4c` | peligro |
| `--malbec` | `#c56cf0` | acento alternativo |
| `--dulce` | `#e9a15f` | cálido |

**Texto sobre luz.** Botones sólidos, badges, checks, pasos y el día elegido del calendario eligen solos el color del texto según la luz que tienen de fondo: blanco sobre el azul, casi negro sobre los tonos claros. En navegadores sin colores relativos de CSS se usa `--on-accent`, que `Mate.accent()` ajusta al cambiar de acento.

**Modo.** `data-mode="night|day|auto"` en `<html>` o en cualquier contenedor. Los colores usan `light-dark()`, así que cambiar de modo es cambiar `color-scheme`, y un subárbol puede estar de día dentro de una página de noche. En `auto`, si el `<html>` tiene `data-theme="light|dark"` (lo ponen muchos visores y CMS), Mate lo sigue; si no, sigue al sistema.

**Forma.** Radios en `--r-xs`, `--r-sm`, `--r`, `--r-lg` y `--r-xl`. Botones, campos y segmentados usan `--r-control` (10px); con `999px` vuelven a ser píldoras.

**Vidrio.** `--blur` y `--sat` controlan el desenfoque. `data-glass="off"` lo vuelve sólido en ese subárbol, y Mate respeta `prefers-reduced-transparency` y `prefers-reduced-motion`.

**Capas.** Todo vive en `@layer mate.tokens, mate.base, mate.surfaces, mate.components, mate.utilities`. Cualquier CSS sin capa, como Tailwind o el tuyo, gana siempre. Para usarlo con Tailwind, cargá `mate.css` antes.

## Componentes

- **Superficies:** `glass`, `glass-thin`, `glass-thick`, `glass-clear`, `well`, `well-deep`, `orb`, `spotlight`, `backdrop`, `divider`
- **Acciones:** `btn` (sólido, tinte, fantasma, enlace, ícono, cargando), `btn-group`, `segmented`, `kbd`, copiar
- **Formularios:** `field`, `input`, `textarea`, `select` (de vidrio en Chromium), `input-wrap`, `input-group`, `check`, `radio`, `switch`, `range`, `stepper`, `otp`, `tags-input`, `swatches`, `rating`, `dropzone`
- **Navegación:** `sidebar` (riel de orbes que se abre en panel; `.sidebar-body` scrollea si el panel no entra), `navbar`, `tabs`, `breadcrumb`, `pagination`, `steps`, `dock`, `tabbar`, `menu`, menú contextual, `tree`, scrollspy
- **Overlays:** `dialog`, `drawer`, hoja inferior, `popover`, tooltips sin JS, `toast`, `palette` (⌘K)
- **Feedback:** `alert`, `banner`, `badge`, `dot`, contador, `progress`, `progress-stack`, `ring`, `spinner`, `dots`, `skeleton`, `empty`, `loader-mate`
- **Datos:** `card`, `tiles`, `avatar`, `avatar-group`, `list`, `table` ordenable, `stat`, `timeline`, `accordion`, `calendar`, `carousel`, `kv`, `chips`, `tag`
- **Infra:** `uptime`, `meter`, `gauge`, `spark`, `bars`, `signal`, `ping`, `terminal`
- **Extras:** `marquee`, `compare`, `notif-stack`, `ribbon`, `shimmer-text`
- **Utilidades:** `stack`, `row`, `cols`, `cols-auto`, `spread`, `pad`, `muted`, `faint`, `truncate`, `sr-only` y otras, con nombres elegidos para no chocar con Tailwind.

Abrí `index.html` para verlos todos en vivo, con el código de cada uno listo para copiar.

## Atributos

| Atributo | Qué hace |
|---|---|
| `data-open="#id"` / `data-close` | Abre o cierra un dialog, cajón, paleta, popover o sidebar |
| `data-tip`, `data-tip-pos` | Tooltip sin JS |
| `data-toast='{"title":"…","glow":"yerba"}'` | Muestra un toast |
| `data-copy`, `data-copy-target` | Copia un texto o el contenido de otro elemento |
| `data-mode-toggle` | Alterna día y noche |
| `data-accent="malbec"` | Cambia el acento global |
| `data-sidebar-toggle` | Abre o cierra un sidebar |
| `data-toggle="button"` | Alterna `aria-pressed` |
| `data-dismiss` | Cierra un aviso, toast o etiqueta |
| `data-contextmenu="#menu"` | Menú en el click derecho |
| `data-steps="#id"` + `data-go` | Avanza o retrocede un stepper |
| `data-carousel="prev\|next"` | Mueve un carrusel |
| `data-check-all` | Marca todas las filas de una tabla |
| `data-calendar`, `data-uptime`, `data-spark` | Componentes que se dibujan solos |
| `data-scrollspy` | Marca el link de la sección visible |
| `data-mate-persist` | En `<html>`: recuerda modo y acento |

Todo usa delegación de eventos, así que el HTML que agregues después también funciona. Para lo que se dibuja solo, llamá `Mate.init(elemento)`.

## JavaScript

```js
Mate.toast({ title: 'Deploy listo', body: 'main → producción', glow: 'yerba', icon: 'check' })
Mate.open('#mi-dialogo')
Mate.close('#mi-dialogo')
Mate.mode('day')          // 'day' | 'night' | 'auto'; sin argumento, lo lee
Mate.scheme()             // el modo que se ve: 'day' o 'night', con auto resuelto
Mate.accent('malbec')     // nombre de la paleta o cualquier color CSS
Mate.sidebar(el, true)
Mate.place(flotante, ancla, 'bottom-end')
Mate.init(contenedor)
Mate.t                    // textos de la interfaz, para traducir
```

Eventos con burbujeo: `mate:open`, `mate:close`, `mate:change`, `mate:mode`, `mate:accent`, `mate:copy`, `mate:toast`, `mate:complete`, `mate:sort`, `mate:spy`, `mate:dismiss`.

## Desarrollo

```sh
node build.mjs
```

Une `src/css/*.css` en `dist/mate.css` y `dist/mate.min.css`, copia `src/mate.js`, genera `dist/mate-icons.svg` y mete el sprite en `index.html`. No instala nada.

```
src/css/00-tokens.css      paleta, escala, modos, fallbacks
src/css/01-base.css        reset, tipografía, íconos, tooltips, backdrop
src/css/02-surfaces.css    vidrio, pozos, orbes
src/css/03..10-*.css       componentes
src/css/11-utilities.css   luces y utilidades
src/mate.js                comportamiento
src/icons.svg              79 íconos de trazo
```

## Navegadores

Pensado para navegadores actuales. Lo más nuevo se usa como mejora: `appearance: base-select`, `interpolate-size`, `::details-content` y `@starting-style` mejoran la experiencia donde existen, y sin ellos todo sigue funcionando.

## Licencia

MIT
