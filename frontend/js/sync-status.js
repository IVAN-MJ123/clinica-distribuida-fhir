const SyncMonitor = (() => {
    let interval = null;
    async function check() {
        try {
            const res = await fetch('http://localhost:9000/status');
            const data = await res.json();
            const el = document.getElementById('sync-indicator');
            if (el) {
                if (data.pendientes === 0) el.innerHTML = '<i class="fa-solid fa-check-circle"></i> Sincronizado';
                else el.innerHTML = `<i class="fa-solid fa-rotate fa-spin"></i> ${data.pendientes} pendientes`;
            }
        } catch(e) {}
    }
    function start(ms = 8000) { stop(); check(); interval = setInterval(check, ms); }
    function stop() { if (interval) clearInterval(interval); }
    function onChange(cb) {}
    async function syncResource(origen, recurso, id, data) {
        try { await fetch('http://localhost:9000/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ origen, recurso, id, data }) }); }
        catch(e) { /* silencioso */ }
    }
    return { check, start, stop, onChange, syncResource };
})();
