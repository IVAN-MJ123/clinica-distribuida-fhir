const ModuloAdmision = (() => {
    let currentStep = 1, _formData = {}, patientId = null;
    const PAGE_SIZE = 10;
    let allPatients = [];
    let currentPage = 1;
    let showHistorical = false;
    // Control de paneles desplegables
    let showExtraFields = false;      // Datos adicionales básicos
    let showClinicalFields = false;   // Información clínica y administrativa
    let showColombiaFields = false;   // Extensiones Colombia
    let showAdvancedFields = false;   // Campos avanzados FHIR

    // ========== RENDER PRINCIPAL ==========
    function render() {
        let h = '<div class="fade-in"><div class="section-header"><h2><i class="fa-solid fa-user-plus"></i> Admisión de Pacientes</h2></div>';
        h += '<div class="steps-indicator">';
        h += `<div class="step${currentStep>=1?' active':''}${currentStep>1?' completed':''}"><div class="step-number">1</div><div class="step-label">Datos Personales</div></div>`;
        h += `<div class="step-line${currentStep>1?' completed':''}"></div>`;
        h += `<div class="step${currentStep>=2?' active':''}${currentStep>2?' completed':''}"><div class="step-number">2</div><div class="step-label">Nodo y Confirmación</div></div>`;
        h += `<div class="step-line${currentStep>2?' completed':''}"></div>`;
        h += `<div class="step${currentStep>=3?' active':''}"><div class="step-number">3</div><div class="step-label">Registro Completado</div></div>`;
        h += '</div><div class="card" id="form-container">' + renderStep() + '</div>';
        h += '<div class="card mt-4"><div class="card-header"><h3><i class="fa-solid fa-list"></i> Pacientes Registrados';
        h += ' <button class="btn btn-sm btn-outline" id="btn-refresh-list"><i class="fa-solid fa-arrows-rotate"></i></button>';
        h += ' <button class="btn btn-sm btn-outline" id="btn-toggle-history">' + (showHistorical ? 'Ver Recientes' : 'Ver Histórico') + '</button>';
        h += '</h3></div><div class="card-body" id="pacientes-list">Cargando...</div>';
        h += '<div class="pagination-controls" id="pagination-controls" style="display:flex;justify-content:center;gap:0.5rem;margin-top:1rem"></div>';
        h += '</div></div>';
        document.getElementById('main-content').innerHTML = h;
        setTimeout(() => {
            if (currentStep===1) setupEvents();
            if (currentStep===2) setupEventsStep2();
            if (currentStep===3) setupEventsStep3();
            cargarPacientes();
        }, 100);
    }

    // ========== CARGA DE PACIENTES ==========
    async function cargarPacientes() {
        const container = document.getElementById('pacientes-list');
        const pagination = document.getElementById('pagination-controls');
        if (!container) return;
        container.innerHTML = '<div class="spinner"></div>';
        const user = Auth.getCurrentUser();
        if (!user || (user.rol !== 'admin' && user.rol !== 'admision')) {
            container.innerHTML = '<div class="empty-state">Acceso restringido</div>';
            return;
        }
        const nodos = FHIR.getNodos();
        let pacientesMap = new Map();
        const promesas = Object.entries(nodos).map(async ([nid, nodo]) => {
            try {
                const res = await FHIR.search(nid, 'Patient', { _count: '100', _sort: '-_lastUpdated' });
                return { nid, nodo, entry: res.entry || [] };
            } catch(e) { return { nid, nodo, entry: [] }; }
        });
        const resultados = await Promise.all(promesas);
        for (const { nid, nodo, entry } of resultados) {
            entry.forEach(e => {
                const p = e.resource;
                const identifier = p.identifier?.[0];
                const numDoc = identifier?.value || 'SIN_DOC';
                const extension = p.extension?.find(ext => ext.url === 'http://example.org/nodo-origen');
                const nodoOrigen = extension?.valueString || 'Desconocido';
                if (!pacientesMap.has(numDoc)) {
                    const name = p.name?.[0] || {};
                    const address = p.address?.[0];
                    const telecom = p.telecom?.find(t => t.system === 'phone')?.value || '';
                    const email = p.telecom?.find(t => t.system === 'email')?.value || '';
                    const estadoCivil = p.maritalStatus?.coding?.[0]?.code || '';
                    pacientesMap.set(numDoc, {
                        id: p.id, name: `${name.given?.[0] || ''} ${name.family || ''}`,
                        gender: p.gender || 'N/A', birthDate: p.birthDate || 'N/A',
                        tipoDoc: identifier?.type?.coding?.[0]?.code || 'N/A',
                        numDoc: numDoc, nodoOrigen: nodoOrigen,
                        nodos: new Set([nodo.nombre]),
                        telecom, email, estadoCivil,
                        city: address?.city || '', state: address?.state || '',
                        lastUpdated: p.meta?.lastUpdated || ''
                    });
                } else {
                    pacientesMap.get(numDoc).nodos.add(nodo.nombre);
                }
            });
        }
        allPatients = Array.from(pacientesMap.values());
        const now = new Date();
        const recent = allPatients.filter(p => (now - new Date(p.lastUpdated)) < 24*60*60*1000);
        const historical = allPatients.filter(p => (now - new Date(p.lastUpdated)) >= 24*60*60*1000);
        if (showHistorical) allPatients = historical; else allPatients = recent;
        allPatients.sort((a,b) => new Date(b.lastUpdated) - new Date(a.lastUpdated));
        currentPage = 1;
        renderPage(container, pagination);
    }

    function renderPage(container, pagination) {
        const start = (currentPage - 1) * PAGE_SIZE;
        const pagePatients = allPatients.slice(start, start + PAGE_SIZE);
        const totalPages = Math.ceil(allPatients.length / PAGE_SIZE) || 1;
        if (pagePatients.length === 0) {
            container.innerHTML = '<div class="empty-state">No hay pacientes registrados en ningún nodo</div>';
            pagination.innerHTML = ''; return;
        }
        let html = '<div class="table-container"><table class="table"><thead><tr><th>Tipo Doc</th><th>Número Doc</th><th>Nombre</th><th>Ciudad</th><th>Teléfono</th><th>Nodo Origen</th><th>Réplicas</th><th>Acción</th></tr></thead><tbody>';
        pagePatients.forEach(p => {
            const nodosReplicas = Array.from(p.nodos).filter(n => n !== p.nodoOrigen).sort();
            const replicasBadges = nodosReplicas.length > 0 ? nodosReplicas.map(n => `<span class="badge badge-success" style="margin-right:2px">${n}</span>`).join('') : '<span class="badge badge-warning">Sin réplicas</span>';
            html += `<tr><td>${p.tipoDoc}</td><td>${p.numDoc}</td><td>${p.name}</td><td>${p.city || 'N/A'}</td><td>${p.telecom || 'N/A'}</td><td><span class="badge badge-primary">${p.nodoOrigen}</span></td><td>${replicasBadges}</td><td><button class="btn btn-sm btn-primary" onclick="ModuloAdmision.copiarDocumento('${p.numDoc}')"><i class="fa-solid fa-copy"></i> Copiar Doc</button></td></tr>`;
        });
        html += '</tbody></table></div>';
        container.innerHTML = html;
        let pagHtml = '';
        if (currentPage > 1) pagHtml += `<button class="btn btn-sm btn-outline" onclick="ModuloAdmision.goToPage(${currentPage-1})">Anterior</button>`;
        pagHtml += `<span style="align-self:center;font-size:0.9rem;color:var(--color-gray-600)">Página ${currentPage} de ${totalPages}</span>`;
        if (currentPage < totalPages) pagHtml += `<button class="btn btn-sm btn-outline" onclick="ModuloAdmision.goToPage(${currentPage+1})">Siguiente</button>`;
        pagination.innerHTML = pagHtml;
    }

    function goToPage(page) { currentPage = page; renderPage(document.getElementById('pacientes-list'), document.getElementById('pagination-controls')); }
    function copiarDocumento(numDoc) { navigator.clipboard.writeText(numDoc).then(() => App.showToast('Documento copiado: ' + numDoc, 'success')); }

    // ========== RENDER DE PASOS ==========
    function renderStep() {
        if (currentStep===1) return renderStep1();
        if (currentStep===2) return renderStep2();
        return renderStep3();
    }

    function renderStep1() {
        let h = '<div class="card-header"><h3>Datos Personales</h3></div><div class="card-body"><form id="form-admision-step1">';
        // Campos obligatorios
        h += '<div class="form-row"><div class="form-group"><label>Primer Nombre *</label><input class="form-input" id="given-name" required></div><div class="form-group"><label>Primer Apellido *</label><input class="form-input" id="family-name" required></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Tipo Documento *</label><select class="form-select" id="tipo-documento" required><option value="">Seleccionar</option><option value="CC">CC</option><option value="TI">TI</option><option value="CE">CE</option><option value="PA">Pasaporte</option></select></div><div class="form-group"><label>Número Documento *</label><input class="form-input" id="numero-documento" required></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Fecha Nacimiento *</label><input type="date" class="form-input" id="fecha-nacimiento" required></div><div class="form-group"><label>Género *</label><select class="form-select" id="genero" required><option value="">Seleccionar</option><option value="male">Masculino</option><option value="female">Femenino</option><option value="other">Otro</option></select></div></div>';

        // Panel: Datos adicionales básicos
        h += '<button type="button" class="btn btn-outline btn-sm" id="btn-toggle-extra" style="margin-bottom:1rem"><i class="fa-solid fa-chevron-down"></i> Datos adicionales (contacto, dirección, estado civil)</button>';
        h += '<div id="extra-fields" style="display:none;">';
        h += '<div class="form-row"><div class="form-group"><label>Teléfono</label><input type="tel" class="form-input" id="telefono"></div><div class="form-group"><label>Correo electrónico</label><input type="email" class="form-input" id="email"></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Dirección</label><input class="form-input" id="direccion" placeholder="Ej: Calle 123 #45-67"></div><div class="form-group"><label>Ciudad</label><input class="form-input" id="ciudad"></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Departamento</label><input class="form-input" id="departamento"></div><div class="form-group"><label>País</label><input class="form-input" id="pais" value="Colombia"></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Código Postal</label><input class="form-input" id="codigo-postal"></div><div class="form-group"><label>Estado Civil</label><select class="form-select" id="estado-civil"><option value="">Seleccionar</option><option value="S">Soltero(a)</option><option value="M">Casado(a)</option><option value="D">Divorciado(a)</option><option value="W">Viudo(a)</option></select></div></div>';
        h += '<h4 style="margin-top:1rem">Contacto de Emergencia</h4>';
        h += '<div class="form-row"><div class="form-group"><label>Nombre Completo</label><input class="form-input" id="contacto-nombre"></div><div class="form-group"><label>Teléfono</label><input type="tel" class="form-input" id="contacto-telefono"></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Parentesco</label><input class="form-input" id="contacto-parentesco" placeholder="Ej: Madre, Padre, Hermano"></div><div class="form-group"><label>Dirección Contacto</label><input class="form-input" id="contacto-direccion"></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Género Contacto</label><select class="form-select" id="contacto-genero"><option value="">Seleccionar</option><option value="male">Masculino</option><option value="female">Femenino</option><option value="other">Otro</option></select></div><div class="form-group"><label>Organización Contacto</label><input class="form-input" id="contacto-organizacion"></div></div>';
        h += '</div>'; // extra-fields

        // Panel: Información clínica y administrativa
        h += '<button type="button" class="btn btn-outline btn-sm" id="btn-toggle-clinical" style="margin-bottom:1rem"><i class="fa-solid fa-chevron-down"></i> Información clínica y administrativa</button>';
        h += '<div id="clinical-fields" style="display:none;">';
        h += '<div class="form-row"><div class="form-group"><label>¿Activo?</label><input type="checkbox" id="active" checked style="margin-top:8px"></div><div class="form-group"><label>¿Fallecido?</label><input type="checkbox" id="deceased"></div></div>';
        h += '<div class="form-group"><label>Fecha de fallecimiento (si aplica)</label><input type="date" class="form-input" id="deceased-date" disabled></div>';
        h += '<div class="form-row"><div class="form-group"><label>¿Parto múltiple?</label><input type="checkbox" id="multiple-birth"></div><div class="form-group"><label>Número de parto múltiple</label><input type="number" class="form-input" id="multiple-birth-number" disabled></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Médico Tratante (ID)</label><input class="form-input" id="practitioner" placeholder="Ej: Practitioner/123"></div><div class="form-group"><label>Organización (ID)</label><input class="form-input" id="organization" placeholder="Ej: Organization/456"></div></div>';
        h += '</div>'; // clinical-fields

        // Panel: Extensiones Colombia
        h += '<button type="button" class="btn btn-outline btn-sm" id="btn-toggle-colombia" style="margin-bottom:1rem"><i class="fa-solid fa-chevron-down"></i> Datos complementarios (Perfil Colombia)</button>';
        h += '<div id="colombia-fields" style="display:none;">';
        h += '<div class="form-row"><div class="form-group"><label>Discapacidad</label><input class="form-input" id="discapacidad"></div><div class="form-group"><label>Identidad de Género</label><select class="form-select" id="identidad-genero"><option value="">Seleccionar</option><option value="masculino">Masculino</option><option value="femenino">Femenino</option><option value="transgenero">Transgénero</option><option value="no-binario">No binario</option></select></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Orientación Sexual</label><select class="form-select" id="orientacion-sexual"><option value="">Seleccionar</option><option value="heterosexual">Heterosexual</option><option value="homosexual">Homosexual</option><option value="bisexual">Bisexual</option></select></div><div class="form-group"><label>Pertenencia Étnica</label><select class="form-select" id="pertenencia-etnica"><option value="">Seleccionar</option><option value="indigena">Indígena</option><option value="afro">Afrocolombiano</option><option value="mestizo">Mestizo</option><option value="blanco">Blanco</option><option value="raizal">Raizal</option><option value="palenquero">Palenquero</option><option value="gitano">Gitano</option></select></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Grupo Poblacional</label><select class="form-select" id="grupo-poblacional"><option value="">Seleccionar</option><option value="victima">Víctima del conflicto</option><option value="desplazado">Desplazado</option><option value="discapacitado">Persona con discapacidad</option><option value="migrante">Migrante</option><option value="recluso">Recluso</option></select></div><div class="form-group"><label>Nivel Educativo</label><select class="form-select" id="nivel-educativo"><option value="">Seleccionar</option><option value="ninguno">Ninguno</option><option value="primaria">Primaria</option><option value="secundaria">Secundaria</option><option value="tecnico">Técnico</option><option value="universitario">Universitario</option><option value="postgrado">Postgrado</option></select></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Ocupación</label><input class="form-input" id="ocupacion"></div><div class="form-group"><label>Estado de Aseguramiento</label><select class="form-select" id="estado-aseguramiento"><option value="">Seleccionar</option><option value="contributivo">Contributivo</option><option value="subsidiado">Subsidiado</option><option value="particular">Particular</option><option value="no-asegurado">No asegurado</option></select></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Código Aseguradora</label><input class="form-input" id="codigo-aseguradora"></div><div class="form-group"><label>Tipo de Vinculación</label><select class="form-select" id="tipo-vinculacion"><option value="">Seleccionar</option><option value="cotizante">Cotizante</option><option value="beneficiario">Beneficiario</option></select></div></div>';
        h += '</div>'; // colombia-fields

        // Panel: Campos avanzados FHIR
        h += '<button type="button" class="btn btn-outline btn-sm" id="btn-toggle-advanced" style="margin-bottom:1rem"><i class="fa-solid fa-chevron-down"></i> Campos avanzados FHIR</button>';
        h += '<div id="advanced-fields" style="display:none;">';
        h += '<div class="form-row"><div class="form-group"><label>Uso del nombre</label><select class="form-select" id="name-use"><option value="official">Official</option><option value="usual">Usual</option><option value="temp">Temp</option><option value="nickname">Nickname</option><option value="anonymous">Anonymous</option><option value="old">Old</option><option value="maiden">Maiden</option></select></div><div class="form-group"><label>Prefijo (Dr., Sra., etc.)</label><input class="form-input" id="name-prefix" placeholder="Ej: Dr."></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Sufijo (Jr., III, etc.)</label><input class="form-input" id="name-suffix" placeholder="Ej: Jr."></div><div class="form-group"><label>Uso de dirección</label><select class="form-select" id="address-use"><option value="home">Home</option><option value="work">Work</option><option value="temp">Temp</option><option value="old">Old</option></select></div></div>';
        h += '<div class="form-row"><div class="form-group"><label>Idioma preferido</label><select class="form-select" id="idioma"><option value="es">Español</option><option value="en">Inglés</option></select></div><div class="form-group"><label>URL de foto</label><input class="form-input" id="photo-url" placeholder="https://..."></div></div>';
        h += '</div>'; // advanced-fields

        h += '<button type="submit" class="btn btn-primary btn-lg" style="float:right">Continuar <i class="fa-solid fa-arrow-right"></i></button></form></div>';
        return h;
    }

    function renderStep2() {
        return '<div class="card-header"><h3>Selección de Nodo</h3></div><div class="card-body"><p>Seleccione el nodo:</p><div class="node-selector">' +
            '<div class="node-option selected" data-nodo="sincelejo"><div class="node-option-name">Sincelejo</div><div class="node-option-city">Caribe</div></div>' +
            '<div class="node-option" data-nodo="bogota"><div class="node-option-name">Bogotá</div><div class="node-option-city">Centro</div></div>' +
            '<div class="node-option" data-nodo="medellin"><div class="node-option-name">Medellín</div><div class="node-option-city">Antioquia</div></div></div>' +
            '<p class="mt-3"><strong>Paciente:</strong> <span id="resumen-paciente"></span></p>' +
            '<div style="display:flex;justify-content:space-between;margin-top:1rem"><button class="btn btn-outline" id="btn-volver">Volver</button><button class="btn btn-primary btn-lg" id="btn-registrar">Registrar Paciente</button></div></div>';
    }

    function renderStep3() {
        return '<div class="card-body text-center" style="padding:3rem"><i class="fa-solid fa-circle-check" style="font-size:4rem;color:var(--color-success)"></i><h3 style="color:var(--color-success)">¡Paciente Registrado!</h3><p>Número de Documento: <code>'+ (_formData.numeroDocumento||'') +'</code></p><button class="btn btn-primary mt-3" onclick="ModuloAdmision.nuevoPaciente()">Nuevo Paciente</button> <button class="btn btn-outline mt-3" onclick="App.navigateTo(\'triage\')">Ir a Triage</button></div>';
    }

    // ========== REGISTRO DE PACIENTE ==========
    async function registrarPaciente() {
        let btn = document.getElementById('btn-registrar'); if (btn) { btn.disabled = true; btn.textContent = 'Registrando...'; }
        try {
            let nodoId = FHIR.getNodoActivo();
            // Construir objeto Patient completo
            let patientData = { resourceType: 'Patient' };

            // Extensiones
            patientData.extension = [];
            patientData.extension.push({ url: 'http://example.org/nodo-origen', valueString: nodoId });
            // Extensiones Colombia
            const extColombia = [
                { id: 'discapacidad', prop: 'discapacidad' },
                { id: 'identidad-genero', prop: 'identidadGenero' },
                { id: 'orientacion-sexual', prop: 'orientacionSexual' },
                { id: 'pertenencia-etnica', prop: 'pertenenciaEtnica' },
                { id: 'grupo-poblacional', prop: 'grupoPoblacional' },
                { id: 'nivel-educativo', prop: 'nivelEducativo' },
                { id: 'ocupacion', prop: 'ocupacion' },
                { id: 'estado-aseguramiento', prop: 'estadoAseguramiento' },
                { id: 'codigo-aseguradora', prop: 'codigoAseguradora' },
                { id: 'tipo-vinculacion', prop: 'tipoVinculacion' }
            ];
            extColombia.forEach(ext => {
                const val = _formData[ext.prop];
                if (val) patientData.extension.push({ url: `http://example.org/co-${ext.id}`, valueString: val });
            });

            // Identificador
            patientData.identifier = [{
                use: 'official',
                type: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v2-0203', code: _formData.tipoDocumento || 'CC' }] },
                value: _formData.numeroDocumento || '123'
            }];

            // Activo
            patientData.active = _formData.active !== undefined ? _formData.active : true;

            // Nombre
            let nameObj = {
                use: _formData.nameUse || 'official',
                family: _formData.apellidos || 'Perez',
                given: [(_formData.nombres || 'Juan').split(' ')[0]]
            };
            if (_formData.namePrefix) nameObj.prefix = [_formData.namePrefix];
            if (_formData.nameSuffix) nameObj.suffix = [_formData.nameSuffix];
            patientData.name = [nameObj];

            // Telecom
            patientData.telecom = [];
            if (_formData.telefono) patientData.telecom.push({ system: 'phone', value: _formData.telefono, use: 'mobile' });
            if (_formData.email) patientData.telecom.push({ system: 'email', value: _formData.email });

            // Género
            patientData.gender = _formData.genero || 'male';

            // Fecha nacimiento
            patientData.birthDate = _formData.fechaNacimiento || '1990-01-01';

            // Deceased
            if (_formData.deceased) {
                patientData.deceasedBoolean = true;
                if (_formData.deceasedDate) patientData.deceasedDateTime = _formData.deceasedDate;
            }

            // Dirección
            patientData.address = [];
            if (_formData.direccion || _formData.ciudad || _formData.departamento || _formData.pais || _formData.codigoPostal) {
                let addr = { use: _formData.addressUse || 'home' };
                if (_formData.direccion) addr.text = _formData.direccion;
                if (_formData.ciudad) addr.city = _formData.ciudad;
                if (_formData.departamento) addr.state = _formData.departamento;
                if (_formData.pais) addr.country = _formData.pais;
                if (_formData.codigoPostal) addr.postalCode = _formData.codigoPostal;
                patientData.address.push(addr);
            }

            // Estado civil
            if (_formData.estadoCivil) patientData.maritalStatus = { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-MaritalStatus', code: _formData.estadoCivil }] };

            // Multiple birth
            if (_formData.multipleBirth) {
                patientData.multipleBirthBoolean = true;
                if (_formData.multipleBirthNumber) patientData.multipleBirthInteger = parseInt(_formData.multipleBirthNumber);
            }

            // Foto
            if (_formData.photoUrl) patientData.photo = [{ url: _formData.photoUrl }];

            // Contacto de emergencia
            patientData.contact = [];
            if (_formData.contactoNombre) {
                let contactObj = { relationship: _formData.contactoParentesco ? [{ text: _formData.contactoParentesco }] : undefined };
                contactObj.name = { text: _formData.contactoNombre };
                if (_formData.contactoTelefono) contactObj.telecom = [{ system: 'phone', value: _formData.contactoTelefono }];
                if (_formData.contactoDireccion) contactObj.address = { text: _formData.contactoDireccion };
                if (_formData.contactoGenero) contactObj.gender = _formData.contactoGenero;
                if (_formData.contactoOrganizacion) contactObj.organization = { display: _formData.contactoOrganizacion };
                patientData.contact.push(contactObj);
            }

            // Comunicación (idioma)
            if (_formData.idioma) {
                patientData.communication = [{ language: { coding: [{ system: 'urn:ietf:bcp:47', code: _formData.idioma }] }, preferred: true }];
            }

            // General practitioner
            if (_formData.practitioner) patientData.generalPractitioner = [{ reference: _formData.practitioner }];

            // Managing organization
            if (_formData.organization) patientData.managingOrganization = { reference: _formData.organization };

            // Limpiar undefineds
            const cleanUndefined = (obj) => {
                if (Array.isArray(obj)) {
                    return obj.map(cleanUndefined).filter(v => v !== undefined);
                } else if (obj && typeof obj === 'object') {
                    return Object.fromEntries(
                        Object.entries(obj)
                            .filter(([_, v]) => v !== undefined)
                            .map(([k, v]) => [k, cleanUndefined(v)])
                    );
                }
                return obj;
            };
            patientData = cleanUndefined(patientData);

            let result = await FHIR.create(nodoId, 'Patient', patientData);
            SyncMonitor.syncResource(nodoId, 'Patient', result.id, result).catch(() => {});
            patientId = result.id; currentStep = 3; render();
            App.showToast('Paciente registrado exitosamente', 'success');
            if (typeof cargarPacientes === 'function') cargarPacientes();
        } catch(e) { App.showToast('Error: ' + e.message, 'error'); if (btn) { btn.disabled = false; btn.textContent = 'Registrar Paciente'; } }
    }

    function nuevoPaciente() { currentStep = 1; patientId = null; _formData = {}; render(); }
    function selectNode(id) { FHIR.setNodoActivo(id); document.querySelectorAll('.node-option').forEach(el => { el.classList.remove('selected'); if (el.dataset.nodo===id) el.classList.add('selected'); }); }

    // ========== EVENTOS ==========
    function setupEvents() {
        let form = document.getElementById('form-admision-step1'); if (!form) return;
        form.addEventListener('submit', e => {
            e.preventDefault();
            let n = document.getElementById('given-name').value.trim(), a = document.getElementById('family-name').value.trim();
            let tipoDoc = document.getElementById('tipo-documento').value;
            let numDoc = document.getElementById('numero-documento').value.trim();
            if (!n || !a || !tipoDoc || !numDoc) { App.showToast('Complete todos los campos requeridos', 'warning'); return; }
            // Recoger TODOS los campos
            _formData = {
                nombres: n, apellidos: a, tipoDocumento: tipoDoc, numeroDocumento: numDoc,
                fechaNacimiento: document.getElementById('fecha-nacimiento').value || '1990-01-01',
                genero: document.getElementById('genero').value || 'male',
                telefono: document.getElementById('telefono')?.value || '',
                email: document.getElementById('email')?.value || '',
                direccion: document.getElementById('direccion')?.value || '',
                ciudad: document.getElementById('ciudad')?.value || '',
                departamento: document.getElementById('departamento')?.value || '',
                pais: document.getElementById('pais')?.value || 'Colombia',
                codigoPostal: document.getElementById('codigo-postal')?.value || '',
                estadoCivil: document.getElementById('estado-civil')?.value || '',
                contactoNombre: document.getElementById('contacto-nombre')?.value || '',
                contactoTelefono: document.getElementById('contacto-telefono')?.value || '',
                contactoParentesco: document.getElementById('contacto-parentesco')?.value || '',
                contactoDireccion: document.getElementById('contacto-direccion')?.value || '',
                contactoGenero: document.getElementById('contacto-genero')?.value || '',
                contactoOrganizacion: document.getElementById('contacto-organizacion')?.value || '',
                active: document.getElementById('active')?.checked !== false,
                deceased: document.getElementById('deceased')?.checked || false,
                deceasedDate: document.getElementById('deceased-date')?.value || '',
                multipleBirth: document.getElementById('multiple-birth')?.checked || false,
                multipleBirthNumber: document.getElementById('multiple-birth-number')?.value || '',
                practitioner: document.getElementById('practitioner')?.value || '',
                organization: document.getElementById('organization')?.value || '',
                discapacidad: document.getElementById('discapacidad')?.value || '',
                identidadGenero: document.getElementById('identidad-genero')?.value || '',
                orientacionSexual: document.getElementById('orientacion-sexual')?.value || '',
                pertenenciaEtnica: document.getElementById('pertenencia-etnica')?.value || '',
                grupoPoblacional: document.getElementById('grupo-poblacional')?.value || '',
                nivelEducativo: document.getElementById('nivel-educativo')?.value || '',
                ocupacion: document.getElementById('ocupacion')?.value || '',
                estadoAseguramiento: document.getElementById('estado-aseguramiento')?.value || '',
                codigoAseguradora: document.getElementById('codigo-aseguradora')?.value || '',
                tipoVinculacion: document.getElementById('tipo-vinculacion')?.value || '',
                nameUse: document.getElementById('name-use')?.value || 'official',
                namePrefix: document.getElementById('name-prefix')?.value || '',
                nameSuffix: document.getElementById('name-suffix')?.value || '',
                addressUse: document.getElementById('address-use')?.value || 'home',
                idioma: document.getElementById('idioma')?.value || 'es',
                photoUrl: document.getElementById('photo-url')?.value || ''
            };
            currentStep = 2; render();
        });
        document.getElementById('btn-refresh-list')?.addEventListener('click', cargarPacientes);
        document.getElementById('btn-toggle-history')?.addEventListener('click', () => { showHistorical = !showHistorical; cargarPacientes(); });
        // Toggle de paneles
        document.getElementById('btn-toggle-extra')?.addEventListener('click', () => togglePanel('extra-fields', 'btn-toggle-extra'));
        document.getElementById('btn-toggle-clinical')?.addEventListener('click', () => togglePanel('clinical-fields', 'btn-toggle-clinical'));
        document.getElementById('btn-toggle-colombia')?.addEventListener('click', () => togglePanel('colombia-fields', 'btn-toggle-colombia'));
        document.getElementById('btn-toggle-advanced')?.addEventListener('click', () => togglePanel('advanced-fields', 'btn-toggle-advanced'));
        // Eventos para habilitar/deshabilitar campos dependientes
        document.getElementById('deceased')?.addEventListener('change', function() {
            document.getElementById('deceased-date').disabled = !this.checked;
        });
        document.getElementById('multiple-birth')?.addEventListener('change', function() {
            document.getElementById('multiple-birth-number').disabled = !this.checked;
        });
    }

    function setupEventsStep2() {
        const selectedEl = document.querySelector('.node-option.selected');
        if (selectedEl) FHIR.setNodoActivo(selectedEl.dataset.nodo);
        document.querySelectorAll('.node-option').forEach(el => el.addEventListener('click', () => selectNode(el.dataset.nodo)));
        document.getElementById('btn-volver')?.addEventListener('click', () => { currentStep = 1; render(); });
        document.getElementById('btn-registrar')?.addEventListener('click', registrarPaciente);
    }

    function setupEventsStep3() {}

    // Helper para toggle de paneles
    function togglePanel(panelId, btnId) {
        const panel = document.getElementById(panelId);
        const btn = document.getElementById(btnId);
        if (!panel || !btn) return;
        const icon = btn.querySelector('i');
        if (panel.style.display === 'none' || !panel.style.display) {
            panel.style.display = 'block';
            if (icon) icon.className = 'fa-solid fa-chevron-up';
        } else {
            panel.style.display = 'none';
            if (icon) icon.className = 'fa-solid fa-chevron-down';
        }
    }

    function init() { currentStep = 1; render(); }
    return { init, render, selectNode, registrarPaciente, nuevoPaciente, copiarDocumento, goToPage, cargarPacientes };
})();
