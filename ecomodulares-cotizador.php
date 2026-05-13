<?php
/**
 * Plugin Name: Cotizador Ecomodulares Pro
 * Description: Flujo: Ubicación -> Selección -> Filtro Modular -> Constructor.
 * Version: 15.0
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

// Cargar panel de administración
require_once plugin_dir_path( __FILE__ ) . 'eco-admin.php';

// 1. OBTENER VALOR UF
function eco_get_uf_value() {
    $uf_data = get_transient( 'eco_uf_valor' );
    if ( false === $uf_data ) {
        $response = wp_remote_get( 'https://mindicador.cl/api/uf' );
        if ( is_wp_error( $response ) ) return 38000;
        if ( wp_remote_retrieve_response_code( $response ) !== 200 ) return 38000;
        $body = wp_remote_retrieve_body( $response );
        $data = json_decode( $body );
        if ( !empty( $data->serie[0]->valor ) ) {
            $uf_data = floatval( $data->serie[0]->valor );
            set_transient( 'eco_uf_valor', $uf_data, 12 * HOUR_IN_SECONDS );
        } else { return 38000; }
    }
    return $uf_data;
}

// AJAX: Envío de cotización
function eco_send_quote_handler() {
    check_ajax_referer( 'eco_frontend_nonce', 'nonce' );
    $nombre   = sanitize_text_field( $_POST['nombre']   ?? '' );
    $telefono = sanitize_text_field( $_POST['telefono'] ?? '' );
    $email    = sanitize_email(      $_POST['email']    ?? '' );
    $comuna   = sanitize_text_field( $_POST['comuna']   ?? '' );
    $region   = sanitize_text_field( $_POST['region']   ?? '' );
    $entorno  = sanitize_text_field( $_POST['entorno']  ?? '' );
    $modelos  = sanitize_textarea_field( $_POST['modelos'] ?? '' );
    $total    = sanitize_text_field( $_POST['total']    ?? '' );
    $linea    = sanitize_text_field( $_POST['linea']    ?? '' );

    $to      = get_option( 'admin_email' );
    $subject = "Nueva Cotización Ecomodulares — {$nombre}";
    $body    = "NOMBRE: {$nombre}\nTELÉFONO: {$telefono}\nEMAIL: {$email}\n"
             . "UBICACIÓN: {$comuna}, {$region} ({$entorno})\n"
             . "LÍNEA: {$linea}\nMÓDULOS: {$modelos}\nTOTAL: {$total}";
    $headers = [ 'Content-Type: text/plain; charset=UTF-8' ];
    if ( $email ) $headers[] = "Reply-To: {$email}";

    wp_mail( $to, $subject, $body, $headers ) ? wp_send_json_success() : wp_send_json_error();
}
add_action( 'wp_ajax_eco_send_quote',        'eco_send_quote_handler' );
add_action( 'wp_ajax_nopriv_eco_send_quote', 'eco_send_quote_handler' );

// 2. CARGAR SCRIPTS Y ESTILOS
function eco_scripts() {
    $ver = '15.0';
    $url = plugin_dir_url( __FILE__ );
    wp_enqueue_style( 'eco-style', $url . 'assets/css/style.css', array(), $ver );

    wp_enqueue_script( 'eco-store',          $url . 'assets/js/store.js',            array('jquery'),                                   $ver, true );
    wp_enqueue_script( 'eco-step-1',         $url . 'assets/js/step_ubicacion.js',   array('eco-store'),                                $ver, true );
    wp_enqueue_script( 'eco-step-2-filter',  $url . 'assets/js/step_filter.js',      array('eco-store'),                                $ver, true );
    wp_enqueue_script( 'eco-step-3',         $url . 'assets/js/step_constructor.js', array('eco-store'),                                $ver, true );
    wp_enqueue_script( 'eco-main',           $url . 'assets/js/main.js',             array('eco-step-1','eco-step-2-filter','eco-step-3'), $ver, true );

    wp_localize_script( 'eco-main', 'ecoServerData', array(
        'valorUF' => eco_get_uf_value(),
        'nonce'   => wp_create_nonce( 'eco_frontend_nonce' ),
        'ajaxUrl' => admin_url( 'admin-ajax.php' ),
    ));
}
add_action( 'wp_enqueue_scripts', 'eco_scripts' );

// 3. SHORTCODE DEL COTIZADOR
function eco_shortcode_cotizador() {
    ob_start();
    ?>

<div id="eco-app-container">
    <div id="eco-toast-container"></div>

 <!-- PASO 1: UBICACIÓN -->
<div id="view-ubicacion">
     <div class="eco-central-card">
         <div class="card-intro">
            <small>PASO 1</small>
            <h2>COTIZA TU<br><strong>CASA SOÑADA</strong></h2>
            <p>Selecciona la ubicación de tu terreno para calcular la logística y obra civil exacta.</p>
         </div>
         <div class="card-form">
            <div class="form-group">
                <label>REGIÓN</label>
                <select id="input-region" class="eco-input"><option value="">Selecciona Región</option></select>
            </div>
            <div class="form-group">
                <label>COMUNA</label>
                <select id="input-comuna" class="eco-input" disabled><option value="">Primero elige Región</option></select>
            </div>
            <div class="form-group">
                <label>ENTORNO</label>
                <select id="input-lugar" class="eco-input">
                    <option value="" selected disabled>Lugar</option>
                    <option value="Ciudad">Ciudad</option>
                    <option value="Playa">Playa</option>
                    <option value="Campo">Campo</option>
                </select>
            </div>
            <button id="btn-continuar" class="eco-primary-btn">CONTINUAR AL SIGUIENTE PASO →</button>
         </div>
    </div>
</div>
    <!-- PASO 2: SELECCIÓN DE PROYECTO -->
    <div id="view-seleccion" style="display:none !important;">
        <div class="eco-central-card">
            <div class="card-intro">
                <div class="eco-back-nav" onclick="goBackToLocation()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                    <span>VOLVER</span>
                </div>
                <div class="intro-content">
                    <small>PASO 2</small>
                    <h2>TU NUEVO HOGAR<br><strong>COMIENZA AQUÍ</strong></h2>
                    <p>Seleccione la metodología constructiva que mejor se adapte a su visión.</p>
                </div>
            </div>
            <div class="card-form">
                <div class="eco-title-group">
                    <span class="eco-pre-title">COTIZA LA</span>
                    <h2 class="eco-big-title">SOLUCIÓN QUE<br>DESEES</h2>
                </div>                    
                <div class="eco-choice-btn" onclick="selectProjectType('modular')">
                    <div class="choice-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m8-10h2m-2 4h2m-2 4h2M9 21h6"/></svg></div>
                    <div class="choice-text"><strong>CASA MODULAR</strong><span>Diseño a medida, pieza por pieza.</span></div>
                    <div class="choice-arrow">→</div>
                </div>
                <div class="eco-choice-btn" onclick="selectProjectType('ecotiny')">
                    <div class="choice-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 0 001 1m-6 0h6"/></svg></div>
                    <div class="choice-text"><strong>ECOTINY</strong><span>Modelos compactos llave en mano.</span></div>
                    <div class="choice-arrow">→</div>
                </div>
                <div class="eco-choice-btn" onclick="selectProjectType('sip')">
                    <div class="choice-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="20" height="18" rx="2"/><path d="M2 9h20"/><path d="M2 15h20"/><path d="M9 3v18"/><path d="M15 3v18"/></svg></div>
                    <div class="choice-text"><strong>KIT SIP</strong><span>Panel estructural autoarmado.</span></div>
                    <div class="choice-arrow">→</div>
                </div>
            </div>
        </div>
    </div>

    <!-- PASO SIP: VISTA INFORMATIVA -->
    <div id="view-sip" style="display:none !important; position:relative; min-height:100vh; background:#fcfcfc;">

        <!-- Grid cubre todo el view (igual que #view-constructor::before) -->
        <div style="position:absolute; inset:0; background-image:linear-gradient(to right,#e0e0e0 1px,transparent 1px),linear-gradient(to bottom,#e0e0e0 1px,transparent 1px); background-size:50px 50px; pointer-events:none; z-index:0;"></div>

        <!-- Botones VOLVER / SALIR -->
        <div class="eco-left-toolbar" style="z-index:101;"><div class="eco-toolbar-panel"><div class="eco-tool-btn active-location" onclick="goBackToSeleccion()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg><span class="btn-label">VOLVER</span></div></div></div>
        <div class="eco-right-toolbar" style="z-index:101;"><div class="eco-toolbar-panel"><div class="eco-tool-btn exit-btn" onclick="location.reload()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg><span class="btn-label">SALIR</span></div></div></div>

        <!-- Título + cajitas flotantes (igual que barra superior de módulos) -->
        <div class="sip-title-bar" style="position:absolute; top:30px; left:0; width:100%; display:flex; flex-direction:column; align-items:center; gap:10px; z-index:100; pointer-events:none;">
            <div class="sip-title-inner" style="background:white; padding:12px 40px; border-radius:12px; box-shadow:0 5px 20px rgba(0,0,0,0.05); border:1px solid #eee; pointer-events:auto; font-weight:700; letter-spacing:1px; color:#333; font-size:13px;">
                KIT AUTOARMADO SIP
            </div>
            <div class="sip-benefits-row" style="pointer-events:auto;">
                <div class="sip-benefit-card">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                    <strong>AUTOARMADO</strong>
                    <small>Sin grúas ni maquinaria</small>
                </div>
                <div class="sip-benefit-card">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <strong>5-7 DÍAS</strong>
                    <small>Montaje estimado en obra</small>
                </div>
                <div class="sip-benefit-card">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                    <strong>AISLACIÓN EPS</strong>
                    <small>Integrada en el panel</small>
                </div>
                <div class="sip-benefit-card">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    <strong>TODO CHILE</strong>
                    <small>Despacho incluido</small>
                </div>
                <div class="sip-benefit-card">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    <strong>ANTISÍSMICO</strong>
                    <small>Resistencia estructural</small>
                </div>
            </div>
        </div>

        <!-- Contenido centrado (igual a #ecotiny-configurator) -->
        <div class="sip-content-wrapper" style="position:relative; z-index:1; flex:1; display:flex; align-items:center; width:100%; overflow:hidden;">
            <div style="width:100%; max-width:1600px; margin:0 auto; padding:0 10px;">
            <div class="tiny-main-layout">

                <div class="tiny-side-panel">
                    <div class="panel-header">KIT SIP INCLUYE</div>
                    <div class="panel-body">
                        <div class="feature-item">Muros Ext. — Panel SIP 114 mm</div>
                        <div class="feature-item">Muros Int. — Panel SIP 90 mm</div>
                        <div class="feature-item">Techumbre — Panel SIP 114 mm</div>
                        <div class="feature-item">Planos generales y de montaje</div>
                        <div class="feature-item">Cortes dimensionados listos</div>
                        <div class="feature-item">Instructivo consultivo</div>
                        <div class="feature-item">Uniones, soleras y fijaciones</div>
                        <div class="feature-item">Adhesivos para muros y techos</div>
                    </div>
                </div>

                <div class="tiny-visual-center">
                    <div class="sip-slideshow">
                        <img class="sip-slide" src="https://ecomodulares.cl/wp-content/uploads/2023/06/Exterior1-nuevo-1-scaled.jpg" alt="Kit SIP 1">
                        <img class="sip-slide" src="https://ecomodulares.cl/wp-content/uploads/2023/06/Imagen31.png" alt="Kit SIP 2">
                        <img class="sip-slide" src="https://ecomodulares.cl/wp-content/uploads/2023/06/Exterior2-scaled.jpg" alt="Kit SIP 3">
                        <img class="sip-slide" src="https://ecomodulares.cl/wp-content/uploads/2023/06/vista-interior-casa-7-de-modulos-scaled.jpg" alt="Kit SIP 4">
                    </div>
                </div>

                <div class="tiny-side-panel">
                    <div class="panel-header">VENTAJAS DEL SISTEMA</div>
                    <div class="panel-body">
                        <div class="feature-item">Montaje en 5 a 7 días de obra</div>
                        <div class="feature-item">55% más rápido que construcción tradicional</div>
                        <div class="feature-item">Sin grúas ni maquinaria pesada</div>
                        <div class="feature-item">Aislación térmica EPS integrada</div>
                        <div class="feature-item">Ahorro energético hasta 50%</div>
                        <div class="feature-item">Reunión técnica con expertos</div>
                        <div class="feature-item">Acompañamiento en el armado</div>
                        <div class="feature-item">Cotización en 24 horas</div>
                    </div>
                </div>

            </div>
            </div>
        </div>

        <!-- BARRA INFERIOR -->
        <div class="eco-bottom-bar">
            <div class="eco-stat">
                <label>SISTEMA</label>
                <div class="eco-val-box">Autoarmado SIP</div>
            </div>
            <div class="eco-stat">
                <label>MUROS EXT.</label>
                <div class="eco-val-box">Panel 114 mm</div>
            </div>
            <div class="eco-stat">
                <label>MUROS INT.</label>
                <div class="eco-val-box">Panel 90 mm</div>
            </div>
            <div class="eco-stat">
                <label>AISLANTE</label>
                <div class="eco-val-box">EPS Integrado</div>
            </div>
            <div class="eco-stat highlight">
                <label>ENTREGA</label>
                <div class="eco-val-box">Todo Chile</div>
            </div>
            <div class="eco-btn-actions-group" style="display:flex; gap:12px; align-items:center;">
                <button class="eco-finalize-btn" onclick="ecoSipWhatsapp()">COTIZAR</button>
            </div>
        </div>

    </div>



 <!-- PASO 2.5: FILTRO INTELIGENTE -->
<div id="view-pre-configuracion" style="display:none !important;">
    <!-- El contenido se genera dinámicamente desde step_filter.js -->
    <!-- StepFilter.runModularFilter() genera el HTML completo aquí -->
</div>
<!-- FIN PASO 2.5 -->

    <!-- PASO 3: CONSTRUCTOR -->
    <div id="view-constructor" style="display:none !important;">
        <div class="eco-top-bar-container">
            <div class="eco-top-bar">
                <div id="menu-group-modular" style="display:flex; gap:35px;">
                    <div class="eco-menu-item" data-menu="dormitorio"><div class="eco-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 19h20"/><path d="M2 10h20"/><path d="M2 19V9a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v10"/><path d="M15 19V9a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v10"/></svg></div><span>DORMITORIOS</span></div>
                    <div class="eco-menu-item" data-menu="bano"><div class="eco-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-1.5C2.5 2 2.5 5 5 7.5"/><path d="M5 7.5V22h14V7.5L16 3.5"/><path d="M12 22v-6.5"/><path d="M9 12h6"/></svg></div><span>BAÑOS</span></div>
                    <div class="eco-menu-item" data-menu="cocina"><div class="eco-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="10" width="20" height="12" rx="2"/><path d="M6 10V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4"/><circle cx="7" cy="15" r="1"/><circle cx="17" cy="15" r="1"/></svg></div><span>COCINA</span></div>
                    <div class="eco-menu-item" data-menu="estar"><div class="eco-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 9V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v2"/><path d="M2 15h20"/><path d="M4 15v4h4v-4"/><path d="M16 15v4h4v-4"/></svg></div><span>LIVING</span></div>
                    <div class="eco-menu-item" data-menu="exterior"><div class="eco-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 3h18v18H3z"/><path d="M3 9h18"/><path d="M9 21V9"/></svg></div><span>EXTERIOR</span></div>
                    <div class="eco-menu-item" data-menu="extras">
                        <div class="eco-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="3" y="3" width="18" height="18" rx="2"/>
                                <line x1="12" y1="8" x2="12" y2="16"/>
                                <line x1="8" y1="12" x2="16" y2="12"/>
                            </svg>
                        </div>
                        <span>AMPLIACIÓN</span>
                    </div>
                </div>
            </div>
        </div>

 <!-- SUBMENÚ DORMITORIOS ( CLP) -->
<div id="submenu-dormitorio" class="eco-submenu">
    <div class="eco-module-card" onclick="StepConstructor.addModule('Dormitorio Principal', 19.2, 'bedroom')">
        <div class="eco-thumb bedroom"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/plano-dormitorio-principal-modular-19m2.jpg-scaled.jpg"></div>
        <strong>Principal (19.2m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Dormitorio con Baño', 19.2, 'bedroom')">
        <div class="eco-thumb bedroom"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/5-2-1536x864-1.png"></div>
        <strong>Dormitorio/Baño (19.2m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Dormitorio Niños', 19.2, 'bedroom')">
        <div class="eco-thumb bedroom"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/1-2-1024x576-1.png"></div>
        <strong>Niños (19.2m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Niños con Baño', 19.2, 'bedroom')">
        <div class="eco-thumb bedroom"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/5-1-scaled.jpg"></div>
        <strong>Niños c/Baño (19.2m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Dormitorio Doble', 22.4, 'bedroom')">
        <div class="eco-thumb bedroom"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/9-1-min-scaled.jpg"></div>
        <strong>Doble (22.4m²)</strong>
    </div>
</div>

<!-- SUBMENÚ BAÑOS Y SERVICIOS ( CLP) -->
<div id="submenu-bano" class="eco-submenu">
    <div class="eco-module-card" onclick="StepConstructor.addModule('Baño', 9.0, 'bath')">
        <div class="eco-thumb bath"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/13-1-1024x576-1.png"></div>
        <strong>Baño (9m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Loggia', 9.0, 'generic')">
        <div class="eco-thumb generic"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/17-1024x576-1.png"></div>
        <strong>Loggia (9m²)</strong>
    </div>
    <!-- WALKING CLOSET no estaba en tu lista anterior, lo agrego con los valores que tenías en store.js (CLP) -->
    <div class="eco-module-card" onclick="StepConstructor.addModule('Walking Closet', 9.0, 'generic')">
        <div class="eco-thumb generic"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/21-1024x576-1.png"></div>
        <strong>Walking Closet (9m²)</strong>
    </div>
</div>

<!-- SUBMENÚ COCINA Y SOCIAL ( CLP) -->
<div id="submenu-cocina" class="eco-submenu">
    <div class="eco-module-card" onclick="StepConstructor.addModule('Cocina Comedor', 19.2, 'kitchen')">
        <div class="eco-thumb kitchen"><img src="https://ecomodulares.cl/wp-content/uploads/2025/08/33-1.png"></div>
        <strong>Cocina (19.2m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Cocina-Estar-Comedor-Baño', 22.4, 'kitchen')">
        <div class="eco-thumb kitchen"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/37-1-1024x576-2.png"></div>
        <strong>Full + Baño (22.4m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Living Comedor Cocina', 38.4, 'kitchen')">
        <div class="eco-thumb kitchen"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/57-768x432-1.jpg"></div>
        <strong>Living-Cocina (38m²)</strong>
    </div>
</div>

<!-- SUBMENÚ LIVING ( CON CLP) -->
<div id="submenu-estar" class="eco-submenu">
    <div class="eco-module-card" onclick="StepConstructor.addModule('Sala Estar', 19.2, 'living')">
        <div class="eco-thumb living"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/29-2-1024x576-1.png"></div>
        <strong>Sala Estar (19.2m²)</strong>
    </div>
</div>

<!-- SUBMENÚ EXTERIOR ( CON CLP) -->
<div id="submenu-exterior" class="eco-submenu">
    <div class="eco-module-card" onclick="StepConstructor.addModule('Terraza Descubierta', 19.2, 'exterior')">
        <div class="eco-thumb generic"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/49-1-1536x864-1.png"></div>
        <strong>Terraza Desc. (19m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Terraza Cubierta', 19.2, 'exterior')">
        <div class="eco-thumb generic"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/49-1-1536x864-1.png"></div>
        <strong>Terraza Cub. (19m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Acceso Vivienda', 19.2, 'exterior')">
        <div class="eco-thumb generic"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/53-min-scaled.jpg"></div>
        <strong>Acceso (19.2m²)</strong>
    </div>
    <div class="eco-module-card" onclick="StepConstructor.addModule('Quincho', 19.2, 'exterior')">
        <div class="eco-thumb generic"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/45-1024x576-1.png"></div>
        <strong>Quincho (19.2m²)</strong>
    </div>
</div>

<div id="submenu-extras" class="eco-submenu">
    <!-- ESCALERA: Elite $8.590.000 / Superior $8.900.000 -->
    <div class="eco-module-card" onclick="StepConstructor.addModule('Escalera', 12.0, 'generic')">
        <div class="eco-thumb generic"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/25-1024x576-1.png"></div>
        <strong>Escalera (12m²)</strong>
    </div>
    <!-- AMPLIACIÓN: Elite $8.290.000 / Superior $9.490.000 -->
    <div class="eco-module-card" onclick="StepConstructor.addModule('Ampliación', 19.2, 'generic')">
        <div class="eco-thumb generic"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/41-1-1024x576-1.png"></div>
        <strong>Módulo Ampliación</strong>
    </div>
</div>
        <!-- MENSAJE TUTORIAL MODULAR -->
        <div id="eco-start-message" class="eco-start-message" style="display: none;">
            <div class="eco-close-msg" onclick="hideStartMessage()">×</div>
            <small>COMIENZA AQUÍ</small>
            <h3>ARMA LA CASA<br>DE TUS SUEÑOS</h3>
            <p>Haz clic en los íconos de arriba (Dormitorios, Baños...) para agregar módulos a tu plano y diseñar a medida.</p>
        </div>

        <!-- MENSAJE TUTORIAL TINY -->
        <div id="eco-tiny-start-message" class="eco-start-message" style="display: none; border-left-color: #47702A;">
            <div class="eco-close-msg" onclick="hideStartMessage()">×</div>
            <small>PERSONALIZA TU TINY</small>
            <h3>ELIGE TU MODELO<br>FAVORITO</h3>
            <p>Selecciona una pestaña para cambiar de modelo y añade mejoras técnicas a los costados del plano.</p>
        </div>
        <div class="eco-left-toolbar"><div class="eco-toolbar-panel">
      <div class="eco-tool-btn active-location" onclick="StepConstructor.showLocationInfo()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg><span class="btn-label">UBICACIÓN</span></div>
</div>
    </div>
        <div class="eco-right-toolbar"><div class="eco-toolbar-panel"><div class="eco-tool-btn exit-btn" onclick="location.reload()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg><span class="btn-label">SALIR</span></div></div></div>

   <!-- CONFIGURADOR ECOTINY (CARRUSEL CON FLECHAS) -->
        <div id="ecotiny-configurator" style="display:none;">
            
            <!-- CONTENEDOR DEL CARRUSEL -->
            <div class="tiny-carousel-container">
                
                <!-- Botón Izquierda -->
                <button class="carousel-arrow prev" onclick="StepConstructor.scrollTiny(-1)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                </button>

                <!-- Ventana de Visualización (Oculta el scroll) -->
              <div class="tiny-slider-window" id="tinySliderWindow">
                    <div class="tiny-slider-track">
                        
                        <!-- 19.2 M2 -->
                        <div class="tiny-slide-card" data-model="EcoTiny Estudio" onclick="StepConstructor.selectTinyModel('EcoTiny Estudio')">
                            <div class="tiny-card-img"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/21-1-scaled.jpg"></div>
                            <div class="tiny-card-info"><span class="m2-tag">19.2 m²</span><span class="name">Estudio</span></div>
                        </div>
                        <div class="tiny-slide-card" data-model="EcoTiny Oficina" onclick="StepConstructor.selectTinyModel('EcoTiny Oficina')">
                            <div class="tiny-card-img"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/29-1-scaled.jpg"></div>
                            <div class="tiny-card-info"><span class="m2-tag">19.2 m²</span><span class="name">Oficina</span></div>
                        </div>
                        <div class="tiny-slide-card" data-model="EcoTiny Planta Libre" onclick="StepConstructor.selectTinyModel('EcoTiny Planta Libre')">
                            <div class="tiny-card-img"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/25-scaled.jpg"></div>
                            <div class="tiny-card-info"><span class="m2-tag">19.2 m²</span><span class="name">Planta Libre</span></div>
                        </div>

                        <!-- 22.4 M2 -->
                        <div class="tiny-slide-card" data-model="EcoTiny Cabaña" onclick="StepConstructor.selectTinyModel('EcoTiny Cabaña')">
                            <div class="tiny-card-img"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/13-scaled.jpg"></div>
                            <div class="tiny-card-info"><span class="m2-tag">22.4 m²</span><span class="name">Cabaña</span></div>
                        </div>
                        <div class="tiny-slide-card" data-model="EcoTiny Nido" onclick="StepConstructor.selectTinyModel('EcoTiny Nido')">
                            <div class="tiny-card-img"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/17-1-scaled.jpg"></div>
                            <div class="tiny-card-info"><span class="m2-tag">22.4 m²</span><span class="name">Nido</span></div>
                        </div>

                        <!-- 25.6 M2 -->
                        <div class="tiny-slide-card" data-model="EcoTiny 1D (25.6)" onclick="StepConstructor.selectTinyModel('EcoTiny 1D (25.6)')">
                            <div class="tiny-card-img"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/plano-tiny-house-modular-25m2-scaled.jpg"></div>
                            <div class="tiny-card-info"><span class="m2-tag">25.6 m²</span><span class="name">Tiny 1D</span></div>
                        </div>
                        <div class="tiny-slide-card" data-model="EcoTiny Refugio" onclick="StepConstructor.selectTinyModel('EcoTiny Refugio')">
                            <div class="tiny-card-img"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/9-1-scaled.jpg"></div>
                            <div class="tiny-card-info"><span class="m2-tag">25.6 m²</span><span class="name">Refugio</span></div>
                        </div>

                        <!-- 38.4 M2 -->
                        <div class="tiny-slide-card" data-model="EcoTiny Doble 1D" onclick="StepConstructor.selectTinyModel('EcoTiny Doble 1D')">
                            <div class="tiny-card-img"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/plano-duplex-modular-38m2-1-dormitorio-scaled.jpg"></div>
                            <div class="tiny-card-info"><span class="m2-tag">38.4 m²</span><span class="name">Doble 1D</span></div>
                        </div>
                        <div class="tiny-slide-card" data-model="EcoTiny Doble 2D" onclick="StepConstructor.selectTinyModel('EcoTiny Doble 2D')">
                            <div class="tiny-card-img"><img src="https://ecomodulares.cl/wp-content/uploads/2025/10/plano-duplex-modular-38m2-2-dormitorios-scaled.jpg"></div>
                            <div class="tiny-card-info"><span class="m2-tag">38.4 m²</span><span class="name">Doble 2D</span></div>
                        </div>

                    </div>
              </div>

                <!-- Botón Derecha -->
                <button class="carousel-arrow next" onclick="StepConstructor.scrollTiny(1)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                </button>

            </div>

            <div class="tiny-main-layout">
                <div class="tiny-side-panel"><div class="panel-header">EQUIPAMIENTO BASE</div><div class="panel-body" id="tiny-base-features"></div></div>
                <div class="tiny-visual-center">
                    <div id="tiny-placeholder-msg" class="empty-msg"><p>ELIGE TU MODELO FAVORITO<br>PARA COMENZAR A PERSONALIZAR</p></div>
                    <div id="tiny-active-view" style="display:none;"><img id="tiny-main-image" src=""></div>
                </div>

                
            <div class="tiny-side-panel">
            <div class="panel-header">MEJORAS DISPONIBLES</div>
                    <div class="panel-body">
                        
                        <!-- 1. PACK DE MUEBLES (DINÁMICO) -->
                        <label class="upgrade-option" id="container-tiny-equip-master">
                            <input type="checkbox" id="check-tiny-equip-master" onchange="StepConstructor.toggleTinyEquipMaster()">
                            <div class="upgrade-info">
                                <strong id="title-tiny-equip-master">Pack Equipamiento Full</strong>
                                <span id="label-tiny-equip-price">+ 0 UF</span>
                            </div>
                            <!-- TOOLTIP DINÁMICO -->
                            <div class="eco-info-help">
                                <span class="help-circle">i</span>
                                <div class="help-tooltip">
                                    <strong>DETALLE DEL PACK</strong>
                                    <p id="tiny-equip-tooltip-text">Cargando detalles...</p>
                                </div>
                            </div>
                        </label>

                        <!-- 2. AIRE ACONDICIONADO (ESTÁTICO) -->
                        <label class="upgrade-option">
                            <input type="checkbox" id="check-tiny-ac" onchange="StepConstructor.toggleTinyUpgrade('ac', this)">
                            <div class="upgrade-info">
                                <strong>Aire Acondicionado</strong>
                                <span>+ 25 UF</span>
                            </div>
                            <div class="eco-info-help">
                                <span class="help-circle">i</span>
                                <div class="help-tooltip">
                                    <strong>CLIMATIZACIÓN</strong>
                                    <p>Climatización para las cuatro estaciones</p>
                                </div>
                            </div>
                        </label>

                        <!-- 3. TERRAZA (ESTÁTICO) -->
                        <label class="upgrade-option">
                            <input type="checkbox" id="check-tiny-terrace" onchange="StepConstructor.toggleTinyUpgrade('terrace', this)">
                            <div class="upgrade-info">
                                <strong>Terraza Frontal Acceso</strong>
                                <span>+ 45 UF</span>
                            </div>
                            <div class="eco-info-help">
                                <span class="help-circle">i</span>
                                <div class="help-tooltip">
                                    <strong>EXTERIOR</strong>
                                    <p>Deck de madera impregnada de 3x2 mts. Incluye peldaño de acceso y vigas de fundación niveladas.</p>
                                </div>
                            </div>
                        </label>

                    </div>
            </div>
            </div>
        </div>

        <!-- LIENZO MODULAR -->
        <div id="eco-floating-m2-display" class="eco-floating-m2">0 M²</div>
        <div class="eco-canvas-area" id="modular-canvas-container">
            <div class="eco-built-house" id="house-container"></div>
        </div>

<div class="eco-bottom-bar">
    <div class="eco-stat"><label>SUBTOTAL (Módulos/Equip.)</label><div class="eco-val-box" id="val-subtotal-uf">0 UF</div></div>
    <div class="eco-stat"><label>OBRA CIVIL</label><div class="eco-val-box" id="val-obra-uf">0 UF</div></div>
    <div class="eco-stat"><label>TRANSPORTE</label><div class="eco-val-box" id="val-transporte-uf">0 UF</div></div>
    <div class="eco-stat highlight-soft"><label>TOTAL NETO</label><div class="eco-val-box" id="val-total-uf-neto">0 UF</div></div>
    <div class="eco-stat"><label>IVA 19%</label><div class="eco-val-box" id="val-iva-clp">0 UF</div></div>
    <div class="eco-stat highlight"><label>TOTAL C/IVA</label><div class="eco-val-box total" id="val-total-clp">0 UF</div></div>
    
    <!-- ESTE ES EL BLOQUE DE BOTONES QUE FALTABA -->
    <div class="eco-btn-actions-group" style="display:flex; gap:12px; align-items:center;">
        <button class="eco-currency-toggle" id="btn-toggle-currency" onclick="StepConstructor.toggleDisplayMode()">Ver en $ CLP</button>
        <button class="eco-btn-pdf-tech" onclick="StepConstructor.generateTechMemory()" title="PDF"><img src="https://ecomodulares.cl/wp-content/uploads/2026/01/pdf.png" style="width:30px;"></button>
        <button class="eco-finalize-btn" id="btn-cotizar-whatsapp">COTIZAR 🚀</button>
    </div>
    <!-- FIN BLOQUE DE BOTONES -->
</div>

<!-- MODAL DE COMPARACIÓN TÉCNICA (RESTURADO) -->
<div id="eco-modal-comparison" class="eco-modal" style="display:none;">
    <div class="eco-modal-content">
        <span class="close-modal" onclick="StepConstructor.closeComparison()">&times;</span>
        <div class="modal-header">
            <h3>ESPECIFICACIONES TÉCNICAS</h3>
            <p>Diferencias principales entre líneas de terminación</p>
        </div>

        <!-- ESTRUCTURA FLEXBOX/DIVS PARA RESPONSIVIDAD PERFECTA -->
        <div class="comparison-grid-container">
            
            <!-- ENCABEZADO -->
            <div class="comparison-row header">
                <span class="feature-col">CARACTERÍSTICA</span>
                <span class="elite-col">LÍNEA ELITE</span>
                <span class="superior-col">LÍNEA SUPERIOR</span>
            </div>

            <!-- FILAS DE COMPARACIÓN -->
            <div class="comparison-row">
                <span class="feature-col">Estructura</span>
                <span class="elite-col">Metalcon 2x3” (Acero galvanizado)</span>
                <span class="superior-col">Metalcon 2x4” (Estructura reforzada)</span>
            </div>
            
            <div class="comparison-row">
                <span class="feature-col">Aislación Térmica</span>
                <span class="elite-col">55 mm en muros, piso y techo</span>
                <span class="superior-col">110 mm (Doble aislación Pro)</span>
            </div>
            
            <div class="comparison-row">
                <span class="feature-col">Ventanas</span>
                <span class="elite-col">Aluminio Monolítico (Color a elección)</span>
                <span class="superior-col">PVC con Termopanel</span>
            </div>
            
            <div class="comparison-row">
                <span class="feature-col">Piso Estructural</span>
                <span class="elite-col">Terciado Estructural 18 mm</span>
                <span class="superior-col">Terciado 30 mm Anti-impacto</span>
            </div>
            
            <div class="comparison-row">
                <span class="feature-col">Cubierta Techo</span>
                <span class="elite-col">Zinc Prepintado (Tipo 5v o 6v)</span>
                <span class="superior-col">Membrana PVC 2mm (Alta resistencia)</span>
            </div>
            
            <div class="comparison-row">
                <span class="feature-col">Puertas Exteriores</span>
                <span class="elite-col">Pino Radiata</span>
                <span class="superior-col">Pino Oregón Premium</span>
            </div>
            
            <div class="comparison-row">
                <span class="feature-col">Mobiliario</span>
                <span class="elite-col">Muebles Estándar</span>
                <span class="superior-col">Melamina 18mm + Cuarzo/Granito</span>
            </div>

        </div>

        <div class="modal-footer">
            <button class="eco-primary-btn" onclick="StepConstructor.closeComparison()">ENTENDIDO</button>
        </div>
    </div>
</div>

<!-- MODAL: COTIZACIÓN (CONTACTO) -->
<div id="eco-modal-quote" class="eco-modal" style="display:none;">
    <div class="eco-modal-content">
        <span class="close-modal" onclick="StepConstructor.closeQuoteModal()">&times;</span>
        <div class="modal-header">
            <h3>SOLICITAR COTIZACIÓN</h3>
            <p>Te contactaremos para confirmar y formalizar tu presupuesto.</p>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px;margin-top:20px;">
            <div class="form-group">
                <label>NOMBRE COMPLETO</label>
                <input type="text" id="quote-nombre" class="eco-input" placeholder="Ej: Juan Pérez">
            </div>
            <div class="form-group">
                <label>TELÉFONO</label>
                <input type="tel" id="quote-telefono" class="eco-input" placeholder="Ej: +56 9 1234 5678">
            </div>
            <div class="form-group">
                <label>EMAIL</label>
                <input type="email" id="quote-email" class="eco-input" placeholder="Ej: tu@correo.cl">
            </div>
        </div>
        <div class="modal-footer" style="margin-top:24px;">
            <button class="eco-primary-btn" onclick="StepConstructor.submitQuote()">ENVIAR COTIZACIÓN 🚀</button>
        </div>
    </div>
</div>

    </div>
</div>

<?php
return ob_get_clean();
}
add_shortcode( 'cotizador_ecomodulares', 'eco_shortcode_cotizador' );