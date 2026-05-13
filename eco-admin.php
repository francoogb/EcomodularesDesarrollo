<?php
/**
 * Ecomodulares Admin Panel
 * Toggle global CLP ↔ UF
 */

// Migración one-time: elimina precios guardados con UF de referencia incorrecta
if ( get_option('eco_prices_version') !== '15.2' ) {
    delete_option('eco_precios_ecotiny');
    delete_option('eco_precios_modulos');
    update_option('eco_prices_version', '15.2');
}

// ============================================================
// 1. REGISTRAR MENÚ EN WP-ADMIN
// ============================================================
function eco_admin_menu() {
    add_menu_page('Ecomodulares','Ecomodulares','manage_options','ecomodulares-admin','eco_admin_page','dashicons-admin-home',30);
    add_submenu_page('ecomodulares-admin','Precios Módulos','Precios Módulos','manage_options','ecomodulares-admin','eco_admin_page');
    add_submenu_page('ecomodulares-admin','Distancias Comunas','Distancias Comunas','manage_options','ecomodulares-admin-distancias','eco_admin_distancias_page');
    add_submenu_page('ecomodulares-admin','Config. Transporte','Config. Transporte','manage_options','ecomodulares-admin-transporte','eco_admin_transporte_page');
}
add_action('admin_menu','eco_admin_menu');

