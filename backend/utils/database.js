const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'areconsa_user',
    password: process.env.DB_PASSWORD || 'Gonda0216*',
    database: process.env.DB_NAME || 'areconsadb',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

pool.on('connect', () => console.log('✅ Conectado a PostgreSQL'));
pool.on('error', (err) => console.error('❌ Error en PostgreSQL:', err));

module.exports = pool;
