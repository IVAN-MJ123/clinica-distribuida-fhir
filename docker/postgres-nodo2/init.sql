ALTER SYSTEM SET wal_level = 'logical';
ALTER SYSTEM SET max_wal_senders = 10;
ALTER SYSTEM SET max_replication_slots = 10;
CREATE TABLE IF NOT EXISTS sync_log (
    id SERIAL PRIMARY KEY,
    nodo_origen VARCHAR(50),
    recurso_fhir VARCHAR(50),
    recurso_id VARCHAR(255),
    accion VARCHAR(20),
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    nodo_destino VARCHAR(50),
    estado VARCHAR(20) DEFAULT 'pendiente'
);