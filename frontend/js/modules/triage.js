const ModuloTriage = (() => {
    let paciente = null, nivel = null;

    function render() {
        let h = '<div class="fade-in"><div class="section-header"><h2><i class="fa-solid fa-kit-medical"></i> Triage</h2></div>';
        h += '<div class="card"><div class="card-header"><h3>Buscar Paciente</h3></div><div class="card-body"><div class="form-row"><div class="form-group" style="flex:1"><input class="form-input" id="search-paciente" placeholder="Nombre, apellido o número de documento"></div><div class="form-group"><button class="btn btn-primary" id="btn-buscar"><i class="fa-solid fa-search"></i> Buscar</button></div></div><div id="search-results" class="mt-3"></div></div></div>';
        h += '<div class="card" id="triage-card" style="display:none"><div class="card-header"><h3>Registro de Triage</h3><span class="badge badge-info" id="triage-paciente-badge"></span></div><div class="card-body">';
        h += '<label class="form-label">Nivel de Triage *</label><div class="triage-levels">';
        [1,2,3,4,5].forEach(l => h += `<div class="triage-level" data-level="${l}"><div class="triage-level-number">${l}</div><div class="triage-level-label">${["Emergencia","Urgente","Urgencia Media","Urgencia Menor","No Urgente"][l-1]}</div></div>`);
        h += '</div><h4 style="margin-top:1.5rem">Signos Vitales</h4><div class="form-row">';
        h += '<div class="form-group"><label>Temperatura (°C)</label><input type="number" class="form-input" id="temperatura" step="0.1" placeholder="37.0"></div>';
        h += '<div class="form-group"><label>Frec. Cardíaca (lpm)</label><input type="number" class="form-input" id="fc" placeholder="80"></div></div><div class="form-row">';
        h += '<div class="form-group"><label>Presión Sistólica</label><input type="number" class="form-input" id="pa-sis" placeholder="120"></div>';
        h += '<div class="form-group"><label>Presión Diastólica</label><input type="number" class="form-input" id="pa-dia" placeholder="80"></div></div><div class="form-row">';
        h += '<div class="form-group"><label>Frec. Respiratoria</label><input type="number" class="form-input" id="fr" placeholder="16"></div>';
        h += '<div class="form-group"><label>Saturación O2 (%)</label><input type="number" class="form-input" id="spo2" placeholder="98"></div></div>';
        h += '<div class="form-group"><label>Motivo de Consulta</label><textarea class="form-textarea" id="motivo" rows="2"></textarea></div>';
        h += '<button class="btn btn-primary btn-lg" id="btn-guardar-triage"><i class="fa-solid fa-save"></i> Registrar Triage</button></div></div></div>';
        document.getElementById('main-content').innerHTML = h;
        setupEvents();
    }

    function setupEvents() {
        document.getElementById('btn-buscar')?.addEventListener('click', buscarPaciente);
        document.getElementById('search-paciente')?.addEventListener('keypress', e => { if (e.key==='Enter') buscarPaciente(); });
        document.querySelectorAll('.triage-level').forEach(el => el.addEventListener('click', function() { nivel = parseInt(this.dataset.level); document.querySelectorAll('.triage-level').forEach(e => e.classList.remove('selected')); this.classList.add('selected'); }));
        document.getElementById('btn-guardar-triage')?.addEventListener('click', guardarTriage);
    }

    async function buscarEnNodo(nodoId, q) {
        try {
            // Intenta por documento
            const resId = await FHIR.search(nodoId, 'Patient', { identifier: q });
            if (resId.entry && resId.entry.length > 0) return resId.entry[0].resource;
            // Intenta por nombre
            const resName = await FHIR.search(nodoId, 'Patient', { name: q });
            if (resName.entry && resName.entry.length > 0) return resName.entry[0].resource;
        } catch(e) {}
        return null;
    }

    async function buscarPaciente() {
        const q = document.getElementById('search-paciente').value.trim();
        if (!q) { App.showToast('Ingrese nombre, apellido o documento', 'warning'); return; }
        const resultDiv = document.getElementById('search-results');
        resultDiv.innerHTML = '<div class="spinner"></div>';

        // Buscar en los tres nodos
        const nodos = ['sincelejo', 'bogota', 'medellin'];
        let encontrado = null;
        let nodoEncontrado = '';
        for (const n of nodos) {
            encontrado = await buscarEnNodo(n, q);
            if (encontrado) { nodoEncontrado = n; break; }
        }

        if (encontrado) {
            paciente = encontrado;
            // Cambiar nodo activo al nodo donde se encontró
            FHIR.setNodoActivo(nodoEncontrado);
            mostrarPacienteEncontrado(paciente);
        } else {
            resultDiv.innerHTML = '<div class="alert alert-info">No se encontró ningún paciente en ningún nodo</div>';
        }
    }

    function mostrarPacienteEncontrado(p) {
        const name = p.name?.[0] || {};
        const doc = p.identifier?.[0]?.value || 'N/A';
        document.getElementById('search-results').innerHTML = `<div class="alert alert-info">Paciente: ${name.given?.[0]||''} ${name.family||''} (Doc: ${doc})</div>`;
        document.getElementById('triage-card').style.display = 'block';
        document.getElementById('triage-paciente-badge').textContent = `Doc: ${doc}`;
    }

    async function guardarTriage() {
        if (!paciente) { App.showToast('Busque un paciente primero', 'warning'); return; }
        if (!nivel) { App.showToast('Seleccione nivel de triage', 'warning'); return; }
        let btn = document.getElementById('btn-guardar-triage'); btn.disabled = true; btn.textContent = 'Guardando...';
        try {
            let nodo = FHIR.getNodoActivo(), pid = paciente.id;
            let signs = [
                { code: '8310-5', display: 'Temperature', val: parseFloat(document.getElementById('temperatura').value) || 37, unit: 'Cel' },
                { code: '8867-4', display: 'Heart rate', val: parseInt(document.getElementById('fc').value) || 80, unit: '/min' },
                { code: '8480-6', display: 'Systolic BP', val: parseInt(document.getElementById('pa-sis').value) || 120, unit: 'mm[Hg]' },
                { code: '8462-4', display: 'Diastolic BP', val: parseInt(document.getElementById('pa-dia').value) || 80, unit: 'mm[Hg]' },
                { code: '9279-1', display: 'Respiratory rate', val: parseInt(document.getElementById('fr').value) || 16, unit: '/min' },
                { code: '2708-6', display: 'O2 saturation', val: parseInt(document.getElementById('spo2').value) || 98, unit: '%' }
            ];
            for (let s of signs) {
                let obs = { resourceType: 'Observation', status: 'final', category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' }] }], code: { coding: [{ system: 'http://loinc.org', code: s.code, display: s.display }] }, subject: { reference: `Patient/${pid}` }, valueQuantity: { value: s.val, unit: s.unit, system: 'http://unitsofmeasure.org' } };
                await FHIR.create(nodo, 'Observation', obs);
            }
            App.showToast(`Triage nivel ${nivel} registrado`, 'success');
            document.getElementById('triage-card').style.display = 'none'; paciente = null; nivel = null;
        } catch(e) { App.showToast('Error: ' + e.message, 'error'); }
        btn.disabled = false; btn.textContent = 'Registrar Triage';
    }

    function init() { render(); }
    return { init, render };
})();
