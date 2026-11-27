const pool = require('./utils/database');
async function escanear() {
    const res = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'");
    for (let row of res.rows) {
        try {
            const countRes = await pool.query(`SELECT COUNT(*) FROM "${row.table_name}"`);
            if (parseInt(countRes.rows[0].count) > 0) {
                console.log(`✅ ¡Tabla con datos encontrada: "${row.table_name}" (${countRes.rows[0].count} registros)!`);
                const sample = await pool.query(`SELECT * FROM "${row.table_name}" LIMIT 2`);
                console.log(sample.rows);
            }
        } catch (e) {}
    }
    process.exit();
}
escanear();
