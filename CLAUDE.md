# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

WordPress plugin **"Cotizador Ecomodulares Pro"** (v15.0). A multi-step price configurator shortcode `[cotizador_ecomodulares]` for modular homes sold by Ecomodulares.cl. No build system, no package manager — plain PHP + vanilla JS loaded via WordPress enqueue.

## How to install / develop

This is a **WordPress plugin** — there is no standalone dev server. To work on it:

1. Copy the folder into `wp-content/plugins/ecomodulares-cotizador/`
2. Activate in WordPress admin → Plugins
3. Add shortcode `[cotizador_ecomodulares]` to any page
4. Admin panel appears under **Ecomodulares** in WP-Admin sidebar

There are no build steps, no `npm install`, no linting commands. Edit PHP/JS/CSS files directly.

## Workflow de cambios

**Cómo se trabaja en este proyecto:**

1. Se editan los archivos localmente en `C:\Users\Gamer\Downloads\ecomodularesDesarrollo\`
2. Los cambios se pushean a GitHub: `https://github.com/francoogb/EcomodularesDesarrollo.git`
3. El cliente sube manualmente los archivos modificados al servidor de producción (WordPress)
4. **No hay CI/CD ni deploy automático** — el cliente sube los archivos a mano vía FTP o panel de hosting

**Archivos que más se modifican:**
- `ecomodulares-cotizador.php` — HTML del shortcode, vistas, estructura
- `assets/style.css` — TODO el CSS frontend
- `js/main.js` — navegación entre vistas
- `js/store.js` — precios, catálogo, estado global
- `js/step_constructor.js` — lógica del constructor y PDF
- `eco-admin.php` — panel de administración WordPress

**Regla de deploy:** Cuando se termina una sesión de cambios, se le dice al cliente exactamente qué archivos subir. El cliente no sube todos los archivos, solo los modificados.

## Architecture

### User flow (6 screens, controladas por `main.js`)

```
view-ubicacion → view-seleccion → view-pre-configuracion → view-constructor
   (Step 1)         (Step 2)           (Step 2.5)              (Step 3)
 StepUbicacion   selectProjectType()   StepFilter          StepConstructor

                      ↓ (si elige SIP)
                   view-sip
                  (vista estática)
```

- Cada vista es un `<div>` en el shortcode HTML (renderizado por `eco_shortcode_cotizador()`).
- La navegación se hace toggling `display` en esos divs — nunca con routing ni page reload.
- `main.js` es dueño de todas las transiciones. Los archivos de paso individual NO deben navegar directamente.

### Vista SIP (`view-sip`) — importante

`view-sip` es una **vista estática informativa**, no tiene configurador. Estructura:

```
#view-sip (position:relative, height:100vh via main.js inline style)
├── grid background (position:absolute, inset:0)
├── .eco-left-toolbar  → botón VOLVER (goBackToSeleccion())
├── .eco-right-toolbar → botón SALIR (location.reload())
├── .sip-title-bar (position:absolute, top:30px) → título + 5 cajitas de beneficios
├── .sip-content-wrapper (flex:1, padding-top:190px)
│   └── .tiny-main-layout (3 columnas: panel | slideshow | panel)
│       ├── .tiny-side-panel → "KIT SIP INCLUYE"
│       ├── .tiny-visual-center → .sip-slideshow (4 imgs auto-rotate)
│       └── .tiny-side-panel → "VENTAJAS DEL SISTEMA"
└── .eco-bottom-bar (position:relative) → stats técnicos + botón COTIZAR
```

**Reglas CSS clave para SIP:**
- `main.js` setea `height:100vh; overflow:hidden` vía inline style al abrir la vista
- En mobile (≤1000px) el CSS override con `height:auto !important; overflow-y:auto !important` para permitir scroll
- `.eco-left-toolbar` y `.eco-right-toolbar` tienen override `top:33px !important; display:block !important` para SIP (las reglas globales los ocultan a <1435px)
- `.sip-benefits-row` tiene scroll horizontal (overflow-x:auto) desde ≤900px
- Los toolbars se ocultan en SIP a ≤600px

### Data flow

1. **PHP → JS**: UF value y admin-saved prices se inyectan vía `wp_localize_script` en dos globals:
   - `ecoServerData.valorUF` — UF actual (fetched de mindicador.cl, cached 12h como transient `eco_uf_valor`)
   - `ecoAdminData` — precios, distancias, transport config desde WP options

2. **JS global state**: `EcoStore` (`js/store.js`) es la única fuente de verdad:
   - `EcoStore.state` — ubicacion, carrito[], UF value, version (elite|superior), displayMode (uf|clp)
   - `EcoStore.catalog` — modulos[], ecotiny[], templates[] con precios
   - `EcoStore.dbRegiones` — tabla de distancias hardcodeada (km desde Mantagua por comuna)
   - `EcoStore.applyAdminPrices()` — mergea `ecoAdminData` al catalog en el boot

3. **Precios siempre en CLP internamente.** La visualización UF es una capa de conversión JS/PHP. El admin panel guarda tanto CLP como UF (campos `elite_uf`, `superior_uf`, `equip_uf`). `applyAdminPrices()` usa los campos `_uf` directamente cuando están disponibles.

