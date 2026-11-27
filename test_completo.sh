#!/bin/bash

echo "========================================="
echo "   PRUEBA COMPLETA ARECONSA"
echo "========================================="

echo ""
echo "1. Probando login..."
LOGIN_RESPONSE=$(curl -s -X POST http://10.147.20.1:6001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@areconsa.com","password":"admin123"}')

if echo "$LOGIN_RESPONSE" | grep -q "token"; then
    echo "✅ Login exitoso"
    TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
else
    echo "❌ Login falló"
    echo "$LOGIN_RESPONSE"
    exit 1
fi

echo ""
echo "2. Probando API de equipos..."
EQUIPOS=$(curl -s http://10.147.20.1:6001/api/equipos \
  -H "Authorization: Bearer $TOKEN")

if echo "$EQUIPOS" | grep -q "Retroexcavadora"; then
    echo "✅ API de equipos funciona"
    echo "   Equipos encontrados: $(echo "$EQUIPOS" | grep -o "Retroexcavadora" | wc -l)"
else
    echo "⚠️ API de equipos respuesta:"
    echo "$EQUIPOS" | head -c 200
fi

echo ""
echo "3. Probando API de centros de costo..."
CENTROS=$(curl -s http://10.147.20.1:6001/api/centros-costo \
  -H "Authorization: Bearer $TOKEN")

if echo "$CENTROS" | grep -q "CC-001"; then
    echo "✅ API de centros de costo funciona"
else
    echo "⚠️ API de centros de costo respuesta:"
    echo "$CENTROS" | head -c 200
fi

echo ""
echo "========================================="
echo "🌐 Acceso web: http://10.147.20.1:8081/login.html"
echo "📧 Email: admin@areconsa.com"
echo "🔑 Password: admin123"
echo "========================================="
