#!/bin/bash

# Configuración
BACKUP_DIR="/home/almofa/areconsa-backups/semanal"
FECHA=$(date +%Y%m%d)
SEMANA=$(date +%V)
LOG_FILE="/home/almofa/areconsa-backups/logs/backup_semanal.log"

# Crear directorios
mkdir -p $BACKUP_DIR
mkdir -p /home/almofa/areconsa-backups/logs

# Iniciar log
echo "=========================================" >> $LOG_FILE
echo "Backup Semanal - $(date '+%Y-%m-%d %H:%M:%S')" >> $LOG_FILE
echo "=========================================" >> $LOG_FILE

# Crear carpeta para esta semana
SEMANA_DIR="$BACKUP_DIR/semana_$SEMANA"
mkdir -p $SEMANA_DIR

echo "📁 Backup en: $SEMANA_DIR" >> $LOG_FILE

# 1. Backup de base de datos
echo "💾 Respaldando base de datos..." >> $LOG_FILE
PGPASSWORD='Gonda0216*' pg_dump -U areconsa_user -h localhost areconsadb > $SEMANA_DIR/areconsadb_${FECHA}.sql
gzip $SEMANA_DIR/areconsadb_${FECHA}.sql
echo "✅ Base de datos respaldada" >> $LOG_FILE

# 2. Backup del backend
echo "📁 Respaldando backend..." >> $LOG_FILE
tar -czf $SEMANA_DIR/backend_${FECHA}.tar.gz -C /home/almofa/areconsa-system backend
echo "✅ Backend respaldado" >> $LOG_FILE

# 3. Backup del frontend
echo "📁 Respaldando frontend..." >> $LOG_FILE
tar -czf $SEMANA_DIR/frontend_${FECHA}.tar.gz -C /home/almofa/areconsa-system frontend
echo "✅ Frontend respaldado" >> $LOG_FILE

# 4. Backup de configuración de PM2
echo "⚙️ Respaldando configuración PM2..." >> $LOG_FILE
pm2 save --force
cp /root/.pm2/dump.pm2 $SEMANA_DIR/pm2_dump_${FECHA}.pm2
echo "✅ Configuración PM2 respaldada" >> $LOG_FILE

# 5. Crear archivo de información
cat > $SEMANA_DIR/README_BACKUP.txt << 'ENDOFFILE'
===========================================
   BACKUP SEMANAL - Semana $SEMANA
   Fecha: $(date '+%Y-%m-%d %H:%M:%S')
===========================================

CONTENIDO:
- areconsadb_${FECHA}.sql.gz - Base de datos
- backend_${FECHA}.tar.gz - Backend comprimido
- frontend_${FECHA}.tar.gz - Frontend comprimido
- pm2_dump_${FECHA}.pm2 - Configuración PM2

CREDENCIALES:
- Email: admin@areconsa.com
- Contraseña: admin123

SERVIDOR:
- IP ZeroTier: 10.147.20.1
- Backend Puerto: 6001
- Frontend Puerto: 8081

===========================================
ENDOFFILE

# 6. Comprimir todo el backup semanal
cd $BACKUP_DIR
tar -czf backup_semanal_${FECHA}.tar.gz semana_$SEMANA/ 2>/dev/null
rm -rf $SEMANA_DIR

# 7. Eliminar backups de más de 4 semanas (1 mes)
find $BACKUP_DIR -name "backup_semanal_*.tar.gz" -mtime +28 -delete 2>/dev/null

echo "✅ Backup semanal completado: backup_semanal_${FECHA}.tar.gz" >> $LOG_FILE

# Mostrar tamaño
if [ -f "$BACKUP_DIR/backup_semanal_${FECHA}.tar.gz" ]; then
    TAMANO=$(du -h $BACKUP_DIR/backup_semanal_${FECHA}.tar.gz | cut -f1)
    echo "📦 Tamaño: $TAMANO" >> $LOG_FILE
fi

echo "" >> $LOG_FILE
echo "✅ Backup semanal completado - $(date '+%Y-%m-%d %H:%M:%S')" >> $LOG_FILE
echo "=========================================" >> $LOG_FILE

echo "Backup semanal completado: $(date '+%Y-%m-%d %H:%M:%S')"
