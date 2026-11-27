#!/bin/bash

echo "========================================="
echo "   DIAGNÓSTICO ARECONSA"
echo "========================================="

echo ""
echo "1. Servicios:"
echo "   PM2: $(pm2 status areconsa-backend 2>/dev/null | grep -q online && echo "✅ Online" || echo "❌ Offline")"
echo "   Caddy: $(sudo systemctl is-active caddy 2>/dev/null || echo "❌ Inactivo")"

echo ""
echo "2. Puertos:"
echo "   Puerto 6001 (API): $(netstat -tlnp 2>/dev/null | grep -q ":6001" && echo "✅ Escuchando" || echo "❌ No escucha")"
echo "   Puerto 8081 (Web): $(netstat -tlnp 2>/dev/null | grep -q ":8081" && echo "✅ Escuchando" || echo "❌ No escucha")"

echo ""
echo "3. Endpoints:"
echo -n "   Health: "
curl -s -o /dev/null -w "%{http_code}\n" http://10.147.20.1:6001/api/health 2>/dev/null || echo "❌ Sin conexión"
echo -n "   Frontend: "
curl -s -o /dev/null -w "%{http_code}\n" http://10.147.20.1:8081/ 2>/dev/null || echo "❌ Sin conexión"

echo ""
echo "4. ZeroTier:"
ip addr show | grep -A 1 "zt" | head -4 || echo "   No se encontró interfaz ZeroTier"

echo ""
echo "5. Logs recientes (backend):"
pm2 logs areconsa-backend --lines 5 --nostream 2>/dev/null | tail -5

echo ""
echo "========================================="
