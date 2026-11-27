/**
 * Script de alertas de documentos por vencer
 * Envía notificaciones por correo y WhatsApp
 * 
 * Ejecutar: node scripts/enviar_alertas.js
 */
require('dotenv').config();
const { Pool } = require('pg');
const { sendWhatsApp } = require('../utils/whatsapp');

// Configuración de la base de datos
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'areconsa_user',
    password: process.env.DB_PASSWORD || 'Gonda0216*',
    database: process.env.DB_NAME || 'areconsadb'
});

/**
 * Genera el mensaje de alerta en formato texto para WhatsApp
 */
function generarMensaje(docs) {
    let mensaje = '🔔 *ALERTAS DE DOCUMENTOS ARECONSA*\n\n';
    mensaje += `📋 *Total: ${docs.length} documentos por vencer*\n\n`;
    
    docs.forEach((doc) => {
        const emoji = doc.prioridad === 'URGENTE' ? '🚨' : '⚠️';
        mensaje += `${emoji} *${doc.prioridad}*\n`;
        mensaje += `   🚗 ${doc.tipo} (${doc.placa})\n`;
        mensaje += `   📄 ${doc.tipo_documento}\n`;
        mensaje += `   📅 Vence: ${new Date(doc.fecha_vencimiento).toLocaleDateString()}\n`;
        mensaje += `   ⏳ ${doc.dias_restantes} días\n\n`;
    });
    
    mensaje += '🔗 https://app.areconsa.com.co/areconsa/login.html';
    return mensaje;
}

/**
 * Función principal: obtener documentos por vencer y enviar alertas
 */
async function enviarAlertas() {
    console.log('🔍 Iniciando verificación de alertas...');
    const startTime = Date.now();
    
    try {
        // 1. Obtener documentos por vencer (≤ 30 días)
        const result = await pool.query(`
            SELECT 
                e.placa,
                e.tipo,
                d.tipo_documento,
                d.fecha_vencimiento,
                (d.fecha_vencimiento - CURRENT_DATE) as dias_restantes,
                CASE 
                    WHEN (d.fecha_vencimiento - CURRENT_DATE) <= $1 THEN 'URGENTE'
                    WHEN (d.fecha_vencimiento - CURRENT_DATE) <= $2 THEN 'PRÓXIMO'
                    ELSE 'VIGENTE'
                END as prioridad
            FROM documentos_equipo d
            JOIN equipos e ON d.equipo_id = e.id
            WHERE d.fecha_vencimiento - CURRENT_DATE <= $3
              AND d.fecha_vencimiento >= CURRENT_DATE
            ORDER BY d.fecha_vencimiento ASC
        `, [
            process.env.ALERTA_DIAS_URGENTE || 7,
            process.env.ALERTA_DIAS_PROXIMO || 15,
            process.env.ALERTA_DIAS_MAXIMO || 30
        ]);

        const docs = result.rows;

        if (docs.length === 0) {
            console.log('✅ No hay documentos por vencer en los próximos 30 días');
            await pool.end();
            return;
        }

        console.log(`📋 Encontrados ${docs.length} documentos por vencer`);
        console.log('');

        // 2. Generar mensaje
        const mensajeTexto = generarMensaje(docs);
        
        console.log('📨 Mensaje generado:');
        console.log(mensajeTexto);
        console.log('');

        // 3. Enviar por WhatsApp
        const whatsappNumbers = process.env.WHATSAPP_NUMBERS ? process.env.WHATSAPP_NUMBERS.split(',').map(n => n.trim()).filter(n => n) : [];
        
        if (whatsappNumbers.length === 0) {
            console.log('⚠️ No hay números configurados en WHATSAPP_NUMBERS');
            await pool.end();
            return;
        }

        console.log(`💬 Enviando WhatsApp a: ${whatsappNumbers.join(', ')}`);
        
        let enviados = 0;
        for (const numero of whatsappNumbers) {
            try {
                await sendWhatsApp(numero, mensajeTexto);
                enviados++;
            } catch (error) {
                console.error(`❌ Error al enviar a ${numero}:`, error.message);
            }
        }
        
        console.log(`✅ ${enviados}/${whatsappNumbers.length} WhatsApp enviados`);

        const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`\n✅ Proceso completado en ${elapsed} segundos`);

    } catch (error) {
        console.error('❌ Error en el proceso de alertas:', error);
    } finally {
        await pool.end();
    }
}

// Ejecutar
enviarAlertas();
