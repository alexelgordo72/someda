const pool = require('./utils/database');
async function run() {
    const res = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'");
    for (let r of res.rows) {
        try {
            const c = await pool.query(`SELECT COUNT(*) FROM "${r.table_name}"`);
            console.log(`Tabla: ${r.table_name} -> ${c.rows[0].count} registros`);
        } catch(e) {}
    }
    process.exit();
}
run();