4. **displayMode** (`EcoStore.state.displayMode`): controla si el frontend y el PDF muestran precios en UF o CLP. El PDF lo respeta via `isCLP = this.state.displayMode === 'clp'` en `generateTechMemory()`.

### File roles

| File | Role |
|---|---|
| `ecomodulares-cotizador.php` | Plugin entry: enqueue scripts, shortcode HTML (todas las vistas), UF fetch |
| `eco-admin.php` | Todas las páginas WP-Admin: editor de precios (solo UF), distancias, config transporte |
| `js/store.js` | Estado global, catálogo, DB geográfica, price helpers |
| `js/main.js` | Navigation controller, `DOMContentLoaded` init, funciones de flujo, `goBackToSeleccion()` |
| `js/step_ubicacion.js` | Step 1: selects región/comuna, populate desde `EcoStore.dbRegiones` |
| `js/step_filter.js` | Step 2.5: filtrado/búsqueda de templates, carga template al cart |
| `js/step_constructor.js` | Step 3: módulos drag-to-canvas, cart, price totals, PDF/WhatsApp |
| `assets/style.css` | Todo el CSS frontend — incluyendo responsive SIP |

## Admin panel — convenciones

- Las tablas de Módulos y EcoTiny muestran **solo columnas UF** (no CLP ni equivalencias) para no confundir
- Al guardar, `eco_save_precios()` lee campos `modulos_uf` y `ecotiny_uf` del POST y almacena tanto CLP como UF
- `eco_localize_admin_data()` usa `elite_uf`/`superior_uf`/`equip_uf` directamente si están disponibles
- Migración de versión controlada con option `eco_prices_version`. Versión actual: `15.2`

## Known critical bugs — RESUELTOS (2026-05-12)

- **BUG-17** ✅: Rutas de assets corregidas.
- **BUG-08** ✅: AJAX `eco_send_quote` registrado; `nonce` y `ajaxUrl` localizados.
- **BUG-09** ✅: Llamadas `addModule()` reducidas a 3 args.
- **BUG-10** ✅: `getValorUF()` retorna `this.state.uf`.
- **BUG-11** ✅: `regKey` reemplazado por `region` en `getDistanciaKm()`.
- **BUG-14/15** ✅: `goBackToSelection()` y `goToConstructor()` definidas en `main.js`.
- **BUG-16** ✅: IDs de `recalculateTotal()` alineados con HTML; IVA 19% calculado.
- **BUG-20** ✅: `$ver = time()` → `$ver = '15.0'`.
- **BUG-22** ✅: `applyAdminPrices()` usa campos CLP y convierte a UF.
- **BUG-25** ✅: Transporte usa `EcoStore.config.transporte`.
- **BUG-27** ✅: Null check para `get_current_screen()` en `eco-admin.php`.
- **BUG-01** ✅: Llamadas directas a `eco_save_*()` eliminadas de funciones render.
- **BUG-28** ✅: Modal `#eco-modal-quote` agregado; botón COTIZAR conectado a `openQuoteModal()`.
- **BUG-29** ✅: `loadTemplateToConstructor()` asignaba campo incorrecto.
- **BUG-30** ✅: `selectProjectType('modular')` ahora muestra `view-pre-configuracion`.
- **BUG-31** ✅: Listener duplicado eliminado en `step_ubicacion.js`.
- **BUG-UF** ✅: Desfase UF en admin (103 UF en vez de 100) corregido — defaults usan UF actual, save guarda UF directa.
- **BUG-PDF** ✅: PDF respeta `displayMode` (CLP/UF) del frontend.

## WordPress options used

| Option key | Managed by |
|---|---|
| `eco_uf_valor` | Transient (12h), auto-fetched desde mindicador.cl |
| `eco_precios_modulos` | Admin → Precios Módulos tab |
| `eco_precios_ecotiny` | Admin → EcoTiny tab |
| `eco_distancias` | Admin → Distancias Comunas |
| `eco_costo_km` | Admin → Config. Transporte (default: 3000) |
| `eco_km_minimo` | Admin → Config. Transporte (default: 200) |
| `eco_prices_version` | Control de migración de precios (actual: `15.2`) |

## Pendiente — preguntar al cliente

- **¿Qué es "TINY 2D 2B"?** Aparece en tabla de precios EcoTiny con CAP 10 y 124 UF equipamiento. ¿Modelo nuevo o alias de "EcoTiny Doble 2D"? Si es nuevo: necesito m², precio Elite UF, precio Superior UF, descripción features, imagen URL.
- **Imágenes SIP reales** — el slideshow de `view-sip` usa imágenes genéricas de ecomodulares.cl como placeholder. Pedir URLs de imágenes específicas del Kit SIP al cliente.

## Security conventions

- All admin form saves use `check_admin_referer()` + `current_user_can('manage_options')`.
- All PHP output in HTML must use `esc_html()`, `esc_attr()`, or `intval()`. Never raw `<?= $var ?>` for user-controlled strings.
- JS strings inserted into DOM must use `textContent`, not `innerHTML`, unless HTML is intentional and the source is trusted.
