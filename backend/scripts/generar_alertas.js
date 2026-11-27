const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'areconsa_user',
    password: 'Gonda0216*',
    database: 'areconsadb'
});

async function generarAlertas() {
    try {
        console.log('🔍 Buscando documentos por vencer...');

        const docs = await pool.query(`
            SELECT 
                d.id as documento_id,
                e.id as equipo_id,
                e.placa,
                e.tipo,
                d.tipo_documento,
                d.fecha_vencimiento,
                d.fecha_vencimiento - CURRENT_DATE as dias_restantes
            FROM documentos_equipo d
            JOIN equipos e ON d.equipo_id = e.id
            WHERE d.fecha_vencimiento - CURRENT_DATE <= 30
            ORDER BY d.fecha_vencimiento ASC
        `);

        console.log(`📋 Encontrados ${docs.rows.length} documentos por vencer`);

        if (docs.rows.length === 0) {
            console.log('✅ No hay documentos por vencer');
            await pool.end();
            return;
        }

        let insertadas = 0;
        for (const doc of docs.rows) {
            const existe = await pool.query(
                `SELECT id FROM alertas 
                 WHERE entidad_tipo = 'EQUIPO' 
                   AND entidad_id = $1 
                   AND documento_tipo = $2`,
                [doc.equipo_id, doc.tipo_documento]
            );

            if (existe.rows.length === 0) {
                await pool.query(
                    `INSERT INTO alertas 
                     (entidad_tipo, entidad_id, documento_tipo, fecha_vencimiento, dias_aviso) 
                     VALUES ($1, $2, $3, $4, $5)`,
                    ['EQUIPO', doc.equipo_id, doc.tipo_documento, doc.fecha_vencimiento, doc.dias_restantes]
                );
                insertadas++;
            }
        }

        console.log(`✅ ${insertadas} alertas nuevas insertadas`);

        const resumen = await pool.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN dias_aviso <= 7 THEN 1 ELSE 0 END) as urgentes,
                SUM(CASE WHEN dias_aviso > 7 AND dias_aviso <= 15 THEN 1 ELSE 0 END) as proximas,
                SUM(CASE WHEN dias_aviso > 15 THEN 1 ELSE 0 END) as vigentes
            FROM alertas
            WHERE enviado = false
        `);

        console.log('\n📊 Resumen de alertas:');
        console.log(`   Total: ${resumen.rows[0].total}`);
        console.log(`   🚨 Urgentes (≤7 días): ${resumen.rows[0].urgentes}`);
        console.log(`   ⚠️ Próximas (8-15 días): ${resumen.rows[0].proximas}`);
        console.log(`   📅 Vigentes (>15 días): ${resumen.rows[0].vigentes}`);

        const detalles = await pool.query(`
            SELECT 
                e.placa,
                e.tipo,
                a.documento_tipo,
                a.fecha_vencimiento,
                a.dias_aviso,
                CASE 
                    WHEN a.dias_aviso <= 7 THEN '🚨 URGENTE'
                    WHEN a.dias_aviso <= 15 THEN '⚠️ PRÓXIMO'
                    ELSE '📅 VIGENTE'
                END as prioridad
            FROM alertas a
            JOIN equipos e ON a.entidad_id = e.id
            WHERE a.enviado = false
            ORDER BY a.dias_aviso ASC
        `);

        if (detalles.rows.length > 0) {
            console.log('\n📋 Detalles:');
            detalles.rows.forEach(a => {
                console.log(`${a.prioridad} | ${a.placa} | ${a.tipo_documento} | ${a.dias_aviso} días`);
            });
        }

        await pool.end();

    } catch (error) {
        console.error('❌ Error:', error);
        await pool.end();
    }
}

generarAlertas();
