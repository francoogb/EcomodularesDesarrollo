/* ==========================================================
   MAIN.JS - CONTROLADOR DE FLUJO Y NAVEGACIÓN
   ========================================================== */

window.currentProjectType = 'modular';

document.addEventListener('DOMContentLoaded', function() {
    console.log("🚀 Iniciando App Ecomodulares...");

    // 1. Cargar UF desde servidor
    if (typeof ecoServerData !== 'undefined') {
        EcoStore.state.uf = parseFloat(ecoServerData.valorUF);
        console.log("💰 UF cargada:", EcoStore.state.uf);
    }
    // Aplicar precios del panel admin de forma síncrona
    if (typeof EcoStore.applyAdminPrices === 'function') EcoStore.applyAdminPrices();

    // 2. Iniciar Componentes
    if (typeof StepUbicacion !== 'undefined') StepUbicacion.init();
    if (typeof StepConstructor !== 'undefined') StepConstructor.init();

    // 3. Mostrar Pantalla 1 (Ubicación)
    const viewUbicacion = document.getElementById('view-ubicacion');
    if (viewUbicacion) viewUbicacion.style.display = 'flex';

    const viewSeleccion = document.getElementById('view-seleccion');
    if (viewSeleccion) viewSeleccion.style.cssText = 'display: none !important';

    const viewConstructor = document.getElementById('view-constructor');
    if (viewConstructor) viewConstructor.style.cssText = 'display: none !important';

    const viewSip = document.getElementById('view-sip');
    if (viewSip) viewSip.style.cssText = 'display: none !important';

    // 4. Configurar Botón Continuar
    setupLocationButton();
});

