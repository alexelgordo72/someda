#!/bin/bash

echo "========================================="
echo "   Iniciando Sistema Areconsa"
echo "========================================="

# Iniciar backend
cd /home/almofa/areconsa-system/backend
pm2 delete areconsa-backend 2>/dev/null
pm2 start server.js --name areconsa-backend
pm2 save

# Iniciar frontend
sudo systemctl restart areconsa-frontend

echo ""
echo "✅ Sistema iniciado"
echo "   Backend: http://10.147.20.1:6001"
echo "   Frontend: http://10.147.20.1:8081"
echo "   Dashboard: http://10.147.20.1:8081/dashboard.html"
echo ""
echo "   Credenciales: admin@areconsa.com / admin123"
echo "========================================="
