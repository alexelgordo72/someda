#!/bin/bash

echo "========================================="
echo "   ESTADO DE BACKUPS ARECONSA"
echo "========================================="
echo ""

# Verificar backups diarios
echo "📁 BACKUPS DIARIOS:"
ULTIMO_DIARIO=$(ls -t /home/almofa/areconsa-backups/diario/areconsadb_*.sql.gz 2>/dev/null | head -1)
if [ -n "$ULTIMO_DIARIO" ]; then
    echo "   ✅ Último backup: $(basename $ULTIMO_DIARIO)"
    echo "   📅 Fecha: $(stat -c %y $ULTIMO_DIARIO | cut -d' ' -f1,2)"
    echo "   📦 Tamaño: $(du -h $ULTIMO_DIARIO | cut -f1)"
else
    echo "   ❌ No hay backups diarios"
fi

# Verificar backups semanales
echo ""
echo "📁 BACKUPS SEMANALES:"
ULTIMO_SEMANAL=$(ls -t /home/almofa/areconsa-backups/semanal/backup_semanal_*.tar.gz 2>/dev/null | head -1)
if [ -n "$ULTIMO_SEMANAL" ]; then
    echo "   ✅ Último backup: $(basename $ULTIMO_SEMANAL)"
    echo "   📅 Fecha: $(stat -c %y $ULTIMO_SEMANAL | cut -d' ' -f1,2)"
    echo "   📦 Tamaño: $(du -h $ULTIMO_SEMANAL | cut -f1)"
else
    echo "   ❌ No hay backups semanales"
fi

# Verificar logs
echo ""
echo "📋 ÚLTIMOS LOGS:"
echo "   Backup diario:"
tail -3 /home/almofa/areconsa-backups/logs/backup_diario.log 2>/dev/null | grep "✅\|❌" | tail -1
echo "   Backup semanal:"
tail -3 /home/almofa/areconsa-backups/logs/backup_semanal.log 2>/dev/null | grep "✅\|❌" | tail -1

# Espacio total
echo ""
echo "💾 ESPACIO TOTAL:"
du -sh /home/almofa/areconsa-backups/

echo ""
echo "========================================="
