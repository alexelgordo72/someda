const pool = require('./utils/database');
pool.query("SELECT table_name, column_name FROM information_schema.columns WHERE column_name IN ('proyecto_id', 'porcentaje_avance', 'costo', 'fecha', 'fecha_inicio', 'fecha_fin', 'descripcion') AND table_schema = 'public'")
  .then(res => { console.table(res.rows); process.exit(); });
