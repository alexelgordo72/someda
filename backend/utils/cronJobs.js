const cron = require('node-cron');
const pool = require('./database');
const { sendDocumentAlert, sendDailyReport } = require('./emailService');

// Ejecutar cada día a las 8:00 AM
const startAlertScheduler = () => {
    console.log('⏰ Iniciando scheduler de alertas...');
    
    // Revisar vencimientos cada día a las 8:00 AM
    cron.schedule('0 8 * * *', async () => {
        console.log('🔍 Revisando documentos por vencer...');
        
        try {
            // Documentos de equipos por vencer
            const equiposResult = await pool.query(`
                SELECT 
                    de.tipo_documento as documento,
                    e.tipo as entidad,
                    de.fecha_vencimiento,
                    EXTRACT(DAY FROM (de.fecha_vencimiento - CURRENT_DATE)) as dias
                FROM documentos_equipo de
                JOIN equipos e ON de.equipo_id = e.id
                WHERE de.fecha_vencimiento <= CURRENT_DATE + INTERVAL '15 days'
                AND de.fecha_vencimiento >= CURRENT_DATE
                AND de.alerta_enviada = false
            `);
            
            // Documentos de empleados por vencer
            const empleadosResult = await pool.query(`
                SELECT 
                    de.tipo_documento as documento,
                    CONCAT(emp.nombres, ' ', emp.apellidos) as entidad,
                    de.fecha_vencimiento,
                    EXTRACT(DAY FROM (de.fecha_vencimiento - CURRENT_DATE)) as dias
                FROM documentos_empleado de
                JOIN empleados emp ON de.empleado_id = emp.id
                WHERE de.fecha_vencimiento <= CURRENT_DATE + INTERVAL '15 days'
                AND de.fecha_vencimiento >= CURRENT_DATE
                AND de.alerta_enviada = false
            `);
            
            const todasAlertas = [...equiposResult.rows, ...empleadosResult.rows];
            
            // Enviar alertas
            for (const alerta of todasAlertas) {
                await sendDocumentAlert(
                    alerta.documento,
                    alerta.entidad,
                    alerta.fecha_vencimiento,
                    parseInt(alerta.dias)
                );
                
                // Marcar alerta como enviada
                if (alerta.tipo === 'EQUIPO') {
                    await pool.query('UPDATE documentos_equipo SET alerta_enviada = true WHERE id = $1', [alerta.id]);
                } else {
                    await pool.query('UPDATE documentos_empleado SET alerta_enviada = true WHERE id = $1', [alerta.id]);
                }
            }
            
            // Enviar reporte diario
            await sendDailyReport(todasAlertas);
            
            console.log(`✅ Alertas enviadas: ${todasAlertas.length} documentos`);
        } catch (error) {
            console.error('❌ Error en scheduler de alertas:', error);
        }
    });
    
    console.log('✅ Scheduler de alertas iniciado');
};

module.exports = { startAlertScheduler };
