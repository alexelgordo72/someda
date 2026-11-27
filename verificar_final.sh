#!/bin/bash

echo "========================================="
echo "   ARECONSA - VERIFICACIÓN FINAL"
echo "========================================="

echo ""
echo "📡 Servicios:"
pm2 status areconsa-backend --no-color | grep -E "areconsa|online"
sudo systemctl is-active areconsa-frontend && echo "   Frontend: ✅ Activo" || echo "   Frontend: ❌ Inactivo"

echo ""
echo "🔗 URLs disponibles:"
echo "   • Dashboard: http://10.147.20.1:8081/dashboard.html"
echo "   • Login: http://10.147.20.1:8081/login.html"
echo "   • API Health: http://10.147.20.1:6001/api/health"

echo ""
echo "📊 Módulos implementados:"
echo "   ✅ Dashboard"
echo "   ✅ Equipos (CRUD completo)"
echo "   ✅ Centros de Costo (CRUD completo)"
echo "   ✅ Clientes (CRUD completo)"
echo "   ✅ Mantenimientos (CRUD completo)"
echo "   🚧 Órdenes de Trabajo"
echo "   🚧 Cotizaciones"
echo "   🚧 Empleados"
echo "   🚧 Gestor Documental"
echo "   🚧 Alertas"
echo "   🚧 Reportes"

echo ""
echo "========================================="
