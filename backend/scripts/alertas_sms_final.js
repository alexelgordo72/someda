require('dotenv').config();
const { Pool } = require('pg');
const twilio = require('twilio');

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'areconsa_user',
    password: process.env.DB_PASSWORD || 'Gonda0216*',
    database: process.env.DB_NAME || 'areconsadb'
});

const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

let poolCerrado = false;

async function enviarSMS(mensaje) {
    const fromNumber = '+15645297967';
    const toNumber = '+573136952494';
    
    console.log(`📱 Enviando SMS a ${toNumber}`);
    console.log(`📨 Mensaje: ${mensaje}`);
    
    const message = await client.messages.create({
        body: mensaje,
        from: fromNumber,
        to: toNumber
    });
    
    console.log(`✅ SMS enviado. SID: ${message.sid}`);
    return message;
}

async function alertaYaEnviada(documento_id, dias) {
    const result = await pool.query(`
        SELECT COUNT(*) as total FROM alertas_enviadas 
        WHERE documento_id = $1 AND dias_restantes = $2
    `, [documento_id, dias]);
    return parseInt(result.rows[0].total) > 0;
}

async function registrarAlerta(documento_id, dias, mensaje) {
    await pool.query(`
        INSERT INTO alertas_enviadas (documento_id, dias_restantes, mensaje, fecha_envio)
        VALUES ($1, $2, $3, CURRENT_DATE)
    `, [documento_id, dias, mensaje]);
}

async function cerrarPool() {
    if (!poolCerrado) {
        await pool.end();
        poolCerrado = true;
        console.log('🔒 Conexión a base de datos cerrada');
    }
}

async function enviarAlertasSMS() {
    try {
        console.log('🔍 Verificando alertas...');
        console.log(`📅 Fecha actual: ${new Date().toLocaleDateString()}`);
        console.log('');
        
        // Crear tabla si no existe
        await pool.query(`
            CREATE TABLE IF NOT EXISTS alertas_enviadas (
                id SERIAL PRIMARY KEY,
                documento_id INTEGER NOT NULL,
                dias_restantes INTEGER NOT NULL,
                mensaje TEXT,
                fecha_envio DATE DEFAULT CURRENT_DATE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Buscar documentos con EXACTAMENTE 7, 5 o 2 días
        const result = await pool.query(`
            SELECT 
                e.placa,
                e.tipo,
                d.tipo_documento,
                d.fecha_vencimiento,
                (d.fecha_vencimiento - CURRENT_DATE) as dias_restantes,
                d.id as documento_id
            FROM documentos_equipo d
            JOIN equipos e ON d.equipo_id = e.id
            WHERE (d.fecha_vencimiento - CURRENT_DATE) IN (7, 5, 2)
              AND d.fecha_vencimiento >= CURRENT_DATE
              AND NOT EXISTS (
                  SELECT 1 FROM alertas_enviadas a 
                  WHERE a.documento_id = d.id 
                    AND a.dias_restantes = (d.fecha_vencimiento - CURRENT_DATE)
              )
            ORDER BY d.fecha_vencimiento ASC
        `);

        const docs = result.rows;

        if (docs.length === 0) {
            console.log('✅ No hay documentos que requieran alerta hoy (7, 5 o 2 días exactos)');
            await cerrarPool();
            return;
        }

        console.log(`📋 ${docs.length} documentos encontrados para alertar`);
        console.log('');

        for (const doc of docs) {
            const dias = parseInt(doc.dias_restantes);
            
            const mensaje = `Areconsa: ${doc.placa} ${doc.tipo_documento} (${dias}d)`;
            
            console.log(`📨 Enviando alerta para ${doc.placa} (${dias} dias):`);
            console.log(`   ${mensaje}`);
            
            await enviarSMS(mensaje);
            await registrarAlerta(doc.documento_id, dias, mensaje);
            console.log(`   ✅ Registrado en base de datos`);
            console.log('');
        }

        console.log('✅ Todas las alertas enviadas correctamente');
        await cerrarPool();

    } catch (error) {
        console.error('❌ Error:', error.message);
        await cerrarPool();
    }
}

// Ejecutar
enviarAlertasSMS();
