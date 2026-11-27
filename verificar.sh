#!/bin/bash

echo "========================================="
echo "   ARECONSA - ESTADO DEL SISTEMA"
echo "========================================="

echo ""
echo "📡 Backend (PM2):"
pm2 status areconsa-backend

echo ""
echo "🌐 Frontend (Python):"
sudo systemctl status areconsa-frontend --no-pager | grep "Active:"

echo ""
echo "🔗 URLs de acceso:"
echo "   • Dashboard: http://10.147.20.1:8081/dashboard.html"
echo "   • Login: http://10.147.20.1:8081/login.html"
echo "   • API: http://10.147.20.1:6001/api"

echo ""
echo "📊 Módulos disponibles:"
echo "   ✅ Dashboard"
echo "   ✅ Equipos"
echo "   ✅ Centros de Costo"
echo "   🚧 Clientes"
echo "   🚧 Órdenes de Trabajo"
echo "   🚧 Cotizaciones"
echo "   🚧 Mantenimientos"
echo "   🚧 Gestor Documental"

echo ""
echo "========================================="
