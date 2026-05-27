#!/bin/bash
echo "🏥 PRUEBAS FHIR - 3 NODOS"
for puerto in 8080 8081 8082; do
    echo -n "Nodo puerto $puerto: "
    curl -s -o /dev/null -w "%{http_code}" http://localhost:$puerto/fhir/metadata
    echo ""
done
echo "Creando paciente en Sincelejo..."
curl -s -X POST http://localhost:8080/fhir/Patient -H "Content-Type: application/fhir+json" -d '{"resourceType":"Patient","name":[{"family":"Prueba"}],"gender":"male"}' | python3 -c "import sys,json;print('ID:',json.load(sys.stdin).get('id','ERROR'))"
