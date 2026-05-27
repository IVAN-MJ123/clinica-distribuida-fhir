const ModuloMedico = (() => {
    let paciente = null;

    const DIAGNOSTICOS = [
        "38341003|Hipertensión arterial esencial","44054006|Diabetes mellitus tipo 2","195967001|Asma bronquial",
        "56265001|Neumonía","22298006|Infarto agudo de miocardio","235595009|Reflujo gastroesofágico",
        "35489007|Migraña","386661006|Fiebre","194828000|Apendicitis aguda","15777000|Anemia ferropénica",
        "73211009|Diabetes mellitus tipo 1","38362002|Osteoartritis","26929004|Enfermedad de Alzheimer",
        "132281000119109|COVID-19","271737000|Anemia","42343007|Insuficiencia cardíaca congestiva",
        "233604007|Neumonía bacteriana","11851006|Epilepsia","84757009|Epilepsia del lóbulo temporal",
        "128188004|Insuficiencia renal crónica","363346000|Carcinoma de próstata","195662009|Dolor abdominal agudo",
        "254637007|Carcinoma de pulmón de células pequeñas","301011002|Hernia inguinal","267036007|Hemorragia gastrointestinal",
        "195944002|Obesidad","162864005|Hipercolesterolemia","165815009|Hepatitis B crónica",
        "111299006|Cirrosis hepática","19829001|Tuberculosis pulmonar","129573000|Esclerosis múltiple",
        "61977001|Gota","197480006|Trastorno de ansiedad generalizada","40379007|Psoriasis",
        "190905008|Enfermedad de Parkinson","17505007|Catarata","609561005|Dengue",
        "36955009|Lupus eritematoso sistémico","230265002|Hepatitis A aguda","12710006|Fractura de fémur",
        "186973000|Colelitiasis","73774007|Amigdalitis aguda","29738008|Rinitis alérgica",
        "195801007|Bronquitis aguda","15724005|Cistitis aguda","371631005|Infección de vías urinarias",
        "239720000|Contractura muscular","230690007|Accidente cerebrovascular isquémico",
        "399963005|Gastritis aguda","429457001|Trastorno depresivo mayor"
    ];

    const MEDICAMENTOS = [
        "losartan|Losartan 50mg","metformina|Metformina 850mg","salbutamol|Salbutamol 100mcg",
        "amoxicilina|Amoxicilina 500mg","ibuprofeno|Ibuprofeno 400mg","omeprazol|Omeprazol 20mg",
        "enalapril|Enalapril 10mg","levotiroxina|Levotiroxina 100mcg","atorvastatina|Atorvastatina 20mg",
        "paracetamol|Paracetamol 500mg","azitromicina|Azitromicina 500mg","hidroclorotiazida|Hidroclorotiazida 25mg",
        "amlodipino|Amlodipino 5mg","simvastatina|Simvastatina 40mg","clopidogrel|Clopidogrel 75mg",
        "warfina|Warfarina 5mg","alprazolam|Alprazolam 0.5mg","sertralina|Sertralina 50mg",
        "tramadol|Tramadol 50mg","dexametasona|Dexametasona 4mg","ranitidina|Ranitidina 150mg",
        "diclofenaco|Diclofenaco 50mg","ketorolaco|Ketorolaco 10mg","cefalexina|Cefalexina 500mg",
        "ciprofloxacino|Ciprofloxacino 500mg","metronidazol|Metronidazol 500mg","fluoxetina|Fluoxetina 20mg",
        "gabapentina|Gabapentina 300mg","pregabalina|Pregabalina 75mg","insulina glargina|Insulina glargina 100UI/mL",
        "insulina lispro|Insulina lispro 100UI/mL","furosemida|Furosemida 40mg","espironolactona|Espironolactona 25mg",
        "carvedilol|Carvedilol 6.25mg","valsartan|Valsartan 80mg","rivaroxaban|Rivaroxaban 20mg",
        "apixaban|Apixaban 5mg","dabigatran|Dabigatran 150mg","montelukast|Montelukast 10mg",
        "levocetirizina|Levocetirizina 5mg","budesonida|Budesonida 200mcg","formoterol|Formoterol 12mcg",
        "tiotropio|Tiotropio 18mcg","metotrexato|Metotrexato 2.5mg","adalimumab|Adalimumab 40mg",
        "etanercept|Etanercept 50mg","pantoprazol|Pantoprazol 40mg","sucralfato|Sucralfato 1g",
        "lactulosa|Lactulosa 10g/15mL"
    ];

    function render() {
        let h = '<div class="fade-in"><div class="section-header"><h2><i class="fa-solid fa-stethoscope"></i> Módulo Médico</h2></div>';
        h += '<div class="card"><div class="card-header"><h3>Cargar Paciente</h3></div><div class="card-body"><div class="form-row"><div class="form-group" style="flex:1"><input class="form-input" id="search-paciente-med" placeholder="Documento o nombre del paciente"></div><div class="form-group"><button class="btn btn-primary" id="btn-buscar-med">Cargar Historia Clínica</button></div></div><div id="search-result-med" class="mt-3"></div></div></div>';
        h += '<div id="hc-container" style="display:none"><div class="grid grid-cols-2"><div class="card"><div class="card-header"><h3>Historia Clínica</h3><span class="badge badge-info" id="hc-paciente-badge"></span></div><div class="card-body" id="hc-timeline"><div class="spinner"></div></div></div><div><div class="card"><div class="card-header"><h3>Diagnóstico</h3></div><div class="card-body"><form id="form-diagnostico"><div class="form-group"><label>Buscar diagnóstico (SNOMED CT)</label><input class="form-input" id="diagnostico-input" placeholder="Escriba para buscar..." autocomplete="off"><div id="sugerencias-diagnostico" class="sugerencias-lista"></div></div><div class="form-group"><label>Notas</label><textarea class="form-textarea" id="notas-diagnostico" rows="2"></textarea></div><button type="submit" class="btn btn-primary">Guardar Diagnóstico</button></form></div></div><div class="card mt-3"><div class="card-header"><h3>Prescripción</h3></div><div class="card-body"><form id="form-prescripcion"><div class="form-group"><label>Buscar medicamento (RxNorm)</label><input class="form-input" id="medicamento-input" placeholder="Escriba para buscar..." autocomplete="off"><div id="sugerencias-medicamento" class="sugerencias-lista"></div></div><div class="form-group"><label>Dosis e instrucciones</label><input class="form-input" id="dosis" placeholder="1 tableta cada 12h"></div><button type="submit" class="btn btn-success">Guardar Prescripción</button></form></div></div></div></div></div></div>';
        document.getElementById('main-content').innerHTML = h;
        setupEvents();
    }

    function setupEvents() {
        document.getElementById('btn-buscar-med')?.addEventListener('click', cargarHC);
        document.getElementById('search-paciente-med')?.addEventListener('keypress', e => { if (e.key==='Enter') cargarHC(); });
        const diagInput = document.getElementById('diagnostico-input');
        const diagSug = document.getElementById('sugerencias-diagnostico');
        diagInput?.addEventListener('input', debounce(async () => {
            const q = diagInput.value.trim();
            if (q.length < 2) { diagSug.innerHTML = ''; return; }
            diagSug.innerHTML = '<div class="spinner"></div>';
            const resultados = await buscarTerminos('Condition', q, DIAGNOSTICOS);
            mostrarSugerencias(diagSug, resultados, diagInput);
        }, 300));
        const medInput = document.getElementById('medicamento-input');
        const medSug = document.getElementById('sugerencias-medicamento');
        medInput?.addEventListener('input', debounce(async () => {
            const q = medInput.value.trim();
            if (q.length < 2) { medSug.innerHTML = ''; return; }
            medSug.innerHTML = '<div class="spinner"></div>';
            const resultados = await buscarTerminos('Medication', q, MEDICAMENTOS);
            mostrarSugerencias(medSug, resultados, medInput);
        }, 300));
        document.getElementById('form-diagnostico')?.addEventListener('submit', async e => {
            e.preventDefault(); if (!paciente) return;
            let value = document.getElementById('diagnostico-input').value;
            let [code, display] = value.split('|');
            if (!code) { App.showToast('Seleccione un diagnóstico válido', 'warning'); return; }
            let cond = { resourceType: 'Condition', clinicalStatus: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-clinical', code: 'active' }] }, code: { coding: [{ system: 'http://snomed.info/sct', code, display: display || code }] }, subject: { reference: `Patient/${paciente.id}` }, recordedDate: new Date().toISOString() };
            await FHIR.create(FHIR.getNodoActivo(), 'Condition', cond);
            App.showToast('Diagnóstico registrado', 'success');
            cargarHC();
        });
        document.getElementById('form-prescripcion')?.addEventListener('submit', async e => {
            e.preventDefault(); if (!paciente) return;
            let value = document.getElementById('medicamento-input').value;
            let [code, display] = value.split('|');
            if (!code) { App.showToast('Seleccione un medicamento válido', 'warning'); return; }
            let dose = document.getElementById('dosis').value || 'Según indicación';
            let rx = { resourceType: 'MedicationRequest', status: 'active', intent: 'order', medicationCodeableConcept: { coding: [{ system: 'http://www.nlm.nih.gov/research/umls/rxnorm', code, display: display || code }] }, subject: { reference: `Patient/${paciente.id}` }, authoredOn: new Date().toISOString(), dosageInstruction: [{ text: dose }] };
            await FHIR.create(FHIR.getNodoActivo(), 'MedicationRequest', rx);
            App.showToast('Prescripción registrada', 'success');
            cargarHC();
        });
    }

    async function buscarTerminos(resourceType, query, fallback) {
        try {
            const nodo = FHIR.getNodoActivo();
            const res = await FHIR.search(nodo, resourceType, { _content: query, _count: 10 });
            if (res.entry && res.entry.length > 0) {
                return res.entry.map(e => {
                    const coding = e.resource.code?.coding?.[0] || e.resource.medicationCodeableConcept?.coding?.[0] || {};
                    return `${coding.code || '?'}|${coding.display || 'Sin nombre'}`;
                });
            }
        } catch(e) {}
        return fallback.filter(item => item.toLowerCase().includes(query.toLowerCase()));
    }

    function mostrarSugerencias(container, items, input) {
        if (items.length === 0) { container.innerHTML = ''; return; }
        container.innerHTML = items.map(item => `<div class="sugerencia-item" data-value="${item}">${item.split('|')[1] || item}</div>`).join('');
        container.querySelectorAll('.sugerencia-item').forEach(el => {
            el.addEventListener('click', () => {
                input.value = el.dataset.value;
                container.innerHTML = '';
            });
        });
    }

    function debounce(fn, delay) {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn(...args), delay);
        };
    }

    async function cargarHC() {
        let q = document.getElementById('search-paciente-med').value.trim();
        if (!q) { App.showToast('Ingrese un documento o nombre', 'warning'); return; }
        try {
            // 1. Buscar por documento (identifier)
            let res = await FHIR.search(FHIR.getNodoActivo(), 'Patient', { identifier: q });
            if (res.entry && res.entry.length > 0) {
                paciente = res.entry[0].resource;
            } else {
                // 2. Buscar por nombre
                res = await FHIR.search(FHIR.getNodoActivo(), 'Patient', { name: q });
                if (res.entry && res.entry.length > 0) {
                    paciente = res.entry[0].resource;
                } else {
                    throw new Error('No encontrado');
                }
            }
            let name = paciente.name?.[0];
            document.getElementById('search-result-med').innerHTML = `<div class="alert alert-info">Paciente: ${name?.given?.[0]||''} ${name?.family||''} (Doc: ${paciente.identifier?.[0]?.value||'N/A'})</div>`;
            document.getElementById('hc-container').style.display = 'block';
            document.getElementById('hc-paciente-badge').textContent = `Doc: ${paciente.identifier?.[0]?.value||'N/A'}`;
            let events = [];
            try { let obs = await FHIR.search(FHIR.getNodoActivo(), 'Observation', { patient: paciente.id, _sort: '-date' }); if (obs.entry) events.push(...obs.entry.map(e => ({ type: 'observation', date: e.resource.effectiveDateTime || '', title: e.resource.code?.coding?.[0]?.display || 'Signo vital', detail: `${e.resource.valueQuantity?.value||'?'} ${e.resource.valueQuantity?.unit||''}` }))); } catch(e) {}
            try { let cond = await FHIR.search(FHIR.getNodoActivo(), 'Condition', { patient: paciente.id }); if (cond.entry) events.push(...cond.entry.map(e => ({ type: 'condition', date: e.resource.recordedDate || '', title: e.resource.code?.coding?.[0]?.display || 'Diagnóstico', detail: `Estado: ${e.resource.clinicalStatus?.coding?.[0]?.code||'N/A'}` }))); } catch(e) {}
            try { let meds = await FHIR.search(FHIR.getNodoActivo(), 'MedicationRequest', { patient: paciente.id }); if (meds.entry) events.push(...meds.entry.map(e => ({ type: 'medication', date: e.resource.authoredOn || '', title: e.resource.medicationCodeableConcept?.coding?.[0]?.display || 'Medicamento', detail: e.resource.dosageInstruction?.[0]?.text || '' }))); } catch(e) {}
            events.sort((a,b) => new Date(b.date) - new Date(a.date));
            let tl = document.getElementById('hc-timeline');
            if (events.length === 0) { tl.innerHTML = '<div class="empty-state">Sin registros clínicos</div>'; return; }
            tl.innerHTML = '<div class="hc-timeline">' + events.map(ev => `<div class="timeline-item"><div class="timeline-dot"></div><div class="timeline-content"><div class="timeline-date">${new Date(ev.date).toLocaleDateString()}</div><div class="timeline-title">${ev.title}</div><div class="timeline-detail">${ev.detail}</div></div></div>`).join('') + '</div>';
        } catch(e) {
            document.getElementById('search-result-med').innerHTML = `<div class="alert alert-info">No se encontró el paciente. Verifique el documento o nombre.</div>`;
        }
    }

    function init() { render(); }
    return { init, render };
})();
