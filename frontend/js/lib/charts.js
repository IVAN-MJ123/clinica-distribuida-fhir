const Charts = (() => {
    const C = ['#2563eb','#059669','#d97706','#dc2626','#0891b2'];
    function createPacientesPorNodo(canvasId, data) {
        const ctx = document.getElementById(canvasId); if (!ctx) return;
        return new Chart(ctx, { type: 'bar', data: { labels: data.labels || [], datasets: [{ label: 'Pacientes', data: data.values || [], backgroundColor: C, borderRadius: 8 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } } });
    }
    function createDiagnosticosFrecuentes(canvasId, data) {
        const ctx = document.getElementById(canvasId); if (!ctx) return;
        return new Chart(ctx, { type: 'doughnut', data: { labels: data.labels || [], datasets: [{ data: data.values || [], backgroundColor: C, borderWidth: 2, borderColor: 'white' }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, pointStyleWidth: 8 } } } } });
    }
    function createCargaNodo(canvasId, data) {
        const ctx = document.getElementById(canvasId); if (!ctx) return;
        return new Chart(ctx, { type: 'radar', data: { labels: ['Pacientes','Observaciones','Diagnósticos','Prescripciones','Consultas'], datasets: [
            { label: 'Sincelejo', data: data.sincelejo || [0,0,0,0,0], borderColor: C[0], backgroundColor: 'rgba(37,99,235,0.2)' },
            { label: 'Bogotá', data: data.bogota || [0,0,0,0,0], borderColor: C[1], backgroundColor: 'rgba(5,150,105,0.2)' },
            { label: 'Medellín', data: data.medellin || [0,0,0,0,0], borderColor: C[2], backgroundColor: 'rgba(217,119,6,0.2)' }
        ] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true } } }, scales: { r: { beginAtZero: true } } } });
    }
    return { createPacientesPorNodo, createDiagnosticosFrecuentes, createCargaNodo };
})();