/* --- PASO 1 → PASO 2: UBICACIÓN → SELECCIÓN --- */
function setupLocationButton() {
    const btnContinuar = document.getElementById('btn-continuar');
    if (!btnContinuar) return;

    const newBtn = btnContinuar.cloneNode(true);
    btnContinuar.parentNode.replaceChild(newBtn, btnContinuar);

    newBtn.addEventListener('click', function(e) {
        e.preventDefault();

        const comuna = document.getElementById('input-comuna').value;
        const lugar  = document.getElementById('input-lugar').value;

        if (!comuna) {
            ecoNotify("Debes seleccionar una comuna para calcular los costos de logística.", "error");
            return;
        }
        if (!lugar) {
            ecoNotify("Debes seleccionar el tipo de entorno (urbano, rural, playa, etc.).", "error");
            return;
        }

        // Guardar ubicación en el store
        EcoStore.state.ubicacion = {
            region: document.getElementById('input-region').selectedOptions[0].text,
            comuna: document.getElementById('input-comuna').selectedOptions[0].text,
            km: parseInt(comuna),
            tipo: lugar
        };

        console.log("✅ Ubicación guardada:", EcoStore.state.ubicacion);

        // Ir a la pantalla de SELECCIÓN
        document.getElementById('view-ubicacion').style.display = 'none';
        const viewSeleccion = document.getElementById('view-seleccion');
        if (viewSeleccion) viewSeleccion.style.cssText = 'display: flex !important';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

/* --- PASO 2 → PASO 2.5 / PASO 3: SELECCIÓN → FILTRO / CONSTRUCTOR / SIP --- */
window.selectProjectType = function(type) {
    window.currentProjectType = type;

    document.getElementById('view-seleccion').style.cssText = 'display: none !important';

    // SIP: mostrar vista informativa
    if (type === 'sip') {
        const viewSip = document.getElementById('view-sip');
        if (viewSip) viewSip.style.cssText = 'display: flex !important; flex-direction: column; height: 100vh; overflow: hidden;';
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
    }

    // MODULAR: ir directo al constructor
    if (type === 'modular') {
        const viewConstructor = document.getElementById('view-constructor');
        if (viewConstructor) viewConstructor.style.cssText = 'display: block !important';
        window.initModularConstructor();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
    }

    // ECOTINY: ir directo al constructor en modo tiny
    const viewConstructor = document.getElementById('view-constructor');
    viewConstructor.style.cssText = 'display: block !important';

    const topBar = document.querySelector('.eco-top-bar');
    if (topBar) topBar.style.display = 'none';

    document.getElementById('menu-group-modular').style.display = 'none';
    document.getElementById('ecotiny-configurator').style.display = 'block';
    document.getElementById('modular-canvas-container').style.display = 'none';

    document.querySelectorAll('#ecotiny-configurator .tiny-side-panel').forEach(p => {
        p.style.opacity = '0';
        p.style.visibility = 'hidden';
    });

    const msg = document.getElementById('eco-tiny-start-message');
    if (msg) { msg.style.display = 'block'; msg.style.opacity = '1'; }

    window.scrollTo({ top: 0, behavior: 'smooth' });
};

/* --- PASO 2.5 → PASO 3: activa modo modular en el constructor --- */
window.initModularConstructor = function() {
    const topBar = document.querySelector('.eco-top-bar');
    if (topBar) topBar.style.display = 'flex';
    document.getElementById('menu-group-modular').style.display = 'flex';
    document.getElementById('ecotiny-configurator').style.display = 'none';
    document.getElementById('modular-canvas-container').style.display = 'block';
    const msg = document.getElementById('eco-start-message');
    if (msg) { msg.style.display = 'block'; msg.style.opacity = '1'; }
};

/* --- VOLVER: FILTRO → SELECCIÓN --- */
window.goBackToSelection = function() {
    document.getElementById('view-pre-configuracion').style.cssText = 'display: none !important';
    const viewSel = document.getElementById('view-seleccion');
    if (viewSel) viewSel.style.cssText = 'display: flex !important';
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

/* --- FILTRO → CONSTRUCTOR --- */
window.goToConstructor = function() {
    document.getElementById('view-pre-configuracion').style.cssText = 'display: none !important';
    const viewConstructor = document.getElementById('view-constructor');
    if (viewConstructor) viewConstructor.style.cssText = 'display: block !important';
    window.initModularConstructor();
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

/* --- VOLVER: CONSTRUCTOR → UBICACIÓN --- */
window.goBackToLocation = function() {
    document.getElementById('view-seleccion').style.cssText = 'display: none !important';
    document.getElementById('view-ubicacion').style.display = 'flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

/* --- VOLVER: SIP → SELECCIÓN --- */
window.goBackToSeleccion = function() {
    const viewSip = document.getElementById('view-sip');
    if (viewSip) viewSip.style.cssText = 'display: none !important';
    const viewSel = document.getElementById('view-seleccion');
    if (viewSel) viewSel.style.cssText = 'display: flex !important';
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

/* --- TOGGLE VERSIÓN SIP --- */
window.setSipVersion = function(version) {
    const prices = {
        elite:    { label: 'ELITE',    precio: 'A cotizar' },
        superior: { label: 'SUPERIOR', precio: 'A cotizar' }
    };
    const p = prices[version];
    const elVersion = document.getElementById('sip-val-version');
    const elPrecio  = document.getElementById('sip-val-precio');
    if (elVersion) elVersion.innerText = p.label;
    if (elPrecio)  elPrecio.innerText  = p.precio;

    document.querySelectorAll('#sip-btn-elite, #sip-btn-superior').forEach(b => b.classList.remove('active'));
    const activeBtn = document.getElementById('sip-btn-' + version);
    if (activeBtn) activeBtn.classList.add('active');
};

/* --- WHATSAPP KIT SIP --- */
window.ecoSipWhatsapp = function() {
    const comuna  = EcoStore.state.ubicacion?.comuna || 'No especificada';
    const region  = EcoStore.state.ubicacion?.region || 'No especificada';
    const entorno = EcoStore.state.ubicacion?.tipo   || 'No especificado';
    let msg = `*SOLICITUD DE COTIZACIÓN — KIT SIP ECOMODULARES*%0A`;
    msg += `-------------------------------------------%0A`;
    msg += `📍 *UBICACIÓN:* ${comuna}, ${region}%0A`;
    msg += `🌿 *ENTORNO:* ${entorno}%0A`;
    msg += `-------------------------------------------%0A`;
    msg += `Estimado equipo Ecomodulares,%0A`;
    msg += `Me interesa cotizar un Kit Autoarmado SIP para mi proyecto. `;
    msg += `Quedo a disposición para coordinar los detalles.%0A`;
    msg += `Muchas gracias.`;
    window.open(`https://wa.me/56973707955?text=${msg}`, '_blank');
};

/* --- UTILIDAD: CERRAR MENSAJE TUTORIAL --- */
window.hideStartMessage = function() {
    const msg     = document.getElementById('eco-start-message');
    const tinyMsg = document.getElementById('eco-tiny-start-message');
    if (msg)     { msg.style.opacity = '0';     setTimeout(() => msg.style.display = 'none', 300); }
    if (tinyMsg) { tinyMsg.style.opacity = '0'; setTimeout(() => tinyMsg.style.display = 'none', 300); }
};

/* --- FUNCIÓN GLOBAL DE NOTIFICACIONES --- */
window.ecoNotify = function(mensaje, tipo = 'error') {
    const container = document.getElementById('eco-toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `eco-toast eco-toast-${tipo}`;

    const icon = tipo === 'error'
        ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>'
        : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

    toast.innerHTML = `<div class="toast-icon">${icon}</div><div class="toast-msg">${mensaje}</div>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(20px)';
        toast.style.transition = 'all 0.5s ease';
        setTimeout(() => toast.remove(), 500);
    }, 4000);
};