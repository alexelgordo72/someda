const pool = require('./utils/database');
pool.query("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'ordenes_trabajo'")
  .then(res => { console.table(res.rows); process.exit(); });
