/* =================================
   CONSTRUCTOR - VERSION: CLP-DIRECTO v5.1
   Precios: directo desde store (sin doble conversión)
   Obra civil: 21 UF × valUF del día × factor m²
   Transporte: km × $3.000 × factor m² (ya en CLP)
   ================================= */

const StepConstructor = {
    state: { activeMenu: null, version: 'elite', displayMode: 'uf' },

    // ─────────────────────────────────────────────
    // HELPER: Formatea CLP con separador de miles
    // ─────────────────────────────────────────────
    fCLP: function(clp) {
        return '$' + Math.round(clp).toLocaleString('es-CL');
    },
    fUF: function(clp) {
        if (this.state.displayMode === 'clp') return this.fCLP(clp);
        const uf = parseFloat(EcoStore.state.uf) || 38000;
        return (Math.round(clp) / uf).toFixed(1) + ' UF';
    },

    toggleDisplayMode: function() {
        this.state.displayMode = this.state.displayMode === 'uf' ? 'clp' : 'uf';
        const isUF = this.state.displayMode === 'uf';
        const btn  = document.getElementById('btn-toggle-currency');
        if (btn) {
            btn.textContent = isUF ? 'Ver en $ CLP' : 'Ver en UF';
            btn.classList.toggle('active-clp', !isUF);
        }
        this.renderCanvas();
        this.recalculateTotal();
    },

    getIconSvg: function(tipo) {
        const color = "#47702A"; const stroke = "1.5";
        const icons = {
            'bedroom': `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="M2 19h20"/><path d="M2 10h20"/><path d="M2 19V9a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v10"/><path d="M15 19V9a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v10"/></svg>`,
            'bath':    `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-1.5C2.5 2 2.5 5 5 7.5"/><path d="M5 7.5V22h14V7.5L16 3.5"/><path d="M12 22v-6.5"/><path d="M9 12h6"/></svg>`,
            'kitchen': `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="10" width="20" height="12" rx="2"/><path d="M6 10V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4"/><circle cx="7" cy="15" r="1"/><circle cx="17" cy="15" r="1"/></svg>`,
            'living':  `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="M20 9V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v2"/><path d="M2 15h20"/><path d="M4 15v4h4v-4"/><path d="M16 15v4h4v-4"/></svg>`,
            'generic': `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h18v18H3z"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>`,
            'tiny':    `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`
        };
        return icons[tipo] || icons['generic'];
    },

    init: function() {
        console.log("🏗️ Constructor CLP-DIRECTO v5.1 iniciado");
        this.cacheDOM();
        if (!this.view) return;
        this.bindEvents();
        if (!document.querySelector('.eco-version-floater')) this.renderVersionSwitch();
        this.renderCanvasEmpty();
    },

    cacheDOM: function() {
        this.view        = document.getElementById('view-constructor');
        this.canvas      = document.getElementById('house-container');
        this.btnWhatsapp = document.getElementById('btn-cotizar-whatsapp');
    },

    bindEvents: function() {
        document.addEventListener('click', (e) => {
            const menuItem = e.target.closest('.eco-menu-item');
            if (menuItem) {
                if (window.hideStartMessage) window.hideStartMessage();
                this.toggleMenu(menuItem.dataset.menu);
                e.stopPropagation(); return;
            }
            if (!e.target.closest('.eco-submenu') && !e.target.closest('.eco-top-bar')) {
                this.closeAllMenus();
            }
        });
        if (this.btnWhatsapp) {
            this.btnWhatsapp.addEventListener('click', () => this.openQuoteModal());
        }
    },

    toggleMenu: function(menuName) {
        if (window.currentProjectType === 'ecotiny' && menuName !== 'tiny') return;
        const submenu = document.getElementById('submenu-' + menuName);
        if (!submenu) return;
        if (this.state.activeMenu === menuName) {
            submenu.classList.remove('active');
            this.state.activeMenu = null;
        } else {
            this.closeAllMenus();
            submenu.classList.add('active');
            this.state.activeMenu = menuName;
        }
    },

    closeAllMenus: function() {
        document.querySelectorAll('.eco-submenu').forEach(el => el.classList.remove('active'));
        this.state.activeMenu = null;
    },

    renderVersionSwitch: function() {
        const switchHTML = `
            <div class="eco-version-floater">
                <span>CALIDAD:</span>
                <div class="switch-container">
                    <button class="ver-btn active" onclick="StepConstructor.changeVersion('elite')">ELITE</button>
                    <button class="ver-btn" onclick="StepConstructor.changeVersion('superior')">SUPERIOR</button>
                </div>
                <div class="eco-info-trigger" onclick="StepConstructor.openComparison()" title="Ver diferencias">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:22px;height:22px;display:block;">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="16" x2="12" y2="12"></line>
                        <line x1="12" y1="8" x2="12.01" y2="8"></line>
                    </svg>
                </div>
            </div>`;
        const topBar = document.querySelector('.eco-top-bar-container');
        if (topBar) {
            const old = document.querySelector('.eco-version-floater');
            if (old) old.remove();
            topBar.insertAdjacentHTML('afterend', switchHTML);
        }
    },

    openComparison: function() {
        const modal = document.getElementById('eco-modal-comparison');
        if (modal) modal.style.display = 'flex';
    },

    closeComparison: function() {
        const modal = document.getElementById('eco-modal-comparison');
        if (modal) modal.style.display = 'none';
    },

    // ─────────────────────────────────────────────
    // HELPER interno: extrae precios CLP desde un producto del catálogo
    // Todos los productos (módulos y EcoTiny) usan precioEliteUF × valUF
    // ─────────────────────────────────────────────
    _getPreciosCLP: function(prod, tipo, valUF) {
        if (!prod) return { elite: 0, superior: 0, equip: 0 };
        return {
            elite:    Math.round((prod.precioEliteUF    || 0) * valUF),
            superior: Math.round((prod.precioSuperiorUF || 0) * valUF),
            equip:    Math.round((prod.equipamientoUF   || 0) * valUF),
        };
    },

    // Recalcula precios CLP del carrito cuando cambia valUF o versión
    refreshCarritoPrices: function() {
        const valUF = parseFloat(EcoStore.state.uf) || 38000;
        EcoStore.state.carrito.forEach(item => {
            // Solo recalcular si NO es un upgrade manual (tipo 'extra')
            if (item.tipo === 'extra') return;
            const grupo = item.tipo === 'tiny' ? EcoStore.catalog.ecotiny : EcoStore.catalog.modulos;
            const prod  = grupo ? grupo.find(p => p.nombre === item.nombre) : null;
            if (!prod) return;
            const p = this._getPreciosCLP(prod, item.tipo, valUF);
            item.precioEliteCLP    = p.elite;
            item.precioSuperiorCLP = p.superior;
            item.equipamientoCLP   = p.equip;
        });
    },

    changeVersion: function(version) {
        if (!EcoStore.state) EcoStore.state = {};
        EcoStore.state.version = version;
        document.querySelectorAll('.ver-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.innerText.toLowerCase() === version) btn.classList.add('active');
        });
        this.refreshCarritoPrices();
        if (window.currentProjectType === 'ecotiny') this.updateTinyFeaturesUI();
        this.renderCanvas();
        this.recalculateTotal();
    },

    renderCanvasEmpty: function() {
        if (!this.canvas) return;
        if (EcoStore.state.carrito.length === 0) {
            this.canvas.innerHTML = '<div class="empty-msg"><p>SELECCIONA UNA CATEGORÍA ARRIBA <br>PARA AGREGAR MÓDULOS</p></div>';
        }
    },

    // ─────────────────────────────────────────────
    // addModule: distingue módulos (CLP directo) vs EcoTiny (UF → CLP)
    // ─────────────────────────────────────────────
    addModule: function(nombre, m2, tipo) {
        const esTiny = tipo === 'tiny';
        const grupo  = esTiny ? EcoStore.catalog.ecotiny : EcoStore.catalog.modulos;
        const prod   = grupo ? grupo.find(p => p.nombre === nombre) : null;

        if (esTiny) {
            EcoStore.state.carrito = [];
        } else {
            EcoStore.state.carrito = EcoStore.state.carrito.filter(i => i.tipo !== 'tiny');
        }

        const valUF = parseFloat(EcoStore.state.uf) || 38000;
        const p     = this._getPreciosCLP(prod, tipo, valUF);

        EcoStore.state.carrito.push({
            id:                Date.now(),
            nombre,
            m2,
            precioEliteCLP:    p.elite,
            precioSuperiorCLP: p.superior,
            equipamientoCLP:   p.equip,
            tipo,
            hasEquip: false,
            img: prod ? (prod.img || '') : ''
        });

        this.closeAllMenus();
        this.renderCanvas();
        this.recalculateTotal();
        ecoNotify(`${nombre} agregado al proyecto`, "success");
    },

    removeModule: function(id) {
        EcoStore.state.carrito = EcoStore.state.carrito.filter(m => m.id !== id);
        this.renderCanvas();
        this.recalculateTotal();
    },

    toggleEquip: function(id) {
        const item = EcoStore.state.carrito.find(i => i.id === id);
        if (item) { item.hasEquip = !item.hasEquip; this.recalculateTotal(); }
    },

    // ─────────────────────────────────────────────
    // renderCanvas: muestra precios CLP directo
    // ─────────────────────────────────────────────
    renderCanvas: function() {
        if (!this.canvas) return;
        this.canvas.innerHTML = '';
        if (EcoStore.state.carrito.length === 0) { this.renderCanvasEmpty(); return; }

        const version = EcoStore.state.version || 'elite';

        EcoStore.state.carrito.forEach(item => {
            const precioCLP = version === 'elite' ? item.precioEliteCLP : item.precioSuperiorCLP;
            const precioHTML = (!precioCLP || precioCLP === 0)
                ? `<span class="meta-uf special-price">INCLUIDO</span>`
                : `<span class="meta-uf">${this.fUF(precioCLP)}</span>`;

            let equipHTML = '';
            if (item.equipamientoCLP > 0) {
                const masterProd = (EcoStore.catalog.modulos || []).find(p => p.nombre === item.nombre) ||
                                   (EcoStore.catalog.ecotiny || []).find(p => p.nombre === item.nombre);
                const detalle = masterProd?.equipamientoDetalle || "Equipamiento completo según ficha técnica.";
                equipHTML = `
                    <div class="eco-card-equip">
                        <label class="equip-label-clean">
                            <input type="checkbox" onchange="StepConstructor.toggleEquip(${item.id})" ${item.hasEquip ? 'checked' : ''}>
                            <span class="equip-text">Combo Equipamiento <strong>+${this.fUF(item.equipamientoCLP)}</strong></span>
                        </label>
                        <div class="eco-info-help">
                            <span class="help-circle">i</span>
                            <div class="help-tooltip"><strong>DETALLES DEL COMBO</strong><p>${detalle}</p></div>
                        </div>
                    </div>`;
            } else {
                equipHTML = `
                    <div class="eco-card-equip no-equip-box">
                        <span class="no-equip-text">Sin equipamiento adicional</span>
                    </div>`;
            }

            const div = document.createElement('div');
            div.id = `block-${item.id}`;
            div.className = `eco-card-premium ${item.tipo}`;
            div.innerHTML = `
                <div class="eco-card-close" onclick="StepConstructor.removeModule(${item.id})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </div>
                <div class="eco-card-image">
                    <img src="${item.img}" alt="${item.nombre}" onerror="this.src='https://placehold.co/400x250?text=Ecomodulares'">
                </div>
                <div class="eco-card-content">
                    <h4 class="eco-card-title">${item.nombre}</h4>
                    <div class="eco-card-meta">${precioHTML}<span class="meta-m2">${item.m2} m²</span></div>
                    ${equipHTML}
                </div>`;
            this.canvas.appendChild(div);
        });
    },

    // ─────────────────────────────────────────────
    // getObraCivilUF: Obra Civil = (m2 / 19.2) × 21 UF
    // Regla única para todos los módulos y EcoTiny
    // ─────────────────────────────────────────────
    getObraCivilUF: function(m2) {
        return (m2 / 19.2) * 21;
    },

    // recalculateTotal — cálculos exactos en CLP
    recalculateTotal: function() {
        if (!EcoStore.state?.carrito) return;

        const valUF   = parseFloat(EcoStore.state.uf) || 38000;
        const version = EcoStore.state.version || 'elite';
        const { costoPorKm, kmMinimo, moduloBaseM2 } = EcoStore.config.transporte;
        const km      = Math.max(EcoStore.state.ubicacion?.km || 0, kmMinimo);

        let subtotalCLP = 0;
        let equipCLP    = 0;
        let tM2         = 0;
        let obraUFTotal = 0;

        EcoStore.state.carrito.forEach(m => {
            subtotalCLP += (version === 'elite' ? m.precioEliteCLP : m.precioSuperiorCLP) || 0;
            tM2         += m.m2 || 0;
            if (m.hasEquip) equipCLP += m.equipamientoCLP || 0;
            if (m.m2 > 0) obraUFTotal += this.getObraCivilUF(m.m2);
        });

        const obraCLP       = Math.round(obraUFTotal * valUF);
        const transporteCLP = Math.round(km * costoPorKm * (tM2 / moduloBaseM2));
        const totalCLP      = subtotalCLP + equipCLP + obraCLP + transporteCLP;
        const ivaClp        = Math.round(totalCLP * 0.19);

        const set = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
        set('val-subtotal-uf',   this.fUF(subtotalCLP + equipCLP));
        set('val-obra-uf',       this.fUF(obraCLP));
        set('val-transporte-uf', this.fUF(transporteCLP));
        set('val-total-uf-neto', this.fUF(totalCLP));
        set('val-iva-clp',       this.fUF(ivaClp));
        const elTotal = document.getElementById('val-total-clp');
        if (elTotal) {
            if (this.state.displayMode === 'uf') {
                elTotal.innerHTML = `${this.fUF(totalCLP + ivaClp)}<small style="display:block;font-size:10px;opacity:0.6;margin-top:2px;">${this.fCLP(totalCLP + ivaClp)}</small>`;
            } else {
                elTotal.innerText = this.fCLP(totalCLP + ivaClp);
            }
        }

        const elFloat = document.getElementById('eco-floating-m2-display');
        if (elFloat) elFloat.innerText = tM2.toFixed(1) + ' M²';

        this.renderUpgradePrices();
    },

    // ─────────────────────────────────────────────
    // MODAL COTIZACIÓN
    // ─────────────────────────────────────────────
    openQuoteModal: function() {
        if (!EcoStore.state.carrito?.length) {
            ecoNotify("Tu proyecto está vacío. Agrega módulos para cotizar.", "error"); return;
        }
        if (!EcoStore.state.ubicacion?.comuna) {
            ecoNotify("⚠️ Debes seleccionar una ubicación.", "error"); return;
        }
        document.getElementById('eco-modal-quote').style.display = 'flex';
        document.getElementById('quote-nombre').focus();
    },

    closeQuoteModal: function() {
        document.getElementById('eco-modal-quote').style.display = 'none';
    },

    submitQuote: function() {
        const nombre   = document.getElementById('quote-nombre').value.trim();
        const telefono = document.getElementById('quote-telefono').value.trim();
        const email    = document.getElementById('quote-email').value.trim();

        if (!nombre)   { ecoNotify("Ingresa tu nombre completo.", "error"); return; }
        if (!telefono) { ecoNotify("Ingresa tu número de teléfono.", "error"); return; }
        if (!email)    { ecoNotify("Ingresa tu email para recibir la cotización.", "error"); return; }
        const version  = (EcoStore.state.version || 'elite').toUpperCase();
        const comuna   = EcoStore.state.ubicacion.comuna;
        const region   = EcoStore.state.ubicacion.region;
        const entorno  = EcoStore.state.ubicacion.tipo;
        const totalCLP = document.getElementById('val-total-clp')?.innerText || 'Consultar';
        const totalM2  = EcoStore.getSuperficieTotal().toFixed(1) + ' m²';
        const modelos  = EcoStore.state.carrito.map(m =>
            `${m.nombre}${m.hasEquip ? ' (con equipamiento)' : ''}`
        ).join(', ');

        const formData = new FormData();
        formData.append('action',   'eco_send_quote');
        formData.append('nonce',    ecoServerData.nonce);
        formData.append('nombre',   nombre);
        formData.append('telefono', telefono);
        formData.append('email',    email);
        formData.append('comuna',   comuna);
        formData.append('region',   region);
        formData.append('entorno',  entorno);
        formData.append('modelos',  modelos);
        formData.append('total',    totalCLP);
        formData.append('linea',    version);

        fetch(ecoServerData.ajaxUrl, { method: 'POST', body: formData })
            .then(r => r.json())
            .then(data => {
                if (data.success) console.log('✅ Correo enviado');
                else console.warn('⚠️ Error correo:', data.data);
            })
            .catch(err => console.error('Error AJAX:', err));

        let msg = `*SOLICITUD DE COTIZACIÓN — ECOMODULARES*%0A`;
        msg += `-------------------------------------------%0A`;
        msg += `👤 *NOMBRE:* ${nombre}%0A`;
        msg += `📞 *TELÉFONO:* ${telefono}%0A`;
        if (email) msg += `📧 *EMAIL:* ${email}%0A`;
        msg += `-------------------------------------------%0A`;
        msg += `📍 *UBICACIÓN:* ${comuna}%0A`;
        msg += `🏠 *LÍNEA:* ${version}%0A`;
        msg += `📏 *SUPERFICIE:* ${totalM2}%0A`;
        msg += `-------------------------------------------%0A*DETALLE:*%0A`;
        EcoStore.state.carrito.forEach((m, i) => {
            msg += `${i+1}. ${m.nombre}${m.hasEquip ? ' ✅ Con Equipamiento' : ' ❌ Sin Equipamiento'}%0A`;
        });
        msg += `-------------------------------------------%0A`;
        msg += `💰 *TOTAL ESTIMADO:* ${totalCLP} (C/IVA)%0A`;
        msg += `_(Incluye Logística, Obra Civil e IVA 19%)_%0A`;
        msg += `-------------------------------------------%0A`;
        msg += `Estimado equipo Ecomodulares,%0A`;
        msg += `Me comunico para solicitar información sobre el proyecto indicado. `;
        msg += `Quedo a disposición para coordinar una reunión o llamada y revisar detalles, plazos y condiciones.%0A`;
        msg += `Muchas gracias.`;

        StepConstructor.closeQuoteModal();
        ecoNotify("Redirigiendo a WhatsApp...", "success");
        setTimeout(() => { window.open(`https://wa.me/56973707955?text=${msg}`, '_blank'); }, 500);
    },

    showLocationInfo: function() {
        const ub = EcoStore.state.ubicacion;
        if (ub?.comuna) {
            ecoNotify(`📍 Proyecto en: <strong>${ub.comuna}</strong> (${ub.region}) — ${ub.tipo}`, "success");
        } else {
            ecoNotify("⚠️ No se ha configurado una ubicación.", "error");
        }
    },

    /* ===================== ECOTINY ===================== */
    selectTinyModel: function(modelName, isInitial = false) {
        document.getElementById('view-constructor').classList.add('config-activa');
        const placeholderMsg = document.getElementById('tiny-placeholder-msg');
        const activeView     = document.getElementById('tiny-active-view');
        if (placeholderMsg) placeholderMsg.style.display = 'none';
        if (activeView)     activeView.style.display = 'block';
        document.querySelectorAll('#ecotiny-configurator .tiny-side-panel').forEach(p => { p.style.opacity='1'; p.style.visibility='visible'; });
        if (!isInitial && window.hideStartMessage) window.hideStartMessage();

        const modelData = (EcoStore.catalog.ecotiny || []).find(m =>
            m.nombre.trim().toLowerCase() === modelName.trim().toLowerCase()
        );
        if (!modelData) return;

        const baseFeat = document.getElementById('tiny-base-features');
        if (baseFeat && modelData.features) {
            baseFeat.innerHTML = modelData.features.map(f => `<div class="feature-item">${f}</div>`).join('');
        }

        const valUF    = parseFloat(EcoStore.state.uf) || 38000;
        const equipCLP = Math.round((modelData.equipamientoUF || 0) * valUF);

        const checkMaster     = document.getElementById('check-tiny-equip-master');
        const labelPrice      = document.getElementById('label-tiny-equip-price');
        const titleMaster     = document.getElementById('title-tiny-equip-master');
        const tooltipText     = document.getElementById('tiny-equip-tooltip-text');
        const containerMaster = document.getElementById('container-tiny-equip-master');

        if (equipCLP > 0) {
            if (tooltipText)      tooltipText.innerText = modelData.equipamientoDetalle || 'Equipamiento completo.';
            if (containerMaster)  containerMaster.classList.remove('is-denied');
            if (checkMaster)      { checkMaster.checked = false; checkMaster.disabled = false; }
            if (titleMaster)      titleMaster.innerText = 'Pack Equipamiento Full';
            if (labelPrice)       labelPrice.innerText  = `+ ${this.fUF(equipCLP)}`;
        } else {
            if (containerMaster)  containerMaster.classList.add('is-denied');
            if (checkMaster)      { checkMaster.checked = false; checkMaster.disabled = true; }

            if (titleMaster)      titleMaster.innerText = 'Equipamiento';
            if (labelPrice)       labelPrice.innerText  = 'No incluye equipamiento adicional';
        }

        const acCheck      = document.getElementById('check-tiny-ac');
        const terraceCheck = document.getElementById('check-tiny-terrace');
        if (acCheck)      acCheck.checked      = false;
        if (terraceCheck) terraceCheck.checked = false;

        EcoStore.state.carrito = [{
            id:                Date.now(),
            nombre:            modelData.nombre,
            m2:                modelData.m2,
            precioEliteCLP:    Math.round((modelData.precioEliteUF    || 0) * valUF),
            precioSuperiorCLP: Math.round((modelData.precioSuperiorUF || 0) * valUF),
            equipamientoCLP:   equipCLP,
            tipo: 'tiny',
            img:  modelData.img,
            hasEquip: false
        }];

        const mainImg = document.getElementById('tiny-main-image');
        if (mainImg) {
            mainImg.style.opacity = '0';
            setTimeout(() => { mainImg.src = modelData.img; mainImg.style.opacity = '1'; }, 200);
        }

        document.querySelectorAll('.tiny-slide-card').forEach(card => {
            card.classList.remove('active');
            if (card.getAttribute('data-model') === modelName) {
                card.classList.add('active');
                card.scrollIntoView({ behavior:'smooth', block:'nearest', inline:'center' });
            }
        });

        this.updateTinyFeaturesUI();
        this.recalculateTotal();
    },

    updateTinyFeaturesUI: function() {
        const container = document.getElementById('tiny-base-features');
        if (!container) return;
        const tinyItem = EcoStore.state.carrito.find(i => i.tipo === 'tiny');
        if (!tinyItem) return;
        const modelData = (EcoStore.catalog.ecotiny || []).find(m => m.nombre === tinyItem.nombre);
        if (!modelData?.features) return;
        const version = EcoStore.state.version;
        container.innerHTML = modelData.features.map(f => {
            if (version === 'superior') f = f.replace('55mm','110mm').replace('Aluminio Monolítico','PVC Termopanel').replace('2x3"','2x4"');
            return `<div class="feature-item">${f}</div>`;
        }).join('');
    },

    toggleTinyEquipMaster: function() {
        const checkbox = document.getElementById('check-tiny-equip-master');
        const tinyItem = EcoStore.state.carrito.find(i => i.tipo === 'tiny');
        if (tinyItem && checkbox) {
            tinyItem.hasEquip = checkbox.checked;
            this.recalculateTotal();
            ecoNotify(tinyItem.hasEquip ? 'Pack Equipamiento añadido' : 'Pack Equipamiento removido',
                      tinyItem.hasEquip ? 'success' : 'error');
        }
    },

    toggleTinyUpgrade: function(upgradeKey, chk) {
        if (window.hideStartMessage) window.hideStartMessage();
        const valUF = parseFloat(EcoStore.state.uf) || 38000;
        const upgrades = {
            'ac':      { nombre: 'Aire Acondicionado', ufElite: 25, ufSuperior: 25 },
            'solar':   { nombre: 'Kit Solar Off-Grid',  ufElite: 85, ufSuperior: 85 },
            'terrace': { nombre: 'Terraza Frontal',      ufElite: 45, ufSuperior: 45 }
        };
        const upg = upgrades[upgradeKey];
        if (!upg) return;

        // Use checkbox state as source of truth to prevent double-fire issues
        const shouldAdd = chk ? chk.checked : (EcoStore.state.carrito.findIndex(i => i.nombre === upg.nombre) === -1);
        const index = EcoStore.state.carrito.findIndex(i => i.nombre === upg.nombre);

        if (shouldAdd && index === -1) {
            EcoStore.state.carrito.push({
                id:                Date.now(),
                nombre:            upg.nombre,
                m2:                0,
                precioEliteCLP:    Math.round(upg.ufElite    * valUF),
                precioSuperiorCLP: Math.round(upg.ufSuperior * valUF),
                equipamientoCLP:   0,
                tipo: 'extra',
                img:  '',
                hasEquip: false
            });
            ecoNotify(`${upg.nombre} añadido`, "success");
        } else if (!shouldAdd && index > -1) {
            EcoStore.state.carrito.splice(index, 1);
            ecoNotify(`${upg.nombre} removido`, "error");
        }
        this.recalculateTotal();
    },

    scrollTiny: function(direction) {
        const container = document.getElementById('tinySliderWindow');
        if (container) container.scrollBy({ left: direction * 230, behavior: 'smooth' });
    },

    renderUpgradePrices: function() {
        const valUF = parseFloat(EcoStore.state.uf) || 38000;
        const upgrades = { 'ac': 25, 'solar': 85, 'terrace': 45 };
        Object.entries(upgrades).forEach(([key, uf]) => {
            const el = document.getElementById(`price-upgrade-${key}`);
            if (el) el.innerText = `+ ${uf} UF`;
        });
    },

    // ─────────────────────────────────────────────
    // FICHA PDF — valores CLP exactos
    // ─────────────────────────────────────────────
    generateTechMemory: function() {
        const state = EcoStore.state;
        if (!state.carrito?.length) { ecoNotify("Agrega módulos primero.", "error"); return; }

        const valUF      = parseFloat(state.uf) || 38000;
        const version    = state.version || 'elite';
        const versionTag = version.toUpperCase();
        const fecha      = new Date().toLocaleDateString('es-CL');
        const idProyecto = "ECO-" + Math.floor(Math.random() * 90000 + 10000);
        const { costoPorKm, kmMinimo, moduloBaseM2 } = EcoStore.config.transporte;
        const km         = Math.max(state.ubicacion?.km || 0, kmMinimo);

        let subtotalCLP = 0, equipCLP = 0, tM2 = 0;
        state.carrito.forEach(m => {
            subtotalCLP += (version === 'elite' ? m.precioEliteCLP : m.precioSuperiorCLP) || 0;
            tM2         += m.m2 || 0;
            if (m.hasEquip) equipCLP += m.equipamientoCLP || 0;
        });

        let obraUFPDF = 0;
        state.carrito.forEach(m => { if (m.m2 > 0) obraUFPDF += StepConstructor.getObraCivilUF(m.m2); });
        const obraCLP       = Math.round(obraUFPDF * valUF);
        const transporteCLP = Math.round(km * costoPorKm * (tM2 / moduloBaseM2));
        const totalCLP      = subtotalCLP + equipCLP + obraCLP + transporteCLP;

        const esTiny       = window.currentProjectType === 'ecotiny';
        const nombreModelo = esTiny && state.carrito.length > 0 ? state.carrito[0].nombre : null;
        const hayEquip     = equipCLP > 0;
        const isCLP        = this.state.displayMode === 'clp';
        const fUFpdf       = (clp) => isCLP
            ? '$' + Math.round(clp).toLocaleString('es-CL')
            : (Math.round(clp) / valUF).toFixed(1) + ' UF';

        const filas = state.carrito.map((m, i) => {
            const pCLP = (version === 'elite' ? m.precioEliteCLP : m.precioSuperiorCLP) || 0;
            const eCLP = m.hasEquip ? (m.equipamientoCLP || 0) : 0;
            const bg   = i % 2 === 0 ? '#ffffff' : '#f7faf5';
            return `<tr style="background:${bg};">
                <td style="padding:13px 16px;border-bottom:1px solid #eef2eb;font-weight:600;font-size:13px;">${m.nombre.toUpperCase()}</td>
                <td style="padding:13px 16px;border-bottom:1px solid #eef2eb;text-align:center;color:#777;font-size:13px;">${m.m2 > 0 ? m.m2+' m²' : '—'}</td>
                <td style="padding:13px 16px;border-bottom:1px solid #eef2eb;text-align:right;color:#47702A;font-weight:700;font-size:14px;">${fUFpdf(pCLP)}</td>
                <td style="padding:13px 16px;border-bottom:1px solid #eef2eb;text-align:right;font-size:13px;">
                    ${m.hasEquip && eCLP > 0
                        ? `<span style="background:#eaf5e4;color:#2d6e1a;font-weight:700;padding:4px 12px;border-radius:20px;font-size:12px;">+ ${fUFpdf(eCLP)}</span>`
                        : '<span style="color:#ccc;font-size:12px;">—</span>'}
                </td>
            </tr>`;
        }).join('');

        const docHtml = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Cotización Ecomodulares — ${idProyecto}</title>
            <style>
                * { box-sizing: border-box; margin: 0; padding: 0; }
                body { font-family: 'Segoe UI', Roboto, Arial, sans-serif; background: #f0f0f0; color: #333; }
                .page { max-width: 1100px; margin: 30px auto; background: white; box-shadow: 0 4px 30px rgba(0,0,0,0.12); border-radius: 4px; overflow: hidden; }
                @media print {
                    body { background: white; }
                    .page { margin: 0; box-shadow: none; border-radius: 0; max-width: 100%; }
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
            </style>
        </head>
        <body>
        <div class="page">
            <div style="background:#47702A;padding:0;">
                <div style="padding:24px 50px;display:flex;justify-content:space-between;align-items:center;">
                    <div style="display:flex;align-items:center;gap:18px;">
                        <img src="https://ecomodulares.cl/wp-content/uploads/2021/05/Ecomodulares_blanco.png"
                             alt="Ecomodulares" style="height:44px;object-fit:contain;"
                             onerror="this.outerHTML='<span style=&quot;color:white;font-size:18px;font-weight:900;&quot;>ECOMODULARES</span>'">
                        <div style="width:1px;height:40px;background:rgba(255,255,255,0.3);margin:0 4px;"></div>
                        <div>
                            <div style="color:white;font-size:24px;font-weight:900;letter-spacing:2px;">FICHA TÉCNICA</div>
                            <div style="color:rgba(255,255,255,0.65);font-size:10px;letter-spacing:3px;text-transform:uppercase;margin-top:3px;">Arquitectura Modular Industrializada</div>
                        </div>
                    </div>
                    <div style="text-align:right;">
                        <div style="background:rgba(0,0,0,0.15);border-radius:6px;padding:12px 18px;font-size:11px;color:rgba(255,255,255,0.85);line-height:2;">
                            <div>FECHA: <strong style="color:white;">${fecha}</strong></div>
                            <div>ID COTIZACIÓN: <strong style="color:white;">${idProyecto}</strong></div>
                            <div>LÍNEA: <strong style="color:white;background:rgba(255,255,255,0.2);padding:1px 10px;border-radius:10px;font-size:11px;">${versionTag}</strong></div>
                        </div>
                    </div>
                </div>
                <div style="height:5px;background:linear-gradient(to right,#8ab86a,#47702A,#2d5a1a);"></div>
            </div>

            <div style="padding:40px 50px;">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:40px;">
                    <div style="border-radius:8px;border:1px solid #e8e8e8;overflow:hidden;">
                        <div style="background:#47702A;padding:10px 16px;">
                            <span style="color:white;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:2px;">📍 Emplazamiento</span>
                        </div>
                        <div style="padding:16px 18px;background:#fcfcfc;">
                            <table style="width:100%;font-size:13px;border-collapse:collapse;">
                                <tr><td style="padding:5px 0;color:#888;width:45%;">Región</td><td style="padding:5px 0;font-weight:600;">${state.ubicacion?.region||'—'}</td></tr>
                                <tr><td style="padding:5px 0;color:#888;">Comuna</td><td style="padding:5px 0;font-weight:600;">${state.ubicacion?.comuna||'—'}</td></tr>
                                <tr><td style="padding:5px 0;color:#888;">Entorno</td><td style="padding:5px 0;font-weight:600;">${state.ubicacion?.tipo||'—'}</td></tr>
                                <tr><td style="padding:5px 0;color:#888;">Dist. fábrica</td><td style="padding:5px 0;font-weight:600;">${state.ubicacion?.km||0} km</td></tr>
                            </table>
                        </div>
                    </div>
                    <div style="border-radius:8px;border:1px solid #daecd2;overflow:hidden;">
                        <div style="background:#355a1f;padding:10px 16px;">
                            <span style="color:white;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:2px;">📋 Resumen del Proyecto</span>
                        </div>
                        <div style="padding:16px 18px;background:#f8fbf7;">
                            <table style="width:100%;font-size:13px;border-collapse:collapse;">
                                <tr><td style="padding:5px 0;color:#888;width:45%;">Calidad</td><td style="padding:5px 0;font-weight:600;">Línea ${versionTag}</td></tr>
                                ${esTiny && nombreModelo ? `<tr><td style="padding:5px 0;color:#888;">Modelo</td><td style="padding:5px 0;font-weight:600;color:#47702A;">${nombreModelo}</td></tr>` : ''}
                                <tr><td style="padding:5px 0;color:#888;">Superficie</td><td style="padding:5px 0;font-weight:600;">${tM2.toFixed(1)} m²</td></tr>
                                ${!esTiny ? `<tr><td style="padding:5px 0;color:#888;">N° Módulos</td><td style="padding:5px 0;font-weight:600;">${state.carrito.length}</td></tr>` : ''}
                                <tr><td style="padding:5px 0;color:#888;">Valor UF ref.</td><td style="padding:5px 0;font-weight:600;">${this.fCLP(valUF)}</td></tr>
                            </table>
                        </div>
                    </div>
                </div>

                <div style="margin-bottom:8px;display:flex;align-items:center;gap:10px;">
                    <div style="width:4px;height:18px;background:#47702A;border-radius:2px;"></div>
                    <span style="font-size:11px;font-weight:700;color:#47702A;text-transform:uppercase;letter-spacing:2px;">Detalle de Módulos</span>
                </div>
                <table style="width:100%;border-collapse:collapse;margin-bottom:8px;font-size:13px;border-radius:8px;overflow:hidden;border:1px solid #e8f0e2;">
                    <thead>
                        <tr style="background:#47702A;color:white;">
                            <th style="padding:13px 16px;text-align:left;font-size:11px;letter-spacing:1px;font-weight:600;">MÓDULO</th>
                            <th style="padding:13px 16px;text-align:center;font-size:11px;letter-spacing:1px;font-weight:600;">M²</th>
                            <th style="padding:13px 16px;text-align:right;font-size:11px;letter-spacing:1px;font-weight:600;">PRECIO</th>
                            <th style="padding:13px 16px;text-align:right;font-size:11px;letter-spacing:1px;font-weight:600;">EQUIPAMIENTO</th>
                        </tr>
                    </thead>
                    <tbody>${filas}</tbody>
                </table>
                ${hayEquip
                    ? esTiny
                        ? `<p style="font-size:11px;color:#aaa;margin:0 0 35px 6px;font-style:italic;">* Equipamiento incluye closet, artefactos y muebles de cocina con cubierta de cuarzo o granito según modelo.</p>`
                        : `<p style="font-size:11px;color:#aaa;margin:0 0 35px 6px;font-style:italic;">* El equipamiento de cada módulo varía según su tipo e incluye los elementos indicados en la especificación técnica.</p>`
                    : `<div style="margin-bottom:35px;"></div>`}

                <div style="margin-bottom:8px;display:flex;align-items:center;gap:10px;">
                    <div style="width:4px;height:18px;background:#47702A;border-radius:2px;"></div>
                    <span style="font-size:11px;font-weight:700;color:#47702A;text-transform:uppercase;letter-spacing:2px;">Resumen de Inversión</span>
                </div>
                <table style="width:100%;border-collapse:collapse;margin-bottom:8px;font-size:13px;border:1px solid #e8f0e2;border-radius:8px;overflow:hidden;">
                    <tbody>
                        <tr style="background:#ffffff;border-bottom:1px solid #eef2eb;">
                            <td style="padding:14px 16px;color:#555;">Subtotal Módulos</td>
                            <td style="padding:14px 16px;text-align:right;font-weight:700;color:#333;font-size:14px;">${fUFpdf(subtotalCLP)}</td>
                        </tr>
                        ${hayEquip ? `
                        <tr style="background:#f7faf5;border-bottom:1px solid #eef2eb;">
                            <td style="padding:12px 16px 12px 32px;color:#47702A;font-size:12px;">↳ Equipamiento incluido</td>
                            <td style="padding:12px 16px;text-align:right;font-weight:700;color:#47702A;font-size:13px;">+ ${fUFpdf(equipCLP)}</td>
                        </tr>` : ''}
                        <tr style="background:${hayEquip ? '#ffffff' : '#f7faf5'};border-bottom:1px solid #eef2eb;">
                            <td style="padding:14px 16px;color:#555;">Obra Civil (Fundaciones e instalaciones)</td>
                            <td style="padding:14px 16px;text-align:right;font-weight:700;color:#333;font-size:14px;">${fUFpdf(obraCLP)}</td>
                        </tr>
                        <tr style="background:${hayEquip ? '#f7faf5' : '#ffffff'};border-bottom:1px solid #eef2eb;">
                            <td style="padding:14px 16px;color:#555;">Logística y Transporte</td>
                            <td style="padding:14px 16px;text-align:right;font-weight:700;color:#333;font-size:14px;">${fUFpdf(transporteCLP)}</td>
                        </tr>
                        <tr style="background:#47702A;">
                            <td style="padding:18px 16px;font-weight:900;font-size:16px;color:white;letter-spacing:1px;">TOTAL REFERENCIAL <span style="font-size:11px;font-weight:400;opacity:0.75;">(Sin IVA)</span></td>
                            <td style="padding:18px 16px;text-align:right;font-weight:900;font-size:20px;color:white;">${fUFpdf(totalCLP)}<div style="font-size:12px;font-weight:400;opacity:0.7;margin-top:4px;">${this.fCLP(totalCLP)} ref.</div></td>
                        </tr>
                    </tbody>
                </table>
                <p style="font-size:11px;color:#aaa;margin:0 0 35px 6px;font-style:italic;">* Valores expresados en UF al día de emisión (1 UF = ${this.fCLP(valUF)}), sin IVA. El IVA aplicable es del 19%.</p>

                <div style="background:#f8fbf7;border:1px solid #daecd2;border-left:4px solid #47702A;border-radius:0 8px 8px 0;padding:18px 22px;margin-bottom:40px;">
                    <div style="font-size:10px;font-weight:700;color:#47702A;text-transform:uppercase;letter-spacing:2px;margin-bottom:12px;">Información importante</div>
                    <ul style="padding-left:16px;font-size:12px;color:#555;line-height:2.2;margin:0;">
                        <li>Presupuesto referencial expresado en UF al día de emisión (1 UF = ${this.fCLP(valUF)}).</li>
                        <li>Los valores <strong>no incluyen IVA</strong>. El IVA aplicable es del 19% sobre el total.</li>
                        <li>La entrega es <strong>llave en mano</strong>, completamente terminada en fábrica.</li>
                        <li>Un ejecutivo Ecomodulares se contactará para confirmar y formalizar el presupuesto.</li>
                    </ul>
                </div>

                <div style="background:#47702A;border-radius:8px;padding:20px 25px;display:flex;justify-content:space-between;align-items:center;">
                    <div>
                        <div style="color:white;font-size:16px;font-weight:900;letter-spacing:1px;">ECOMODULARES</div>
                        <div style="color:rgba(255,255,255,0.7);font-size:11px;margin-top:4px;">www.ecomodulares.cl</div>
                        <div style="color:rgba(255,255,255,0.7);font-size:11px;">contacto@ecomodulares.cl</div>
                    </div>
                    <div style="text-align:right;font-size:10px;color:rgba(255,255,255,0.6);line-height:2;">
                        <div>Documento generado el ${fecha}</div>
                        <div>ID de cotización: <strong style="color:rgba(255,255,255,0.9);">${idProyecto}</strong></div>
                    </div>
                </div>
            </div>
        </div>
        </body></html>`;

        const win = window.open('', '_blank');
        win.document.write(docHtml);
        win.document.close();
        setTimeout(() => { win.focus(); win.print(); }, 600);
    }
};