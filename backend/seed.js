const pool = require('./utils/database');

async function poblarBD() {
    const hoy = new Date();
    const fStart = hoy.toISOString().split('T')[0];
    
    const fEnd1 = new Date(hoy.getTime() + 86400000 * 4).toISOString().split('T')[0];
    const fEnd2 = new Date(hoy.getTime() + 86400000 * 7).toISOString().split('T')[0];
    const fEnd3 = new Date(hoy.getTime() + 86400000 * 2).toISOString().split('T')[0];

    await pool.query(`
        INSERT INTO ordenes_trabajo (fecha_inicio, fecha_fin, porcentaje_avance, valor_total, estado)
        VALUES 
            ($1, $2, 80, 350000, 'En Progreso'),
            ($1, $3, 60, 400000, 'En Progreso'),
            ($1, $4, 100, 200000, 'Finalizado');
    `, [fStart, fEnd1, fEnd2, fEnd3]);

    console.log('\n✅ ¡3 órdenes de trabajo insertadas con éxito en PostgreSQL!');
    process.exit();
}

poblarBD().catch(e => {
    console.error('Error insertando datos:', e.message);
    process.exit();
});