// ============================================================
// 2. ESTILOS Y SCRIPTS
// ============================================================
function eco_admin_styles() {
    $screen = get_current_screen();
    if (!$screen || strpos($screen->id,'ecomodulares') === false) return;
    ?>
    <style>
        .eco-admin-wrap { max-width: 1100px; }
        .eco-admin-header {
            background: #47702A; color: white; padding: 20px 25px;
            border-radius: 8px; margin-bottom: 25px; display: flex; align-items: center; gap: 15px;
        }
        .eco-admin-header h1 { color: white; margin: 0; font-size: 22px; }
        .eco-admin-header p  { margin: 4px 0 0; opacity: 0.8; font-size: 13px; }
        .eco-admin-header .dashicons { font-size: 36px; width: 36px; height: 36px; }

        /* ── TOGGLE CLP / UF ── */
        .eco-currency-toggle-bar {
            display: flex; align-items: center; gap: 14px;
            background: #fff; border: 1px solid #ddd; border-radius: 8px;
            padding: 12px 20px; margin-bottom: 22px; box-shadow: 0 1px 4px rgba(0,0,0,.06);
        }
        .eco-currency-toggle-bar .toggle-label {
            font-weight: 700; font-size: 13px; color: #333; margin-right: 4px;
        }
        .eco-toggle-switch {
            display: flex; background: #f0f0f0; border-radius: 20px;
            padding: 3px; gap: 2px; border: 1px solid #ddd;
        }
        .eco-toggle-switch button {
            border: none; background: transparent; padding: 6px 18px;
            border-radius: 16px; font-size: 12px; font-weight: 700;
            cursor: pointer; color: #888; transition: all .2s;
        }
        .eco-toggle-switch button.active {
            background: #47702A; color: white;
            box-shadow: 0 2px 6px rgba(71,112,42,.35);
        }
        .toggle-hint {
            font-size: 11px; color: #aaa; font-style: italic;
        }
        .toggle-uf-note {
            background: #eaf5e4; border-left: 3px solid #47702A;
            padding: 6px 12px; border-radius: 4px; font-size: 11px;
            color: #2d5a1a; display: none;
        }
        .toggle-uf-note.visible { display: block; }

        /* ── TABS ── */
        .eco-tabs { display: flex; gap: 5px; margin-bottom: 20px; border-bottom: 2px solid #eee; }
        .eco-tab-btn {
            padding: 10px 20px; background: #f0f0f0; border: none;
            border-radius: 6px 6px 0 0; cursor: pointer; font-weight: 600;
            font-size: 13px; color: #555; margin-bottom: -2px; border-bottom: 2px solid transparent;
        }
        .eco-tab-btn.active { background: white; color: #47702A; border-bottom: 2px solid #47702A; }
        .eco-tab-content { display: none; }
        .eco-tab-content.active { display: block; }

        /* ── CARDS / TABLAS ── */
        .eco-card {
            background: white; border: 1px solid #e0e0e0;
            border-radius: 8px; padding: 20px 25px; margin-bottom: 20px;
        }
        .eco-card h3 {
            margin: 0 0 15px; font-size: 14px; color: #47702A;
            text-transform: uppercase; letter-spacing: 1px;
            border-bottom: 1px solid #eee; padding-bottom: 10px;
        }
        .eco-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .eco-table th { background: #47702A; color: white; padding: 10px 12px; text-align: left; font-weight: 600; }
        .eco-table td { padding: 8px 12px; border-bottom: 1px solid #f0f0f0; vertical-align: middle; }
        .eco-table tr:hover td { background: #fafff7; }

        /* ── INPUT WRAPPER ── */
        .val-input-wrap {
            position: relative; display: inline-flex; align-items: center;
        }
        .val-prefix {
            position: absolute; left: 8px; color: #888; font-size: 12px;
            pointer-events: none; z-index: 1;
        }
        .val-input-wrap input[type="text"] {
            width: 130px; padding: 5px 8px 5px 22px;
            border: 1px solid #ddd; border-radius: 4px; font-size: 13px; text-align: right;
        }
        .val-input-wrap input[type="text"]:focus {
            border-color: #47702A; outline: none;
            box-shadow: 0 0 0 2px rgba(71,112,42,.15);
        }

        .equiv-display {
            color: #47702A; font-weight: 700; font-size: 12px;
            min-width: 70px; display: inline-block;
        }
        .eco-search-box { margin-bottom: 15px; display: flex; gap: 10px; align-items: center; }
        .eco-search-box input[type="text"] {
            padding: 8px 12px; border: 1px solid #ddd;
            border-radius: 6px; width: 300px; font-size: 13px;
        }
        .eco-save-btn {
            background: #47702A; color: white; border: none;
            padding: 12px 30px; border-radius: 6px; font-size: 14px;
            font-weight: 700; cursor: pointer; margin-top: 20px;
        }
        .eco-save-btn:hover { background: #355a1f; }
        .eco-notice-ok {
            background: #edfce8; border-left: 4px solid #47702A;
            padding: 12px 16px; border-radius: 4px; margin-bottom: 20px;
            color: #2d5a1a; font-weight: 600;
        }
        .eco-stats-row { display: grid; grid-template-columns: repeat(3,1fr); gap: 15px; margin-bottom: 25px; }
        .eco-stat-box {
            background: white; border: 1px solid #e0e0e0;
            border-radius: 8px; padding: 15px 20px; text-align: center;
        }
        .eco-stat-box .num { font-size: 28px; font-weight: 900; color: #47702A; }
        .eco-stat-box .lbl { font-size: 11px; color: #888; text-transform: uppercase; margin-top: 4px; }

        .eco-config-row {
            display: flex; align-items: center; gap: 15px;
            padding: 12px 0; border-bottom: 1px solid #f0f0f0;
        }
        .eco-config-row label { min-width: 220px; font-weight: 600; font-size: 13px; }
        .eco-config-row input[type="number"] {
            width: 150px; padding: 8px 12px;
            border: 1px solid #ddd; border-radius: 6px; font-size: 14px;
        }
        .eco-config-row .eco-unit  { color: #888; font-size: 12px; }
        .eco-config-row .eco-hint  { color: #aaa; font-size: 11px; font-style: italic; }
    </style>

    <script>
    // ══════════════════════════════════════════════════════
    //  CONSTANTES
    // ══════════════════════════════════════════════════════
    const ECO_UF = <?= floatval(eco_get_uf_value()) ?>;

    // Modo activo: 'clp' | 'uf'  (se persiste en localStorage)
    let ecoInputMode = localStorage.getItem('eco_input_mode') || 'clp';

    // ── Helpers de formato ──
    function fmtCLP(n) { return n > 0 ? parseInt(n).toLocaleString('es-CL') : ''; }
    function fmtUF(n)  { return n > 0 ? parseFloat(n).toFixed(2) : ''; }
    function parseFmt(str, mode) {
        if (mode === 'clp') return parseInt(str.replace(/\./g,'')) || 0;
        return parseFloat(str.replace(',','.')) || 0;
    }

    // ══════════════════════════════════════════════════════
    //  TOGGLE GLOBAL CLP / UF
    // ══════════════════════════════════════════════════════
    function ecoSetMode(mode) {
        ecoInputMode = mode;
        localStorage.setItem('eco_input_mode', mode);

        // Botones activos
        document.querySelectorAll('.eco-toggle-switch button').forEach(b => {
            b.classList.toggle('active', b.dataset.mode === mode);
        });

        // Prefijo visible
        document.querySelectorAll('.val-prefix').forEach(el => {
            el.textContent = mode === 'clp' ? '$' : 'UF';
        });

        // Nota informativa
        const note = document.getElementById('toggle-uf-note');
        if (note) note.classList.toggle('visible', mode === 'uf');

        // Convertir todos los campos
        document.querySelectorAll('.val-display').forEach(inp => {
            const hiddenId = inp.dataset.hidden;
            const hidden   = document.getElementById(hiddenId);
            if (!hidden) return;

            // hidden SIEMPRE guarda el valor en CLP
            const clpVal = parseInt(hidden.value) || 0;

            if (mode === 'uf') {
                inp.value = clpVal > 0 ? fmtUF(clpVal / ECO_UF) : '';
            } else {
                inp.value = clpVal > 0 ? fmtCLP(clpVal) : '';
            }

            // Actualizar equivalente
            updateEquiv(inp, hiddenId, inp.dataset.equiv);
        });
    }

    // ── Al escribir en cualquier input ──
    function onValInput(inp) {
        const hiddenId = inp.dataset.hidden;
        const equivId  = inp.dataset.equiv;
        const hidden   = document.getElementById(hiddenId);
        if (!hidden) return;

        const raw = parseFmt(inp.value, ecoInputMode);

        // Convertir a CLP para guardar en hidden
        const clpVal = ecoInputMode === 'uf' ? Math.round(raw * ECO_UF) : raw;
        hidden.value = clpVal;

        // Reformatear display
        if (ecoInputMode === 'clp') {
            const pos = inp.selectionStart;
            inp.value = clpVal > 0 ? fmtCLP(clpVal) : '';
        }

        updateEquiv(inp, hiddenId, equivId);
    }

    function onValFocus(inp) { inp.select(); }

    // ── Actualizar equivalente (UF si modo CLP, CLP si modo UF) ──
    function updateEquiv(inp, hiddenId, equivId) {
        if (!equivId) return;
        const el = document.getElementById(equivId);
        if (!el) return;
        const clp = parseInt(document.getElementById(hiddenId)?.value) || 0;
        if (ecoInputMode === 'clp') {
            el.textContent = clp > 0 ? (clp / ECO_UF).toFixed(1) + ' UF' : '—';
        } else {
            el.textContent = clp > 0 ? '$' + fmtCLP(clp) : '—';
        }
    }

    // ── Tab switcher ──
    function ecoSwitchTab(tabName, btn) {
        document.querySelectorAll('.eco-tab-content').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.eco-tab-btn').forEach(b => b.classList.remove('active'));
        document.getElementById('tab-' + tabName).classList.add('active');
        btn.classList.add('active');
    }

    // ── Buscador ──
    function ecoFilterTable(inputId, tableId) {
        const filter = document.getElementById(inputId).value.toLowerCase();
        document.querySelectorAll('#' + tableId + ' tbody tr').forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(filter) ? '' : 'none';
        });
    }

    // ── Inicializar al cargar ──
    document.addEventListener('DOMContentLoaded', function() {
        // Inicializar valores display desde hidden (que vienen en CLP desde PHP)
        document.querySelectorAll('.val-display').forEach(function(inp) {
            const clp = parseInt(inp.dataset.raw) || 0;
            if (ecoInputMode === 'uf') {
                inp.value = clp > 0 ? fmtUF(clp / ECO_UF) : '';
            } else {
                inp.value = clp > 0 ? fmtCLP(clp) : '';
            }
        });

        // Restaurar modo guardado
        ecoSetMode(ecoInputMode);
    });
    </script>
    <?php
}
add_action('admin_head','eco_admin_styles');

// ============================================================
// HELPER: renderizar celda de valor (CLP o UF)
// ── hidden SIEMPRE en CLP ──
// ============================================================
function eco_val_input($name, $clp_value, $equiv_id) {
    $raw = intval($clp_value);
    $uid = 'hidden_' . md5($name . $equiv_id);
    ?>
    <div class="val-input-wrap">
        <span class="val-prefix">$</span><!-- cambia con JS -->
        <input type="text"
               class="val-display"
               data-raw="<?= $raw ?>"
               data-hidden="<?= esc_attr($uid) ?>"
               data-equiv="<?= esc_attr($equiv_id) ?>"
               oninput="onValInput(this)"
               onfocus="onValFocus(this)"
               autocomplete="off">
    </div>
    <input type="hidden"
           id="<?= esc_attr($uid) ?>"
           name="<?= esc_attr($name) ?>"
           value="<?= $raw ?>">
    <?php
}

// ============================================================
// 3. GUARDAR PRECIOS
// ============================================================
function eco_save_precios() {
    if (!isset($_POST['eco_save_precios']) || !current_user_can('manage_options')) return;
    check_admin_referer('eco_save_precios_nonce');

    $uf_actual = floatval( eco_get_uf_value() );
    if ( $uf_actual <= 0 ) $uf_actual = 38000;

    $modulos_uf_post = isset($_POST['modulos_uf']) ? $_POST['modulos_uf'] : [];
    $saved = [];
    foreach ($modulos_uf_post as $nombre => $precios) {
        $elite_uf    = floatval($precios['elite']);
        $superior_uf = floatval($precios['superior']);
        $equip_uf    = floatval($precios['equip']);
        $saved[sanitize_text_field($nombre)] = [
            'elite'       => round($elite_uf    * $uf_actual),
            'superior'    => round($superior_uf * $uf_actual),
            'equip'       => round($equip_uf    * $uf_actual),
            'elite_uf'    => $elite_uf,
            'superior_uf' => $superior_uf,
            'equip_uf'    => $equip_uf,
        ];
    }
    update_option('eco_precios_modulos', $saved);

    // EcoTiny: el formulario envía UF directamente
    $ecotiny_uf_post = isset($_POST['ecotiny_uf']) ? $_POST['ecotiny_uf'] : [];
    $saved_tiny = [];
    foreach ($ecotiny_uf_post as $nombre => $precios) {
        $elite_uf    = floatval($precios['elite']);
        $superior_uf = floatval($precios['superior']);
        $equip_uf    = floatval($precios['equip']);
        $saved_tiny[sanitize_text_field($nombre)] = [
            'elite'       => round($elite_uf    * $uf_actual),
            'superior'    => round($superior_uf * $uf_actual),
            'equip'       => round($equip_uf    * $uf_actual),
            'elite_uf'    => $elite_uf,
            'superior_uf' => $superior_uf,
            'equip_uf'    => $equip_uf,
        ];
    }
    update_option('eco_precios_ecotiny', $saved_tiny);
}
add_action('admin_init','eco_save_precios');

// ============================================================
// 4. GUARDAR DISTANCIAS
// ============================================================
function eco_save_distancias() {
    if (!isset($_POST['eco_save_distancias']) || !current_user_can('manage_options')) return;
    check_admin_referer('eco_save_distancias_nonce');
    $distancias = isset($_POST['distancia']) ? $_POST['distancia'] : [];
    $saved = [];
    foreach ($distancias as $region => $comunas) {
        foreach ($comunas as $comuna => $km) {
            $saved[sanitize_text_field($region)][sanitize_text_field($comuna)] = intval($km);
        }
    }
    update_option('eco_distancias', $saved);
}
add_action('admin_init','eco_save_distancias');

// ============================================================
// 5. GUARDAR TRANSPORTE
// ============================================================
function eco_save_transporte() {
    if (!isset($_POST['eco_save_transporte']) || !current_user_can('manage_options')) return;
    check_admin_referer('eco_save_transporte_nonce');
    update_option('eco_costo_km',  intval($_POST['eco_costo_km']));
    update_option('eco_km_minimo', intval($_POST['eco_km_minimo']));
}
add_action('admin_init','eco_save_transporte');

// ============================================================
// 6. DEFAULTS
// ── EcoTiny: precios en CLP equivalente (UF × 39.824)
//    para que el panel siempre trabaje en CLP internamente
// ============================================================
function eco_get_modulos_default() {
    $uf = floatval( eco_get_uf_value() );
    if ( $uf <= 0 ) $uf = 38000;
    return [
        'Dormitorio Principal'      => ['elite'=>242*$uf, 'superior'=>295*$uf, 'equip'=>26*$uf,  'elite_uf'=>242, 'superior_uf'=>295, 'equip_uf'=>26],
        'Dormitorio con Baño'       => ['elite'=>333*$uf, 'superior'=>385*$uf, 'equip'=>35*$uf,  'elite_uf'=>333, 'superior_uf'=>385, 'equip_uf'=>35],
        'Dormitorio Niños'          => ['elite'=>252*$uf, 'superior'=>294*$uf, 'equip'=>26*$uf,  'elite_uf'=>252, 'superior_uf'=>294, 'equip_uf'=>26],
        'Niños con Baño'            => ['elite'=>337*$uf, 'superior'=>384*$uf, 'equip'=>35*$uf,  'elite_uf'=>337, 'superior_uf'=>384, 'equip_uf'=>35],
        'Dormitorio Doble'          => ['elite'=>294*$uf, 'superior'=>347*$uf, 'equip'=>45*$uf,  'elite_uf'=>294, 'superior_uf'=>347, 'equip_uf'=>45],
        'Walking Closet'            => ['elite'=>175*$uf, 'superior'=>198*$uf, 'equip'=>45*$uf,  'elite_uf'=>175, 'superior_uf'=>198, 'equip_uf'=>45],
        'Baño'                      => ['elite'=>240*$uf, 'superior'=>261*$uf, 'equip'=>33*$uf,  'elite_uf'=>240, 'superior_uf'=>261, 'equip_uf'=>33],
        'Loggia'                    => ['elite'=>192*$uf, 'superior'=>213*$uf, 'equip'=>24*$uf,  'elite_uf'=>192, 'superior_uf'=>213, 'equip_uf'=>24],
        'Cocina Comedor'            => ['elite'=>279*$uf, 'superior'=>320*$uf, 'equip'=>66*$uf,  'elite_uf'=>279, 'superior_uf'=>320, 'equip_uf'=>66],
        'Cocina-Estar-Comedor-Baño' => ['elite'=>376*$uf, 'superior'=>428*$uf, 'equip'=>64*$uf,  'elite_uf'=>376, 'superior_uf'=>428, 'equip_uf'=>64],
        'Living Comedor Cocina'     => ['elite'=>489*$uf, 'superior'=>530*$uf, 'equip'=>66*$uf,  'elite_uf'=>489, 'superior_uf'=>530, 'equip_uf'=>66],
        'Sala Estar'                => ['elite'=>268*$uf, 'superior'=>318*$uf, 'equip'=>0,       'elite_uf'=>268, 'superior_uf'=>318, 'equip_uf'=>0],
        'Quincho'                   => ['elite'=>221*$uf, 'superior'=>242*$uf, 'equip'=>44*$uf,  'elite_uf'=>221, 'superior_uf'=>242, 'equip_uf'=>44],
        'Terraza Descubierta'       => ['elite'=>52*$uf,  'superior'=>52*$uf,  'equip'=>0,       'elite_uf'=>52,  'superior_uf'=>52,  'equip_uf'=>0],
        'Terraza Cubierta'          => ['elite'=>154*$uf, 'superior'=>169*$uf, 'equip'=>0,       'elite_uf'=>154, 'superior_uf'=>169, 'equip_uf'=>0],
        'Acceso Vivienda'           => ['elite'=>57*$uf,  'superior'=>57*$uf,  'equip'=>0,       'elite_uf'=>57,  'superior_uf'=>57,  'equip_uf'=>0],
        'Escalera'                  => ['elite'=>207*$uf, 'superior'=>236*$uf, 'equip'=>0,       'elite_uf'=>207, 'superior_uf'=>236, 'equip_uf'=>0],
        'Ampliación'                => ['elite'=>207*$uf, 'superior'=>236*$uf, 'equip'=>0,       'elite_uf'=>207, 'superior_uf'=>236, 'equip_uf'=>0],
    ];
}

function eco_get_ecotiny_default() {
    $uf = floatval( eco_get_uf_value() );
    if ( $uf <= 0 ) $uf = 38000;
    return [
        'EcoTiny Doble 2D'     => ['elite'=> 603*$uf, 'superior'=> 693*$uf, 'equip'=> 124*$uf],
        'EcoTiny Doble 1D'     => ['elite'=> 586*$uf, 'superior'=> 681*$uf, 'equip'=> 98*$uf],
        'EcoTiny 1D (25.6)'    => ['elite'=> 436*$uf, 'superior'=> 514*$uf, 'equip'=> 98*$uf],
        'EcoTiny Refugio'      => ['elite'=> 426*$uf, 'superior'=> 476*$uf, 'equip'=> 91*$uf],
        'EcoTiny Cabaña'       => ['elite'=> 387*$uf, 'superior'=> 458*$uf, 'equip'=> 101*$uf],
        'EcoTiny Nido'         => ['elite'=> 390*$uf, 'superior'=> 454*$uf, 'equip'=> 98*$uf],
        'EcoTiny Estudio'      => ['elite'=> 352*$uf, 'superior'=> 395*$uf, 'equip'=> 100*$uf],
        'EcoTiny Planta Libre' => ['elite'=> 242*$uf, 'superior'=> 301*$uf, 'equip'=> 0],
        'EcoTiny Oficina'      => ['elite'=> 301*$uf, 'superior'=> 340*$uf, 'equip'=> 0],
    ];
}

function eco_get_distancias_default() {
    return [
        'Valparaíso' => [
            'Algarrobo'=>85,'Cabildo'=>115,'Calera'=>75,'Calle Larga'=>130,'Cartagena'=>100,
            'Casablanca'=>70,'Catemu'=>120,'Concón'=>15,'El Quisco'=>95,'El Tabo'=>98,
            'Hijuelas'=>90,'Isla de Pascua'=>3500,'Juan Fernández'=>3500,'La Cruz'=>65,
            'La Ligua'=>100,'Limache'=>55,'Llaillay'=>110,'Los Andes'=>130,'Nogales'=>80,
            'Olmué'=>60,'Panquehue'=>115,'Papudo'=>90,'Petorca'=>110,'Puchuncaví'=>25,
            'Putaendo'=>135,'Quillota'=>70,'Quilpué'=>35,'Quintero'=>20,'Rinconada'=>135,
            'San Antonio'=>90,'San Esteban'=>132,'San Felipe'=>125,'Santa María'=>120,
            'Santo Domingo'=>95,'Valparaíso'=>30,'Villa Alemana'=>45,'Viña del Mar'=>25,
            'Zapallar'=>75,'Mantagua'=>0,
        ],
        'Metropolitana de Santiago' => [
            'Alhué'=>190,'Buin'=>170,'Calera de Tango'=>155,'Cerrillos'=>140,'Cerro Navia'=>135,
            'Colina'=>145,'Conchalí'=>138,'Curacaví'=>90,'El Bosque'=>148,'El Monte'=>155,
            'Estación Central'=>135,'Huechuraba'=>140,'Independencia'=>137,'Isla de Maipo'=>160,
            'La Cisterna'=>142,'La Florida'=>148,'La Granja'=>145,'La Pintana'=>150,
            'La Reina'=>145,'Lampa'=>130,'Las Condes'=>148,'Lo Barnechea'=>155,'Lo Espejo'=>143,
            'Lo Prado'=>140,'Macul'=>144,'Maipú'=>138,'María Pinto'=>120,'Melipilla'=>150,
            'Ñuñoa'=>142,'Padre Hurtado'=>130,'Paine'=>185,'Pedro Aguirre Cerda'=>140,
            'Peñaflor'=>155,'Peñalolén'=>148,'Pirque'=>165,'Providencia'=>140,'Pudahuel'=>128,
            'Puente Alto'=>158,'Quilicura'=>132,'Quinta Normal'=>138,'Recoleta'=>137,
            'Renca'=>135,'San Bernardo'=>152,'San Joaquín'=>140,'San José de Maipo'=>175,
            'San Miguel'=>142,'San Pedro'=>175,'San Ramón'=>146,'Santiago'=>135,
            'Talagante'=>150,'Tiltil'=>120,'Vitacura'=>148,
        ],
        'Coquimbo' => [
            'Andacollo'=>440,'Canela'=>330,'Combarbalá'=>380,'Coquimbo'=>430,'Illapel'=>290,
            'La Higuera'=>410,'La Serena'=>430,'Los Vilos'=>185,'Monte Patria'=>410,
            'Ovalle'=>395,'Paiguano'=>420,'Punitaqui'=>375,'Río Hurtado'=>360,
            'Salamanca'=>270,'Vicuña'=>420,
        ],
        'Libertador Gral. Bernardo O\'Higgins' => [
            'Chimbarongo'=>255,'Chépica'=>260,'Codegua'=>230,'Coinco'=>240,'Coltauco'=>255,
            'Doñihue'=>245,'Graneros'=>235,'La Estrella'=>270,'Las Cabras'=>260,
            'Litueche'=>270,'Lolol'=>275,'Machalí'=>250,'Malloa'=>265,'Marchihue'=>285,
            'Nancagua'=>260,'Navidad'=>255,'Olivar'=>245,'Palmilla'=>255,'Paredones'=>275,
            'Peralillo'=>250,'Peumo'=>240,'Pichidegua'=>250,'Pichilemu'=>260,'Placilla'=>260,
            'Pumanque'=>270,'Quinta de Tilcoco'=>245,'Rancagua'=>240,'Rengo'=>245,
            'Requínoa'=>242,'San Fernando'=>280,'San Francisco de Mostazal'=>230,
            'San Vicente de Tagua Tagua'=>265,'Santa Cruz'=>265,
        ],
        'Maule' => [
            'Cauquenes'=>370,'Chanco'=>380,'Colbún'=>360,'Constitución'=>370,'Curepto'=>360,
            'Curicó'=>315,'Empedrado'=>370,'Hualañé'=>350,'Licantén'=>345,'Linares'=>370,
            'Longaví'=>370,'Maule'=>355,'Molina'=>325,'Parral'=>390,'Pelarco'=>360,
            'Pelluhue'=>375,'Pencahue'=>360,'Rauco'=>335,'Retiro'=>385,'Romeral'=>320,
            'Río Claro'=>335,'Sagrada Familia'=>340,'San Clemente'=>350,
            'San Javier de Loncomilla'=>365,'San Rafael'=>345,'Talca'=>345,'Teno'=>310,
            'Vichuquén'=>330,'Villa Alegre'=>370,'Yerbas Buenas'=>365,
        ],
        'Biobío' => [
            'Alto Biobío'=>590,'Antuco'=>590,'Arauco'=>565,'Cabrero'=>555,'Cañete'=>575,
            'Chiguayante'=>560,'Concepción'=>555,'Contulmo'=>580,'Coronel'=>560,
            'Curanilahue'=>565,'Florida'=>555,'Hualpén'=>558,'Hualqui'=>562,'Laja'=>575,
            'Lebu'=>580,'Los Álamos'=>572,'Los Ángeles'=>590,'Lota'=>560,'Mulchén'=>595,
            'Nacimiento'=>575,'Negrete'=>580,'Penco'=>558,'Quilaco'=>595,'Quilleco'=>590,
            'San Pedro de la Paz'=>558,'San Rosendo'=>580,'Santa Bárbara'=>590,
            'Santa Juana'=>562,'Talcahuano'=>558,'Tirúa'=>585,'Tomé'=>562,
            'Tucapel'=>585,'Yumbel'=>570,
        ],
        'Araucanía' => [
            'Angol'=>640,'Carahue'=>670,'Cholchol'=>660,'Collipulli'=>665,'Cunco'=>690,
            'Curacautín'=>700,'Curarrehue'=>720,'Ercilla'=>680,'Freire'=>650,'Galvarino'=>670,
            'Gorbea'=>668,'Lautaro'=>655,'Loncoche'=>670,'Lonquimay'=>760,'Los Sauces'=>668,
            'Lumaco'=>675,'Melipeuco'=>705,'Nueva Imperial'=>655,'Padre las Casas'=>658,
            'Perquenco'=>655,'Pitrufquén'=>655,'Pucón'=>710,'Purén'=>680,'Renaico'=>660,
            'Saavedra'=>690,'Temuco'=>658,'Teodoro Schmidt'=>668,'Toltén'=>690,
            'Traiguén'=>670,'Victoria'=>662,'Vilcún'=>672,'Villarrica'=>698,
        ],
        'Los Lagos' => [
            'Ancud'=>1030,'Calbuco'=>1020,'Castro'=>1048,'Chaitén'=>1200,'Chonchi'=>1055,
            'Cochamó'=>1120,'Curaco de Vélez'=>1050,'Dalcahue'=>1040,'Fresia'=>1005,
            'Frutillar'=>998,'Futaleufú'=>1250,'Hualaihué'=>1100,'Llanquihue'=>990,
            'Los Muermos'=>1010,'Maullín'=>1015,'Osorno'=>938,'Palena'=>1220,
            'Puerto Montt'=>1028,'Puerto Octay'=>1020,'Puerto Varas'=>1032,'Puqueldón'=>1055,
            'Purranque'=>1000,'Puyehue'=>948,'Queilén'=>1065,'Quellón'=>1082,
            'Quemchi'=>1052,'Quinchao'=>1050,'Río Negro'=>992,'San Juan de la Costa'=>1065,
            'San Pablo'=>965,
        ],
    ];
}

// ============================================================
// 7. EXPONER AL FRONTEND
// ── hidden siempre en CLP; store.js lee CLP y divide por UF
// ============================================================
function eco_localize_admin_data() {
    $precios_modulos = get_option('eco_precios_modulos', []);
    $precios_ecotiny = get_option('eco_precios_ecotiny', []);
    $distancias      = get_option('eco_distancias', []);
    $costo_km        = get_option('eco_costo_km', 3000);
    $km_minimo       = get_option('eco_km_minimo', 200);

    $modulos_final = array_merge(eco_get_modulos_default(), $precios_modulos);
    $ecotiny_final = array_merge(eco_get_ecotiny_default(), $precios_ecotiny);

    $dist_final = eco_get_distancias_default();
    foreach ($distancias as $region => $comunas) {
        foreach ($comunas as $comuna => $km) {
            if (isset($dist_final[$region][$comuna])) {
                $dist_final[$region][$comuna] = intval($km);
            }
        }
    }

    $uf_actual = floatval(eco_get_uf_value());
    if ( $uf_actual <= 0 ) $uf_actual = 38000;
    $ecotiny_uf = [];
    foreach ($ecotiny_final as $nombre => $p) {
        // Usar UF guardada al momento de salvar si existe (evita desfase por cambio diario de UF)
        // Si no existe (datos viejos), recalcular desde los defaults con UF actual
        $elite_uf    = isset($p['elite_uf'])    ? floatval($p['elite_uf'])    : round($p['elite']    / $uf_actual, 2);
        $superior_uf = isset($p['superior_uf']) ? floatval($p['superior_uf']) : round($p['superior'] / $uf_actual, 2);
        $equip_uf    = isset($p['equip_uf'])    ? floatval($p['equip_uf'])    : round($p['equip']    / $uf_actual, 2);
        $ecotiny_uf[$nombre] = [
            'eliteUF'    => $elite_uf,
            'superiorUF' => $superior_uf,
            'equipUF'    => $equip_uf,
            'elite'      => intval($p['elite']),
            'superior'   => intval($p['superior']),
            'equip'      => intval($p['equip']),
        ];
    }

    wp_localize_script('eco-store', 'ecoAdminData', [
        'precios_modulos' => $modulos_final,
        'precios_ecotiny' => $ecotiny_uf,   // contiene tanto CLP como UF
        'distancias'      => $dist_final,
        'costo_km'        => intval($costo_km),
        'km_minimo'       => intval($km_minimo),
    ]);
}
add_action('wp_enqueue_scripts','eco_localize_admin_data',20);

// ============================================================
// 8. PÁGINA PRINCIPAL: PRECIOS
// ============================================================
function eco_admin_page() {
    $saved_mod  = get_option('eco_precios_modulos', []);
    $saved_tiny = get_option('eco_precios_ecotiny', []);
    $modulos    = array_merge(eco_get_modulos_default(), $saved_mod);
    $ecotiny    = array_merge(eco_get_ecotiny_default(), $saved_tiny);
    $saved_ok   = isset($_POST['eco_save_precios']);
    $uf_actual  = eco_get_uf_value();
    ?>
    <div class="wrap eco-admin-wrap">

        <div class="eco-admin-header">
            <span class="dashicons dashicons-admin-home"></span>
            <div>
                <h1>Ecomodulares — Gestión de Precios</h1>
                <p>UF hoy: <strong>$<?= number_format($uf_actual,2,',','.') ?></strong> &nbsp;·&nbsp; Ingresa los valores en CLP o UF — el panel convierte automáticamente.</p>
            </div>
        </div>

        <?php if ($saved_ok): ?>
        <div class="eco-notice-ok">✅ Precios guardados correctamente.</div>
        <?php endif; ?>

        <!-- ── TOGGLE GLOBAL ── -->
        <div class="eco-currency-toggle-bar">
            <span class="toggle-label">MODO DE INGRESO:</span>
            <div class="eco-toggle-switch">
                <button data-mode="clp" onclick="ecoSetMode('clp')" class="active">$ CLP</button>
                <button data-mode="uf"  onclick="ecoSetMode('uf')">UF</button>
            </div>
            <span class="toggle-hint">Cambia entre pesos chilenos y UF. El sistema guarda siempre en CLP internamente.</span>
            <div id="toggle-uf-note" class="toggle-uf-note">
                ℹ️ Modo UF activo — los valores se convierten a CLP usando la UF del día ($<?= number_format($uf_actual,2,',','.') ?>) al guardar.
            </div>
        </div>

        <div class="eco-stats-row">
            <div class="eco-stat-box"><div class="num"><?= count($modulos) ?></div><div class="lbl">Módulos</div></div>
            <div class="eco-stat-box"><div class="num"><?= count($ecotiny) ?></div><div class="lbl">EcoTiny</div></div>
            <div class="eco-stat-box"><div class="num">$<?= number_format($uf_actual,2,',','.') ?></div><div class="lbl">UF Hoy</div></div>
        </div>

        <div class="eco-tabs">
            <button class="eco-tab-btn active" onclick="ecoSwitchTab('modulos',this)">🏠 Módulos</button>
            <button class="eco-tab-btn"        onclick="ecoSwitchTab('ecotiny',this)">🏡 EcoTiny</button>
        </div>

        <form method="post">
            <?php wp_nonce_field('eco_save_precios_nonce'); ?>
            <input type="hidden" name="eco_save_precios" value="1">

            <!-- ── TAB MÓDULOS ── -->
            <div id="tab-modulos" class="eco-tab-content active">
                <div class="eco-card">
                    <h3>Precios Módulos Modular <span style="font-size:12px;font-weight:400;color:#888;">(valores en UF)</span></h3>
                    <div class="eco-search-box">
                        <input type="text" id="search-modulos" placeholder="🔍 Buscar módulo..." oninput="ecoFilterTable('search-modulos','tabla-modulos')">
                    </div>
                    <table class="eco-table" id="tabla-modulos">
                        <thead>
                            <tr>
                                <th>Módulo</th>
                                <th>Elite (UF)</th>
                                <th>Superior (UF)</th>
                                <th>Equipamiento (UF)</th>
                            </tr>
                        </thead>
                        <tbody>
                        <?php foreach ($modulos as $nombre => $p):
                            $elite_uf    = isset($p['elite_uf'])    ? floatval($p['elite_uf'])    : ($uf_actual > 0 ? round($p['elite']    / $uf_actual, 1) : 0);
                            $superior_uf = isset($p['superior_uf']) ? floatval($p['superior_uf']) : ($uf_actual > 0 ? round($p['superior'] / $uf_actual, 1) : 0);
                            $equip_uf    = isset($p['equip_uf'])    ? floatval($p['equip_uf'])    : ($uf_actual > 0 ? round($p['equip']    / $uf_actual, 1) : 0);
                            $nombre_safe = esc_attr($nombre);
                        ?>
                            <tr>
                                <td><strong><?= esc_html($nombre) ?></strong></td>
                                <td><input type="number" step="0.1" min="0" name="modulos_uf[<?= $nombre_safe ?>][elite]"    value="<?= $elite_uf ?>"    style="width:90px;padding:6px;border:1px solid #ddd;border-radius:4px;"></td>
                                <td><input type="number" step="0.1" min="0" name="modulos_uf[<?= $nombre_safe ?>][superior]" value="<?= $superior_uf ?>" style="width:90px;padding:6px;border:1px solid #ddd;border-radius:4px;"></td>
                                <td><input type="number" step="0.1" min="0" name="modulos_uf[<?= $nombre_safe ?>][equip]"    value="<?= $equip_uf ?>"    style="width:90px;padding:6px;border:1px solid #ddd;border-radius:4px;"></td>
                            </tr>
                        <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- ── TAB ECOTINY ── -->
            <div id="tab-ecotiny" class="eco-tab-content">
                <div class="eco-card">
                    <h3>Precios EcoTiny <span style="font-size:12px;font-weight:400;color:#888;">(valores en UF)</span></h3>
                    <table class="eco-table" id="tabla-ecotiny">
                        <thead>
                            <tr>
                                <th>Modelo</th>
                                <th>Elite (UF)</th>
                                <th>Superior (UF)</th>
                                <th>Equipamiento (UF)</th>
                            </tr>
                        </thead>
                        <tbody>
                        <?php foreach ($ecotiny as $nombre => $p):
                            $elite_uf    = isset($p['elite_uf'])    ? floatval($p['elite_uf'])    : ($uf_actual > 0 ? round($p['elite']    / $uf_actual, 1) : 0);
                            $superior_uf = isset($p['superior_uf']) ? floatval($p['superior_uf']) : ($uf_actual > 0 ? round($p['superior'] / $uf_actual, 1) : 0);
                            $equip_uf    = isset($p['equip_uf'])    ? floatval($p['equip_uf'])    : ($uf_actual > 0 ? round($p['equip']    / $uf_actual, 1) : 0);
                            $nombre_safe = esc_attr($nombre);
                        ?>
                            <tr>
                                <td><strong><?= esc_html($nombre) ?></strong></td>
                                <td><input type="number" step="0.1" min="0" name="ecotiny_uf[<?= $nombre_safe ?>][elite]"    value="<?= $elite_uf ?>"    style="width:90px;padding:6px;border:1px solid #ddd;border-radius:4px;"></td>
                                <td><input type="number" step="0.1" min="0" name="ecotiny_uf[<?= $nombre_safe ?>][superior]" value="<?= $superior_uf ?>" style="width:90px;padding:6px;border:1px solid #ddd;border-radius:4px;"></td>
                                <td><input type="number" step="0.1" min="0" name="ecotiny_uf[<?= $nombre_safe ?>][equip]"    value="<?= $equip_uf ?>"    style="width:90px;padding:6px;border:1px solid #ddd;border-radius:4px;"></td>
                            </tr>
                        <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            </div>

            <button type="submit" class="eco-save-btn">💾 GUARDAR PRECIOS</button>
        </form>
    </div>
    <?php
}

// ============================================================
// 9. DISTANCIAS COMUNAS
// ============================================================
function eco_admin_distancias_page() {
    $saved    = get_option('eco_distancias', []);
    $default  = eco_get_distancias_default();
    $saved_ok = isset($_POST['eco_save_distancias']);

    $distancias = $default;
    foreach ($saved as $region => $comunas) {
        foreach ($comunas as $comuna => $km) {
            if (isset($distancias[$region][$comuna])) {
                $distancias[$region][$comuna] = intval($km);
            }
        }
    }
    ?>
    <div class="wrap eco-admin-wrap">
        <div class="eco-admin-header">
            <span class="dashicons dashicons-location"></span>
            <div>
                <h1>Ecomodulares — Distancias por Comuna</h1>
                <p>Distancias en km desde <strong>Mantagua</strong> hacia cada comuna.</p>
            </div>
        </div>
        <?php if ($saved_ok): ?><div class="eco-notice-ok">✅ Distancias guardadas correctamente.</div><?php endif; ?>

        <div class="eco-search-box" style="margin-bottom:20px;">
            <input type="text" id="search-dist" placeholder="🔍 Buscar comuna..." oninput="ecoFilterTable('search-dist','tabla-dist')">
        </div>
        <form method="post">
            <?php wp_nonce_field('eco_save_distancias_nonce'); ?>
            <input type="hidden" name="eco_save_distancias" value="1">
            <div class="eco-card">
                <h3>Comunas y Distancias (km desde Mantagua)</h3>
                <table class="eco-table" id="tabla-dist">
                    <thead><tr><th>Región</th><th>Comuna</th><th>KM desde Mantagua</th></tr></thead>
                    <tbody>
                    <?php foreach ($distancias as $region => $comunas): ?>
                        <?php foreach ($comunas as $comuna => $km): ?>
                        <tr>
                            <td style="color:#888;font-size:12px;"><?= esc_html($region) ?></td>
                            <td><strong><?= esc_html($comuna) ?></strong></td>
                            <td>
                                <input type="number" name="distancia[<?= esc_attr($region) ?>][<?= esc_attr($comuna) ?>]"
                                       value="<?= intval($km) ?>" min="0" step="1" style="width:90px;">
                                <span style="color:#888;font-size:12px;">km</span>
                            </td>
                        </tr>
                        <?php endforeach; ?>
                    <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
            <button type="submit" class="eco-save-btn">💾 GUARDAR DISTANCIAS</button>
        </form>
    </div>
    <?php
}

// ============================================================
// 10. CONFIG TRANSPORTE
// ============================================================
function eco_admin_transporte_page() {
    $costo_km  = get_option('eco_costo_km', 3000);
    $km_minimo = get_option('eco_km_minimo', 200);
    $saved_ok  = isset($_POST['eco_save_transporte']);
    ?>
    <div class="wrap eco-admin-wrap">
        <div class="eco-admin-header">
            <span class="dashicons dashicons-car"></span>
            <div>
                <h1>Ecomodulares — Configuración de Transporte</h1>
                <p>Define el costo por kilómetro y la distancia mínima facturable.</p>
            </div>
        </div>
        <?php if ($saved_ok): ?><div class="eco-notice-ok">✅ Configuración guardada correctamente.</div><?php endif; ?>

        <form method="post">
            <?php wp_nonce_field('eco_save_transporte_nonce'); ?>
            <input type="hidden" name="eco_save_transporte" value="1">
            <div class="eco-card">
                <h3>Parámetros de Logística</h3>
                <div class="eco-config-row">
                    <label>Costo por km</label>
                    <input type="number" name="eco_costo_km" value="<?= intval($costo_km) ?>" step="100" min="0">
                    <span class="eco-unit">CLP / km</span>
                    <span class="eco-hint">Costo base por kilómetro recorrido</span>
                </div>
                <div class="eco-config-row">
                    <label>Distancia mínima facturable</label>
                    <input type="number" name="eco_km_minimo" value="<?= intval($km_minimo) ?>" step="10" min="0">
                    <span class="eco-unit">km</span>
                    <span class="eco-hint">Comunas más cercanas pagan como si estuvieran a esta distancia</span>
                </div>
            </div>
            <div class="eco-card">
                <h3>Vista Previa — Ejemplos de Costo</h3>
                <table class="eco-table">
                    <thead><tr><th>Comuna</th><th>KM Real</th><th>KM Facturable</th><th>Costo 1 módulo (CLP)</th></tr></thead>
                    <tbody>
                    <?php
                    $ejemplos = ['Concón'=>15,'Valparaíso'=>30,'Santiago'=>135,'La Serena'=>430,'Concepción'=>555,'Punta Arenas'=>3150];
                    foreach ($ejemplos as $c => $km_real):
                        $km_fact = max($km_real, intval($km_minimo));
                        $costo   = $km_fact * intval($costo_km);
                    ?>
                    <tr>
                        <td><strong><?= $c ?></strong></td>
                        <td><?= $km_real ?> km</td>
                        <td><?= $km_fact ?> km <?= $km_real < $km_minimo ? '<span style="color:#e65100;font-size:11px;">(mín)</span>' : '' ?></td>
                        <td>$<?= number_format($costo,0,',','.') ?></td>
                    </tr>
                    <?php endforeach; ?>
                    </tbody>
                </table>
                <p style="font-size:11px;color:#aaa;margin-top:10px;">* La vista previa se actualiza al guardar.</p>
            </div>
            <button type="submit" class="eco-save-btn">💾 GUARDAR CONFIGURACIÓN</button>
        </form>
    </div>
    <?php
}