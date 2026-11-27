const pool = require('./utils/database');
async function run() {
    console.log("--- ORDENES DE TRABAJO ---");
    const ot = await pool.query("SELECT * FROM ordenes_trabajo");
    console.table(ot.rows);

    console.log("--- PLANTILLAS ACTIVIDADES ---");
    const pa = await pool.query("SELECT * FROM plantillas_actividades LIMIT 5");
    console.table(pa.rows);
    process.exit();
}
run();
