const App = (() => {
    const MODULOS = {
        admision:   { nombre: 'Admisión', icono: 'fa-user-plus', scope: 'admision', instancia: ModuloAdmision },
        triage:     { nombre: 'Triage', icono: 'fa-kit-medical', scope: 'enfermero', instancia: ModuloTriage },
        medico:     { nombre: 'Médico', icono: 'fa-stethoscope', scope: 'medico', instancia: ModuloMedico },
        resultados: { nombre: 'Resultados / HC', icono: 'fa-folder-open', scope: 'medico', instancia: ModuloResultados },
        reportes:   { nombre: 'Reportes', icono: 'fa-chart-pie', scope: 'admin', instancia: ModuloReportes }
    };

    let moduloActivo = 'admision';

    function init() {
        const user = Auth.getCurrentUser();
        if (!user) return;

        // Filtrar menú según rol
        const menu = document.getElementById('nav-menu');
        if (menu) {
            const items = menu.querySelectorAll('.nav-item');
            items.forEach(item => {
                const moduloId = item.dataset.module;
                const config = MODULOS[moduloId];
                if (config && user.rol !== 'admin' && !user.scopes.includes(config.scope)) {
                    item.style.display = 'none';
                }
            });
        }

        // Configurar navegación
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const modulo = item.dataset.module;
                if (modulo) navegarA(modulo);
            });
        });

        // Iniciar monitoreo de sincronización
        SyncMonitor.start(8000);
        SyncMonitor.onChange(status => {
            const badge = document.getElementById('badge-nodo-activo');
            if (badge) {
                badge.innerHTML = status.pendientes > 0 
                    ? `<i class="fa-solid fa-sync fa-spin"></i> ${status.pendientes} pend.`
                    : `<i class="fa-solid fa-hospital"></i> Nodo: ${FHIR.getNodoActivo()}`;
            }
        });

        // Verificar nodos periódicamente
        verificarNodos();
        setInterval(verificarNodos, 30000);

        // Cargar módulo inicial
        navegarA('admision');
    }

    async function verificarNodos() {
        try {
            await FHIR.checkAllNodes();
            const nodos = FHIR.getNodos();
            for (const [id, nodo] of Object.entries(nodos)) {
                const dot = document.getElementById(`dot-${id}`);
                if (dot) {
                    dot.className = `nodo-dot ${nodo.online ? 'online' : 'offline'}`;
                    dot.title = `${nodo.nombre}: ${nodo.online ? 'Online' : 'Offline'}`;
                }
            }
        } catch(e) {}
    }

    function navegarA(moduloId) {
        if (!MODULOS[moduloId]) return;
        moduloActivo = moduloId;

        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.module === moduloId) item.classList.add('active');
        });

        const instancia = MODULOS[moduloId].instancia;
        if (instancia && typeof instancia.init === 'function') {
            instancia.init();
        } else if (instancia && typeof instancia.render === 'function') {
            instancia.render();
        }
    }

    function navigateTo(moduloId) { navegarA(moduloId); }

    function showToast(mensaje, tipo = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
        const toast = document.createElement('div');
        toast.className = `toast toast-${tipo}`;
        toast.innerHTML = `<div class="toast-icon"><i class="fa-solid ${icons[tipo] || icons.info}"></i></div><div class="toast-message">${mensaje}</div><div class="toast-close" onclick="this.parentElement.remove()">&times;</div>`;
        container.appendChild(toast);
        setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(100%)'; toast.style.transition = 'all 0.3s ease'; setTimeout(() => toast.remove(), 300); }, 4000);
    }

    return { init, navigateTo, showToast, MODULOS };
})();