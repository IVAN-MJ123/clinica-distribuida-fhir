const ModuloResultados = (() => {
    let pacienteActual = null;
    let datosClinicos = null;

    function render() {
        let h = '<div class="fade-in"><div class="section-header"><h2><i class="fa-solid fa-folder-open"></i> Resultados / Historia Clínica</h2></div>';
        h += '<div class="card"><div class="card-header"><h3>Buscar Paciente</h3></div><div class="card-body"><div class="form-row"><div class="form-group" style="flex:1"><input class="form-input" id="search-paciente-hc" placeholder="Nombre, apellido o número de documento"></div><div class="form-group"><button class="btn btn-primary" id="btn-buscar-hc"><i class="fa-solid fa-search"></i> Buscar</button></div></div><div id="search-result-hc" class="mt-3"></div></div></div><div id="hc-consolidada" style="display:none"></div></div>';
        document.getElementById('main-content').innerHTML = h;
        document.getElementById('btn-buscar-hc')?.addEventListener('click', buscarPaciente);
        document.getElementById('search-paciente-hc')?.addEventListener('keypress', e => { if (e.key==='Enter') buscarPaciente(); });
    }

    async function buscarEnNodo(nodoId, q) {
        try {
            const resId = await FHIR.search(nodoId, 'Patient', { identifier: q });
            if (resId.entry && resId.entry.length > 0) return resId.entry[0].resource;
            const resName = await FHIR.search(nodoId, 'Patient', { name: q });
            if (resName.entry && resName.entry.length > 0) return resName.entry[0].resource;
        } catch(e) {}
        return null;
    }

    async function buscarPaciente() {
        const q = document.getElementById('search-paciente-hc').value.trim();
        if (!q) { App.showToast('Ingrese un nombre, apellido o documento', 'warning'); return; }
        const resultDiv = document.getElementById('search-result-hc');
        resultDiv.innerHTML = '<div class="spinner"></div>';
        const nodos = ['sincelejo', 'bogota', 'medellin'];
        let encontrado = null, nodoEncontrado = '';
        for (const n of nodos) {
            encontrado = await buscarEnNodo(n, q);
            if (encontrado) { nodoEncontrado = n; break; }
        }
        if (encontrado) {
            pacienteActual = encontrado;
            FHIR.setNodoActivo(nodoEncontrado);
            await cargarDatosClinicos();
            mostrarHC();
        } else {
            resultDiv.innerHTML = '<div class="alert alert-info">No se encontró ningún paciente en ningún nodo</div>';
        }
    }

    async function cargarDatosClinicos() {
        if (!pacienteActual) return;
        const nodo = FHIR.getNodoActivo();
        const id = pacienteActual.id;
        datosClinicos = { observaciones: [], condiciones: [], medicamentos: [] };
        try { const o = await FHIR.search(nodo, 'Observation', { patient: id, _count: '100' }); if (o.entry) datosClinicos.observaciones = o.entry.map(e => e.resource); } catch(e) {}
        try { const c = await FHIR.search(nodo, 'Condition', { patient: id, _count: '100' }); if (c.entry) datosClinicos.condiciones = c.entry.map(e => e.resource); } catch(e) {}
        try { const m = await FHIR.search(nodo, 'MedicationRequest', { patient: id, _count: '100' }); if (m.entry) datosClinicos.medicamentos = m.entry.map(e => e.resource); } catch(e) {}
    }

    function mostrarHC() {
        if (!pacienteActual) return;
        const name = pacienteActual.name?.[0] || {};
        const doc = pacienteActual.identifier?.[0]?.value || 'N/A';
        document.getElementById('search-result-hc').innerHTML = `<div class="alert alert-info">Paciente: ${name.given?.[0]||''} ${name.family||''} (Doc: ${doc})</div>`;
        let h = '<div class="grid grid-cols-3 mb-3">';
        const nodos = FHIR.getNodos();
        for (let [nid, nodo] of Object.entries(nodos)) {
            let count = (datosClinicos?.observaciones?.length||0)+(datosClinicos?.condiciones?.length||0)+(datosClinicos?.medicamentos?.length||0);
            h += `<div class="card stat-card"><div class="stat-icon"><i class="fa-solid fa-server"></i></div><div class="stat-info"><div class="stat-value">${count}</div><div class="stat-label-text">Registros en ${nodo.nombre}</div></div></div>`;
        }
        h += '</div>';
        h += '<button class="btn btn-primary" onclick="ModuloResultados.exportarPDF()"><i class="fa-solid fa-file-pdf"></i> Exportar Historia Clínica (PDF)</button> ';
        h += '<button class="btn btn-outline" onclick="ModuloResultados.exportarBundle()"><i class="fa-solid fa-download"></i> Exportar Bundle FHIR (JSON)</button> ';
        h += '<button class="btn btn-outline" onclick="window.print()"><i class="fa-solid fa-print"></i> Imprimir</button> ';
        h += '<button class="btn btn-outline" onclick="App.navigateTo(\'medico\')">Ir a Módulo Médico</button>';
        document.getElementById('hc-consolidada').innerHTML = h;
        document.getElementById('hc-consolidada').style.display = 'block';
    }

    function exportarPDF() {
        if (!pacienteActual) { App.showToast('Primero busque un paciente', 'warning'); return; }
        if (typeof window.jspdf === 'undefined' && typeof jspdf === 'undefined') {
            App.showToast('Librería PDF no cargada. Recargue la página.', 'error'); return;
        }
        const { jsPDF } = window.jspdf || jspdf;
        const doc = new jsPDF('p', 'mm', 'a4');
        const p = pacienteActual;
        const name = p.name?.[0] || {};
        const fullName = `${name.given?.[0]||''} ${name.family||''}`;
        const identifier = p.identifier?.[0];
        const numDoc = identifier?.value || 'N/A';
        const tipoDoc = identifier?.type?.coding?.[0]?.code || 'N/A';
        const gender = p.gender==='male'?'Masculino':p.gender==='female'?'Femenino':p.gender||'N/A';
        const birthDate = p.birthDate || 'N/A';
        const nodoOrigenExt = p.extension?.find(ext=>ext.url==='http://example.org/nodo-origen');
        const nodoOrigen = nodoOrigenExt?.valueString || 'No especificado';
        const fechaEmision = new Date().toLocaleDateString('es-CO', {year:'numeric',month:'long',day:'numeric'});
        const telecom = p.telecom?.find(t=>t.system==='phone')?.value||'';
        const email = p.telecom?.find(t=>t.system==='email')?.value||'';
        const address = p.address?.[0];
        const direccion = address?.text||'';
        const ciudad = address?.city||'';
        const depto = address?.state||'';
        const pais = address?.country||'';
        const postalCode = address?.postalCode||'';
        const estadoCivil = p.maritalStatus?.coding?.[0]?.code||'';
        const idioma = p.communication?.[0]?.language?.coding?.[0]?.code||'';
        const active = p.active!==false?'Sí':'No';
        const deceased = p.deceasedBoolean?'Sí':p.deceasedDateTime?`Sí (${p.deceasedDateTime})`:'No';
        const multipleBirth = p.multipleBirthBoolean?'Sí':p.multipleBirthInteger?`Sí (${p.multipleBirthInteger})`:'No';
        const practitioner = p.generalPractitioner?.[0]?.reference||'';
        const organization = p.managingOrganization?.reference||'';
        const contacto = p.contact?.[0];
        const contactoNombre = contacto?.name?.text||'';
        const contactoTelefono = contacto?.telecom?.[0]?.value||'';
        const contactoParentesco = contacto?.relationship?.[0]?.text||'';
        // Extensiones Colombia
        const extCol = {};
        (p.extension||[]).forEach(ext=>{
            if (ext.url?.startsWith('http://example.org/co-')) {
                const key = ext.url.replace('http://example.org/co-','');
                extCol[key] = ext.valueString||'';
            }
        });
        let y = 20;
        doc.setFont('helvetica','bold'); doc.setFontSize(18); doc.setTextColor(37,99,235);
        doc.text('CLÍNICA DISTRIBUIDA',105,y,null,null,'center'); y+=8;
        doc.setFontSize(12); doc.setTextColor(100);
        doc.text('Historia Clínica Electrónica - FHIR R4',105,y,null,null,'center'); y+=8;
        doc.setDrawColor(37,99,235); doc.setLineWidth(0.5); doc.line(14,y,196,y); y+=6;
        // Datos del paciente
        doc.setFont('helvetica','bold'); doc.setFontSize(14); doc.setTextColor(30);
        doc.text('DATOS DEL PACIENTE',14,y); y+=8;
        doc.setFont('helvetica','normal'); doc.setFontSize(11);
        const datos = [
            ['Nombre:',fullName],['Tipo Doc:',tipoDoc],['Número Doc:',numDoc],['Género:',gender],
            ['Fecha Nac.:',birthDate],['Estado Civil:',estadoCivil],['Activo:',active],
            ['Fallecido:',deceased],['Parto Múltiple:',multipleBirth],
            ['Teléfono:',telecom],['Email:',email],['Dirección:',direccion],
            ['Ciudad:',ciudad],['Depto.:',depto],['País:',pais],['Código Postal:',postalCode],
            ['Idioma:',idioma],['Nodo Origen:',nodoOrigen],['Fecha Emisión:',fechaEmision]
        ];
        datos.forEach(([label,value])=>{
            if(!value)return;
            doc.setFont('helvetica','bold');doc.text(label,14,y);
            doc.setFont('helvetica','normal');doc.text(value,55,y); y+=6;
        });
        y+=4; doc.line(14,y,196,y); y+=6;
        // Contacto de emergencia
        if(contactoNombre){
            doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(37,99,235);
            doc.text('CONTACTO DE EMERGENCIA',14,y); y+=7;
            doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(50);
            doc.text(`Nombre: ${contactoNombre}`,14,y); y+=6;
            if(contactoTelefono){doc.text(`Teléfono: ${contactoTelefono}`,14,y); y+=6;}
            if(contactoParentesco){doc.text(`Parentesco: ${contactoParentesco}`,14,y); y+=6;}
            y+=4; doc.line(14,y,196,y); y+=6;
        }
        // Extensiones Colombia
        if(Object.keys(extCol).length>0){
            doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(37,99,235);
            doc.text('DATOS COMPLEMENTARIOS (PERFIL COLOMBIA)',14,y); y+=7;
            doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(50);
            for(let [k,v] of Object.entries(extCol)){
                if(!v)continue;
                doc.text(`${k}: ${v}`,14,y); y+=6;
                if(y>270){doc.addPage();y=20;}
            }
            y+=4; doc.line(14,y,196,y); y+=6;
        }
        // Secciones clínicas
        const addSection = (title, items, formatter) => {
            if(y>250){doc.addPage();y=20;}
            doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(37,99,235);
            doc.text(title,14,y); y+=7;
            doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(50);
            if(!items||items.length===0){doc.setFont('helvetica','italic');doc.text('No se registraron datos.',14,y);y+=6;}
            else{items.forEach(item=>{if(y>270){doc.addPage();y=20;}doc.text(formatter(item),14,y);y+=5;});}
            y+=4;doc.line(14,y,196,y);y+=6;
        };
        if(datosClinicos){
            addSection('SIGNOS VITALES (Observations)',datosClinicos.observaciones,o=>{
                const c=o.code?.coding?.[0]?.display||'Signo vital';
                const v=o.valueQuantity?`${o.valueQuantity.value} ${o.valueQuantity.unit||''}`:'N/A';
                const d=o.effectiveDateTime?new Date(o.effectiveDateTime).toLocaleDateString('es-CO'):'S/F';
                return`${d} - ${c}: ${v}`;
            });
            addSection('DIAGNÓSTICOS (Conditions)',datosClinicos.condiciones,c=>{
                const d=c.code?.coding?.[0]?.display||'Diagnóstico';
                const s=c.clinicalStatus?.coding?.[0]?.code||'N/A';
                const dt=c.recordedDate?new Date(c.recordedDate).toLocaleDateString('es-CO'):'S/F';
                return`${dt} - ${d} (Estado: ${s})`;
            });
            addSection('PRESCRIPCIONES (MedicationRequests)',datosClinicos.medicamentos,m=>{
                const d=m.medicationCodeableConcept?.coding?.[0]?.display||'Medicamento';
                const ds=m.dosageInstruction?.[0]?.text||'Sin instrucciones';
                const dt=m.authoredOn?new Date(m.authoredOn).toLocaleDateString('es-CO'):'S/F';
                return`${dt} - ${d} (Dosis: ${ds})`;
            });
        }
        doc.setFont('helvetica','italic');doc.setFontSize(9);doc.setTextColor(150);
        doc.text(`Documento generado automáticamente por el Sistema de Historia Clínica Electrónica - ${fechaEmision}`,105,285,null,null,'center');
        doc.save(`HistoriaClinica_${numDoc}.pdf`);
        App.showToast('PDF exportado correctamente','success');
    }

    function exportarBundle() {
        if (!pacienteActual) { App.showToast('Primero busque un paciente', 'warning'); return; }
        let bundle = { resourceType: 'Bundle', type: 'document', entry: [{ resource: pacienteActual }] };
        if (datosClinicos) {
            datosClinicos.observaciones.forEach(r => bundle.entry.push({ resource: r }));
            datosClinicos.condiciones.forEach(r => bundle.entry.push({ resource: r }));
            datosClinicos.medicamentos.forEach(r => bundle.entry.push({ resource: r }));
        }
        const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `HistoriaClinica_${pacienteActual.id}.json`;
        a.click(); URL.revokeObjectURL(url);
        App.showToast('Bundle FHIR exportado', 'success');
    }

    function init() { render(); }
    return { init, render, exportarPDF, exportarBundle };
})();
