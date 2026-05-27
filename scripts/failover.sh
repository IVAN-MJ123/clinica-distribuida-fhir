#!/bin/bash
echo "⚠️  SIMULACIÓN DE FALLOS"
echo "1. Estado inicial:" && curl -s http://localhost:9000/health 2>/dev/null || echo "Sincronizador offline"
echo "2. Verificando nodos:"
for p in 8080 8081 8082; do echo -n "  Puerto $p: "; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:$p/fhir/metadata; done
echo "3. Simulando caída de PostgreSQL Bogotá..."
docker pause db-bogota 2>/dev/null && echo "   Bogotá PAUSADO" || echo "   No se pudo pausar"
sleep 3
echo "4. Estado tras caída:"
for p in 8080 8081 8082; do echo -n "  Puerto $p: "; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:$p/fhir/metadata; done
echo "5. Restaurando..."
docker unpause db-bogota 2>/dev/null
echo "✅ Demo completada"
