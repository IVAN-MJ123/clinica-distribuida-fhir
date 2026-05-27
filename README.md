# 🏥 Sistema Distribuido de Historia Clínica Electrónica FHIR R4

sed -i '/## 📝 Licencia/i\
## 🎥 Evidencia en Video\
\
- [Video demostrativo del sistema](https://youtu.be/ve7P3n8dbK0) (YouTube, acceso privado)

[![FHIR R4](https://img.shields.io/badge/FHIR-R4-blue)](https://hl7.org/fhir/R4/)
[![Docker](https://img.shields.io/badge/Docker-29.5+-2496ED)](https://docker.com)
[![HAPI FHIR](https://img.shields.io/badge/HAPI_FHIR-6.8.0-green)](https://hapifhir.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791)](https://postgresql.org)
[![Python](https://img.shields.io/badge/Python-3.14-3776AB)](https://python.org)

Sistema distribuido de historia clínica electrónica basado en el estándar **HL7 FHIR R4**, que simula tres nodos geográficos en Colombia (Sincelejo, Bogotá, Medellín). Cada nodo cuenta con su propio servidor HAPI FHIR y base de datos PostgreSQL, orquestados con Docker Compose. La replicación de datos se realiza mediante un sincronizador Python que garantiza consistencia eventual. El frontend es una SPA vanilla JavaScript con cinco módulos clínicos, control de acceso por roles y exportación de historia clínica en PDF.

---

## 📋 Tabla de Contenidos

- [Arquitectura](#-arquitectura)
- [Características Principales](#-características-principales)
- [Tecnologías Utilizadas](#-tecnologías-utilizadas)
- [Requisitos Previos](#-requisitos-previos)
- [Despliegue Rápido](#-despliegue-rápido)
- [Servicios y Puertos](#-servicios-y-puertos)
- [Uso del Sistema](#-uso-del-sistema)
- [Módulos Clínicos](#-módulos-clínicos)
- [Endpoints FHIR](#-endpoints-fhir)
- [Replicación y Tolerancia a Fallos](#-replicación-y-tolerancia-a-fallos)
- [Monitoreo y Observabilidad](#-monitoreo-y-observabilidad)
- [Pruebas Automatizadas](#-pruebas-automatizadas)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Documentación Académica](#-documentación-académica)
- [Autor](#-autor)

---

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│              USUARIO (http://localhost:3001)                 │
│           Frontend SPA – 5 módulos clínicos                 │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│         NGINX (proxy reverso + servidor estático)           │
└────────┬───────────────────┬───────────────────┬────────────┘
         │                   │                   │
         ▼                   ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│ NODO Sincelejo  │ │   NODO Bogotá   │ │  NODO Medellín  │
│  HAPI FHIR R4   │ │  HAPI FHIR R4   │ │  HAPI FHIR R4   │
│   Puerto 8080   │ │   Puerto 8081   │ │   Puerto 8082   │
│  PostgreSQL ◄───┘ │  PostgreSQL ◄───┘ │   PostgreSQL    │
│  IP 172.20.0.11 │ │  IP 172.20.0.21 │ │  IP 172.20.0.31 │
└────────┬─────────┘ └────────┬─────────┘ └────────┬────────┘
         │                    │                     │
         └────────────────────┼─────────────────────┘
                              │
                   ┌──────────▼──────────┐
                   │    SINCRONIZADOR    │
                   │  (Python, puerto    │
                   │       9000)         │
                   │  Consistencia       │
                   │  eventual entre     │
                   │       nodos         │
                   └─────────────────────┘
```

---

## ✨ Características Principales

- ✅ **3 nodos geográficos simulados** (Sincelejo, Bogotá, Medellín) con IPs fijas y hostnames independientes.
- ✅ **Servidores HAPI FHIR R4** en cada nodo con PostgreSQL 15 dedicado.
- ✅ **Replicación automática** entre nodos mediante sincronizador REST (consistencia eventual, reintentos ilimitados).
- ✅ **Frontend profesional** con login por roles (admin, médico, enfermero, admisión) y portal del paciente.
- ✅ **5 módulos clínicos**: Admisión, Triage, Médico, Resultados/Historia Clínica, Reportes.
- ✅ **57 campos FHIR R4 + extensiones del perfil colombiano** en el registro de pacientes.
- ✅ **Exportación de Historia Clínica en PDF** (jsPDF) y **Bundle FHIR (JSON)**.
- ✅ **Dashboard de reportes** con gráficas en tiempo real (Chart.js) y deduplicación de pacientes.
- ✅ **Tolerancia a fallos**: si un nodo cae, los otros dos continúan funcionando; al recuperarse, el sincronizador replica automáticamente los datos pendientes.
- ✅ **Seguridad OAuth2/SMART on FHIR** simulada con JWT (generación y validación).
- ✅ **Monitoreo con Prometheus + Grafana** (métricas de salud y rendimiento).
- ✅ **Docker Compose** para despliegue completo con healthchecks y volúmenes persistentes.

---

## 🔧 Tecnologías Utilizadas

| Componente | Tecnología | Propósito |
|---|---|---|
| **Contenedores** | Docker + Docker Compose v5 | Orquestación de servicios |
| **Base de Datos** | PostgreSQL 15 Alpine (×3) | Persistencia transaccional ACID |
| **Servidor FHIR** | HAPI FHIR v6.8.0 (Spring Boot) | API REST estándar HL7 FHIR R4 |
| **Proxy / Frontend** | NGINX Alpine | Servir estáticos + proxy reverso |
| **Sincronizador** | Python 3.14 (http.server) | Replicación entre nodos |
| **Autenticación** | JWT (HMAC-SHA256) | Control de acceso simulado |
| **Frontend** | Vanilla JavaScript SPA | Interfaz de usuario |
| **Gráficas** | Chart.js 4.4.0 | Dashboard de reportes |
| **PDF** | jsPDF 2.5.1 | Exportación de historia clínica |
| **Monitoreo** | Prometheus + Grafana | Observabilidad y métricas |

---

## 📦 Requisitos Previos

- **Sistema operativo:** Linux (Fedora 44+ recomendado, Ubuntu 22.04+ compatible)
- **Docker:** versión 29.0 o superior
- **Docker Compose:** v5.0+ (incluido como plugin)
- **RAM:** Mínimo 8 GB (recomendado 12 GB para los 3 nodos HAPI)
- **Disco:** Al menos 10 GB libres para imágenes y volúmenes
- **Puertos disponibles:** 3001, 8080, 8081, 8082, 9090, 3002, 9000

---

## 🚀 Despliegue Rápido

```bash
# 1. Clonar el repositorio o entrar a la carpeta del proyecto
cd parcial-distribuidos

# 2. Levantar todos los servicios (9 contenedores)
sudo docker compose up -d

# 3. Esperar a que HAPI FHIR inicialice (aproximadamente 4 minutos)
sleep 240

# 4. Iniciar el sincronizador (replicación entre nodos)
python3 scripts/sincronizador.py > /dev/null 2>&1 &

# 5. Abrir el frontend en el navegador
# http://localhost:3001
```

### Credenciales de acceso

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `admin123` |
| Médico | `medico` | `medico123` |
| Enfermero | `enfermero` | `enfermero123` |
| Admisión | `admision` | `admision123` |

> Los pacientes pueden descargar su historia clínica sin iniciar sesión desde el enlace **"Soy paciente"** en la pantalla de login.

---

## 🔌 Servicios y Puertos

| Servicio | Puerto | URL / Descripción |
|---|---|---|
| Frontend Clínico | 3001 | http://localhost:3001 |
| FHIR Sincelejo | 8080 | http://localhost:8080/fhir/metadata |
| FHIR Bogotá | 8081 | http://localhost:8081/fhir/metadata |
| FHIR Medellín | 8082 | http://localhost:8082/fhir/metadata |
| Sincronizador | 9000 | http://localhost:9000/health |
| Prometheus | 9090 | http://localhost:9090 |
| Grafana | 3002 | http://localhost:3002 (admin/admin) |

---

## 🩺 Módulos Clínicos

### 1. Admisión
- Registro de pacientes con 57 campos FHIR (solo nombre, apellido, documento, fecha de nacimiento y género son obligatorios).
- Selección del nodo de registro (Sincelejo / Bogotá / Medellín).
- Tabla de pacientes unificada con **Nodo Origen** y **Réplicas** (indica en qué otros nodos se encuentra el paciente).
- Paginación y separación entre pacientes recientes e históricos.

### 2. Triage
- Búsqueda de pacientes por número de documento o nombre.
- Clasificación de urgencia ESI 1–5 (Emergencia → No urgente).
- Registro de 6 signos vitales (temperatura, frecuencia cardíaca, presión arterial, frecuencia respiratoria, saturación O₂) como recursos `Observation` FHIR.

### 3. Médico
- Búsqueda de pacientes por documento o nombre.
- Línea de tiempo de historia clínica (signos vitales, diagnósticos, prescripciones).
- Selección dinámica de diagnósticos **SNOMED CT** (50+ términos) con búsqueda en el servidor FHIR.
- Selección dinámica de medicamentos **RxNorm** (50+ fármacos) con respaldo local.
- Registro de `Condition` y `MedicationRequest` vinculados al paciente.

### 4. Resultados / Historia Clínica
- Vista consolidada de los registros clínicos desde los 3 nodos.
- Exportación de Historia Clínica en **PDF** con todos los datos del paciente, signos vitales, diagnósticos y prescripciones.
- Exportación de **Bundle FHIR (JSON)** para interoperabilidad.

### 5. Reportes
- Dashboard con 4 tarjetas de estadísticas (pacientes únicos, signos vitales, diagnósticos, prescripciones).
- Gráficas interactivas: barras (pacientes por nodo), dona (diagnósticos frecuentes), radar (carga por nodo).
- Tabla resumen con estado **Online/Offline** de cada nodo.
- Actualización automática cada 5 segundos.

---

## 📡 Endpoints FHIR

Todos los nodos exponen la misma API REST. Ejemplos:

```bash
# Metadata del servidor
curl http://localhost:8080/fhir/metadata

# Buscar pacientes por identificador
curl "http://localhost:8080/fhir/Patient?identifier=123456789"

# Crear un paciente
curl -X POST http://localhost:8080/fhir/Patient \
  -H "Content-Type: application/fhir+json" \
  -d '{"resourceType":"Patient","name":[{"family":"Pérez","given":["Juan"]}],"gender":"male","birthDate":"1990-01-01"}'

# Crear una observación (signo vital)
curl -X POST http://localhost:8080/fhir/Observation \
  -H "Content-Type: application/fhir+json" \
  -d '{"resourceType":"Observation","status":"final","code":{"coding":[{"system":"http://loinc.org","code":"8867-4","display":"Heart rate"}]},"subject":{"reference":"Patient/1"},"valueQuantity":{"value":80,"unit":"beats/min"}}'

# Estado del sincronizador
curl http://localhost:9000/status
```

---

## 🔄 Replicación y Tolerancia a Fallos

### Funcionamiento del Sincronizador

1. El frontend, tras cada operación CRUD exitosa, llama a `POST /sync` con los datos del recurso creado.
2. El sincronizador (Python, puerto 9000) recibe la orden e intenta replicar el recurso en los otros dos nodos mediante `PUT`.
3. Si el `PUT` falla (por conflicto de IDs), utiliza `POST` como respaldo.
4. Si un nodo destino está caído, la operación se encola y se reintenta cada 2 segundos sin límite de intentos.
5. Cuando el nodo se recupera, el sincronizador completa automáticamente las operaciones pendientes.

### Demostración Práctica

```bash
# 1. Apagar el nodo Bogotá
sudo docker stop fhir-bogota

# 2. Registrar un paciente en Sincelejo (desde el frontend)

# 3. Verificar que el paciente NO está en Bogotá
curl -s "http://localhost:8081/fhir/Patient?identifier=DOCUMENTO" \
  | python3 -c "import sys,json; print(json.load(sys.stdin).get('total',0))"
# Debe devolver 0

# 4. Encender el nodo Bogotá
sudo docker start fhir-bogota

# 5. Esperar unos segundos y verificar que el paciente YA está replicado
sleep 10
curl -s "http://localhost:8081/fhir/Patient?identifier=DOCUMENTO" \
  | python3 -c "import sys,json; print(json.load(sys.stdin).get('total',0))"
# Debe devolver 1
```

---

## 📊 Monitoreo y Observabilidad

- **Prometheus** (http://localhost:9090): recolecta métricas de los 3 nodos FHIR cada 15 segundos.
- **Grafana** (http://localhost:3002): dashboards preconfigurados con estado de nodos (UP/DOWN), latencia y uso de recursos.
- **Logs del sincronizador**: disponibles en la terminal donde se ejecuta, o redirigidos a `/tmp/sync.log`.

---

## 🧪 Pruebas Automatizadas

```bash
# Pruebas CRUD a los 3 nodos
bash scripts/pruebas-fhir.sh

# Simulación de caída de BD
bash scripts/failover.sh

# Generar tokens JWT de prueba
python3 scripts/generador-jwt.py

# Poblar la base de datos con diagnósticos y medicamentos de ejemplo
bash /tmp/poblar_masivo.sh
```

---

## 📁 Estructura del Proyecto

```
parcial-distribuidos/
├── docker-compose.yml                  # Orquestación de 9 servicios
├── README.md                           # Este documento
├── configs/
│   ├── hapifhir-nodo{1,2,3}/           # application.yaml para cada nodo HAPI
│   ├── nginx.conf                      # Configuración del proxy reverso
│   ├── prometheus/prometheus.yml       # Configuración de recolección de métricas
│   └── grafana/datasources.yml         # Fuente de datos para Grafana
├── docker/
│   └── postgres-nodo{1,2,3}/           # Scripts SQL de inicialización
│       └── init.sql
├── scripts/
│   ├── sincronizador.py                # Sincronizador REST entre nodos
│   ├── generador-jwt.py                # Generador de tokens JWT
│   ├── node_manager.py                 # Administrador de nodos (pause/unpause)
│   ├── pruebas-fhir.sh                 # Pruebas automatizadas
│   └── failover.sh                     # Demo de tolerancia a fallos
├── frontend/
│   ├── index.html                      # Página principal (login + dashboard)
│   ├── css/
│   │   ├── main.css                    # Variables y estilos globales
│   │   ├── layout.css                  # Estructura de la aplicación
│   │   ├── components.css              # Componentes reutilizables
│   │   └── dashboard.css               # Estilos del dashboard
│   └── js/
│       ├── app.js                      # Router SPA e inicialización
│       ├── auth.js                     # Autenticación JWT
│       ├── api.js                      # Cliente FHIR unificado
│       ├── sync-status.js              # Monitor de sincronización
│       ├── lib/charts.js               # Utilidades de Chart.js
│       └── modules/
│           ├── admision.js             # Módulo de admisión (57 campos)
│           ├── triage.js               # Módulo de triage
│           ├── medico.js               # Módulo médico
│           ├── resultados.js           # Resultados / Historia clínica
│           └── reportes.js             # Dashboard de reportes
├── docs/                               # Documentación técnica (paper IEEE)
├── postman/                            # Colección Postman exportada
└── evidencias/                         # Capturas de pantalla
```

---

## 📄 Documentación Académica

- **Paper IEEE**: disponible en la carpeta `docs/`.
- **Colección Postman**: `postman/coleccion.json` con ejemplos de las principales operaciones FHIR.
- **Evidencias visuales**: capturas del sistema en funcionamiento en `evidencias/`.

---

## 👤 Autor

**Iván Monterroza - Jhojan Marin**  
Estudiante de Ingeniería de Sistemas  
Trabajo académico – Sistemas Distribuidos  
Universidad – 2026

---

## 📝 Licencia

Este proyecto es de uso académico. Consulte a la institución correspondiente para términos de distribución.

---

> ¡Gracias por revisar este proyecto!  
> Si tienes preguntas o sugerencias, no dudes en abrir un issue en el repositorio. 🚀
