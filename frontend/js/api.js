const FHIR = (() => {
    const NODOS = {
        sincelejo: { id: 'sincelejo', nombre: 'Sincelejo', region: 'Caribe', url: 'http://localhost:8080/fhir', online: true },
        bogota:    { id: 'bogota', nombre: 'Bogotá', region: 'Centro', url: 'http://localhost:8081/fhir', online: true },
        medellin:  { id: 'medellin', nombre: 'Medellín', region: 'Antioquia', url: 'http://localhost:8082/fhir', online: true }
    };

    // Cargar nodo activo desde sessionStorage o usar Sincelejo por defecto
    let nodoActivo = sessionStorage.getItem('nodoActivo') || 'sincelejo';

    async function request(nodoId, method, path, body) {
        const nodo = NODOS[nodoId];
        const url = `${nodo.url}/${path}`;
        const headers = Auth.getAuthHeaders();
        const opts = { method, headers };
        if (body && (method === 'POST' || method === 'PUT')) opts.body = JSON.stringify(body);
        const res = await fetch(url, opts);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        if (res.status === 204) return { success: true };
        return res.json();
    }

    async function create(nodoId, type, data) { return request(nodoId, 'POST', type, data); }
    async function read(nodoId, type, id) { return request(nodoId, 'GET', `${type}/${id}`); }
    async function search(nodoId, type, params = {}) {
        const qs = new URLSearchParams(params).toString();
        return request(nodoId, 'GET', qs ? `${type}?${qs}` : type);
    }

    async function checkNodeHealth(nodoId) {
        try { await request(nodoId, 'GET', 'metadata'); NODOS[nodoId].online = true; return true; }
        catch { NODOS[nodoId].online = false; return false; }
    }

    async function checkAllNodes() {
        for (const id of Object.keys(NODOS)) await checkNodeHealth(id);
    }

    function setNodoActivo(id) {
        if (NODOS[id]) {
            nodoActivo = id;
            sessionStorage.setItem('nodoActivo', id);  // Persistir el nodo seleccionado
        }
    }

    function getNodoActivo() { return nodoActivo; }
    function getNodos() { return NODOS; }

    // Actualizar el badge del nodo activo en la interfaz al cargar
    function updateNodoBadge() {
        const badge = document.getElementById('badge-nodo-activo');
        if (badge && NODOS[nodoActivo]) {
            badge.innerHTML = `<i class="fa-solid fa-hospital"></i> Nodo: ${NODOS[nodoActivo].nombre}`;
        }
    }

    // Llamar al cargar para reflejar el nodo activo guardado
    updateNodoBadge();

    return { NODOS, create, read, search, checkNodeHealth, checkAllNodes, setNodoActivo, getNodoActivo, getNodos, updateNodoBadge };
})();
