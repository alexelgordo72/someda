#!/bin/bash

# Configuración
BACKUP_DIR="/home/almofa/areconsa-backups/diario"
FECHA=$(date +%Y%m%d)
HORA=$(date +%H%M%S)
LOG_FILE="/home/almofa/areconsa-backups/logs/backup_diario.log"

# Crear directorios si no existen
mkdir -p $BACKUP_DIR
mkdir -p /home/almofa/areconsa-backups/logs

# Iniciar log
echo "=========================================" >> $LOG_FILE
echo "Backup Diario - $(date '+%Y-%m-%d %H:%M:%S')" >> $LOG_FILE
echo "=========================================" >> $LOG_FILE

# Backup de base de datos
echo "💾 Respaldando base de datos..." >> $LOG_FILE
PGPASSWORD='Gonda0216*' pg_dump -U areconsa_user -h localhost areconsadb > $BACKUP_DIR/areconsadb_${FECHA}_${HORA}.sql 2>> $LOG_FILE

# Comprimir
gzip $BACKUP_DIR/areconsadb_${FECHA}_${HORA}.sql 2>> $LOG_FILE

# Verificar si fue exitoso
if [ -f "$BACKUP_DIR/areconsadb_${FECHA}_${HORA}.sql.gz" ]; then
    TAMANO=$(du -h $BACKUP_DIR/areconsadb_${FECHA}_${HORA}.sql.gz | cut -f1)
    echo "✅ Backup exitoso: areconsadb_${FECHA}_${HORA}.sql.gz ($TAMANO)" >> $LOG_FILE
    
    # Eliminar backups de más de 30 días
    ELIMINADOS=$(find $BACKUP_DIR -name "areconsadb_*.sql.gz" -mtime +30 -delete -print)
    if [ -n "$ELIMINADOS" ]; then
        echo "🗑️ Backups antiguos (>30 días) eliminados" >> $LOG_FILE
    fi
else
    echo "❌ Error en backup de base de datos" >> $LOG_FILE
fi

echo "" >> $LOG_FILE
echo "✅ Backup completado - $(date '+%Y-%m-%d %H:%M:%S')" >> $LOG_FILE
echo "=========================================" >> $LOG_FILE

echo "Backup diario completado: $(date '+%Y-%m-%d %H:%M:%S')"
