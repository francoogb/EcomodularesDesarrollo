/* ==========================================================
   STORE.JS - BASE DE DATOS DE PRODUCTOS Y GEOGRAFÍA
   ========================================================== */

    // 1. ESTADO GLOBAL DE LA APLICACIÓN
   
const EcoStore = {
    // 1. ESTADO GLOBAL DE LA APLICACIÓN
    state: {
        uf: 38000, 
        ubicacion: { region: '', comuna: '', km: 0, tipo: '' },
        carrito: [],
        version: 'elite' // 'elite' o 'superior'
    },
     config: {
        transporte: {
            costoPorKm: 3000,      // $3.000 CLP / km
            kmMinimo: 200,         // Mínimo facturable
            moduloBaseM2: 19.2,    // Módulo de referencia
            origen: 'Mantagua'
        }
    },

    
    fetchUFReal: async function() {
        try {
            // Consultamos la API del gobierno (mindicador.cl)
            const response = await fetch('https://mindicador.cl/api/uf');
            const data = await response.json();
            
            // Obtenemos el valor de hoy
            const valorHoy = data.serie[0].valor;
            
            
            // Actualizamos el estado global
            // DESPUÉS (agrega justo debajo):
            this.state.uf = valorHoy;
            this.applyAdminPrices();

            // IMPORTANTE: Recalculamos los precios en pantalla con el nuevo valor
            if (typeof StepConstructor !== 'undefined' && StepConstructor.recalculateTotal) {
                StepConstructor.recalculateTotal();
            }
            
        } catch (error) {
            console.warn("⚠️ Error obteniendo UF automática. Se usará valor por defecto/local.", error);
            // Si falla la API, mantenemos el valor que ya estaba cargado o uno seguro
            if (!this.state.uf) this.state.uf = 38000;
        }
    },



        // 3.1 FUNCIÓN: Superficie Total del Carrito
    getSuperficieTotal: function() {
        return this.state.carrito.reduce((total, item) => {
            return total + (item.m2 || 0);
        }, 0);
    },
getDistanciaKm: function(region, comuna) {
    // Limpieza simple
    const clean = (s) => s.toLowerCase().trim()
        .replace(/región\s+(de\s+)?/, "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    
    const regBuscada = clean(region);
    const comBuscada = clean(comuna);
    
    
    // Buscar en dbRegiones
    for (const [regKey, comunas] of Object.entries(this.dbRegiones)) {
        if (clean(regKey) === regBuscada) {
            
            for (const c of comunas) {
                if (clean(c.nombre) === comBuscada) {
                    return c.km;
                }
            }
            
            return 0;
        }
    }
    
    console.error(`❌ Región no encontrada: ${region}`);
    return 0;
},
    // 3.3 FUNCIÓN CLAVE: Cálculo de Transporte
    calcularTransporte: function() {
        const kmReal = this.state.ubicacion.km || 0;
        const superficie = this.getSuperficieTotal();

        if (kmReal === 0 || superficie === 0) return 0;

        const { costoPorKm, kmMinimo, moduloBaseM2 } = this.config.transporte;

        // FÓRMULA EXACTA DEL PDF
        const kmFacturable = Math.max(kmReal, kmMinimo);
        const factorSuperficie = superficie / moduloBaseM2;

        return Math.round(kmFacturable * costoPorKm * factorSuperficie);
    },

 
        // Incluye todas las comunas y asigna KM basándose en la Capital Regional.
      dbRegiones: {
        // ZONA NORTE GRANDE
        "Arica y Parinacota": [
            { nombre: "Arica", km: 1960 },
            { nombre: "Camarones", km: 2000 },
            { nombre: "General Lagos", km: 2100 },
            { nombre: "Putre", km: 2080 }
        ],
        "Tarapacá": [
            { nombre: "Alto Hospicio", km: 1760 },
            { nombre: "Camiña", km: 1820 },
            { nombre: "Colchane", km: 1880 },
            { nombre: "Huara", km: 1750 },
            { nombre: "Iquique", km: 1760 },
            { nombre: "Pica", km: 1810 },
            { nombre: "Pozo Almonte", km: 1790 }
        ],
        "Antofagasta": [
            { nombre: "Antofagasta", km: 1280 },
            { nombre: "Calama", km: 1380 },
            { nombre: "María Elena", km: 1350 },
            { nombre: "Mejillones", km: 1270 },
            { nombre: "Ollagüe", km: 1520 },
            { nombre: "San Pedro de Atacama", km: 1430 },
            { nombre: "Sierra Gorda", km: 1360 },
            { nombre: "Taltal", km: 1230 },
            { nombre: "Tocopilla", km: 1310 }
        ],
        "Atacama": [
            { nombre: "Alto del Carmen", km: 640 },
            { nombre: "Caldera", km: 620 },
            { nombre: "Chañaral", km: 640 },
            { nombre: "Copiapó", km: 645 },
            { nombre: "Diego de Almagro", km: 670 },
            { nombre: "Freirina", km: 630 },
            { nombre: "Huasco", km: 605 },
            { nombre: "Tierra Amarilla", km: 660 },
            { nombre: "Vallenar", km: 620 }
        ],
        "Coquimbo": [
            { nombre: "Andacollo", km: 440 },
            { nombre: "Canela", km: 330 },
            { nombre: "Combarbalá", km: 380 },
            { nombre: "Coquimbo", km: 430 },
            { nombre: "Illapel", km: 290 },
            { nombre: "La Higuera", km: 410 },
            { nombre: "La Serena", km: 430 },
            { nombre: "Los Vilos", km: 185 },
            { nombre: "Monte Patria", km: 410 },
            { nombre: "Ovalle", km: 395 },
            { nombre: "Paiguano", km: 420 },
            { nombre: "Punitaqui", km: 375 },
            { nombre: "Río Hurtado", km: 360 },
            { nombre: "Salamanca", km: 270 },
            { nombre: "Vicuña", km: 420 }
        ],
        "Valparaíso": [
            { nombre: "Algarrobo", km: 85 },
            { nombre: "Cabildo", km: 115 },
            { nombre: "Calera", km: 75 },
            { nombre: "Calle Larga", km: 130 },
            { nombre: "Cartagena", km: 100 },
            { nombre: "Casablanca", km: 70 },
            { nombre: "Catemu", km: 120 },
            { nombre: "Concón", km: 15 },
            { nombre: "El Quisco", km: 95 },
            { nombre: "El Tabo", km: 98 },
            { nombre: "Hijuelas", km: 90 },
            { nombre: "Isla de Pascua", km: 3500 },
            { nombre: "Juan Fernández", km: 3500 },
            { nombre: "La Cruz", km: 65 },
            { nombre: "La Ligua", km: 100 },
            { nombre: "Limache", km: 55 },
            { nombre: "Llaillay", km: 110 },
            { nombre: "Los Andes", km: 130 },
            { nombre: "Nogales", km: 80 },
            { nombre: "Olmué", km: 60 },
            { nombre: "Panquehue", km: 115 },
            { nombre: "Papudo", km: 90 },
            { nombre: "Petorca", km: 110 },
            { nombre: "Puchuncaví", km: 25 },
            { nombre: "Putaendo", km: 135 },
            { nombre: "Quillota", km: 70 },
            { nombre: "Quilpué", km: 35 },
            { nombre: "Quintero", km: 20 },
            { nombre: "Rinconada", km: 135 },
            { nombre: "San Antonio", km: 90 },
            { nombre: "San Esteban", km: 132 },
            { nombre: "San Felipe", km: 125 },
            { nombre: "Santa María", km: 120 },
            { nombre: "Santo Domingo", km: 95 },
            { nombre: "Valparaíso", km: 30 },
            { nombre: "Villa Alemana", km: 45 },
            { nombre: "Viña del Mar", km: 25 },
            { nombre: "Zapallar", km: 75 },
            { nombre: "Mantagua", km: 0 }
        ],
        "Metropolitana de Santiago": [
            { nombre: "Alhué", km: 190 },
            { nombre: "Buin", km: 170 },
            { nombre: "Calera de Tango", km: 155 },
            { nombre: "Cerrillos", km: 140 },
            { nombre: "Cerro Navia", km: 135 },
            { nombre: "Colina", km: 145 },
            { nombre: "Conchalí", km: 138 },
            { nombre: "Curacaví", km: 90 },
            { nombre: "El Bosque", km: 148 },
            { nombre: "El Monte", km: 155 },
            { nombre: "Estación Central", km: 135 },
            { nombre: "Huechuraba", km: 140 },
            { nombre: "Independencia", km: 137 },
            { nombre: "Isla de Maipo", km: 160 },
            { nombre: "La Cisterna", km: 142 },
            { nombre: "La Florida", km: 148 },
            { nombre: "La Granja", km: 145 },
            { nombre: "La Pintana", km: 150 },
            { nombre: "La Reina", km: 145 },
            { nombre: "Lampa", km: 130 },
            { nombre: "Las Condes", km: 148 },
            { nombre: "Lo Barnechea", km: 155 },
            { nombre: "Lo Espejo", km: 143 },
            { nombre: "Lo Prado", km: 140 },
            { nombre: "Macul", km: 144 },
            { nombre: "Maipú", km: 138 },
            { nombre: "María Pinto", km: 120 },
            { nombre: "Melipilla", km: 150 },
            { nombre: "Ñuñoa", km: 142 },
            { nombre: "Padre Hurtado", km: 130 },
            { nombre: "Paine", km: 185 },
            { nombre: "Pedro Aguirre Cerda", km: 140 },
            { nombre: "Peñaflor", km: 155 },
            { nombre: "Peñalolén", km: 148 },
            { nombre: "Pirque", km: 165 },
            { nombre: "Providencia", km: 140 },
            { nombre: "Pudahuel", km: 128 },
            { nombre: "Puente Alto", km: 158 },
            { nombre: "Quilicura", km: 132 },
            { nombre: "Quinta Normal", km: 138 },
            { nombre: "Recoleta", km: 137 },
            { nombre: "Renca", km: 135 },
            { nombre: "San Bernardo", km: 152 },
            { nombre: "San Joaquín", km: 140 },
            { nombre: "San José de Maipo", km: 175 },
            { nombre: "San Miguel", km: 142 },
            { nombre: "San Pedro", km: 175 },
            { nombre: "San Ramón", km: 146 },
            { nombre: "Santiago", km: 135 },
            { nombre: "Talagante", km: 150 },
            { nombre: "Tiltil", km: 120 },
            { nombre: "Vitacura", km: 148 }
        ],
        "Libertador Gral. Bernardo O’Higgins": [
            { nombre: "Chimbarongo", km: 255 },
            { nombre: "Chépica", km: 260 },
            { nombre: "Codegua", km: 230 },
            { nombre: "Coinco", km: 240 },
            { nombre: "Coltauco", km: 255 },
            { nombre: "Doñihue", km: 245 },
            { nombre: "Graneros", km: 235 },
            { nombre: "La Estrella", km: 270 },
            { nombre: "Las Cabras", km: 260 },
            { nombre: "Litueche", km: 270 },
            { nombre: "Lolol", km: 275 },
            { nombre: "Machalí", km: 250 },
            { nombre: "Malloa", km: 265 },
            { nombre: "Marchihue", km: 285 },
            { nombre: "Nancagua", km: 260 },
            { nombre: "Navidad", km: 255 },
            { nombre: "Olivar", km: 245 },
            { nombre: "Palmilla", km: 255 },
            { nombre: "Paredones", km: 275 },
            { nombre: "Peralillo", km: 250 },
            { nombre: "Peumo", km: 240 },
            { nombre: "Pichidegua", km: 250 },
            { nombre: "Pichilemu", km: 260 },
            { nombre: "Placilla", km: 260 },
            { nombre: "Pumanque", km: 270 },
            { nombre: "Quinta de Tilcoco", km: 245 },
            { nombre: "Rancagua", km: 240 },
            { nombre: "Rengo", km: 245 },
            { nombre: "Requínoa", km: 242 },
            { nombre: "San Fernando", km: 280 },
            { nombre: "San Francisco de Mostazal", km: 230 },
            { nombre: "San Vicente de Tagua Tagua", km: 265 },
            { nombre: "Santa Cruz", km: 265 }
        ],
        "Maule": [
            { nombre: "Cauquenes", km: 370 },
            { nombre: "Chanco", km: 380 },
            { nombre: "Colbún", km: 360 },
            { nombre: "Constitución", km: 370 },
            { nombre: "Curepto", km: 360 },
            { nombre: "Curicó", km: 315 },
            { nombre: "Empedrado", km: 370 },
            { nombre: "Hualañé", km: 350 },
            { nombre: "Licantén", km: 345 },
            { nombre: "Linares", km: 370 },
            { nombre: "Longaví", km: 370 },
            { nombre: "Maule", km: 355 },
            { nombre: "Molina", km: 325 },
            { nombre: "Parral", km: 390 },
            { nombre: "Pelarco", km: 360 },
            { nombre: "Pelluhue", km: 375 },
            { nombre: "Pencahue", km: 360 },
            { nombre: "Rauco", km: 335 },
            { nombre: "Retiro", km: 385 },
            { nombre: "Romeral", km: 320 },
            { nombre: "Río Claro", km: 335 },
            { nombre: "Sagrada Familia", km: 340 },
            { nombre: "San Clemente", km: 350 },
            { nombre: "San Javier de Loncomilla", km: 365 },
            { nombre: "San Rafael", km: 345 },
            { nombre: "Talca", km: 345 },
            { nombre: "Teno", km: 310 },
            { nombre: "Vichuquén", km: 330 },
            { nombre: "Villa Alegre", km: 370 },
            { nombre: "Yerbas Buenas", km: 365 }
        ],
        "Ñuble": [
            { nombre: "Bulnes", km: 455 },
            { nombre: "Chillán Viejo", km: 448 },
            { nombre: "Chillán", km: 445 },
            { nombre: "Cobquecura", km: 455 },
            { nombre: "Coelemu", km: 460 },
            { nombre: "Coihueco", km: 465 },
            { nombre: "El Carmen", km: 460 },
            { nombre: "Ninhue", km: 465 },
            { nombre: "Ñiquén", km: 460 },
            { nombre: "Pemuco", km: 470 },
            { nombre: "Pinto", km: 455 },
            { nombre: "Portezuelo", km: 455 },
            { nombre: "Quillón", km: 465 },
            { nombre: "Quirihue", km: 460 },
            { nombre: "Ránquil", km: 468 },
            { nombre: "San Carlos", km: 458 },
            { nombre: "San Fabián", km: 490 },
            { nombre: "San Ignacio", km: 462 },
            { nombre: "San Nicolás", km: 475 },
            { nombre: "Treguaco", km: 470 },
            { nombre: "Yungay", km: 465 }
        ],
        "Biobío": [
            { nombre: "Alto Biobío", km: 590 },
            { nombre: "Antuco", km: 590 },
            { nombre: "Arauco", km: 565 },
            { nombre: "Cabrero", km: 555 },
            { nombre: "Cañete", km: 575 },
            { nombre: "Chiguayante", km: 560 },
            { nombre: "Concepción", km: 555 },
            { nombre: "Contulmo", km: 580 },
            { nombre: "Coronel", km: 560 },
            { nombre: "Curanilahue", km: 565 },
            { nombre: "Florida", km: 555 },
            { nombre: "Hualpén", km: 558 },
            { nombre: "Hualqui", km: 562 },
            { nombre: "Laja", km: 575 },
            { nombre: "Lebu", km: 580 },
            { nombre: "Los Álamos", km: 572 },
            { nombre: "Los Ángeles", km: 590 },
            { nombre: "Lota", km: 560 },
            { nombre: "Mulchén", km: 595 },
            { nombre: "Nacimiento", km: 575 },
            { nombre: "Negrete", km: 580 },
            { nombre: "Penco", km: 558 },
            { nombre: "Quilaco", km: 595 },
            { nombre: "Quilleco", km: 590 },
            { nombre: "San Pedro de la Paz", km: 558 },
            { nombre: "San Rosendo", km: 580 },
            { nombre: "Santa Bárbara", km: 590 },
            { nombre: "Santa Juana", km: 562 },
            { nombre: "Talcahuano", km: 558 },
            { nombre: "Tirúa", km: 585 },
            { nombre: "Tomé", km: 562 },
            { nombre: "Tucapel", km: 585 },
            { nombre: "Yumbel", km: 570 }
        ],
        "Araucanía": [
            { nombre: "Angol", km: 640 },
            { nombre: "Carahue", km: 670 },
            { nombre: "Cholchol", km: 660 },
            { nombre: "Collipulli", km: 665 },
            { nombre: "Cunco", km: 690 },
            { nombre: "Curacautín", km: 700 },
            { nombre: "Curarrehue", km: 720 },
            { nombre: "Ercilla", km: 680 },
            { nombre: "Freire", km: 650 },
            { nombre: "Galvarino", km: 670 },
            { nombre: "Gorbea", km: 668 },
            { nombre: "Lautaro", km: 655 },
            { nombre: "Loncoche", km: 670 },
            { nombre: "Lonquimay", km: 760 },
            { nombre: "Los Sauces", km: 668 },
            { nombre: "Lumaco", km: 675 },
            { nombre: "Melipeuco", km: 705 },
            { nombre: "Nueva Imperial", km: 655 },
            { nombre: "Padre las Casas", km: 658 },
            { nombre: "Perquenco", km: 655 },
            { nombre: "Pitrufquén", km: 655 },
            { nombre: "Pucón", km: 710 },
            { nombre: "Purén", km: 680 },
            { nombre: "Renaico", km: 660 },
            { nombre: "Saavedra", km: 690 },
            { nombre: "Temuco", km: 658 },
            { nombre: "Teodoro Schmidt", km: 668 },
            { nombre: "Toltén", km: 690 },
            { nombre: "Traiguén", km: 670 },
            { nombre: "Victoria", km: 662 },
            { nombre: "Vilcún", km: 672 },
            { nombre: "Villarrica", km: 698 }
        ],
        "Los Ríos": [
            { nombre: "Corral", km: 790 },
            { nombre: "Futrono", km: 810 },
            { nombre: "La Unión", km: 790 },
            { nombre: "Lago Ranco", km: 820 },
            { nombre: "Lanco", km: 768 },
            { nombre: "Los Lagos", km: 795 },
            { nombre: "Mariquina", km: 778 },
            { nombre: "Máfil", km: 780 },
            { nombre: "Paillaco", km: 790 },
            { nombre: "Panguipulli", km: 808 },
            { nombre: "Río Bueno", km: 808 },
            { nombre: "Valdivia", km: 775 }
        ],
        "Los Lagos": [
            { nombre: "Ancud", km: 1030 },
            { nombre: "Calbuco", km: 1020 },
            { nombre: "Castro", km: 1048 },
            { nombre: "Chaitén", km: 1200 },
            { nombre: "Chonchi", km: 1055 },
            { nombre: "Cochamó", km: 1120 },
            { nombre: "Curaco de Vélez", km: 1050 },
            { nombre: "Dalcahue", km: 1040 },
            { nombre: "Fresia", km: 1005 },
            { nombre: "Frutillar", km: 998 },
            { nombre: "Futaleufú", km: 1250 },
            { nombre: "Hualaihué", km: 1100 },
            { nombre: "Llanquihue", km: 990 },
            { nombre: "Los Muermos", km: 1010 },
            { nombre: "Maullín", km: 1015 },
            { nombre: "Osorno", km: 938 },
            { nombre: "Palena", km: 1220 },
            { nombre: "Puerto Montt", km: 1028 },
            { nombre: "Puerto Octay", km: 1020 },
            { nombre: "Puerto Varas", km: 1032 },
            { nombre: "Puqueldón", km: 1055 },
            { nombre: "Purranque", km: 1000 },
            { nombre: "Puyehue", km: 948 },
            { nombre: "Queilén", km: 1065 },
            { nombre: "Quellón", km: 1082 },
            { nombre: "Quemchi", km: 1052 },
            { nombre: "Quinchao", km: 1050 },
            { nombre: "Río Negro", km: 992 },
            { nombre: "San Juan de la Costa", km: 1065 },
            { nombre: "San Pablo", km: 965 }
        ],
        "Aisén del Gral. Carlos Ibáñez del Campo": [
            { nombre: "Aisén", km: 1420 },
            { nombre: "Chile Chico", km: 1520 },
            { nombre: "Cisnes", km: 1470 },
            { nombre: "Cochrane", km: 1500 },
            { nombre: "Coyhaique", km: 1420 },
            { nombre: "Guaitecas", km: 1480 },
            { nombre: "Lago Verde", km: 1470 },
            { nombre: "O’Higgins", km: 1470 },
            { nombre: "Río Ibáñez", km: 1440 },
            { nombre: "Tortel", km: 1510 }
        ],
        "Magallanes y de la Antártica Chilena": [
            { nombre: "Antártica", km: 4000 },
            { nombre: "Cabo de Hornos (Ex Navarino)", km: 3350 },
            { nombre: "Laguna Blanca", km: 3180 },
            { nombre: "Natales", km: 3220 },
            { nombre: "Porvenir", km: 3150 },
            { nombre: "Primavera", km: 3280 },
            { nombre: "Punta Arenas", km: 3150 },
            { nombre: "Río Verde", km: 3180 },
            { nombre: "San Gregorio", km: 3160 },
            { nombre: "Timaukel", km: 3380 },
            { nombre: "Torres del Paine", km: 3220 }
        ]
    },
    // 3. FUNCIÓN: Obtener valor UF según comuna
    getValorUF: function(region, comuna) {
        if (!this.dbRegiones[region]) {
            console.warn("Región no encontrada:", region);
            return 38000; // Default
        }
        
        const comunaData = this.dbRegiones[region].find(c => c.nombre === comuna);
        if (!comunaData) {
            console.warn("Comuna no encontrada en región:", region, comuna);
            return 38000; // Default
        }
        
        return this.state.uf || 38000;
    },

    // 4. FUNCIÓN: Actualizar UF cuando cambia la ubicación
    actualizarUFPorUbicacion: function(region, comuna) {
        const nuevoUF = this.getValorUF(region, comuna);
        if (nuevoUF !== this.state.uf) {
            this.state.uf = nuevoUF;
            
            // Recalcular carrito con nuevo UF
            if (typeof StepConstructor !== 'undefined') {
                StepConstructor.recalculateTotal();
            }
        }
    },




// 3. CATÁLOGO COMPLETO
catalog: {
modulos: [
    // --- DORMITORIOS ---
    { 
        id: 'm_dorm_prin', 
        nombre: 'Dormitorio Principal', 
        m2: 19.2, 
        precioEliteUF: 242,
        precioSuperiorUF: 295,
        equipamientoUF: 26,
        equipamientoDetalle: 'Incluye la fabricación e instalación de closet completo a medida dentro del dormitorio.',
        tipo: 'bedroom',
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/plano-dormitorio-principal-modular-19m2.jpg-scaled.jpg'
    },
    { 
        id: 'm_dorm_ban', 
        nombre: 'Dormitorio con Baño', 
        m2: 19.2, 
        precioEliteUF: 333,
        precioSuperiorUF: 385,
        equipamientoUF: 35,
        equipamientoDetalle: 'Incluye closet en dormitorio y vanitorio premium con cubierta de cuarzo en el área de baño.',
        tipo: 'bedroom', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/5-2-1536x864-1.png' 
    },
    { 
        id: 'm_dorm_nin', 
        nombre: 'Dormitorio Niños', 
        m2: 19.2, 
        precioEliteUF: 252,
        precioSuperiorUF: 294,
        equipamientoUF: 26,
        equipamientoDetalle: 'Incluye la fabricación e instalación de closet completo diseñado para dormitorio de niños.',
        tipo: 'bedroom', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/1-2-1024x576-1.png' 
    },
    { 
        id: 'm_dorm_nin_b', 
        nombre: 'Niños con Baño', 
        m2: 19.2, 
        precioEliteUF: 337,
        precioSuperiorUF: 384,
        equipamientoUF: 35,
        equipamientoDetalle: 'Incluye closet completo en dormitorio y vanitorio con cubierta de cuarzo en el baño de niños.',
        tipo: 'bedroom', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/5-1-scaled.jpg' 
    },
    { 
        id: 'm_dorm_dbl', 
        nombre: 'Dormitorio Doble', 
        m2: 22.4, 
        precioEliteUF: 294,
        precioSuperiorUF: 347,
        equipamientoUF: 45,
        equipamientoDetalle: 'Incluye la fabricación e instalación de closets completos para ambos dormitorios.',
        tipo: 'bedroom', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/9-1-min-scaled.jpg' 
    },
    { 
        id: 'm_walk', 
        nombre: 'Walking Closet', 
        m2: 9.0, 
        precioEliteUF: 175,
        precioSuperiorUF: 198,
        equipamientoUF: 45,
        equipamientoDetalle: 'Mobiliario completo para Walking Closet con diseño optimizado de almacenamiento.',
        tipo: 'bedroom', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/21-1024x576-1.png' 
    },

    // --- BAÑOS Y SERVICIOS ---
    { 
        id: 'm_bano', 
        nombre: 'Baño', 
        m2: 9.0, 
        precioEliteUF: 240,
        precioSuperiorUF: 261,
        equipamientoUF: 33,
        equipamientoDetalle: 'Incluye closet exterior de apoyo y vanitorio premium con cubierta de cuarzo en baño.',
        tipo: 'bath', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/13-1-1024x576-1.png' 
    },
    { 
        id: 'm_loggia', 
        nombre: 'Loggia', 
        m2: 9.0, 
        precioEliteUF: 192,
        precioSuperiorUF: 213,
        equipamientoUF: 24,
        equipamientoDetalle: 'Incluye fabricación de closet exterior de gran capacidad, ideal para ropa blanca.',
        tipo: 'generic', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/17-1024x576-1.png' 
    },

    // --- COCINA Y ESTAR ---
    { 
        id: 'm_cocina', 
        nombre: 'Cocina Comedor', 
        m2: 19.2, 
        precioEliteUF: 279,
        precioSuperiorUF: 320,
        equipamientoUF: 66,
        equipamientoDetalle: 'Muebles de cocina completos, equipamiento (encimera, horno, campana) y mesones con cubierta de cuarzo.',
        tipo: 'kitchen', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/08/33-1.png' 
    },
    { 
        id: 'm_coc_full', 
        nombre: 'Cocina-Estar-Comedor-Baño', 
        m2: 22.4, 
        precioEliteUF: 376,
        precioSuperiorUF: 428,
        equipamientoUF: 64,
        equipamientoDetalle: 'Muebles de cocina completos y mesón con cubierta de cuarzo premium.',
        tipo: 'kitchen', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/37-1-1024x576-2.png' 
    },
    { 
        id: 'm_liv_coc', 
        nombre: 'Living Comedor Cocina', 
        m2: 38.4, 
        precioEliteUF: 489,
        precioSuperiorUF: 530,
        equipamientoUF: 66,
        equipamientoDetalle: 'Cocina de concepto abierto con muebles completos y cubiertas de cuarzo de alta gama.',
        tipo: 'kitchen', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/57-768x432-1.jpg' 
    },
    { 
        id: 'm_estar', 
        nombre: 'Sala Estar', 
        m2: 19.2, 
        precioEliteUF: 268,
        precioSuperiorUF: 318,
        equipamientoUF: 0,
        equipamientoDetalle: 'Este módulo no requiere equipamiento de combo adicional.',
        tipo: 'living', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/29-2-1024x576-1.png' 
    },

    // --- EXTERIOR / COMPLEMENTARIOS ---
    { 
        id: 'm_quincho', 
        nombre: 'Quincho', 
        m2: 19.2, 
        precioEliteUF: 221,
        precioSuperiorUF: 242,
        equipamientoUF: 44,
        equipamientoDetalle: 'Equipamiento completo de quincho: Parrilla, campana de extracción y muebles de soporte.',
        tipo: 'generic', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/45-1024x576-1.png' 
    },
    { 
        id: 'm_terr_d', 
        nombre: 'Terraza Descubierta', 
        m2: 19.2, 
        precioEliteUF: 52,
        precioSuperiorUF: 52,
        equipamientoUF: 0,
        tipo: 'generic', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/49-1-1536x864-1.png' 
    },
    { 
        id: 'm_terr_c', 
        nombre: 'Terraza Cubierta', 
        m2: 19.2, 
        precioEliteUF: 154,
        precioSuperiorUF: 169,
        equipamientoUF: 0,
        tipo: 'generic', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/49-1-1536x864-1.png' 
    },
    { 
        id: 'm_acceso', 
        nombre: 'Acceso Vivienda', 
        m2: 19.2, 
        precioEliteUF: 57,
        precioSuperiorUF: 57,
        equipamientoUF: 0,
        tipo: 'generic', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/53-min-scaled.jpg' 
    },
    { 
        id: 'm_esc', 
        nombre: 'Escalera', 
        m2: 12.0, 
        precioEliteUF: 207,
        precioSuperiorUF: 236,
        equipamientoUF: 0,
        tipo: 'generic', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/25-1024x576-1.png' 
    },
    { 
        id: 'm_amp', 
        nombre: 'Ampliación', 
        m2: 19.2, 
        precioEliteUF: 207,
        precioSuperiorUF: 236,
        equipamientoUF: 0,
        tipo: 'generic', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/41-1-1024x576-1.png' 
    }
],
// ============================================================
// Tooltips resumidos según página oficial ecomodulares.cl
// ============================================================

ecotiny: [
    { 
        id: 't_doble_2d', 
        nombre: 'EcoTiny Doble 2D', 
        m2: 38.4, 
        precioEliteUF:    603,
        precioSuperiorUF: 693,
        equipamientoUF:   124,
        features: ["Estructura Metalcon 2x3\"", "Aislación Térmica 55mm", "Baño Completo con Artefactos", "Redes Internas Embutidas", "Ventanas Aluminio Monolítico"],
        equipamientoDetalle: "Closet en ambos dormitorios. Artefactos y muebles de cocina con cubierta de cuarzo.",
        tipo: 'tiny', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/plano-duplex-modular-38m2-2-dormitorios-scaled.jpg' 
    },
    { 
        id: 't_doble_1d', 
        nombre: 'EcoTiny Doble 1D', 
        m2: 38.4, 
        precioEliteUF:    586,
        precioSuperiorUF: 681,
        equipamientoUF:   98,
        features: ["Estructura Metalcon 2x3\"", "Aislación Térmica 55mm", "Baño Completo con Artefactos", "Redes Internas Embutidas", "Ventanas Aluminio Monolítico"],
        equipamientoDetalle: "Closet en dormitorio. Artefactos y muebles de cocina con cubierta de cuarzo.",
        tipo: 'tiny',
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/plano-duplex-modular-38m2-1-dormitorio-scaled.jpg' 
    },
    { 
        id: 't_tiny_1d', 
        nombre: 'EcoTiny 1D (25.6)', 
        m2: 25.6, 
        precioEliteUF:    436,
        precioSuperiorUF: 514,
        equipamientoUF:   98,
        features: ["Estructura Metalcon 2x3\"", "Aislación Térmica 55mm", "Baño Completo con Artefactos", "Redes Internas Embutidas", "Ventanas Aluminio Monolítico"],
        equipamientoDetalle: "Closet en dormitorio. Artefactos y muebles de cocina con cubierta de cuarzo.",
        tipo: 'tiny',
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/plano-tiny-house-modular-25m2-scaled.jpg' 
    },
    { 
        id: 't_refugio', 
        nombre: 'EcoTiny Refugio', 
        m2: 25.6, 
        precioEliteUF:    426,
        precioSuperiorUF: 476,
        equipamientoUF:    91,
        features: ["Estructura Metalcon 2x3\"", "Aislación Térmica 55mm", "Baño Completo con Artefactos", "Redes Internas Embutidas", "Ventanas Aluminio Monolítico"],
        equipamientoDetalle: "Closet en dormitorio. Artefactos y muebles de cocina con cubierta de cuarzo.",
        tipo: 'tiny', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/9-1-scaled.jpg' 
    },
    { 
        id: 't_cabana',
        nombre: 'EcoTiny Cabaña',
        m2: 22.4,
        precioEliteUF:    387,
        precioSuperiorUF: 458,
        equipamientoUF:   101,
        features: ["Estructura Metalcon 2x3\"", "Aislación Térmica 55mm", "Baño Completo con Artefactos", "Redes Internas Embutidas", "Ventanas Aluminio Monolítico"],
        equipamientoDetalle: "Closet en dormitorio. Artefactos y muebles de cocina con cubierta de cuarzo.",
        tipo: 'tiny', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/13-scaled.jpg' 
    },
    { 
        id: 't_nido', 
        nombre: 'EcoTiny Nido', 
        m2: 22.4, 
        precioEliteUF:    390,
        precioSuperiorUF: 454,
        equipamientoUF:   98,
        features: ["Estructura Metalcon 2x3\"", "Aislación Térmica 55mm", "Baño Completo con Artefactos", "Redes Internas Embutidas", "Ventanas Aluminio Monolítico"],
        equipamientoDetalle: "Closet en dormitorio. Artefactos y muebles de cocina con cubierta de cuarzo.",
        tipo: 'tiny',
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/17-1-scaled.jpg' 
    },
    { 
        id: 't_estudio', 
        nombre: 'EcoTiny Estudio', 
        m2: 19.2, 
        precioEliteUF:    352,
        precioSuperiorUF: 395,
        equipamientoUF:   100,
        features: ["Estructura Metalcon 2x3\"", "Aislación Térmica 55mm", "Baño Completo con Artefactos", "Redes Internas Embutidas", "Ventanas Aluminio Monolítico"],
        equipamientoDetalle: "Closet en dormitorio. Artefactos y muebles de cocina con cubierta de cuarzo.",
        tipo: 'tiny', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/21-1-scaled.jpg' 
    },
    { 
        id: 't_planta_libre', 
        nombre: 'EcoTiny Planta Libre', 
        m2: 19.2, 
        precioEliteUF:    242,
        precioSuperiorUF: 301,
        equipamientoUF:     0,
        features: ["Estructura Metalcon 2x3\"", "Aislación Térmica 55mm", "Espacio Libre Sin Divisiones", "Conexiones de Redes Base", "Ventanas Aluminio Monolítico"],
        equipamientoDetalle: "No incluye equipamiento.",
        tipo: 'tiny', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/25-scaled.jpg' 
    },
    { 
        id: 't_oficina', 
        nombre: 'EcoTiny Oficina', 
        m2: 19.2, 
        precioEliteUF:    301,
        precioSuperiorUF: 340,
        equipamientoUF:     0,
        features: ["Estructura Metalcon 2x3\"", "Aislación Térmica 55mm", "Recepción con Privado", "Kit Eléctrico Reforzado", "Ventanas Aluminio Monolítico"],
        equipamientoDetalle: "No incluye equipamiento.",
        tipo: 'tiny', 
        img: 'https://ecomodulares.cl/wp-content/uploads/2025/10/29-1-scaled.jpg' 
    }
],
    },
 
    templates: [
        // --- 1. CASA 2D/1B (44.8m²) - Combinación L ---
      { 
            id: 'T-CASA-L', 
            nombre: 'Combinación L', 
            dorm: 2, 
            banos: 1, 
            desc: 'Dormitorio principal más secundario. Estar, cocina, comedor y baño.', 
            piezas: ['m_dorm_dbl', 'm_coc_full'], 
            // PRECIOS FIJOS DEL CLIENTE
            precioEliteCLP: 24800000, 
            precioSuperiorCLP: 29780000, 
            equipamientoPrecioCLP: 4590000,
            imgUrl: 'https://ecomodulares.cl/wp-content/uploads/2025/10/0.00m-2-1024x576-1.png' 
        },
        
        // --- 2. CASA 2D/2B (124.2m²) - Combinación K ---
       { 
            id: 'T-CASA-K', 
            nombre: 'Combinación K', 
            dorm: 2, 
            banos: 2, 
            desc: 'Dormitorio principal con baño. Dormitorio estándar. Gran estar/cocina, baño social, terraza descubierta y acceso.', 
            piezas: ['m_dorm_ban', 'm_dorm_prin', 'm_liv_coc', 'm_bano', 'm_terr_d', 'm_acceso'], 
            // PRECIOS FIJOS DEL CLIENTE
            precioEliteCLP: 52560000, 
            precioSuperiorCLP: 61150000, 
            equipamientoPrecioCLP: 6160000,
            imgUrl: 'https://ecomodulares.cl/wp-content/uploads/2025/10/0.00m-1-1536x864-1.png' 
            
        },

        // --- 3. CASA 2D/1B (115.2m²) - Combinación C ---
       { 
            id: 'T-CASA-C', 
            nombre: 'Combinación C', 
            dorm: 2, 
            banos: 1, 
            desc: 'Dormitorio principal con baño. Dormitorio niños. Cocina, comedor y estar. Incluye terraza descubierta y acceso a terraza.', 
            piezas: ['m_dorm_ban', 'm_dorm_nin', 'm_liv_coc', 'm_terr_d', 'm_acceso'], 
            // PRECIOS FIJOS DEL CLIENTE
            precioEliteCLP: 44350000, 
            precioSuperiorCLP: 51450000, 
            equipamientoPrecioCLP: 7900000,
            imgUrl: 'https://ecomodulares.cl/wp-content/uploads/2025/10/0.00m-3-1536x864-1.png' 
        },
        
        // --- 4. CASA 3D/2B (105m²) - Combinación P (ACTUALIZADO) ---
        { 
            id: 'T-CASA-P', 
            nombre: 'Combinación P', 
            dorm: 3, 
            banos: 2, 
            desc: 'Dormitorio principal. Dormitorio niños. Dormitorio niños con baño. Baño social. Cocina, comedor y estar.', 
            piezas: ['m_dorm_prin', 'm_bano', 'm_dorm_nin', 'm_dorm_nin_b', 'm_liv_coc'], 
            // PRECIOS FIJOS DEL CLIENTE
            precioEliteCLP: 58370000, 
            precioSuperiorCLP: 68460000, 
            equipamientoPrecioCLP: 7900000,
            imgUrl: 'https://ecomodulares.cl/wp-content/uploads/2025/10/0.00m-4-1536x864-1.png' 
        }

    ],


// ============================================================
// REEMPLAZAR applyAdminPrices en store.js por este bloque
// ============================================================

applyAdminPrices: function() {
    if (typeof ecoAdminData === 'undefined') return;
    const data = ecoAdminData;

    // ── Módulos: usar UF guardada si existe, sino convertir desde CLP ──
    if (data.precios_modulos) {
        const valUF = parseFloat(this.state.uf) || 38000;
        this.catalog.modulos.forEach(mod => {
            const p = data.precios_modulos[mod.nombre];
            if (p) {
                if (p.elite_uf    !== undefined) mod.precioEliteUF    = parseFloat(p.elite_uf);
                else if (p.elite  !== undefined) mod.precioEliteUF    = parseFloat(p.elite)    / valUF;
                if (p.superior_uf !== undefined) mod.precioSuperiorUF = parseFloat(p.superior_uf);
                else if (p.superior !== undefined) mod.precioSuperiorUF = parseFloat(p.superior) / valUF;
                if (p.equip_uf    !== undefined) mod.equipamientoUF   = parseFloat(p.equip_uf);
                else if (p.equip  !== undefined) mod.equipamientoUF   = parseFloat(p.equip)    / valUF;
            }
        });
    }

    // ── EcoTiny: admin envía tanto CLP como UF ──
    // Usamos eliteUF / superiorUF / equipUF directamente
    if (data.precios_ecotiny) {
        this.catalog.ecotiny.forEach(mod => {
            const p = data.precios_ecotiny[mod.nombre];
            if (p) {
                // Preferir UF si están disponibles (admin los calcula)
                if (p.eliteUF    !== undefined) mod.precioEliteUF    = parseFloat(p.eliteUF);
                if (p.superiorUF !== undefined) mod.precioSuperiorUF = parseFloat(p.superiorUF);
                if (p.equipUF    !== undefined) mod.equipamientoUF   = parseFloat(p.equipUF);
            }
        });
    }

    // ── Transporte ──
    if (data.costo_km)  this.config.transporte.costoPorKm = parseInt(data.costo_km);
    if (data.km_minimo) this.config.transporte.kmMinimo   = parseInt(data.km_minimo);

    console.log("✅ Precios del panel admin aplicados");
},

};