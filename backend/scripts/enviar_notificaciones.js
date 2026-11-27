const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'areconsa_user',
    password: 'Gonda0216*',
    database: 'areconsadb'
});

async function enviarNotificaciones() {
    try {
        const alertas = await pool.query(`
            SELECT 
                a.id,
                e.placa,
                e.tipo,
                a.documento_tipo,
                a.fecha_vencimiento,
                a.dias_aviso,
                CASE 
                    WHEN a.dias_aviso <= 7 THEN 'URGENTE'
                    WHEN a.dias_aviso <= 15 THEN 'PRÓXIMO'
                    ELSE 'VIGENTE'
                END as prioridad
            FROM alertas a
            JOIN equipos e ON a.entidad_id = e.id
            WHERE a.enviado = false
            ORDER BY a.dias_aviso ASC
        `);

        if (alertas.rows.length === 0) {
            console.log('✅ No hay alertas pendientes por enviar');
            await pool.end();
            return;
        }

        let mensaje = '🔔 *ALERTAS DE DOCUMENTOS ARECONSA*\n\n';
        mensaje += `📋 *Total: ${alertas.rows.length} documentos*\n\n`;

        alertas.rows.forEach(a => {
            const emoji = a.prioridad === 'URGENTE' ? '🚨' : '⚠️';
            mensaje += `${emoji} *${a.prioridad}*\n`;
            mensaje += `   🚗 ${a.tipo} (${a.placa})\n`;
            mensaje += `   📄 ${a.documento_tipo}\n`;
            mensaje += `   📅 Vence: ${a.fecha_vencimiento}\n`;
            mensaje += `   ⏳ ${a.dias_aviso} días\n\n`;
        });

        mensaje += '🔗 https://app.areconsa.com.co/areconsa/login.html';

        console.log('📨 Mensaje generado:');
        console.log(mensaje);

        const ids = alertas.rows.map(a => a.id);
        await pool.query(
            `UPDATE alertas SET enviado = true WHERE id = ANY($1)`,
            [ids]
        );

        console.log(`✅ ${ids.length} alertas marcadas como enviadas`);

        await pool.end();

    } catch (error) {
        console.error('❌ Error:', error);
        await pool.end();
    }
}

enviarNotificaciones();
