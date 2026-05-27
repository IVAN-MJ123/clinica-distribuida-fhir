const ModuloReportes = (() => {
    let charts = {};

    function render() {
        let h = '<div class="fade-in"><div class="section-header"><h2><i class="fa-solid fa-chart-pie"></i> Dashboard de Reportes</h2><button class="btn btn-outline" id="btn-refresh-reports"><i class="fa-solid fa-arrows-rotate"></i> Actualizar</button></div>';
        h += '<div class="stats-grid"><div class="stat-card"><div class="stat-icon"><i class="fa-solid fa-users"></i></div><div class="stat-info"><div class="stat-value" id="stat-total-pacientes">-</div><div class="stat-label-text">Pacientes únicos</div></div></div><div class="stat-card"><div class="stat-icon"><i class="fa-solid fa-heart-pulse"></i></div><div class="stat-info"><div class="stat-value" id="stat-total-observations">-</div><div class="stat-label-text">Signos Vitales</div></div></div><div class="stat-card"><div class="stat-icon"><i class="fa-solid fa-disease"></i></div><div class="stat-info"><div class="stat-value" id="stat-total-conditions">-</div><div class="stat-label-text">Diagnósticos</div></div></div><div class="stat-card"><div class="stat-icon"><i class="fa-solid fa-prescription"></i></div><div class="stat-info"><div class="stat-value" id="stat-total-medications">-</div><div class="stat-label-text">Prescripciones</div></div></div></div>';
        h += '<div class="charts-grid"><div class="chart-card"><div class="chart-card-title">Pacientes por Nodo</div><div class="chart-container"><canvas id="chart-pacientes-nodo"></canvas></div></div><div class="chart-card"><div class="chart-card-title">Diagnósticos Frecuentes</div><div class="chart-container"><canvas id="chart-diagnosticos"></canvas></div></div><div class="chart-card"><div class="chart-card-title">Carga por Nodo</div><div class="chart-container"><canvas id="chart-carga-nodo"></canvas></div></div><div class="chart-card"><div class="chart-card-title">Resumen</div><div class="table-container"><table class="table" id="tabla-resumen"><thead><tr><th>Nodo</th><th>Región</th><th>Pacientes</th><th>Estado</th></tr></thead><tbody id="tabla-resumen-body"></tbody></table></div></div></div></div>';
        document.getElementById('main-content').innerHTML = h;
        document.getElementById('btn-refresh-reports')?.addEventListener('click', cargarDatos);
        cargarDatos();
        if (window._reportesInterval) clearInterval(window._reportesInterval);
        window._reportesInterval = setInterval(cargarDatos, 5000);
    }

    async function cargarDatos() {
        let nodos = FHIR.getNodos();
        let stats = { pacientes: 0, observations: 0, conditions: 0, medications: 0 };
        let pacPorNodo = { labels: [], values: [] };
        let carga = { sincelejo: [0,0,0,0,0], bogota: [0,0,0,0,0], medellin: [0,0,0,0,0] };
        let pacientesUnicos = new Set();
        let pacientesPorNodo = {};

        const promesas = Object.entries(nodos).map(async ([nid, nodo]) => {
            pacPorNodo.labels.push(nodo.nombre);
            let countNodo = 0;
            try {
                let res = await FHIR.search(nid, 'Patient', { _count: '100' });
                if (res.entry) {
                    res.entry.forEach(e => {
                        const p = e.resource;
                        const identifier = p.identifier?.[0];
                        const numDoc = identifier?.value;
                        if (numDoc) {
                            pacientesUnicos.add(numDoc);
                            countNodo++;
                        }
                    });
                }
                carga[nid][0] = countNodo;
                pacPorNodo.values.push(countNodo);
                pacientesPorNodo[nid] = countNodo;
            } catch(e) {
                pacPorNodo.values.push(0);
                carga[nid][0] = 0;
                pacientesPorNodo[nid] = 0;
            }

            try { let r = await FHIR.search(nid, 'Observation', { _count: '1' }); stats.observations += r.total || 0; carga[nid][1] = r.total || 0; } catch(e) {}
            try { let r = await FHIR.search(nid, 'Condition', { _count: '1' }); stats.conditions += r.total || 0; carga[nid][2] = r.total || 0; } catch(e) {}
            try { let r = await FHIR.search(nid, 'MedicationRequest', { _count: '1' }); stats.medications += r.total || 0; carga[nid][3] = r.total || 0; } catch(e) {}
            carga[nid][4] = (carga[nid][0]||0) + (carga[nid][1]||0);
        });

        await Promise.all(promesas);
        
        stats.pacientes = pacientesUnicos.size;
        
        // Actualizar elementos del DOM con verificación previa
        const setText = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };
        setText('stat-total-pacientes', stats.pacientes);
        setText('stat-total-observations', stats.observations);
        setText('stat-total-conditions', stats.conditions);
        setText('stat-total-medications', stats.medications);
        
        Object.values(charts).forEach(c => c?.destroy());
        charts.pacientes = Charts.createPacientesPorNodo('chart-pacientes-nodo', pacPorNodo);
        charts.diagnosticos = Charts.createDiagnosticosFrecuentes('chart-diagnosticos', { labels: ['Hipertensión','Diabetes','Asma','Neumonía','Otros'], values: [12,8,5,4,10] });
        charts.carga = Charts.createCargaNodo('chart-carga-nodo', carga);
        
        let tabla = '';
        for (let [nid, nodo] of Object.entries(nodos)) {
            tabla += `<tr><td>${nodo.nombre}</td><td>${nodo.region}</td><td>${pacientesPorNodo[nid] || 0}</td><td><span class="badge ${nodo.online?'badge-success':'badge-danger'}">${nodo.online?'Online':'Offline'}</span></td></tr>`;
        }
        const tbody = document.getElementById('tabla-resumen-body');
        if (tbody) tbody.innerHTML = tabla;
    }

    function init() { render(); }
    return { init, render };
})();
