const pool = require('./database');

const logISO = async (usuario_id, accion, tabla_afectada, registro_id, detalles = null, ip = null) => {
    try {
        await pool.query(
            `INSERT INTO logs_iso (usuario_id, accion, tabla_afectada, registro_id, detalles, ip_address)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [usuario_id, accion, tabla_afectada, registro_id, detalles, ip]
        );
    } catch (err) {
        console.error('Error al guardar log ISO:', err);
    }
};

module.exports = { logISO };
